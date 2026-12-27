import type { PhoenixMenuNode } from '../../../ui-manager/phoenix-menu/phoenix-menu-node';
import {
  XRCanvasPanel,
  XR_PANEL_THEME as THEME,
  type XRPanelRect,
} from './xr-canvas-panel';

/** Width of the menu canvas in pixels. */
const WIDTH = 768;
/** Height of the menu canvas in pixels. */
const HEIGHT = 1024;
/** Height of the title bar. */
const HEADER = 84;
/** Padding around the content. */
const PAD = 18;
/** Height of the row of a menu node. */
const ROW = 62;
/** Indentation of each level of the tree. */
const INDENT = 30;
/** Width kept free for the scrollbar. */
const SCROLLBAR = 16;
/** Milliseconds between checks for changes made to the menu from outside. */
const CHANGE_CHECK_INTERVAL = 250;

/** Colors offered for a color option, as there is no color picker in XR. */
export const XR_MENU_PALETTE = [
  '#ffffff',
  '#ff4d4d',
  '#ff9f1a',
  '#ffe14d',
  '#4dff7c',
  '#4dd2ff',
  '#4d6bff',
  '#c44dff',
];

/** Heights of the rows of the different types of config. */
const CONFIG_HEIGHTS: { [type: string]: number } = {
  label: 48,
  checkbox: 56,
  slider: 60,
  button: 66,
  color: 60,
  rangeSlider: 116,
  select: 60,
};

/** A row of the menu: either a node of the tree or one of its configs. */
type MenuRow = {
  /** Node the row is of, or whose config it shows. */
  node: PhoenixMenuNode;
  /** Config the row shows, if it is not the row of the node itself. */
  config?: any;
  /** Level of indentation. */
  depth: number;
  /** Height in pixels. */
  height: number;
};

/**
 * The Phoenix menu as a panel in the 3D scene.
 *
 * This is a view of the same `PhoenixMenuNode` tree the Phoenix menu of the
 * web page shows. It does not build a menu of its own, so everything that is
 * added to the Phoenix menu appears here, and what is changed here is changed
 * in the web page and in a saved state as well.
 */
export class XRMenuPanel extends XRCanvasPanel {
  /** Called after the menu changed something. */
  public onChange?: () => void;

  /** Root node of the menu. */
  private root?: PhoenixMenuNode;
  /** Nodes whose configs are shown. */
  private openConfigs = new WeakSet<PhoenixMenuNode>();
  /** Fingerprint of what the last repaint showed. */
  private paintedSignature = '';
  /** Time of the last check for changes made from outside. */
  private lastChangeCheck = 0;

  /**
   * Create the menu panel.
   * @param canvas Canvas to draw on. Created if not given.
   */
  constructor(canvas?: HTMLCanvasElement) {
    super(WIDTH, HEIGHT, canvas);
  }

  /**
   * Set the menu to show.
   * @param root Root node of the Phoenix menu.
   */
  public setRoot(root?: PhoenixMenuNode) {
    this.root = root;
    this.scrollOffset = 0;
    this.invalidate();
  }

  /**
   * Whether there is a menu to show.
   * @returns Whether a root node is set.
   */
  public hasRoot(): boolean {
    return !!this.root;
  }

  /**
   * Repaint the panel if it needs to be, which includes the menu having been
   * changed by something else - a new event, or the menu of the web page.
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
      if (this.signature(this.buildRows()) !== this.paintedSignature) {
        this.invalidate();
      }
    }
    return super.update(time);
  }

  /**
   * Draw the menu.
   * @override
   */
  protected paint() {
    const rows = this.buildRows();
    this.paintedSignature = this.signature(rows);

    const body: XRPanelRect = {
      x: 0,
      y: HEADER,
      w: WIDTH,
      h: HEIGHT - HEADER - PAD,
    };
    const contentHeight = rows.reduce((sum, row) => sum + row.height, 0);
    this.maxScroll = Math.max(0, contentHeight - body.h);
    this.scrollOffset = Math.min(this.scrollOffset, this.maxScroll);

    const ctx = this.ctx;
    if (!ctx) return;

    // Background and title bar
    ctx.save();
    this.roundRect(0, 0, WIDTH, HEIGHT, 28);
    ctx.clip();
    ctx.fillStyle = THEME.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = THEME.header;
    ctx.fillRect(0, 0, WIDTH, HEADER);
    ctx.restore();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    this.setFont(32, true);
    ctx.fillStyle = THEME.text;
    ctx.fillText(
      this.fitText(this.root?.name ?? 'Phoenix Menu', WIDTH - 2 * PAD - 70),
      PAD + 10,
      HEADER / 2,
    );
    if (this.root && this.hasVisibleConfigs(this.root)) {
      this.paintOptionsButton(this.root, WIDTH - PAD - 56, 0, HEADER);
    }

    if (!this.root) {
      this.setFont(26);
      ctx.fillStyle = THEME.textDim;
      ctx.textAlign = 'center';
      ctx.fillText('No Phoenix menu is configured', WIDTH / 2, HEIGHT / 2);
      ctx.textAlign = 'left';
    }

    // Rows, clipped to the scrolling area
    ctx.save();
    ctx.beginPath();
    ctx.rect(body.x, body.y, body.w, body.h);
    ctx.clip();
    let y = body.y - this.scrollOffset;
    for (const row of rows) {
      if (y + row.height > body.y && y < body.y + body.h) {
        if (row.config) {
          this.paintConfigRow(row, y, body);
        } else {
          this.paintNodeRow(row, y, body);
        }
      }
      y += row.height;
    }
    ctx.restore();

    // Scrollbar
    if (this.maxScroll > 0) {
      const track = {
        x: WIDTH - SCROLLBAR - 2,
        y: body.y,
        w: SCROLLBAR,
        h: body.h,
      };
      const thumbHeight = Math.max(60, (body.h * body.h) / contentHeight);
      const thumbY =
        track.y +
        ((track.h - thumbHeight) * this.scrollOffset) / this.maxScroll;
      ctx.fillStyle = THEME.row;
      this.roundRect(track.x + 4, track.y, 8, track.h, 4);
      ctx.fill();
      ctx.fillStyle = THEME.off;
      this.roundRect(track.x + 4, thumbY, 8, thumbHeight, 4);
      ctx.fill();
      this.addRegion({
        ...track,
        onDrag: (_fx, fy) => {
          this.scrollOffset = fy * this.maxScroll;
        },
      });
    }

    // Border
    ctx.strokeStyle = THEME.border;
    ctx.lineWidth = 3;
    this.roundRect(1.5, 1.5, WIDTH - 3, HEIGHT - 3, 27);
    ctx.stroke();
  }

  /**
   * List the rows which are currently part of the menu, top to bottom.
   * @returns The rows.
   */
  private buildRows(): MenuRow[] {
    const rows: MenuRow[] = [];
    const root = this.root;
    if (!root) return rows;

    const addConfigs = (node: PhoenixMenuNode, depth: number) => {
      for (const config of node.configs as any[]) {
        if (config.hidden) continue;
        rows.push({
          node,
          config,
          depth,
          height: CONFIG_HEIGHTS[config.type] ?? CONFIG_HEIGHTS.label,
        });
      }
    };
    const addNode = (node: PhoenixMenuNode, depth: number) => {
      rows.push({ node, depth, height: ROW });
      if (this.openConfigs.has(node)) addConfigs(node, depth + 1);
      if (node.childrenActive) {
        for (const child of node.children) addNode(child, depth + 1);
      }
    };

    // The root is the title bar, so its children are the top level.
    if (this.openConfigs.has(root)) addConfigs(root, 0);
    for (const child of root.children) addNode(child, 0);
    return rows;
  }

  /**
   * Fingerprint of everything the rows display, to notice changes.
   * @param rows Rows of the menu.
   * @returns The fingerprint.
   */
  private signature(rows: MenuRow[]): string {
    const parts: any[] = [this.root?.name];
    for (const { node, config } of rows) {
      if (config) {
        parts.push(
          config.label,
          config.isChecked,
          config.value,
          config.highValue,
          config.color,
          config.enableMin,
          config.enableMax,
          config.min,
          config.max,
          config.options?.length,
        );
      } else {
        parts.push(
          node.name,
          node.toggleState,
          node.childrenActive,
          node.children.length,
          this.hasVisibleConfigs(node),
        );
      }
    }
    return parts.join('|');
  }

  /** Whether a node has configs to show. */
  private hasVisibleConfigs(node: PhoenixMenuNode): boolean {
    return (node.configs as any[]).some((config) => !config.hidden);
  }

  /** Something was changed through the menu. */
  private changed() {
    this.invalidate();
    this.onChange?.();
  }

  /** Show or hide the configs of a node. */
  private toggleConfigs(node: PhoenixMenuNode) {
    if (this.openConfigs.has(node)) {
      this.openConfigs.delete(node);
    } else {
      this.openConfigs.add(node);
    }
    this.invalidate();
  }

  /**
   * Draw the row of a node: expander, toggle, name and options button.
   */
  private paintNodeRow(row: MenuRow, y: number, clip: XRPanelRect) {
    const ctx = this.ctx!;
    const node = row.node;
    const right = WIDTH - PAD - SCROLLBAR;
    const mid = y + ROW / 2;
    const rect = { x: PAD, y: y + 2, w: right - PAD, h: ROW - 4 };
    const hasChildren = node.children.length > 0;
    const hasConfigs = this.hasVisibleConfigs(node);

    ctx.fillStyle = this.isHovered(rect) ? THEME.rowHover : THEME.row;
    this.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    this.addRegion(
      {
        ...rect,
        onClick: () => {
          if (hasChildren) {
            node.childrenActive = !node.childrenActive;
            this.changed();
          } else if (hasConfigs) {
            this.toggleConfigs(node);
          }
        },
      },
      clip,
    );

    let x = PAD + row.depth * INDENT + 12;

    // Expander
    if (hasChildren) {
      ctx.fillStyle = THEME.textDim;
      ctx.beginPath();
      if (node.childrenActive) {
        ctx.moveTo(x, mid - 6);
        ctx.lineTo(x + 20, mid - 6);
        ctx.lineTo(x + 10, mid + 8);
      } else {
        ctx.moveTo(x + 4, mid - 10);
        ctx.lineTo(x + 18, mid);
        ctx.lineTo(x + 4, mid + 10);
      }
      ctx.closePath();
      ctx.fill();
    }
    // Room between the two, so that a finger can tell them apart
    x += 48;

    // Toggle
    const isOn = node.toggleState ?? true;
    if (node.onToggle) {
      ctx.fillStyle = isOn ? THEME.accent : THEME.off;
      this.roundRect(x, mid - 16, 58, 32, 16);
      ctx.fill();
      ctx.fillStyle = THEME.text;
      ctx.beginPath();
      ctx.arc(isOn ? x + 42 : x + 16, mid, 12, 0, Math.PI * 2);
      ctx.fill();
      this.addRegion(
        {
          x: x - 10,
          y,
          w: 80,
          h: ROW,
          onClick: () => {
            node.toggleSelfAndDescendants(!isOn);
            this.changed();
          },
        },
        clip,
      );
      x += 74;
    }

    // Options button
    let nameRight = right - 12;
    if (hasConfigs) {
      nameRight = right - 64;
      this.paintOptionsButton(node, right - 58, y, ROW, clip);
    }

    // Name
    this.setFont(28);
    ctx.textAlign = 'left';
    ctx.fillStyle = isOn ? THEME.text : THEME.textDim;
    ctx.fillText(this.fitText(node.name, nameRight - x), x, mid);
  }

  /**
   * Draw the button which shows and hides the configs of a node.
   */
  private paintOptionsButton(
    node: PhoenixMenuNode,
    x: number,
    y: number,
    height: number,
    clip?: XRPanelRect,
  ) {
    const ctx = this.ctx!;
    const rect = { x, y: y + 4, w: 54, h: height - 8 };
    const mid = y + height / 2;
    const open = this.openConfigs.has(node);

    if (this.isHovered(rect)) {
      ctx.fillStyle = THEME.rowHover;
      this.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
    }
    // Two sliders as the icon for "options"
    ctx.strokeStyle = open ? THEME.accent : THEME.textDim;
    ctx.fillStyle = open ? THEME.accent : THEME.textDim;
    ctx.lineWidth = 3;
    for (const [dy, knob] of [
      [-8, 0.3],
      [8, 0.7],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x + 11, mid + dy);
      ctx.lineTo(x + 43, mid + dy);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 11 + 32 * knob, mid + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    this.addRegion({ ...rect, onClick: () => this.toggleConfigs(node) }, clip);
  }

  /**
   * Draw the row of a config and make it interactive.
   */
  private paintConfigRow(row: MenuRow, y: number, clip: XRPanelRect) {
    const ctx = this.ctx!;
    const config = row.config;
    const right = WIDTH - PAD - SCROLLBAR;
    const x = PAD + row.depth * INDENT + 12;
    const w = right - 12 - x;
    const h = row.height;
    const mid = y + h / 2;

    ctx.fillStyle = THEME.config;
    ctx.fillRect(PAD, y, right - PAD, h);

    this.setFont(24, config.type === 'label');
    ctx.textAlign = 'left';
    ctx.fillStyle = config.type === 'label' ? THEME.text : THEME.textDim;
    const label = String(config.label ?? '');

    switch (config.type) {
      case 'checkbox': {
        ctx.fillText(this.fitText(label, w - 50), x, mid);
        this.paintCheckbox(x + w - 32, mid - 16, !!config.isChecked);
        this.addRegion(
          {
            x,
            y,
            w,
            h,
            onClick: () => {
              config.isChecked = !config.isChecked;
              config.onChange?.(config.isChecked);
              this.changed();
            },
          },
          clip,
        );
        break;
      }

      case 'slider': {
        const labelWidth = w * 0.36;
        const valueWidth = 100;
        ctx.fillText(this.fitText(label, labelWidth - 8), x, mid);
        const min = Number(config.min);
        const max = Number(config.max);
        const value = Number(config.value ?? min);
        const track = {
          x: x + labelWidth + 14,
          w: w - labelWidth - valueWidth - 28,
        };
        this.paintTrack(track.x, track.w, mid, [
          { fraction: fraction(value, min, max), active: true },
        ]);
        ctx.textAlign = 'right';
        ctx.fillStyle = THEME.text;
        ctx.fillText(formatNumber(value), x + w, mid);
        if (max > min) {
          this.addRegion(
            {
              x: track.x,
              y,
              w: track.w,
              h,
              onDrag: (fx) => {
                const step = config.step || (max - min) / 100;
                config.value = snap(min + fx * (max - min), min, max, step);
                config.onChange?.(config.value);
                this.onChange?.();
              },
            },
            clip,
          );
        }
        break;
      }

      case 'button': {
        const rect = { x, y: y + 7, w, h: h - 14 };
        ctx.fillStyle = this.isHovered(rect) ? THEME.rowHover : THEME.row;
        this.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
        ctx.fill();
        ctx.strokeStyle = THEME.border;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = THEME.text;
        ctx.textAlign = 'center';
        ctx.fillText(this.fitText(label, w - 20), x + w / 2, mid);
        this.addRegion(
          {
            ...rect,
            onClick: () => {
              config.onClick?.();
              this.changed();
            },
          },
          clip,
        );
        break;
      }

      case 'color': {
        const size = 36;
        const gap = 8;
        const paletteWidth = XR_MENU_PALETTE.length * (size + gap);
        ctx.fillText(this.fitText(label, w - paletteWidth - 60), x, mid);
        // The current color, which need not be one of the palette
        if (config.color) {
          ctx.fillStyle = config.color;
          ctx.beginPath();
          ctx.arc(x + w - paletteWidth - 28, mid, 13, 0, Math.PI * 2);
          ctx.fill();
        }
        XR_MENU_PALETTE.forEach((color, index) => {
          const sx = x + w - paletteWidth + index * (size + gap) + gap;
          const rect = { x: sx, y: mid - size / 2, w: size, h: size };
          ctx.fillStyle = color;
          this.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
          ctx.fill();
          const selected = String(config.color).toLowerCase() === color;
          if (selected || this.isHovered(rect)) {
            ctx.strokeStyle = selected ? THEME.accent : THEME.text;
            ctx.lineWidth = 4;
            this.roundRect(rect.x - 3, rect.y - 3, size + 6, size + 6, 10);
            ctx.stroke();
          }
          this.addRegion(
            {
              x: sx - gap / 2,
              y,
              w: size + gap,
              h,
              onClick: () => {
                config.color = color;
                config.onChange?.(color);
                this.changed();
              },
            },
            clip,
          );
        });
        break;
      }

      case 'rangeSlider': {
        const min = Number(config.min);
        const max = Number(config.max);
        const low = Number(config.value ?? min);
        const high = Number(config.highValue ?? max);
        const line1 = y + 30;
        const line2 = y + 80;
        const range = `${formatNumber(low)} – ${formatNumber(high)}`;

        ctx.textAlign = 'right';
        ctx.fillStyle = THEME.text;
        ctx.fillText(range, x + w, line1);
        const rangeWidth = ctx.measureText(range).width;
        ctx.textAlign = 'left';
        ctx.fillStyle = THEME.textDim;
        ctx.fillText(this.fitText(label, w - rangeWidth - 16), x, line1);

        // Checkboxes switching the lower and the upper bound on and off
        this.paintCheckbox(x, line2 - 16, !!config.enableMin);
        this.addRegion(
          {
            x: x - 8,
            y: y + 50,
            w: 48,
            h: 60,
            onClick: () => {
              config.enableMin = !config.enableMin;
              config.setEnableMin?.(config.enableMin);
              this.changed();
            },
          },
          clip,
        );
        this.paintCheckbox(x + w - 32, line2 - 16, !!config.enableMax);
        this.addRegion(
          {
            x: x + w - 40,
            y: y + 50,
            w: 48,
            h: 60,
            onClick: () => {
              config.enableMax = !config.enableMax;
              config.setEnableMax?.(config.enableMax);
              this.changed();
            },
          },
          clip,
        );

        const track = { x: x + 62, w: w - 124 };
        this.paintTrack(track.x, track.w, line2, [
          { fraction: fraction(low, min, max), active: !!config.enableMin },
          { fraction: fraction(high, min, max), active: !!config.enableMax },
        ]);
        if (max > min) {
          // Which of the two ends is being dragged, decided when it starts
          let draggingLow = true;
          this.addRegion(
            {
              x: track.x,
              y: y + 50,
              w: track.w,
              h: 60,
              onDrag: (fx, _fy, phase) => {
                const step = config.step || (max - min) / 100;
                const value = snap(min + fx * (max - min), min, max, step);
                const currentLow = Number(config.value ?? min);
                const currentHigh = Number(config.highValue ?? max);
                if (phase === 'start') {
                  draggingLow =
                    Math.abs(value - currentLow) <=
                    Math.abs(value - currentHigh);
                }
                if (phase === 'end') return;
                config.value = draggingLow
                  ? Math.min(value, currentHigh)
                  : currentLow;
                config.highValue = draggingLow
                  ? currentHigh
                  : Math.max(value, currentLow);
                config.onChange?.({
                  value: config.value,
                  highValue: config.highValue,
                });
                this.onChange?.();
              },
            },
            clip,
          );
        }
        break;
      }

      case 'select': {
        const options: string[] = config.options ?? [];
        const labelWidth = w * 0.36;
        ctx.fillText(this.fitText(label, labelWidth - 8), x, mid);
        const current = config.value ?? options[0] ?? '';
        const box = {
          x: x + labelWidth,
          y: y + 8,
          w: w - labelWidth,
          h: h - 16,
        };
        ctx.fillStyle = THEME.row;
        this.roundRect(box.x, box.y, box.w, box.h, 10);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = THEME.text;
        ctx.fillText(
          this.fitText(String(current), box.w - 110),
          box.x + box.w / 2,
          mid,
        );
        // Arrows stepping through the options, as there is no dropdown
        [-1, 1].forEach((direction) => {
          const arrow = {
            x: direction < 0 ? box.x : box.x + box.w - 50,
            y: box.y,
            w: 50,
            h: box.h,
          };
          const cx = arrow.x + 25;
          ctx.fillStyle = this.isHovered(arrow) ? THEME.accent : THEME.textDim;
          ctx.beginPath();
          ctx.moveTo(cx + direction * 9, mid);
          ctx.lineTo(cx - direction * 7, mid - 11);
          ctx.lineTo(cx - direction * 7, mid + 11);
          ctx.closePath();
          ctx.fill();
          this.addRegion(
            {
              ...arrow,
              onClick: () => {
                if (options.length === 0) return;
                const index = Math.max(options.indexOf(current), 0);
                const next =
                  options[
                    (index + direction + options.length) % options.length
                  ];
                config.value = next;
                config.onChange?.(next);
                this.changed();
              },
            },
            clip,
          );
        });
        break;
      }

      default:
        // A plain label, or a type of config this panel does not know yet
        ctx.fillText(this.fitText(label, w), x, mid);
    }
  }

  /** Draw a checkbox. */
  private paintCheckbox(x: number, y: number, checked: boolean) {
    const ctx = this.ctx!;
    const size = 32;
    this.roundRect(x, y, size, size, 7);
    if (checked) {
      ctx.fillStyle = THEME.accent;
      ctx.fill();
      ctx.strokeStyle = THEME.text;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 7, y + 17);
      ctx.lineTo(x + 14, y + 24);
      ctx.lineTo(x + 26, y + 9);
      ctx.stroke();
    } else {
      ctx.strokeStyle = THEME.textDim;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  /**
   * Draw the track of a slider with its handles. With two handles the part
   * between them is highlighted, with one the part before it.
   */
  private paintTrack(
    x: number,
    w: number,
    y: number,
    handles: { fraction: number; active: boolean }[],
  ) {
    const ctx = this.ctx!;
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = THEME.off;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();

    const from = handles.length > 1 ? handles[0].fraction : 0;
    const to = handles[handles.length - 1].fraction;
    ctx.strokeStyle = THEME.accent;
    ctx.beginPath();
    ctx.moveTo(x + w * from, y);
    ctx.lineTo(x + w * to, y);
    ctx.stroke();
    ctx.lineCap = 'butt';

    for (const handle of handles) {
      ctx.fillStyle = handle.active ? THEME.text : THEME.off;
      ctx.beginPath();
      ctx.arc(x + w * handle.fraction, y, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Position of a value in a range, as a fraction from 0 to 1. */
function fraction(value: number, min: number, max: number): number {
  if (!(max > min)) return 0;
  return Math.min(Math.max((value - min) / (max - min), 0), 1);
}

/** Round a value to the steps of a slider, without floating point noise. */
function snap(value: number, min: number, max: number, step: number): number {
  const snapped = min + Math.round((value - min) / step) * step;
  return parseFloat(Math.min(Math.max(snapped, min), max).toPrecision(12));
}

/** Format a number for display in the small space of a menu row. */
function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  return parseFloat(value.toPrecision(4)).toString();
}
