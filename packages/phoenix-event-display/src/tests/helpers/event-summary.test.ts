import {
  buildEventSummaries,
  getAvailableColumns,
  summarizeEvent,
} from '../../helpers/event-summary';
import type {
  PhoenixEventData,
  PhoenixEventsData,
} from '../../lib/types/event-data';

describe('event-summary helpers', () => {
  describe('summarizeEvent', () => {
    it('should count every named collection and total the objects', () => {
      const eventData: PhoenixEventData = {
        Tracks: {
          Tracks: [{ pT: 10 }, { pT: 20 }],
          ExtraTracks: [{ pT: 30 }],
        },
        Jets: {
          AntiKt4: [
            { eta: 1, phi: 0.1 },
            { eta: 2, phi: 0.2 },
            { eta: 3, phi: 0.3 },
          ],
        },
        Hits: { Pixel: [{ pos: [1, 2, 3] }] },
      };

      const summary = summarizeEvent('event-1', eventData);

      expect(summary.eventKey).toBe('event-1');
      expect(summary.collectionCounts).toEqual({
        Tracks: 3,
        Jets: 3,
        Hits: 1,
      });
      expect(summary.totalObjects).toBe(7);
    });

    it('should count planar calorimeter cells from their cells array', () => {
      const eventData: PhoenixEventData = {
        PlanarCaloCells: {
          Layer1: {
            plane: [1, 0, 0, 0],
            cells: [{ energy: 1 }, { energy: 2 }],
          },
          Layer2: { plane: [0, 1, 0, 0], cells: [{ energy: 3 }] },
          Empty: { plane: [0, 0, 1, 0], cells: [] },
        },
      };

      const summary = summarizeEvent('planar', eventData);

      expect(summary.collectionCounts).toEqual({ PlanarCaloCells: 3 });
      expect(summary.totalObjects).toBe(3);
    });

    it('should omit types with no objects and ignore malformed collections', () => {
      const eventData = {
        Tracks: { Empty: [], NotAnArray: { length: 2 } },
        Jets: { Valid: [{ eta: 0 }] },
        MissingEnergy: 'not a collection',
        Muons: null,
        NotACollectionType: { Secret: [{}, {}] },
      } as unknown as PhoenixEventData;

      const summary = summarizeEvent('sparse', eventData);

      expect(summary.collectionCounts).toEqual({ Jets: 1 });
      expect(summary.totalObjects).toBe(1);
    });

    it('should prefer the spaced metadata keys and preserve zero', () => {
      const eventData: PhoenixEventData = {
        'event number': 0,
        eventNumber: 99,
        'run number': 42,
        runNumber: 43,
      };

      const summary = summarizeEvent('metadata', eventData);

      expect(summary.eventNumber).toBe(0);
      expect(summary.runNumber).toBe(42);
    });

    it('should fall back to the alternate metadata keys and undefined', () => {
      expect(summarizeEvent('alt', { eventNumber: 7, runNumber: 8 })).toEqual(
        expect.objectContaining({ eventNumber: 7, runNumber: 8 }),
      );

      const missing = summarizeEvent('missing', {});
      expect(missing.eventNumber).toBeUndefined();
      expect(missing.runNumber).toBeUndefined();
    });

    it('should compute the missing transverse energy magnitude', () => {
      const summary = summarizeEvent('met', {
        MissingEnergy: {
          MET: [{ etx: 3, ety: 4 }],
        },
      });

      expect(summary.met).toBe(5);
    });

    it('should skip empty MET collections and entries without components', () => {
      const summary = summarizeEvent('met-fallback', {
        MissingEnergy: {
          Empty: [],
          Incomplete: [{ etx: 3 } as any],
          Valid: [{ etx: -6, ety: 8 }],
        },
      });

      expect(summary.met).toBe(10);
    });

    it.each([
      ['null entry', null],
      ['NaN etx', { etx: NaN, ety: 2 }],
      ['infinite ety', { etx: 2, ety: Infinity }],
    ])('should skip a MET collection with %s', (_description, entry) => {
      const missingEnergy = { Invalid: [entry] };
      expect(
        summarizeEvent('with-valid-met', {
          MissingEnergy: {
            ...missingEnergy,
            Valid: [{ etx: 3, ety: 4 }],
          },
        }).met,
      ).toBe(5);
      expect(
        summarizeEvent('without-valid-met', { MissingEnergy: missingEnergy })
          .met,
      ).toBeNaN();
    });

    it('should use zero as a valid MET component', () => {
      const summary = summarizeEvent('zero-met', {
        MissingEnergy: { MET: [{ etx: 0, ety: 0 }] },
      });

      expect(summary.met).toBe(0);
    });

    it('should report NaN when there is no usable missing energy', () => {
      expect(summarizeEvent('none', {}).met).toBeNaN();
      expect(
        summarizeEvent('empty', { MissingEnergy: { MET: [] } }).met,
      ).toBeNaN();
      expect(
        summarizeEvent('incomplete', {
          MissingEnergy: { MET: [{ etx: 1 } as any] },
        }).met,
      ).toBeNaN();
    });
  });

  describe('buildEventSummaries', () => {
    it('should summarize every object event and skip non-object entries', () => {
      const eventsData = {
        first: {
          Tracks: { Tracks: [{ pT: 1 }] },
          'event number': 1,
        },
        nullEvent: null,
        primitiveEvent: 5,
        second: {
          Jets: { Jets: [{ eta: 0 }, { eta: 1 }] },
          'event number': 2,
        },
      } as unknown as PhoenixEventsData;

      const summaries = buildEventSummaries(eventsData);

      expect(summaries.map((summary) => summary.eventKey)).toEqual([
        'first',
        'second',
      ]);
      expect(summaries.map((summary) => summary.totalObjects)).toEqual([1, 2]);
      expect(summaries.map((summary) => summary.eventNumber)).toEqual([1, 2]);
    });

    it('should return an empty list for no events', () => {
      expect(buildEventSummaries({})).toEqual([]);
    });
  });

  describe('getAvailableColumns', () => {
    it('should deduplicate, sort, and put detector-level types last', () => {
      const summaries = [
        summarizeEvent('a', {
          Tracks: { Tracks: [{ pT: 1 }] },
          Hits: { Pixel: [{ pos: [0, 0, 0] }] },
          CaloCells: {
            LAr: [{ energy: 1, phi: 0.1, eta: 0.2, uuid: 'cell-1' }],
          },
        }),
        summarizeEvent('b', {
          Jets: { Jets: [{ eta: 0, phi: 0 }] },
          Tracks: { Extra: [{ pT: 2 }] },
          PlanarCaloCells: {
            Layer: { plane: [1, 0, 0, 0], cells: [{ energy: 2 }] },
          },
        }),
        summarizeEvent('c', {
          Vertices: { PV: [{ x: 0, y: 0, z: 0 }] },
        }),
      ];

      expect(getAvailableColumns(summaries)).toEqual([
        'Jets',
        'Tracks',
        'Vertices',
        'CaloCells',
        'Hits',
        'PlanarCaloCells',
      ]);
    });

    it('should return no columns when there are no collections', () => {
      expect(getAvailableColumns([])).toEqual([]);
      expect(getAvailableColumns([summarizeEvent('empty', {})])).toEqual([]);
    });
  });
});
