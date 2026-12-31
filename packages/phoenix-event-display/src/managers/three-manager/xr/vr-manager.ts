import {
  WebGLRenderer,
  Vector3,
  BufferGeometry,
  Line,
  Camera,
  Group,
  PerspectiveCamera,
  Scene,
} from 'three';
import { XRControllerModelFactory } from 'three/examples/jsm/webxr/XRControllerModelFactory.js';
import { XRManager, XRSessionType, type XRControllerState } from './xr-manager';
import type { XRUIHit } from './ui/xr-ui-manager';

/** A size to show the event display at in VR. */
export interface VRScalePreset {
  /** Name shown to the user. */
  name: string;
  /**
   * Scale of the event display. In VR one unit is a metre and Phoenix
   * geometry is in millimetres, so 0.001 is the real size.
   */
  scale: number;
  /** Distance in metres from the centre of the detector the user starts at. */
  distance: number;
  /** Height in metres of the centre of the detector above the floor. */
  height: number;
  /** Speed in metres per second the user moves at. */
  speed: number;
}

/** Length in metres of the ray drawn from a controller pointing at nothing. */
const RAY_LENGTH = 5;
/** Name of the model of a controller, to find it again. */
const CONTROLLER_MODEL_NAME = 'controller-model';
/** Angle in radians of one turn with the thumbstick. */
const SNAP_TURN_ANGLE = Math.PI / 6;
/** How far the thumbstick has to be pushed sideways to turn. */
const SNAP_TURN_THRESHOLD = 0.6;
/** Up direction. */
const UP = new Vector3(0, 1, 0);

/**
 * VR manager for VR related operations.
 */
export class VRManager extends XRManager {
  /** Session type to use for VR. */
  static readonly SESSION_TYPE: string = 'immersive-vr';
  /**
   * Sizes the event display can be shown at in VR. A detector like ATLAS is
   * about 44 m long and 25 m high.
   */
  public static scalePresets: VRScalePreset[] = [
    // A model on a table: 1:50
    { name: 'Tabletop', scale: 0.00002, distance: 1.1, height: 1, speed: 0.6 },
    // A model filling a room, to walk around: 1:10
    { name: 'Room', scale: 0.0001, distance: 4, height: 1.3, speed: 2 },
    // The real thing, as standing in the cavern
    { name: 'Real size', scale: 0.001, distance: 30, height: 1.6, speed: 8 },
  ];
  /** Name of the size a VR session starts with. */
  public static defaultScalePreset: string = 'Room';

  /** The VR controller representation */
  private controllerGrip1: any;
  /** The VR controller representation */
  private controllerGrip2: any;

  /** Index in the presets of the size currently shown. */
  private scalePresetIndex: number = -1;
  /** Scale of the event display before the session. */
  private previousScale: number = 1;
  /** Controller whose trigger is held to fly where it points. */
  private flyingController: XRControllerState | null = null;
  /** Controllers whose thumbstick has to be let go before it turns again. */
  private turnLatched = new Set<number>();

  /**
   * Create the VR manager.
   * @param scene The three.js scene, needed to show the event display at
   * the sizes of the scale presets. Without it the scene is left as it is.
   * @override
   */
  constructor(scene?: Scene) {
    super(XRSessionType.VR);
    this.scene = scene;
    this.sessionInit = () => ({
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
    });
  }

  /**
   * Set and configure the VR session.
   * @param renderer Renderer to set the VR session for.
   * @param onSessionStarted Callback to call when the VR session starts.
   * @param onSessionEnded Callback to call when the VR session ends.
   * @param onSessionError Callback to call when the VR session fails to start.
   * @override
   */
  public setXRSession(
    renderer: WebGLRenderer,
    onSessionStarted?: () => void,
    onSessionEnded?: () => void,
    onSessionError?: (error: any) => void,
  ) {
    super.setXRSession(
      renderer,
      () => {
        // Only add the controllers once the session has actually started
        this.setupVRControls();
        onSessionStarted?.();
      },
      onSessionEnded,
      onSessionError,
    );
  }

  /**
   * Callback for when the VR session is started.
   * @param session The VR session.
   * @override
   */
  protected async onXRSessionStarted(session: any) {
    this.previousScale = this.getWorldScale();
    // An AR session leaves the shared renderer on 'local'
    this.renderer.xr.setReferenceSpaceType('local-floor');
    await super.onXRSessionStarted(session);
  }

  /**
   * Callback when the VR session ends.
   * @override
   */
  protected onXRSessionEnded() {
    const wasActive = this.xrActive;
    // The session can end while the trigger is still held, in which case
    // "selectend" never arrives and the movement would never stop.
    this.flyingController = null;
    this.turnLatched.clear();
    super.onXRSessionEnded();
    if (wasActive) this.scaleWorld(this.previousScale);
  }

  /**
   * Get the group containing the camera for VR, which is what moves when the
   * user moves around.
   * @param camera Camera which is to be cloned for XR use.
   * @returns The camera group used in VR mode.
   * @override
   */
  public getCameraGroup(camera?: Camera): Group {
    const cameraGroup = super.getCameraGroup(camera);
    if (camera && this.xrActive) {
      // The camera of the session exists now, so the scene can be set up
      const presets = VRManager.scalePresets;
      const index = presets.findIndex(
        (preset) => preset.name === VRManager.defaultScalePreset,
      );
      this.setScalePreset(
        this.scalePresetIndex >= 0 ? this.scalePresetIndex : Math.max(index, 0),
      );
    }
    return cameraGroup;
  }

  /**
   * Height of the floor the user stands on, which is where the group of the
   * camera is.
   * @returns The height in world coordinates.
   * @override
   */
  public getFloorHeight(): number | undefined {
    return this.cameraGroup?.position.y;
  }

  /**
   * Get the size the event display is shown at.
   * @returns The scale preset, or undefined before the first session.
   */
  public getScalePreset(): VRScalePreset | undefined {
    return VRManager.scalePresets[this.scalePresetIndex];
  }

  /**
   * Show the event display at one of the preset sizes, and put the user at
   * the starting position for that size: next to the detector, facing it.
   * @param preset Index or name of the scale preset.
   */
  public setScalePreset(preset: number | string) {
    const presets = VRManager.scalePresets;
    const index =
      typeof preset === 'number'
        ? preset
        : presets.findIndex((other) => other.name === preset);
    const scalePreset = presets[index];
    // Without the scene there is nothing to scale, and the presets do not apply
    if (!scalePreset || !this.scene) return;
    this.scalePresetIndex = index;
    if (!this.xrActive) return;

    this.scaleWorld(scalePreset.scale);

    // Stand beside the detector looking at it side on, with the beamline
    // at a comfortable height above the floor.
    const rig = this.getCameraGroup();
    rig.position.set(scalePreset.distance, -scalePreset.height, 0);
    rig.rotation.set(0, Math.PI / 2, 0);

    // The camera was set up for a scene in millimetres
    const xrCamera = this.xrCamera as PerspectiveCamera | undefined;
    if (xrCamera) {
      xrCamera.near = 0.05;
      xrCamera.far = 3000;
    }
    this.recenterUI();
  }

  /**
   * Show the event display at the next of the preset sizes.
   */
  public nextScalePreset() {
    this.setScalePreset(
      (this.scalePresetIndex + 1) % VRManager.scalePresets.length,
    );
  }

  /**
   * Set up the look of the VR controllers: their models and pointing rays.
   */
  private setupVRControls() {
    const controllerModelFactory = new XRControllerModelFactory();
    // The renderer hands out the same grips in every session, so each gets
    // its model only once.
    const grips = [0, 1].map((index) => {
      const grip = this.renderer.xr.getControllerGrip(index);
      if (!grip.getObjectByName(CONTROLLER_MODEL_NAME)) {
        const model = controllerModelFactory.createControllerModel(grip);
        model.name = CONTROLLER_MODEL_NAME;
        grip.add(model);
      }
      this.getCameraGroup().add(grip);
      return grip;
    });
    [this.controllerGrip1, this.controllerGrip2] = grips;

    const geometry = new BufferGeometry().setFromPoints([
      new Vector3(0, 0, 0),
      new Vector3(0, 0, -1),
    ]);

    for (const index of [0, 1]) {
      const controller = this.renderer.xr.getController(index);
      if (controller.getObjectByName('line')) continue;
      const line = new Line(geometry);
      line.name = 'line';
      line.scale.z = RAY_LENGTH;
      controller.add(line);
    }
  }

  /**
   * Draw the ray of a controller up to what it points at.
   * @override
   */
  protected onControllerRay(state: XRControllerState, hit: XRUIHit | null) {
    const line = state.controller.getObjectByName?.('line');
    if (line) line.scale.z = hit ? hit.distance : RAY_LENGTH;
  }

  /**
   * Fly where a controller points while its trigger is held on nothing.
   * @override
   */
  protected onWorldPress(state: XRControllerState, pressed: boolean) {
    if (pressed) {
      this.flyingController = state;
    } else if (this.flyingController === state) {
      this.flyingController = null;
    }
  }

  /**
   * Move with the thumbsticks: the left one walks, the right one turns in
   * steps and moves up and down.
   * @override
   */
  protected onThumbstick(
    state: XRControllerState,
    x: number,
    y: number,
    delta: number,
  ) {
    const rig = this.cameraGroup;
    if (!rig || !this.hasHeadPose) return;
    const distance = this.getSpeed() * delta;

    if (state.inputSource?.handedness === 'left') {
      // Walk relative to where the user faces, staying level
      const forward = new Vector3(0, 0, -1).transformDirection(
        this.headMatrixWorld,
      );
      forward.y = 0;
      if (forward.lengthSq() < 1e-6) return;
      forward.normalize();
      const right = new Vector3().crossVectors(forward, UP);
      rig.position.addScaledVector(forward, -y * distance);
      rig.position.addScaledVector(right, x * distance);
      return;
    }

    rig.position.y -= y * distance;

    // Turn once per push of the stick, as turning smoothly is what makes
    // people feel sick in VR.
    if (Math.abs(x) < SNAP_TURN_THRESHOLD / 2) {
      this.turnLatched.delete(state.index);
    } else if (
      Math.abs(x) > SNAP_TURN_THRESHOLD &&
      !this.turnLatched.has(state.index)
    ) {
      this.turnLatched.add(state.index);
      const angle = -Math.sign(x) * SNAP_TURN_ANGLE;
      // Turn around the head, so the user stays in place
      const head = new Vector3().setFromMatrixPosition(this.headMatrixWorld);
      rig.position.sub(head).applyAxisAngle(UP, angle).add(head);
      rig.rotation.y += angle;
    }
  }

  /**
   * Fly in the direction of the controller whose trigger is held.
   * @override
   */
  protected updateMovement(delta: number) {
    if (!this.flyingController || !this.cameraGroup) return;
    this.cameraGroup.position.addScaledVector(
      this.flyingController.ray.direction,
      this.getSpeed() * delta,
    );
  }

  /**
   * Speed the user moves at, in units of the scene per second.
   * @returns The speed.
   */
  private getSpeed(): number {
    // Without a scale preset the scene is in millimetres at a scale of 1
    return this.getScalePreset()?.speed ?? 1500;
  }
}
