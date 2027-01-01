/**
 * @jest-environment jsdom
 */
import { CMSLoader } from '../../loaders/cms-loader';

const eventPath = 'Events/Run_1/Event_1';

/** Convert a synthetic CMS event through the public loader API. */
function convertEvent(
  collections: Record<string, unknown[][]>,
  types: Record<string, string[][]> = {},
  associations: Record<string, number[][][]> = {},
) {
  return new CMSLoader().getAllEventsData([
    {
      eventPath,
      Collections: collections,
      Types: types,
      Associations: associations,
    },
  ])[eventPath];
}

describe('CMSLoader event data conversion', () => {
  it('keeps metadata and collections separate across events', () => {
    const secondPath = 'Events/Run_1/Event_2';
    const events = new CMSLoader().getAllEventsData([
      {
        eventPath,
        Collections: {
          Event_V2: [[1, 1, 7, 9, 0, 1234]],
          TrackingRecHits_V1: [[[1, 2, 3]]],
        },
        Types: {
          TrackingRecHits_V1: [['pos', 'v3d']],
        },
        Associations: {},
      },
      {
        eventPath: secondPath,
        Collections: {
          Event_V2: [[1, 2, 8, 10, 0, 5678]],
        },
        Types: {},
        Associations: {},
      },
    ]);

    expect(Object.keys(events)).toEqual([eventPath, secondPath]);
    expect(events[eventPath]).toMatchObject({
      runNumber: 1,
      eventNumber: 1,
      ls: 7,
      time: 1234,
      Hits: { TrackingRecHits_V1: [{ pos: [1000, 2000, 3000] }] },
    });
    expect(events[secondPath]).toMatchObject({
      runNumber: 1,
      eventNumber: 2,
      ls: 8,
      time: 5678,
    });
    for (const type of [
      'Hits',
      'Tracks',
      'Jets',
      'CaloClusters',
      'MuonChambers',
    ]) {
      expect(events[secondPath][type]).toBeUndefined();
    }
  });

  it('scales tracking hit positions without modifying the input data', () => {
    const position = [0.25, -0.5, 0];
    const data = convertEvent(
      {
        TrackingRecHits_V1: [[position, 12]],
        SiStripClusters_V1: [[[0, 1, -2], 34]],
        SiPixelClusters_V1: [[[1, 0, 0], 56]],
        CSCLCTDigis_V1: [[[0, 0, -1], 78]],
      },
      {
        TrackingRecHits_V1: [
          ['pos', 'v3d'],
          ['id', 'int'],
        ],
        SiStripClusters_V1: [
          ['pos', 'v3d'],
          ['id', 'int'],
        ],
        SiPixelClusters_V1: [
          ['pos', 'v3d'],
          ['id', 'int'],
        ],
        CSCLCTDigis_V1: [
          ['pos', 'v3d'],
          ['id', 'int'],
        ],
      },
    );

    expect(data.Hits).toEqual({
      TrackingRecHits_V1: [{ pos: [250, -500, 0], id: 12 }],
      SiStripClusters_V1: [{ pos: [0, 1000, -2000], id: 34 }],
      SiPixelClusters_V1: [{ pos: [1000, 0, 0], id: 56 }],
      CSCLCTDigis_V1: [{ pos: [0, 0, -1000], id: 78 }],
    });
    expect(position).toEqual([0.25, -0.5, 0]);
  });

  it('cuts jets before scaling and includes the energy boundary', () => {
    const data = convertEvent(
      {
        CaloJets_V1: [
          [9, 0.2],
          [10, 0.4],
          [25, -0.5],
        ],
        PFJets_V1: [
          [4, 0.1],
          [10, 0.2],
          [30, -0.3],
        ],
        LowEnergyJets_V1: [[1]],
      },
      {
        CaloJets_V1: [
          ['et', 'double'],
          ['eta', 'double'],
        ],
        PFJets_V1: [
          ['energy', 'double'],
          ['eta', 'double'],
        ],
        LowEnergyJets_V1: [['et', 'double']],
      },
    );

    expect(data.Jets).toEqual({
      CaloJets_V1: [
        { et: 10000, eta: 0.4 },
        { et: 25000, eta: -0.5 },
      ],
      PFJets_V1: [
        { energy: 10000, eta: 0.2 },
        { energy: 30000, eta: -0.3 },
      ],
    });
  });

  it('scales supercluster energy but retains zero and angles', () => {
    const data = convertEvent(
      {
        SuperClusters_V1: [
          [2.5, 0.25, -1],
          [0, -0.5, 0],
        ],
      },
      {
        SuperClusters_V1: [
          ['energy', 'double'],
          ['eta', 'double'],
          ['phi', 'double'],
        ],
      },
    );

    expect(data.CaloClusters).toEqual({
      SuperClusters_V1: [
        { energy: 2500, eta: 0.25, phi: -1 },
        { energy: 0, eta: -0.5, phi: 0 },
      ],
    });
  });

  it('scales both kinds of muon chamber coordinates', () => {
    const chamberTypes = [
      ['front1', 'v3d'],
      ['back1', 'v3d'],
      ['id', 'int'],
    ];
    const data = convertEvent(
      {
        MatchingCSCs_V1: [[[0.5, -1, 2], [0, 1, -2], 12]],
        MuonChambers_V1: [[[1, 2, 0], [3, 4, -5], 34]],
      },
      {
        MatchingCSCs_V1: chamberTypes,
        MuonChambers_V1: chamberTypes,
      },
    );

    expect(data.MuonChambers).toEqual({
      MatchingCSCs_V1: [
        { front1: [500, -1000, 2000], back1: [0, 1000, -2000], id: 12 },
      ],
      MuonChambers_V1: [
        { front1: [1000, 2000, 0], back1: [3000, 4000, -5000], id: 34 },
      ],
    });
  });

  it('omits tracks when all are below the collection pT cut', () => {
    const data = convertEvent(
      {
        TrackerMuons_V2: [[0.5], [1.9]],
        Extras_V1: [
          [
            [0, 0, 0],
            [1, 0, 0],
            [1, 0, 0],
            [1, 0, 0],
          ],
          [
            [0, 0, 0],
            [1, 0, 0],
            [2, 0, 0],
            [1, 0, 0],
          ],
        ],
      },
      { TrackerMuons_V2: [['pt', 'double']] },
      {
        MuonTrackerExtras_V1: [
          [
            [0, 0],
            [0, 0],
          ],
          [
            [0, 1],
            [0, 1],
          ],
        ],
      },
    );

    expect(data.Tracks).toBeUndefined();
  });

  it('omits empty collections and handles missing metadata', () => {
    const data = convertEvent(
      {
        TrackingRecHits_V1: [],
        SuperClusters_V1: [],
        MuonChambers_V1: [],
        PFJets_V1: [],
      },
      {
        TrackingRecHits_V1: [['pos', 'v3d']],
        SuperClusters_V1: [['energy', 'double']],
        MuonChambers_V1: [['front1', 'v3d']],
        PFJets_V1: [['energy', 'double']],
      },
    );

    expect(data).toStrictEqual({
      runNumber: undefined,
      eventNumber: undefined,
      ls: undefined,
      time: undefined,
      Hits: undefined,
      Tracks: undefined,
      Jets: undefined,
      CaloClusters: undefined,
      MuonChambers: undefined,
    });
  });
});
