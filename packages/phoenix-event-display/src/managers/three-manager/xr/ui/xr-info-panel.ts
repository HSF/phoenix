import { XRCanvasPanel, XR_PANEL_THEME as THEME } from './xr-canvas-panel';

/** Width of the panel in pixels. */
const WIDTH = 640;
/** Height of the title bar. */
const HEADER = 76;
/** Height of a line of information. */
const LINE = 44;
/** Padding around the content. */
const PAD = 20;
/** Most lines shown before the panel scrolls. */
const MAX_LINES = 12;

/**
 * A panel showing the properties of the object selected in XR, like the
 * "selected object" overlay of the web page.
 */
export class XRInfoPanel extends XRCanvasPanel {
  /** Called when the panel is closed with its close button. */
  public onClose?: () => void;

  /** Title, usually the name of the selected object. */
  private title = '';
  /** Lines of information as pairs of name and value. */
  private entries: [string, string][] = [];

  /**
   * Create the info panel.
   * @param canvas Canvas to draw on. Created if not given.
   */
  constructor(canvas?: HTMLCanvasElement) {
    super(WIDTH, HEADER + LINE + 2 * PAD, canvas);
    this.visible = false;
  }

  /**
   * Set what the panel shows.
   * @param title Title, usually the name of the selected object.
   * @param entries Lines of information as pairs of name and value.
   */
  public setContent(title: string, entries: [string, string][]) {
    this.title = title;
    this.entries = entries;
    this.scrollOffset = 0;
    const lines = Math.min(Math.max(entries.length, 1), MAX_LINES);
    this.setCanvasSize(WIDTH, HEADER + lines * LINE + 2 * PAD);
    this.invalidate();
  }

  /**
   * Draw the panel.
   * @override
   */
  protected paint() {
    const width = this.canvas.width;
    const height = this.canvas.height;
    const body = { x: 0, y: HEADER, w: width, h: height - HEADER - PAD };
    this.maxScroll = Math.max(0, this.entries.length * LINE + PAD - body.h);
    this.scrollOffset = Math.min(this.scrollOffset, this.maxScroll);

    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    this.roundRect(0, 0, width, height, 26);
    ctx.clip();
    ctx.fillStyle = THEME.background;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = THEME.header;
    ctx.fillRect(0, 0, width, HEADER);
    ctx.restore();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    this.setFont(30, true);
    ctx.fillStyle = THEME.text;
    ctx.fillText(
      this.fitText(this.title, width - 2 * PAD - 70),
      PAD + 6,
      HEADER / 2,
    );

    // Close button
    const close = { x: width - 70, y: 10, w: 56, h: HEADER - 20 };
    if (this.isHovered(close)) {
      ctx.fillStyle = THEME.rowHover;
      this.roundRect(close.x, close.y, close.w, close.h, 10);
      ctx.fill();
    }
    ctx.strokeStyle = THEME.text;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const cx = close.x + close.w / 2;
    const cy = close.y + close.h / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 11);
    ctx.lineTo(cx + 11, cy + 11);
    ctx.moveTo(cx + 11, cy - 11);
    ctx.lineTo(cx - 11, cy + 11);
    ctx.stroke();
    ctx.lineCap = 'butt';
    this.addRegion({ ...close, onClick: () => this.onClose?.() });

    // Lines of information
    ctx.save();
    ctx.beginPath();
    ctx.rect(body.x, body.y, body.w, body.h);
    ctx.clip();
    this.setFont(25);
    this.entries.forEach(([name, value], index) => {
      const y = body.y + PAD / 2 + index * LINE + LINE / 2 - this.scrollOffset;
      if (y < body.y - LINE || y > body.y + body.h + LINE) return;
      ctx.textAlign = 'left';
      ctx.fillStyle = THEME.textDim;
      ctx.fillText(this.fitText(name, width * 0.42), PAD + 6, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = THEME.text;
      ctx.fillText(this.fitText(value, width * 0.48), width - PAD - 6, y);
    });
    if (this.entries.length === 0) {
      ctx.textAlign = 'left';
      ctx.fillStyle = THEME.textDim;
      ctx.fillText('No information', PAD + 6, body.y + PAD / 2 + LINE / 2);
    }
    ctx.restore();

    ctx.strokeStyle = THEME.border;
    ctx.lineWidth = 3;
    this.roundRect(1.5, 1.5, width - 3, height - 3, 25);
    ctx.stroke();
  }
}
