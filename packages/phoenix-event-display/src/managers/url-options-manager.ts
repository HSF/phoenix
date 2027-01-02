import { JiveXMLLoader } from '../loaders/jivexml-loader';
import { PhoenixLoader } from '../loaders/phoenix-loader';
import type { Configuration } from '../lib/types/configuration';
import { EventDisplay } from '../event-display';
import { StateManager } from './state-manager';
import { readZipFile } from '../helpers/zip';
import { MAX_REMOTE_SESSION_BYTES } from './session-manager';

/**
 * Event name emitted on the Phoenix bus when a file given at page load cannot
 * be loaded. If nobody listens yet, the last one is kept for the first listener.
 */
export const LOAD_ERROR_EVENT = 'load-error';

/**
 * Payload of the {@link LOAD_ERROR_EVENT} event.
 */
export interface LoadErrorEvent {
  /** What could not be loaded: the event file, the configuration or the session replay. */
  source: 'event' | 'config' | 'session';
  /** URL of the file, or `null` for a session replay carried in the link itself. */
  url: string | null;
  /** Why it could not be loaded, in words a user can read. */
  reason: string;
}

/**
 * Model for Phoenix URL options.
 */
export const phoenixURLOptions = {
  file: '',
  type: '',
  /** Key of the event to show from a file holding several events. */
  event: '',
  config: '',
  state: '',
  hideWidgets: false,
  embed: false,
  /** Inline base64-deflate session replay payload (#883). */
  replay: '',
  /** Remote URL pointing at a `.phnxreplay` JSON file (#883). */
  session: '',
  /** Show the user interface of VR and AR in the normal view, to try it out. */
  xrPreview: false,
  /** Start the user interface of VR and AR in kiosk mode, with only a few buttons on the ground. */
  xrKiosk: false,
};

/**
 * A manager for managing options given through URL.
 */
export class URLOptionsManager {
  /** Variable containing all URL search parameters. */
  private urlOptions: URLSearchParams;
  /** Inline replay carried in the fragment, if present. */
  private readonly fragmentReplay: string | null;

  /**
   * Constructor for the URL options manager.
   * @param eventDisplay The Phoenix event display.
   * @param configuration Configuration of the event display.
   * @param signal Aborted when the view is left. The event display is then
   * used for the next view, so nothing may be applied to it any more.
   */
  constructor(
    private eventDisplay: EventDisplay,
    private configuration: Configuration,
    private signal: AbortSignal = new AbortController().signal,
  ) {
    const { search, hash } = window.location;
    this.urlOptions = new URLSearchParams(search);

    let fragment = hash.slice(1);
    if (fragment.startsWith('/')) {
      // Hash-routed links put their options after the route: /#/atlas?file=...
      const route = fragment.split('#', 1)[0];
      const queryStart = route.indexOf('?');
      fragment = queryStart < 0 ? '' : route.slice(queryStart + 1);
      new URLSearchParams(fragment).forEach((value, key) => {
        this.urlOptions.append(key, value);
      });
    }

    // Angular can serialize an escaped Base64 '+' as a literal '+' in a fragment.
    // Protect it from the form-style space conversion in URLSearchParams.
    this.fragmentReplay = new URLSearchParams(
      fragment.replace(/\+/g, '%2B'),
    ).get('replay');
  }

  /**
   * Initialize and apply all URL options on page load.
   */
  public applyOptions() {
    // Initialize event with data from URL if there is any
    this.applyEventOptions(
      this.configuration.defaultEventFile?.eventFile,
      this.configuration.defaultEventFile?.eventType,
    );
    this.applyHideWidgetsOptions();
    this.applyEmbedOption();
    this.applySessionReplayOption();
    this.applyXRPreviewOption();
  }

  /**
   * Show the user interface of VR and AR in the normal view if asked for
   * through the URL.
   */
  public applyXRPreviewOption() {
    if (this.urlOptions.get('xrKiosk') === 'true') {
      this.eventDisplay.getXRUIManager().setKiosk(true);
    }
    if (this.urlOptions.get('xrPreview') === 'true') {
      this.eventDisplay.setXRUIPreview(true);
    }
  }

  /**
   * Initialize the event display with event data and configuration from URL.
   * (Only JiveXML and JSON)
   * @param defaultEventPath Default event path to fallback to if none in URL.
   * @param defaultEventType Default event type to fallback to if none in URL.
   */
  public applyEventOptions(
    defaultEventPath: string = '',
    defaultEventType: string = '',
  ) {
    if (!('fetch' in window)) {
      return;
    }

    let file: string, type: string;

    const isZipFile = (path: string) => {
      const [filePath] = path.split(/[?#]/, 1);
      return filePath.endsWith('.zip') || filePath.endsWith('.phnxzip');
    };
    const urlFile = this.urlOptions.get('file') ?? '';
    // The type of a zip archive is known from its extension, so it is optional
    const urlType =
      this.urlOptions.get('type')?.toLowerCase() ||
      (isZipFile(urlFile) ? 'zip' : '');

    if ((!urlFile && urlType) || (urlFile && !urlType)) {
      console.log(
        'WARNING - if you set one of type or file, then you need to set both!',
      );
      console.log('WARNING - reverting to defaults!');
    }

    if (!urlFile || !urlType) {
      file = defaultEventPath;
      type = defaultEventType;
    } else {
      file = urlFile;
      type = urlType;
      console.log(
        'Default file(',
        defaultEventPath,
        ') was overridden by URL options to: ',
        file,
      );
    }

    if (!type && isZipFile(file)) {
      type = 'zip';
    }

    console.log('Try to load event file: ', file, 'of type', type);
    // Try to load config from URL
    const loadConfig = () => {
      if (this.urlOptions.get('config')) {
        this.eventDisplay.getLoadingManager().addLoadableItem('url_config');
        fetch(this.urlOptions.get('config') ?? '', { signal: this.signal })
          .then((res) => {
            if (!res.ok) {
              throw new Error(
                `Bad response from server (${res.status} ${res.statusText})`,
              );
            }
            return this.readJSON(res);
          })
          .then((jsonState) => {
            console.log(
              'Applying configuration ',
              this.urlOptions.get('config'),
              '  from urlOptions',
            );
            const stateManager = new StateManager();
            stateManager.loadStateFromJSON(jsonState);
          })
          .catch((error) => {
            if (this.signal.aborted) return;
            this.eventDisplay
              .getInfoLogger()
              .add(
                'Could not load the configuration file specified in URL.',
                'Error',
              );
            console.error(
              'Could not load the configuration file specified in URL.',
              error,
            );
            this.reportLoadError(
              'config',
              this.urlOptions.get('config'),
              error,
            );
          })
          .finally(() => {
            if (this.signal.aborted) return;
            this.eventDisplay.getLoadingManager().itemLoaded('url_config');
            this.applyViewStateOption();
          });
      } else {
        this.applyViewStateOption();
      }
    };

    const processEventFile = (fileURL: string) => {
      if (type === 'jivexml') {
        console.log('Opening JiveXML');
        return this.handleJiveXMLEvent(fileURL);
      } else if (type === 'zip') {
        console.log('Opening zip file');
        return this.handleZipFileEvents(fileURL);
      } else {
        return this.handleJSONEvent(fileURL);
      }
    };

    // Load event file from URL
    if (file && type) {
      this.eventDisplay.getLoadingManager().addLoadableItem('url_event');
      processEventFile(file)
        .catch((error) => {
          if (this.signal.aborted) return;
          this.eventDisplay
            .getInfoLogger()
            .add('Could not load the file specified in URL.', 'Error');
          console.error('Could not load the file specified in URL.', error);
          this.reportLoadError('event', file, error);
        })
        .finally(() => {
          if (this.signal.aborted) return;
          // Load config from URL after loading the event
          loadConfig();
          this.eventDisplay.getLoadingManager().itemLoaded('url_event');
        });
    } else {
      loadConfig();
    }
  }

  /**
   * Handle JiveXML event from file URL.
   * @param fileURL URL to the XML file.
   * @returns An empty promise. ;(
   */
  private async handleJiveXMLEvent(fileURL: string) {
    const fileData = await (
      await fetch(fileURL, { signal: this.signal }).then((response) => {
        if (response.status >= 400 && response.status < 600) {
          throw new Error('Bad response from server');
        }
        return response;
      })
    ).text();
    // Only a JiveXMLLoader can parse the XML. With another loader (e.g. a
    // PhoenixLoader), parse it with a new one and let the configured loader
    // build the event, as for a zip file.
    let loader: JiveXMLLoader;
    if (this.configuration.eventDataLoader instanceof JiveXMLLoader) {
      loader = this.configuration.eventDataLoader;
    } else {
      loader = new JiveXMLLoader();
      if (!this.configuration.eventDataLoader) {
        this.configuration.eventDataLoader = loader;
      }
    }
    loader.process(fileData);
    const eventData = loader.getEventData();
    if (!eventData) {
      throw new Error('No event data found in the JiveXML file.');
    }
    const eventKey = this.getJiveXMLEventKey(fileURL, eventData);
    this.eventDisplay.parsePhoenixEvents({ [eventKey]: eventData });
  }

  /**
   * Derive a key for a single JiveXML event loaded from a URL, matching the
   * filename keys used when JiveXML files are loaded from a zip archive.
   * @param fileURL URL to the XML file.
   * @param eventData Parsed event data used as a fallback if the URL has no filename.
   * @returns Non-empty event key.
   */
  private getJiveXMLEventKey(
    fileURL: string,
    eventData: { runNumber?: string | number; eventNumber?: string | number },
  ): string {
    const [filePath] = fileURL.split(/[?#]/, 1);
    const fileName = filePath.split('/').pop();
    if (fileName) {
      return fileName;
    }
    if (eventData.runNumber != null && eventData.eventNumber != null) {
      return `Run ${eventData.runNumber} / Event ${eventData.eventNumber}`;
    }
    if (eventData.eventNumber != null) {
      return `Event ${eventData.eventNumber}`;
    }
    return 'JiveXML Event';
  }

  /**
   * Handle JSON event from file URL.
   * @param fileURL URL to the JSON file.
   * @returns An empty promise. ;(
   */
  private async handleJSONEvent(fileURL: string) {
    const response = await fetch(fileURL, { signal: this.signal });
    if (!response.ok) {
      throw new Error(
        `Bad response from server (${response.status} ${response.statusText})`,
      );
    }
    const fileData = await this.readJSON(response);
    this.configuration.eventDataLoader = new PhoenixLoader();
    this.eventDisplay.parsePhoenixEvents(
      fileData,
      this.urlOptions.get('event') ?? undefined,
    );
  }

  /**
   * Handle zip containing event data files.
   * @param fileURL URL to the zip file.
   * @returns An empty promise. ;(
   */
  private async handleZipFileEvents(fileURL: string) {
    const response = await fetch(fileURL, { signal: this.signal });
    if (!response.ok) {
      throw new Error(
        `Bad response from server (${response.status} ${response.statusText})`,
      );
    }
    const fileBuffer = await response.arrayBuffer();
    await this.eventDisplay.parseZipEventData(
      fileBuffer,
      this.urlOptions.get('event') ?? undefined,
    );
  }

  /**
   * Read a response as JSON. A file which was found but is not JSON, such as
   * a login page or a truncated download, fails with an error that says so.
   * @param response Response of the server with the file.
   * @returns The parsed JSON.
   */
  private async readJSON(response: Response): Promise<any> {
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(
        /^\s*</.test(text)
          ? 'The server sent an HTML page instead of a JSON file.'
          : 'The file is not valid JSON. It may be incomplete.',
      );
    }
  }

  /**
   * Tell the listeners of the event bus that a file given at page load
   * could not be loaded.
   * @param source What could not be loaded.
   * @param url URL of the file, or `null` if there is none.
   * @param error The error which stopped the loading.
   */
  private reportLoadError(
    source: LoadErrorEvent['source'],
    url: string | null,
    error: unknown,
  ) {
    const loadError: LoadErrorEvent = {
      source,
      url,
      reason: error instanceof Error ? error.message : String(error),
    };
    this.eventDisplay.emit(LOAD_ERROR_EVENT, loadError);
  }

  /**
   * Apply view state from the URL's "state" parameter.
   * Decodes a Base64-encoded JSON state and restores camera, clipping, and menu visibility.
   * Uses a load listener to ensure state applies after all other initialization completes.
   */
  private applyViewStateOption() {
    const stateParam = this.urlOptions.get('state');
    if (!stateParam) {
      return;
    }

    const applyState = async () => {
      try {
        // URLSearchParams decodes literal '+' in query strings and Angular
        // hash-routed fragments into spaces; restore '+' before Base64 decoding.
        const normalizedState = stateParam.replace(/ /g, '+');
        const binary = atob(normalizedState);
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        // Decompress the deflate-compressed state
        const stream = new Blob([bytes])
          .stream()
          .pipeThrough(new DecompressionStream('deflate'));
        const decompressed = await new Response(stream).arrayBuffer();
        const jsonString = new TextDecoder().decode(decompressed);
        const jsonState = JSON.parse(jsonString);

        if (this.signal.aborted) {
          return;
        }

        console.log('Applying view state from URL');
        const stateManager = new StateManager();
        stateManager.loadStateFromJSON(jsonState);
      } catch (error) {
        console.error('Could not parse view state from URL.', error);
      }
    };

    this.eventDisplay.getLoadingManager().addLoadListenerWithCheck(() => {
      // Small delay to ensure experiment component's load listener runs first
      setTimeout(applyState, 200);
    });
  }

  /**
   * Hide all overlay widgets if "hideWidgets" option from the URL is true.
   */
  public applyHideWidgetsOptions() {
    const hideWidgetsOptions = {
      hideWidgets: [
        'mainLogo', // Main logo
        'uiMenu', // UI menu
        'experimentInfo', // Experiment info
        'phoenixMenu', // Phoenix menu
        'shortcutsButton', // Button for the keyboard shortcuts
        'statsElement', // Stats at the bottom left
        'gui', // dat.GUI menu
      ],
    };

    this.hideIdsWithURLOption(hideWidgetsOptions);
  }

  /**
   * Hide all overlay widgets and enable embed menu if "hideWidgets" option from the URL is true.
   */
  public applyEmbedOption() {
    if (this.urlOptions.get('embed') === 'true') {
      const hideWidgetsOptions = {
        embed: [
          'mainLogo', // Main logo
          'uiMenu', // UI menu
          'experimentInfo', // Experiment info
          'phoenixMenu', // Phoenix menu
          'shortcutsButton', // Button for the keyboard shortcuts
          'statsElement', // Stats at the bottom left
          'gui', // dat.GUI menu
        ],
      };

      this.hideIdsWithURLOption(hideWidgetsOptions);

      document
        .getElementById('embedMenu')
        ?.style.setProperty('display', 'block');
    }
  }

  /**
   * Hide element with IDs based on a URL option.
   * @param urlOptionWithIds IDs to hide with keys as the URL option and its array value as IDs.
   */
  private hideIdsWithURLOption(urlOptionWithIds: { [key: string]: string[] }) {
    Object.entries(urlOptionWithIds).forEach(([urlOption, idsToHide]) => {
      if (this.urlOptions.get(urlOption) === 'true') {
        idsToHide.forEach((singleId) => {
          document
            .getElementById(singleId)
            ?.style.setProperty('display', 'none');
        });
      }
    });
  }

  /**
   * Get options from URL set through query parameters.
   * @returns URL options.
   */
  public getURLOptions() {
    return this.urlOptions;
  }

  /**
   * Apply an inline replay from `#replay=<base64>` or a legacy `?replay=<base64>`
   * link, or load a remote `.phnxreplay` JSON file from `?session=<url>`.
   *
   * The payload is decoded and validated, then STAGED as pending; it does not
   * auto-play. Link-supplied content is untrusted, so the floating pill shows
   * the source and requires an explicit click before replaying. Deferred to
   * the load listener so the event/config/state apply first.
   */
  private applySessionReplayOption() {
    const replayParam = this.fragmentReplay || this.urlOptions.get('replay');
    const sessionParam = this.urlOptions.get('session');
    if (!replayParam && !sessionParam) return;

    const stageReplay = async () => {
      const sessionManager = this.eventDisplay.getSessionManager();
      try {
        if (replayParam) {
          await sessionManager.prepareFromBase64(replayParam, 'shared link');
        } else if (sessionParam) {
          const { text, host } = await this.fetchRemoteSession(sessionParam);
          if (this.signal.aborted) return;
          sessionManager.prepareFromJsonText(text, host);
        }
      } catch (error) {
        if (this.signal.aborted) return;
        console.error('Failed to load session replay from URL.', error);
        this.eventDisplay
          .getInfoLogger()
          .add('Could not load session replay from URL.', 'Error');
        this.reportLoadError(
          'session',
          replayParam ? null : sessionParam,
          error,
        );
      }
    };

    this.eventDisplay.getLoadingManager().addLoadListenerWithCheck(() => {
      setTimeout(stageReplay, 400);
    });
  }

  /**
   * Fetch a remote `.phnxreplay` JSON file for the `?session=` option.
   * Hardened against abuse of the URL parameter:
   * - scheme allowlist (http/https only), blocking javascript:/data:/file:
   * - `credentials: 'omit'` so no cookies leak cross-origin
   * - `referrerPolicy: 'no-referrer'` so the target learns nothing about us
   * - a hard request timeout so a hung server cannot pin the loader
   * - a streamed size cap so an oversized body is aborted mid-download
   *   instead of being fully buffered first
   * @param rawUrl The user-supplied URL from `?session=`.
   * @returns The raw JSON text and the resolved host (for the confirm UI).
   * @throws Error on disallowed scheme, non-2xx, timeout, or oversize body.
   */
  private async fetchRemoteSession(
    rawUrl: string,
  ): Promise<{ text: string; host: string }> {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl, window.location.origin);
    } catch {
      throw new Error('Invalid session URL.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(
        `Session URL scheme "${parsed.protocol}" is not allowed.`,
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(parsed.toString(), {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Session fetch failed with status ${res.status}.`);
      }

      // Stream the body and abort as soon as the running total exceeds the
      // cap, rather than buffering the whole (possibly huge) response first.
      const reader = res.body?.getReader();
      if (!reader) {
        const text = await res.text();
        if (text.length > MAX_REMOTE_SESSION_BYTES) {
          throw new Error('Session file is too large.');
        }
        return { text, host: parsed.host };
      }
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_REMOTE_SESSION_BYTES) {
          controller.abort();
          throw new Error('Session file is too large.');
        }
        chunks.push(value);
      }
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return { text: new TextDecoder().decode(merged), host: parsed.host };
    } finally {
      clearTimeout(timeout);
    }
  }
}
