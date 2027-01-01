import { Cut } from '../../../lib/models/cut.model';

describe('Cut', () => {
  let model: Cut;

  beforeEach(() => {
    model = new Cut('test', 0, 1, 1);
  });

  afterEach(() => {
    model = undefined;
  });

  it('should create an instance of Cut model', () => {
    expect(model).toBeTruthy();
  });

  describe('cutPassed', () => {
    it('should keep values equal to either bound', () => {
      // The bounds are what the sliders show, so a value sitting exactly on
      // one must stay visible, e.g. a track with chi2 = 0 under the default
      // chi2 range of 0 to 100.
      const cut = new Cut('chi2', 0, 100);

      expect(cut.cutPassed(0)).toBe(true);
      expect(cut.cutPassed(100)).toBe(true);
      expect(cut.cutPassed(-0.1)).toBe(false);
      expect(cut.cutPassed(100.1)).toBe(false);
    });
  });

  it('should reset the values', () => {
    model.minValue = 10;
    model.maxValue = 20;

    model.reset();

    expect(model.minValue).toBe(0);
    expect(model.maxValue).toBe(1);
  });

  it.each([
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])('should reset slider enable flags to %s and %s', (min, max) => {
    const cut = new Cut('pt', 0, 100, 1, min, max);
    const slider = cut.getConfigRangeSlider(() => {});
    slider.enableMin = !min;
    slider.enableMax = !max;
    slider.setEnableMin(!min);
    slider.setEnableMax(!max);

    cut.reset();

    expect(slider.enableMin).toBe(min);
    expect(slider.enableMax).toBe(max);
  });

  describe('clone', () => {
    it('should return a Cut instance with the same properties', () => {
      const original = new Cut('pT', 0, 50000, 0.1, true, false);
      const cloned = original.clone();

      expect(cloned).toBeInstanceOf(Cut);
      expect(cloned).not.toBe(original);
      expect(cloned.field).toBe('pT');
      expect(cloned.minValue).toBe(0);
      expect(cloned.maxValue).toBe(50000);
      expect(cloned.step).toBe(0.1);
      expect(cloned.minCutActive).toBe(true);
      expect(cloned.maxCutActive).toBe(false);
    });

    it('should produce an independent copy that does not share state', () => {
      const original = new Cut('eta', -4, 4, 0.1);
      const cloned = original.clone();

      cloned.minValue = -2;
      cloned.maxValue = 2;

      expect(original.minValue).toBe(-4);
      expect(original.maxValue).toBe(4);
    });

    it('should preserve cutPassed behaviour on the clone', () => {
      const original = new Cut('phi', -3.14, 3.14, 0.01);
      const cloned = original.clone();

      expect(cloned.cutPassed(0)).toBe(true);
      expect(cloned.cutPassed(99)).toBe(false);
    });
  });

  // NEW TESTS START HERE

  describe('toJSON', () => {
    it('should return a plain object with all serializable fields', () => {
      const cut = new Cut('eta', -1.0, 1.0, 0.1, true, false);
      expect(cut.toJSON()).toEqual({
        field: 'eta',
        minValue: -1.0,
        maxValue: 1.0,
        step: 0.1,
        minCutActive: true,
        maxCutActive: false,
        // Carried so "Reset cuts" still restores the collection's full range
        // after a save/load round trip.
        defaults: {
          minValue: -1.0,
          maxValue: 1.0,
          minCutActive: true,
          maxCutActive: false,
        },
      });
    });

    it('should capture the current slider position, not the original defaults', () => {
      const cut = new Cut('pt', 0, 100);
      cut.minValue = 20;
      cut.maxValue = 80;
      const json = cut.toJSON();
      expect(json.minValue).toBe(20);
      expect(json.maxValue).toBe(80);
    });

    it('should not include configRangeSlider or private default fields', () => {
      const cut = new Cut('phi', -3.14, 3.14);
      const json = cut.toJSON() as any;
      expect('configRangeSlider' in json).toBe(false);
      expect('defaultMinValue' in json).toBe(false);
      expect('defaultMaxValue' in json).toBe(false);
    });

    it('should produce output that is safely JSON.stringify-able', () => {
      const cut = new Cut('eta', -2.5, 2.5, 0.05, true, true);
      expect(() => JSON.stringify(cut.toJSON())).not.toThrow();
    });
  });

  it('keeps the full slider range when first shown after restoring a cut', () => {
    const cut = new Cut('pt', 0, 100);
    cut.minValue = 20;
    cut.maxValue = 80;
    const restored = Cut.fromJSON(cut.toJSON());
    const slider = restored.getConfigRangeSlider(jest.fn());
    expect(slider).toMatchObject({
      min: 0,
      max: 100,
      value: 20,
      highValue: 80,
    });
    restored.reset();
    expect(slider).toMatchObject({ value: 0, highValue: 100 });
  });

  describe('fromJSON', () => {
    it('should reconstruct a Cut with all matching field values', () => {
      const cut = Cut.fromJSON({
        field: 'phi',
        minValue: 0.5,
        maxValue: 2.5,
        step: 0.05,
        minCutActive: true,
        maxCutActive: false,
      });
      expect(cut.field).toBe('phi');
      expect(cut.minValue).toBe(0.5);
      expect(cut.maxValue).toBe(2.5);
      expect(cut.step).toBe(0.05);
      expect(cut.minCutActive).toBe(true);
      expect(cut.maxCutActive).toBe(false);
    });

    it('should return a proper Cut instance with working methods', () => {
      const cut = Cut.fromJSON({
        field: 'eta',
        minValue: -0.5,
        maxValue: 0.5,
        step: 0.1,
        minCutActive: true,
        maxCutActive: true,
      });
      expect(cut).toBeInstanceOf(Cut);
      expect(cut.cutPassed(0)).toBe(true);
      expect(cut.cutPassed(1)).toBe(false);
    });
  });

  describe('applySavedState', () => {
    it('should leave untouched handles on the bounds fitted to this event', () => {
      const cut = new Cut('energy', 0, 856700, 1);
      cut.applySavedState({
        field: 'energy',
        minValue: 0,
        maxValue: 10000,
        step: 1,
        minCutActive: true,
        maxCutActive: true,
        defaults: {
          minValue: 0,
          maxValue: 10000,
          minCutActive: true,
          maxCutActive: true,
        },
      });

      expect(cut.minValue).toBe(0);
      expect(cut.maxValue).toBe(856700);
      cut.reset();
      expect(cut.minValue).toBe(0);
      expect(cut.maxValue).toBe(856700);
    });

    it('should restore a moved handle and update the slider', () => {
      const cut = new Cut('energy', 0, 856700, 1);
      cut.getConfigRangeSlider(jest.fn());
      cut.applySavedState({
        field: 'energy',
        minValue: 2500,
        maxValue: 10000,
        step: 1,
        minCutActive: true,
        maxCutActive: false,
        defaults: {
          minValue: 0,
          maxValue: 10000,
          minCutActive: true,
          maxCutActive: true,
        },
      });

      expect(cut.minValue).toBe(2500);
      expect(cut.maxValue).toBe(856700);
      expect(cut.minCutActive).toBe(true);
      expect(cut.maxCutActive).toBe(false);
      expect(cut.configRangeSlider.value).toBe(2500);
      expect(cut.configRangeSlider.highValue).toBe(856700);
      expect(cut.configRangeSlider.enableMax).toBe(false);
    });
  });

  describe('round-trip serialization', () => {
    it('should preserve all values through toJSON → stringify → parse → fromJSON', () => {
      const original = new Cut('eta', -1.2, 1.2, 0.1, true, true);
      original.minValue = -0.5;
      const restored = Cut.fromJSON(
        JSON.parse(JSON.stringify(original.toJSON())),
      );
      expect(restored.field).toBe('eta');
      expect(restored.minValue).toBe(-0.5);
      expect(restored.maxValue).toBe(1.2);
      expect(restored.step).toBe(0.1);
      expect(restored.minCutActive).toBe(true);
      expect(restored.maxCutActive).toBe(true);
    });

    it('should produce a Cut that filters values correctly after round-trip', () => {
      const original = new Cut('pt', 10, 50, 1, true, true);
      const restored = Cut.fromJSON(
        JSON.parse(JSON.stringify(original.toJSON())),
      );
      expect(restored.cutPassed(30)).toBe(true);
      expect(restored.cutPassed(5)).toBe(false);
      expect(restored.cutPassed(60)).toBe(false);
    });
  });
});

/**
 * A Cut remembers the bounds it was constructed with as the values `reset()`
 * restores. `clone()` and `fromJSON()` both rebuild a Cut through the
 * constructor using the *current* bounds, so any narrowing the user has done
 * silently becomes the new default and "Reset cuts" can no longer restore the
 * collection's real range.
 */
describe('Cut default bounds survive clone and fromJSON', () => {
  it('resets a clone to the original defaults, not the narrowed values', () => {
    const original = new Cut('pT', 0, 100, 1);

    // The user drags the slider in.
    original.minValue = 40;
    original.maxValue = 60;

    const cloned = original.clone();
    cloned.reset();

    expect(cloned.minValue).toBe(0);
    expect(cloned.maxValue).toBe(100);
  });

  it('keeps the clone resettable even when cloned before any change', () => {
    const original = new Cut('eta', -4, 4, 0.1);
    const cloned = original.clone();

    cloned.minValue = -1;
    cloned.maxValue = 1;
    cloned.reset();

    expect(cloned.minValue).toBe(-4);
    expect(cloned.maxValue).toBe(4);
  });

  it('restores config defaults after a save/load round trip', () => {
    const cut = new Cut('pT', 0, 100, 1);

    // Narrow it, then persist and restore as StateManager does.
    cut.minValue = 40;
    cut.maxValue = 60;
    const restored = Cut.fromJSON(cut.toJSON());

    // The saved narrowing is the active state ...
    expect(restored.minValue).toBe(40);
    expect(restored.maxValue).toBe(60);

    // ... but "Reset cuts" must still return to the collection's full range.
    restored.reset();

    expect(restored.minValue).toBe(0);
    expect(restored.maxValue).toBe(100);
  });

  it('falls back to the active values for a state file without defaults', () => {
    // Written by a Phoenix build from before `defaults` was persisted.
    const legacy = {
      field: 'pT',
      minValue: 40,
      maxValue: 60,
      step: 1,
      minCutActive: true,
      maxCutActive: true,
    };

    const restored = Cut.fromJSON(legacy);

    expect(restored.minValue).toBe(40);
    expect(restored.maxValue).toBe(60);

    // No defaults were saved, so the old behaviour stands: reset returns to
    // the values the file carried, rather than inventing a range.
    restored.reset();
    expect(restored.minValue).toBe(40);
    expect(restored.maxValue).toBe(60);
  });

  it('round trips the active cut flags without changing their defaults', () => {
    const cut = new Cut('phi', -3.14, 3.14, 0.01, true, false);

    cut.enableMinCut(false);
    cut.enableMaxCut(true);

    const restored = Cut.fromJSON(cut.toJSON());
    restored.reset();

    expect(restored.minCutActive).toBe(true);
    expect(restored.maxCutActive).toBe(false);
  });
});

describe('Cut.includeValues', () => {
  it('should widen the range to cover the values', () => {
    // CaloCluster energy is in MeV, so the configured 0 to 10000 MeV range
    // stops at 10 GeV, well below the clusters a real event contains.
    const cut = new Cut('energy', 0, 10000);

    expect(cut.cutPassed(856700)).toBe(false);

    cut.includeValues([2231, 856700, -1672]);

    expect(cut.minValue).toBe(-1672);
    expect(cut.maxValue).toBe(856700);
    expect(cut.cutPassed(856700)).toBe(true);
  });

  it('should leave a range which already covers the values alone', () => {
    const cut = new Cut('phi', -3.14, 3.14, 0.01);

    cut.includeValues([-3.129, 0, 3.128]);

    expect(cut.minValue).toBe(-3.14);
    expect(cut.maxValue).toBe(3.14);
  });

  it('should widen the defaults so that reset does not cut again', () => {
    const cut = new Cut('energy', 0, 10000);

    cut.includeValues([856700]);
    cut.reset();

    expect(cut.maxValue).toBe(856700);
    expect(cut.cutPassed(856700)).toBe(true);
  });

  it('should ignore values which are not numbers', () => {
    const cut = new Cut('et', 0, 10000);

    cut.includeValues([undefined, NaN, Infinity, '588.594' as any]);

    expect(cut.minValue).toBe(0);
    expect(cut.maxValue).toBe(10000);
  });

  it('should widen the bounds of a range slider which was already built', () => {
    const cut = new Cut('energy', 0, 10000);
    const slider = cut.getConfigRangeSlider(() => {});

    cut.includeValues([856700]);

    expect(slider.min).toBe(0);
    expect(slider.max).toBe(856700);
  });
});
