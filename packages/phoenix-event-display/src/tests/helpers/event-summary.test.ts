import {
  buildEventSummaries,
  computeDatasetStats,
  filterEventSummaries,
  getAvailableColumns,
  sortEventSummaries,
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

  describe('filterEventSummaries', () => {
    const sample = [
      summarizeEvent('run100_evt1', {
        'event number': 1,
        'run number': 100,
        Tracks: { Tracks: [{ pT: 10 }, { pT: 20 }] },
        Jets: { AntiKt4: [{ eta: 0, phi: 0 }] },
        MissingEnergy: { MET: [{ etx: 30, ety: 40 }] }, // met = 50
      }),
      summarizeEvent('run100_evt2', {
        'event number': 2,
        'run number': 100,
        Tracks: { Tracks: [{ pT: 5 }] },
      }),
      summarizeEvent('run200_evt3', {
        'event number': 3,
        'run number': 200,
        Jets: {
          AntiKt4: [
            { eta: 1, phi: 1 },
            { eta: 2, phi: 2 },
          ],
        },
        MissingEnergy: { MET: [{ etx: 0, ety: 120 }] }, // met = 120
      }),
    ];

    it('should filter by text query across eventKey, eventNumber, and runNumber', () => {
      expect(
        filterEventSummaries(sample, { query: 'RUN200' }).map(
          (s) => s.eventKey,
        ),
      ).toEqual(['run200_evt3']);
      expect(
        filterEventSummaries(sample, { query: '2' }).map((s) => s.eventKey),
      ).toEqual(['run100_evt2', 'run200_evt3']);
    });

    it('should filter by object count and MET bounds, excluding NaN MET', () => {
      expect(
        filterEventSummaries(sample, { minObjects: 2, maxObjects: 3 }).map(
          (s) => s.eventKey,
        ),
      ).toEqual(['run200_evt3']);
      expect(
        filterEventSummaries(sample, { minMet: 40, maxMet: 100 }).map(
          (s) => s.eventKey,
        ),
      ).toEqual(['run100_evt1']);
    });

    it('should filter by requiredTypes and handle degenerate inputs', () => {
      expect(
        filterEventSummaries(sample, {
          requiredTypes: ['Tracks', 'Jets'],
        }).map((s) => s.eventKey),
      ).toEqual(['run100_evt1']);
      expect(filterEventSummaries(null as any, {})).toEqual([]);
    });
  });

  describe('sortEventSummaries', () => {
    const sample = [
      summarizeEvent('b', {
        'event number': 10,
        Tracks: { Tracks: [{ pT: 1 }] },
      }),
      summarizeEvent('a', {
        'event number': 2,
        Tracks: { Tracks: [{ pT: 1 }, { pT: 2 }, { pT: 3 }] },
        MissingEnergy: { MET: [{ etx: 6, ety: 8 }] }, // met = 10
      }),
      summarizeEvent('c', {
        MissingEnergy: { MET: [{ etx: 3, ety: 4 }] }, // met = 5
      }),
    ];

    it('should sort immutably and place missing/NaN values last', () => {
      const byMet = sortEventSummaries(sample, 'met', 'desc');
      expect(byMet.map((s) => s.eventKey)).toEqual(['a', 'c', 'b']);

      const byEvtNum = sortEventSummaries(sample, 'eventNumber', 'asc');
      expect(byEvtNum.map((s) => s.eventKey)).toEqual(['a', 'b', 'c']);

      const byTracks = sortEventSummaries(sample, 'Tracks', 'desc');
      expect(byTracks.map((s) => s.eventKey)).toEqual(['a', 'b', 'c']);
      expect(sortEventSummaries(null as any, 'met')).toEqual([]);
    });
  });

  describe('computeDatasetStats', () => {
    it('should compute object and MET statistics ignoring NaN MET entries', () => {
      const sample = [
        summarizeEvent('e1', {
          Tracks: { Tracks: [{ pT: 1 }] },
          MissingEnergy: { MET: [{ etx: 30, ety: 40 }] }, // 50
        }),
        summarizeEvent('e2', {
          Tracks: { Tracks: [{ pT: 1 }] },
        }),
        summarizeEvent('e3', {
          Jets: {
            AntiKt4: [
              { eta: 0, phi: 0 },
              { eta: 1, phi: 0 },
            ],
          },
          MissingEnergy: { MET: [{ etx: 0, ety: 100 }] }, // 100
        }),
      ];

      const stats = computeDatasetStats(sample);
      expect(stats).toEqual({
        eventCount: 3,
        totalObjects: 6,
        minObjects: 1,
        maxObjects: 3,
        meanObjects: 2,
        metCount: 2,
        minMet: 50,
        maxMet: 100,
        meanMet: 75,
      });
    });

    it('should return safe defaults for empty or MET-less datasets', () => {
      const empty = computeDatasetStats([]);
      expect(empty.eventCount).toBe(0);
      expect(empty.minMet).toBeNaN();

      const noMet = computeDatasetStats([summarizeEvent('only', {})]);
      expect(noMet.eventCount).toBe(1);
      expect(noMet.metCount).toBe(0);
      expect(noMet.meanMet).toBeNaN();
    });
  });
});
