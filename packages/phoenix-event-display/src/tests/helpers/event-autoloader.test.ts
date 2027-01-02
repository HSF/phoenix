/**
 * @jest-environment jsdom
 */
import JSZip from 'jszip';
import { EventAutoloader } from '../../helpers/event-autoloader';

describe('EventAutoloader', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('should start and stop polling for rest-endpoint with direct data', async () => {
    const onEvent = jest.fn();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { Tracks: { t1: [] } } }),
    } as any);

    const autoloader = new EventAutoloader({
      source: {
        type: 'rest-endpoint',
        url: 'https://example.com/api/latest',
        intervalMs: 1000,
      },
      onEvent,
    });

    expect(autoloader.isRunning).toBe(false);
    autoloader.start();
    expect(autoloader.isRunning).toBe(true);

    // Wait for initial immediate poll
    await Promise.resolve();
    await Promise.resolve();

    expect(onEvent).toHaveBeenCalledWith({ Tracks: { t1: [] } });

    autoloader.stop();
    expect(autoloader.isRunning).toBe(false);
  });

  it.each([
    {
      url: 'https://example.com/event.json?v=2',
      resolvedUrl: 'https://example.com/event.json?v=2',
      body: '{"event":1}',
      expected: { event: 1 },
    },
    {
      url: '/events/event.xml#section',
      resolvedUrl: 'https://example.com/events/event.xml#section',
      body: '<Event/>',
      expected: { __jivexml__: '<Event/>' },
    },
    {
      url: 'event.json?name=other.xml#preview.zip',
      resolvedUrl:
        'https://example.com/api/event.json?name=other.xml#preview.zip',
      body: '{"event":2}',
      expected: { event: 2 },
    },
  ])(
    'uses the file path to detect the event type for $url',
    async ({ url, resolvedUrl, body, expected }) => {
      const onEvent = jest.fn();
      const onError = jest.fn();
      global.fetch = jest
        .fn()
        .mockResolvedValueOnce({ ok: true, json: async () => ({ url }) })
        .mockResolvedValueOnce({ ok: true, text: async () => body });

      const autoloader = new EventAutoloader({
        source: {
          type: 'rest-endpoint',
          url: 'https://example.com/api/latest',
        },
        onEvent,
        onError,
      });

      autoloader.start();
      await jest.advanceTimersByTimeAsync(0);
      autoloader.stop();

      expect(global.fetch).toHaveBeenNthCalledWith(2, resolvedUrl);
      expect(onError).not.toHaveBeenCalled();
      expect(onEvent).toHaveBeenCalledTimes(1);
      expect(onEvent).toHaveBeenCalledWith(expected);
    },
  );

  it('resolves relative REST links against the final response URL after a redirect', async () => {
    const onEvent = jest.fn();
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        url: 'https://stream.example.com/run/latest',
        json: async () => ({ url: './event.json' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        text: async () => '{"Event1":{}}',
      });
    global.fetch = fetchMock;
    const autoloader = new EventAutoloader({
      source: {
        type: 'rest-endpoint',
        url: 'https://example.com/api/latest',
      },
      onEvent,
    });

    autoloader.start();
    await jest.advanceTimersByTimeAsync(0);
    autoloader.stop();

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://stream.example.com/run/event.json',
    );
    expect(onEvent).toHaveBeenCalledWith({ Event1: {} });
  });

  it('resolves event links against the redirected Apache directory', async () => {
    const onEvent = jest.fn();
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        url: 'https://example.com/run/42/',
        text: async () => '<a href="event.json">Event</a>',
      })
      .mockResolvedValueOnce({ ok: true, text: async () => '{"event":42}' });
    const loader = new EventAutoloader({
      source: { type: 'apache-listing', url: 'https://example.com/latest/' },
      onEvent,
    });
    loader.start();
    await jest.advanceTimersByTimeAsync(0);
    loader.stop();
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      'https://example.com/run/42/event.json',
    );
    expect(onEvent).toHaveBeenCalledWith({ event: 42 });
  });

  it('detects mixed-case event extensions without changing the URL', async () => {
    const onEvent = jest.fn();
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        text: async () =>
          '<a href="Run.JSON">Event</a><a href="Hits.Xml">Hits</a>',
      })
      .mockResolvedValueOnce({ ok: true, text: async () => '{"event":42}' })
      .mockResolvedValueOnce({ ok: true, text: async () => '<Event/>' });
    const loader = new EventAutoloader({
      source: { type: 'apache-listing', url: 'https://example.com/Data/' },
      onEvent,
    });
    loader.start();
    await jest.advanceTimersByTimeAsync(0);
    loader.stop();
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      'https://example.com/Data/Run.JSON',
    );
    expect(onEvent).toHaveBeenNthCalledWith(1, { event: 42 });
    expect(onEvent).toHaveBeenNthCalledWith(2, { __jivexml__: '<Event/>' });
  });

  it('should parse apache-listing HTML and fetch unseen .json and .xml files', async () => {
    const onEvent = jest.fn();
    const listingHtml = `
      <html><body>
        <a href="event1.json">event1.json</a>
        <a href="event2.xml">event2.xml</a>
        <a href="readme.txt">readme.txt</a>
      </body></html>
    `;

    global.fetch = jest.fn().mockImplementation(async (url: string) => {
      if (url === 'https://example.com/events/') {
        return { ok: true, text: async () => listingHtml };
      }
      if (url === 'https://example.com/events/event1.json') {
        return {
          ok: true,
          text: async () => JSON.stringify({ event: 1 }),
        };
      }
      if (url === 'https://example.com/events/event2.xml') {
        return {
          ok: true,
          text: async () => '<Event>2</Event>',
        };
      }
      return { ok: false, status: 404 };
    });

    const autoloader = new EventAutoloader({
      source: {
        type: 'apache-listing',
        url: 'https://example.com/events/',
        intervalMs: 5000,
      },
      onEvent,
    });

    await (autoloader as any).poll();

    expect(onEvent).toHaveBeenCalledTimes(2);
    expect(onEvent).toHaveBeenNthCalledWith(1, { event: 1 });
    expect(onEvent).toHaveBeenNthCalledWith(2, {
      __jivexml__: '<Event>2</Event>',
    });

    // Polling again with the same listing should not re-emit already seen files
    onEvent.mockClear();
    await (autoloader as any).poll();
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('should invoke onError without stopping when a fetch fails', async () => {
    const onEvent = jest.fn();
    const onError = jest.fn();
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
    } as any);

    const autoloader = new EventAutoloader({
      source: {
        type: 'rest-endpoint',
        url: 'https://example.com/api/latest',
      },
      onEvent,
      onError,
    });

    await (autoloader as any).poll();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0].message).toContain('503');
  });

  it('should resolve apache-listing event links with query strings and fragments in both parsers', async () => {
    const listingHtml = `
      <html><body>
        <a href="/events/root-rel.json?version=2">root-rel.json</a>
        <a href="bare.json">bare.json</a>
        <a href="https://cdn.example.com/abs.xml#latest">abs.xml</a>
        <a href="download?name=event.json">download</a>
      </body></html>
    `;

    const runWithListing = async () => {
      const requested: string[] = [];
      const onEvent = jest.fn();
      global.fetch = jest.fn().mockImplementation(async (url: string) => {
        requested.push(url);
        if (url === 'https://example.com/events/') {
          return { ok: true, text: async () => listingHtml };
        }
        const [filePath] = url.split(/[?#]/, 1);
        if (filePath.endsWith('.json')) {
          return { ok: true, text: async () => JSON.stringify({ url }) };
        }
        if (filePath.endsWith('.xml')) {
          return { ok: true, text: async () => '<Event/>' };
        }
        return { ok: false, status: 404 };
      });

      const autoloader = new EventAutoloader({
        source: {
          type: 'apache-listing',
          url: 'https://example.com/events/',
        },
        onEvent,
      });

      await (autoloader as any).poll();
      return { requested, onEvent };
    };

    const domResult = await runWithListing();
    expect(domResult.requested).toEqual([
      'https://example.com/events/',
      'https://example.com/events/root-rel.json?version=2',
      'https://example.com/events/bare.json',
      'https://cdn.example.com/abs.xml#latest',
    ]);
    expect(domResult.onEvent).toHaveBeenCalledTimes(3);

    const originalDOMParser = global.DOMParser;
    try {
      (global as any).DOMParser = undefined;
      const regexResult = await runWithListing();
      expect(regexResult.requested).toEqual([
        'https://example.com/events/',
        'https://example.com/events/root-rel.json?version=2',
        'https://example.com/events/bare.json',
        'https://cdn.example.com/abs.xml#latest',
      ]);
      expect(regexResult.onEvent).toHaveBeenCalledTimes(3);
    } finally {
      global.DOMParser = originalDOMParser;
    }
  });

  it('should not emit an event from a poll still in flight when stopped', async () => {
    const onEvent = jest.fn();
    let respond: (value: any) => void = () => {};
    global.fetch = jest.fn().mockReturnValue(
      new Promise((resolve) => {
        respond = resolve;
      }),
    );

    const autoloader = new EventAutoloader({
      source: { type: 'rest-endpoint', url: 'https://example.com/api/latest' },
      onEvent,
    });

    autoloader.start();
    autoloader.stop();

    // The request made before stop() completes afterwards
    respond({ ok: true, json: async () => ({ data: { event: 1 } }) });
    await jest.runAllTimersAsync();

    expect(onEvent).not.toHaveBeenCalled();
  });

  it('should not fetch or emit the remaining listed files once stopped', async () => {
    const onEvent = jest.fn();
    const listingHtml = `
      <a href="event1.json">event1.json</a>
      <a href="event2.json">event2.json</a>
    `;

    global.fetch = jest.fn().mockImplementation(async (url: string) => {
      if (url === 'https://example.com/events/') {
        return { ok: true, text: async () => listingHtml };
      }
      return { ok: true, text: async () => JSON.stringify({ url }) };
    });

    const autoloader = new EventAutoloader({
      source: { type: 'apache-listing', url: 'https://example.com/events/' },
      onEvent: (data) => {
        onEvent(data);
        // e.g. the user switches to another source after the first event
        autoloader.stop();
      },
    });

    autoloader.start();
    await jest.runAllTimersAsync();

    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(global.fetch).not.toHaveBeenCalledWith(
      'https://example.com/events/event2.json',
    );
  });

  it.each([
    { data: { stale: true } },
    { url: 'https://example.com/stale.json' },
  ])('should ignore %j without rescheduling after a restart', async (stale) => {
    const onEvent = jest.fn();
    const responses: ((value: any) => void)[] = [];
    global.fetch = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          responses.push(resolve);
        }),
    );

    const autoloader = new EventAutoloader({
      source: {
        type: 'rest-endpoint',
        url: 'https://example.com/api/latest',
        intervalMs: 1000,
      },
      onEvent,
    });

    autoloader.start();
    autoloader.stop();
    autoloader.start();

    responses[0]({ ok: true, json: async () => stale });
    await jest.advanceTimersByTimeAsync(5000);
    expect(onEvent).not.toHaveBeenCalled();
    expect(global.fetch).toHaveBeenCalledTimes(2);

    responses[1]({ ok: true, json: async () => ({ data: { fresh: true } }) });
    await jest.advanceTimersByTimeAsync(0);
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({ fresh: true });

    await jest.advanceTimersByTimeAsync(1000);
    expect(global.fetch).toHaveBeenCalledTimes(3);

    autoloader.stop();
    await jest.advanceTimersByTimeAsync(5000);
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it('should load a file again after a restart if stopped while fetching it', async () => {
    const onEvent = jest.fn();
    let respondToFile: (value: any) => void = () => {};
    global.fetch = jest.fn().mockImplementation((url: string) => {
      if (url === 'https://example.com/events/') {
        return Promise.resolve({
          ok: true,
          text: async () => '<a href="event1.json">event1.json</a>',
        });
      }
      return new Promise((resolve) => {
        respondToFile = resolve;
      });
    });

    const autoloader = new EventAutoloader({
      source: { type: 'apache-listing', url: 'https://example.com/events/' },
      onEvent,
    });

    autoloader.start();
    await jest.advanceTimersByTimeAsync(0);
    autoloader.stop();
    respondToFile({ ok: true, text: async () => '{"event":1}' });
    await jest.advanceTimersByTimeAsync(0);
    expect(onEvent).not.toHaveBeenCalled();

    autoloader.start();
    await jest.advanceTimersByTimeAsync(0);
    respondToFile({ ok: true, text: async () => '{"event":1}' });
    await jest.advanceTimersByTimeAsync(0);
    expect(onEvent).toHaveBeenCalledWith({ event: 1 });
    autoloader.stop();
  });

  it('should not schedule overlapping polls while a slow response is in flight', async () => {
    const onEvent = jest.fn();
    const responses: ((value: any) => void)[] = [];
    global.fetch = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          responses.push(resolve);
        }),
    );

    const autoloader = new EventAutoloader({
      source: {
        type: 'rest-endpoint',
        url: 'https://example.com/api/latest',
        intervalMs: 1000,
      },
      onEvent,
    });

    autoloader.start();
    await jest.advanceTimersByTimeAsync(5000);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    responses[0]({ ok: true, json: async () => ({ data: { id: 1 } }) });
    await jest.advanceTimersByTimeAsync(0);
    expect(onEvent).toHaveBeenCalledWith({ id: 1 });

    await jest.advanceTimersByTimeAsync(999);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(1);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    autoloader.stop();
  });

  it('should continue scheduling polls after a failed poll', async () => {
    const onEvent = jest.fn();
    const onError = jest.fn();
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { id: 2 } }),
      });

    const autoloader = new EventAutoloader({
      source: {
        type: 'rest-endpoint',
        url: 'https://example.com/api/latest',
        intervalMs: 1000,
      },
      onEvent,
      onError,
    });

    autoloader.start();
    await jest.advanceTimersByTimeAsync(0);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0].message).toContain('503');

    await jest.advanceTimersByTimeAsync(1000);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(onEvent).toHaveBeenCalledWith({ id: 2 });
    autoloader.stop();
  });

  describe('zipped event files', () => {
    // JSZip schedules its work with timers
    beforeEach(() => {
      jest.useRealTimers();
    });

    /** Autoloader for a listing with a single `event.json.zip` file. */
    const setUpZipListing = (zipData: ArrayBuffer) => {
      const onEvent = jest.fn();
      const onError = jest.fn();
      global.fetch = jest.fn().mockImplementation(async (url: string) => {
        if (url === 'https://example.com/events/') {
          return {
            ok: true,
            text: async () => '<a href="event.json.zip">event.json.zip</a>',
          };
        }
        return { ok: true, arrayBuffer: async () => zipData };
      });
      const autoloader = new EventAutoloader({
        source: { type: 'apache-listing', url: 'https://example.com/events/' },
        onEvent,
        onError,
      });
      return { autoloader, onEvent, onError };
    };

    it('should load a zipped event file', async () => {
      const zip = new JSZip();
      zip.file('event.json', JSON.stringify({ event: 1 }));
      const { autoloader, onEvent, onError } = setUpZipListing(
        await zip.generateAsync({ type: 'arraybuffer' }),
      );

      await (autoloader as any).poll();

      expect(onError).not.toHaveBeenCalled();
      expect(onEvent).toHaveBeenCalledWith({ event: 1 });
    });

    it('should load a zipped event file stored in a folder', async () => {
      // e.g. created with `zip -r event.json.zip events/`, where the folder
      // is the first entry of the archive
      const zip = new JSZip();
      zip.folder('events')!.file('event.json', JSON.stringify({ event: 1 }));
      const { autoloader, onEvent, onError } = setUpZipListing(
        await zip.generateAsync({ type: 'arraybuffer' }),
      );

      await (autoloader as any).poll();

      expect(onError).not.toHaveBeenCalled();
      expect(onEvent).toHaveBeenCalledWith({ event: 1 });
    });

    it('should report an archive without any file as an error', async () => {
      const zip = new JSZip();
      zip.folder('events');
      const { autoloader, onEvent, onError } = setUpZipListing(
        await zip.generateAsync({ type: 'arraybuffer' }),
      );

      await (autoloader as any).poll();

      expect(onEvent).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0].message).toContain('event.json.zip');
    });
  });

  describe('SSE', () => {
    const originalEventSource = global.EventSource;
    let stream: { onmessage: ((event: any) => void) | null; close: jest.Mock };

    beforeEach(() => {
      stream = { onmessage: null, close: jest.fn() };
      global.EventSource = jest.fn().mockImplementation(() => stream) as any;
    });

    afterEach(() => {
      global.EventSource = originalEventSource;
    });

    it('should report invalid JSON as an SSE parse error without calling onEvent', () => {
      const onEvent = jest.fn();
      const onError = jest.fn();
      const autoloader = new EventAutoloader({
        source: { type: 'sse', url: 'https://example.com/events' },
        onEvent,
        onError,
      });

      autoloader.start();
      stream.onmessage?.({ data: '{invalid json' });
      autoloader.stop();

      expect(onEvent).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0].message).toMatch(/^SSE parse error: /);
    });

    it('should preserve the original error when onEvent throws on valid JSON', () => {
      const callbackError = new Error('renderer failed');
      const onEvent = jest.fn().mockImplementation(() => {
        throw callbackError;
      });
      const onError = jest.fn();
      const autoloader = new EventAutoloader({
        source: { type: 'sse', url: 'https://example.com/events' },
        onEvent,
        onError,
      });

      autoloader.start();
      stream.onmessage?.({ data: '{"event":1}' });
      autoloader.stop();

      expect(onEvent).toHaveBeenCalledWith({ event: 1 });
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0]).toBe(callbackError);
    });
  });
});
