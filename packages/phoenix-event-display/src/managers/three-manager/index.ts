import { Group as TweenGroup, Tween } from '@tweenjs/tween.js';
import type { Object3DEventMap, Intersection } from 'three';
import {
  Box3,
  Group,
  Object3D,
  Vector3,
  Plane,
  Quaternion,
  Material,
  AmbientLight,
  DirectionalLight,
  AxesHelper,
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  Euler,
  PerspectiveCamera,
  Vector2,
  Raycaster,
  OrthographicCamera,
  Ray,
} from 'three';
import html2canvas from 'html2canvas';
import type { Configuration } from '../../lib/types/configuration';
import { ControlsManager } from './controls-manager';
import { RendererManager } from './renderer-manager';
import { ExportManager } from './export-manager';
import { ImportManager } from './import-manager';
import { SelectionManager } from './selection-manager';
import { SceneManager, VisibilitySnapshot } from './scene-manager';
import { AnimationsManager, type AnimationPreset } from './animations-manager';
import { InfoLogger } from '../../helpers/info-logger';
import { isEditableTarget } from '../../helpers/keyboard';
import { EffectsManager } from './effects-manager';
import { StateManager } from '../state-manager';
import { LoadingManager } from '../loading-manager';
import { ActiveVariable } from '../../helpers/active-variable';
import {
  type PictureLayout,
  overlayBackgroundColors,
  overlayRectInPicture,
} from '../../helpers/screenshot-overlay';
import { ColorManager } from './color-manager';
import { XRManager, XRSessionType } from './xr/xr-manager';
import { VRManager } from './xr/vr-manager';
import { ARManager } from './xr/ar-manager';
import { XRUIManager } from './xr/ui/xr-ui-manager';
import { XRUIDomPointer } from './xr/ui/xr-ui-dom-pointer';
import { PrettySymbols } from '../../helpers/pretty-symbols';
import { RenderScheduler } from './render-scheduler';
import type { GeometryUIParameters } from '../../lib/types/geometry-ui-parameters';

/** Owner of the highlight of the object selected in XR. */
const XR_HIGHLIGHT = 'xr';

(function () {
  const _updateMatrixWorld = Object3D.prototype.updateMatrixWorld;
  Object3D.prototype.updateMatrixWorld = function () {
    if (!this.visible) {
      return;
    }
    _updateMatrixWorld.apply(this);
  };
})();

/**
 * Manager for all three.js related functions.
 */
export class ThreeManager {
  // Managers
  /** Manager for three.js scene. */
  private sceneManager: SceneManager;
  /** Manager for three.js renderers. */
  private rendererManager: RendererManager;
  /** What the overlay showed when it was fixed (undefined if not fixed). */
  private fixedOverlayVisibility?: VisibilitySnapshot;
  /** Manager for three.js controls. */
  private controlsManager: ControlsManager;
  /** Manager for export operations. */
  private exportManager: ExportManager;
  /** Manager for import operations. */
  private importManager: ImportManager;
  /** Manager for selection of 3D objects and event data. */
  private selectionManager: SelectionManager;
  /** Manager for managing animation related operations using three.js and tween.js. */
  private animationsManager: AnimationsManager;
  /** Manager for managing effects using EffectComposer. */
  private effectsManager: EffectsManager;
  /** VR manager for VR related operations. */
  private vrManager: VRManager;
  /** AR manager for AR related operations. */
  private arManager: ARManager;
  /** The user interface shown inside the scene in VR and AR. */
  private xrUIManager: XRUIManager = new XRUIManager();
  /** Mouse and touch input for the XR user interface outside of XR. */
  private xrUIDomPointer?: XRUIDomPointer;
  /** XR manager of the session which is running. */
  private activeXRManager?: XRManager;
  /** Box around the detector the buttons on the ground were placed by. */
  private xrGroundBox = new Box3();
  /** Time the detector was last checked for changes. */
  private xrGroundChecked = 0;
  /** Time of the last frame rendered in XR. */
  private xrLastFrameTime: number = 0;
  /** Coloring manager for three.js functions related to coloring of objects. */
  private colorManager: ColorManager;
  /** Shared tween.js group for all animation tweens. */
  private tweenGroup = new TweenGroup();
  /** Loading manager for loadable resources. */
  private loadingManager: LoadingManager;
  /** State manager for managing the scene's state. */
  private stateManager: StateManager;
  /** Loop to run for each frame of animation. */
  private animationLoop: () => void;
  /** Decides which animation frames have to be drawn. */
  private renderScheduler = new RenderScheduler();
  /** Camera positions, rotations and projections at the last frame, to notice camera changes. */
  private lastCameraState: number[] = [];
  /** Listener that draws new frames after user input or a resize. */
  private renderRequestHandler: (() => void) | null = null;
  /** Browser events after which the picture may change. */
  private static readonly RENDER_REQUEST_EVENTS = [
    'pointerdown',
    'pointermove',
    'pointerup',
    'wheel',
    'keydown',
    'keyup',
    'input',
    'change',
    'resize',
    'touchstart',
    'touchmove',
    'touchend',
  ];
  /** Loop to run for each frame to update stats. */
  private uiLoop: () => void;
  /** Function to check if the object intersected with raycaster is an event data */
  private isEventData: (
    elem: Intersection<Object3D<Object3DEventMap>>,
  ) => boolean;
  /** Function to check if the object intersected with raycaster is visible or lies in the clipped region */
  private isVisible: (
    elem: Intersection<Object3D<Object3DEventMap>>,
  ) => boolean;
  /** 'click' event listener callback to show 3D coordinates of the clicked point */
  private show3DPointsCallback: ((event: MouseEvent) => void) | null = null;
  /** 'click' event listener callback to shift the cartesian grid at the clicked point */
  private shiftCartesianGridCallback: ((event: MouseEvent) => void) | null =
    null;
  /** 'click' event listener callback to show 3D distance between two clicked points */
  private show3DDistanceCallback: ((event: MouseEvent) => void) | null = null;
  /** 'contextmenu' event listener callback to stop shifting the cartesian grid */
  private stopShiftingCallback: (() => void) | null = null;

  /** Origin of the cartesian grid w.r.t. world origin */
  public origin: Vector3 = new Vector3(0, 0, 0);
  /** Scene export ignore list. */
  private ignoreList = [
    new AmbientLight().type,
    new DirectionalLight().type,
    new AxesHelper().type,
  ];
  /** Clipping planes for clipping geometry. */
  private clipPlanes: Plane[];
  /** Status of clipping intersection. */
  private clipIntersection: boolean;
  /** Store the 3D coordinates of first point to find 3D Distance */
  private prev3DCoord: Vector3 = new Vector3();
  /** Store the 2D coordinates of first point to find 3D Distance */
  private prev2DCoord: Vector2;
  /** Store the name of the object of first intersect while finding 3D Distance */
  private prevIntersectName: string = '';
  /** Canvas used for rendering the distance line */
  private distanceCanvas: HTMLCanvasElement;
  /** Color of the text to be displayed as per dark theme */
  private displayColor: string = 'black';
  /** Mousemove callback to draw dynamic distance line */
  private mousemoveCallback: ((event: MouseEvent) => void) | null = null;
  /** Stored keydown handler for cleanup. */
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  /** Scene point selected as the new grid origin. */
  readonly originChanged = new ActiveVariable<Vector3>();
  /** Whether the shifting of the grid is enabled */
  public shiftGrid: boolean = false;
  /** Notifies listeners when pointer shifting ends. */
  readonly stopShifting = new ActiveVariable<boolean>();

  /**
   * Create the three manager for three.js operations.
   * @param infoLogger Logger for logging data to the information panel.
   */
  constructor(private infoLogger: InfoLogger) {
    this.rendererManager = new RendererManager();
    this.loadingManager = new LoadingManager();
  }

  /**
   * Initializes the necessary three.js functionality.
   * @param configuration Configuration to customize different aspects.
   */
  public init(configuration: Configuration) {
    this.renderScheduler.enabled = configuration.renderOnDemand ?? true;
    // Set the clipping planes
    this.clipPlanes = [
      // these 2 planes are used internally for the clipping functionnality
      new Plane(new Vector3(0, 1, 0), 0),
      new Plane(new Vector3(0, -1, 0), 0),
    ];
    // Scene manager
    this.sceneManager = new SceneManager(this.ignoreList);
    // IO Managers
    this.exportManager = new ExportManager();
    this.importManager = new ImportManager(
      this.clipPlanes,
      SceneManager.EVENT_DATA_ID,
      SceneManager.GEOMETRIES_ID,
    );
    // Renderer manager
    this.rendererManager.init(configuration.elementId);
    // Controls manager
    this.controlsManager = new ControlsManager(
      this.rendererManager,
      configuration.defaultView,
      this.tweenGroup,
    );
    this.controlsManager.hideTubeTracksOnZoom(
      this.sceneManager.getScene(),
      200,
    );
    // Effects manager
    this.effectsManager = new EffectsManager(
      this.controlsManager.getMainCamera(),
      this.sceneManager.getScene(),
      this.rendererManager.getMainRenderer(),
    );
    // Animations manager
    this.animationsManager = new AnimationsManager(
      this.sceneManager.getScene(),
      this.controlsManager.getMainCamera(),
      this.rendererManager,
      this.tweenGroup,
    );
    // VR manager
    this.vrManager = new VRManager(this.sceneManager.getScene());
    // AR manager
    this.arManager = new ARManager(
      this.sceneManager.getScene(),
      this.controlsManager.getMainCamera() as PerspectiveCamera,
    );
    // XR user interface
    for (const xrManager of [this.vrManager, this.arManager]) {
      xrManager.setUI(this.xrUIManager);
      xrManager.pickObject = (ray) => this.selectXRObject(ray);
    }
    this.xrUIManager.onInfoClosed = () => this.clearXRSelection();
    this.xrUIManager.onGroundNeedsPlacing = () => this.placeXRGround();
    // Coloring manager
    this.colorManager = new ColorManager(this.sceneManager);
    // Selection manager
    this.getSelectionManager().init(
      () => {
        return this.controlsManager.getMainControls();
      },
      () => {
        return this.controlsManager.getOverlayControls();
      },
      () => {
        return this.rendererManager.getOverlayRenderer()?.domElement;
      },
      this.sceneManager.getScene(),
      this.effectsManager,
      this.infoLogger,
      this.tweenGroup,
    );
    // Set camera of the event display state
    new StateManager().setCamera(this.controlsManager.getMainCamera());

    this.controlsManager.initOverlayControls();
  }

  /**
   * Sets the color of the text displayed as per dark theme.
   */
  public setDarkColor(dark: boolean) {
    this.displayColor = dark ? 'white' : 'black';
  }

  /**
   * Updates controls
   * @returns If the controls moved a camera.
   */
  public updateControls(): boolean {
    const mainChanged = this.controlsManager.getMainControls().update();
    const overlayChanged =
      this.controlsManager.getOverlayControls()?.update() ?? false;
    // this.controlsManager.updateSync();
    return mainChanged || overlayChanged;
  }

  /**
   * Set up the animation loop of the renderer.
   * @param uiLoop Function to run on render for UI (stats) apart from three manager operations.
   */
  public setAnimationLoop(uiLoop: () => void) {
    this.uiLoop = uiLoop;
    this.addRenderRequestListeners();
    this.animationLoop = () => {
      this.uiLoop();
      const controlsChanged = this.updateControls();
      const changing = this.isPictureChanging() || controlsChanged;
      if (!this.renderScheduler.shouldRender(performance.now(), changing)) {
        // The next frame time must not include the frames that were not drawn.
        this.now_0 = null;
        return;
      }
      this.sceneManager.alignText(this.controlsManager.getMainCamera());
      this.render();
    };
    this.rendererManager.getMainRenderer().setAnimationLoop(this.animationLoop);
  }

  /**
   * Draw new frames for a change that the event display does not notice by itself,
   * e.g. when objects of the scene are changed directly.
   */
  public requestRender() {
    this.renderScheduler.requestRender();
  }

  /**
   * Set whether frames are only drawn when the picture changes.
   * @param renderOnDemand If false, every animation frame is drawn.
   */
  public setRenderOnDemand(renderOnDemand: boolean) {
    this.renderScheduler.enabled = renderOnDemand;
    this.requestRender();
  }

  /**
   * Check if the picture changes from one frame to the next by itself.
   * @returns If a camera moved, an animation is playing, a hover is waiting to be
   * processed or the selection outline is pulsing.
   */
  private isPictureChanging(): boolean {
    const cameraChanged = this.updateCameraState();
    return (
      cameraChanged ||
      this.tweenGroup.getAll().some((tween) => tween.isPlaying()) ||
      (this.selectionManager?.hasPendingIntersection() ?? false) ||
      (this.effectsManager?.isAnimating() ?? false)
    );
  }

  /**
   * Store the state of the cameras and check if it changed since the last frame.
   * @returns If a camera moved, turned or changed its projection.
   */
  private updateCameraState(): boolean {
    const state: number[] = [];
    for (const camera of [
      this.controlsManager.getMainCamera(),
      this.controlsManager.getOverlayCamera(),
    ]) {
      if (camera) {
        state.push(
          ...camera.position.toArray(),
          ...camera.quaternion.toArray(),
          ...camera.projectionMatrix.elements,
        );
      }
    }
    const changed =
      state.length !== this.lastCameraState.length ||
      state.some((value, i) => value !== this.lastCameraState[i]);
    this.lastCameraState = state;
    return changed;
  }

  /**
   * Draw new frames after user input or a resize, which may change the picture.
   */
  private addRenderRequestListeners() {
    if (this.renderRequestHandler) {
      return;
    }
    this.renderRequestHandler = () => this.requestRender();
    for (const type of ThreeManager.RENDER_REQUEST_EVENTS) {
      window.addEventListener(type, this.renderRequestHandler, {
        capture: true,
        passive: true,
      });
    }
    document.addEventListener('visibilitychange', this.renderRequestHandler);
  }

  /**
   * Remove the listeners added by addRenderRequestListeners.
   */
  private removeRenderRequestListeners() {
    if (!this.renderRequestHandler) {
      return;
    }
    for (const type of ThreeManager.RENDER_REQUEST_EVENTS) {
      window.removeEventListener(type, this.renderRequestHandler, {
        capture: true,
      });
    }
    document.removeEventListener('visibilitychange', this.renderRequestHandler);
    this.renderRequestHandler = null;
  }

  /**
   * Stop the animation loop from running.
   */
  public stopAnimationLoop() {
    this.rendererManager.getMainRenderer().setAnimationLoop(null);
  }

  /**
   * How many callers currently want rendering paused. A COUNT, not a flag:
   * two overlapping requests (a student pressing Enter twice) each pause and
   * resume around their own work, and with a boolean the first to finish would
   * resume the render loop while the second is still using the GPU, silently
   * removing the protection against the OS GPU watchdog.
   */
  private renderPauseCount = 0;

  /**
   * Pause the render loop to free the GPU for a heavy off-thread job, namely
   * in-browser model inference (#942). The WebGL render loop and WebLLM's
   * WebGPU compute share one physical GPU: if they contend, a single compute
   * pass can exceed the OS GPU-watchdog window (~2 s, Windows TDR), which resets
   * the driver, invalidates command buffers and blanks the canvas for ~2 s.
   * Pausing leaves the last frame on screen (a still detector, not a black one)
   * and lets inference finish under the watchdog. Idempotent.
   */
  public pauseRendering() {
    this.renderPauseCount++;
    if (this.renderPauseCount > 1) return; // already paused by another caller
    this.rendererManager.getMainRenderer().setAnimationLoop(null);
  }

  /**
   * Release one {@link pauseRendering} request, resuming the render loop only
   * once every caller has released. A stray resume (with nothing paused) is a
   * no-op rather than pushing the count negative.
   */
  public resumeRendering() {
    if (this.renderPauseCount === 0) return;
    this.renderPauseCount--;
    if (this.renderPauseCount > 0) return; // someone else still needs the GPU
    if (this.animationLoop) {
      this.rendererManager
        .getMainRenderer()
        .setAnimationLoop(this.animationLoop);
    }
  }

  /** Previous timestamp for frame time calculation. */
  now_0: any = null;
  /** Frame time delta calculation value. */
  vzl: any = null;
  /**
   * Render overlay renderer and effect composer, and update lights.
   */
  public render() {
    const now = performance.now();

    // Update TWEEN animations
    this.tweenGroup.update(now);

    // A fixed overlay keeps its camera, even if it was also linked
    if (
      this.controlsManager.isOverlayLinked() &&
      !this.rendererManager.isFixedOverlay()
    )
      this.controlsManager.syncOverlayFromMain();

    if (this.controlsManager.getOverlayCamera()) {
      this.sceneManager.updateLights(this.controlsManager.getOverlayCamera());
      this.rendererManager.render(
        this.sceneManager.getScene(),
        this.controlsManager.getOverlayCamera(),
      );
    }
    this.updateXRUIPreview(now);
    this.sceneManager.updateLights(this.controlsManager.getMainCamera());
    this.effectsManager.render(
      this.sceneManager.getScene(),
      this.controlsManager.getMainCamera(),
    );

    // Process stacked intersection events with dynamic frame skipping
    const selectionManager = this.getSelectionManager();
    if (selectionManager) {
      const deltaTime = this.vzl || 16; // Use calculated delta or fallback to ~60fps
      selectionManager.processStackedIntersection(deltaTime);
    }

    if (this.now_0) this.vzl = now - this.now_0;
    this.now_0 = now;
  }

  /**
   * Minimally render without any post-processing.
   * @param xrManager Manager for XR operations.
   */
  public xrRender(xrManager: XRManager) {
    this.uiLoop();
    const now = performance.now();
    // The normal render loop, which runs the animations, can stand still
    // during a session
    this.tweenGroup.update(now);
    // Capped, so a pause of the session does not become a leap
    const delta = Math.min((now - this.xrLastFrameTime) / 1000, 0.1);
    this.xrLastFrameTime = now;
    xrManager.update(delta, now);
    this.updateXRGround(now);
    this.rendererManager
      .getMainRenderer()
      .render(this.sceneManager.getScene(), xrManager.getXRCamera());
    // The light directs towards origin
    this.sceneManager.updateLights(xrManager.getXRCamera());
  }

  /**
   * Get the scene manager and create if it doesn't exist.
   * @returns The scene manager for managing different aspects and elements of the scene.
   */
  public getSceneManager(): SceneManager {
    if (!this.sceneManager) {
      this.sceneManager = new SceneManager(this.ignoreList);
    }
    return this.sceneManager;
  }

  /**
   * Get the renderer manager for accessing renderer-related functions.
   * @returns The renderer manager.
   */
  public getRendererManager(): RendererManager {
    return this.rendererManager;
  }

  /**
   * Get the controls manager for accessing camera controls.
   * @returns The controls manager.
   */
  public getControlsManager(): ControlsManager {
    return this.controlsManager;
  }

  /**
   * Sets controls to auto rotate.
   * @param autoRotate If the controls are to be automatically rotated or not.
   */
  public autoRotate(autoRotate: boolean) {
    this.controlsManager.getMainControls().autoRotate = autoRotate;
  }

  /**
   * Helper function to filter out invalid ray intersect
   */
  private filterRayIntersect() {
    if (this.stateManager == null) {
      this.stateManager = new StateManager();
    }

    if (this.isEventData == null) {
      this.isEventData = (elem) => {
        let event = false;
        elem.object.traverseAncestors((elem2) => {
          if (elem2.name == 'EventData') {
            event = true;
          }
        });
        return event;
      };
    }

    if (this.isVisible == null) {
      this.isVisible = (elem) => {
        if (elem.object?.userData?.clippingEnabled === false) {
          return true;
        }
        let visible = false;
        if (this.clipPlanes.length > 0) {
          if (this.clipIntersection) {
            if (
              !this.clipPlanes.every((elem2) => {
                return elem2.distanceToPoint(elem.point) < 0;
              })
            ) {
              visible = true;
            }
          } else {
            if (
              this.clipPlanes.every((elem2) => {
                return elem2.distanceToPoint(elem.point) > 0;
              })
            ) {
              visible = true;
            }
          }
        }
        return visible;
      };
    }
  }

  /**
   * Update the grid origin and notify listeners.
   */
  public originChangedEmit(origin: Vector3) {
    this.origin = origin;
    this.originChanged.update(origin);
  }

  /**
   * Returns the mainIntersect upon clicking a point
   */
  private getMainIntersect(
    event: MouseEvent,
  ): Intersection<Object3D<Object3DEventMap>> | null {
    const camera = this.controlsManager.getMainCamera();
    const scene = this.sceneManager.getScene();
    const raycaster = new Raycaster();
    const mousePosition = new Vector2();

    mousePosition.x = (event.clientX / window.innerWidth) * 2 - 1;
    mousePosition.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mousePosition, camera);
    // Hidden groups are skipped with everything inside of them
    const visibleObjects: Object3D[] = [];
    scene.traverseVisible((object) => visibleObjects.push(object));
    const intersects = raycaster.intersectObjects(visibleObjects, false);

    let mainIntersect = null;
    if (intersects.length > 0 && !this.stateManager.clippingEnabled.value) {
      for (const intersect of intersects) {
        if (
          intersect.object.name == 'gridline' ||
          intersect.object.name == 'XYZ Labels'
        ) {
          continue;
        } else {
          mainIntersect = intersect;
          break;
        }
      }
    } else {
      for (const intersect of intersects) {
        if (
          intersect.object.name == 'gridline' ||
          intersect.object.name == 'XYZ Labels'
        ) {
          continue;
        } else if (this.isEventData(intersect)) {
          mainIntersect = intersect;
          break;
        } else if (this.isVisible(intersect)) {
          mainIntersect = intersect;
          break;
        }
      }
    }
    return mainIntersect;
  }

  /**
   * Show 3D coordinates where the mouse pointer clicks
   * @param show If the coordinates are to be shown or not.
   */
  public show3DMousePoints(show: boolean) {
    // this.origin = origin;
    this.filterRayIntersect();

    if (this.show3DPointsCallback == null) {
      this.show3DPointsCallback = (event) => {
        const mainIntersect = this.getMainIntersect(event);
        if (mainIntersect != null) {
          const initialCoord = mainIntersect.point;
          const finalCoord = new Vector3();
          finalCoord.subVectors(initialCoord, this.origin);

          const app = document.getElementsByTagName('app-root')[0];

          const p = document.createElement('p');
          p.id = '3dcoordinates';
          p.innerHTML = `${
            mainIntersect.object.name
          }:\r\n\tOriginal (cm): (${Math.round(
            initialCoord.x / 10,
          )}, ${Math.round(initialCoord.y / 10)}, ${Math.round(
            initialCoord.z / 10,
          )})`;

          if (this.origin.x != 0 || this.origin.y != 0 || this.origin.z != 0) {
            p.innerHTML += `\r\n\tCompared to grid (cm): (${Math.round(
              finalCoord.x / 10,
            )}, ${Math.round(finalCoord.y / 10)}, ${Math.round(
              finalCoord.z / 10,
            )})`;
          }

          p.style.whiteSpace = 'pre';
          p.style.color = this.displayColor;
          p.style.position = 'absolute';
          p.style.top = `${event.clientY + 10}px`;
          p.style.left = `${event.clientX + 10}px`;

          const div = document.createElement('div');
          div.id = 'circledDot';
          div.style.width = '1rem';
          div.style.height = '1rem';
          div.style.position = 'absolute';
          div.style.top = `calc(${event.clientY}px - 0.5rem)`;
          div.style.left = `calc(${event.clientX}px - 0.5rem)`;
          div.style.border = `2px solid ${this.displayColor}`;
          div.style.borderRadius = '0.5rem';
          div.innerHTML = `
            <div 
              style = "
                background-color: ${this.displayColor}; 
                margin-top: calc(0.3rem - 1.5px);
                margin-left: calc(0.3rem - 1.5px); 
                width: 0.4rem; 
                height: 0.4rem; 
                border-radius: 0.5rem;
              "
            ></div>`;

          app?.appendChild(p);
          app?.appendChild(div);

          setTimeout(() => {
            document.getElementById('3dcoordinates')?.remove();
            document.getElementById('circledDot')?.remove();
          }, 3000);
        }
      };
    }

    if (show && this.show3DPointsCallback) {
      window.addEventListener('click', this.show3DPointsCallback);
    } else if (this.show3DPointsCallback) {
      window.removeEventListener('click', this.show3DPointsCallback);
    }
  }

  /**
   * Show 3D Distance between any two clicked points
   */
  public show3DDistance(show: boolean) {
    this.prev3DCoord = new Vector3();
    this.prev2DCoord = new Vector2();
    this.prevIntersectName = '';
    this.filterRayIntersect();

    if (this.show3DDistanceCallback == null) {
      this.mousemoveCallback = this.drawLine.bind(this);
      this.show3DDistanceCallback = (event) => {
        const mainIntersect = this.getMainIntersect(event);
        if (mainIntersect != null) {
          if (!this.prevIntersectName) {
            this.prev3DCoord = mainIntersect.point;
            this.prev2DCoord = new Vector2(event.clientX, event.clientY);
            this.prevIntersectName = mainIntersect.object.name;

            // add a new canvas to add distance
            const app = document.getElementsByTagName('app-root')[0];
            if (this.distanceCanvas == null) {
              this.distanceCanvas = document.createElement('canvas');
              this.distanceCanvas.id = '3Ddistance';
              this.distanceCanvas.width = window.innerWidth;
              this.distanceCanvas.height = window.innerHeight;
              this.distanceCanvas.style.position = 'absolute';
              this.distanceCanvas.style.bottom = '0';
            }
            app?.appendChild(this.distanceCanvas);

            const ctx = this.distanceCanvas.getContext('2d');
            if (ctx) {
              ctx.strokeStyle = this.displayColor;
              ctx.lineWidth = 2;
              ctx.fillStyle = this.displayColor;
              ctx.beginPath();
              ctx.arc(
                this.prev2DCoord.x,
                this.prev2DCoord.y,
                7,
                0,
                2 * Math.PI,
              );
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(
                this.prev2DCoord.x,
                this.prev2DCoord.y,
                3,
                0,
                2 * Math.PI,
              );
              ctx.fill();
            }

            if (this.mousemoveCallback) {
              window.addEventListener('mousemove', this.mousemoveCallback);
            }
          } else {
            if (this.mousemoveCallback) {
              window.removeEventListener('mousemove', this.mousemoveCallback);
            }
            const distance =
              mainIntersect.point.distanceTo(this.prev3DCoord) / 10;

            // draw distance line
            this.drawLine(event);
            const ctx = this.distanceCanvas.getContext('2d');
            if (ctx) {
              ctx.beginPath();
              ctx.arc(event.clientX, event.clientY, 7, 0, 2 * Math.PI);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(event.clientX, event.clientY, 3, 0, 2 * Math.PI);
              ctx.fill();

              // render the distance and the names of initial and final intersect
              ctx.font = '15px Arial';

              let x1 = this.prev2DCoord.x,
                x2 = event.clientX;

              const y1 = this.prev2DCoord.y,
                y2 = event.clientY;

              const x_center = (x1 + x2) / 2,
                y_center = (y1 + y2) / 2;
              const d = 25;
              const m = (x1 - x2) / (y2 - y1);
              const delta_x = d / Math.sqrt(1 + m * m);
              const delta_y = m * delta_x;
              const x3 = x_center + delta_x;
              const y3 = y_center + delta_y;

              if (this.prev2DCoord.x > event.clientX) {
                x1 = this.prev2DCoord.x + 20;
                x2 =
                  event.clientX -
                  ctx.measureText(mainIntersect.object.name).width -
                  20;
              } else {
                x1 =
                  this.prev2DCoord.x -
                  ctx.measureText(this.prevIntersectName).width -
                  20;
                x2 = event.clientX + 20;
              }

              ctx.fillText(this.prevIntersectName, x1, y1);
              ctx.fillText(mainIntersect.object.name, x2, y2);
              ctx.fillText(distance.toFixed(2).toString() + 'cm', x3, y3);

              // remove the canvas after some time
              setTimeout(() => {
                if (document.getElementById('3Ddistance') != null) {
                  document.getElementById('3Ddistance')?.remove();
                }
                this.distanceCanvas
                  .getContext('2d')
                  ?.clearRect(
                    0,
                    0,
                    this.distanceCanvas.width,
                    this.distanceCanvas.height,
                  );
              }, 3000);

              // reset the parameters for the next pair of clicked points
              this.prevIntersectName = '';
            }
          }
        }
      };
    }

    if (show && this.show3DDistanceCallback) {
      window.addEventListener('click', this.show3DDistanceCallback);
    } else {
      if (this.show3DDistanceCallback) {
        window.removeEventListener('click', this.show3DDistanceCallback);
      }
      if (this.mousemoveCallback) {
        window.removeEventListener('mousemove', this.mousemoveCallback);
      }
      if (document.getElementById('3Ddistance') != null) {
        document.getElementById('3Ddistance')?.remove();
      }
      if (this.distanceCanvas != null) {
        this.distanceCanvas
          .getContext('2d')
          ?.clearRect(
            0,
            0,
            this.distanceCanvas.width,
            this.distanceCanvas.height,
          );
      }
    }
  }

  /**
   * function to dynamically draw the distance line from the prev2DCoord
   */
  private drawLine(finalPoint: MouseEvent) {
    const ctx = this.distanceCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(
        0,
        0,
        this.distanceCanvas.width,
        this.distanceCanvas.height,
      );
      ctx.beginPath();
      ctx.moveTo(this.prev2DCoord.x, this.prev2DCoord.y);
      ctx.lineTo(finalPoint.clientX, finalPoint.clientY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.prev2DCoord.x, this.prev2DCoord.y, 7, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.prev2DCoord.x, this.prev2DCoord.y, 3, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  /**
   * Shifts the cartesian grid at a clicked point
   */
  public shiftCartesianGrid() {
    // End a shift that is still active, so whoever started it is told through
    // `stopShifting` and can release its subscriptions.
    this.stopShiftingCallback?.();

    this.shiftGrid = true;
    this.filterRayIntersect();

    if (this.shiftCartesianGridCallback == null) {
      this.shiftCartesianGridCallback = (event) => {
        const mainIntersect = this.getMainIntersect(event);
        if (mainIntersect != null) {
          this.originChangedEmit(mainIntersect.point);
        }
      };
    }

    // Drop the listeners from a previous shift before adding new ones, so
    // repeated shifts do not stack up duplicate handlers on window.
    this.removeShiftGridListeners();

    this.stopShiftingCallback = () => {
      this.stopShifting.update(true);
      this.shiftGrid = false;
      this.removeShiftGridListeners();
    };

    if (this.shiftCartesianGridCallback) {
      window.addEventListener('click', this.shiftCartesianGridCallback);
    }
    window.addEventListener('contextmenu', this.stopShiftingCallback);
  }

  /**
   * Remove the window listeners used while shifting the cartesian grid.
   */
  private removeShiftGridListeners() {
    if (this.shiftCartesianGridCallback) {
      window.removeEventListener('click', this.shiftCartesianGridCallback);
    }
    if (this.stopShiftingCallback) {
      window.removeEventListener('contextmenu', this.stopShiftingCallback);
      this.stopShiftingCallback = null;
    }
  }

  /**
   * Enables geometries to be clipped with clipping planes.
   * @param clippingEnabled If the the geometry clipping is to be enabled or disabled.
   */
  public setClipping(clippingEnabled: boolean) {
    this.rendererManager.setLocalClippingEnabled(clippingEnabled);
  }

  /**
   * Sets whether a specific geometry object is affected by clipping planes (slicing).
   * @param object The geometry Object3D to include in or exclude from clipping.
   * @param clippingEnabled Whether clipping should be enabled (true) or disabled (false) for this geometry.
   */
  public setGeometryClipping(object: Object3D, clippingEnabled: boolean) {
    if (!object) {
      return;
    }
    object.userData = {
      ...object.userData,
      clippingEnabled,
    };
    object.traverse((child) => {
      child.userData = {
        ...child.userData,
        clippingEnabled,
      };
      if (child instanceof Mesh && child.material) {
        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const material of materials) {
          if (material instanceof Material) {
            material.clippingPlanes = clippingEnabled ? this.clipPlanes : [];
            material.clipIntersection = this.clipIntersection;
            material.needsUpdate = true;
          }
        }
      }
    });
  }

  /**
   * Rotate clipping planes according to the starting and opening angles.
   * @param startingAngle The starting angle of clipping.
   * @param openingAngle The opening angle of clipping.
   */
  public setClippingAngle(startingAngle: number, openingAngle: number) {
    const startingAngleQuaternion = new Quaternion();
    startingAngleQuaternion.setFromAxisAngle(
      new Vector3(0, 0, 1),
      (startingAngle * Math.PI) / 180,
    );
    this.clipPlanes[0].normal
      .set(0, -1, 0)
      .applyQuaternion(startingAngleQuaternion);
    const openingAngleQuaternion = new Quaternion();
    openingAngleQuaternion.setFromAxisAngle(
      new Vector3(0, 0, 1),
      ((startingAngle + openingAngle) * Math.PI) / 180,
    );
    this.clipPlanes[1].normal
      .set(0, 1, 0)
      .applyQuaternion(openingAngleQuaternion);
    // In case the openingAngle is crossing the 180 degree boundary
    // we need to switch between intersection (< 180) and union (> 180)
    // for clipping planes. This has to be applied to all children in the tree
    const isClipIntersectionInvalid =
      (this.clipIntersection && openingAngle > 180) ||
      (!this.clipIntersection && openingAngle < 180);
    if (isClipIntersectionInvalid) {
      this.clipIntersection = openingAngle < 180;
      this.sceneManager.getGeometries().traverse((child) => {
        if (child instanceof Mesh) {
          if (child.material instanceof Material) {
            child.material.clipIntersection = this.clipIntersection;
          }
        }
      });
    }
  }

  /**
   * Animates camera transform.
   * @param cameraPosition End position.
   * @param cameraTarget End target.
   * @param duration Duration of an animation in seconds.
   */
  public animateCameraTransform(
    cameraPosition: number[],
    cameraTarget: number[],
    duration: number,
  ) {
    this.animateCameraPosition(cameraPosition, duration);
    this.animateCameraTarget(cameraTarget, duration);
  }

  // *************************************
  // * Functions redirection From ControlsManager. *
  // *************************************

  /**
   * Whether the main camera is currently orthographic.
   *
   * Reverting is a flip, so a caller that wants a PARTICULAR projection (an
   * agent repeating a request, or a student saying "switch to orthographic"
   * twice) needs to read the state before deciding to act.
   * @returns True when the main camera is an OrthographicCamera.
   */
  public isMainCameraOrthographic(): boolean {
    return this.controlsManager.getMainCamera() instanceof OrthographicCamera;
  }

  /**
   * Reverts the main camera type between PerspectiveCamera and OrthographicCamera.
   * @returns True if the camera is now an OrthographicCamera, false if it's a PerspectiveCamera.
   */
  public revertMainCamera(): boolean {
    this.controlsManager.revertCameraType(this.controlsManager.getMainCamera());
    this.updateActiveCamera();
    return this.controlsManager.getMainCamera() instanceof OrthographicCamera;
  }

  /**
   * Reverts the overlay camera type between PerspectiveCamera and OrthographicCamera.
   * @returns True if the camera is now an OrthographicCamera, false if it's a PerspectiveCamera.
   */
  public revertOverlayCamera(): boolean {
    this.controlsManager.revertCameraType(
      this.controlsManager.getOverlayCamera(),
    );
    return (
      this.controlsManager.getOverlayCamera() instanceof OrthographicCamera
    );
  }

  /**
   * Links the overlay camera controls to follow the main camera controls.
   * When linked, the overlay camera will mirror the main camera's position and orientation.
   */
  public linkOverlayToMain() {
    this.controlsManager.linkOverlayToMain();
  }

  /**
   * Checks if the overlay camera is currently linked to the main camera.
   * @returns True if the overlay is linked to the main camera, false otherwise.
   */
  public isOverlayLinked(): boolean {
    return this.controlsManager.isOverlayLinked();
  }

  /**
   * Initializes the overlay camera controls.
   * Sets up the necessary controls for the overlay camera view.
   */
  public initOverlayControls() {
    this.controlsManager.initOverlayControls();
  }

  /**
   * Readapts the overlay camera's aspect ratio to match new dimensions.
   * @param ratio The new aspect ratio to apply to the overlay camera.
   */
  public readaptOverlayAspectRatio(ratio: number) {
    this.controlsManager.readaptOverlayAspectRatio(ratio);
  }

  /**
   * Synchronizes the overlay camera viewport with the specified ratios.
   * @param widthRatio The width ratio for the overlay viewport.
   * @param heightRatio The height ratio for the overlay viewport.
   */
  public syncOverlayViewPort(widthRatio: number, heightRatio: number) {
    this.controlsManager.syncOverlayViewPort(
      widthRatio,
      heightRatio,
      !this.isOverlayLinked(),
    );
  }

  /**
   * Switches the contexts between main and overlay cameras.
   * Allows toggling focus between the main view and overlay view.
   */
  public switchContexts() {
    this.controlsManager.switchContexts();
    this.updateActiveCamera();
  }

  /**
   * Pass the main camera on to the managers which keep it and to the labels,
   * since switching the view creates a new one.
   */
  private updateActiveCamera() {
    const camera = this.controlsManager.getMainCamera();
    this.animationsManager.setCamera(camera);
    new StateManager().setCamera(camera);
    this.getSceneManager().setLabelControls(
      this.controlsManager.getMainControls(),
    );
  }

  /**
   * Synchronizes the overlay camera view from the main camera.
   * Updates the overlay camera to match the main camera's current state.
   */
  public syncOverlayFromMain() {
    this.controlsManager.syncOverlayFromMain();
  }

  // *************************************
  // * Functions for loading geometries. *
  // *************************************

  /**
   * Loads an OBJ (.obj) geometry from the given filename.
   * @param filename Path to the geometry.
   * @param name Name given to the geometry.
   * @param color Color to initialize the geometry.
   * @param doubleSided Renders both sides of the material.
   * @param initiallyVisible Whether the geometry is initially visible or not.
   * @param setFlat Whether object should be flat-shaded or not.
   * @returns Promise for loading the geometry.
   */
  public async loadOBJGeometry(
    filename: string,
    name: string,
    color: any,
    doubleSided: boolean,
    initiallyVisible: boolean = true,
    setFlat: boolean = true,
  ): Promise<GeometryUIParameters> {
    const geometries = this.sceneManager.getGeometries();
    const geometryUIParameters = await this.importManager.loadOBJGeometry(
      filename,
      name,
      color,
      doubleSided,
      setFlat,
    );

    const { object } = geometryUIParameters;
    object.visible = initiallyVisible;
    geometries.add(object);
    this.requestRender();

    return geometryUIParameters;
  }

  /**
   * Loads a GLTF (.gltf) scene/geometry from the given URL.
   * @param sceneUrl URL to the GLTF (.gltf) file.
   * @param name Name given to the geometry. If empty Name will be taken from the geometry itself
   * @param menuNodeName Name of the menu where to add the scene in the gui
   * @param scale Scale of the geometry.
   * @param initiallyVisible Whether the geometry is initially visible or not.
   * @param signal Signal to cancel the download.
   * @returns Promise for loading the geometry.
   */
  public async loadGLTFGeometry(
    sceneUrl: any,
    name: string,
    menuNodeName: string,
    scale: number,
    initiallyVisible: boolean,
    signal?: AbortSignal,
  ): Promise<GeometryUIParameters[]> {
    const geometries = this.sceneManager.getGeometries();

    const allGeometriesUIParameters = await this.importManager.loadGLTFGeometry(
      sceneUrl,
      name,
      menuNodeName,
      scale,
      initiallyVisible,
      signal,
    );

    for (const { object } of allGeometriesUIParameters) {
      geometries.add(object);
      this.infoLogger.add(name, 'Loaded GLTF scene');
    }
    this.requestRender();

    return allGeometriesUIParameters;
  }

  /**
   * Parses and loads a geometry in OBJ (.obj) format.
   * @param geometry Geometry in OBJ (.obj) format.
   * @param name Name given to the geometry.
   * @param initiallyVisible Whether the geometry is initially visible or not.
   */
  public parseOBJGeometry(
    geometry: string,
    name: string,
    initiallyVisible: boolean = true,
  ): GeometryUIParameters {
    const geometries = this.sceneManager.getGeometries();
    const object = this.importManager.parseOBJGeometry(geometry, name);
    object.visible = initiallyVisible;
    geometries.add(object);
    this.requestRender();

    return { object: object };
  }

  /**
   * Parses and loads a geometry in GLTF (.gltf or .glb) format.
   * also supports zip files of the above
   * @param file Geometry file in GLTF (.gltf or .glb) format.
   * @returns Promise for loading the geometry.
   */
  public async parseGLTFGeometry(file: File): Promise<GeometryUIParameters[]> {
    const allGeometriesUIParameters =
      await this.importManager.parseGLTFGeometry(file);

    for (const { object } of allGeometriesUIParameters) {
      this.sceneManager.getGeometries().add(object);
      this.infoLogger.add(file.name, 'Parsed GLTF geometry');
    }
    this.requestRender();

    return allGeometriesUIParameters;
  }

  /**
   * Parses and loads a scene in Phoenix (.phnx) format.
   * @param scene Geometry in Phoenix (.phnx) format.
   * @returns Promise for the geometries of the scene, once it has loaded.
   */
  public async parsePhnxScene(scene: any): Promise<Object3D[]> {
    const { geometries, eventData } =
      await this.importManager.parsePhnxScene(scene);
    const loadedGeometries = [...(geometries?.children ?? [])];

    // The scene already has a group for the geometries and one for the event
    // data, which the menu and clearEventData() use, so fill those.
    for (const geometry of loadedGeometries) {
      this.sceneManager.getGeometries().attach(geometry);
    }
    for (const typeGroup of [...(eventData?.children ?? [])]) {
      this.sceneManager.getEventData().attach(typeGroup);
    }

    this.requestRender();

    return loadedGeometries;
  }

  /**
   * Loads geometries from JSON.
   * @param json JSON or URL to JSON file of the geometry.
   * @param name Name of the geometry or group of geometries.
   * @param scale Scale of the geometry.
   * @param doubleSided Renders both sides of the material.
   * @param initiallyVisible Whether the geometry is initially visible or not.
   * @returns Promise for loading the geometry.
   */
  public async loadJSONGeometry(
    json: string | { [key: string]: any },
    name: string,
    scale?: number,
    doubleSided?: boolean,
    initiallyVisible: boolean = true,
  ): Promise<GeometryUIParameters> {
    const geometries = this.sceneManager.getGeometries();
    const { object } = await this.importManager.loadJSONGeometry(
      json,
      name,
      scale,
      doubleSided,
    );
    object.visible = initiallyVisible;
    geometries.add(object);
    this.requestRender();

    return { object };
  }

  /**
   * Exports scene to OBJ file format.
   */
  public exportSceneToOBJ() {
    const scene = this.sceneManager.getCleanScene();
    this.exportManager.exportSceneToOBJ(scene);
  }

  /**
   * Exports scene as phoenix format, allowing to
   * load it later and recover the saved configuration.
   */
  public exportPhoenixScene() {
    const scene = this.sceneManager.getCleanScene();
    this.exportManager.exportPhoenixScene(
      scene,
      this.sceneManager.getEventData(),
      this.sceneManager.getGeometries(),
    );
  }

  /**
   * Fixes the camera position of the overlay view.
   * @param fixed Whether the overlay view is to be fixed or not.
   */
  public fixOverlayView(fixed: boolean) {
    this.rendererManager.setFixOverlay(fixed);
    // Stop the user from moving the camera of a fixed overlay
    const overlayControls = this.controlsManager.getOverlayControls();
    if (overlayControls) {
      overlayControls.enabled = !fixed;
    }
    // Remember what the overlay was showing so that it can be refreshed
    // with a new event without following later changes of the main view.
    this.fixedOverlayVisibility = fixed
      ? this.sceneManager.captureVisibilitySnapshot()
      : undefined;
  }

  /**
   * Redraw a fixed overlay once, so that it shows the current event.
   * The overlay keeps its camera and the visibility it had when it was fixed.
   * Does nothing if the overlay is not fixed.
   */
  public refreshFixedOverlay() {
    const camera = this.controlsManager.getOverlayCamera();
    if (
      !this.rendererManager.isFixedOverlay() ||
      !this.fixedOverlayVisibility ||
      !camera
    ) {
      return;
    }
    const restoreVisibility = this.sceneManager.applyVisibilitySnapshot(
      this.fixedOverlayVisibility,
    );
    try {
      this.sceneManager.updateLights(camera);
      this.rendererManager.renderOverlayOnce(
        this.sceneManager.getScene(),
        camera,
      );
    } finally {
      restoreVisibility();
    }
  }

  /**
   * Initializes the object which will show information of the selected geometry/event data.
   * @param selectedObject Object to display the data.
   */
  public setSelectedObjectDisplay(selectedObject: {
    name: string;
    attributes: any[];
  }) {
    this.getSelectionManager().setSelectedObject(selectedObject);
  }

  /**
   * Set event data depthTest to enable or disable if event data should show on top of geometry.
   * @param value A boolean to specify if depthTest is to be enabled or disabled.
   */
  public eventDataDepthTest(value: boolean) {
    this.sceneManager.eventDataDepthTest(value);
  }

  /**
   * Toggles the ability of selecting geometries/event data by clicking on the screen.
   * @param enable Value to enable or disable the functionality.
   */
  public enableSelecting(enable: boolean) {
    this.getSelectionManager().setSelecting(enable);
  }

  /**
   * Clears event data of the scene.
   * Also clears all selections and hover outlines to prevent stale references
   * to disposed mesh objects in the OutlinePass.
   */
  public clearEventData() {
    this.requestRender();
    if (this.selectionManager) {
      this.selectionManager.clearAllSelections();
    }
    if (this.effectsManager) {
      this.effectsManager.setHoverOutline(null);
    }

    this.sceneManager.clearEventData();
  }

  /**
   * Adds group of an event data type to the main group containing event data.
   * @param typeName Type of event data.
   * @returns Three.js group containing the type of event data.
   */
  addEventDataTypeGroup(typeName: string): Group {
    return this.sceneManager.addEventDataTypeGroup(typeName);
  }

  /**
   * Extend or reset track collection geometries to a specified radius.
   * Clears selections first so OutlinePass doesn't reference stale geometry.
   *
   * @param collectionName Name of the track collection to extend.
   * @param radius The radius to extend tracks to.
   * @param enable Whether to enable extension (true) or reset to original (false).
   */
  public extendCollectionTracks(
    collectionName: string,
    radius: number,
    enable: boolean,
  ) {
    if (this.selectionManager) {
      this.selectionManager.clearAllSelections();
    }
    if (this.effectsManager) {
      this.effectsManager.setHoverOutline(null);
    }

    this.sceneManager.extendCollectionTracks(collectionName, radius, enable);
  }

  /**
   * Scale the line width of all the tracks in a track collection.
   * Clears selections first so OutlinePass doesn't reference stale geometry.
   *
   * @param collectionName Name of the track collection to change the line width of.
   * @param scale Factor to multiply the line width of the tracks with.
   */
  public setCollectionLineWidthScale(collectionName: string, scale: number) {
    if (this.selectionManager) {
      this.selectionManager.clearAllSelections();
    }
    if (this.effectsManager) {
      this.effectsManager.setHoverOutline(null);
    }

    this.sceneManager.setCollectionLineWidthScale(collectionName, scale);
  }

  /**
   * Sets the renderer to be used to render the event display on the overlayed canvas.
   * @param overlayCanvas An HTML canvas on which the overlay renderer is to be set.
   */
  public setOverlayRenderer(overlayCanvas: HTMLCanvasElement) {
    if (this.rendererManager) {
      this.rendererManager.setOverlayRenderer(overlayCanvas);

      // Update selection manager to handle overlay canvas events
      this.getSelectionManager().updateOverlayListeners();
    }
  }

  /**
   * get the renderer to be used to render the event display on the overlayed canvas.
   * @returns renderer responsible for the overlay. Should not be called before setting it.
   */
  public getOverlayRenderer() {
    return this.rendererManager.getOverlayRenderer();
  }

  /**
   * Zoom all the cameras by a specific zoom factor.
   * The factor may either be smaller (zoom in) or greater (zoom out) than 1.
   * @param zoomFactor The factor to zoom by.
   * @param zoomTime The time it takes for a zoom animation to complete.
   */
  public zoomTo(zoomFactor: number, zoomTime: number) {
    this.controlsManager.zoomTo(zoomFactor, zoomTime);
  }

  // ********************************
  // * Private auxiliary functions. *
  // ********************************

  /**
   * Get the selection manager. Public so external integrations (e.g. the
   * masterclass panel) can hook into hover and click events directly.
   * @returns Selection manager responsible for managing selection of 3D objects.
   */
  public getSelectionManager(): SelectionManager {
    if (!this.selectionManager) {
      this.selectionManager = new SelectionManager();
    }
    return this.selectionManager;
  }

  /**
   * Animates camera position.
   * @param cameraPosition End position.
   * @param duration Duration of an animation in seconds.
   */
  private animateCameraPosition(cameraPosition: number[], duration: number) {
    const posAnimation = new Tween(
      this.controlsManager.getMainCamera().position,
      this.tweenGroup,
    );
    posAnimation.to(
      {
        x: cameraPosition[0],
        y: cameraPosition[1],
        z: cameraPosition[2],
      },
      duration,
    );
    posAnimation.start();
  }

  /**
   * Animates camera target.
   * @param cameraTarget End target.
   * @param duration Duration of an animation in seconds.
   */
  private animateCameraTarget(cameraTarget: number[], duration: number) {
    const rotAnimation = new Tween(
      this.controlsManager.getMainControls().target,
      this.tweenGroup,
    );
    rotAnimation.to(
      {
        x: cameraTarget[0],
        y: cameraTarget[1],
        z: cameraTarget[2],
      },
      duration,
    );
    rotAnimation.start();
  }

  /**
   * Get the uuid of the currently selected object.
   * @returns uuid of the currently selected object.
   */
  public getActiveObjectId(): ActiveVariable<string> {
    return this.getSelectionManager().getActiveObjectId();
  }

  /**
   * Move the camera to look at the object with the given uuid.
   * @param uuid uuid of the object.
   * @param detector whether the function is for detector objects or event data
   */
  public lookAtObject(uuid: string, detector: boolean = false) {
    if (detector == true) {
      this.controlsManager.lookAtObject(
        uuid,
        this.getSceneManager().getGeometries(),
        1000,
      );
    } else {
      this.controlsManager.lookAtObject(
        uuid,
        this.getSceneManager().getEventData(),
        0,
      );
    }
  }

  /**
   * Get position of object from UUID.
   * @param uuid UUID of the object.
   * @returns Position of the 3D object.
   */
  public getObjectPosition(uuid: string): Vector3 {
    return this.controlsManager.getObjectPosition(
      uuid,
      this.getSceneManager().getScene(),
    );
  }

  /**
   * Highlight the object with the given uuid by giving it an outline.
   * @param uuid uuid of the object.
   * @param detector whether the function is for detector objects or event data.
   */
  public highlightObject(uuid: string, detector: boolean = false) {
    if (detector == true) {
      this.selectionManager.highlightObject(
        uuid,
        this.getSceneManager().getGeometries(),
      );
    } else {
      this.selectionManager.highlightObject(
        uuid,
        this.getSceneManager().getEventData(),
      );
    }
  }

  /**
   * Enable the highlighting of the objects.
   */
  public enableHighlighting() {
    this.selectionManager.enableHighlighting();
  }

  /**
   * Disable the highlighting of the objects.
   */
  public disableHighlighting() {
    this.selectionManager.disableHighlighting();
  }

  /**
   * Enable keyboard controls for some Three service operations.
   */
  public enableKeyboardControls() {
    // Remove previous keydown listener if exists
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
    }

    // Store and add new keydown listener
    this.keydownHandler = (e: KeyboardEvent) => {
      if (e.shiftKey && !isEditableTarget(e.target)) {
        switch (e.code) {
          case 'KeyR': // shift + "r"
            this.autoRotate(!this.controlsManager.getMainControls().autoRotate);
            break;
          case 'Equal': // shift + "+"
            this.zoomTo(1 / 1.2, 100);
            break;
          case 'Minus': // shift + "-"
            this.zoomTo(1.2, 100);
            break;
          case 'KeyV': {
            this.revertMainCamera();
            break;
          }
        }
      }
    };
    document.addEventListener('keydown', this.keydownHandler);
  }

  /**
   * Animate the camera through the event scene.
   * @param startPos Start position of the translation animation.
   * @param tweenDuration Duration of each tween in the translation animation.
   * @param onAnimationEnd Callback when the last animation ends.
   */
  public animateThroughEvent(
    startPos: number[],
    tweenDuration: number,
    onAnimationEnd?: () => void,
  ) {
    this.animationsManager.animateThroughEvent(
      startPos,
      tweenDuration,
      onAnimationEnd,
    );
  }

  /**
   * Animate scene by animating camera through the scene and animating event collision.
   * @param animationPreset Preset for animation including positions to go through and
   * event collision animation options.
   * @param onEnd Function to call when the animation ends.
   */
  public animatePreset(animationPreset: AnimationPreset, onEnd?: () => void) {
    this.animationsManager.animatePreset(animationPreset, onEnd);
  }

  /**
   * Animate the propagation and generation of event data with particle collison.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Function to call when all animations have ended.
   */
  public animateEventWithCollision(tweenDuration: number, onEnd?: () => void) {
    this.animationsManager.animateEventWithCollision(tweenDuration, onEnd);
  }

  /**
   * Animate the propagation and generation of event data
   * using clipping planes after particle collison.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Function to call when all animations have ended.
   */
  public animateClippingWithCollision(
    tweenDuration: number,
    onEnd?: () => void,
  ) {
    this.animationsManager.animateClippingWithCollision(tweenDuration, onEnd);
  }

  /** Saves a blob */
  private saveBlob(blob: Blob | MediaSource, fileName: string) {
    const a = document.createElement('a');
    a.style.display = 'none';
    document.body.appendChild(a);
    const url = window.URL.createObjectURL(blob);
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
      a.remove();
    }, 100);
  }

  /**
   * crops the size of an image to fit the ratio of the given screen size
   * That way the final image won't be streched
   */
  private croppedSize(
    width: number,
    height: number,
    screenWidth: number,
    screenHeight: number,
  ) {
    let croppedHeight = height;
    let croppedWidth = width;
    if (screenWidth * height < screenHeight * width) {
      croppedHeight = (screenHeight * width) / screenWidth;
    } else {
      croppedWidth = (screenWidth * height) / screenHeight;
    }
    return { width: croppedWidth, height: croppedHeight };
  }

  /**
   * checks whether the size of the canvas required to build the required
   * screenshot (based on the desired size and the fitting parameter) does
   * matches the maximum allowed canvas size
   * See makeScreenShot for the description of fitting
   */
  public checkScreenShotCanvasSize(
    width: number,
    height: number,
    fitting: string = 'Stretch',
  ) {
    // compute actual size of screen shot, based on current view and requested size
    const mainRenderer = this.rendererManager.getMainRenderer();
    const originalSize = new Vector2();
    mainRenderer.getSize(originalSize);
    const scaledSize = this.croppedSize(
      width,
      height,
      originalSize.width,
      originalSize.height,
    );
    // Deal with devices having special devicePixelRatio (retina screens in particular)
    const scale = window.devicePixelRatio;
    const gl = mainRenderer.getContext();
    const maxSize = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
    return (
      scaledSize.width / scale < maxSize && scaledSize.height / scale < maxSize
    );
  }

  /**
   * Takes a screen shot of the current view
   * @param width the width of the picture to be created
   * @param height the height of the picture to be created
   * @param fitting the type of fitting to use in case width and height
   * ratio do not match the current screen ratio. Posible values are
   *    - Crop : current view is cropped on both side or up and done to fit ratio
   *             thus it is not streched, but some parts are lost
   *    - Strech : current view is streched to given format
   *               this is the default and used also for any other value given to fitting
   */
  /**
   * Takes a very large screenshot safely by tiling renders
   */
  public async makeScreenShot(
    width: number,
    height: number,
    fitting: string = 'Stretch',
  ) {
    const renderer = this.rendererManager.getMainRenderer();
    const camera = this.controlsManager.getMainCamera();

    // ORIGINAL SCREEN SIZE
    const originalSize = new Vector2();
    renderer.getSize(originalSize);
    const originalWidth = originalSize.width;
    const originalHeight = originalSize.height;

    // ---------------------------
    // 1. CROP & STRETCH LOGIC
    // ---------------------------
    let targetWidth = width;
    let targetHeight = height;
    let shiftX = 0;
    let shiftY = 0;

    if (fitting === 'Crop') {
      const scaled = this.croppedSize(
        width,
        height,
        originalWidth,
        originalHeight,
      );

      targetWidth = scaled.width;
      targetHeight = scaled.height;

      shiftX = (scaled.width - width) / 2;
      shiftY = (scaled.height - height) / 2;
    }

    // Stretch → KEEP exact width/height (NO crop, NO shift)
    if (fitting === 'Stretch') {
      shiftX = 0;
      shiftY = 0;
      targetWidth = width;
      targetHeight = height;
    }

    // Fix aspect only for PerspectiveCamera
    let originalAspect: number | undefined;
    if (fitting === 'Stretch' && camera instanceof PerspectiveCamera) {
      originalAspect = camera.aspect;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    // ---------------------------
    // 2. Prepare output canvas
    // ---------------------------
    const output = document.getElementById(
      'screenshotCanvas',
    ) as HTMLCanvasElement;
    output.width = width;
    output.height = height;

    const ctxOut = output.getContext('2d')!;
    const bg = getComputedStyle(document.body).getPropertyValue(
      '--phoenix-background-color',
    );
    ctxOut.fillStyle = bg;
    ctxOut.fillRect(0, 0, width, height);

    // ---------------------------
    // 3. TILE RENDERING
    // ---------------------------
    const scale = window.devicePixelRatio;
    const gl = renderer.getContext();
    const maxSize = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);

    const tileW = Math.min(width, maxSize);
    const tileH = Math.min(height, maxSize);

    const tilesX = Math.ceil(width / tileW);
    const tilesY = Math.ceil(height / tileH);

    for (let ty = 0; ty < tilesY; ty++) {
      for (let tx = 0; tx < tilesX; tx++) {
        const offsetX = tx * tileW;
        const offsetY = ty * tileH;

        const w = Math.min(tileW, width - offsetX);
        const h = Math.min(tileH, height - offsetY);

        // FINAL effective offsets for camera
        const effX = offsetX + shiftX;
        const effY = offsetY + shiftY;

        if (
          camera instanceof PerspectiveCamera ||
          camera instanceof OrthographicCamera
        ) {
          camera.setViewOffset(targetWidth, targetHeight, effX, effY, w, h);
        }

        renderer.setSize(w / scale, h / scale, false);
        this.render();

        ctxOut.drawImage(
          renderer.domElement,
          0,
          0,
          w,
          h,
          offsetX,
          offsetY,
          w,
          h,
        );
      }
    }

    // Clear camera offset
    if (
      camera instanceof PerspectiveCamera ||
      camera instanceof OrthographicCamera
    ) {
      camera.clearViewOffset();
    }

    // Restore original aspect if changed
    if (originalAspect !== undefined && camera instanceof PerspectiveCamera) {
      camera.aspect = originalAspect;
      camera.updateProjectionMatrix();
    }

    // Reset renderer size
    renderer.setSize(originalWidth, originalHeight, false);
    this.render();

    this.drawOverlayOnScreenShot(ctxOut, {
      viewWidth: targetWidth,
      viewHeight: targetHeight,
      shiftX,
      shiftY,
    });

    output.toBlob((blob) => {
      if (!blob) return;
      this.saveBlob(blob, 'screencapture.png');
    });
  }

  /**
   * Draws the overlay view into a screenshot, if it is shown, over the same
   * part of the view as it covers on screen.
   * @param context The 2D context of the screenshot canvas.
   * @param layout Where the main view ends up in the screenshot.
   */
  private drawOverlayOnScreenShot(
    context: CanvasRenderingContext2D,
    layout: PictureLayout,
  ) {
    const overlayRenderer = this.rendererManager.getOverlayRenderer();
    if (!overlayRenderer) return;

    const overlayCanvas = overlayRenderer.domElement;
    if (overlayCanvas.hidden || !overlayCanvas.isConnected) return;

    const viewRect = this.rendererManager
      .getMainRenderer()
      .domElement.getBoundingClientRect();
    const overlayRect = overlayCanvas.getBoundingClientRect();
    if (
      !viewRect.width ||
      !viewRect.height ||
      !overlayRect.width ||
      !overlayRect.height
    ) {
      return;
    }

    // The overlay canvas is copied as it is on screen, without rendering it
    // again: a fixed overlay is a frozen snapshot which can differ from the
    // live scene. Its renderer preserves the drawing buffer, so this works.
    const rect = overlayRectInPicture(viewRect, overlayRect, layout);
    for (const color of overlayBackgroundColors(overlayCanvas)) {
      context.fillStyle = color;
      context.fillRect(rect.left, rect.top, rect.width, rect.height);
    }
    context.drawImage(
      overlayCanvas,
      rect.left,
      rect.top,
      rect.width,
      rect.height,
    );
  }

  /**
   * Initialize the VR session.
   * @param xrSessionType Type of the XR session. Either AR or VR.
   * @param onSessionEnded Callback when the VR session ends.
   * @param onSessionError Callback when the XR session fails to start.
   */
  public initXRSession(
    xrSessionType: XRSessionType,
    onSessionEnded?: () => void,
    onSessionError?: (error: any) => void,
  ) {
    const xrManager =
      xrSessionType === XRSessionType.VR ? this.vrManager : this.arManager;

    // The session shows the XR user interface itself
    this.setXRUIPreview(false);
    this.xrLastFrameTime = performance.now();

    // Set up main renderer for VR
    const mainRenderer = this.rendererManager.getMainRenderer();
    mainRenderer.xr.enabled = true;
    // Set the VR animation loop
    mainRenderer.xr.setAnimationLoop(this.xrRender.bind(this, xrManager));

    const onXRSessionStarted = () => {
      // Set up the camera position in the XR - Adding a group with camera does it
      // The XR camera is only available AFTER the session starts
      // For why we can't just move the camera directly, see e.g.
      // https://stackoverflow.com/questions/34470248/unable-to-change-camera-position-when-using-vrcontrols/34471170#34471170
      const cameraGroup = xrManager.getCameraGroup(
        this.controlsManager.getMainCamera(),
      );
      this.sceneManager.getScene().add(cameraGroup);
      this.activeXRManager = xrManager;
      xrManager.attachUI();
    };

    const onXRSessionError = (error: any) => {
      // The session never started, so undo the renderer setup done above
      mainRenderer.xr.setAnimationLoop(null);
      mainRenderer.xr.enabled = false;
      onSessionError?.(error);
    };

    // Set and initialize the VR session
    xrManager.setXRSession(
      mainRenderer,
      onXRSessionStarted,
      onSessionEnded,
      onXRSessionError,
    );
  }

  /**
   * End the current VR session.
   * @param xrSessionType Type of the XR session. Either AR or VR.
   */
  public endXRSession(xrSessionType: XRSessionType) {
    const xrManager =
      xrSessionType === XRSessionType.VR ? this.vrManager : this.arManager;

    this.sceneManager.getScene().remove(xrManager.getCameraGroup());
    if (this.activeXRManager === xrManager) this.activeXRManager = undefined;
    this.clearXRSelection();
    const mainRenderer = this.rendererManager.getMainRenderer();
    mainRenderer.xr.setAnimationLoop(null);
    mainRenderer.xr.enabled = false;
    this.requestRender();

    xrManager.endXRSession();
  }

  /**
   * Get the user interface shown inside the scene in VR and AR.
   * @returns The XR user interface.
   */
  public getXRUIManager(): XRUIManager {
    return this.xrUIManager;
  }

  /**
   * Whether an XR session is running.
   * @returns Whether an XR session is running.
   */
  public isXRActive(): boolean {
    return !!this.activeXRManager?.isActive();
  }

  /**
   * Show the XR user interface in the normal view, fixed to the screen and
   * used with the mouse or by touch. This is for trying out and developing
   * the XR user interface without an XR device.
   * @param enabled Whether to show the XR user interface.
   */
  public setXRUIPreview(enabled: boolean) {
    if (enabled === this.isXRUIPreview()) return;
    if (enabled) {
      if (this.isXRActive()) return;
      this.xrUIManager.attach(this.sceneManager.getScene(), 'hud');
      this.xrUIDomPointer = new XRUIDomPointer(
        this.xrUIManager,
        this.rendererManager.getMainRenderer().domElement,
        () => this.controlsManager.getMainCamera(),
      );
      this.xrUIDomPointer.enable();
    } else {
      this.xrUIDomPointer?.disable();
      this.xrUIDomPointer = undefined;
      this.xrUIManager.detach();
    }
  }

  /**
   * Whether the XR user interface is shown in the normal view.
   * @returns Whether the preview of the XR user interface is on.
   */
  public isXRUIPreview(): boolean {
    return !!this.xrUIDomPointer;
  }

  /**
   * Show the event display at the next of the preset sizes of VR.
   */
  public nextXRScale() {
    this.vrManager.nextScalePreset();
    this.clearXRSelection();
    this.placeXRGround();
  }

  /**
   * Get the name of the size the event display is shown at in VR.
   * @returns Name of the scale preset, or undefined outside of VR.
   */
  public getXRScaleName(): string | undefined {
    return this.activeXRManager === this.vrManager
      ? this.vrManager.getScalePreset()?.name
      : undefined;
  }

  /**
   * End the XR session which is running, as its own exit button would.
   */
  public exitXR() {
    this.activeXRManager?.endXRSession();
  }

  /**
   * Whether the XR session is shown on a handheld screen, like a phone in AR.
   * @returns Whether it is a handheld screen.
   */
  public isXRHandheld(): boolean {
    return !!this.activeXRManager?.isHandheld();
  }

  /**
   * On a handheld screen, change between the panels of the XR user interface
   * being fixed to the screen and standing in the world.
   */
  public switchXRUILayout() {
    this.activeXRManager?.setUILayout();
    this.clearXRSelection();
  }

  /**
   * Bring the panels of the XR user interface back in front of the user.
   */
  public recenterXRUI() {
    this.activeXRManager?.recenterUI();
    this.placeXRGround();
  }

  /**
   * Box around the detector, or around the event data where there is no
   * detector, as it is in the scene now.
   * @returns The box in world coordinates, empty if there is neither.
   */
  private getXRGroundBox(): Box3 {
    const box = new Box3();
    for (const group of [
      this.sceneManager.getGeometries(),
      this.sceneManager.getEventData(),
    ]) {
      if (!group) continue;
      group.updateWorldMatrix(true, true);
      box.setFromObject(group);
      if (!box.isEmpty()) break;
    }
    return box;
  }

  /**
   * Lay the buttons of the kiosk mode of the XR user interface on the ground
   * next to the detector, on the side the user is on.
   */
  private placeXRGround() {
    if (!this.xrUIManager.isKiosk() || !this.xrUIManager.isAttached()) return;
    const box = this.getXRGroundBox();
    const xrManager = this.activeXRManager;
    const viewer =
      xrManager?.getHeadPosition(new Vector3()) ??
      this.controlsManager.getMainCamera().getWorldPosition(new Vector3());
    this.xrGroundBox = box;
    this.xrUIManager.placeGround(box, viewer, xrManager?.getFloorHeight());
  }

  /**
   * Put the buttons on the ground where they belong again if the detector
   * changed, which it does when a geometry is loaded. Otherwise they stay
   * where they are, also when the user walks around the detector.
   * @param time Current time in milliseconds.
   */
  private updateXRGround(time: number) {
    if (!this.xrUIManager.isKiosk() || !this.xrUIManager.isAttached()) return;
    if (Math.abs(time - this.xrGroundChecked) < 2000) return;
    this.xrGroundChecked = time;
    if (!this.getXRGroundBox().equals(this.xrGroundBox)) this.placeXRGround();
  }

  /**
   * Keep the XR user interface fixed to the normal view while it is previewed.
   * @param time Current time in milliseconds.
   */
  private updateXRUIPreview(time: number) {
    if (!this.xrUIDomPointer) return;
    const camera = this.controlsManager.getMainCamera();
    camera.updateMatrixWorld();
    // Any distance well inside the near and far planes of the camera
    this.xrUIManager.updateHud(
      camera.matrixWorld,
      camera.projectionMatrix,
      (camera as PerspectiveCamera | OrthographicCamera).near * 10,
    );
    this.xrUIManager.update(time);
    this.updateXRGround(time);
  }

  /**
   * Select the event data object a ray points at and show its properties in
   * the XR user interface.
   * @param ray Ray in world coordinates, like the one of a VR controller.
   * @returns Whether an object was selected.
   */
  private selectXRObject(ray: Ray): boolean {
    const eventData = this.sceneManager.getEventData();
    if (!eventData) return false;

    const raycaster = new Raycaster(ray.origin, ray.direction);
    // Lines are infinitely thin, so they get a tolerance which is about a
    // degree seen from where the ray starts. It is in the units of the event
    // data, which is scaled in XR.
    const scale = eventData.scale.x || 1;
    const distance = ray.origin.distanceTo(
      eventData.getWorldPosition(new Vector3()),
    );
    raycaster.params.Line = {
      threshold: Math.max((distance * 0.015) / scale, 5),
    };

    const isShown = (object: Object3D | null): boolean =>
      !object || object === eventData
        ? true
        : object.visible && isShown(object.parent);
    const hit = raycaster
      .intersectObject(eventData, true)
      .find((intersection) => isShown(intersection.object));
    if (!hit) return false;

    const object = hit.object;
    const params = PrettySymbols.getPrettyParams(object.userData ?? {});
    const entries: [string, string][] = [];
    for (const key of Object.keys(params)) {
      const value = params[key];
      if (typeof value === 'number') {
        entries.push([key, String(parseFloat(value.toPrecision(5)))]);
      } else if (typeof value === 'string' || typeof value === 'boolean') {
        entries.push([key, String(value)]);
      }
    }
    const collection = object.parent?.name;
    this.xrUIManager.showInfo(object.name || collection || 'Object', entries);

    // Paint what is selected in the selection colour, as for a selected track
    // of the normal view. The outline used there is a post-processing pass,
    // which does not run in XR. An instanced mesh is many objects in one, so
    // painting all of it would say nothing.
    this.effectsManager.setHighlightOverlay(
      (object as any).isInstancedMesh ? null : object,
      XR_HIGHLIGHT,
    );
    return true;
  }

  /**
   * Remove the mark of the object selected in XR.
   * @param hideInfo Whether to also hide its properties.
   */
  private clearXRSelection(hideInfo: boolean = true) {
    // Only the mark of XR: what is selected in the normal view stays marked
    this.effectsManager?.setHighlightOverlay(null, XR_HIGHLIGHT);
    if (hideInfo) this.xrUIManager.hideInfo();
  }

  /**
   * Get an object from the scene by name.
   * @param objectName Name of the object in scene.
   */
  public getObjectByName(objectName: string): Object3D {
    const obj = this.getSceneManager().getScene().getObjectByName(objectName);
    return obj ? obj : new Object3D();
  }

  /**
   * Set the antialiasing.
   * @param antialias Whether antialiasing is to enabled or disabled.
   */
  public setAntialiasing(antialias: boolean) {
    this.effectsManager.setAntialiasing(antialias);
  }

  /** Add parametrised geometry to the scene.
   * @param parameters The name, dimensions, and radial values for this cylindrical volume.
   */
  public addGeometryFromParameters(parameters: any): void {
    this.loadingManager.addLoadableItem('geom_from_params');

    const scene = this.getSceneManager().getScene();
    const moduleName = parameters.ModuleName;
    const moduleXdim = parameters.Xdim;
    const moduleYdim = parameters.Ydim;
    const moduleZdim = parameters.Zdim;
    const numPhiEl = parameters.NumPhiEl;
    const numZEl = parameters.NumZEl;
    const radius = parameters.Radius;

    const minZ = parameters.MinZ;
    const maxZ = parameters.MaxZ;
    const tiltAngle = parameters.TiltAngle;
    const ztiltAngle = parameters.ZTiltAngle;
    const phiOffset = parameters.PhiOffset;
    const colour = parameters.Colour;
    const edgecolour = parameters.EdgeColour;
    // Make the geometry and material
    const geometry = new BoxGeometry(moduleXdim, moduleYdim, moduleZdim);
    const material = new MeshBasicMaterial({
      color: colour,
      opacity: 0.5,
      transparent: true,
    });

    const zstep = (maxZ - minZ) / numZEl;
    const phistep = (2 * Math.PI) / numPhiEl;

    let z = minZ + zstep / 2;

    const halfPi = Math.PI / 2.0;
    let modulecentre;
    for (let elZ = 0; elZ < numZEl; elZ++) {
      let phi = phiOffset;
      for (let elPhi = 0; elPhi < numPhiEl; elPhi++) {
        phi += phistep;
        modulecentre = new Vector3(
          radius * Math.cos(phi),
          radius * Math.sin(phi),
          z,
        );
        const cube = new Mesh(geometry.clone(), material);

        cube.matrix.makeRotationFromEuler(
          new Euler(ztiltAngle, 0.0, halfPi + phi + tiltAngle),
        );
        cube.matrix.setPosition(modulecentre);
        cube.matrixAutoUpdate = false;
        scene.add(cube);

        // var egh = new EdgesHelper(cube, edgecolour);
        // egh.material.linewidth = 2;
        // scene.add(egh);
      }
      z += zstep;
    }

    this.loadingManager.itemLoaded('geom_from_params');
  }

  /**
   * Add a 3D text label to label an event data object.
   * @param label Label to add to the event object.
   * @param uuid UUID of the three.js object.
   * @param labelId Unique ID of the label.
   */
  public addLabelToObject(label: string, uuid: string, labelId: string) {
    const cameraControls = this.controlsManager.getMainControls();
    const objectPosition = this.getObjectPosition(uuid);
    this.getSceneManager().addLabelToObject(
      label,
      uuid,
      labelId,
      objectPosition,
      cameraControls,
    );
  }

  /**
   * Get the coloring manager.
   * @returns The coloring manager for managing coloring related three.js operations.
   */
  public getColorManager() {
    return this.colorManager;
  }

  /**
   * Cleanup event listeners and resources before re-initialization.
   */
  public cleanup() {
    // Remove the XR user interface
    if (this.xrUIManager) {
      this.setXRUIPreview(false);
      this.clearXRSelection();
      this.xrUIManager.dispose();
    }
    this.removeRenderRequestListeners();

    // Remove keyboard listener
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }

    // Remove window event listeners for interactive features
    if (this.show3DPointsCallback) {
      window.removeEventListener('click', this.show3DPointsCallback);
      this.show3DPointsCallback = null;
    }
    if (this.show3DDistanceCallback) {
      window.removeEventListener('click', this.show3DDistanceCallback);
      this.show3DDistanceCallback = null;
    }
    if (this.mousemoveCallback) {
      window.removeEventListener('mousemove', this.mousemoveCallback);
      this.mousemoveCallback = null;
    }
    this.stopShiftingCallback?.();
    this.shiftCartesianGridCallback = null;

    // Clean up any dangling DOM elements from interactive features
    document.getElementById('3dcoordinates')?.remove();
    document.getElementById('circledDot')?.remove();
    document.getElementById('3Ddistance')?.remove();

    // Cleanup sub-managers
    if (this.rendererManager) {
      // Drawing the scene again would keep its memory
      this.stopAnimationLoop();
      this.animationLoop = undefined;
      this.rendererManager.cleanup();
    }
    if (this.importManager) {
      this.importManager.cleanup();
    }
    if (this.controlsManager) {
      this.controlsManager.cleanup();
    }
    if (this.effectsManager) {
      this.effectsManager.cleanup();
    }
    if (this.selectionManager) {
      this.selectionManager.cleanup();
    }
    if (this.sceneManager) {
      this.sceneManager.cleanup();
    }
  }
}
