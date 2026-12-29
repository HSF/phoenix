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
      body: '{"event":1}',
      expected: { event: 1 },
    },
    {
      url: '/events/event.xml#section',
      body: '<Event/>',
      expected: { __jivexml__: '<Event/>' },
    },
    {
      url: 'event.json?name=other.xml#preview.zip',
      body: '{"event":2}',
      expected: { event: 2 },
    },
  ])(
    'uses the file path to detect the event type for $url',
    async ({ url, body, expected }) => {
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

      expect(global.fetch).toHaveBeenNthCalledWith(2, url);
      expect(onError).not.toHaveBeenCalled();
      expect(onEvent).toHaveBeenCalledTimes(1);
      expect(onEvent).toHaveBeenCalledWith(expected);
    },
  );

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

  it('should not emit events from a poll started before a restart', async () => {
    const onEvent = jest.fn();
    const responses: ((value: any) => void)[] = [];
    global.fetch = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          responses.push(resolve);
        }),
    );

    const autoloader = new EventAutoloader({
      source: { type: 'rest-endpoint', url: 'https://example.com/api/latest' },
      onEvent,
    });

    autoloader.start();
    autoloader.stop();
    autoloader.start();

    // The stale request from the first start() completes after the restart
    responses[0]({ ok: true, json: async () => ({ data: { stale: true } }) });
    responses[1]({ ok: true, json: async () => ({ data: { fresh: true } }) });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({ fresh: true });
    autoloader.stop();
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

  it('should ignore a stale overlapping REST response that resolves after a newer event', async () => {
    const onEvent = jest.fn();
    const responses: ((value: any) => void)[] = [];
    global.fetch = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          responses.push(resolve);
        }),
    );

    const autoloader = new EventAutoloader({
      source: { type: 'rest-endpoint', url: 'https://example.com/api/latest' },
      onEvent,
    });

    const firstPoll = (autoloader as any).poll();
    const secondPoll = (autoloader as any).poll();

    responses[1]({ ok: true, json: async () => ({ data: { id: 2 } }) });
    await secondPoll;
    responses[0]({ ok: true, json: async () => ({ data: { id: 1 } }) });
    await firstPoll;

    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({ id: 2 });
  });

  it('should not report an error from a stale overlapping poll after a newer event', async () => {
    const onEvent = jest.fn();
    const onError = jest.fn();
    const responses: ((value: any) => void)[] = [];
    global.fetch = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          responses.push(resolve);
        }),
    );

    const autoloader = new EventAutoloader({
      source: { type: 'rest-endpoint', url: 'https://example.com/api/latest' },
      onEvent,
      onError,
    });

    const firstPoll = (autoloader as any).poll();
    const secondPoll = (autoloader as any).poll();

    responses[1]({ ok: true, json: async () => ({ data: { id: 2 } }) });
    await secondPoll;
    responses[0]({ ok: false, status: 503 });
    await firstPoll;

    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({ id: 2 });
    expect(onError).not.toHaveBeenCalled();
  });

  it('should not fetch a file for a stale overlapping REST url response', async () => {
    const onEvent = jest.fn();
    const responses: ((value: any) => void)[] = [];
    global.fetch = jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          responses.push(resolve);
        }),
    );

    const autoloader = new EventAutoloader({
      source: { type: 'rest-endpoint', url: 'https://example.com/api/latest' },
      onEvent,
    });

    const firstPoll = (autoloader as any).poll();
    const secondPoll = (autoloader as any).poll();

    responses[1]({ ok: true, json: async () => ({ data: { id: 2 } }) });
    await secondPoll;
    responses[0]({
      ok: true,
      json: async () => ({ url: 'https://example.com/event1.json' }),
    });
    await firstPoll;

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({ id: 2 });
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

  it('should not emit or reschedule from an in-flight poll after stop and restart', async () => {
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

    responses[0]({ ok: true, json: async () => ({ data: { stale: true } }) });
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
});
