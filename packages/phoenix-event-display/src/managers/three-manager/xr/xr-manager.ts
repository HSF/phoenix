import {
  ArrayCamera,
  Camera,
  Group,
  PerspectiveCamera,
  Vector3,
  WebGLRenderer,
} from 'three';

// NOTE: This was created on 28/06/2021
// It might become outdated given how WebXR is still a work in progress

// LAST UPDATED ON 29/06/2021

/** Type of the XR session. */
export enum XRSessionType {
  VR = 'VR',
  AR = 'AR',
}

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
}
