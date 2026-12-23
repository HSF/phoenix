import {
  buildEventSummaries,
  getAvailableColumns,
  summarizeEvent,
} from '../../helpers/event-summary';

describe('event-summary', () => {
  it('should summarize standard collections, PlanarCaloCells, metadata, and MET', () => {
    const summary = summarizeEvent('evt1', {
      'event number': 42,
      'run number': 1001,
      Tracks: {
        TrackColA: [{ pos: [] }, { pos: [] }],
        TrackColB: [{ pos: [] }],
      },
      Jets: {
        JetCol: [{ eta: 0, phi: 0 }],
      },
      PlanarCaloCells: {
        FCAL: {
          plane: [0, 0, 1, 4700],
          cells: [{ pos: [0, 0, 0] }, { pos: [1, 1, 0] }],
        },
      },
      MissingEnergy: {
        MET: [{ etx: 3, ety: 4 }],
      },
    } as any);

    expect(summary.eventKey).toBe('evt1');
    expect(summary.eventNumber).toBe(42);
    expect(summary.runNumber).toBe(1001);
    expect(summary.collectionCounts).toEqual({
      Tracks: 3,
      Jets: 1,
      PlanarCaloCells: 2,
      MissingEnergy: 1,
    });
    expect(summary.totalObjects).toBe(7);
    expect(summary.met).toBeCloseTo(5);
  });

  it('should handle empty and missing collections', () => {
    const summary = summarizeEvent('empty', {
      eventNumber: 7,
      runNumber: 99,
      Tracks: { Empty: [] },
      MissingEnergy: { MET: [] },
    } as any);

    expect(summary.eventNumber).toBe(7);
    expect(summary.runNumber).toBe(99);
    expect(summary.totalObjects).toBe(0);
    expect(summary.collectionCounts).toEqual({});
    expect(Number.isNaN(summary.met)).toBe(true);
  });

  it('should build summaries skipping non-object entries', () => {
    const summaries = buildEventSummaries({
      e1: { Tracks: { T: [{}] } },
      bad: null,
      e2: { Jets: { J: [{}, {}] } },
    } as any);

    expect(summaries.map((s) => s.eventKey)).toEqual(['e1', 'e2']);
    expect(summaries[0].totalObjects).toBe(1);
    expect(summaries[1].totalObjects).toBe(2);
  });

  it('should list reconstructed columns before detector-level columns', () => {
    const summaries = buildEventSummaries({
      e1: {
        Hits: { H: [{}] },
        Tracks: { T: [{}] },
        CaloCells: { C: [{}] },
        Jets: { J: [{}] },
      },
    } as any);

    expect(getAvailableColumns(summaries)).toEqual([
      'Jets',
      'Tracks',
      'CaloCells',
      'Hits',
    ]);
  });
});
