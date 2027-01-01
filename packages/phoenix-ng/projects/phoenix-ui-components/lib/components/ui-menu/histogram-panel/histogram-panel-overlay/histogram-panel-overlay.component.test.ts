import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistogramPanelOverlayComponent } from './histogram-panel-overlay.component';
import { EventDisplayService } from '../../../../services/event-display.service';
import { PhoenixUIModule } from '../../../phoenix-ui.module';
import { ATLAS_MASS_HISTOGRAM } from 'phoenix-event-display';
import type { HistogramConfig } from 'phoenix-event-display';

describe('HistogramPanelOverlayComponent', () => {
  let component: HistogramPanelOverlayComponent;
  let fixture: ComponentFixture<HistogramPanelOverlayComponent>;

  const mockEventDisplay = {
    on: jest.fn().mockReturnValue(jest.fn()),
  };

  const config: HistogramConfig = {
    title: 'Invariant Mass',
    xlabel: 'Mass (GeV)',
    ylabel: 'Entries',
    nbins: 10,
    xmin: 0,
    xmax: 100,
    lineColor: 857,
    fillColor: 857,
    fillStyle: 1001,
  };

  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    mockEventDisplay.on.mockReturnValue(jest.fn());

    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      declarations: [HistogramPanelOverlayComponent],
      providers: [{ provide: EventDisplayService, useValue: mockEventDisplay }],
    }).compileComponents();

    fixture = TestBed.createComponent(HistogramPanelOverlayComponent);
    component = fixture.componentInstance;
    component.config = config;
  });

  describe('histogram controls', () => {
    it('combines whole bins within the zoom and keeps empty bins at zero on log Y', () => {
      component.ngOnInit();
      expect(component['visibleHistogram']()).toBe(component['histogram']);
      [0, 20, 39, 60, 80, 100].forEach((value) => component.addValue(value));
      component.setView(5, 21, 75, true);
      const view = component['visibleHistogram']();
      expect(view.fXaxis.fXmin).toBe(20);
      expect(view.fXaxis.fXmax).toBe(80);
      expect(Array.from(view.fArray)).toEqual([0, 2, 0, 1, 0]);
      expect(view.fMinimum).toBeGreaterThan(0);
      expect(component.getHintPosition(50)).toBeCloseTo(50);
      expect(component.getHintPosition(20)).toBeCloseTo(10);
      component.addValue(41);
      expect(component['visibleHistogram']().fArray[2]).toBe(1);
      component.resetZoom();
      expect(component.logY).toBe(true);
      expect(component.bins).toBe(5);
      expect(Array.from(component['visibleHistogram']().fArray)).toEqual([
        0, 1, 2, 1, 1, 1, 0,
      ]);
      expect(component.entries).toBe(6);
      expect(component.mean).toBe(40);
      expect(component.outOfRange).toBe(1);
    });

    it('keeps a completely empty zoom safe for log Y and restores the default view', () => {
      component.ngOnInit();
      component.addValue(5);
      component.setView(5, 40, 80, true);
      const empty = component['visibleHistogram']();
      expect(empty.fMinimum).toBeGreaterThan(0);
      expect(Array.from(empty.fArray)).toEqual([0, 0, 0, 0]);
      component.setView(10, 0, 100, false);
      expect(component['visibleHistogram']()).toBe(component['histogram']);
      expect(component['visibleHistogram']().fArray[1]).toBe(1);
    });

    it('ignores invalid ranges and unsupported bin counts', () => {
      component.ngOnInit();
      component.setView(5, 20, 80, true);
      component.setView(3, 0, 100, false);
      component.setView(5, 80, 20, false);
      component.setView(5, NaN, 60, false);
      expect([
        component.bins,
        component.xMin,
        component.xMax,
        component.logY,
      ]).toEqual([5, 20, 80, true]);
    });

    it('resets the zoom from the panel without clearing the log scale or data', () => {
      component.showHistogram = true;
      fixture.detectChanges();
      try {
        const panel = fixture.nativeElement;
        component.addValue(50);
        const low = panel.querySelector('input[aria-label="X minimum"]');
        low.value = '30';
        low.dispatchEvent(new Event('change'));
        panel.querySelector('input[type="checkbox"]').click();
        fixture.detectChanges();
        expect(component.xMin).toBe(30);
        panel.querySelector('.histogram-controls button').click();
        fixture.detectChanges();
        expect(low.value).toBe('0');
        expect(component.logY).toBe(true);
        expect(component.entries).toBe(1);
      } finally {
        component.showHistogram = false;
      }
    });
  });

  it('excludes out-of-range values from entries and mean', () => {
    component.ngOnInit();

    component.addValue(50); // in range
    component.addValue(500); // overflow, outside [0, 100]
    component.addValue(-20); // underflow, outside [0, 100]

    expect(component.entries).toBe(1);
    expect(component.mean).toBeCloseTo(50);
  });

  it('revokes the export object URL only after the download starts', () => {
    // jsdom does not implement the object URL API, so install stubs.
    const createSpy = jest.fn().mockReturnValue('blob:mock');
    const revokeSpy = jest.fn();
    const originalCreate = (URL as any).createObjectURL;
    const originalRevoke = (URL as any).revokeObjectURL;
    (URL as any).createObjectURL = createSpy;
    (URL as any).revokeObjectURL = revokeSpy;
    jest.useFakeTimers();

    try {
      component.ngOnInit();
      component.addValue(50);
      component.exportCSV();

      expect(createSpy).toHaveBeenCalled();
      // Revoking synchronously can cancel the in-flight download.
      expect(revokeSpy).not.toHaveBeenCalled();

      jest.runAllTimers();
      expect(revokeSpy).toHaveBeenCalledWith('blob:mock');
    } finally {
      jest.useRealTimers();
      (URL as any).createObjectURL = originalCreate;
      (URL as any).revokeObjectURL = originalRevoke;
    }
  });

  it('keeps localStorage bounded when many values arrive', () => {
    component.ngOnInit();

    for (let i = 0; i < 6000; i++) {
      component.addValue(50);
    }

    const saved = JSON.parse(
      localStorage.getItem((component as any).storageKey) as string,
    );
    expect(saved.length).toBeLessThanOrEqual(5000);
    component.setView(5, 0, 100, false);
    expect(component['visibleHistogram']().fArray[3]).toBe(6000);
  });

  it('ignores persisted values that are out of range or not finite', () => {
    const key = 'phoenix-histogram-invariant-mass';
    localStorage.setItem(key, JSON.stringify([50, 500, -20, null, 'abc']));

    component.ngOnInit();

    expect(component.entries).toBe(1);
    expect(component.mean).toBeCloseTo(50);
  });

  describe('initial histogram draw', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      component.ngOnInit();
      component.histogramDiv = { nativeElement: document.createElement('div') };
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each(['hide', 'destroy'])('cancels the pending draw on %s', (action) => {
      const draw = jest.spyOn(component as any, 'drawHistogram');
      component.showHistogram = true;

      if (action === 'hide') component.showHistogram = false;
      else component.ngOnDestroy();
      jest.runOnlyPendingTimers();

      expect(draw).not.toHaveBeenCalled();
    });

    it.each(['hide', 'destroy', 'reopen'])(
      'ignores a draw that finishes after %s',
      async (action) => {
        jest
          .spyOn(component as any, 'withDarkGStyle')
          .mockReturnValue(Promise.resolve());
        const theme = jest.spyOn(component as any, 'applyDarkTheme');
        const draw = jest.spyOn(component as any, 'drawHistogram');
        component.showHistogram = true;
        jest.runOnlyPendingTimers();

        if (action === 'destroy') component.ngOnDestroy();
        else component.showHistogram = false;
        if (action === 'reopen') component.showHistogram = true;
        await draw.mock.results[0].value;

        expect(theme).not.toHaveBeenCalled();
        expect((component as any).drawn).toBe(false);

        if (action === 'reopen') {
          jest.runOnlyPendingTimers();
          await draw.mock.results[1].value;
          expect((component as any).drawn).toBe(true);
        }
      },
    );
  });

  it('cancels a queued redraw when the panel is hidden', () => {
    jest.useFakeTimers();
    component.ngOnInit();

    // Pretend the panel is drawn so addValue schedules a redraw.
    (component as any).drawn = true;
    (component as any).histogramDiv = {
      nativeElement: document.createElement('div'),
    };

    component.addValue(50);
    expect((component as any).redrawTimer).not.toBeNull();

    component.showHistogram = false;
    expect((component as any).redrawTimer).toBeNull();

    jest.useRealTimers();
  });

  it('unsubscribes from the event bus on destroy', () => {
    const unsubscribe = jest.fn();
    mockEventDisplay.on.mockReturnValueOnce(unsubscribe);

    component.ngOnInit();
    component.ngOnDestroy();

    expect(unsubscribe).toHaveBeenCalled();
  });

  describe('results outside the axis range', () => {
    let confirmSpy: jest.SpyInstance;

    beforeEach(() => {
      confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);
    });

    afterEach(() => {
      confirmSpy.mockRestore();
    });

    it('counts finite values outside the range and ignores non-numbers', () => {
      component.ngOnInit();

      component.addValue(50); // in range
      component.addValue(500); // above xmax
      component.addValue(-20); // below xmin
      component.addValue(NaN); // not a measurement
      component.addValue(Infinity);

      expect(component.entries).toBe(1);
      expect(component.outOfRange).toBe(2);
    });

    it('treats xmin as inside and xmax as outside, like a ROOT bin edge', () => {
      component.ngOnInit();

      component.addValue(0);
      component.addValue(100);

      expect(component.entries).toBe(1);
      expect(component.outOfRange).toBe(1);
    });

    it('counts persisted values that are outside the current range', () => {
      const key = 'phoenix-histogram-invariant-mass';
      localStorage.setItem(key, JSON.stringify([50, 500, -20, null, 'abc']));

      component.ngOnInit();

      expect(component.entries).toBe(1);
      expect(component.outOfRange).toBe(2);
    });

    it('words the note with the real range and unit', () => {
      component.config = ATLAS_MASS_HISTOGRAM;
      component.ngOnInit();
      expect(component.outOfRangeNote).toBe('');

      component.addValue(125); // Higgs, above 120 GeV
      expect(component.outOfRangeNote).toBe(
        '1 result outside 20 to 120 GeV is not included',
      );

      component.addValue(3.1); // J/psi, below 20 GeV
      expect(component.outOfRangeNote).toBe(
        '2 results outside 20 to 120 GeV are not included',
      );
    });

    it('keeps one empty status region and fills it when something is outside', () => {
      // Keep the draw that showHistogram schedules from running in jsdom.
      jest.useFakeTimers();
      try {
        component.showHistogram = true;
        fixture.detectChanges();
        const note = () =>
          fixture.nativeElement.querySelector('.histogram-outside');

        // Present from the start so a screen reader sees the first change.
        const region = note();
        expect(region).not.toBeNull();
        expect(region.getAttribute('role')).toBe('status');
        // No child nodes at all, so the :empty rule can collapse it.
        expect(region.childNodes.length).toBe(0);

        component.addValue(500);
        fixture.detectChanges();

        expect(note()).toBe(region);
        expect(region.textContent).toBe(
          '1 result outside 0 to 100 GeV is not included',
        );
      } finally {
        jest.useRealTimers();
      }
    });

    it('draws the note inside the plot area so the panel does not grow', () => {
      // On a 1366x768 screen the overlay is capped at 40vh, and an extra row
      // pushed the stats and the Reset and Export buttons out of view.
      jest.useFakeTimers();
      try {
        component.showHistogram = true;
        fixture.detectChanges();
        component.addValue(500);
        fixture.detectChanges();

        const note = fixture.nativeElement.querySelector('.histogram-outside');
        expect(note.parentElement.classList).toContain('histogram-wrapper');
        const container = fixture.nativeElement.querySelector(
          '.histogram-container',
        );
        const rows = Array.from(container.children).map(
          (e: Element) => e.className,
        );
        expect(rows.some((c: string) => c.includes('histogram-outside'))).toBe(
          false,
        );
      } finally {
        jest.useRealTimers();
      }
    });

    it('hides the empty-state hint once any result has arrived', () => {
      jest.useFakeTimers();
      try {
        component.showHistogram = true;
        fixture.detectChanges();
        const hint = () =>
          fixture.nativeElement.querySelector('.histogram-empty');
        expect(hint()).not.toBeNull();

        // Only a result outside the range: the note replaces the hint.
        component.addValue(500);
        fixture.detectChanges();
        expect(hint()).toBeNull();
      } finally {
        jest.useRealTimers();
      }
    });

    it('clears the count when the histogram is reset', () => {
      component.ngOnInit();
      component.addValue(50);
      component.addValue(500);

      component.resetHistogram();

      expect(component.entries).toBe(0);
      expect(component.outOfRange).toBe(0);
    });

    it('keeps the count when the reset is cancelled', () => {
      confirmSpy.mockReturnValue(false);
      component.ngOnInit();
      component.addValue(50);
      component.addValue(500);

      component.resetHistogram();

      expect(component.entries).toBe(1);
      expect(component.outOfRange).toBe(1);
    });

    it('lets reset clear the count when nothing is in range', () => {
      component.ngOnInit();
      component.addValue(500);

      component.resetHistogram();

      expect(component.outOfRange).toBe(0);
      expect(confirmSpy).toHaveBeenCalledTimes(1);
    });

    it('asks once and counts both kinds of result in the question', () => {
      component.ngOnInit();
      component.addValue(50);
      component.addValue(500);
      component.addValue(-20);

      component.resetHistogram();

      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect(confirmSpy).toHaveBeenCalledWith(
        'Clear all 3 entries? This cannot be undone.',
      );
    });

    it('does nothing on reset when there are no results at all', () => {
      component.ngOnInit();

      component.resetHistogram();

      expect(confirmSpy).not.toHaveBeenCalled();
    });

    describe('persistence', () => {
      const key = 'phoenix-histogram-invariant-mass';

      /** A fresh component on the same storage, like a page reload. */
      const reload = () => {
        const reloaded = TestBed.createComponent(
          HistogramPanelOverlayComponent,
        ).componentInstance;
        reloaded.config = config;
        reloaded.ngOnInit();
        return reloaded;
      };

      it('keeps the count across a reload without touching the stats', () => {
        component.ngOnInit();
        component.addValue(50);
        component.addValue(500);

        const reloaded = reload();

        expect(reloaded.outOfRange).toBe(1);
        expect(reloaded.entries).toBe(1);
        expect(reloaded.mean).toBeCloseTo(50);
      });

      it('keeps a count of only out-of-range results across a reload', () => {
        component.ngOnInit();
        component.addValue(500);

        const reloaded = reload();

        expect(reloaded.outOfRange).toBe(1);
        expect(reloaded.entries).toBe(0);
      });

      it('stores out-of-range results as plain numbers beside the rest', () => {
        component.ngOnInit();
        component.addValue(50);
        component.addValue(500);
        component.addValue(NaN);

        expect(JSON.parse(localStorage.getItem(key) as string)).toEqual([
          50, 500,
        ]);
      });

      it('does not drop restored out-of-range results on the next save', () => {
        localStorage.setItem(key, JSON.stringify([50, 500, -20, null, 'abc']));
        component.ngOnInit();

        component.addValue(60);

        expect(JSON.parse(localStorage.getItem(key) as string)).toEqual([
          50, 500, -20, 60,
        ]);
      });

      it('keeps out-of-range results out of the plot bins', () => {
        component.ngOnInit();
        component.addValue(50);
        component.addValue(500);
        component.addValue(-20);

        const bins: number[] = (component as any).histogram.fArray;
        // Cells 0 and last are jsroot's underflow and overflow.
        expect(bins[0]).toBe(0);
        expect(bins[bins.length - 1]).toBe(0);
        expect(bins.reduce((a, b) => a + b, 0)).toBe(1);
      });

      it('keeps out-of-range results out of the export', async () => {
        let blob: Blob | undefined;
        const originalCreate = (URL as any).createObjectURL;
        const originalRevoke = (URL as any).revokeObjectURL;
        (URL as any).createObjectURL = jest.fn((b: Blob) => {
          blob = b;
          return 'blob:mock';
        });
        (URL as any).revokeObjectURL = jest.fn();

        try {
          component.ngOnInit();
          component.addValue(50);
          component.addValue(500);
          component.exportCSV();

          const text = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsText(blob as Blob);
          });
          const rows = text.trim().split('\n').slice(1);
          const total = rows.reduce(
            (sum, row) => sum + Number(row.split('\t')[2]),
            0,
          );
          expect(total).toBe(1);
        } finally {
          (URL as any).createObjectURL = originalCreate;
          (URL as any).revokeObjectURL = originalRevoke;
        }
      });

      it('keeps storage bounded when only out-of-range results arrive', () => {
        component.ngOnInit();

        for (let i = 0; i < 6000; i++) {
          component.addValue(500);
        }

        const saved = JSON.parse(localStorage.getItem(key) as string);
        expect(saved.length).toBeLessThanOrEqual(5000);
      });

      it('forgets the saved results on reset', () => {
        component.ngOnInit();
        component.addValue(50);
        component.addValue(500);

        component.resetHistogram();

        expect(localStorage.getItem(key)).toBeNull();
        expect(reload().outOfRange).toBe(0);
      });
    });
  });
});
