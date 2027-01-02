/**
 * @jest-environment jsdom
 */
import {
  TextDecoder as NodeTextDecoder,
  TextEncoder as NodeTextEncoder,
} from 'node:util';
import { Blob as NodeBlob } from 'node:buffer';
import { DecompressionStream as NodeDecompressionStream } from 'node:stream/web';
import { deflateSync } from 'node:zlib';

// jsdom in this runtime lacks TextEncoder/TextDecoder, which the streamed
// remote-session reader uses. Patch from Node; not shipped to runtime code.
beforeAll(() => {
  if (typeof globalThis.TextEncoder === 'undefined') {
    (globalThis as any).TextEncoder = NodeTextEncoder;
  }
  if (typeof globalThis.TextDecoder === 'undefined') {
    (globalThis as any).TextDecoder = NodeTextDecoder;
  }
});

import { EventDisplay } from '../../event-display';
import {
  LOAD_ERROR_EVENT,
  URLOptionsManager,
} from '../../managers/url-options-manager';
import { StateManager } from '../../managers/state-manager';
import { Configuration } from '../../lib/types/configuration';
import { PhoenixLoader } from '../../loaders/phoenix-loader';
import { JiveXMLLoader } from '../../loaders/jivexml-loader';

jest.mock('../../event-display', () => {
  return {
    EventDisplay: jest.fn(),
  };
});

jest.mock('../../helpers/zip', () => ({
  readZipFile: jest.fn(),
}));
import { readZipFile } from '../../helpers/zip';

describe('URLOptionsManager', () => {
  let urlOptionsManager: URLOptionsManager;
  let urlOptionsManagerPrivate: any;
  let eventDisplay: EventDisplay;
  let configuration: Configuration;

  beforeEach(() => {
    eventDisplay = new EventDisplay();
    configuration = {
      elementId: 'elementId',
      allowUrlOptions: true,
    };
    urlOptionsManager = new URLOptionsManager(eventDisplay, configuration);
    urlOptionsManagerPrivate = urlOptionsManager;
  });

  afterEach(() => {
    urlOptionsManager = undefined;
  });

  it('should create an instance', () => {
    expect(urlOptionsManager).toBeTruthy();
  });

  it('should initialize and apply all URL options on page load', () => {
    jest.spyOn(urlOptionsManager, 'applyEventOptions');
    jest.spyOn(urlOptionsManager, 'applyHideWidgetsOptions');
    jest.spyOn(urlOptionsManager, 'applyEmbedOption');

    urlOptionsManager.applyOptions();

    expect(urlOptionsManager.applyEventOptions).toHaveBeenCalled();
    expect(urlOptionsManager.applyHideWidgetsOptions).toHaveBeenCalled();
    expect(urlOptionsManager.applyEmbedOption).toHaveBeenCalled();
  });

  it('should initialize the event display with event data and configuration from URL', () => {
    window.fetch = jest.fn();
    urlOptionsManager.applyOptions();

    jest.spyOn(urlOptionsManager['urlOptions'], 'get');

    urlOptionsManager.applyEventOptions();

    expect(urlOptionsManager['urlOptions'].get).toHaveBeenCalled();
  });

  it('should hide all overlay widgets if "hideWidgets" option from the URL is true', () => {
    jest.spyOn(urlOptionsManagerPrivate, 'hideIdsWithURLOption');

    const hideWidgetsOptions = {
      hideWidgets: [
        'mainLogo',
        'uiMenu',
        'experimentInfo',
        'phoenixMenu',
        'shortcutsButton',
        'statsElement',
        'gui',
      ],
    };

    urlOptionsManager.applyHideWidgetsOptions();
    expect(urlOptionsManagerPrivate.hideIdsWithURLOption).toHaveBeenCalledWith(
      hideWidgetsOptions,
    );
  });

  it('should hide all overlay widgets and enable embed menu if "hideWidgets" option from the URL is true', () => {
    urlOptionsManagerPrivate.urlOptions.set('embed', 'true');
    jest.spyOn(urlOptionsManagerPrivate, 'hideIdsWithURLOption');

    const hideWidgetsOptions = {
      embed: [
        'mainLogo',
        'uiMenu',
        'experimentInfo',
        'phoenixMenu',
        'shortcutsButton',
        'statsElement',
        'gui',
      ],
    };

    urlOptionsManager.applyEmbedOption();
    expect(urlOptionsManagerPrivate.hideIdsWithURLOption).toHaveBeenCalledWith(
      hideWidgetsOptions,
    );
  });

  it('should preview the XR user interface if "xrPreview" option from the URL is true', () => {
    const setXRUIPreview = jest.fn();
    eventDisplay.setXRUIPreview = setXRUIPreview;

    urlOptionsManager.applyXRPreviewOption();
    expect(setXRUIPreview).not.toHaveBeenCalled();

    urlOptionsManagerPrivate.urlOptions.set('xrPreview', 'true');
    urlOptionsManager.applyXRPreviewOption();
    expect(setXRUIPreview).toHaveBeenCalledWith(true);
  });

  it('should start the XR user interface in kiosk mode if "xrKiosk" option from the URL is true', () => {
    const setKiosk = jest.fn();
    eventDisplay.setXRUIPreview = jest.fn();
    eventDisplay.getXRUIManager = () => ({ setKiosk }) as any;

    urlOptionsManager.applyXRPreviewOption();
    expect(setKiosk).not.toHaveBeenCalled();

    urlOptionsManagerPrivate.urlOptions.set('xrKiosk', 'true');
    urlOptionsManager.applyXRPreviewOption();
    expect(setKiosk).toHaveBeenCalledWith(true);
  });

  it('should get options from URL set through query parameters', () => {
    expect(urlOptionsManager.getURLOptions()).toBeInstanceOf(URLSearchParams);
  });

  describe('inline session replay links', () => {
    const originalUrl = window.location.href;

    afterEach(() => {
      window.history.replaceState(window.history.state, '', originalUrl);
      jest.useRealTimers();
    });

    function readLink(url: string) {
      jest.useFakeTimers();
      window.history.replaceState(window.history.state, '', url);
      const prepareFromBase64 = jest.fn().mockResolvedValue(undefined);
      eventDisplay.getSessionManager = jest
        .fn()
        .mockReturnValue({ prepareFromBase64 });
      eventDisplay.getLoadingManager = jest.fn().mockReturnValue({
        addLoadListenerWithCheck: (onLoad: () => void) => onLoad(),
      });
      const manager = new URLOptionsManager(eventDisplay, configuration);
      jest.spyOn(manager, 'applyEventOptions').mockImplementation(() => {});

      manager.applyOptions();
      jest.runOnlyPendingTimers();
      return { options: manager.getURLOptions(), prepareFromBase64 };
    }

    it.each([
      ['legacy query', '/atlas?file=events.json&type=json&replay=%2B%2F8%3D'],
      ['fragment', '/atlas?file=events.json&type=json#replay=%2B%2F8%3D'],
      [
        'fragment overriding a legacy query',
        '/atlas?file=events.json&type=json&replay=b2xk#replay=%2B%2F8%3D',
      ],
      [
        'legacy query with an empty replay fragment',
        '/atlas?file=events.json&type=json&replay=%2B%2F8%3D#replay=',
      ],
      [
        'legacy query with a page anchor',
        '/atlas?file=events.json&type=json&replay=%2B%2F8%3D#section',
      ],
      [
        'hash-route query',
        '/#/atlas?file=events.json&type=json&replay=%2B%2F8%3D',
      ],
      [
        'fragment serialized by Angular',
        '/atlas?file=events.json&type=json#replay=+/8=',
      ],
    ])('reads the %s and stages the replay once', (_, url) => {
      const { options, prepareFromBase64 } = readLink(url);
      expect(options.get('file')).toBe('events.json');
      expect(options.get('type')).toBe('json');
      expect(prepareFromBase64).toHaveBeenCalledTimes(1);
      expect(prepareFromBase64).toHaveBeenCalledWith('+/8=', 'shared link');
    });

    it('stages a replay from a fragment on a URL without a query', () => {
      const { prepareFromBase64 } = readLink('/atlas#replay=%2B%2F8%3D');
      expect(prepareFromBase64).toHaveBeenCalledWith('+/8=', 'shared link');
    });

    it('ignores a page anchor without an inline replay', () => {
      const { prepareFromBase64 } = readLink('/atlas#section');
      expect(prepareFromBase64).not.toHaveBeenCalled();
    });
  });

  describe('session replay (#883) remote fetch validation', () => {
    it.each(['javascript:alert(1)', 'data:text/json,{}', 'file:///etc/passwd'])(
      'rejects disallowed URL scheme: %s',
      async (badUrl) => {
        await expect(
          urlOptionsManagerPrivate.fetchRemoteSession(badUrl),
        ).rejects.toThrow(/scheme|invalid session url/i);
      },
    );

    it('rejects a non-2xx response', async () => {
      window.fetch = jest.fn().mockResolvedValue({ ok: false, status: 404 });
      await expect(
        urlOptionsManagerPrivate.fetchRemoteSession(
          'https://example.com/s.phnxreplay',
        ),
      ).rejects.toThrow(/status 404/i);
    });

    // Build a mock Response whose streamed body yields `bytes` in one chunk.
    const streamResponse = (bytes: Uint8Array) => ({
      ok: true,
      status: 200,
      body: {
        getReader: () => {
          let sent = false;
          return {
            read: () =>
              sent
                ? Promise.resolve({ done: true, value: undefined })
                : ((sent = true),
                  Promise.resolve({ done: false, value: bytes })),
          };
        },
      },
    });

    it('aborts an oversized streamed body via the running size cap', async () => {
      const huge = new Uint8Array(11 * 1024 * 1024);
      window.fetch = jest.fn().mockResolvedValue(streamResponse(huge));
      await expect(
        urlOptionsManagerPrivate.fetchRemoteSession(
          'https://example.com/huge.phnxreplay',
        ),
      ).rejects.toThrow(/too large/i);
    });

    it('returns body text + host for a valid https response within the cap', async () => {
      const body = '{"version":1}';
      const bytes = new TextEncoder().encode(body);
      window.fetch = jest.fn().mockResolvedValue(streamResponse(bytes));
      await expect(
        urlOptionsManagerPrivate.fetchRemoteSession(
          'https://example.com/ok.phnxreplay',
        ),
      ).resolves.toEqual({ text: body, host: 'example.com' });
    });

    it('passes credentials:omit + no-referrer + an abort signal to fetch', async () => {
      const body = new TextEncoder().encode('{"version":1}');
      const fetchMock = jest.fn().mockResolvedValue(streamResponse(body));
      window.fetch = fetchMock;
      await urlOptionsManagerPrivate.fetchRemoteSession(
        'https://example.com/ok.phnxreplay',
      );
      const opts = fetchMock.mock.calls[0][1];
      expect(opts.credentials).toBe('omit');
      expect(opts.referrerPolicy).toBe('no-referrer');
      expect(opts.signal).toBeDefined();
    });
  });

  describe('when the view is left before everything is loaded', () => {
    const originalUrl = window.location.href;
    let view: AbortController;
    let display: any;

    beforeEach(() => {
      view = new AbortController();
      const loadingManager = {
        addLoadableItem: jest.fn(),
        itemLoaded: jest.fn(),
        addLoadListenerWithCheck: jest.fn(),
      };
      const infoLogger = { add: jest.fn() };
      display = {
        loadingManager,
        infoLogger,
        getLoadingManager: () => loadingManager,
        getInfoLogger: () => infoLogger,
      };
      // A request which only ends when it is cancelled
      window.fetch = jest.fn(
        (_url, { signal }) =>
          new Promise<any>((_resolve, reject) => {
            signal.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            );
          }),
      );
    });

    afterEach(() => {
      window.history.replaceState(window.history.state, '', originalUrl);
    });

    it.each([
      ['a JiveXML event', '/atlas?file=event.xml&type=jivexml'],
      ['JSON events', '/atlas?file=events.json&type=json'],
      ['zipped events', '/atlas?file=events.zip'],
      ['the configuration', '/atlas?config=config.json'],
    ])('should cancel loading %s without a trace', async (_, url) => {
      window.history.replaceState(window.history.state, '', url);
      const unhandled = jest.fn();
      process.on('unhandledRejection', unhandled);

      new URLOptionsManager(display, {}, view.signal).applyOptions();
      expect(window.fetch).toHaveBeenCalledTimes(1);
      expect(display.loadingManager.addLoadableItem).toHaveBeenCalledTimes(1);
      view.abort();
      await new Promise((resolve) => setTimeout(resolve));

      // The next view may be waiting for an item with the same ID
      expect(display.loadingManager.itemLoaded).not.toHaveBeenCalled();
      expect(display.infoLogger.add).not.toHaveBeenCalled();
      expect(window.fetch).toHaveBeenCalledTimes(1);
      expect(unhandled).not.toHaveBeenCalled();
      process.off('unhandledRejection', unhandled);
    });
  });

  describe('handleZipFileEvents', () => {
    /** Build a manager whose event display records what it is handed. */
    const setUpManager = () => {
      const parsePhoenixEvents = jest.fn();
      const infoLoggerAdd = jest.fn();
      const display: any = {
        parsePhoenixEvents,
        getInfoLogger: () => ({ add: infoLoggerAdd }),
        parseZipEventData: jest
          .fn()
          .mockImplementation(async (fileBuffer: File | ArrayBuffer) => {
            let filesWithData: { [fileName: string]: string };
            try {
              filesWithData = await readZipFile(fileBuffer);
            } catch (error) {
              infoLoggerAdd('Could not read zip file', 'Error');
              return;
            }

            const allEventsObject = {};
            Object.keys(filesWithData)
              .filter((fileName) => fileName.endsWith('.json'))
              .forEach((fileName) => {
                try {
                  Object.assign(
                    allEventsObject,
                    JSON.parse(filesWithData[fileName]),
                  );
                } catch (error) {
                  console.error(
                    `Could not parse ${fileName} - invalid JSON.`,
                    error,
                  );
                  infoLoggerAdd(`Could not parse ${fileName}`, 'Error');
                }
              });

            if (Object.keys(allEventsObject).length > 0) {
              parsePhoenixEvents(allEventsObject);
            }
          }),
      };
      window.fetch = jest.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
      }) as any;
      const manager: any = new URLOptionsManager(display, configuration);
      return { manager, parsePhoenixEvents, infoLoggerAdd };
    };

    it('should skip a malformed JSON entry and still load the valid ones', async () => {
      (readZipFile as jest.Mock).mockResolvedValue({
        'broken.json': '{ this is not valid json',
        'good.json': '{"validEvent": {"event number": 1}}',
      });
      const { manager, parsePhoenixEvents, infoLoggerAdd } = setUpManager();
      jest.spyOn(console, 'error').mockImplementation(() => {});

      await expect(
        manager.handleZipFileEvents('https://example.com/events.zip'),
      ).resolves.not.toThrow();

      expect(parsePhoenixEvents).toHaveBeenCalled();
      expect(parsePhoenixEvents.mock.calls[0][0]).toHaveProperty('validEvent');
      expect(infoLoggerAdd).toHaveBeenCalledWith(
        'Could not parse broken.json',
        'Error',
      );
    });
  });

  describe('handleJiveXMLEvent', () => {
    const jiveXML =
      '<?xml version="1.0"?><Event eventNumber="42" runNumber="7"></Event>';

    /** Build a manager for a configuration and record the parsed events. */
    const setUpManager = (config: Configuration, xml = jiveXML) => {
      const parsePhoenixEvents = jest.fn();
      const display: any = { parsePhoenixEvents };
      window.fetch = jest.fn().mockResolvedValue({
        status: 200,
        text: async () => xml,
      }) as any;
      jest.spyOn(console, 'log').mockImplementation(() => {});
      const manager: any = new URLOptionsManager(display, config);
      return { manager, parsePhoenixEvents };
    };

    it('should load a JiveXML file when the configured loader is not a JiveXMLLoader', async () => {
      const phoenixLoader = new PhoenixLoader();
      const config: Configuration = {
        ...configuration,
        eventDataLoader: phoenixLoader,
      };
      const { manager, parsePhoenixEvents } = setUpManager(config);

      await manager.handleJiveXMLEvent('https://example.com/event.xml');

      expect(parsePhoenixEvents).toHaveBeenCalledTimes(1);
      expect(parsePhoenixEvents.mock.calls[0][0]).toEqual({
        'event.xml': expect.objectContaining({
          eventNumber: '42',
          runNumber: '7',
        }),
      });
      // The experiment's own loader still builds the event
      expect(config.eventDataLoader).toBe(phoenixLoader);
    });

    it('should use a JiveXMLLoader when no loader is configured', async () => {
      const config: Configuration = { ...configuration };
      const { manager, parsePhoenixEvents } = setUpManager(config);

      await manager.handleJiveXMLEvent(
        'https://example.com/JiveXML_7_42.xml?v=1#top',
      );

      expect(config.eventDataLoader).toBeInstanceOf(JiveXMLLoader);
      expect(parsePhoenixEvents.mock.calls[0][0]).toEqual({
        'JiveXML_7_42.xml': expect.objectContaining({
          eventNumber: '42',
        }),
      });
    });

    it('should fall back to run/event metadata when the URL has no filename', async () => {
      const config: Configuration = { ...configuration };
      const { manager, parsePhoenixEvents } = setUpManager(config);

      await manager.handleJiveXMLEvent('https://example.com/');

      expect(parsePhoenixEvents.mock.calls[0][0]).toEqual({
        'Run 7 / Event 42': expect.objectContaining({
          eventNumber: '42',
          runNumber: '7',
        }),
      });
    });

    it('should reject a JiveXML file with no Event element', async () => {
      const config: Configuration = { ...configuration };
      const { manager, parsePhoenixEvents } = setUpManager(
        config,
        '<?xml version="1.0"?><Empty></Empty>',
      );

      await expect(
        manager.handleJiveXMLEvent('https://example.com/empty.xml'),
      ).rejects.toThrow('No event data found in the JiveXML file.');
      expect(parsePhoenixEvents).not.toHaveBeenCalled();
    });

    it('should keep using a configured JiveXMLLoader', async () => {
      const jiveXMLLoader = new JiveXMLLoader();
      const processSpy = jest.spyOn(jiveXMLLoader, 'process');
      const config: Configuration = {
        ...configuration,
        eventDataLoader: jiveXMLLoader,
      };
      const { manager } = setUpManager(config);

      await manager.handleJiveXMLEvent('https://example.com/event.xml');

      expect(processSpy).toHaveBeenCalledWith(jiveXML);
      expect(config.eventDataLoader).toBe(jiveXMLLoader);
    });
  });

  describe('applyEventOptions file type', () => {
    /** Build a manager for the given query string and stub the loaders. */
    const setUpManager = (query: string) => {
      const display: any = {
        getLoadingManager: () => ({
          addLoadableItem: jest.fn(),
          itemLoaded: jest.fn(),
          addLoadListenerWithCheck: jest.fn(),
        }),
        getInfoLogger: () => ({ add: jest.fn() }),
      };
      window.fetch = jest.fn() as any;
      const manager: any = new URLOptionsManager(display, configuration);
      manager.urlOptions = new URLSearchParams(query);
      for (const handler of [
        'handleJSONEvent',
        'handleJiveXMLEvent',
        'handleZipFileEvents',
      ]) {
        jest.spyOn(manager, handler).mockResolvedValue(undefined);
      }
      jest.spyOn(console, 'log').mockImplementation(() => {});
      return manager;
    };

    it.each(['events.zip', 'events.phnxzip'])(
      'should load a %s file from the URL without a type',
      (fileName) => {
        const manager = setUpManager(`?file=https://example.com/${fileName}`);

        manager.applyEventOptions('default.json', 'json');

        expect(manager.handleZipFileEvents).toHaveBeenCalledWith(
          `https://example.com/${fileName}`,
        );
        expect(manager.handleJSONEvent).not.toHaveBeenCalled();
      },
    );

    it.each(['events.zip?v=2&run=1', 'events.phnxzip#run'])(
      'infers the archive type without changing the URL for %s',
      (fileName) => {
        const url = `https://example.com/${fileName}`;
        const manager = setUpManager(`?file=${encodeURIComponent(url)}`);

        manager.applyEventOptions('default.json', 'json');

        expect(manager.handleZipFileEvents).toHaveBeenCalledWith(url);
        expect(manager.handleJSONEvent).not.toHaveBeenCalled();
      },
    );

    it('should still use the default event for a non-zip file without a type', () => {
      const manager = setUpManager('?file=https://example.com/events.json');

      manager.applyEventOptions('default.json', 'json');

      expect(manager.handleJSONEvent).toHaveBeenCalledWith('default.json');
      expect(manager.handleZipFileEvents).not.toHaveBeenCalled();
    });

    it('should use the type from the URL over the file extension', () => {
      const manager = setUpManager(
        '?file=https://example.com/events.zip&type=jivexml',
      );

      manager.applyEventOptions('default.json', 'json');

      expect(manager.handleJiveXMLEvent).toHaveBeenCalledWith(
        'https://example.com/events.zip',
      );
    });
  });

  describe('applyViewStateOption', () => {
    const originalUrl = window.location.href;
    const originalBlob = globalThis.Blob;
    const originalDecompressionStream = (globalThis as any).DecompressionStream;
    const originalResponse = (globalThis as any).Response;

    beforeAll(() => {
      // jsdom lacks Blob.prototype.stream, DecompressionStream, and Response.
      // Use Node's Web Streams implementation so decompression runs end-to-end.
      (globalThis as any).Blob = NodeBlob;
      (globalThis as any).DecompressionStream = NodeDecompressionStream;
      if (typeof (globalThis as any).Response === 'undefined') {
        (globalThis as any).Response = class {
          constructor(private stream: ReadableStream<Uint8Array>) {}
          async arrayBuffer(): Promise<ArrayBuffer> {
            const reader = this.stream.getReader();
            const chunks: Uint8Array[] = [];
            let total = 0;
            for (;;) {
              const { value, done } = await reader.read();
              if (done) break;
              chunks.push(value);
              total += value.byteLength;
            }
            const merged = new Uint8Array(total);
            let offset = 0;
            for (const chunk of chunks) {
              merged.set(chunk, offset);
              offset += chunk.byteLength;
            }
            return merged.buffer;
          }
        };
      }
    });

    afterAll(() => {
      (globalThis as any).Blob = originalBlob;
      (globalThis as any).DecompressionStream = originalDecompressionStream;
      (globalThis as any).Response = originalResponse;
    });

    afterEach(() => {
      window.history.replaceState(window.history.state, '', originalUrl);
      jest.useRealTimers();
      jest.restoreAllMocks();
    });

    const sampleState = {
      phoenixMenu: {
        Detector: {
          visible: false,
          children: {
            InnerDetector: { visible: false },
            Calorimeters: { visible: true },
          },
        },
      },
      eventDisplay: {
        cameraPosition: [100, 200, 300],
      },
    };

    const encodedStateWithPlus = (() => {
      const deflated = deflateSync(Buffer.from(JSON.stringify(sampleState)));
      const b64 = deflated.toString('base64');
      // Guarantee the test payload exercises the literal '+' regression.
      if (!b64.includes('+')) {
        throw new Error('Test payload Base64 must contain "+"');
      }
      return b64;
    })();

    async function applyStateFromUrl(url: string) {
      jest.useFakeTimers();
      window.history.replaceState(window.history.state, '', url);

      let resolveDone!: () => void;
      const done = new Promise<void>((resolve) => {
        resolveDone = resolve;
      });

      const loadStateSpy = jest
        .spyOn(StateManager.prototype, 'loadStateFromJSON')
        .mockImplementation(() => {
          resolveDone();
        });
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {
        resolveDone();
      });
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

      eventDisplay.getLoadingManager = jest.fn().mockReturnValue({
        addLoadListenerWithCheck: (onLoad: () => void) => onLoad(),
      });

      const manager: any = new URLOptionsManager(eventDisplay, configuration);
      manager.applyViewStateOption();
      jest.runOnlyPendingTimers();
      jest.useRealTimers();

      // Wait for async DecompressionStream pipeline to finish.
      await done;

      return { manager, loadStateSpy, errorSpy, logSpy };
    }

    it('should decode and restore state from a hash-routed URL containing literal "+"', async () => {
      expect(encodedStateWithPlus).toContain('+');

      const { loadStateSpy, errorSpy, logSpy } = await applyStateFromUrl(
        `/#/atlas?state=${encodedStateWithPlus}`,
      );

      expect(errorSpy).not.toHaveBeenCalled();
      expect(logSpy).toHaveBeenCalledWith('Applying view state from URL');
      expect(loadStateSpy).toHaveBeenCalledTimes(1);
      expect(loadStateSpy).toHaveBeenCalledWith(sampleState);
    });

    it('should decode and restore state from a query-string URL containing literal "+"', async () => {
      expect(encodedStateWithPlus).toContain('+');

      const { loadStateSpy, errorSpy, logSpy } = await applyStateFromUrl(
        `/atlas?state=${encodedStateWithPlus}`,
      );

      expect(errorSpy).not.toHaveBeenCalled();
      expect(logSpy).toHaveBeenCalledWith('Applying view state from URL');
      expect(loadStateSpy).toHaveBeenCalledTimes(1);
      expect(loadStateSpy).toHaveBeenCalledWith(sampleState);
    });

    it('should preserve standard URLSearchParams "+" decoding for non-Base64 parameters', async () => {
      const { manager, loadStateSpy, errorSpy } = await applyStateFromUrl(
        `/#/atlas?file=my+events.json&state=${encodedStateWithPlus}`,
      );

      expect(errorSpy).not.toHaveBeenCalled();
      expect(loadStateSpy).toHaveBeenCalledWith(sampleState);
      expect(manager.getURLOptions().get('file')).toBe('my events.json');
    });

    it('should not apply URL state if the view is aborted during decompression', async () => {
      const controller = new AbortController();
      window.history.replaceState(
        window.history.state,
        '',
        `/#/atlas?state=${encodedStateWithPlus}`,
      );
      jest.useFakeTimers();
      let startDecompression!: () => void;
      const decompressionStarted = new Promise<void>((resolve) => {
        startDecompression = resolve;
      });
      let continueDecompression!: () => void;
      const decompressionGate = new Promise<void>((resolve) => {
        continueDecompression = resolve;
      });
      let finishDecompression!: () => void;
      const decompressionFinished = new Promise<void>((resolve) => {
        finishDecompression = resolve;
      });
      const ResponseClass = (globalThis as any).Response;
      const originalArrayBuffer = ResponseClass.prototype.arrayBuffer;

      jest
        .spyOn(ResponseClass.prototype, 'arrayBuffer')
        .mockImplementation(async function (this: any) {
          startDecompression();
          await decompressionGate;

          const result = await originalArrayBuffer.call(this);
          finishDecompression();

          return result;
        });
      eventDisplay.getLoadingManager = jest.fn().mockReturnValue({
        addLoadListenerWithCheck: (onLoad: () => void) => onLoad(),
      });

      const loadStateSpy = jest.spyOn(
        StateManager.prototype,
        'loadStateFromJSON',
      );
      const manager: any = new URLOptionsManager(
        eventDisplay,
        configuration,
        controller.signal,
      );

      manager.applyViewStateOption();

      jest.runOnlyPendingTimers();

      await decompressionStarted;
      controller.abort();
      continueDecompression();

      await decompressionFinished;
      await Promise.resolve();
      await Promise.resolve();

      jest.useRealTimers();

      expect(loadStateSpy).not.toHaveBeenCalled();
    });
  });

  describe('loadConfig error handling', () => {
    it('catches failed config fetches, logs the error, and marks url_config loaded', async () => {
      const infoAdd = jest.fn();
      const itemLoaded = jest.fn();
      const errorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      jest.spyOn(console, 'log').mockImplementation(() => {});
      window.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: jest.fn(),
      }) as any;

      const display: any = {
        getLoadingManager: () => ({
          addLoadableItem: jest.fn(),
          itemLoaded,
          addLoadListenerWithCheck: jest.fn(),
        }),
        getInfoLogger: () => ({ add: infoAdd }),
        emit: jest.fn(),
      };
      const manager: any = new URLOptionsManager(display, { ...configuration });
      manager.urlOptions = new URLSearchParams(
        '?config=https://example.com/missing.json',
      );

      manager.applyEventOptions('', '');
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(infoAdd).toHaveBeenCalledWith(
        'Could not load the configuration file specified in URL.',
        'Error',
      );
      expect(errorSpy).toHaveBeenCalled();
      expect(display.emit).toHaveBeenCalledWith(
        LOAD_ERROR_EVENT,
        expect.objectContaining({ source: 'config' }),
      );
      expect(itemLoaded).toHaveBeenCalledWith('url_config');
    });
  });

  describe('HTTP response checks for JSON and zip event loading', () => {
    it('throws on non-ok response in handleJSONEvent', async () => {
      const parsePhoenixEvents = jest.fn();
      const json = jest.fn();
      window.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json,
      }) as any;
      const manager: any = new URLOptionsManager(
        { parsePhoenixEvents } as any,
        { ...configuration },
      );

      await expect(
        manager.handleJSONEvent('https://example.com/missing.json'),
      ).rejects.toThrow('404');
      expect(json).not.toHaveBeenCalled();
      expect(parsePhoenixEvents).not.toHaveBeenCalled();
    });

    it('throws on non-ok response in handleZipFileEvents', async () => {
      const parseZipEventData = jest.fn();
      const arrayBuffer = jest.fn();
      window.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        arrayBuffer,
      }) as any;
      const manager: any = new URLOptionsManager({ parseZipEventData } as any, {
        ...configuration,
      });

      await expect(
        manager.handleZipFileEvents('https://example.com/missing.zip'),
      ).rejects.toThrow('500');
      expect(arrayBuffer).not.toHaveBeenCalled();
      expect(parseZipEventData).not.toHaveBeenCalled();
    });
  });

  describe('load-error event', () => {
    const originalUrl = window.location.href;
    let display: any;
    let view: AbortController;

    /** Load the page at `url` and wait for what it loads to fail. */
    const loadPage = async (url: string, waitMs = 0) => {
      window.history.replaceState(window.history.state, '', url);
      new URLOptionsManager(display, {}, view.signal).applyOptions();
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    };

    beforeEach(() => {
      view = new AbortController();
      const prepareFromBase64 = jest
        .fn()
        .mockRejectedValue(new Error('The replay is not valid.'));
      display = {
        emit: jest.fn(),
        parsePhoenixEvents: jest.fn(),
        getInfoLogger: () => ({ add: jest.fn() }),
        getLoadingManager: () => ({
          addLoadableItem: jest.fn(),
          itemLoaded: jest.fn(),
          addLoadListenerWithCheck: (onLoad: () => void) => onLoad(),
        }),
        getSessionManager: () => ({ prepareFromBase64 }),
      };
      jest.spyOn(console, 'log').mockImplementation(() => {});
      jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      window.history.replaceState(window.history.state, '', originalUrl);
      jest.restoreAllMocks();
    });

    it.each([
      [
        'is not found',
        { ok: false, status: 404, statusText: 'Not Found' },
        'Bad response from server (404 Not Found)',
      ],
      [
        'is an HTML page',
        {
          ok: true,
          status: 200,
          text: async () => '<!DOCTYPE html><html>Log in</html>',
        },
        'The server sent an HTML page instead of a JSON file.',
      ],
      [
        'is truncated',
        { ok: true, status: 200, text: async () => '{"Event": {"Tracks"' },
        'The file is not valid JSON. It may be incomplete.',
      ],
    ])('should emit it when the event file %s', async (_, response, reason) => {
      window.fetch = jest.fn().mockResolvedValue(response);

      await loadPage('/atlas?file=https://example.com/events.json&type=json');

      expect(display.parsePhoenixEvents).not.toHaveBeenCalled();
      expect(display.emit).toHaveBeenCalledTimes(1);
      expect(display.emit).toHaveBeenCalledWith(LOAD_ERROR_EVENT, {
        source: 'event',
        url: 'https://example.com/events.json',
        reason,
      });
    });

    it('should emit it when the configuration cannot be loaded', async () => {
      window.fetch = jest
        .fn()
        .mockResolvedValue({ ok: false, status: 404, statusText: 'Not Found' });

      await loadPage('/atlas?config=https://example.com/config.json');

      expect(display.emit).toHaveBeenCalledWith(LOAD_ERROR_EVENT, {
        source: 'config',
        url: 'https://example.com/config.json',
        reason: 'Bad response from server (404 Not Found)',
      });
    });

    it('should emit it when the session replay file cannot be loaded', async () => {
      window.fetch = jest.fn().mockResolvedValue({ ok: false, status: 404 });

      await loadPage('/atlas?session=https://example.com/s.phnxreplay', 450);

      expect(display.emit).toHaveBeenCalledWith(LOAD_ERROR_EVENT, {
        source: 'session',
        url: 'https://example.com/s.phnxreplay',
        reason: 'Session fetch failed with status 404.',
      });
    });

    it('should emit it without a URL when the replay in the link is not valid', async () => {
      await loadPage('/atlas#replay=%2B%2F8%3D', 450);

      expect(display.emit).toHaveBeenCalledWith(LOAD_ERROR_EVENT, {
        source: 'session',
        url: null,
        reason: 'The replay is not valid.',
      });
    });

    it('should not emit it for a session replay which fails after the view is left', async () => {
      window.history.replaceState(
        window.history.state,
        '',
        '/atlas#replay=%2B%2F8%3D',
      );
      new URLOptionsManager(display, {}, view.signal).applyOptions();
      view.abort();
      await new Promise((resolve) => setTimeout(resolve, 450));

      expect(display.emit).not.toHaveBeenCalled();
    });
  });
});
