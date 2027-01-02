/**
 * @jest-environment jsdom
 */
import JSZip from 'jszip';
import { build } from 'jsroot/geom';
import { openFile } from 'jsroot';
import { Blob as NodeBlob, Buffer } from 'node:buffer';
import { DecompressionStream as NodeDecompressionStream } from 'node:stream/web';
import { TextDecoder as NodeTextDecoder } from 'node:util';
import { gzipSync } from 'node:zlib';
import { Group, Object3D } from 'three';
import { EventDisplay } from '../event-display';
import { CMSLoader } from '../loaders/cms-loader';
import { FileContentError, PhoenixLoader } from '../loaders/phoenix-loader';
import { LoadingManager } from '../managers/loading-manager';
import {
  LOAD_ERROR_EVENT,
  type LoadErrorEvent,
} from '../managers/url-options-manager';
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

    it('should reset loaded event state and remove window.EventDisplay', () => {
      eventDisplay.eventsData = { Event1: { eventNumber: 1, runNumber: 1 } };
      eventDisplay.currentEventKey = 'Event1';
      window.EventDisplay = { scene: new Group() };

      try {
        eventDisplay.cleanup();

        expect(eventDisplay.getEventsData()).toBeUndefined();
        expect(eventDisplay.getCurrentEventKey()).toBeNull();
        expect(eventDisplay.getEventSummaries()).toEqual([]);
        expect('EventDisplay' in window).toBe(false);
      } finally {
        delete window.EventDisplay;
      }
    });

    it('should not navigate into previous events after cleanup', () => {
      eventDisplay.eventsData = { Event1: { eventNumber: 1, runNumber: 1 } };
      eventDisplay.currentEventKey = 'Event1';

      eventDisplay.cleanup();
      eventDisplay.nextEvent();
      eventDisplay.previousEvent();
      eventDisplay.loadEvent('Event1');

      expect(eventDisplay.getCurrentEventKey()).toBeNull();
    });
  });

  describe('keyboard shortcuts', () => {
    let display: any;
    let target: HTMLDivElement;

    beforeEach(() => {
      display = Object.create(EventDisplay.prototype);
      display.ui = { enableKeyboardControls: jest.fn(), cleanup: jest.fn() };
      display.graphicsLibrary = {
        enableKeyboardControls: jest.fn(),
        cleanup: jest.fn(),
      };
      display.eventBus = new Map();
      display.eventBusWildcard = new Set();
      display.nextEvent = jest.fn();
      display.previousEvent = jest.fn();
      display.enableKeyboardControls();
      target = document.body.appendChild(document.createElement('div'));
    });

    afterEach(() => {
      display.cleanup();
      target.remove();
    });

    function pressShift(code: string) {
      const event = new KeyboardEvent('keydown', {
        code,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(event);
      return event;
    }

    it.each(['ArrowLeft', 'ArrowRight'])(
      'preserves Shift+%s text selection in editable content',
      (code) => {
        // jsdom does not compute isContentEditable.
        Object.defineProperty(target, 'isContentEditable', { value: true });

        expect(pressShift(code).defaultPrevented).toBe(false);
        expect(display.previousEvent).not.toHaveBeenCalled();
        expect(display.nextEvent).not.toHaveBeenCalled();
      },
    );

    it('leaves arrow keys to elements with a tabindex', () => {
      target.tabIndex = 0;
      expect(pressShift('ArrowRight').defaultPrevented).toBe(false);
      expect(display.nextEvent).not.toHaveBeenCalled();
    });

    it('only toggles recording outside editable content', () => {
      const toggleRecording = jest.fn();
      display.getSessionManager = () => ({ toggleRecording });
      expect(pressShift('KeyS').defaultPrevented).toBe(true);
      expect(toggleRecording).toHaveBeenCalledTimes(1);

      Object.defineProperty(target, 'isContentEditable', { value: true });
      expect(pressShift('KeyS').defaultPrevented).toBe(false);
      expect(toggleRecording).toHaveBeenCalledTimes(1);
    });

    it('keeps both shortcuts active outside editable content', () => {
      expect(pressShift('ArrowLeft').defaultPrevented).toBe(true);
      expect(display.previousEvent).toHaveBeenCalledTimes(1);
      expect(display.nextEvent).not.toHaveBeenCalled();

      expect(pressShift('ArrowRight').defaultPrevented).toBe(true);
      expect(display.nextEvent).toHaveBeenCalledTimes(1);
      expect(display.previousEvent).toHaveBeenCalledTimes(1);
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

    /** What fetch gives for a server response or a blob URL with this body. */
    const response = (body: string | Uint8Array, status = 200) => {
      const bytes = new Uint8Array(Buffer.from(body));
      return {
        ok: status >= 200 && status < 300,
        status,
        statusText: status === 200 ? 'OK' : 'Not Found',
        arrayBuffer: async () => bytes.buffer,
      };
    };

    // jsdom has no fetch or TextDecoder.
    const originalFetch = (globalThis as any).fetch;
    const originalTextDecoder = (globalThis as any).TextDecoder;

    beforeAll(() => {
      (globalThis as any).TextDecoder = NodeTextDecoder;
    });

    afterAll(() => {
      (globalThis as any).fetch = originalFetch;
      (globalThis as any).TextDecoder = originalTextDecoder;
    });

    beforeEach(() => {
      (globalThis as any).fetch = jest.fn(async () => response('{}'));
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

    describe('when the view is left before they are loaded', () => {
      /** Settle what the left view was waiting for. */
      let finish: {
        resolve: (value?: any) => void;
        reject: (e: Error) => void;
      };
      const wait = () =>
        new Promise((resolve, reject) => (finish = { resolve, reject }));

      beforeEach(() => {
        Object.assign(eventDisplay, {
          onEventsChange: [],
          onDisplayedEventChange: [],
          onStateChange: [],
          eventBus: new Map(),
          eventBusWildcard: new Set(),
        });
        eventDisplay.ui.cleanup = jest.fn();
        eventDisplay.graphicsLibrary = {
          cleanup: jest.fn(),
          loadOBJGeometry: jest.fn(wait),
          loadGLTFGeometry: jest.fn(wait),
          loadJSONGeometry: jest.fn(wait),
          parseGLTFGeometry: jest.fn(wait),
        };
        (globalThis as any).fetch = jest.fn(wait);
        (openFile as jest.Mock).mockResolvedValue({ readObject: wait });
        (build as jest.Mock).mockReturnValue({ toJSON: jest.fn() });
      });

      /** Start loading, leave the view, and load an item with the same ID. */
      const leaveWhileLoading = async (method: string, args: any[]) => {
        const loading = eventDisplay[method](...args);
        await new Promise((resolve) => setTimeout(resolve));
        const [id] = eventDisplay.loadingManager.toLoad;

        eventDisplay.cleanup();
        eventDisplay.loadingManager.addLoadableItem(id);
        eventDisplay.loadingManager.addLoadListener(onLoad);
        return loading;
      };

      const geometry = { object: new Object3D() };
      it.each([
        ['loadOBJGeometry', ['a.obj', 'A', 0, 'Detector', false], geometry],
        ['loadGLTFGeometry', ['a.gltf', 'A'], [geometry]],
        ['loadJSONGeometry', ['a.json', 'A'], geometry],
        ['parseGLTFGeometry', [{ name: 'a.gltf' }], [geometry]],
        ['loadRootJSONGeometry', ['a.json.gz', 'A'], response('{}')],
        ['loadRootGeometry', ['a.root', 'geometry', 'A'], {}],
      ])('should drop the result of %s', async (method, args, result) => {
        const loading = leaveWhileLoading(method, args);
        await new Promise((resolve) => setTimeout(resolve));
        finish.resolve(result);
        await loading;

        expect(eventDisplay.ui.addGeometry).not.toHaveBeenCalled();
        expect(eventDisplay.infoLogger.add).not.toHaveBeenCalled();
        // The next view still waits for its own item.
        expect(onLoad).not.toHaveBeenCalled();
        expect(eventDisplay.loadingManager.isCurrentlyLoading()).toBe(true);
      });

      it('should cancel the download and not report it as an error', async () => {
        const loading = leaveWhileLoading('loadGLTFGeometry', ['a.gltf', 'A']);
        await new Promise((resolve) => setTimeout(resolve));
        const { calls } = eventDisplay.graphicsLibrary.loadGLTFGeometry.mock;
        expect(calls[0].at(-1).aborted).toBe(true);

        finish.reject(new DOMException('Aborted', 'AbortError'));
        await expect(loading).resolves.toBeUndefined();
        expect(eventDisplay.infoLogger.add).not.toHaveBeenCalled();
        expect(onLoad).not.toHaveBeenCalled();
      });

      it('should load the geometries of the next view', async () => {
        eventDisplay.cleanup();
        const loading = eventDisplay.loadGLTFGeometry('b.gltf', 'B');
        finish.resolve([geometry]);
        await loading;

        expect(eventDisplay.ui.addGeometry).toHaveBeenCalledTimes(1);
      });
    });

    describe('loadRootJSONGeometry', () => {
      const geometry = { _typename: 'TGeoVolume', fName: 'world' };
      const json = JSON.stringify(geometry);

      /** Reads a stream to the end. Stands in for Response, which jsdom lacks. */
      class StreamResponse {
        constructor(private stream: ReadableStream<Uint8Array>) {}

        async arrayBuffer() {
          const chunks: Uint8Array[] = [];
          const reader = this.stream.getReader();
          for (let r = await reader.read(); !r.done; r = await reader.read()) {
            chunks.push(r.value);
          }
          return new Uint8Array(Buffer.concat(chunks)).buffer;
        }
      }

      // jsdom has no Blob.stream, DecompressionStream or Response.
      const replaced = {
        Blob: NodeBlob,
        DecompressionStream: NodeDecompressionStream,
        Response: StreamResponse,
      };
      const originals: { [key: string]: any } = {};

      beforeAll(() => {
        for (const [key, value] of Object.entries(replaced)) {
          originals[key] = (globalThis as any)[key];
          (globalThis as any)[key] = value;
        }
      });

      afterAll(() => {
        Object.assign(globalThis, originals);
      });

      beforeEach(() => {
        (build as jest.Mock).mockReturnValue({ toJSON: () => 'built' });
        eventDisplay.loadJSONGeometry = jest.fn();
      });

      /** Load a geometry whose URL answers with this body and status. */
      const load = (body: string | Uint8Array, status?: number) => {
        (globalThis as any).fetch = jest.fn(async () => response(body, status));
        return eventDisplay.loadRootJSONGeometry('cms.json.gz', 'CMS');
      };

      it('should load a gzipped file', async () => {
        await load(gzipSync(json));

        expect(build).toHaveBeenCalledWith(geometry, { dflt_colors: true });
        expect(eventDisplay.loadJSONGeometry).toHaveBeenCalledWith(
          'built',
          'CMS',
          undefined,
          undefined,
          undefined,
          true,
        );
        expect(onLoad).toHaveBeenCalledTimes(1);
      });

      it('should load a file that is not compressed', async () => {
        await load(json);

        expect(build).toHaveBeenCalledWith(geometry, { dflt_colors: true });
        expect(eventDisplay.loadJSONGeometry).toHaveBeenCalledTimes(1);
        // The download is cancelled when the view is left.
        const [url, options] = (globalThis as any).fetch.mock.calls[0];
        expect(url).toBe('cms.json.gz');
        expect(options.signal.aborted).toBe(false);
        expect(onLoad).toHaveBeenCalledTimes(1);
      });

      it.each([
        [
          'a corrupt gzip file',
          () => gzipSync(json).subarray(0, 20),
          200,
          'Could not decompress cms.json.gz: it is not a valid gzip file',
        ],
        [
          'a response that is not JSON',
          () => '<!doctype html>',
          200,
          undefined,
        ],
        ['a response that is not OK', () => 'Not Found', 404, undefined],
      ])(
        'should fail and finish loading for %s',
        async (_label, body, status, message) => {
          await expect(load(body(), status)).rejects.toThrow(message);

          expect(eventDisplay.loadJSONGeometry).not.toHaveBeenCalled();
          expect(eventDisplay.infoLogger.add).toHaveBeenCalledWith(
            'Could not load CMS.',
            'Error',
          );
          expect(onLoad).toHaveBeenCalledTimes(1);
          expect(eventDisplay.loadingManager.isCurrentlyLoading()).toBe(false);
        },
      );
    });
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

    it('should return the supplied tracks before the scene and UI are ready', () => {
      eventDisplay.getThreeManager = () => undefined;
      eventDisplay.getUIManager = () => undefined;
      const tracks = [{ uuid: 'track-1' }, { uuid: 'track-2' }];

      expect(eventDisplay.getVisibleItems('Tracks', tracks)).toEqual(tracks);
    });

    it('should respect visibility changes above the collection', () => {
      const eventData = collection.parent!;
      const typeGroup = new Group();
      eventData.add(typeGroup);
      typeGroup.add(collection);

      typeGroup.visible = false;
      expect(visibleIds()).toEqual([]);

      typeGroup.visible = true;
      eventData.visible = false;
      expect(visibleIds()).toEqual([]);

      eventData.visible = true;
      expect(visibleIds()).toContain('shown');
    });

    it('should derive missing pT from track parameters but prefer explicit pT', () => {
      cuts.push(new Cut('pT', 20, 30));
      // The two parameter sets give transverse momenta of 25 and 50.
      const passing = { dparams: [0, 0, 0, Math.PI / 6, -0.02] };
      const failing = { dparams: [0, 0, 0, Math.PI / 2, 0.02] };
      const explicit = { ...failing, pT: 25 };

      expect(
        eventDisplay.getVisibleItems('Tracks', [passing, failing, explicit]),
      ).toEqual([passing, explicit]);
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
        undefined,
      );
    });

    it('should drop the events if the view is left meanwhile', async () => {
      const zip = new JSZip();
      zip.file('test.json', '{"Event1": {"Tracks": {}}}');
      const blob = await zip.generateAsync({ type: 'arraybuffer' });

      const loading = eventDisplay.parseZipEventData(blob);
      eventDisplay.viewLoading.abort();
      await loading;

      expect(eventDisplay.parsePhoenixEvents).not.toHaveBeenCalled();
      expect(mockInfoLogger.add).not.toHaveBeenCalled();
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

  describe('event bus (on, emit, onAny)', () => {
    let eventDisplay: any;

    beforeEach(() => {
      eventDisplay = Object.create(EventDisplay.prototype);
      eventDisplay.onEventsChange = [];
      eventDisplay.onDisplayedEventChange = [];
      eventDisplay.onStateChange = [];
      eventDisplay.eventBus = new Map();
      eventDisplay.eventBusWildcard = new Set();
      eventDisplay.stateChangeTimeout = null;
    });

    it('should invoke named listeners before wildcard listeners', () => {
      const callOrder: string[] = [];
      const namedCallback = jest.fn((data) => {
        callOrder.push(`named:${data.mass}`);
      });
      const wildcardCallback = jest.fn((eventName, data) => {
        callOrder.push(`wildcard:${eventName}:${data.mass}`);
      });

      eventDisplay.on('result-recorded', namedCallback);
      eventDisplay.onAny(wildcardCallback);

      eventDisplay.emit('result-recorded', { mass: 91.2 });

      expect(namedCallback).toHaveBeenCalledTimes(1);
      expect(namedCallback).toHaveBeenCalledWith({ mass: 91.2 });
      expect(wildcardCallback).toHaveBeenCalledTimes(1);
      expect(wildcardCallback).toHaveBeenCalledWith('result-recorded', {
        mass: 91.2,
      });
      expect(callOrder).toEqual([
        'named:91.2',
        'wildcard:result-recorded:91.2',
      ]);
    });

    it('should keep command results and notify remaining listeners after a subscriber throws', async () => {
      // Exercise real navigation and command dispatch without rendering an event.
      eventDisplay.eventsData = {
        first: { eventNumber: 1 },
        second: { eventNumber: 2 },
        third: { eventNumber: 3 },
      };
      eventDisplay.currentEventKey = 'first';
      eventDisplay.buildEventDataFromJSON = jest.fn();
      eventDisplay.stateManager = {};
      const namedError = new Error('named listener failed');
      const wildcardError = new Error('wildcard listener failed');
      const callOrder: string[] = [];
      const named = jest.fn(() => callOrder.push('named'));
      const wildcard = jest.fn(() => callOrder.push('wildcard'));
      eventDisplay.on('command-executed', () => {
        throw namedError;
      });
      eventDisplay.on('command-executed', named);
      eventDisplay.onAny(() => {
        throw wildcardError;
      });
      eventDisplay.onAny(wildcard);

      const log = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const result = await eventDisplay
          .getCommandRegistry()
          .execute('next-event');
        expect(result.ok).toBe(true);
        expect(eventDisplay.getCurrentEventKey()).toBe('second');
        expect(eventDisplay.buildEventDataFromJSON).toHaveBeenCalledTimes(1);
        expect(named).toHaveBeenCalledWith({
          name: 'next-event',
          args: {},
          result: undefined,
        });
        expect(wildcard).toHaveBeenCalledWith('command-executed', {
          name: 'next-event',
          args: {},
          result: undefined,
        });
        expect(callOrder).toEqual(['named', 'wildcard']);
        expect(log).toHaveBeenCalledWith(
          'Error in Phoenix event listener:',
          'command-executed',
          namedError,
        );
        expect(log).toHaveBeenCalledWith(
          'Error in Phoenix event listener:',
          'command-executed',
          wildcardError,
        );
      } finally {
        log.mockRestore();
      }
    });

    it('should stop invoking listeners after unsubscribing and prune empty event sets', () => {
      const firstCallback = jest.fn();
      const secondCallback = jest.fn();
      const wildcardCallback = jest.fn();

      const unsubFirst = eventDisplay.on('particle-tagged', firstCallback);
      const unsubSecond = eventDisplay.on('particle-tagged', secondCallback);
      const unsubWildcard = eventDisplay.onAny(wildcardCallback);

      eventDisplay.emit('particle-tagged', { id: 1 });
      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(1);
      expect(wildcardCallback).toHaveBeenCalledTimes(1);

      unsubFirst();
      expect(eventDisplay.eventBus.has('particle-tagged')).toBe(true);

      eventDisplay.emit('particle-tagged', { id: 2 });
      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(2);
      expect(wildcardCallback).toHaveBeenCalledTimes(2);

      unsubSecond();
      unsubWildcard();
      expect(eventDisplay.eventBus.has('particle-tagged')).toBe(false);

      eventDisplay.emit('particle-tagged', { id: 3 });
      expect(secondCallback).toHaveBeenCalledTimes(2);
      expect(wildcardCallback).toHaveBeenCalledTimes(2);
    });

    it('should clear named and wildcard listeners on cleanup', () => {
      const namedCallback = jest.fn();
      const wildcardCallback = jest.fn();

      eventDisplay.on('particle-untagged', namedCallback);
      eventDisplay.onAny(wildcardCallback);

      eventDisplay.cleanup();
      eventDisplay.emit('particle-untagged', { id: 1 });

      expect(namedCallback).not.toHaveBeenCalled();
      expect(wildcardCallback).not.toHaveBeenCalled();
    });

    describe('load-error', () => {
      const loadError: LoadErrorEvent = {
        source: 'event',
        url: 'https://example.com/event.json',
        reason: 'Bad response from server (404 Not Found)',
      };

      it('should pass a load error emitted before anyone listens to the first listener only', () => {
        eventDisplay.emit(LOAD_ERROR_EVENT, loadError);
        const firstListener = jest.fn();
        const secondListener = jest.fn();

        eventDisplay.on(LOAD_ERROR_EVENT, firstListener);
        eventDisplay.on(LOAD_ERROR_EVENT, secondListener);

        expect(firstListener).toHaveBeenCalledTimes(1);
        expect(firstListener).toHaveBeenCalledWith(loadError);
        expect(secondListener).not.toHaveBeenCalled();
      });

      it('should keep only the last load error', () => {
        const lastError = { ...loadError, source: 'config' };
        eventDisplay.emit(LOAD_ERROR_EVENT, loadError);
        eventDisplay.emit(LOAD_ERROR_EVENT, lastError);
        const listener = jest.fn();

        eventDisplay.on(LOAD_ERROR_EVENT, listener);

        expect(listener).toHaveBeenCalledTimes(1);
        expect(listener).toHaveBeenCalledWith(lastError);
      });

      it('should not keep a load error which a listener got', () => {
        eventDisplay.on(LOAD_ERROR_EVENT, jest.fn());
        eventDisplay.emit(LOAD_ERROR_EVENT, loadError);
        const lateListener = jest.fn();

        eventDisplay.on(LOAD_ERROR_EVENT, lateListener);

        expect(lateListener).not.toHaveBeenCalled();
      });

      it('should drop a kept load error on cleanup', () => {
        eventDisplay.emit(LOAD_ERROR_EVENT, loadError);
        eventDisplay.cleanup();
        const listener = jest.fn();

        eventDisplay.on(LOAD_ERROR_EVENT, listener);

        expect(listener).not.toHaveBeenCalled();
      });

      it('should not keep other events for later listeners', () => {
        eventDisplay.emit('particle-tagged', { id: 1 });
        const listener = jest.fn();

        eventDisplay.on('particle-tagged', listener);

        expect(listener).not.toHaveBeenCalled();
      });
    });
  });

  describe('lifecycle listeners and state change debouncing', () => {
    let eventDisplay: any;

    beforeEach(() => {
      eventDisplay = Object.create(EventDisplay.prototype);
      eventDisplay.configuration = {
        eventDataLoader: {
          getEventsList: jest.fn((data) => Object.keys(data)),
          buildEventData: jest.fn(),
          getLabelsObject: jest.fn(() => ({})),
        },
      };
      eventDisplay.onEventsChange = [];
      eventDisplay.onDisplayedEventChange = [];
      eventDisplay.onStateChange = [];
      eventDisplay.stateChangeTimeout = null;
      eventDisplay.ui = {
        addEventDataFolder: jest.fn(),
        addLabelsFolder: jest.fn(),
        loadEventFolderPhoenixMenuState: jest.fn(),
      };
      eventDisplay.graphicsLibrary = {
        clearEventData: jest.fn(),
        refreshFixedOverlay: jest.fn(),
      };
    });

    it('should notify and unsubscribe loaded-events and displayed-event listeners', () => {
      const onLoadedEvents = jest.fn();
      const onDisplayedEvent = jest.fn();

      const unsubLoaded =
        eventDisplay.listenToLoadedEventsChange(onLoadedEvents);
      const unsubDisplayed =
        eventDisplay.listenToDisplayedEventChange(onDisplayedEvent);

      const mockEvents = {
        EventA: { eventNumber: 1, runNumber: 100 },
        EventB: { eventNumber: 2, runNumber: 100 },
      };

      const keys = eventDisplay.parsePhoenixEvents(mockEvents);
      expect(keys).toEqual(['EventA', 'EventB']);
      expect(onLoadedEvents).toHaveBeenCalledTimes(1);
      expect(onLoadedEvents).toHaveBeenCalledWith(['EventA', 'EventB']);
      expect(onDisplayedEvent).toHaveBeenCalledTimes(1);
      expect(onDisplayedEvent).toHaveBeenCalledWith(mockEvents.EventA);

      unsubLoaded();
      unsubDisplayed();

      eventDisplay.loadEvent('EventB');
      expect(onLoadedEvents).toHaveBeenCalledTimes(1);
      expect(onDisplayedEvent).toHaveBeenCalledTimes(1);
    });

    it('should collapse rapid triggerStateChange calls and suppress them while loading', () => {
      jest.useFakeTimers();
      let isLoading = true;
      eventDisplay.loadingManager = {
        isCurrentlyLoading: () => isLoading,
      };

      const onStateChange = jest.fn();
      const unsubState = eventDisplay.listenToStateChange(onStateChange);

      // Suppressed while loadingManager is active
      eventDisplay.triggerStateChange();
      jest.runAllTimers();
      expect(onStateChange).not.toHaveBeenCalled();

      // Debounced into a single callback once loading finishes
      isLoading = false;
      eventDisplay.triggerStateChange();
      eventDisplay.triggerStateChange();
      eventDisplay.triggerStateChange();

      expect(onStateChange).not.toHaveBeenCalled();
      jest.runAllTimers();
      expect(onStateChange).toHaveBeenCalledTimes(1);

      unsubState();
      eventDisplay.triggerStateChange();
      jest.runAllTimers();
      expect(onStateChange).toHaveBeenCalledTimes(1);

      jest.useRealTimers();
    });
  });

  describe('nextEvent and previousEvent navigation', () => {
    let eventDisplay: any;

    beforeEach(() => {
      eventDisplay = Object.create(EventDisplay.prototype);
      eventDisplay.currentEventKey = null;
      eventDisplay.configuration = {
        eventDataLoader: {
          getEventsList: jest.fn((data) => Object.keys(data)),
          buildEventData: jest.fn(),
          getLabelsObject: jest.fn(() => ({})),
        },
      };
      eventDisplay.onEventsChange = [];
      eventDisplay.onDisplayedEventChange = [];
      eventDisplay.onStateChange = [];
      eventDisplay.stateChangeTimeout = null;
      eventDisplay.ui = {
        addEventDataFolder: jest.fn(),
        addLabelsFolder: jest.fn(),
        loadEventFolderPhoenixMenuState: jest.fn(),
      };
      eventDisplay.graphicsLibrary = {
        clearEventData: jest.fn(),
        refreshFixedOverlay: jest.fn(),
      };
    });

    it('should safely do nothing when eventsData is undefined or empty', () => {
      expect(() => eventDisplay.nextEvent()).not.toThrow();
      expect(() => eventDisplay.previousEvent()).not.toThrow();
      expect(eventDisplay.getCurrentEventKey()).toBeNull();
      expect(eventDisplay.getEventSummaries()).toEqual([]);

      expect(() => eventDisplay.parsePhoenixEvents({})).toThrow(
        'No events were found in this file.',
      );
      eventDisplay.nextEvent();
      eventDisplay.previousEvent();
      expect(eventDisplay.getCurrentEventKey()).toBeNull();
    });

    it('should step through events and wrap around at both list boundaries', () => {
      const mockEvents = {
        Event1: { eventNumber: 1, runNumber: 1 },
        Event2: { eventNumber: 2, runNumber: 1 },
        Event3: { eventNumber: 3, runNumber: 1 },
      };

      eventDisplay.parsePhoenixEvents(mockEvents);
      expect(eventDisplay.getCurrentEventKey()).toBe('Event1');
      expect(eventDisplay.getEventsData()).toBe(mockEvents);

      eventDisplay.nextEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event2');

      eventDisplay.nextEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event3');

      // Wrap forward from last event to first
      eventDisplay.nextEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event1');

      // Wrap backward from first event to last
      eventDisplay.previousEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event3');

      eventDisplay.previousEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event2');
    });

    it('should ignore loadEvent calls before any events have loaded', () => {
      expect(() => eventDisplay.loadEvent('Event1')).not.toThrow();
      expect(eventDisplay.getCurrentEventKey()).toBeNull();
    });

    it('should skip empty events in both directions', () => {
      eventDisplay.parsePhoenixEvents({
        Event1: { eventNumber: 1, runNumber: 1 },
        Empty: null,
        Event3: { eventNumber: 3, runNumber: 1 },
      });

      eventDisplay.nextEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event3');
      eventDisplay.nextEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event1');
      eventDisplay.previousEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event3');
      eventDisplay.previousEvent();
      expect(eventDisplay.getCurrentEventKey()).toBe('Event1');
    });

    it('should ignore loadEvent calls for keys not in eventsData', () => {
      eventDisplay.parsePhoenixEvents({
        Event1: { eventNumber: 1, runNumber: 1 },
      });

      eventDisplay.loadEvent('UnknownEvent');
      expect(eventDisplay.getCurrentEventKey()).toBe('Event1');
    });
  });

  describe('parsePhoenixDisplay', () => {
    it('should add the geometries of the parsed scene to the menu', async () => {
      const detectorGeom = new Object3D();
      detectorGeom.name = 'Detector > Barrel';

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
        parsePhnxScene: jest.fn().mockResolvedValue([detectorGeom]),
        getSceneManager: jest.fn(() => ({
          getGeometries: jest.fn(() => new Group().add(detectorGeom)),
        })),
      };
      eventDisplay.loadingManager = {
        addLoadableItem: jest.fn(),
        itemLoaded: jest.fn(),
      };

      const phnxInput = JSON.stringify({
        sceneConfiguration: {
          eventData: { Tracks: ['TrackCollection'] },
          geometries: ['Detector > Barrel'],
        },
        scene: {},
      });

      await eventDisplay.parsePhoenixDisplay(phnxInput);

      expect(eventDisplay.graphicsLibrary.parsePhnxScene).toHaveBeenCalled();
      expect(eventDisplay.ui.addGeometry).toHaveBeenCalledTimes(1);
      expect(eventDisplay.ui.addGeometry).toHaveBeenCalledWith(detectorGeom);
    });

    it('should reject a file which has no scene and keep the event shown', async () => {
      const eventDisplay: any = Object.create(EventDisplay.prototype);
      eventDisplay.graphicsLibrary = {
        clearEventData: jest.fn(),
        parsePhnxScene: jest.fn(),
      };

      await expect(
        eventDisplay.parsePhoenixDisplay(JSON.stringify({ version: 1 })),
      ).rejects.toThrow(
        new FileContentError('This file does not contain a Phoenix scene.'),
      );
      expect(
        eventDisplay.graphicsLibrary.clearEventData,
      ).not.toHaveBeenCalled();
      expect(
        eventDisplay.graphicsLibrary.parsePhnxScene,
      ).not.toHaveBeenCalled();
    });
  });

  describe('files which are not event data', () => {
    let eventDisplay: any;
    const shownEvents = { Event1: { eventNumber: 1, runNumber: 1 } };

    beforeEach(() => {
      eventDisplay = Object.create(EventDisplay.prototype);
      eventDisplay.configuration = { eventDataLoader: new PhoenixLoader() };
      eventDisplay.onEventsChange = [];
      eventDisplay.onDisplayedEventChange = [];
      eventDisplay.ui = {
        addEventDataFolder: jest.fn(),
        addLabelsFolder: jest.fn(),
        loadEventFolderPhoenixMenuState: jest.fn(),
      };
      eventDisplay.graphicsLibrary = {
        clearEventData: jest.fn(),
        refreshFixedOverlay: jest.fn(),
      };
      jest
        .spyOn(eventDisplay.configuration.eventDataLoader, 'buildEventData')
        .mockImplementation(() => {});
      eventDisplay.parsePhoenixEvents(shownEvents);
    });

    it.each([
      ['an object with unrelated keys', { name: 'x', values: [1, 2] }],
      ['an array', [{ id: 1 }]],
      ['a Phoenix configuration', { ATLAS: { geometries: [] }, theme: {} }],
    ])('should reject %s and keep the events shown', (_, data) => {
      const onEvents = jest.fn();
      eventDisplay.listenToLoadedEventsChange(onEvents);
      eventDisplay.graphicsLibrary.clearEventData.mockClear();

      expect(() => eventDisplay.parsePhoenixEvents(data)).toThrow(
        new FileContentError('This file does not contain Phoenix event data.'),
      );
      expect(eventDisplay.getEventsData()).toBe(shownEvents);
      expect(eventDisplay.getCurrentEventKey()).toBe('Event1');
      expect(onEvents).not.toHaveBeenCalled();
      expect(
        eventDisplay.graphicsLibrary.clearEventData,
      ).not.toHaveBeenCalled();
    });

    it('should say that an empty object has no events', () => {
      expect(() => eventDisplay.parsePhoenixEvents({})).toThrow(
        new FileContentError('No events were found in this file.'),
      );
      expect(eventDisplay.getEventsData()).toBe(shownEvents);
    });

    it('should accept the object types of the configured loader', () => {
      eventDisplay.configuration.eventDataLoader = new CMSLoader();
      jest
        .spyOn(eventDisplay.configuration.eventDataLoader, 'buildEventData')
        .mockImplementation(() => {});
      const cmsEvents = { Event2: { MuonChambers: {} } };

      expect(eventDisplay.parsePhoenixEvents(cmsEvents)).toEqual(['Event2']);
      expect(eventDisplay.getCurrentEventKey()).toBe('Event2');
    });
  });
});
