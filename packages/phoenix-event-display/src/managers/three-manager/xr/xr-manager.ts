import {
  ArrayCamera,
  Camera,
  Group,
  Matrix4,
  PerspectiveCamera,
  Ray,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { SceneManager } from '../scene-manager';
import type { XRUIHit, XRUILayout, XRUIManager } from './ui/xr-ui-manager';

// NOTE: This was created on 28/06/2021
// It might become outdated given how WebXR is still a work in progress

// LAST UPDATED ON 29/06/2021

/** Type of the XR session. */
export enum XRSessionType {
  VR = 'VR',
  AR = 'AR',
}

/** What is known about one XR controller, hand or screen touch. */
export interface XRControllerState {
  /** Index of the controller in the renderer. */
  index: number;
  /** Object which follows the pointing ray of the controller. */
  controller: any;
  /** The WebXR input source behind the controller, while it is connected. */
  inputSource?: any;
  /**
   * Presses and releases which were not handled yet, in order. A press has
   * the ray it was made with, if the controller had a pose at that moment.
   */
  pending: { type: 'down' | 'up'; ray?: Ray }[];
  /** Pointing ray in world coordinates, as of the last frame it had a pose. */
  ray: Ray;
  /** Whether the ray was ever set. */
  hasRay: boolean;
  /** What the press in progress went to. */
  press: 'ui' | 'object' | 'world' | null;
  /** Listeners added to the controller, to remove them again. */
  listeners: { type: string; listener: (event: any) => void }[];
}

/** Distance of the view-fixed user interface from the camera, in metres. */
const HUD_DISTANCE = 0.25;
/** How far a thumbstick has to be pushed to count. */
const THUMBSTICK_DEADZONE = 0.15;
/** Pixels per second a fully pushed thumbstick scrolls a panel by. */
const THUMBSTICK_SCROLL_SPEED = 1200;

/**
 * XR manager for XR related operations.
 */
export class XRManager {
  /** Whether the XR is currently active or not. */
  protected xrActive: boolean = false;
  /** Returns required and optional features when requesting an XR session. */
  protected sessionInit: () => { [key: string]: any };
  /** Renderer to set the XR session for. */
  protected renderer: WebGLRenderer;
  /** Currently active XR session. */
  protected currentXRSession: any = null;
  /** Callback to call when the XR session ends. */
  protected onSessionEnded: () => void;
  /** Bound 'end' listener, kept so it can be removed again. */
  private boundOnXRSessionEnded?: () => void;
  /** Group containing the the camera for XR. */
  public cameraGroup: Group | undefined;
  /** The camera used by XR. */
  public xrCamera: Camera;
  /**
   * Called when a controller is pressed while pointing at neither the user
   * interface nor anything else that handles it, to select what it points at.
   * Returns whether something was selected.
   */
  public pickObject?: (ray: Ray) => boolean;

  /** The three.js scene, for the managers which scale it. */
  protected scene?: Scene;
  /** The user interface shown inside the scene during the session. */
  protected ui?: XRUIManager;
  /** Controllers of the session. */
  protected controllers: XRControllerState[] = [];
  /** World matrix of the head of the user, as of the last update. */
  protected headMatrixWorld = new Matrix4();
  /** Vector reused in calculations. */
  private scratchVector = new Vector3();
  /** Whether the session is shown on a handheld screen. */
  private handheld = false;
  /** Whether the head matrix was ever set in this session. */
  protected hasHeadPose = false;
  /** Whether the user interface still has to be put in front of the user. */
  private uiNeedsPlacing = false;
  /** Whether the user interface is waiting for the first frame to be shown. */
  private uiPending = false;

  /**
   * Create the XR manager.
   * @param sessionType Type of the session, either AR or VR.
   * @param sessionInit Other options for the session like optional features.
   */
  constructor(private sessionType: XRSessionType) {}

  /**
   * Set and configure the XR session.
   * @param renderer Renderer to set the XR session for.
   * @param onSessionStarted Callback to call when the XR session starts.
   * @param onSessionEnded Callback to call when the XR session ends.
   * @param onSessionError Callback to call when the XR session fails to start.
   */
  public setXRSession(
    renderer: WebGLRenderer,
    onSessionStarted?: () => void,
    onSessionEnded?: () => void,
    onSessionError?: (error: any) => void,
  ) {
    this.renderer = renderer;
    if (onSessionEnded) this.onSessionEnded = onSessionEnded;
    const webXR = (navigator as any)?.xr;
    const xrType = this.sessionType === XRSessionType.VR ? 'vr' : 'ar';

    webXR
      ?.requestSession(`immersive-${xrType}`, this.sessionInit?.())
      .then(async (session: any) => {
        await this.onXRSessionStarted(session);
        onSessionStarted?.();
      })
      .catch((error: any) => {
        console.error(`${xrType.toUpperCase()} Error:`, error);
        onSessionError?.(error);
      });
  }

  /**
   * Callback for when the XR session is started.
   * @param session The XR session.
   */
  protected async onXRSessionStarted(session: any) {
    this.xrActive = true;
    // Keep the bound listener: `bind` returns a new function every time, so
    // removeEventListener needs this exact reference to match.
    this.boundOnXRSessionEnded = this.onXRSessionEnded.bind(this);
    session.addEventListener('end', this.boundOnXRSessionEnded);
    // Record the session before awaiting, so that a session ending while
    // setSession is still in flight is still cleaned up.
    this.currentXRSession = session;
    this.setupControllers();
    await this.renderer.xr.setSession(session);
  }

  /**
   * Callback when the XR session ends.
   */
  protected onXRSessionEnded() {
    // The session ends either from `endXRSession` or from the headset itself,
    // and both routes arrive here, so this has to be safe to run twice.
    if (!this.currentXRSession) {
      return;
    }
    this.xrActive = false;
    if (this.boundOnXRSessionEnded) {
      this.currentXRSession.removeEventListener(
        'end',
        this.boundOnXRSessionEnded,
      );
      this.boundOnXRSessionEnded = undefined;
    }
    this.currentXRSession = null;
    this.uiPending = false;
    this.handheld = false;
    this.ui?.detach();
    this.teardownControllers();
    this.hasHeadPose = false;
    // Take the group out of the scene here: once it is forgotten nothing else
    // can find it to remove it.
    this.cameraGroup?.removeFromParent();
    this.cameraGroup = undefined;
    this.onSessionEnded?.();
  }

  /**
   * End the current XR session.
   */
  public endXRSession() {
    this.currentXRSession?.end();
  }

  /**
   * Get the group containing the camera for XR.
   * XR camera works by adding a Group with Camera to the scene.
   * @param camera Camera which is to be cloned for XR use.
   * @returns The camera group used in XR mode.
   */
  public getCameraGroup(camera?: Camera): Group {
    // Set up the camera position in the XR - Adding a group with camera does it
    if (!this.cameraGroup) {
      this.cameraGroup = new Group();
    }
    if (camera && this.xrActive) {
      this.xrCamera = this.renderer.xr
        .getCamera()
        .copy(new ArrayCamera([camera.clone() as PerspectiveCamera]));
      this.xrCamera.name = 'XR_CAMERA';

      const cameraPosition =
        this.sessionType === XRSessionType.VR
          ? this.xrCamera.position
          : new Vector3(0, 0, 0.1);
      this.cameraGroup.position.copy(cameraPosition);
      this.cameraGroup.add(this.xrCamera);
    }

    return this.cameraGroup;
  }

  /**
   * Get the camera used by XR.
   * @returns The camera used by XR.
   */
  public getXRCamera() {
    return this.xrCamera;
  }

  /**
   * Whether an XR session is running.
   * @returns Whether an XR session is running.
   */
  public isActive(): boolean {
    return this.xrActive;
  }

  /**
   * Set the user interface to show inside the scene during the session.
   * @param ui The XR user interface.
   */
  public setUI(ui: XRUIManager) {
    this.ui = ui;
  }

  /**
   * Show the user interface, once the session started and the camera group
   * is in the scene. Nothing is shown where the web page itself is visible
   * on top of the session.
   */
  public attachUI() {
    if (!this.ui || !this.xrActive) return;
    // How to lay it out can depend on what the first frame is rendered for
    this.uiPending = true;
  }

  /**
   * Where the head of the user is.
   * @param target Vector to write the position to, in world coordinates.
   * @returns The vector, or null as long as the session has no pose.
   */
  public getHeadPosition(target: Vector3): Vector3 | null {
    return this.hasHeadPose
      ? target.setFromMatrixPosition(this.headMatrixWorld)
      : null;
  }

  /**
   * Height of the floor the user stands on.
   * @returns The height in world coordinates, or undefined if it is not known.
   */
  public getFloorHeight(): number | undefined {
    return undefined;
  }

  /**
   * Whether the session is shown on a handheld screen, like that of a phone.
   * @returns Whether it is a handheld screen. False until the first frame.
   */
  public isHandheld(): boolean {
    return this.xrActive && this.handheld;
  }

  /**
   * On a handheld screen, change between the panels being fixed to the
   * screen and standing in the world. A headset only has the latter.
   * @param layout The layout to change to. The other one if not given.
   */
  public setUILayout(layout?: XRUILayout) {
    if (!this.ui?.isAttached() || !this.isHandheld()) return;
    layout ??= this.ui.getLayout() === 'hud' ? 'world' : 'hud';
    if (layout === this.ui.getLayout()) return;
    this.ui.attach(this.getCameraGroup(), layout);
    this.uiNeedsPlacing = true;
  }

  /**
   * Bring the panels of the user interface back in front of the user.
   */
  public recenterUI() {
    this.uiNeedsPlacing = true;
  }

  /**
   * Update the user interface, the controllers and the movement.
   * To be called on every frame of the session, before rendering.
   * @param delta Time since the last frame in seconds.
   * @param time Current time in milliseconds.
   */
  public update(delta: number, time: number) {
    if (!this.xrActive) return;
    this.updateHeadPose();

    if (this.uiPending && this.ui && this.hasHeadPose) {
      this.uiPending = false;
      const layout = this.getUILayout();
      this.handheld = layout === 'hud';
      if (layout) {
        this.ui.attach(this.getCameraGroup(), layout);
        this.uiNeedsPlacing = true;
      }
    }

    const ui = this.ui?.isAttached() ? this.ui : undefined;
    if (ui && this.hasHeadPose) {
      if (ui.getLayout() === 'hud') {
        const view = (this.renderer.xr.getCamera() as ArrayCamera).cameras[0];
        ui.updateHud(this.headMatrixWorld, view.projectionMatrix, HUD_DISTANCE);
      } else if (this.uiNeedsPlacing) {
        ui.placeInFrontOf(this.headMatrixWorld);
        this.uiNeedsPlacing = false;
      }
    }

    for (const state of this.controllers) {
      this.updateController(state, delta, ui);
    }
    this.updateMovement(delta);
    ui?.update(time);
  }

  /**
   * How the user interface is laid out in the current session.
   * @returns The layout, or null if the user interface is not to be shown.
   */
  protected getUILayout(): XRUILayout | null {
    const session = this.currentXRSession;
    // With a DOM overlay the web page, and so the usual Phoenix UI, is shown
    // on top of the session.
    if (session?.domOverlayState) return null;
    // A handheld screen is pointed at by touching it
    if (session?.interactionMode === 'screen-space') return 'hud';
    // Not every browser says which it is. A headset has a view for each eye,
    // some way apart. A handheld screen has a single view, or, with the
    // WebXR Viewer for iOS, two views from the very same place.
    const views = (this.renderer.xr.getCamera() as ArrayCamera)?.cameras ?? [];
    const apart = views.some((view) => !view.matrix.equals(views[0].matrix));
    return apart ? 'world' : 'hud';
  }

  /**
   * Scale the event display to a size fit for XR, where one unit is a metre.
   * @param scale Number to scale the scene to.
   */
  protected scaleWorld(scale: number) {
    [
      SceneManager.EVENT_DATA_ID,
      SceneManager.GEOMETRIES_ID,
      SceneManager.LABELS_ID,
    ].forEach((groupName) => {
      this.scene?.getObjectByName(groupName)?.scale.setScalar(scale);
    });
  }

  /**
   * The scale of the event display in the scene.
   * @returns The scale, 1 if it is not scaled.
   */
  protected getWorldScale(): number {
    return (
      this.scene?.getObjectByName(SceneManager.EVENT_DATA_ID)?.scale.x ?? 1
    );
  }

  /**
   * Called on every frame with where the ray of a controller hits the user
   * interface, to draw the ray.
   * @param _state The controller.
   * @param _hit Where the ray hits, or null if it does not.
   */
  protected onControllerRay(_state: XRControllerState, _hit: XRUIHit | null) {}

  /**
   * Called when a controller is pressed or released while pointing at nothing.
   * @param _state The controller.
   * @param _pressed Whether it is pressed or released.
   */
  protected onWorldPress(_state: XRControllerState, _pressed: boolean) {}

  /**
   * Called on every frame a thumbstick is pushed while its controller is not
   * pointing at the user interface.
   * @param _state The controller.
   * @param _x How far the stick is pushed to the right, -1 to 1.
   * @param _y How far the stick is pulled back, -1 to 1.
   * @param _delta Time since the last frame in seconds.
   */
  protected onThumbstick(
    _state: XRControllerState,
    _x: number,
    _y: number,
    _delta: number,
  ) {}

  /**
   * Called on every frame to move the user.
   * @param _delta Time since the last frame in seconds.
   */
  protected updateMovement(_delta: number) {}

  /**
   * Start following the controllers of the session.
   */
  private setupControllers() {
    const xr: any = this.renderer?.xr;
    if (!xr?.getController || this.controllers.length > 0) return;

    for (const index of [0, 1]) {
      const controller = xr.getController(index);
      if (!controller) continue;
      const state: XRControllerState = {
        index,
        controller,
        pending: [],
        ray: new Ray(),
        hasRay: false,
        press: null,
        listeners: [],
      };
      const listen = (type: string, listener: (event: any) => void) => {
        controller.addEventListener(type, listener);
        state.listeners.push({ type, listener });
      };
      // The pose of the controller is only updated right before a frame is
      // rendered, which for a touch on a screen is after it is reported. So
      // presses are queued and handled in the next update.
      // A tap on a screen can also be over before the next update, and its
      // input source gone with it. three.js updates the pose right before it
      // reports the press, so the ray of the press is kept from here.
      listen('selectstart', (event) => {
        if (event?.data) state.inputSource = event.data;
        const ray = this.readRay(state) ? state.ray.clone() : undefined;
        state.pending.push({ type: 'down', ray });
      });
      listen('selectend', () => state.pending.push({ type: 'up' }));
      listen('squeezestart', () => this.recenterUI());
      listen('connected', (event) => (state.inputSource = event.data));
      listen('disconnected', () => (state.inputSource = undefined));

      this.getCameraGroup().add(controller);
      this.controllers.push(state);
    }
  }

  /**
   * Stop following the controllers.
   */
  private teardownControllers() {
    for (const state of this.controllers) {
      if (state.press === 'world') this.onWorldPress(state, false);
      for (const { type, listener } of state.listeners) {
        state.controller.removeEventListener(type, listener);
      }
      state.controller.removeFromParent?.();
    }
    this.controllers = [];
  }

  /**
   * Work out where the head of the user is. The XR camera itself only gets
   * its place in the world when the frame is rendered, which is too late for
   * what is positioned from it in the same frame.
   */
  private updateHeadPose() {
    const view = (this.renderer.xr.getCamera() as ArrayCamera)?.cameras?.[0];
    if (!view) return;
    const rig = this.getCameraGroup();
    rig.updateWorldMatrix(true, false);
    this.headMatrixWorld.multiplyMatrices(rig.matrixWorld, view.matrix);
    this.hasHeadPose = true;
  }

  /**
   * Make the ray of a touch on a handheld screen go from the eye through
   * where the screen was touched. The ray starts at the touch, on the near
   * plane of the view, but its direction cannot be relied on: the WebXR Viewer
   * for iOS gives one which is off by up to a degree away from the middle of
   * the screen, enough to press the row next to the one touched.
   */
  private aimFromEye(state: XRControllerState) {
    if (state.inputSource?.targetRayMode !== 'screen' || !this.hasHeadPose) {
      return;
    }
    const eye = this.scratchVector.setFromMatrixPosition(this.headMatrixWorld);
    const fromEye = eye.subVectors(state.ray.origin, eye);
    // A ray which starts at the eye itself says nothing about the touch
    if (fromEye.lengthSq() > 1e-12)
      state.ray.direction.copy(fromEye.normalize());
  }

  /**
   * Work out the pointing ray of a controller from its pose.
   * @param state The controller.
   * @returns Whether the controller has a pose, and so a ray.
   */
  private readRay(state: XRControllerState): boolean {
    const controller = state.controller;
    // three.js hides a controller which has no pose
    if (!controller.visible || !state.inputSource) return false;
    controller.updateWorldMatrix(true, false);
    state.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    state.ray.direction
      .set(0, 0, -1)
      .transformDirection(controller.matrixWorld);
    this.aimFromEye(state);
    state.hasRay = true;
    return true;
  }

  /**
   * Point with a controller and handle its presses and its thumbstick.
   */
  private updateController(
    state: XRControllerState,
    delta: number,
    ui: XRUIManager | undefined,
  ) {
    const hasPose = this.readRay(state);
    let hit: XRUIHit | null = null;

    if (hasPose) {
      hit = ui?.pointerMove(state.index, state.ray) ?? null;
    }

    while (state.pending.length > 0) {
      if (state.pending[0].type === 'down') {
        const ray = state.pending[0].ray ?? (hasPose ? state.ray : undefined);
        if (!ray) {
          // Released again without ever having a pose: nothing to act on.
          // Otherwise wait for the pose.
          if (state.pending[1]?.type !== 'up') break;
          state.pending.splice(0, 2);
          continue;
        }
        if (ui?.pointerDown(state.index, ray)) {
          state.press = 'ui';
        } else if (this.pickObject?.(ray)) {
          state.press = 'object';
        } else {
          state.press = 'world';
          this.onWorldPress(state, true);
        }
      } else {
        if (state.press === 'ui') ui?.pointerUp(state.index);
        if (state.press === 'world') this.onWorldPress(state, false);
        state.press = null;
      }
      state.pending.shift();
    }

    // A pointer which is gone, like a finger lifted off the screen, must not
    // leave a panel highlighted.
    if (!hasPose && !state.press) ui?.removePointer(state.index);
    this.onControllerRay(state, hasPose ? hit : null);

    const axes: number[] = state.inputSource?.gamepad?.axes ?? [];
    // The thumbstick comes after the touchpad in the standard mapping
    const x = axes.length >= 4 ? axes[2] : (axes[0] ?? 0);
    const y = axes.length >= 4 ? axes[3] : (axes[1] ?? 0);
    if (
      Math.abs(x) < THUMBSTICK_DEADZONE &&
      Math.abs(y) < THUMBSTICK_DEADZONE
    ) {
      this.onThumbstick(state, 0, 0, delta);
    } else if (hit) {
      ui?.pointerScroll(state.index, y * THUMBSTICK_SCROLL_SPEED * delta);
    } else {
      this.onThumbstick(state, x, y, delta);
    }
  }
}
