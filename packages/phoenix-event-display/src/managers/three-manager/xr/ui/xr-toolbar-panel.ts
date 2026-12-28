import { XRCanvasPanel, XR_PANEL_THEME as THEME } from './xr-canvas-panel';

/** A button of the XR toolbar. */
export interface XRToolbarAction {
  /** Unique ID of the action, to replace or remove it. */
  id: string;
  /** Text of the button, or a function returning it if it changes. */
  label: string | (() => string);
  /** Called when the button is pressed. */
  onClick: () => void;
  /** Whether the button is drawn as switched on. */
  isActive?: () => boolean;
  /** Whether the button is shown. Shown if not given. */
  isVisible?: () => boolean;
  /** Whether the button stays when the toolbar is collapsed. */
  showWhenCollapsed?: boolean;
  /** Whether the button is among those on the ground in kiosk mode. */
  showInKiosk?: boolean;
}

/** Width of a button in pixels. */
const BUTTON_WIDTH = 176;
/** Height of a button in pixels. */
const BUTTON_HEIGHT = 92;
/** Gap between buttons. */
const GAP = 12;
/** Padding around the buttons. */
const PAD = 18;
/** Height of the status line above the buttons. */
const STATUS_HEIGHT = 50;
/** Milliseconds between checks for changes of the buttons. */
const CHANGE_CHECK_INTERVAL = 250;

/**
 * The toolbar of the XR user interface: a grid of buttons, with a line of
 * status text above. It plays the role the bar at the bottom of the web page
 * has there.
 */
export class XRToolbarPanel extends XRCanvasPanel {
  /** Width of a button with its gap, in metres, for laying out the toolbar. */
  public static readonly BUTTON_PITCH =
    (BUTTON_WIDTH + GAP) / XRCanvasPanel.PIXELS_PER_METRE;

  /** Actions of the toolbar. */
  private actions: XRToolbarAction[] = [];
  /** Function returning the status text. */
  private status?: () => string;
  /** Most buttons in a row. */
  private maxColumns = 8;
  /** Whether only the buttons which stay when collapsed are shown. */
  private collapsed = false;
  /** Fingerprint of what the last repaint showed. */
  private paintedSignature = '';
  /** Time of the last check for changes. */
  private lastChangeCheck = 0;

  /**
   * Create the toolbar panel.
   * @param canvas Canvas to draw on. Created if not given.
   */
  constructor(canvas?: HTMLCanvasElement) {
    super(BUTTON_WIDTH + 2 * PAD, BUTTON_HEIGHT + 2 * PAD, canvas);
  }

  /**
   * Set the buttons of the toolbar.
   * @param actions Actions, in the order of their buttons.
   */
  public setActions(actions: XRToolbarAction[]) {
    this.actions = actions;
    this.layout();
  }

  /**
   * Set the status text shown above the buttons.
   * @param status Function returning the text. Nothing is shown for an empty text.
   */
  public setStatus(status?: () => string) {
    this.status = status;
    this.layout();
  }

  /**
   * Set how many buttons fit in a row.
   * @param maxColumns Most buttons in a row.
   */
  public setMaxColumns(maxColumns: number) {
    maxColumns = Math.max(1, Math.floor(maxColumns));
    if (maxColumns === this.maxColumns) return;
    this.maxColumns = maxColumns;
    this.layout();
  }

  /**
   * Collapse the toolbar to the buttons marked to stay, without the status
   * text, so that it covers as little of the view as possible.
   * @param collapsed Whether to collapse the toolbar.
   */
  public setCollapsed(collapsed: boolean) {
    if (collapsed === this.collapsed) return;
    this.collapsed = collapsed;
    this.layout();
  }

  /**
   * Whether the toolbar is collapsed.
   * @returns Whether the toolbar is collapsed.
   */
  public isCollapsed(): boolean {
    return this.collapsed;
  }

  /**
   * Repaint the panel if it needs to be, which includes the buttons having
   * changed their text or state.
   * @param time Current time in milliseconds.
   * @returns Whether the panel was repainted.
   * @override
   */
  public update(time: number = 0): boolean {
    if (
      this.visible &&
      Math.abs(time - this.lastChangeCheck) >= CHANGE_CHECK_INTERVAL
    ) {
      this.lastChangeCheck = time;
      if (this.signature() !== this.paintedSignature) this.layout();
    }
    return super.update(time);
  }

  /**
   * Draw the toolbar.
   * @override
   */
  protected paint() {
    this.paintedSignature = this.signature();
    const ctx = this.ctx;
    if (!ctx) return;

    const width = this.canvas.width;
    const height = this.canvas.height;
    const actions = this.visibleActions();
    const columns = this.columns(actions.length);
    const status = this.statusText();

    ctx.fillStyle = THEME.background;
    this.roundRect(0, 0, width, height, 26);
    ctx.fill();
    ctx.strokeStyle = THEME.border;
    ctx.lineWidth = 3;
    this.roundRect(1.5, 1.5, width - 3, height - 3, 25);
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    let top = PAD;
    if (status) {
      this.setFont(24);
      ctx.fillStyle = THEME.textDim;
      ctx.fillText(
        this.fitText(status, width - 2 * PAD),
        width / 2,
        PAD + STATUS_HEIGHT / 2 - 6,
      );
      top += STATUS_HEIGHT;
    }

    actions.forEach((action, index) => {
      const rect = {
        x: PAD + (index % columns) * (BUTTON_WIDTH + GAP),
        y: top + Math.floor(index / columns) * (BUTTON_HEIGHT + GAP),
        w: BUTTON_WIDTH,
        h: BUTTON_HEIGHT,
      };
      const active = action.isActive?.() ?? false;
      ctx.fillStyle = this.isHovered(rect)
        ? THEME.rowHover
        : active
          ? 'rgba(63, 155, 255, 0.18)'
          : THEME.row;
      this.roundRect(rect.x, rect.y, rect.w, rect.h, 14);
      ctx.fill();
      ctx.strokeStyle = active ? THEME.accent : THEME.border;
      ctx.lineWidth = active ? 4 : 2;
      ctx.stroke();

      // Up to two lines of text, split at a line break
      const lines = this.labelOf(action).split('\n').slice(0, 2);
      this.setFont(26, true);
      ctx.fillStyle = THEME.text;
      lines.forEach((line, lineIndex) => {
        const offset = (lineIndex - (lines.length - 1) / 2) * 32;
        ctx.fillText(
          this.fitText(line, rect.w - 16),
          rect.x + rect.w / 2,
          rect.y + rect.h / 2 + offset,
        );
      });

      this.addRegion({
        ...rect,
        onClick: () => {
          action.onClick();
          this.invalidate();
        },
      });
    });
  }

  /** Size the panel to its buttons. */
  private layout() {
    const count = this.visibleActions().length;
    const columns = this.columns(count);
    const rows = Math.max(1, Math.ceil(count / columns));
    const status = this.statusText() ? STATUS_HEIGHT : 0;
    this.setCanvasSize(
      2 * PAD + columns * BUTTON_WIDTH + (columns - 1) * GAP,
      2 * PAD + status + rows * BUTTON_HEIGHT + (rows - 1) * GAP,
    );
    this.invalidate();
  }

  /** The actions whose buttons are shown. */
  private visibleActions(): XRToolbarAction[] {
    return this.actions.filter(
      (action) =>
        (action.isVisible?.() ?? true) &&
        (!this.collapsed || action.showWhenCollapsed),
    );
  }

  /** The status text which is shown, empty for none. */
  private statusText(): string {
    return this.collapsed ? '' : (this.status?.() ?? '');
  }

  /** Number of columns for a number of buttons. */
  private columns(count: number): number {
    return Math.max(1, Math.min(this.maxColumns, count));
  }

  /** Text of the button of an action. */
  private labelOf(action: XRToolbarAction): string {
    return typeof action.label === 'function' ? action.label() : action.label;
  }

  /** Fingerprint of everything the toolbar displays, to notice changes. */
  private signature(): string {
    return [
      this.statusText(),
      this.maxColumns,
      ...this.visibleActions().map(
        (action) =>
          `${action.id}:${this.labelOf(action)}:${action.isActive?.() ?? false}`,
      ),
    ].join('|');
  }
}
