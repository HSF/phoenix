import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';

/** A rectangle on the canvas of a panel, in pixels. */
export interface XRPanelRect {
  /** Left edge. */
  x: number;
  /** Top edge. */
  y: number;
  /** Width. */
  w: number;
  /** Height. */
  h: number;
}

/** Phase of a drag on a region of a panel. */
export type XRPanelDragPhase = 'start' | 'move' | 'end';

/** An interactive rectangle of a panel. */
export interface XRPanelRegion extends XRPanelRect {
  /** Called when the region is pressed and released without leaving it. */
  onClick?: () => void;
  /**
   * Called while the region is pressed, with the position of the pointer as a
   * fraction (0 to 1) of the width and height of the region. A region with a
   * drag handler does not click and does not scroll the panel.
   */
  onDrag?: (fx: number, fy: number, phase: XRPanelDragPhase) => void;
}

/** Colors and fonts shared by the XR panels. */
export const XR_PANEL_THEME = {
  background: 'rgba(18, 22, 30, 0.94)',
  header: 'rgba(40, 48, 64, 0.98)',
  row: 'rgba(255, 255, 255, 0.05)',
  rowHover: 'rgba(63, 155, 255, 0.30)',
  config: 'rgba(0, 0, 0, 0.28)',
  border: 'rgba(255, 255, 255, 0.22)',
  text: '#f2f5f9',
  textDim: '#a4adbb',
  accent: '#3f9bff',
  off: '#596273',
  font: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
};

/** Distance in pixels a press has to move before it scrolls instead of clicks. */
const SCROLL_THRESHOLD = 14;

/**
 * A flat panel in the 3D scene which is drawn with the 2D canvas API and can
 * be pointed at. It is the base of every piece of the XR user interface.
 *
 * The panel knows nothing about WebXR: it is given pointer positions in the
 * UV coordinates of its mesh, so a VR controller ray, a tap in handheld AR
 * and a mouse all drive it the same way.
 *
 * Drawing is immediate mode: `paint` draws everything and registers the
 * interactive regions again on every repaint, and a repaint only happens
 * after `invalidate`.
 */
export abstract class XRCanvasPanel {
  /** Canvas pixels per metre of panel. */
  public static readonly PIXELS_PER_METRE = 1280;

  /** The mesh to add to the scene. */
  public readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  /** Canvas the panel is drawn on. */
  protected canvas: HTMLCanvasElement;
  /** 2D context of the canvas. Null where the canvas API is unavailable. */
  protected ctx: CanvasRenderingContext2D | null;
  /** Texture showing the canvas on the mesh. */
  protected texture: CanvasTexture;
  /** Interactive regions registered by the last repaint. */
  protected regions: XRPanelRegion[] = [];
  /** Position of the pointer on the canvas, if it is over the panel. */
  protected pointer: { x: number; y: number } | null = null;
  /** How far the scrollable content is scrolled, in pixels. */
  protected scrollOffset = 0;
  /** The largest scroll offset. Set by the subclass while painting. */
  protected maxScroll = 0;

  /** The press in progress. */
  private pressed: {
    region?: XRPanelRegion;
    startY: number;
    lastY: number;
    scrolling: boolean;
  } | null = null;
  /** Whether the panel has to be repainted. */
  private dirty = true;
  /** Extra scale applied to the mesh on top of its natural size. */
  private displayScale = 1;

  /**
   * Create the panel.
   * @param widthPx Width of the canvas in pixels.
   * @param heightPx Height of the canvas in pixels.
   * @param canvas Canvas to draw on. Created if not given.
   */
  constructor(widthPx: number, heightPx: number, canvas?: HTMLCanvasElement) {
    this.canvas = canvas ?? document.createElement('canvas');
    this.canvas.width = widthPx;
    this.canvas.height = heightPx;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;

    // Drawn on top of the scene: a menu buried inside the detector geometry
    // could not be used, and the detector is all around at real scale.
    const material = new MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.renderOrder = 10000;
    this.mesh.userData.xrPanel = this;
    this.applyMeshScale();
  }

  /** Width of the panel in metres, before the display scale. */
  public get width(): number {
    return this.canvas.width / XRCanvasPanel.PIXELS_PER_METRE;
  }

  /** Height of the panel in metres, before the display scale. */
  public get height(): number {
    return this.canvas.height / XRCanvasPanel.PIXELS_PER_METRE;
  }

  /** Whether the panel is shown. */
  public get visible(): boolean {
    return this.mesh.visible;
  }

  /** Show or hide the panel. */
  public set visible(visible: boolean) {
    if (this.mesh.visible === visible) return;
    this.mesh.visible = visible;
    if (visible) {
      this.invalidate();
    } else {
      this.pointerLeave();
    }
  }

  /**
   * Scale the panel on top of its natural size, to fit it in a small view.
   * @param scale Scale factor.
   */
  public setDisplayScale(scale: number) {
    if (scale === this.displayScale) return;
    this.displayScale = scale;
    this.applyMeshScale();
  }

  /** Mark the panel as needing a repaint. */
  public invalidate() {
    this.dirty = true;
  }

  /**
   * Repaint the panel if it needs to be.
   * @param _time Current time in milliseconds.
   * @returns Whether the panel was repainted.
   */
  public update(_time?: number): boolean {
    if (!this.dirty || !this.mesh.visible) return false;
    this.dirty = false;
    this.regions = [];
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.paint();
    this.texture.needsUpdate = true;
    return true;
  }

  /**
   * Move the pointer over the panel.
   * @param u Horizontal position, 0 at the left edge and 1 at the right.
   * @param v Vertical position, 0 at the bottom edge and 1 at the top.
   */
  public pointerMove(u: number, v: number) {
    const hoveredBefore = this.regionAtPointer();
    this.pointer = this.toPixels(u, v);

    if (this.pressed) {
      const region = this.pressed.region;
      if (region?.onDrag) {
        this.drag(region, 'move');
      } else if (this.maxScroll > 0) {
        const y = this.pointer.y;
        if (
          this.pressed.scrolling ||
          Math.abs(y - this.pressed.startY) > SCROLL_THRESHOLD
        ) {
          this.pressed.scrolling = true;
          this.scrollBy(this.pressed.lastY - y);
          this.pressed.lastY = y;
        }
      }
      return;
    }

    if (this.regionAtPointer() !== hoveredBefore) {
      this.invalidate();
    }
  }

  /**
   * Press on the panel.
   * @param u Horizontal position, 0 at the left edge and 1 at the right.
   * @param v Vertical position, 0 at the bottom edge and 1 at the top.
   */
  public pointerDown(u: number, v: number) {
    this.pointer = this.toPixels(u, v);
    const region = this.regionAtPointer();
    this.pressed = {
      region,
      startY: this.pointer.y,
      lastY: this.pointer.y,
      scrolling: false,
    };
    if (region?.onDrag) {
      this.drag(region, 'start');
    }
    this.invalidate();
  }

  /** Release the press on the panel. */
  public pointerUp() {
    const pressed = this.pressed;
    if (!pressed) return;
    this.pressed = null;

    const region = pressed.region;
    if (region?.onDrag) {
      this.drag(region, 'end');
    } else if (
      region?.onClick &&
      !pressed.scrolling &&
      this.pointer &&
      this.contains(region, this.pointer.x, this.pointer.y)
    ) {
      region.onClick();
    }
    this.invalidate();
  }

  /** The pointer left the panel, which also cancels a press. */
  public pointerLeave() {
    const pressed = this.pressed;
    this.pressed = null;
    if (pressed?.region?.onDrag && this.pointer) {
      this.drag(pressed.region, 'end');
    }
    if (this.pointer) {
      this.pointer = null;
      this.invalidate();
    }
  }

  /**
   * Scroll the content of the panel.
   * @param pixels Distance to scroll by. Positive scrolls further down.
   */
  public scrollBy(pixels: number) {
    const offset = Math.min(
      Math.max(this.scrollOffset + pixels, 0),
      this.maxScroll,
    );
    if (offset !== this.scrollOffset) {
      this.scrollOffset = offset;
      this.invalidate();
    }
  }

  /** Free the GPU resources of the panel. */
  public dispose() {
    this.mesh.removeFromParent();
    this.texture.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  /**
   * Draw the panel and register its interactive regions.
   */
  protected abstract paint(): void;

  /**
   * Change the size of the canvas, and with it of the panel.
   * @param widthPx Width in pixels.
   * @param heightPx Height in pixels.
   */
  protected setCanvasSize(widthPx: number, heightPx: number) {
    if (this.canvas.width === widthPx && this.canvas.height === heightPx) {
      return;
    }
    this.canvas.width = widthPx;
    this.canvas.height = heightPx;
    // A texture cannot change size once it is on the GPU.
    this.texture.dispose();
    this.applyMeshScale();
    this.invalidate();
  }

  /**
   * Register an interactive region.
   * @param region The region. Later regions are on top of earlier ones.
   * @param clip Rectangle to restrict the region to, like a scrolling area.
   */
  protected addRegion(region: XRPanelRegion, clip?: XRPanelRect) {
    if (clip) {
      const top = Math.max(region.y, clip.y);
      const bottom = Math.min(region.y + region.h, clip.y + clip.h);
      const left = Math.max(region.x, clip.x);
      const right = Math.min(region.x + region.w, clip.x + clip.w);
      if (bottom <= top || right <= left) return;
      // The handlers keep working in the coordinates of the full region.
      const full = { x: region.x, y: region.y, w: region.w, h: region.h };
      const onDrag = region.onDrag;
      region = {
        ...region,
        x: left,
        y: top,
        w: right - left,
        h: bottom - top,
        onDrag: onDrag
          ? (_fx, _fy, phase) => {
              const p = this.pointer ?? { x: full.x, y: full.y };
              onDrag(
                clamp01((p.x - full.x) / full.w),
                clamp01((p.y - full.y) / full.h),
                phase,
              );
            }
          : undefined,
      };
    }
    this.regions.push(region);
  }

  /**
   * Whether the pointer is over a rectangle, to draw it highlighted.
   * @param rect The rectangle.
   * @returns Whether the pointer is over it.
   */
  protected isHovered(rect: XRPanelRect): boolean {
    return (
      this.pointer !== null &&
      this.contains(rect, this.pointer.x, this.pointer.y)
    );
  }

  /**
   * Trace a rectangle with rounded corners as the current path.
   * @param x Left edge.
   * @param y Top edge.
   * @param w Width.
   * @param h Height.
   * @param r Radius of the corners.
   */
  protected roundRect(x: number, y: number, w: number, h: number, r: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /**
   * Shorten a text with an ellipsis until it fits a width, with the font
   * currently set on the context.
   * @param text Text to fit.
   * @param maxWidth Width to fit it in.
   * @returns The text, shortened if it had to be.
   */
  protected fitText(text: string, maxWidth: number): string {
    const ctx = this.ctx;
    if (!ctx || ctx.measureText(text).width <= maxWidth) return text;
    let end = text.length;
    while (
      end > 1 &&
      ctx.measureText(text.slice(0, end) + '…').width > maxWidth
    )
      end--;
    return text.slice(0, end) + '…';
  }

  /**
   * Set the font of the context.
   * @param size Size in pixels.
   * @param bold Whether the font is bold.
   */
  protected setFont(size: number, bold: boolean = false) {
    if (this.ctx) {
      this.ctx.font = `${bold ? '600 ' : ''}${size}px ${XR_PANEL_THEME.font}`;
    }
  }

  /** Call the drag handler of a region with the position of the pointer. */
  private drag(region: XRPanelRegion, phase: XRPanelDragPhase) {
    const p = this.pointer;
    if (!p) return;
    region.onDrag?.(
      clamp01((p.x - region.x) / region.w),
      clamp01((p.y - region.y) / region.h),
      phase,
    );
    this.invalidate();
  }

  /** The topmost region under the pointer. */
  private regionAtPointer(): XRPanelRegion | undefined {
    const p = this.pointer;
    if (!p) return undefined;
    for (let i = this.regions.length - 1; i >= 0; i--) {
      if (this.contains(this.regions[i], p.x, p.y)) return this.regions[i];
    }
    return undefined;
  }

  /** Whether a point is inside a rectangle. */
  private contains(rect: XRPanelRect, x: number, y: number): boolean {
    return (
      x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h
    );
  }

  /** Convert UV coordinates of the mesh to pixels of the canvas. */
  private toPixels(u: number, v: number) {
    return { x: u * this.canvas.width, y: (1 - v) * this.canvas.height };
  }

  /** Size the mesh to the canvas. */
  private applyMeshScale() {
    this.mesh.scale.set(
      this.width * this.displayScale,
      this.height * this.displayScale,
      1,
    );
  }
}

/**
 * Clamp a number to the range 0 to 1.
 * @param value The number.
 * @returns The clamped number.
 */
export function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}
