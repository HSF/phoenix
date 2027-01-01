/**
 * @jest-environment jsdom
 */
import { Edm4hepJsonLoader } from '../../loaders/edm4hep-json-loader';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';
import {
  BoxGeometry,
  CylinderGeometry,
  InstancedMesh,
  Line,
  Mesh,
} from 'three';
import { summarizeEvent } from '../../helpers/event-summary';

describe('Edm4hepJsonLoader', () => {
  let loader: Edm4hepJsonLoader;

  beforeEach(() => {
    loader = new Edm4hepJsonLoader();
  });

  afterEach(() => {
    loader = undefined;
  });

  it('should create an instance', () => {
    expect(loader).toBeDefined();
  });

  it('should put a jet origin at the same scene position as a matching vertex', () => {
    const points = [
      { x: 100, y: -20, z: 30 },
      { x: 0, y: 0, z: 0 },
    ];
    loader.setRawEventData({
      event_1: {
        Vertices: {
          collID: 1,
          collType: 'edm4hep::VertexCollection',
          collection: points.map((position) => ({ position })),
        },
        Jet: {
          collID: 2,
          collType: 'edm4hep::ReconstructedParticleCollection',
          collection: points.map((referencePoint) => ({
            referencePoint,
            energy: 1,
            momentum: { x: 1, y: 0, z: 0 },
          })),
        },
      },
    });

    loader.processEventData();

    const event = loader.getEventData().event_1;
    const vertexPositions = event.Vertices.Vertices.map(({ pos }) => pos);
    const jetOrigins = event.Jets.Jet.map(
      ({ origin_X, origin_Y, origin_Z }) => [origin_X, origin_Y, origin_Z],
    );
    expect(vertexPositions).toEqual([
      [10, -2, 3],
      [0, 0, 0],
    ]);
    expect(jetOrigins).toEqual(vertexPositions);
  });

  it('converts cluster energy to MeV while preserving its rendered length', () => {
    loader.setRawEventData({
      event_1: {
        Clusters: {
          collID: 1,
          collType: 'edm4hep::ClusterCollection',
          collection: [{ energy: 10, position: { x: 1000, y: 0, z: 0 } }],
        },
      },
    });
    loader.processEventData();

    const cluster = loader.getEventData().event_1.CaloClusters.Clusters[0];
    expect(cluster.energy).toBe(10_000);
    const mesh = PhoenixObjects.getCluster(cluster) as Mesh<BoxGeometry>;
    expect(mesh.geometry.parameters.depth).toBeCloseTo(30);
    expect(mesh.userData.energy).toBe(10_000);
  });

  it('reports missing transverse energy in MeV and preserves the line length', () => {
    loader.setRawEventData({
      event_1: {
        MissingET: {
          collID: 1,
          collType: 'edm4hep::ReconstructedParticleCollection',
          collection: [{ energy: 50, momentum: { x: -30, y: 40, z: 0 } }],
        },
      },
    });
    loader.processEventData();

    const eventData = loader.getEventData()['event_1'];
    const met = eventData.MissingEnergy.MissingET[0];
    expect(met).toMatchObject({ etx: -30_000, ety: 40_000 });
    expect(summarizeEvent('event_1', eventData).met).toBe(50_000);

    const line = PhoenixObjects.getMissingEnergy(met) as Line;
    const position = line.geometry.getAttribute('position');
    expect([position.getX(1), position.getY(1)]).toEqual([-300, 400]);
  });

  it('reports jet energy and transverse energy in MeV while keeping the cone length', () => {
    loader.setRawEventData({
      event_1: {
        Jet: {
          collID: 1,
          collType: 'edm4hep::ReconstructedParticleCollection',
          collection: [
            {
              energy: 50,
              momentum: { x: 30, y: 40, z: 0 },
              referencePoint: { x: 0, y: 0, z: 0 },
            },
          ],
        },
      },
    });
    loader.processEventData();

    const jet = loader.getEventData().event_1.Jets.Jet[0];
    // edm4hep writes energies in GeV, the event display works in MeV.
    expect(jet.energy).toBe(50_000);
    // The momentum is transverse here, so the transverse energy is the energy.
    expect(jet.et).toBeCloseTo(50_000);

    // The cone keeps the length it was drawn with when the energy was in GeV.
    const mesh = PhoenixObjects.getJet(jet) as Mesh;
    const geometry = mesh.geometry as CylinderGeometry;
    expect(geometry.parameters.height).toBeCloseTo(1_000);
  });

  it('should extract tracks from valid tracker hits', () => {
    const rawEventData = {
      event_1: {
        EventHeader: {
          collID: 1,
          collType: 'edm4hep::EventHeaderCollection',
          collection: [{ eventNumber: 101, runNumber: 1 }],
        },
        HitsCollection: {
          collID: 10,
          collType: 'edm4hep::TrackerHitCollection',
          collection: [
            { position: { x: 10, y: 20, z: 30 }, quality: 0 },
            { position: { x: 40, y: 50, z: 60 }, quality: 0 },
          ],
        },
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 1.2,
              ndf: 10,
              trackerHits: [
                { collectionID: 10, index: 0 },
                { collectionID: 10, index: 1 },
              ],
              trackStates: [{ referencePoint: { x: 100, y: 200, z: 300 } }],
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();
    const eventData = loader.getEventData()['event_1'];

    expect(eventData).toBeDefined();
    expect(eventData.Tracks['TracksCollection | other']).toBeDefined();
    const track = eventData.Tracks['TracksCollection | other'][0];
    expect(track.pos).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
  });

  it.each([
    ['a missing coordinate', { x: 10, y: 20 }],
    ['a non-finite coordinate', { x: 10, y: 20, z: Infinity }],
    ['a null coordinate', { x: 10, y: 20, z: null }],
  ])('uses track states when a referenced hit has %s', (_label, position) => {
    loader.setRawEventData({
      event_1: {
        Hits: {
          collID: 10,
          collType: 'edm4hep::TrackerHitCollection',
          collection: [{ position }],
        },
        Tracks: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              trackerHits: [{ collectionID: 10, index: 0 }],
              trackStates: [
                { referencePoint: { x: 100, y: 200, z: 300 } },
                { referencePoint: { x: 400, y: 500, z: 600 } },
              ],
            },
          ],
        },
      },
    });

    loader.processEventData();

    expect(
      loader.getEventData().event_1.Tracks['Tracks | other'][0].pos,
    ).toEqual([
      [10, 20, 30],
      [40, 50, 60],
    ]);
  });

  it('should fall back to track states if tracker hit collection cannot be found', () => {
    const rawEventData = {
      event_1: {
        EventHeader: {
          collID: 1,
          collType: 'edm4hep::EventHeaderCollection',
          collection: [{ eventNumber: 102, runNumber: 1 }],
        },
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 0.8,
              ndf: 5,
              trackerHits: [{ collectionID: 999, index: 0 }],
              trackStates: [
                { referencePoint: { x: 100, y: 200, z: 300 } },
                { referencePoint: { x: 400, y: 500, z: 600 } },
              ],
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();
    const eventData = loader.getEventData()['event_1'];

    expect(eventData).toBeDefined();
    expect(eventData.Tracks['TracksCollection | other']).toBeDefined();
    const track = eventData.Tracks['TracksCollection | other'][0];
    expect(track.pos).toEqual([
      [10, 20, 30],
      [40, 50, 60],
    ]);
  });

  it('should fall back to track states if tracker hit index is out of bounds', () => {
    const rawEventData = {
      event_1: {
        EventHeader: {
          collID: 1,
          collType: 'edm4hep::EventHeaderCollection',
          collection: [{ eventNumber: 103, runNumber: 1 }],
        },
        HitsCollection: {
          collID: 10,
          collType: 'edm4hep::TrackerHitCollection',
          collection: [{ position: { x: 10, y: 20, z: 30 }, quality: 0 }],
        },
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 0.5,
              ndf: 4,
              trackerHits: [{ collectionID: 10, index: 999 }],
              trackStates: [{ referencePoint: { x: 50, y: 60, z: 70 } }],
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();
    const eventData = loader.getEventData()['event_1'];

    expect(eventData).toBeDefined();
    const track = eventData.Tracks['TracksCollection | other'][0];
    expect(track.pos).toEqual([[5, 6, 7]]);
  });

  it('should extract tracks directly from track states when no tracker hits are present', () => {
    const rawEventData = {
      event_1: {
        EventHeader: {
          collID: 1,
          collType: 'edm4hep::EventHeaderCollection',
          collection: [{ eventNumber: 104, runNumber: 1 }],
        },
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 1.0,
              ndf: 8,
              trackStates: [{ referencePoint: { x: 10, y: 20, z: 30 } }],
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();
    const eventData = loader.getEventData()['event_1'];

    expect(eventData).toBeDefined();
    const track = eventData.Tracks['TracksCollection | other'][0];
    expect(track.pos).toEqual([[1, 2, 3]]);
  });

  it('should place track states at their impact parameters', () => {
    const rawEventData = {
      event_1: {
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 1.0,
              ndf: 8,
              trackStates: [
                {
                  location: 1,
                  D0: 10,
                  Z0: -50,
                  phi: 0,
                  referencePoint: { x: 0, y: 0, z: 0 },
                },
                {
                  location: 2,
                  D0: 0,
                  Z0: 0,
                  phi: 0,
                  referencePoint: { x: 30, y: 10, z: -40 },
                },
              ],
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();
    const track =
      loader.getEventData()['event_1'].Tracks['TracksCollection | other'][0];

    expect(track.pos).toEqual([
      [0, 1, -5],
      [3, 1, -4],
    ]);
    expect(PhoenixObjects.getTrack(track).userData.z0).toBe(-5);
  });

  it('should handle tracks with neither tracker hits nor track states gracefully', () => {
    const rawEventData = {
      event_1: {
        EventHeader: {
          collID: 1,
          collType: 'edm4hep::EventHeaderCollection',
          collection: [{ eventNumber: 105, runNumber: 1 }],
        },
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 0,
              ndf: 0,
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    expect(() => loader.processEventData()).not.toThrow();
    const eventData = loader.getEventData()['event_1'];
    expect(eventData).toBeDefined();
    const track = eventData.Tracks['TracksCollection | other'][0];
    expect(track.pos).toEqual([]);
  });

  it('should extract track metadata from the IP track state', () => {
    const rawEventData = {
      event_1: {
        EventHeader: {
          collID: 1,
          collType: 'edm4hep::EventHeaderCollection',
          collection: [{ eventNumber: 106, runNumber: 1 }],
        },
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 1.2,
              ndf: 10,
              trackStates: [
                {
                  location: 2, // AtFirstHit
                  phi: 0.5,
                  tanLambda: 0.2,
                  D0: 1,
                  Z0: 2,
                  referencePoint: { x: 10, y: 20, z: 30 },
                },
                {
                  location: 1, // AtIP
                  phi: 1.2,
                  tanLambda: 1.5,
                  D0: 3,
                  Z0: 4,
                  referencePoint: { x: 40, y: 50, z: 60 },
                },
              ],
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();

    const track =
      loader.getEventData()['event_1'].Tracks['TracksCollection | other'][0];

    expect(track.phi).toBe(1.2);
    expect(track.eta).toBeCloseTo(Math.asinh(1.5));
    // D0 and Z0 are in mm and get scaled like the track positions.
    expect(track.d0).toBeCloseTo(0.3);
    expect(track.z0).toBeCloseTo(0.4);
  });

  it('should leave track metadata unset when no IP state exists', () => {
    const rawEventData = {
      event_1: {
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 0.8,
              ndf: 5,
              trackStates: [
                {
                  location: 2, // AtFirstHit
                  phi: 0.5,
                  tanLambda: 0.2,
                  D0: 1,
                  Z0: 2,
                  referencePoint: { x: 10, y: 20, z: 30 },
                },
              ],
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();

    const track =
      loader.getEventData()['event_1'].Tracks['TracksCollection | other'][0];

    expect(track.phi).toBeUndefined();
    expect(track.eta).toBeUndefined();
    expect(track.d0).toBeUndefined();
    expect(track.z0).toBeUndefined();
  });

  it('should ignore non-finite IP track metadata', () => {
    const rawEventData = {
      event_1: {
        TracksCollection: {
          collID: 20,
          collType: 'edm4hep::TrackCollection',
          collection: [
            {
              chi2: 0.8,
              ndf: 5,
              trackStates: [
                {
                  location: 1, // AtIP
                  phi: NaN,
                  tanLambda: Infinity,
                  D0: NaN,
                  Z0: Infinity,
                  referencePoint: { x: 10, y: 20, z: 30 },
                },
              ],
            },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();

    const track =
      loader.getEventData()['event_1'].Tracks['TracksCollection | other'][0];

    expect(track.phi).toBeUndefined();
    expect(track.eta).toBeUndefined();
    expect(track.d0).toBeUndefined();
    expect(track.z0).toBeUndefined();
  });

  it('should give overlay and secondary hits a valid color', () => {
    const rawEventData = {
      event_1: {
        HitsCollection: {
          collID: 10,
          collType: 'edm4hep::SimTrackerHitCollection',
          collection: [
            { position: { x: 10, y: 20, z: 30 }, quality: 1 << 31 },
            { position: { x: 40, y: 50, z: 60 }, quality: 1 << 30 },
          ],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();
    const hits = loader.getEventData()['event_1'].Hits;

    for (const label of ['overlay', 'secondary']) {
      const collection = hits[`HitsCollection | ${label}`];
      expect(collection[0].color).toMatch(/^#[0-9A-F]{6}$/);

      const points = PhoenixObjects.getHits(collection) as any;
      expect(points.material.color.getHexString().toUpperCase()).toBe(
        collection[0].color.slice(1),
      );
    }
  });

  it('should give a calorimeter collection with a single hit a finite cell size', () => {
    const rawEventData = {
      event_1: {
        YokeHits: {
          collID: 5,
          collType: 'edm4hep::SimCalorimeterHitCollection',
          collection: [{ position: { x: 2000, y: 0, z: 0 }, energy: 0.5 }],
        },
      },
    };

    loader.setRawEventData(rawEventData);
    loader.processEventData();
    const cells = loader.getEventData()['event_1'].CaloCells['YokeHits'];

    expect(cells).toHaveLength(1);
    expect(cells[0].side).toBe(1);
    expect(cells[0].length).toBe(1);

    const mesh = PhoenixObjects.getCaloCellsInstanced(cells) as InstancedMesh;
    mesh.computeBoundingSphere();
    expect(mesh.boundingSphere.radius).toBeLessThan(1);
  });

  it('reports calorimeter cell energy in MeV', () => {
    loader.setRawEventData({
      event_1: {
        YokeHits: {
          collID: 5,
          collType: 'edm4hep::SimCalorimeterHitCollection',
          collection: [
            { position: { x: 2000, y: 0, z: 0 }, energy: 0.5 },
            { position: { x: 2010, y: 0, z: 0 }, energy: 3.2 },
          ],
        },
      },
    });

    loader.processEventData();
    const cells = loader.getEventData()['event_1'].CaloCells['YokeHits'];

    // edm4hep writes the energy in GeV, like the clusters and jets above.
    expect(cells.map((cell) => cell.energy)).toEqual([500, 3200]);
  });

  it('reports a cell and a cluster of the same energy in the same unit', () => {
    loader.setRawEventData({
      event_1: {
        YokeHits: {
          collID: 5,
          collType: 'edm4hep::SimCalorimeterHitCollection',
          collection: [{ position: { x: 2000, y: 0, z: 0 }, energy: 0.5 }],
        },
        Clusters: {
          collID: 1,
          collType: 'edm4hep::ClusterCollection',
          collection: [{ energy: 0.5, position: { x: 1000, y: 0, z: 0 } }],
        },
      },
    });

    loader.processEventData();
    const event = loader.getEventData()['event_1'];
    const cell = event.CaloCells['YokeHits'][0];
    const cluster = event.CaloClusters['Clusters'][0];

    expect(cell.energy).toBe(500);
    expect(cluster.energy).toBe(500);
  });

  it('keeps the cell opacity scale it had when the energy was in GeV', () => {
    loader.setRawEventData({
      event_1: {
        YokeHits: {
          collID: 5,
          collType: 'edm4hep::SimCalorimeterHitCollection',
          collection: [{ position: { x: 2000, y: 0, z: 0 }, energy: 0.5 }],
        },
      },
    });

    loader.processEventData();
    const cell = loader.getEventData()['event_1'].CaloCells['YokeHits'][0];

    // 0.2 + (0.5 - 0.001) * 0.65 / (1 - 0.001) before the conversion.
    expect(cell.opacity).toBeCloseTo(0.5247, 4);
  });
});
