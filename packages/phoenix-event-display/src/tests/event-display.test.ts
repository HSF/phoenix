/**
 * @jest-environment jsdom
 */
import JSZip from 'jszip';
import { build } from 'jsroot/geom';
import { openFile } from 'jsroot';
import { Group, Object3D } from 'three';
import { EventDisplay } from '../event-display';
import { LoadingManager } from '../managers/loading-manager';
import { SceneManager } from '../managers/three-manager/scene-manager';
import { Cut } from '../lib/models/cut.model';

describe('EventDisplay', () => {
  describe('cleanup', () => {
    let eventDisplay: any;

    beforeEach(() => {
      // `cleanup` is exercised on a bare instance so the test does not need a
      // WebGL context, a DOM host element or a loaded configuration.
      eventDisplay = Object.create(EventDisplay.prototype);
      eventDisplay.onEventsChange = [];
      eventDisplay.onDisplayedEventChange = [];
      eventDisplay.onStateChange = [];
      eventDisplay.eventBus = new Map();
      eventDisplay.eventBusWildcard = new Set();
      eventDisplay.stateChangeTimeout = null;
    });

    it('should not run pending state change callbacks after cleanup', () => {
      jest.useFakeTimers();

      const callback = jest.fn();
      eventDisplay.onStateChange.push(callback);

      // A state change is queued, then the display is torn down before the
      // debounced callbacks get a chance to run.
      eventDisplay.triggerStateChange();
      eventDisplay.cleanup();

      jest.runAllTimers();

      expect(callback).not.toHaveBeenCalled();

      jest.useRealTimers();
    });

    it('should clear the state change callbacks', () => {
      eventDisplay.onStateChange.push(jest.fn());

      eventDisplay.cleanup();

      expect(eventDisplay.onStateChange).toEqual([]);
    });
  });

  describe('buildEventDataFromJSON', () => {
    it('should refresh a fixed overlay after the menu state and cuts are applied', () => {
      const calls: string[] = [];
      const eventDisplay: any = Object.create(EventDisplay.prototype);
      eventDisplay.configuration = {};
      eventDisplay.onDisplayedEventChange = [];
      eventDisplay.resetLabels = jest.fn();
      eventDisplay.triggerStateChange = jest.fn();
      eventDisplay.ui = {
        addEventDataFolder: jest.fn(),
        addLabelsFolder: jest.fn(),
        loadEventFolderPhoenixMenuState: () => calls.push('menu state'),
      };
      eventDisplay.graphicsLibrary = {
        clearEventData: jest.fn(),
        refreshFixedOverlay: () => calls.push('refresh overlay'),
      };

      eventDisplay.buildEventDataFromJSON({});

      expect(calls).toEqual(['menu state', 'refresh overlay']);
    });
  });

  describe('loading geometries', () => {
    let eventDisplay: any;
    let onLoad: jest.Mock;

    beforeEach(() => {
      eventDisplay = Object.create(EventDisplay.prototype);
      eventDisplay.loadingManager = new LoadingManager();
      eventDisplay.loadingManager.reset();
      eventDisplay.infoLogger = { add: jest.fn() };
      eventDisplay.ui = { addGeometry: jest.fn() };
      onLoad = jest.fn();
      eventDisplay.loadingManager.addLoadListener(onLoad);
    });

    it('should finish loading if one of the geometries fails', async () => {
      const error = new Error('Failed to fetch');
      eventDisplay.graphicsLibrary = {
        loadGLTFGeometry: jest.fn(async (url: string) => {
          if (url === 'missing.gltf') throw error;
          return [{ object: new Object3D(), menuNodeName: 'Detector' }];
        }),
      };

      const results = await Promise.allSettled([
        eventDisplay.loadGLTFGeometry('missing.gltf', 'Missing'),
        eventDisplay.loadGLTFGeometry('good.gltf', 'Good'),
      ]);

      // The caller still gets the error.
      expect(results[0]).toEqual({ status: 'rejected', reason: error });
      expect(results[1].status).toBe('fulfilled');
      expect(eventDisplay.ui.addGeometry).toHaveBeenCalledTimes(1);
      expect(onLoad).toHaveBeenCalledTimes(1);
      expect(eventDisplay.loadingManager.isCurrentlyLoading()).toBe(false);
      expect(eventDisplay.infoLogger.add).toHaveBeenCalledWith(
        'Could not load Missing.',
        'Error',
      );
    });

    it.each([
      ['loadOBJGeometry', ['a.obj', 'A', 0, 'Detector', false]],
      ['loadJSONGeometry', ['a.json', 'A']],
      ['parseGLTFGeometry', [{ name: 'a.gltf' }]],
    ])('should finish loading if %s fails', async (method, args) => {
      eventDisplay.graphicsLibrary = {
        [method]: jest.fn().mockRejectedValue(new Error('Broken file')),
      };

      await expect(eventDisplay[method](...args)).rejects.toThrow(
        'Broken file',
      );
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['loadRootGeometry', (name: string) => [name, 'geometry', name]],
      ['loadRootJSONGeometry', (name: string) => [name, name]],
    ])(
      'should track the progress of each file with %s',
      async (method, getArgs) => {
        (openFile as jest.Mock).mockResolvedValue({ readObject: jest.fn() });
        (build as jest.Mock).mockReturnValue({ toJSON: jest.fn() });
        const finish: { [name: string]: () => void } = {};
        eventDisplay.loadJSONGeometry = jest.fn(
          (_json: any, name: string) =>
            new Promise<void>((resolve) => (finish[name] = resolve)),
        );
        const onProgress = jest.fn();
        eventDisplay.loadingManager.addProgressListener(onProgress);

        const first = eventDisplay[method](...getArgs('first'));
        const second = eventDisplay[method](...getArgs('second'));
        await new Promise((resolve) => setTimeout(resolve));

        finish['first']();
        await first;
        expect(onProgress).toHaveBeenLastCalledWith(50);
        expect(onLoad).not.toHaveBeenCalled();

        finish['second']();
        await second;
        expect(onProgress).toHaveBeenLastCalledWith(100);
        expect(onLoad).toHaveBeenCalledTimes(1);
      },
    );
  });

  describe('getVisibleItems', () => {
    const items = [
      { uuid: 'shown', pT: 10 },
      { uuid: 'hidden', pT: 20 },
      { uuid: 'hidden by its data', pT: 30 },
      { uuid: 'not in the scene', pT: 40 },
      { uuid: 'no pT' },
      { uuid: 'from dparams', dparams: [0, 0, 0, Math.PI / 2, 0.02] },
    ];
    let eventDisplay: any;
    let collection: Group;
    let cuts: Cut[];

    beforeEach(() => {
      collection = new Group();
      collection.name = 'Tracks';
      const addObject = (uuid: string, visible: boolean, userData = {}) => {
        const object = new Object3D();
        Object.assign(object, { uuid, visible, userData });
        collection.add(object);
      };
      addObject('shown', true);
      addObject('hidden', false);
      addObject('other', false, { uuid: 'hidden by its data' });

      const eventData = new Group();
      eventData.name = SceneManager.EVENT_DATA_ID;
      const scene = new Group();
      scene.add(eventData.add(collection));

      cuts = [];
      eventDisplay = Object.create(EventDisplay.prototype);
      eventDisplay.getThreeManager = () => ({
        getSceneManager: () => ({ getScene: () => scene }),
      });
      eventDisplay.getUIManager = () => ({
        getPhoenixMenuUI: () => ({
          getCollectionCuts: () => ({ Tracks: cuts }),
        }),
      });
      eventDisplay.getCollection = () => items;
    });

    const visibleIds = () =>
      eventDisplay.getVisibleItems('Tracks').map((item: any) => item.uuid);

    it('should leave out the items whose object is hidden', () => {
      expect(visibleIds()).toEqual([
        'shown',
        'not in the scene',
        'no pT',
        'from dparams',
      ]);
    });

    it('should leave out the items which do not pass the cuts', () => {
      cuts.push(new Cut('pT', 30, 60));

      expect(visibleIds()).toEqual([
        'not in the scene',
        'no pT',
        'from dparams',
      ]);
    });

    it('should have no items if the collection is hidden or missing', () => {
      collection.visible = false;

      expect(visibleIds()).toEqual([]);
      expect(eventDisplay.getVisibleItems('Jets')).toEqual([]);
    });

    it('should agree with isItemVisible', () => {
      const visible = eventDisplay.getVisibleItems('Tracks');

      for (const item of items) {
        expect(eventDisplay.isItemVisible('Tracks', item)).toBe(
          visible.includes(item),
        );
      }
      expect(eventDisplay.isItemVisible('Tracks', undefined)).toBe(false);
    });
  });

  describe('parseZipEventData', () => {
    let eventDisplay: any;
    let mockInfoLogger: any;

    beforeEach(() => {
      eventDisplay = Object.create(EventDisplay.prototype);
      eventDisplay.configuration = {};
      mockInfoLogger = {
        add: jest.fn(),
      };
      eventDisplay.getInfoLogger = () => mockInfoLogger;
      eventDisplay.parsePhoenixEvents = jest.fn();
    });

    it('should parse zip event data and fall back to JiveXMLLoader for XML events', async () => {
      const zip = new JSZip();
      zip.file('test.json', '{"Event1": {"Tracks": {}}}');
      zip.file('test.xml', '<Event eventNumber="123" runNumber="456"/>');
      const blob = await zip.generateAsync({ type: 'arraybuffer' });

      await eventDisplay.parseZipEventData(blob);

      expect(eventDisplay.parsePhoenixEvents).toHaveBeenCalledWith(
        expect.objectContaining({
          Event1: expect.anything(),
          'test.xml': expect.objectContaining({
            eventNumber: '123',
            runNumber: '456',
          }),
        }),
      );
    });

    it('should rethrow error and log when reading zip fails', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      const invalidData = new ArrayBuffer(8);
      await expect(
        eventDisplay.parseZipEventData(invalidData),
      ).rejects.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(mockInfoLogger.add).toHaveBeenCalledWith(
        'Could not read zip event file.',
        'Error',
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('parsePhoenixDisplay', () => {
    it('should resolve geometry names to Object3D instances after parsing the scene', async () => {
      const detectorGeom = new Object3D();
      detectorGeom.name = 'Detector > Barrel';

      const geometriesGroup = new Group();
      const eventDisplay: any = Object.create(EventDisplay.prototype);
      eventDisplay.ui = {
        addEventDataFolder: jest.fn(),
        addLabelsFolder: jest.fn(),
        addEventDataTypeFolder: jest.fn(),
        addCollection: jest.fn(),
        addGeometry: jest.fn(),
      };
      eventDisplay.graphicsLibrary = {
        clearEventData: jest.fn(),
        parsePhnxScene: jest.fn().mockImplementation(async () => {
          geometriesGroup.add(detectorGeom);
        }),
        getSceneManager: jest.fn(() => ({
          getGeometries: jest.fn(() => geometriesGroup),
        })),
      };
      eventDisplay.loadingManager = {
        addLoadableItem: jest.fn(),
        itemLoaded: jest.fn(),
      };

      const phnxInput = JSON.stringify({
        sceneConfiguration: {
          eventData: { Tracks: ['TrackCollection'] },
          geometries: ['Detector > Barrel', 'MissingGeometry'],
        },
        scene: {},
      });

      await eventDisplay.parsePhoenixDisplay(phnxInput);

      expect(eventDisplay.graphicsLibrary.parsePhnxScene).toHaveBeenCalled();
      expect(eventDisplay.ui.addGeometry).toHaveBeenCalledTimes(1);
      expect(eventDisplay.ui.addGeometry).toHaveBeenCalledWith(detectorGeom);
    });
  });
});
