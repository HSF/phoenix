/**
 * Decides when the animation loop has to draw a frame, so that an idle
 * event display does not redraw the same picture on every animation frame.
 */
export class RenderScheduler {
  /** Whether frames are only drawn when needed. Every frame is drawn when false. */
  public enabled: boolean = true;
  /** Whether a frame was requested and has not been drawn yet. */
  private renderRequested: boolean = true;
  /** Time until which every frame is drawn, in ms. */
  private keepDrawingUntil: number = -Infinity;
  /** Time at which the last frame was drawn, in ms. */
  private lastRenderTime: number = -Infinity;

  /**
   * Create the render scheduler.
   * @param keepAliveTime How long every frame is still drawn after a change, in ms.
   * @param idleRenderInterval Time between the frames drawn while nothing changes, in ms.
   */
  constructor(
    private keepAliveTime: number = 1000,
    private idleRenderInterval: number = 1000,
  ) {}

  /**
   * Draw the next frames, after something that changes the picture.
   * @param now Current time in ms.
   */
  public requestRender(now: number = performance.now()) {
    this.renderRequested = true;
    this.keepDrawingUntil = Math.max(
      this.keepDrawingUntil,
      now + this.keepAliveTime,
    );
  }

  /**
   * Check if the current animation frame has to be drawn.
   * @param now Current time in ms.
   * @param changing Whether the picture is changing in this frame, e.g. because the camera moved.
   * @returns If the frame has to be drawn.
   */
  public shouldRender(now: number, changing: boolean): boolean {
    if (changing) {
      this.requestRender(now);
    }

    const render =
      !this.enabled ||
      this.renderRequested ||
      now < this.keepDrawingUntil ||
      now - this.lastRenderTime >= this.idleRenderInterval;

    if (render) {
      this.renderRequested = false;
      this.lastRenderTime = now;
    }
    return render;
  }
}
