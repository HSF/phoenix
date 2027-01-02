import { WebGLRenderer, Scene, Camera, Plane } from 'three';

/**
 * Manager for managing event display's renderer related functions.
 */
export class RendererManager {
  /** Main renderer to be used by the event display. */
  private mainRenderer: WebGLRenderer;
  /** Overlay renderer for rendering a secondary overlay canvas. */
  private overlayRenderer: WebGLRenderer;
  /** A list of all available/created renderers. */
  private renderers: WebGLRenderer[] = [];
  /** Global clipping planes shared by all the renderers. */
  private globalClippingPlanes: Plane[] = [];
  /** If the overlay is fixed or not. */
  private fixedOverlay: boolean;
  /** Stored resize handler for cleanup. */
  private resizeHandler: (() => void) | null = null;

  /**
   * Create the renderer manager by initializing the main renderer.
   */
  constructor() {
    const renderer: WebGLRenderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });

    this.addRenderer(renderer);
    this.setMainRenderer(renderer);
  }

  /**
   * Initialize the renderer manager by setting up the main renderer.
   * @param elementId ID of the wrapper element.
   */
  public init(elementId: string = 'eventDisplay') {
    // Reset the animation loop
    this.getMainRenderer().setAnimationLoop(null);
    // Main renderer for current browsers
    this.initRenderer(elementId);
  }

  /**
   * Render the overlay.
   * @param scene The event display scene to render.
   * @param camera Camera for render.
   */
  public render(scene: Scene, camera: Camera) {
    if (this.getOverlayRenderer()) {
      if (!this.getOverlayRenderer().domElement.hidden) {
        const sceneColor = scene.background;
        scene.background = null;

        if (!this.isFixedOverlay()) {
          this.getOverlayRenderer().render(scene, camera);
        }
        scene.background = sceneColor;
      }
    }
  }

  /**
   * Render the overlay once, even if it is fixed.
   * @param scene The event display scene to render.
   * @param camera Camera for render.
   */
  public renderOverlayOnce(scene: Scene, camera: Camera) {
    const overlayRenderer = this.getOverlayRenderer();
    if (overlayRenderer && !overlayRenderer.domElement.hidden) {
      const sceneColor = scene.background;
      scene.background = null;
      overlayRenderer.render(scene, camera);
      scene.background = sceneColor;
    }
  }

  /**
   * Set up the renderer with the DOM.
   * @param elementId ID of the wrapper element.
   */
  private initRenderer(elementId: string) {
    let canvasWrapper = document.getElementById(elementId);
    if (!canvasWrapper) {
      canvasWrapper = document.body;
    }

    const rendererWidth = () =>
      canvasWrapper.offsetWidth > 0
        ? canvasWrapper.offsetWidth
        : window.innerWidth;
    const rendererHeight = () =>
      canvasWrapper.offsetHeight > 0
        ? canvasWrapper.offsetHeight
        : window.innerHeight;

    const mainRenderer = this.getMainRenderer();
    mainRenderer.setSize(rendererWidth(), rendererHeight(), false);
    mainRenderer.setPixelRatio(window.devicePixelRatio);
    mainRenderer.domElement.id = 'three-canvas';

    canvasWrapper.appendChild(this.getMainRenderer().domElement);

    // Remove previous resize listener if exists
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }

    // Store and add new resize listener
    this.resizeHandler = () => {
      mainRenderer.setSize(rendererWidth(), rendererHeight());
    };
    window.addEventListener('resize', this.resizeHandler);
  }

  // SET/GET

  /**
   * Set the main renderer.
   * @param renderer Three.js WebGLRenderer.
   */
  setMainRenderer(renderer: WebGLRenderer) {
    this.mainRenderer = renderer;
  }

  /**
   * Set the renderer for overlay event display view.
   * @param overlayCanvas Canvas on which the overlay is to be rendered.
   */
  public setOverlayRenderer(overlayCanvas: HTMLCanvasElement): void {
    const overlayRenderer: WebGLRenderer = new WebGLRenderer({
      canvas: overlayCanvas,
      antialias: false,
      alpha: true,
      // Keep the drawn frame readable after it is shown, so pictures can copy
      // the overlay as it is on screen (a fixed overlay is not re-rendered).
      preserveDrawingBuffer: true,
    });
    this.addRenderer(overlayRenderer);
    this.overlayRenderer = overlayRenderer;
  }

  /**
   * Set the available renderers.
   * @param renderers List of three.js WebGLRenderers.
   */
  setRenderers(renderers: WebGLRenderer[]) {
    this.renderers = renderers;
  }

  /**
   * Get the main renderer.
   * @returns The main renderer.
   */
  getMainRenderer(): WebGLRenderer {
    return this.mainRenderer;
  }

  /**
   * Get the renderer used for overlay.
   * @returns The overlay renderer.
   */
  getOverlayRenderer(): WebGLRenderer {
    return this.overlayRenderer;
  }

  /**
   * Get all the available renderers.
   * @returns A list of three.js WebGLRenderers
   */
  getRenderers(): WebGLRenderer[] {
    return this.renderers;
  }

  // FUNCTIONS

  /**
   * Add a renderer to the available renderers list.
   * @param renderer Three.js WebGLRenderer to be added.
   */
  public addRenderer(renderer: WebGLRenderer) {
    if (!this.containsObject(renderer, this.renderers)) {
      renderer.clippingPlanes = this.globalClippingPlanes;
      this.renderers.push(renderer);
    }
  }

  /**
   * Remove a renderer from the available renderers list.
   * @param renderer Three.js WebGLRenderer to be removed.
   */
  public removeRenderer(renderer: WebGLRenderer) {
    const index: number = this.renderers.indexOf(renderer);
    if (index > -1) {
      this.renderers.splice(index, 1);
    }
  }

  /**
   * Swap any two renderers in the renderers list.
   * @param rendererA Renderer A to be swapped with renderer B.
   * @param rendererB Renderer B to be swapped with renderer A.
   */
  public swapRenderers(rendererA: WebGLRenderer, rendererB: WebGLRenderer) {
    const indexA = this.renderers.indexOf(rendererA);
    const indexB = this.renderers.indexOf(rendererB);

    if (indexA === -1 || indexB === -1) {
      return;
    }

    this.renderers[indexA] = rendererB;
    this.renderers[indexB] = rendererA;

    // Update mainRenderer and overlayRenderer references if involved in the swap
    if (this.mainRenderer === rendererA) {
      this.mainRenderer = rendererB;
    } else if (this.mainRenderer === rendererB) {
      this.mainRenderer = rendererA;
    }

    if (this.overlayRenderer === rendererA) {
      this.overlayRenderer = rendererB;
    } else if (this.overlayRenderer === rendererB) {
      this.overlayRenderer = rendererA;
    }
  }

  /**
   * Check if the list of available renderers contains a renderer.
   * @param obj The renderer to be checked for containment.
   * @param list List of available renderers.
   * @returns If the list contains the renderer or not.
   */
  private containsObject(obj: WebGLRenderer, list: WebGLRenderer[]): boolean {
    for (const object of list) {
      if (object === obj) {
        return true;
      }
    }
    return false;
  }

  /**
   * Set if local clipping is to be enabled or disabled for all the available renderers.
   * @param value If the local clipping is to be enabled or disabled.
   */
  public setLocalClippingEnabled(value: boolean) {
    for (const renderer of this.renderers) {
      renderer.localClippingEnabled = value;
    }
  }

  /**
   * Set the global clipping planes of all the available renderers.
   * These are applied on top of the per material clipping planes.
   * @param planes Planes to clip with, empty to disable.
   */
  public setGlobalClippingPlanes(planes: Plane[]) {
    this.globalClippingPlanes = planes;
    for (const renderer of this.renderers) {
      renderer.clippingPlanes = planes;
    }
  }

  /**
   * Get if the local clipping for the first renderer is enabled or disabled.
   * @returns If the renderer local clipping is enabled or disabled.
   */
  public getLocalClipping() {
    if (this.renderers.length > 0) {
      return this.renderers[0].localClippingEnabled;
    }
  }

  /**
   * Check if the overlay is fixed or not.
   * @returns If the overlay is fixed or not.
   */
  isFixedOverlay(): boolean {
    return this.fixedOverlay;
  }

  /**
   * Set if the overlay is to be fixed or not.
   * @param value If the overlay is to be fixed or not.
   */
  setFixOverlay(value: boolean) {
    this.fixedOverlay = value;
  }

  /**
   * Cleanup event listeners and dispose renderers before re-initialization.
   * The main renderer is kept alive because `init()` reuses it via
   * `getMainRenderer()`. Only the overlay renderer (and any other
   * secondary renderers) are disposed.
   */
  public cleanup() {
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }

    for (const renderer of this.renderers) {
      if (renderer === this.mainRenderer) {
        // Remove from DOM but keep the renderer alive for reuse in init()
        renderer.domElement.remove();
        // The lists of what was drawn last hold on to the objects
        renderer.renderLists.dispose();
      } else {
        renderer.domElement.remove();
        renderer.dispose();
      }
    }

    // Reset the list to only contain the main renderer
    this.renderers = [this.mainRenderer];
    this.setGlobalClippingPlanes([]);
    this.overlayRenderer = null;
  }
}
