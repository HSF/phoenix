/**
 * @jest-environment jsdom
 */
import { Points } from 'three';
import { JSRootEventLoader } from '../../loaders/jsroot-event-loader';
import { openFile } from 'jsroot';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';

describe('JSRootEventLoader', () => {
  let jsrootLoader: JSRootEventLoader;
  const TEST_ROOT_FILE = 'assets/tracks_hits.root';

  beforeEach(() => {
    jsrootLoader = new JSRootEventLoader(TEST_ROOT_FILE);
  });

  afterEach(() => {
    jsrootLoader = undefined;
  });

  it('should create an instance', () => {
    expect(jsrootLoader).toBeTruthy();
  });

  it('should not process empty event data object', () => {
    const mockObjectNoArr = { _typename: 'TList', arr: undefined };
    expect(
      (jsrootLoader as any).processItemsList(mockObjectNoArr),
    ).toBeUndefined();
  });

  it('should get TGeoTrack', () => {
    const mockTGeoTrack = {
      _typename: 'TGeoTrack',
      fNpoints: 12,
      fPoints: [1, 2, 3, 0, 4, 5, 6, 0, 7, 8, 9, 0],
    };
    (jsrootLoader as any).processItemsList(mockTGeoTrack);
    expect((jsrootLoader as any).fileEventData.Tracks['TGeoTracks']).toEqual([
      {
        pos: [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
      },
    ]);
  });

  it('should get TEveTrack with all its points', () => {
    (jsrootLoader as any).processItemsList({
      _typename: 'TEveTrack',
      fN: 3,
      fP: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      fTitle: 'Index=0',
    });
    expect((jsrootLoader as any).fileEventData.Tracks['TEveTrack(s)']).toEqual([
      {
        Index: '0',
        pos: [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
      },
    ]);
  });

  it('should not get TGeoTrack', () => {
    expect((jsrootLoader as any).getTGeoTrack(undefined)).toBeFalsy();
    expect(
      (jsrootLoader as any).getTGeoTrack({ fNpoints: undefined }),
    ).toBeFalsy();
  });

  it('should get Hit of different type', () => {
    const mockHitObjAlt1 = {
      _typename: 'ROOT::Experimental::TEvePointSet',
    };
    (jsrootLoader as any).processItemsList(mockHitObjAlt1);
    // Should have an empty array
    expect(
      Object.keys((jsrootLoader as any).fileEventData.Hits).length,
    ).toBeGreaterThan(0);

    const mockHitObjAlt2 = {
      _typename: 'TPolyMarker3D',
    };
    const prevHitTypesLength = Object.keys(
      (jsrootLoader as any).fileEventData.Hits,
    ).length;
    (jsrootLoader as any).processItemsList(mockHitObjAlt2);
    // Hits should have another type (with empty array value)
    expect(Object.keys((jsrootLoader as any).fileEventData.Hits).length).toBe(
      prevHitTypesLength + 1,
    );
  });

  it('should add every point of a point set as a separate hit', () => {
    (jsrootLoader as any).processItemsList({
      _typename: 'TList',
      arr: [
        { _typename: 'TEvePointSet', fN: 1, fP: [1, 2, 3] },
        { _typename: 'TEvePointSet', fN: 1, fP: [4, 5, 6] },
      ],
    });

    expect((jsrootLoader as any).fileEventData.Hits['TEvePointSet(s)']).toEqual(
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    );
  });

  it('should get hits that can be drawn', () => {
    (jsrootLoader as any).processItemsList({
      _typename: 'TEvePointSet',
      fN: 4,
      fP: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    });
    const hits = (jsrootLoader as any).fileEventData.Hits['TEvePointSet(s)'];
    const points = PhoenixObjects.getHits(hits) as Points;
    const positions = Array.from(points.geometry.attributes['position'].array);

    expect(positions.slice(0, 3)).toEqual([1, 2, 3]);
    expect(positions.slice(-3)).toEqual([10, 11, 12]);
    expect(positions.some(Number.isNaN)).toBe(false);
  });

  it('should not get Hit', () => {
    expect((jsrootLoader as any).getHit(undefined)).toBeFalsy();
    expect((jsrootLoader as any).getHit({ fN: undefined })).toBeFalsy();
    expect((jsrootLoader as any).getHit({ fN: 0 })).toBeFalsy();
  });

  it('should extract all hits without skipping entries', () => {
    const mockHitObj = {
      _typename: 'TEvePointSet',
      fN: 3,
      fP: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    };
    (jsrootLoader as any).processItemsList(mockHitObj);
    expect((jsrootLoader as any).fileEventData.Hits['TEvePointSet(s)']).toEqual(
      [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
    );
  });

  it('should cover (not processed yet) extra shapes', () => {
    const mockExtraObj1 = {
      _typename: 'TEveGeoShapeExtract',
    };
    expect(
      (jsrootLoader as any).processItemsList(mockExtraObj1),
    ).toBeUndefined();

    const mockExtraObj2 = {
      _typename: 'ROOT::Experimental::TEveGeoShapeExtract',
    };
    expect(
      (jsrootLoader as any).processItemsList(mockExtraObj2),
    ).toBeUndefined();
  });

  it('should not get TEveTrack', () => {
    expect((jsrootLoader as any).getTEveTrack(undefined)).toBeFalsy();
    expect((jsrootLoader as any).getTEveTrack({ fN: [] })).toBeFalsy();
  });

  it('should invoke callback immediately when objects array is empty', () => {
    const onEventData = jest.fn();
    jsrootLoader.getEventData([], onEventData);
    expect(onEventData).toHaveBeenCalledWith({
      Hits: undefined,
      Tracks: undefined,
      Jets: undefined,
      CaloClusters: undefined,
    });
  });

  it('should reset fileEventData across repeated getEventData calls', async () => {
    const mockFile = {
      readObject: jest.fn().mockResolvedValue({
        _typename: 'TGeoTrack',
        fNpoints: 8,
        fPoints: [1, 2, 3, 0, 4, 5, 6, 0],
      }),
    };
    (openFile as jest.Mock).mockResolvedValueOnce(mockFile);

    const firstResult = await new Promise<any>((resolve) => {
      jsrootLoader.getEventData(['tracks;1'], resolve);
    });
    expect(firstResult.Tracks['TGeoTracks']).toHaveLength(1);
    expect(firstResult.Hits).toBeUndefined();

    (openFile as jest.Mock).mockResolvedValueOnce(mockFile);
    const secondResult = await new Promise<any>((resolve) => {
      jsrootLoader.getEventData(['tracks;1'], resolve);
    });
    expect(secondResult.Tracks['TGeoTracks']).toHaveLength(1);
  });

  it('should invoke callback with undefined when openFile rejects', async () => {
    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    (openFile as jest.Mock).mockRejectedValueOnce(new Error('network error'));

    const result = await new Promise<any>((resolve) => {
      jsrootLoader.getEventData(['tracks;1'], resolve);
    });
    expect(result).toBeUndefined();
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
