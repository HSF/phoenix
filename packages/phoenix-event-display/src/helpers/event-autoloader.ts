/**
 * Strategies for auto-loading events.
 *
 * - `apache-listing`: Polls an Apache/nginx directory index page, parses the
 *   file listing (compatible with https://root.cern.ch/js/files/ style), and
 *   loads the newest file it hasn't seen yet.
 * - `rest-endpoint`: Polls a REST endpoint that returns
 *   `{ url: string }` or `{ data: object }` pointing to the next event.
 * - `sse`: Connects to a Server-Sent Events endpoint. The server pushes
 *   `data: <json-string>` messages whenever a new event is available.
 */
export type AutoloadSource =
  | { type: 'apache-listing'; url: string; intervalMs?: number }
  | { type: 'rest-endpoint'; url: string; intervalMs?: number }
  | { type: 'sse'; url: string };

/** Options for configuring an {@link EventAutoloader}. */
export interface AutoloadOptions {
  /** Where to watch for new events and how to fetch them. */
  source: AutoloadSource;
  /** Called with the raw event data object when a new event arrives. */
  onEvent: (eventData: any) => void;
  /** Called when an error occurs. Does not stop the autoloader. */
  onError?: (err: Error) => void;
}

/**
 * Experiment-agnostic event autoloader.
 *
 * Watches a directory or endpoint for new event files and calls `onEvent`
 * whenever a new one arrives, leaving all rendering decisions to the caller.
 *
 * @example
 * ```ts
 * const autoloader = new EventAutoloader({
 *   source: { type: 'apache-listing', url: 'https://my-server/events/', intervalMs: 5000 },
 *   onEvent: (data) => eventDisplay.buildEventDataFromJSON(data),
 * });
 * autoloader.start();
 * // later:
 * autoloader.stop();
 * ```
 */
export class EventAutoloader {
  /** Options the autoloader was created with. */
  private options: AutoloadOptions;
  /** Timer for the next poll, or `null` when not polling. */
  private timerId: ReturnType<typeof setTimeout> | null = null;
  /** Open SSE connection, or `null` when not using an SSE source. */
  private eventSource: EventSource | null = null;
  /** URLs of event files that have already been loaded, so they are not loaded twice. */
  private seenFiles = new Set<string>();
  /** Whether the autoloader has been started and not yet stopped. */
  private running = false;
  /**
   * Incremented by {@link stop}, so a poll still in flight when the
   * autoloader is stopped (or restarted) can tell its results are stale.
   */
  private generation = 0;

  /**
   * Create an event autoloader. Call {@link start} to begin watching.
   * @param options Source to watch and callbacks for new events and errors.
   */
  constructor(options: AutoloadOptions) {
    this.options = options;
  }

  /** Start watching for new events. Safe to call multiple times. */
  start() {
    if (this.running) return;
    this.running = true;

    const { source } = this.options;

    if (source.type === 'sse') {
      this.startSSE(source.url);
    } else {
      this.poll(source.intervalMs ?? 5000);
    }
  }

  /** Stop watching. */
  stop() {
    this.running = false;
    this.generation++;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  /** Whether the autoloader is currently active. */
  get isRunning() {
    return this.running;
  }

  /** Polls the configured source once and reports any error through `onError`. */
  private async poll(intervalMs: number) {
    const { source } = this.options;
    const generation = this.generation;
    try {
      if (source.type === 'apache-listing') {
        await this.pollApacheListing(source.url, generation);
      } else if (source.type === 'rest-endpoint') {
        await this.pollRestEndpoint(source.url, generation);
      }
    } catch (err: any) {
      this.reportError(err, generation);
    } finally {
      // A stopped or restarted run must not schedule another poll.
      if (this.running && this.isCurrent(generation)) {
        this.timerId = setTimeout(() => this.poll(intervalMs), intervalMs);
      }
    }
  }

  /**
   * Whether work started in the given generation is still wanted, i.e. the
   * autoloader has not been stopped since.
   */
  private isCurrent(generation: number) {
    return generation === this.generation;
  }

  /** Emits event data, unless the autoloader was stopped since the poll began. */
  private emit(data: any, generation: number, fileUrl?: string) {
    if (!this.isCurrent(generation)) {
      // Not loaded after all, so a later start() can still load it.
      if (fileUrl) this.seenFiles.delete(fileUrl);
      return;
    }
    this.options.onEvent(data);
  }

  /** Reports an error, unless the autoloader was stopped since the poll began. */
  private reportError(err: any, generation: number) {
    if (!this.isCurrent(generation)) return;
    this.options.onError?.(err instanceof Error ? err : new Error(String(err)));
  }

  /**
   * Fetches an Apache/nginx directory listing page, extracts all linked
   * .json and .xml files, and loads any that haven't been seen yet.
   * Compatible with the JSROOT file listing format at root.cern.ch/js/files/.
   */
  private async pollApacheListing(url: string, generation: number) {
    const res = await fetch(url);
    if (!res.ok)
      throw new Error(`Directory listing fetch failed: ${res.status}`);
    const html = await res.text();

    const newFiles = this.parseApacheListing(html, res.url || url);

    for (const fileUrl of newFiles) {
      if (!this.isCurrent(generation)) return;
      if (this.seenFiles.has(fileUrl)) continue;
      this.seenFiles.add(fileUrl);

      try {
        await this.fetchAndEmit(fileUrl, generation);
      } catch (err: any) {
        // Log it, but let the loop continue to the next file!
        this.reportError(err, generation);
      }
    }
  }

  /**
   * Resolves a link href from a directory listing against the listing base URL,
   * supporting absolute, root-relative, and relative links.
   */
  private resolveListingHref(href: string, base: string): string {
    try {
      return new URL(href, base).href;
    } catch {
      return href.startsWith('http') || href.startsWith('/')
        ? href
        : base + href;
    }
  }

  /**
   * Parses an Apache/nginx autoindex HTML page and returns absolute URLs
   * for all .json and .xml files listed.
   */
  private parseApacheListing(html: string, baseUrl: string): string[] {
    const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
    const isEventLink = (href: string) => {
      const [filePath] = href.split(/[?#]/, 1);
      return /\.(json|xml)(\.zip)?$/i.test(filePath);
    };

    if (typeof DOMParser !== 'undefined') {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const anchors = Array.from(doc.querySelectorAll('a[href]'));

      return anchors
        .map((a) => (a as HTMLAnchorElement).getAttribute('href') ?? '')
        .filter(isEventLink)
        .map((href) => this.resolveListingHref(href, base));
    }

    const matches: string[] = [];
    const regex = /href=["']([^"']+)["']/gi;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(html)) !== null) {
      const href = match[1];
      if (isEventLink(href)) {
        matches.push(this.resolveListingHref(href, base));
      }
    }
    return matches;
  }

  /**
   * Polls a REST endpoint. Expects a response of:
   * - `{ url: string }` — fetches and emits the file at that URL
   * - `{ data: object }` — emits the data directly
   * - `{ events: object }` — emits the events object directly (Phoenix format)
   */
  private async pollRestEndpoint(url: string, generation: number) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`REST endpoint fetch failed: ${res.status}`);
    const json = await res.json();
    if (!this.isCurrent(generation)) return;

    if (json?.url) {
      const endpoint = res.url || new URL(url, globalThis.document?.baseURI);
      const fileUrl = new URL(json.url, endpoint).href;
      if (this.seenFiles.has(fileUrl)) return;
      this.seenFiles.add(fileUrl);
      await this.fetchAndEmit(fileUrl, generation);
    } else if (json?.data) {
      this.emit(json.data, generation);
    } else if (json?.events) {
      this.emit(json.events, generation);
    } else {
      // Treat the whole response as event data
      this.emit(json, generation);
    }
  }

  /** Fetches a .json or .xml(.zip) file and emits its parsed content. */
  private async fetchAndEmit(fileUrl: string, generation: number) {
    const res = await fetch(fileUrl);
    if (!res.ok)
      throw new Error(`Event file fetch failed (${fileUrl}): ${res.status}`);

    // Ignore the query and fragment only when detecting the file type.
    const filePath = fileUrl.split(/[?#]/, 1)[0].toLowerCase();
    const isZip = filePath.endsWith('.zip');
    const rawExt = filePath
      .replace(/\.zip$/, '')
      .split('.')
      .pop();

    let text: string;
    if (isZip) {
      const buf = await res.arrayBuffer();
      text = await this.unzip(buf, fileUrl);
    } else {
      text = await res.text();
    }

    if (rawExt === 'json') {
      this.emit(JSON.parse(text), generation, fileUrl);
    } else if (rawExt === 'xml') {
      // Emit raw XML string — caller's JiveXMLLoader handles parsing
      this.emit({ __jivexml__: text }, generation, fileUrl);
    }
  }

  /** Connects to an SSE endpoint and emits events as they arrive. */
  private startSSE(url: string) {
    this.eventSource = new EventSource(url);

    this.eventSource.onmessage = (event) => {
      let data: any;
      try {
        data = JSON.parse(event.data);
      } catch (err: any) {
        this.options.onError?.(new Error(`SSE parse error: ${err?.message}`));
        return;
      }

      try {
        this.options.onEvent(data);
      } catch (err: any) {
        this.options.onError?.(
          err instanceof Error ? err : new Error(String(err)),
        );
      }
    };

    this.eventSource.onerror = () => {
      this.options.onError?.(new Error('SSE connection error'));
    };
  }

  /**
   * Returns the contents of the first file in a zip archive.
   * @param buffer The zip archive.
   * @param fileUrl URL the archive was fetched from, for error messages.
   */
  private async unzip(buffer: ArrayBuffer, fileUrl: string): Promise<string> {
    // A zip archive is a container (headers, central directory) around its
    // compressed entries, so it has to be read with a zip library rather than
    // inflated as a whole with DecompressionStream.
    const JSZip = (await import('jszip')).default;
    const zip = await JSZip.loadAsync(buffer);
    // Skip folder entries, e.g. "events/" in an archive of "events/event.json"
    const firstFile = Object.values(zip.files).find((entry) => !entry.dir);
    if (!firstFile) {
      throw new Error(`Zip archive ${fileUrl} does not contain any file`);
    }
    return firstFile.async('string');
  }
}
