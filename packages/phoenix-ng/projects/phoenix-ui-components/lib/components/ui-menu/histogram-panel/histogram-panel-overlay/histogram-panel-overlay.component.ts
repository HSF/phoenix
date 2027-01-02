import {
  Component,
  type OnInit,
  type OnDestroy,
  Input,
  ViewChild,
  ElementRef,
} from '@angular/core';
import {
  saveFile,
  type HistogramConfig,
  ATLAS_MASS_HISTOGRAM,
} from 'phoenix-event-display';
import { EventDisplayService } from '../../../../services/event-display.service';
import { createHistogram, gStyle } from 'jsroot';
import { cleanup, draw, redraw } from 'jsroot/draw';

/** localStorage key prefix for histogram persistence. */
const STORAGE_PREFIX = 'phoenix-histogram-';

/**
 * Upper bound on values kept in localStorage. Without a cap a long masterclass
 * session grows the entry unboundedly until setItem throws a quota error and
 * persistence silently stops working.
 */
const MAX_STORED_VALUES = 5000;

@Component({
  standalone: false,
  selector: 'app-histogram-panel-overlay',
  templateUrl: './histogram-panel-overlay.component.html',
  styleUrls: ['./histogram-panel-overlay.component.scss'],
})
export class HistogramPanelOverlayComponent implements OnInit, OnDestroy {
  /** Whether the histogram panel is visible. Uses setter to trigger draw on show. */
  private _showHistogram = false;
  @Input() set showHistogram(val: boolean) {
    const wasHidden = !this._showHistogram;
    this._showHistogram = val;
    if (val && wasHidden) {
      this.drawTimer = setTimeout(() => {
        this.drawTimer = null;
        this.drawHistogram();
      }, 0);
    } else if (!val) {
      // Invalidate an in-flight draw even if the panel reopens before it ends.
      this.drawGeneration++;
      if (this.drawTimer !== null) {
        clearTimeout(this.drawTimer);
        this.drawTimer = null;
      }
      this.drawn = false;
      // Drop any redraw queued while the panel was open. Leaving it armed both
      // holds the handle forever (so the next scheduleRedraw is a no-op and
      // live updates stop) and fires a redraw against a detached element.
      this.cancelRedraw();
    }
  }
  get showHistogram(): boolean {
    return this._showHistogram;
  }

  @Input() config: HistogramConfig = ATLAS_MASS_HISTOGRAM;

  @ViewChild('histogramDiv') histogramDiv: ElementRef<HTMLDivElement>;

  entries = 0;
  mean = 0;
  /** Finite results that fell outside the axis range and so are not drawn. */
  outOfRange = 0;
  private sumValues = 0;
  private rawValues: number[] = [];
  private histogram: any;
  binCounts: number[];
  bins: number;
  xMin: number;
  xMax: number;
  logY = false;
  private drawing = false;
  private pendingDraw = false;
  private drawn = false;
  private drawTimer: ReturnType<typeof setTimeout> | null = null;
  private drawGeneration = 0;
  private unsubscribe: () => void;
  private redrawTimer: any = null;

  constructor(private eventDisplay: EventDisplayService) {}

  ngOnInit() {
    const c = this.config;
    this.binCounts = [];
    this.bins = c.nbins;
    this.xMin = c.xmin;
    this.xMax = c.xmax;
    // Only combine whole bins. The stored raw values are capped, but the
    // original histogram contains every entry in the current session.
    for (let n = c.nbins; n >= 1; n--) {
      if (c.nbins % n === 0) this.binCounts.push(n);
    }
    this.histogram = this.createPlot(c.nbins, c.xmin, c.xmax);

    // Restore any saved state from a previous session
    this.restoreFromStorage();

    const eventName = c.eventName ?? 'result-recorded';
    this.unsubscribe = this.eventDisplay.on(eventName, (data: any) => {
      if (data?.mass != null) {
        this.addValue(data.mass);
      }
    });
  }

  ngOnDestroy() {
    this.unsubscribe?.();
    this.showHistogram = false;
  }

  /** Cancel a queued redraw and release its handle. */
  private cancelRedraw() {
    if (this.redrawTimer) {
      clearTimeout(this.redrawTimer);
      this.redrawTimer = null;
    }
  }

  /** Save gStyle, apply dark theme values, await callback, then restore gStyle. */
  private async withDarkGStyle(fn: () => Promise<any>): Promise<any> {
    const saved = {
      fCanvasColor: gStyle.fCanvasColor,
      fPadColor: gStyle.fPadColor,
      fFrameFillColor: gStyle.fFrameFillColor,
      fFrameLineColor: gStyle.fFrameLineColor,
    };

    // Dark theme: 1=black bg, 0=white text/lines
    gStyle.fCanvasColor = 1;
    gStyle.fPadColor = 1;
    gStyle.fFrameFillColor = 1;
    gStyle.fFrameLineColor = 0;

    try {
      return await fn();
    } finally {
      gStyle.fCanvasColor = saved.fCanvasColor;
      gStyle.fPadColor = saved.fPadColor;
      gStyle.fFrameFillColor = saved.fFrameFillColor;
      gStyle.fFrameLineColor = saved.fFrameLineColor;
    }
  }

  private createPlot(bins: number, min: number, max: number) {
    const c = this.config;
    const plot = createHistogram('TH1F', bins);
    plot.fName = 'hmass';
    plot.fTitle = '';
    plot.fXaxis.fXmin = min;
    plot.fXaxis.fXmax = max;
    plot.fXaxis.fTitle = c.xlabel;
    plot.fYaxis.fTitle = c.ylabel;
    plot.fLineColor = c.lineColor;
    plot.fLineWidth = 0;
    plot.fFillColor = c.fillColor;
    plot.fFillStyle = c.fillStyle;

    // Disable stat box — BIT(9) = 512
    plot.fBits = plot.fBits | 512;

    return plot;
  }

  get binWidth(): number {
    return (this.config.xmax - this.config.xmin) / this.bins;
  }

  setView(bins: number, min: number, max: number, logY: boolean) {
    const { xmin, xmax } = this.config;
    if (
      !this.binCounts.includes(bins) ||
      !(xmin <= min && min < max && max <= xmax)
    )
      return;
    const width = (xmax - xmin) / bins;
    // Snap outwards so the requested interval is always fully visible.
    // Allow for round-off when reusing an existing bin edge.
    const first = Math.floor((min - xmin) / width + 1e-10);
    const last = Math.ceil((max - xmin) / width - 1e-10);
    if (first >= last) return;
    this.bins = bins;
    this.xMin = first === 0 ? xmin : xmin + first * this.binWidth;
    this.xMax = last === bins ? xmax : xmin + last * this.binWidth;
    this.logY = logY;
    this.cancelRedraw();
    if (this.showHistogram && this.drawTimer === null)
      void this.drawHistogram();
  }

  resetZoom() {
    this.setView(this.bins, this.config.xmin, this.config.xmax, this.logY);
  }

  private binContent(index: number): number {
    const group = this.config.nbins / this.bins;
    let count = 0;
    for (let i = 1; i <= group; i++) {
      count += this.histogram.fArray[index * group + i];
    }
    return count;
  }

  private visibleHistogram() {
    const first = Math.round((this.xMin - this.config.xmin) / this.binWidth);
    const count = Math.round((this.xMax - this.xMin) / this.binWidth);
    if (count === this.config.nbins && !this.logY) return this.histogram;

    const view = this.createPlot(count, this.xMin, this.xMax);
    view.fEntries = 0;
    for (let i = 0; i < count; i++) {
      view.fArray[i + 1] = this.binContent(first + i);
      view.fEntries += view.fArray[i + 1];
    }
    // Set a positive axis floor without inventing entries in empty bins.
    if (this.logY) view.fMinimum = 0.5;
    return view;
  }

  private async drawHistogram(update = false) {
    const element = this.histogramDiv?.nativeElement;
    if (element && this.histogram) {
      const generation = this.drawGeneration;
      if (this.drawing) {
        this.pendingDraw = true;
        return;
      }
      const histogram = this.visibleHistogram();
      // Set axis colors for dark theme directly on histogram object (not gStyle)
      histogram.fXaxis.fAxisColor = 0;
      histogram.fXaxis.fLabelColor = 0;
      histogram.fXaxis.fTitleColor = 0;
      histogram.fYaxis.fAxisColor = 0;
      histogram.fYaxis.fLabelColor = 0;
      histogram.fYaxis.fTitleColor = 0;

      this.drawing = true;
      try {
        // A redraw reuses the old pad, including its log scale and zoom.
        if (!update && element.firstChild) cleanup(element);
        const render = update ? redraw : draw;
        await this.withDarkGStyle(() =>
          render(
            element,
            histogram,
            this.logY ? 'hist,no_stat,logy' : 'hist,no_stat',
          ),
        );
        if (
          generation === this.drawGeneration &&
          element === this.histogramDiv?.nativeElement
        ) {
          this.applyDarkTheme();
          this.drawn = true;
        }
      } finally {
        this.drawing = false;
        if (this.pendingDraw) {
          this.pendingDraw = false;
          if (this.showHistogram) void this.drawHistogram();
        }
      }
    }
  }

  /** Apply dark theme to jsroot SVG via direct DOM manipulation. */
  private applyDarkTheme() {
    const el = this.histogramDiv?.nativeElement;
    if (!el) return;

    const svg = el.querySelector('svg');
    if (svg) {
      svg.style.background = '#1a1a2e';
    }

    el.querySelectorAll('rect').forEach((rect: SVGRectElement) => {
      const fill = rect.getAttribute('fill');
      if (
        fill === 'white' ||
        fill === 'rgb(255, 255, 255)' ||
        fill === '#ffffff' ||
        fill === 'rgb(255,255,255)'
      ) {
        rect.setAttribute('fill', '#1a1a2e');
        rect.setAttribute('stroke', 'rgba(255,255,255,0.15)');
      }
    });

    el.querySelectorAll('line').forEach((line: SVGLineElement) => {
      const stroke = line.getAttribute('stroke');
      if (
        stroke === 'black' ||
        stroke === 'rgb(0, 0, 0)' ||
        stroke === '#000000' ||
        stroke === 'rgb(0,0,0)'
      ) {
        line.setAttribute('stroke', '#aaaaaa');
      }
    });

    el.querySelectorAll('path').forEach((path: SVGPathElement) => {
      const stroke = path.getAttribute('stroke');
      if (
        stroke === 'black' ||
        stroke === 'rgb(0, 0, 0)' ||
        stroke === '#000000' ||
        stroke === 'rgb(0,0,0)'
      ) {
        path.setAttribute('stroke', '#aaaaaa');
      }
    });

    el.querySelectorAll('text').forEach((text: SVGTextElement) => {
      const fill = text.getAttribute('fill');
      if (
        fill === 'black' ||
        fill === 'rgb(0, 0, 0)' ||
        fill === '#000000' ||
        fill === 'rgb(0,0,0)' ||
        !fill
      ) {
        text.setAttribute('fill', '#cccccc');
      }
    });
  }

  /**
   * Whether a value falls inside the configured axis range.
   *
   * jsroot's TH1.Fill clamps anything outside [xmin, xmax] into the underflow
   * or overflow cell, so such a value is never drawn. Counting it in `entries`
   * and `mean` would report statistics that the plot does not show.
   */
  private isInRange(value: number): boolean {
    return (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= this.config.xmin &&
      value < this.config.xmax
    );
  }

  /** Remember a raw value for storage, dropping the oldest past the cap. */
  private keepRaw(value: number) {
    this.rawValues.push(value);
    if (this.rawValues.length > MAX_STORED_VALUES) {
      this.rawValues.shift();
    }
  }

  /** Short note for the panel about results that the axis range hides. */
  get outOfRangeNote(): string {
    const n = this.outOfRange;
    if (n === 0) return '';
    const { xmin, xmax } = this.config;
    const subject = n === 1 ? 'result' : 'results';
    const verb = n === 1 ? 'is' : 'are';
    return `${n} ${subject} outside ${xmin} to ${xmax} GeV ${verb} not included`;
  }

  /** Add a value and schedule a debounced redraw. */
  addValue(value: number) {
    if (!this.histogram) return;
    if (!this.isInRange(value)) {
      // Finite results the range hides are saved too, so the note survives a
      // reload. They never reach the histogram, entries or mean.
      if (typeof value === 'number' && Number.isFinite(value)) {
        this.outOfRange++;
        this.keepRaw(value);
        this.saveToStorage();
      }
      return;
    }
    this.histogram.Fill(value);
    this.keepRaw(value);
    this.entries++;
    this.sumValues += value;
    this.mean = this.sumValues / this.entries;

    this.saveToStorage();

    if ((this.drawn || this.drawing) && this.histogramDiv?.nativeElement) {
      this.scheduleRedraw();
    }
  }

  /** Debounced redraw — coalesces rapid events (e.g. bulk load) into one repaint. */
  private scheduleRedraw() {
    if (this.redrawTimer) return;
    this.redrawTimer = setTimeout(async () => {
      this.redrawTimer = null;
      if (this.drawn || this.drawing) await this.drawHistogram(true);
    }, 50);
  }

  /** Reset histogram after user confirmation. */
  resetHistogram() {
    const total = this.entries + this.outOfRange;
    if (total === 0) return;
    if (!confirm(`Clear all ${total} entries? This cannot be undone.`)) {
      return;
    }
    this.clearHistogram();
  }

  /** Clear all histogram data and redraw. */
  private async clearHistogram() {
    if (!this.histogram) return;
    for (let i = 0; i < this.histogram.fArray.length; i++) {
      this.histogram.fArray[i] = 0;
    }
    this.histogram.fEntries = 0;
    this.entries = 0;
    this.mean = 0;
    this.sumValues = 0;
    this.rawValues = [];
    this.outOfRange = 0;

    this.clearStorage();

    if (this.drawn || this.drawing) await this.drawHistogram(true);
  }

  /** Get hint line position as percentage of the wrapper, accounting for jsroot pad margins. */
  getHintPosition(mass: number): number {
    const padLeft = 0.1; // jsroot default pad left margin
    const padRight = 0.1; // jsroot default pad right margin
    const fraction = (mass - this.xMin) / (this.xMax - this.xMin);
    return (padLeft + fraction * (1 - padLeft - padRight)) * 100;
  }

  /** Format hint label with mass value and unit for readability. */
  getHintLabel(hint: { mass: number; label: string }): string {
    const massStr =
      hint.mass >= 10
        ? hint.mass.toFixed(1)
        : hint.mass.toFixed(hint.mass < 1 ? 2 : 1);
    return `${hint.label} (${massStr} GeV)`;
  }

  /** Export histogram data as TSV. */
  exportCSV() {
    if (!this.histogram) return;
    const c = this.config;
    const binWidth = this.binWidth;
    let tsv = 'bin_low\tbin_high\tentries\n';
    for (let i = 1; i <= this.bins; i++) {
      const low = c.xmin + (i - 1) * binWidth;
      const high = low + binWidth;
      const content = this.binContent(i - 1);
      tsv += `${low.toFixed(2)}\t${high.toFixed(2)}\t${content}\n`;
    }

    const filename = c.title.toLowerCase().replace(/\s+/g, '_') + '_data.tsv';
    saveFile(tsv, filename, 'text/tab-separated-values');
  }

  // --- localStorage persistence ---

  /** Storage key derived from config title to avoid collisions between configs. */
  private get storageKey(): string {
    return (
      STORAGE_PREFIX + this.config.title.toLowerCase().replace(/\s+/g, '-')
    );
  }

  /** Save raw values to localStorage for crash recovery. */
  private saveToStorage() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.rawValues));
    } catch {
      // localStorage full or unavailable — silently ignore
    }
  }

  /** Restore histogram state from localStorage. */
  private restoreFromStorage() {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (!saved) return;

      const values: unknown = JSON.parse(saved);
      if (!Array.isArray(values) || values.length === 0) return;

      // Persisted data can be stale (written under a different range) or hand
      // edited, so re-validate rather than trusting it.
      for (const v of values.slice(-MAX_STORED_VALUES)) {
        if (!this.isInRange(v as number)) {
          // Keep finite out-of-range values so the next save does not wipe them.
          if (typeof v === 'number' && Number.isFinite(v)) {
            this.outOfRange++;
            this.rawValues.push(v);
          }
          continue;
        }
        const value = v as number;
        this.histogram.Fill(value);
        this.rawValues.push(value);
        this.entries++;
        this.sumValues += value;
      }
      this.mean = this.entries > 0 ? this.sumValues / this.entries : 0;
    } catch {
      // Corrupted data — start fresh
    }
  }

  /** Clear saved state from localStorage. */
  private clearStorage() {
    try {
      localStorage.removeItem(this.storageKey);
    } catch {
      // Ignore
    }
  }
}
