import { PerspectiveCamera, Scene } from 'three';
import { XRManager, XRSessionType } from './xr-manager';

// NOTE: This was created on 28/06/2021
// It might become outdated given how WebXR is still a work in progress

// LAST UPDATED ON 07/07/2021

/**
 * AR manager for AR related operations.
 */
export class ARManager extends XRManager {
  /** Session type to use for AR. */
  static readonly SESSION_TYPE: string = 'immersive-ar';
  /**
   * Whether to enable DOM overlay, which shows the web page on top of the AR
   * scene in place of the XR user interface. Off by default, since the XR user
   * interface is made for AR and works in browsers without DOM overlay too.
   */
  public static enableDomOverlay: boolean = false;
  /** Previous values of scene scale, camera near and camera position. */
  private previousValues = {
    sceneScale: 1,
    cameraNear: 10,
  };

  /**
   * Create the AR manager.
   * @param scene The three.js scene.
   * @param camera Camera in the scene.
   * @override
   */
  constructor(
    scene: Scene,
    private camera: PerspectiveCamera,
  ) {
    super(XRSessionType.AR);
    this.scene = scene;

    this.previousValues.sceneScale = scene.scale.x;
    this.previousValues.cameraNear = camera.near;
    this.sessionInit = () => {
      return ARManager.enableDomOverlay
        ? {
            optionalFeatures: ['dom-overlay'],
            domOverlay: { root: document.body },
          }
        : {};
    };
  }

  /**
   * Callback for when the AR session is started.
   * @param session The AR session.
   * @override
   */
  protected async onXRSessionStarted(session: any) {
    document.body.style.setProperty('background-color', 'transparent');
    this.previousValues.sceneScale = this.scene.scale.x;
    this.previousValues.cameraNear = this.camera.near;
    this.scaleWorld(0.00001);
    this.camera.near = 0.01;
    this.renderer.xr.setReferenceSpaceType('local');
    await super.onXRSessionStarted(session);
  }

  /**
   * Callback when the AR session ends.
   * @override
   */
  protected onXRSessionEnded() {
    document.body.style.removeProperty('background-color');
    this.scaleWorld(this.previousValues.sceneScale);
    this.camera.near = this.previousValues.cameraNear;
    super.onXRSessionEnded();
  }
}
