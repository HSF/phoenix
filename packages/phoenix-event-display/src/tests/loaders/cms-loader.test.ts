/**
 * @jest-environment jsdom
 */
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { Vector3 } from 'three';
import { CMSLoader } from '../../loaders/cms-loader';

const unitDirection = (from: number[], to: number[]): Vector3 =>
  new Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();

const expectFiniteSampledTrack = (
  pos: number[][],
  start: number[],
  end: number[],
  geometryScale = 1000,
) => {
  expect(pos).toHaveLength(25);
  expect(pos[0][0]).toBeCloseTo(start[0] * geometryScale, 6);
  expect(pos[0][1]).toBeCloseTo(start[1] * geometryScale, 6);
  expect(pos[0][2]).toBeCloseTo(start[2] * geometryScale, 6);
  expect(pos[24][0]).toBeCloseTo(end[0] * geometryScale, 6);
  expect(pos[24][1]).toBeCloseTo(end[1] * geometryScale, 6);
  expect(pos[24][2]).toBeCloseTo(end[2] * geometryScale, 6);
  for (const point of pos) {
    expect(point).toHaveLength(3);
    for (const coord of point) {
      expect(Number.isFinite(coord)).toBe(true);
    }
  }
};

describe('CMSLoader', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each(['Events/Run_1/Event_1', 'Event_1', '1'])(
    'should only read the requested event "%s" from an ig archive',
    async (eventPathName) => {
      const archive = new JSZip();
      for (const eventNumber of [12, 21, 2, 1]) {
        archive.file(`Events/Run_1/Event_${eventNumber}`, '{}');
      }
      const file = new File([], 'events.ig');
      jest
        .spyOn(JSZip.prototype, 'loadAsync')
        .mockImplementation(async function (this: JSZip) {
          this.files = archive.files;
          return this;
        });

      const events = await new Promise<any[]>((resolve) =>
        new CMSLoader().readIgArchive(file, resolve, eventPathName),
      );

      expect(events.map((event) => event.eventPath)).toEqual([
        'Events/Run_1/Event_1',
      ]);
    },
  );

  describe('readIgArchive failures', () => {
    const originalFetch = globalThis.fetch;

    beforeEach(() => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      globalThis.fetch = originalFetch;
    });

    const igFile = async (files: { [path: string]: string }) => {
      const archive = new JSZip();
      for (const [filePath, content] of Object.entries(files)) {
        archive.file(filePath, content);
      }
      return new File(
        [await archive.generateAsync({ type: 'uint8array' })],
        'events.ig',
      );
    };

    /** Read an archive and wait until its loading item has finished. */
    const read = async (
      file: string | File,
      eventPathName?: string,
      withErrorCallback = true,
    ) => {
      const loader = new CMSLoader();
      const onFileRead = jest.fn();
      const onError = jest.fn();
      const finished = new Promise<void>((resolve) =>
        jest
          .spyOn((loader as any).loadingManager, 'itemLoaded')
          .mockImplementation((id) => id === 'ig_archive' && resolve()),
      );
      loader.readIgArchive(
        file,
        onFileRead,
        eventPathName,
        withErrorCallback ? onError : undefined,
      );
      await finished;
      return { onFileRead, onError };
    };

    it('should report a file which is not a zip archive', async () => {
      const { onFileRead, onError } = await read(
        new File(['this is a plain text file'], 'bad.ig'),
      );

      expect(onFileRead).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should report an archive without events', async () => {
      const { onFileRead, onError } = await read(
        await igFile({ 'Geometry/geometry': '{}' }),
      );

      expect(onFileRead).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledWith(
        new Error('No events found in the .ig archive.'),
      );
    });

    it('should report an archive without the requested event', async () => {
      const { onFileRead, onError } = await read(
        await igFile({ 'Events/Run_1/Event_1': '{}' }),
        'Event_2',
      );

      expect(onFileRead).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledTimes(1);
    });

    it('should report a file which cannot be fetched', async () => {
      globalThis.fetch = jest.fn(async () => ({
        ok: false,
        status: 404,
      })) as any;

      const { onFileRead, onError } = await read('missing.ig');

      expect(globalThis.fetch).toHaveBeenCalledWith('missing.ig');
      expect(onFileRead).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledWith(
        new Error('HTTP error! status: 404'),
      );
    });

    it('should still read the events of a valid archive', async () => {
      const { onFileRead, onError } = await read(
        await igFile({ 'Events/Run_1/Event_1': '{}' }),
      );

      expect(onError).not.toHaveBeenCalled();
      expect(onFileRead).toHaveBeenCalledWith([
        { eventPath: 'Events/Run_1/Event_1' },
      ]);
    });

    it('should still finish loading a bad file without an error callback', async () => {
      const { onFileRead } = await read(
        new File(['this is a plain text file'], 'bad.ig'),
        undefined,
        false,
      );

      expect(onFileRead).not.toHaveBeenCalled();
    });
  });

  it('should read track attributes using the associated track index ti', () => {
    const loader = new CMSLoader();
    (loader as any).data = {
      Types: {
        PATElectrons_V1: [
          ['pt', 'double'],
          ['eta', 'double'],
        ],
      },
      Collections: {
        PATElectrons_V1: [
          [0.5, 0.1],
          [12.5, 1.2],
        ],
        Extras_V1: [
          [
            [0, 0, 0],
            [0, 0, 1],
            [1, 1, 1],
            [0, 0, 1],
          ],
          [
            [2, 2, 2],
            [0, 0, 1],
            [3, 3, 3],
            [0, 0, 1],
          ],
        ],
      },
      Associations: {
        // Reverse order relative to PATElectrons_V1
        PATElectronExtras_V1: [
          [
            [0, 1],
            [0, 0],
          ],
          [
            [0, 0],
            [0, 1],
          ],
        ],
      },
    };

    const tracks = (loader as any).getTracks();
    expect(tracks.PATElectrons_V1).toHaveLength(1);
    expect(tracks.PATElectrons_V1[0].pt).toBe(12.5);
    expect(tracks.PATElectrons_V1[0].eta).toBe(1.2);
    expect(tracks.PATElectrons_V1[0].pos[0]).toEqual([0, 0, 0]);
  });

  it('should follow both endpoint directions for a curved Tracks_V3 track', () => {
    const loader = new CMSLoader();
    const p1 = [0, 0, 0];
    const d1 = [2, 0, 0];
    const p2 = [1, 1, 0];
    const d2 = [-3, 0, 0];

    (loader as any).data = {
      Types: {
        Tracks_V3: [
          ['pt', 'double'],
          ['eta', 'double'],
          ['phi', 'double'],
          ['charge', 'int'],
          ['chi2', 'double'],
          ['ndof', 'double'],
        ],
      },
      Collections: {
        Tracks_V3: [
          [0.5, 0.2, 0.1, -1, 4.0, 8],
          [1.8, 0.75, -0.76, 1, 12.2, 13],
        ],
        Extras_V1: [
          [p1, d1, p2, d2],
          [
            [5, 5, 5],
            [0, 0, 1],
            [6, 6, 6],
            [0, 0, 1],
          ],
        ],
      },
      Associations: {
        TrackExtras_V1: [
          [
            [0, 0],
            [0, 1],
          ],
          [
            [0, 1],
            [0, 0],
          ],
        ],
      },
    };

    const tracks = (loader as any).getTracks();
    expect(tracks.Tracks_V3).toHaveLength(1);

    const track = tracks.Tracks_V3[0];
    expect(track.pt).toBe(1.8);
    expect(track.eta).toBe(0.75);
    expect(track.phi).toBe(-0.76);
    expect(track.charge).toBe(1);
    expect(track.chi2).toBe(12.2);
    expect(track.ndof).toBe(13);
    expect(track.color).toBe('0xff0000');

    expectFiniteSampledTrack(track.pos, p1, p2);
    const startDir = unitDirection(track.pos[0], track.pos[1]);
    const endDir = unitDirection(track.pos[23], track.pos[24]);
    expect(startDir.dot(new Vector3(...d1).normalize())).toBeGreaterThan(0.95);
    expect(endDir.dot(new Vector3(...d2).normalize())).toBeGreaterThan(0.95);
  });

  it('should change the sampled trajectory when only d2 changes', () => {
    const buildTrack = (d2: number[]) => {
      const loader = new CMSLoader();
      (loader as any).data = {
        Types: {
          StandaloneMuons_V2: [
            ['pt', 'double'],
            ['eta', 'double'],
          ],
        },
        Collections: {
          StandaloneMuons_V2: [
            [0.4, 0.0],
            [12.0, -0.5],
          ],
          Extras_V1: [
            [[0, 0, 0], [0, 0, 1], [1, 1, 1], d2],
            [
              [10, 0, 0],
              [1, 0, 0],
              [11, 0, 0],
              [1, 0, 0],
            ],
          ],
        },
        Associations: {
          MuonTrackExtras_V1: [
            [
              [0, 1],
              [0, 0],
            ],
            [
              [0, 0],
              [0, 1],
            ],
          ],
        },
      };

      const tracks = (loader as any).getTracks();
      expect(tracks.StandaloneMuons_V2).toHaveLength(1);
      expect(tracks.StandaloneMuons_V2[0].color).toBe('0xf57842');
      expect(tracks.StandaloneMuons_V2[0].pt).toBe(12.0);
      return tracks.StandaloneMuons_V2[0].pos as number[][];
    };

    const upwardEnd = buildTrack([0, 2, 0]);
    const forwardEnd = buildTrack([2, 0, 0]);

    expectFiniteSampledTrack(upwardEnd, [0, 0, 0], [1, 1, 1]);
    expectFiniteSampledTrack(forwardEnd, [0, 0, 0], [1, 1, 1]);
    expect(unitDirection(upwardEnd[23], upwardEnd[24]).y).toBeGreaterThan(0.95);
    expect(unitDirection(forwardEnd[23], forwardEnd[24]).x).toBeGreaterThan(
      0.95,
    );
    expect(upwardEnd[12]).not.toEqual(forwardEnd[12]);
  });

  it('should handle zero, missing, short, and non-finite direction vectors without producing NaN', () => {
    const cases: Array<{ label: string; d1: any; d2: any }> = [
      { label: 'zero d1 and d2', d1: [0, 0, 0], d2: [0, 0, 0] },
      {
        label: 'zero d2 (e.g. nan replaced by 0)',
        d1: [1, 0, 0],
        d2: [0, 0, 0],
      },
      { label: 'NaN d2', d1: [1, 0, 0], d2: [NaN, 0, 0] },
      { label: 'Infinity d2', d1: [1, 0, 0], d2: [Infinity, 0, 0] },
      { label: 'undefined d2', d1: [1, 0, 0], d2: undefined },
      { label: 'short d2', d1: [1, 0, 0], d2: [0, 1] },
      { label: 'NaN d1', d1: [NaN, 0, 0], d2: [0, 1, 0] },
      { label: 'undefined d1', d1: undefined, d2: [0, 1, 0] },
    ];

    const p1 = [0, 0, 0];
    const p2 = [1, 1, 0];

    for (const { label, d1, d2 } of cases) {
      const loader = new CMSLoader();
      (loader as any).data = {
        Types: {
          Tracks_V3: [['pt', 'double']],
        },
        Collections: {
          Tracks_V3: [[5.0]],
          Extras_V1: [[p1, d1, p2, d2]],
        },
        Associations: {
          TrackExtras_V1: [
            [
              [0, 0],
              [0, 0],
            ],
          ],
        },
      };

      const tracks = (loader as any).getTracks();
      expect(tracks.Tracks_V3).toHaveLength(1);
      expectFiniteSampledTrack(tracks.Tracks_V3[0].pos, p1, p2);
      if (label === 'NaN d1' || label === 'undefined d1') {
        expect(
          unitDirection(
            tracks.Tracks_V3[0].pos[23],
            tracks.Tracks_V3[0].pos[24],
          ).dot(new Vector3(...d2).normalize()),
        ).toBeGreaterThan(0.95);
      }
      if (
        label === 'NaN d2' ||
        label === 'Infinity d2' ||
        label === 'undefined d2' ||
        label === 'short d2'
      ) {
        expect(
          unitDirection(
            tracks.Tracks_V3[0].pos[0],
            tracks.Tracks_V3[0].pos[1],
          ).dot(new Vector3(...d1).normalize()),
        ).toBeGreaterThan(0.95);
      }
    }
  });

  it('should align track start and end directions with Extras_V1 in EventData_test.ig', async () => {
    const archivePath = path.resolve(__dirname, '../files/EventData_test.ig');
    const zip = await JSZip.loadAsync(fs.readFileSync(archivePath));
    const eventPath = 'Events/Run_202299/Event_876295434';
    const raw = await zip.file(eventPath)!.async('string');
    const normalized = raw.replace(/'|\(|\)|nan/g, (match) => {
      if (match === "'") return '"';
      if (match === '(') return '[';
      if (match === ')') return ']';
      if (match === 'nan') return '0';
      return match;
    });
    const rawEvent = JSON.parse(normalized);

    const loader = new CMSLoader();
    (loader as any).data = rawEvent;
    const tracksByCollection = (loader as any).getTracks();

    const extras = rawEvent.Collections.Extras_V1;
    const checks = [
      {
        collection: 'Tracks_V2',
        assocs: 'TrackExtras_V1',
        minPt: 1,
      },
      {
        collection: 'StandaloneMuons_V2',
        assocs: 'MuonTrackExtras_V1',
        minPt: 1,
      },
    ];

    for (const { collection, assocs, minPt } of checks) {
      const ptIdx = rawEvent.Types[collection].findIndex(
        (entry: [string, string]) => entry[0] === 'pt',
      );
      const expectedExtras = rawEvent.Associations[assocs]
        .filter(
          (pair: [[number, number], [number, number]]) =>
            rawEvent.Collections[collection][pair[0][1]][ptIdx] >= minPt,
        )
        .map(
          (pair: [[number, number], [number, number]]) => extras[pair[1][1]],
        );

      const loaded = tracksByCollection[collection];
      expect(loaded).toHaveLength(expectedExtras.length);
      expect(loaded.length).toBeGreaterThan(0);

      loaded.forEach((track: { pos: number[][] }, index: number) => {
        const [p1, d1, p2, d2] = expectedExtras[index];
        expectFiniteSampledTrack(track.pos, p1, p2);
        const startDir = unitDirection(track.pos[0], track.pos[1]);
        const endDir = unitDirection(track.pos[23], track.pos[24]);
        expect(startDir.dot(new Vector3(...d1).normalize())).toBeGreaterThan(
          0.99,
        );
        expect(endDir.dot(new Vector3(...d2).normalize())).toBeGreaterThan(
          0.99,
        );
      });
    }
  });
});
