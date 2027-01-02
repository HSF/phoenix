import type { Object3D } from 'three';
import { parse, settings as jsrootSettings, openFile } from 'jsroot';
import { build } from 'jsroot/geom';
import { ActiveVariable } from './helpers/active-variable';
import { InfoLogger } from './helpers/info-logger';
import { isEditableTarget } from './helpers/keyboard';
import { getLabelTitle } from './helpers/labels';
import type { Configuration } from './lib/types/configuration';
import { FileContentError, PhoenixLoader } from './loaders/phoenix-loader';
import { LoadingManager } from './managers/loading-manager';
import { StateManager } from './managers/state-manager';
import type { AnimationPreset } from './managers/three-manager/animations-manager';
import { ThreeManager } from './managers/three-manager/index';
import { SceneManager } from './managers/three-manager/scene-manager';
import { XRSessionType } from './managers/three-manager/xr/xr-manager';
import { UIManager } from './managers/ui-manager/index';
import {
  LOAD_ERROR_EVENT,
  URLOptionsManager,
  type LoadErrorEvent,
} from './managers/url-options-manager';
import type {
  PhoenixEventData,
  PhoenixEventsData,
} from './lib/types/event-data';
import {
  buildEventSummaries,
  type EventSummary,
} from './helpers/event-summary';
import {
  SessionManager,
  type SessionManagerHost,
} from './managers/session-manager';
import { loadEventsFromZip } from './helpers/zip';
import { findCollection } from './helpers/event-data-collection';
import { JiveXMLLoader } from './loaders/jivexml-loader';
import {
  CommandRegistry,
  registerDefaultCommands,
  type CommandHost,
} from './managers/command-registry';

declare global {
  /**
   * Window interface for adding objects to the window object.
   */
  interface Window {
    /** EventDisplay object containing event display related functions. */
    EventDisplay: any;
  }
}

/**
 * Phoenix event display class for managing detector geometries and event data.
 */
export class EventDisplay {
  /** Configuration for preset views and event data loader. */
  public configuration: Configuration;
  /** An object containing event data. */
  private eventsData: PhoenixEventsData;
  /** Currently displayed event key. */
  private currentEventKey: string | null = null;
  /** Array containing callbacks to be called when events change. */
  private onEventsChange: ((events: any) => void)[] = [];
  /** Array containing callbacks to be called when the displayed event changes. */
  private onDisplayedEventChange: ((nowDisplayingEvent: any) => void)[] = [];
  /** Callbacks to be called on scene state / visibility / cut changes. */
  private onStateChange: (() => void)[] = [];
  /** Generic event bus for integration with external frameworks. */
  private eventBus: Map<string, Set<(data: any) => void>> = new Map();
  /** Wildcard subscribers fired on every emit (recorders, external bridges). */
  private eventBusWildcard: Set<(eventName: string, data: any) => void> =
    new Set();
  /** Last load error emitted while nobody listened for it, kept for the first listener. */
  private undeliveredLoadError: LoadErrorEvent | null = null;
  /** Session recorder/player coordinator for #883 (lazy initialized). */
  private sessionManager: SessionManager | null = null;
  /** Command registry (#942), lazily initialized. */
  private commandRegistry: CommandRegistry | null = null;
  /** Stored keydown handler for session recording shortcut. */
  private sessionRecordKeydownHandler: ((e: KeyboardEvent) => void) | null =
    null;
  /** Three manager for three.js operations. */
  private graphicsLibrary: ThreeManager;
  /** Info logger for storing event display logs. */
  private infoLogger: InfoLogger;
  /** UI manager for UI menu. */
  private ui: UIManager;
  /** Loading manager for loadable resources */
  private loadingManager: LoadingManager;
  /** State manager for managing event display state. */
  private stateManager: StateManager;
  /** URL manager for managing options given through URL. */
  private urlOptionsManager: URLOptionsManager;
  /** Flag to track if EventDisplay has been initialized. */
  private isInitialized: boolean = false;
  /** Stored keydown handler for event navigation shortcuts. */
  private eventNavKeydownHandler: ((e: KeyboardEvent) => void) | null = null;
  /** Cancels what is still loading for the current view (lazy initialized). */
  private viewLoading: AbortController | null = null;

  /**
   * Create the Phoenix event display and intitialize all the elements.
   * @param configuration Configuration used to customize different aspects.
   */
  constructor(configuration?: Configuration) {
    this.loadingManager = new LoadingManager();
    this.infoLogger = new InfoLogger();
    this.graphicsLibrary = new ThreeManager(this.infoLogger);
    this.ui = new UIManager(this.graphicsLibrary);
    this.ui.onStateChange = () => this.triggerStateChange();
    if (configuration) {
      this.init(configuration);
    }
  }

  /**
   * Initialize all the Phoenix event display elements.
   * @param configuration Configuration used to customize different aspects.
   */
  public init(configuration: Configuration) {
    if (this.isInitialized) {
      this.cleanup();
    }
    this.isInitialized = true;
    this.configuration = configuration;

    // Initialize the three manager with configuration
    this.graphicsLibrary.init(configuration);
    // Initialize the UI with configuration
    this.ui.init(configuration);
    // Set up for the state manager
    this.getStateManager().setEventDisplay(this);
    // Set up the user interface shown inside the scene in VR and AR
    this.setupXRUI(configuration);

    // Animate loop
    const uiLoop = () => {
      this.ui.updateUI();
    };
    this.graphicsLibrary.setAnimationLoop(uiLoop);

    // Process and apply URL options
    this.urlOptionsManager = new URLOptionsManager(
      this,
      configuration,
      this.getLoadingSignal(),
    );
    if (configuration.allowUrlOptions !== false) {
      this.urlOptionsManager.applyOptions();
    }

    // Allow adding elements through console
    this.enableEventDisplayConsole();
    // Allow keyboard controls
    this.enableKeyboardControls();
  }

  /**
   * Cleanup event listeners and resources before re-initialization.
   */
  public cleanup() {
    // Drop what is still loading, otherwise it would end up in the next view
    this.viewLoading?.abort();
    this.viewLoading = null;
    if (this.graphicsLibrary) {
      this.graphicsLibrary.cleanup();
    }
    if (this.ui) {
      this.ui.cleanup();
    }
    // Clean up event navigation keyboard handler
    if (this.eventNavKeydownHandler) {
      document.removeEventListener('keydown', this.eventNavKeydownHandler);
      this.eventNavKeydownHandler = null;
    }
    // Clean up session recording keyboard handler
    if (this.sessionRecordKeydownHandler) {
      document.removeEventListener('keydown', this.sessionRecordKeydownHandler);
      this.sessionRecordKeydownHandler = null;
    }
    // Stop any active session recording or playback
    this.sessionManager?.cleanup();
    // Drop any debounced state change so its callbacks cannot run after teardown
    if (this.stateChangeTimeout) {
      clearTimeout(this.stateChangeTimeout);
      this.stateChangeTimeout = null;
    }
    // Clear accumulated callbacks
    this.onEventsChange = [];
    this.onDisplayedEventChange = [];
    this.onStateChange = [];
    this.eventBus.clear();
    this.eventBusWildcard.clear();
    // A load error of the view that is left must not be shown in the next one
    this.undeliveredLoadError = null;
    // Clear loaded events and console handle so a left view is not retained
    this.eventsData = undefined;
    this.currentEventKey = null;
    if (typeof window !== 'undefined') {
      delete window.EventDisplay;
    }
    // Reset singletons for clean view transition
    this.loadingManager?.reset();
    this.stateManager?.resetForViewTransition();
  }

  /**
   * Subscribe to a named event on the integration event bus.
   * Allows external frameworks to react to actions like particle tagging
   * or result recording.
   *
   * Standard event names:
   * - `'particle-tagged'`: Fired when a particle is tagged in the masterclass panel.
   * - `'particle-untagged'`: Fired when a tagged particle is removed.
   * - `'result-recorded'`: Fired when an invariant mass result is recorded (payload `mass` in GeV).
   * - `'load-error'` ({@link LOAD_ERROR_EVENT}): Fired when the event file, the
   *   configuration or the session replay given at page load cannot be loaded
   *   (payload {@link LoadErrorEvent}: `{ source, url, reason }`). If it fires
   *   before anyone listens, the last one is passed to the first listener.
   *   Leaving the view with `cleanup()` drops it.
   *
   * @param eventName The event name to listen for.
   * @param callback Callback invoked with event-specific data.
   * @returns Unsubscribe function to remove the listener.
   */
  public on(eventName: string, callback: (data: any) => void): () => void {
    if (!this.eventBus.has(eventName)) {
      this.eventBus.set(eventName, new Set());
    }
    this.eventBus.get(eventName).add(callback);
    if (eventName === LOAD_ERROR_EVENT && this.undeliveredLoadError) {
      const loadError = this.undeliveredLoadError;
      this.undeliveredLoadError = null;
      callback(loadError);
    }
    return () => {
      const listeners = this.eventBus.get(eventName);
      if (listeners) {
        listeners.delete(callback);
        if (listeners.size === 0) {
          this.eventBus.delete(eventName);
        }
      }
    };
  }

  /**
   * Emit a named event on the integration event bus.
   * Named subscribers fire first, then wildcard subscribers.
   * Errors thrown by subscribers are logged without interrupting delivery.
   * @param eventName The event name to emit.
   * @param data Data to pass to listeners.
   */
  public emit(eventName: string, data?: any): void {
    const notify = (callback: () => void) => {
      try {
        callback();
      } catch (error) {
        console.error('Error in Phoenix event listener:', eventName, error);
      }
    };
    const listeners = this.eventBus.get(eventName);
    if (listeners) {
      listeners.forEach((cb) => notify(() => cb(data)));
    } else if (eventName === LOAD_ERROR_EVENT) {
      this.undeliveredLoadError = data;
    }
    if (this.eventBusWildcard.size > 0) {
      this.eventBusWildcard.forEach((cb) => notify(() => cb(eventName, data)));
    }
  }

  /**
   * Subscribe to every event-bus emission, regardless of name.
   * Used by the session recorder (#883) and external bridges that want a
   * single hook into all integration events.
   * @param callback Invoked with (eventName, data) on every emit.
   * @returns Unsubscribe function to remove the listener.
   */
  public onAny(callback: (eventName: string, data: any) => void): () => void {
    this.eventBusWildcard.add(callback);
    return () => {
      this.eventBusWildcard.delete(callback);
    };
  }

  /**
   * Get the SessionManager (#883) for recording and replaying exploration.
   * Lazily instantiated so the manager is only created when the feature is used.
   * @returns The SessionManager singleton for this EventDisplay.
   */
  public getSessionManager(): SessionManager {
    if (!this.sessionManager) {
      this.sessionManager = new SessionManager(this.buildSessionHost());
    }
    return this.sessionManager;
  }

  /**
   * Build the host adapter that bridges SessionManager to the live
   * EventDisplay (event bus, state snapshot, camera apply).
   */
  private buildSessionHost(): SessionManagerHost {
    return {
      onAny: (cb) => this.onAny(cb),
      emit: (name, data) => this.emit(name, data),
      getStateSnapshot: () => {
        try {
          return this.getStateManager()?.getStateAsJSON() ?? {};
        } catch {
          return {};
        }
      },
      applyStateSnapshot: (state) => {
        try {
          this.getStateManager()?.loadStateFromJSON(state);
        } catch {
          // ignore: replay still proceeds even if state apply fails
        }
      },
      getCameraSample: () => {
        const stateManager = this.getStateManager();
        const activeCamera = stateManager?.activeCamera;
        const controls = this.graphicsLibrary
          ?.getControlsManager?.()
          ?.getMainControls?.();
        if (!activeCamera || !controls) return null;
        const pos = activeCamera.position;
        const target = controls.target;
        return {
          pos: [pos.x, pos.y, pos.z],
          target: [target.x, target.y, target.z],
        };
      },
      applyCamera: (pos, target) => {
        const activeCamera = this.getStateManager()?.activeCamera;
        const controls = this.graphicsLibrary
          ?.getControlsManager?.()
          ?.getMainControls?.();
        if (!activeCamera || !controls) return;
        activeCamera.position.set(pos[0], pos[1], pos[2]);
        controls.target.set(target[0], target[1], target[2]);
        controls.update();
      },
    };
  }

  /**
   * Get the CommandRegistry (#942): named, schema-described actions over the
   * Phoenix API. Lazily instantiated and populated with the default set.
   * @returns The CommandRegistry singleton for this EventDisplay.
   */
  public getCommandRegistry(): CommandRegistry {
    if (!this.commandRegistry) {
      this.commandRegistry = new CommandRegistry(this.buildCommandHost());
      registerDefaultCommands(this.commandRegistry);
    }
    return this.commandRegistry;
  }

  /**
   * Build the host adapter that bridges command handlers to the live
   * EventDisplay (managers, bus, object resolution).
   * @returns The command host adapter.
   */
  private buildCommandHost(): CommandHost {
    return {
      eventDisplay: this,
      ui: this.getUIManager(),
      three: this.getThreeManager(),
      state: this.getStateManager(),
      emit: (name, data) => this.emit(name, data),
      resolveObject: (collection, index) => {
        const objects = this.getCollection(collection);
        const object = objects?.[index];
        return object?.uuid ? { uuid: object.uuid } : undefined;
      },
      listGeometryParts: () => this.getGeometryPartNames(),
    };
  }

  /**
   * Names of the detector-geometry parts currently in the scene.
   *
   * Read live rather than configured, because every experiment has a different
   * detector: ATLAS, CMS, LHCb and TrackML share no part names. Two things
   * depend on it. The `part` argument of the geometry command advertises these
   * as its allowed values, which is what lets an agent reading the tool schema
   * pick a real one instead of guessing; and the command refuses a name that is
   * not in this list, rather than reporting success for something it did not
   * do. Both were inert while this returned an empty list.
   *
   * Only the top two levels are returned: those are the parts a person names
   * ("the calorimeter", "the pixel detector"), while deeper nodes are internal
   * subdivisions. The result is capped so a large detector tree cannot bloat
   * the tool schema sent to a model.
   * @returns Part names, outermost first, without duplicates.
   */
  public getGeometryPartNames(): string[] {
    const names = new Set<string>();
    try {
      const geometries = this.getThreeManager()
        ?.getSceneManager?.()
        ?.getGeometries?.() as { children?: any[] } | undefined;
      for (const child of geometries?.children ?? []) {
        if (child?.name) names.add(child.name);
        for (const grandChild of child?.children ?? []) {
          if (grandChild?.name) names.add(grandChild.name);
        }
        if (names.size >= 120) break;
      }
    } catch {
      // The scene may not exist yet (called before geometry loads). An empty
      // list leaves the argument unconstrained, which is the safe direction.
    }
    return [...names].slice(0, 120);
  }

  /**
   * Initialize XR.
   * @param xrSessionType Type of the XR session. Either AR or VR.
   * @param onSessionEnded Callback when the XR session ends.
   * @param onSessionError Callback when the XR session fails to start.
   */
  public initXR(
    xrSessionType: XRSessionType,
    onSessionEnded?: () => void,
    onSessionError?: (error: any) => void,
  ) {
    this.graphicsLibrary.initXRSession(
      xrSessionType,
      onSessionEnded,
      onSessionError,
    );
  }

  /**
   * End VR and remove VR settings.
   * @param xrSessionType Type of the XR session. Either AR or VR.
   */
  public endXR(xrSessionType: XRSessionType) {
    this.graphicsLibrary.endXRSession(xrSessionType);
  }

  /**
   * Get the user interface shown inside the scene in VR and AR, for instance
   * to add buttons to its toolbar.
   * @returns The XR user interface.
   */
  public getXRUIManager() {
    return this.graphicsLibrary.getXRUIManager();
  }

  /**
   * Show the XR user interface in the normal view, to try it out without an
   * XR device. It is fixed to the screen and used with the mouse or by touch.
   * @param enabled Whether to show the XR user interface.
   */
  public setXRUIPreview(enabled: boolean) {
    this.graphicsLibrary.setXRUIPreview(enabled);
  }

  /**
   * Whether the XR user interface is shown in the normal view.
   * @returns Whether the preview of the XR user interface is on.
   */
  public isXRUIPreview(): boolean {
    return this.graphicsLibrary.isXRUIPreview();
  }

  /**
   * Give the XR user interface the Phoenix menu and the buttons of its
   * toolbar, which stand in for the bar at the bottom of the web page.
   * @param configuration Configuration of the event display.
   */
  private setupXRUI(configuration: Configuration) {
    const three = this.graphicsLibrary;
    const xrUI = three.getXRUIManager();
    const hasSeveralEvents = () =>
      Object.keys(this.eventsData ?? {}).length > 1;
    let animating = false;

    xrUI.setMenuRoot(configuration.phoenixMenuRoot);
    xrUI.onStateChange = () => this.triggerStateChange();
    xrUI.setStatus(() => this.currentEventKey ?? '');
    xrUI.setToolbarActions([
      {
        id: 'previous-event',
        label: 'Previous\nevent',
        onClick: () => this.previousEvent(),
        isVisible: hasSeveralEvents,
      },
      {
        id: 'next-event',
        label: 'Next\nevent',
        onClick: () => this.nextEvent(),
        isVisible: hasSeveralEvents,
      },
      {
        id: 'menu',
        label: 'Menu',
        onClick: () => xrUI.setMenuVisible(),
        isActive: () => xrUI.isMenuVisible(),
        isVisible: () => !!configuration.phoenixMenuRoot,
      },
      {
        id: 'animate',
        label: 'Animate\nevent',
        onClick: () => {
          // Without event data the animation would never report its end
          if (animating || !three.getSceneManager().getEventData()) return;
          animating = true;
          this.animateEventWithCollision(10000, () => (animating = false));
        },
        isActive: () => animating,
        showInKiosk: true,
      },
      {
        id: 'scale',
        label: () => `Size:\n${three.getXRScaleName() ?? ''}`,
        onClick: () => three.nextXRScale(),
        isVisible: () => three.getXRScaleName() !== undefined,
      },
      {
        id: 'recenter',
        label: 'Recenter\npanels',
        onClick: () => three.recenterXRUI(),
        isVisible: () => three.isXRActive() && xrUI.getLayout() === 'world',
      },
      {
        id: 'exit',
        label: 'Exit',
        onClick: () => three.exitXR(),
        // Also on a handheld screen: without the web page on top of the
        // session, nothing else in the application ends it
        isVisible: () => three.isXRActive(),
      },
      {
        // Only a few big buttons on the ground next to the detector
        id: 'kiosk',
        label: 'Kiosk\nmode',
        onClick: () => xrUI.setKiosk(true),
      },
      {
        // A handheld screen can have the panels fixed to it or in the world
        id: 'layout',
        label: () => `${xrUI.getLayout() === 'hud' ? '2D' : '3D'}\nmenu`,
        onClick: () => three.switchXRUILayout(),
        isVisible: () => three.isXRHandheld(),
      },
      {
        // Fixed to the view, the toolbar is in the way of what is behind it
        id: 'collapse',
        label: () =>
          xrUI.isToolbarCollapsed() ? 'Show\ntoolbar' : 'Hide\ntoolbar',
        onClick: () => xrUI.setToolbarCollapsed(),
        isVisible: () => xrUI.getLayout() === 'hud',
        showWhenCollapsed: true,
      },
    ]);
  }

  /**
   * Receives an object containing all the eventKeys and saves it.
   * Then it loads the requested event, or the first one by default.
   * @param eventsData Object containing the event data.
   * @param eventKey Key of the event to load first.
   * @returns Array of strings containing the keys of the eventsData object.
   * @throws {FileContentError} If it is not event data, and the events shown stay.
   */
  public parsePhoenixEvents(
    eventsData: PhoenixEventsData,
    eventKey?: string,
  ): string[] {
    this.checkEventsData(eventsData);
    this.eventsData = eventsData;
    if (typeof this.configuration.eventDataLoader === 'undefined') {
      this.configuration.eventDataLoader = new PhoenixLoader();
    }
    const eventKeys =
      this.configuration.eventDataLoader.getEventsList(eventsData);
    const isKnownKey = !!eventKey && eventKeys.includes(eventKey);
    if (eventKey && !isKnownKey) {
      // The Info panel keeps only the newest messages, so add the warning after
      // the detector has loaded, or its messages would push the warning out
      this.getLoadingManager().addLoadListenerWithCheck(() => {
        this.getInfoLogger().add(
          `Event "${eventKey}" was not found, showing the first event.`,
          'Warning',
        );
      });
    }
    this.loadEvent(isKnownKey ? eventKey : eventKeys[0]);
    this.onEventsChange.forEach((callback) => callback(eventKeys));

    return eventKeys;
  }

  /**
   * Load and parse events from a zip file or ArrayBuffer containing JSON or JiveXML event files.
   * @param zipData File or ArrayBuffer containing the zip archive data.
   * @param eventKey Key of the event to load first.
   */
  public async parseZipEventData(
    zipData: File | ArrayBuffer,
    eventKey?: string,
  ) {
    const signal = this.getLoadingSignal();
    try {
      const jiveloader =
        this.configuration?.eventDataLoader instanceof JiveXMLLoader
          ? (this.configuration.eventDataLoader as JiveXMLLoader)
          : new JiveXMLLoader();
      const eventsData = await loadEventsFromZip(
        zipData,
        jiveloader,
        this.getInfoLogger(),
      );
      if (signal.aborted) {
        return;
      }
      if (Object.keys(eventsData).length > 0) {
        this.parsePhoenixEvents(eventsData, eventKey);
      } else {
        this.getInfoLogger().add(
          'No valid event files found in zip archive.',
          'Warning',
        );
      }
    } catch (error) {
      console.error('Error while reading zip event data:', error);
      this.getInfoLogger().add('Could not read zip event file.', 'Error');
      throw error;
    }
  }

  /**
   * Receives an object containing one event and builds the different collections
   * of physics objects.
   * @param eventData Object containing the event data.
   */
  public buildEventDataFromJSON(eventData: PhoenixEventData) {
    // Reset labels
    this.resetLabels();
    // Creating UI folder
    this.ui.addEventDataFolder();
    this.ui.addLabelsFolder();
    // Clearing existing event data
    this.graphicsLibrary.clearEventData();
    // Build data and add to scene
    if (this.configuration.eventDataLoader) {
      this.configuration.eventDataLoader.buildEventData(
        eventData,
        this.graphicsLibrary,
        this.ui,
        this.infoLogger,
      );
    }
    this.onDisplayedEventChange.forEach((callback) => callback(eventData));
    // Reload the event data state in Phoenix menu
    this.ui.loadEventFolderPhoenixMenuState();
    // A fixed overlay only draws again when asked to, so show the new event,
    // once the menu state and cuts have been applied to it
    this.graphicsLibrary.refreshFixedOverlay();
    this.triggerStateChange();
  }

  /**
   * Receives a string representing the key of an event and loads
   * the event associated with that key.
   * @param eventKey String that represents the event in the eventsData object.
   */
  public loadEvent(eventKey: string) {
    const event = this.eventsData?.[eventKey];

    if (event) {
      this.currentEventKey = eventKey;
      this.buildEventDataFromJSON(event);
    }
  }

  /**
   * Get the currently displayed event key.
   */
  public getCurrentEventKey(): string | null {
    return this.currentEventKey;
  }

  /**
   * Load the next event in the event list.
   * Wraps around to the first event after the last.
   */
  public nextEvent() {
    if (!this.eventsData) return;
    // loadEvent ignores an empty event, so stepping onto one would stick there
    const keys = Object.keys(this.eventsData).filter(
      (key) => this.eventsData[key],
    );
    if (keys.length === 0) return;
    const currentIndex = this.currentEventKey
      ? keys.indexOf(this.currentEventKey)
      : -1;
    const nextIndex = (currentIndex + 1) % keys.length;
    this.loadEvent(keys[nextIndex]);
  }

  /**
   * Load the previous event in the event list.
   * Wraps around to the last event before the first.
   */
  public previousEvent() {
    if (!this.eventsData) return;
    // loadEvent ignores an empty event, so stepping onto one would stick there
    const keys = Object.keys(this.eventsData).filter(
      (key) => this.eventsData[key],
    );
    if (keys.length === 0) return;
    const currentIndex = this.currentEventKey
      ? keys.indexOf(this.currentEventKey)
      : -1;
    const prevIndex = currentIndex <= 0 ? keys.length - 1 : currentIndex - 1;
    this.loadEvent(keys[prevIndex]);
  }

  /**
   * Get all loaded events data.
   * @returns The events data object, or undefined if no events loaded.
   */
  public getEventsData(): PhoenixEventsData | undefined {
    return this.eventsData;
  }

  /**
   * Build summaries of all loaded events for the event browser.
   * @returns Array of event summaries with collection counts and metadata.
   */
  public getEventSummaries(): EventSummary[] {
    if (!this.eventsData) return [];
    return buildEventSummaries(this.eventsData);
  }

  /**
   * Get the three manager responsible for three.js functions.
   * @returns The three.js manager.
   */
  public getThreeManager() {
    return this.graphicsLibrary;
  }

  /**
   * Get the UI manager responsible for UI related functions.
   * @returns The UI manager.
   */
  public getUIManager() {
    return this.ui;
  }

  /**
   * Get the info logger containing event display logs.
   * @returns The info logger instance being used by the event display.
   */
  public getInfoLogger() {
    return this.infoLogger;
  }

  /**
   * Get the loading manager for managing loadable items.
   * @returns The loading manager.
   */
  public getLoadingManager() {
    return this.loadingManager;
  }

  /**
   * Get the state manager that manages event display's state.
   * @returns The state manager.
   */
  public getStateManager() {
    if (!this.stateManager) {
      this.stateManager = new StateManager();
    }

    return this.stateManager;
  }

  /**
   * Get the URL options manager that manages options given through URL.
   * @returns The URL options manager.
   */
  public getURLOptionsManager() {
    return this.urlOptionsManager;
  }

  // **********************
  // * LOADING GEOMETRIES *
  // **********************

  /**
   * Get the signal which is aborted when the current view is left. The event
   * display is reused for the next view, so whatever is loaded for this one
   * has to check it before it changes the scene, the menus or the state.
   * @returns The signal for everything loaded for the current view.
   */
  private getLoadingSignal(): AbortSignal {
    if (!this.viewLoading) {
      this.viewLoading = new AbortController();
    }
    return this.viewLoading.signal;
  }

  /**
   * Track the loading of an item until it ends. An item which fails to load
   * also counts as loaded, otherwise the loading screen would never go away.
   * An item which ends after its view was left is ignored.
   * @param id ID of the item for the loading manager.
   * @param name Name of the item to show in the info panel if it fails to load.
   * @param load Function which loads the item. It receives the signal which is
   * aborted when the view is left.
   */
  private async trackLoading(
    id: string,
    name: string,
    load: (signal: AbortSignal) => Promise<void>,
  ): Promise<void> {
    const signal = this.getLoadingSignal();
    this.loadingManager.addLoadableItem(id);
    try {
      await load(signal);
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      this.infoLogger.add(`Could not load ${name}.`, 'Error');
      throw error;
    } finally {
      if (!signal.aborted) {
        this.loadingManager.itemLoaded(id);
      }
    }
  }

  /**
   * Loads an OBJ (.obj) geometry from the given filename
   * and adds it to the dat.GUI menu.
   * @param filename Path to the geometry.
   * @param name Name given to the geometry.
   * @param color Color to initialize the geometry.
   * @param menuNodeName Name of the node in Phoenix menu to add the geometry to. Use >  as a separator for specifying the hierarchy for sub-folders.
   * @param doubleSided If true, render both sides of the material.
   * @param initiallyVisible Whether the geometry is initially visible or not. Default `true`.
   * @param setFlat Whether object should be flat-shaded or not. Default `true`.
   * @returns Promise for loading the geometry.
   */
  public async loadOBJGeometry(
    filename: string,
    name: string,
    color: any,
    menuNodeName: string,
    doubleSided: boolean,
    initiallyVisible: boolean = true,
    setFlat: boolean = true,
  ): Promise<void> {
    await this.trackLoading(`obj_geom_${name}`, name, async (signal) => {
      const { object } = await this.graphicsLibrary.loadOBJGeometry(
        filename,
        name,
        color,
        doubleSided,
        initiallyVisible,
        setFlat,
      );
      if (signal.aborted) return;
      this.ui.addGeometry(object, menuNodeName);
      this.infoLogger.add(name, 'Loaded OBJ geometry');
    });
  }

  /**
   * Parses and loads an OBJ geometry from the given content
   * and adds it to the dat.GUI menu.
   * @param content Content of the OBJ geometry.
   * @param name Name given to the geometry.
   * @param menuNodeName Name of the node in Phoenix menu to add the geometry to. Use >  as a separator for specifying the hierarchy for sub-folders.
   * @param initiallyVisible Whether the geometry is initially visible or not. Default `true`.
   */
  public parseOBJGeometry(
    content: string,
    name: string,
    menuNodeName?: string,
    initiallyVisible: boolean = true,
  ) {
    this.loadingManager.addLoadableItem(`parse_obj_${name}`);
    const { object } = this.graphicsLibrary.parseOBJGeometry(
      content,
      name,
      initiallyVisible,
    );
    this.ui.addGeometry(object, menuNodeName);
    this.loadingManager.itemLoaded(`parse_obj_${name}`);
  }

  /**
   * Exports scene to OBJ file format.
   */
  public exportToOBJ() {
    this.graphicsLibrary.exportSceneToOBJ();
    this.infoLogger.add('Exported scene to OBJ');
  }

  /**
   * Check that data is Phoenix event data before it replaces the events shown.
   * The event data loader decides, so the object types it knows are accepted.
   * @param eventsData Data read from an event file.
   */
  private checkEventsData(eventsData: PhoenixEventsData) {
    const loader = this.configuration.eventDataLoader;
    const checker =
      loader instanceof PhoenixLoader ? loader : new PhoenixLoader();
    checker.checkEventsData(eventsData);
  }

  /**
   * Parse and load an event from the Phoenix file format (.phnx).
   * @param input Content containing the JSON with event data
   * and other configuration.
   * @returns Promise for loading the geometry.
   * @throws {FileContentError} If the file has no scene.
   */
  public async parsePhoenixDisplay(input: any): Promise<void> {
    const phoenixScene = JSON.parse(input);

    if (phoenixScene.sceneConfiguration && phoenixScene.scene) {
      // Creating UI folder
      this.ui.addEventDataFolder();
      this.ui.addLabelsFolder();
      // Clearing existing event data
      this.graphicsLibrary.clearEventData();

      this.loadingManager.addLoadableItem(`parse_phnx_${name}`);
      const geometries = await this.graphicsLibrary.parsePhnxScene(
        phoenixScene.scene,
      );
      // Add to scene UI after parsePhnxScene populates scene objects
      this.loadSceneConfiguration({
        ...phoenixScene.sceneConfiguration,
        geometries,
      });
      this.loadingManager.itemLoaded(`parse_phnx_${name}`);
    } else {
      throw new FileContentError('This file does not contain a Phoenix scene.');
    }
  }

  /**
   * Exports scene as phoenix format, allowing to load it later and recover the saved configuration.
   */
  public exportPhoenixDisplay() {
    this.graphicsLibrary.exportPhoenixScene();
  }

  /**
   * Parses and loads a geometry in GLTF (.gltf or .glb) format.
   * also supports zip files of the above
   * @param file Geometry file in GLTF (.gltf or .glb) format.
   * @returns Promise for loading the geometry.
   */
  public async parseGLTFGeometry(file: File): Promise<void> {
    const name = file.name.split('/').pop();
    await this.trackLoading(`parse_gltf_${name}`, name, async (signal) => {
      const allGeometriesUIParameters =
        await this.graphicsLibrary.parseGLTFGeometry(file);
      if (signal.aborted) return;
      for (const { object, menuNodeName } of allGeometriesUIParameters) {
        this.ui.addGeometry(object, menuNodeName);
      }
    });
  }

  /**
   * Loads a GLTF (.gltf) scene/geometry from the given URL.
   * and adds it to the dat.GUI menu.
   * @param url URL to the GLTF (.gltf) file.
   * @param name Name of the loaded scene/geometry.
   * @param menuNodeName Name of the node in Phoenix menu to add the geometry to. Use >  as a separator for specifying the hierarchy for sub-folders.
   * @param scale Scale of the geometry.
   * @param initiallyVisible Whether the geometry is initially visible or not. Default `true`.
   * @returns Promise for loading the geometry.
   */
  public async loadGLTFGeometry(
    url: any,
    name: string,
    menuNodeName?: string | undefined,
    scale: number = 1.0,
    initiallyVisible: boolean = true,
  ): Promise<void> {
    await this.trackLoading(`gltf_geom_${name}`, name, async (signal) => {
      const allGeometriesUIParameters =
        await this.graphicsLibrary.loadGLTFGeometry(
          url,
          name,
          menuNodeName,
          scale,
          initiallyVisible,
          signal,
        );
      if (signal.aborted) return;
      for (const { object, menuNodeName } of allGeometriesUIParameters) {
        this.ui.addGeometry(object, menuNodeName);
      }
    });
  }

  /**
   * Loads geometries from JSON.
   * @param json JSON or URL to JSON file of the geometry.
   * @param name Name of the geometry or group of geometries.
   * @param menuNodeName Name of the node in Phoenix menu to add the geometry to. Use >  as a separator for specifying the hierarchy for sub-folders.
   * @param scale Scale of the geometry.
   * @param doubleSided Renders both sides of the material.
   * @param initiallyVisible Whether the geometry is initially visible or not. Default `true`.
   * @returns Promise for loading the geometry.
   */
  public async loadJSONGeometry(
    json: string | { [key: string]: any },
    name: string,
    menuNodeName?: string,
    scale?: number,
    doubleSided?: boolean,
    initiallyVisible: boolean = true,
  ): Promise<void> {
    await this.trackLoading(`json_geom_${name}`, name, async (signal) => {
      const { object } = await this.graphicsLibrary.loadJSONGeometry(
        json,
        name,
        scale,
        doubleSided,
        initiallyVisible,
      );
      if (signal.aborted) return;
      this.ui.addGeometry(object, menuNodeName);
      this.infoLogger.add(name, 'Loaded JSON geometry');
    });
  }

  /**
   * Load JSON geometry from JSRoot.
   * @param url URL of the JSRoot geometry file.
   * @param name Name of the geometry.
   * @param menuNodeName Name of the node in Phoenix menu to add the geometry to. Use >  as a separator for specifying the hierarchy for sub-folders.
   * @param scale Scale of the geometry.
   * @param doubleSided Renders both sides of the material.
   * @param initiallyVisible Whether the geometry is initially visible or not. Default `true`.
   */
  public async loadRootJSONGeometry(
    url: string,
    name: string,
    menuNodeName?: string,
    scale?: number,
    doubleSided?: boolean,
    initiallyVisible: boolean = true,
  ) {
    await this.trackLoading(`root_json_geom_${name}`, name, async (signal) => {
      const object = await this.fetchRootJSON(url, signal);
      if (signal.aborted) return;
      await this.loadJSONGeometry(
        build(object, { dflt_colors: true }).toJSON(),
        name,
        menuNodeName,
        scale,
        doubleSided,
        initiallyVisible,
      );
    });
  }

  /**
   * Fetch a JSRoot JSON file, gzipped or not, and parse it.
   * A browser only decompresses a gzipped file by itself when the server sends
   * it with "Content-Encoding: gzip". A file opened from disk through a blob URL
   * or a server that sends the raw .json.gz is decompressed here instead.
   * @param url URL of the JSON file.
   * @param signal Signal which cancels the download when the view is left.
   * @returns The parsed JSRoot object.
   */
  private async fetchRootJSON(url: string, signal: AbortSignal): Promise<any> {
    const response = await fetch(url, { signal });
    if (!response.ok) {
      throw new Error(
        `Could not fetch ${url} (${response.status} ${response.statusText})`,
      );
    }

    let data: ArrayBuffer = await response.arrayBuffer();
    const bytes = new Uint8Array(data);
    // Every gzip file starts with the bytes 1f 8b
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const stream = new Blob([data])
        .stream()
        .pipeThrough(new DecompressionStream('gzip'));
      try {
        data = await new Response(stream).arrayBuffer();
      } catch {
        throw new Error(
          `Could not decompress ${url}: it is not a valid gzip file`,
        );
      }
    }

    return parse(new TextDecoder().decode(data));
  }

  /**
   * Load ROOT geometry from JSRoot.
   * @param url URL of the JSRoot file.
   * @param objectName Name of the object inside the ".root" file.
   * @param name Name of the geometry.
   * @param menuNodeName Name of the node in Phoenix menu to add the geometry to. Use >  as a separator for specifying the hierarchy for sub-folders.
   * @param scale Scale of the geometry.
   * @param doubleSided Renders both sides of the material.
   * @param initiallyVisible Whether the geometry is initially visible or not. Default `true`.
   */
  public async loadRootGeometry(
    url: string,
    objectName: string,
    name: string,
    menuNodeName?: string,
    scale?: number,
    doubleSided?: boolean,
    initiallyVisible: boolean = true,
  ) {
    await this.trackLoading(`root_geom_${name}`, name, async (signal) => {
      // See https://github.com/root-project/jsroot/blob/19ce116b68701ab45e0a092c673119bf97ede0c2/modules/core.mjs#L241.
      jsrootSettings.UseStamp = false;

      const file = await openFile(url);
      const obj = await file.readObject(objectName);
      if (signal.aborted) return;

      await this.loadJSONGeometry(
        build(obj, { dflt_colors: true }).toJSON(),
        name,
        menuNodeName,
        scale,
        doubleSided,
        initiallyVisible,
      );
    });
  }

  /**
   * Build Geometry from thr passed parameters, where
   * @param parameters
   */
  public buildGeometryFromParameters(parameters: any): void {
    this.graphicsLibrary.addGeometryFromParameters(parameters);
  }

  /**
   * Zoom all the cameras by a specific zoom factor.
   * The factor may either be smaller (zoom in) or greater (zoom out) than 1.
   * @param zoomFactor The factor to zoom by.
   * @param zoomTime The time it takes for a zoom animation to complete.
   */
  public zoomTo(zoomFactor: number, zoomTime: number) {
    this.graphicsLibrary.zoomTo(zoomFactor, zoomTime);
  }

  /**
   * Processes event data and geometry for Loading the scene
   * from Phoenix file format (.phnx).
   * @param sceneConfiguration Scene configuration containingevent data and detector geometry.
   */
  private loadSceneConfiguration(sceneConfiguration: {
    eventData: { [key: string]: any };
    geometries: Object3D[];
  }) {
    for (const objectType of Object.keys(sceneConfiguration.eventData)) {
      this.ui.addEventDataTypeFolder(objectType);

      const collections = sceneConfiguration.eventData[objectType];
      for (const collection of collections) {
        this.ui.addCollection(objectType, collection);
      }
    }

    const { geometries } = sceneConfiguration;
    const otherGeometries = this.graphicsLibrary
      .getSceneManager()
      .getGeometries()
      .children.filter((geometry) => !geometries.includes(geometry));
    for (const geometry of geometries) {
      // Otherwise a part of a detector which is already shown is drawn twice
      const replaced = otherGeometries.find(
        ({ name }) => name === geometry.name,
      );
      if (replaced) {
        this.ui.getPhoenixMenuUI()?.removeGeometry(replaced);
      }
      this.ui.addGeometry(geometry);
    }
  }

  /**
   * Get all the objects inside a collection.
   * @param collectionName Key of the collection that will be retrieved.
   * @returns Object containing all physics objects from the desired collection.
   */
  public getCollection(collectionName: string) {
    if (this.configuration.eventDataLoader) {
      return this.configuration.eventDataLoader.getCollection(collectionName);
    }
    return {};
  }

  /**
   * Get the different collections for the current stored event.
   * @returns List of strings, each representing a collection of the event displayed.
   */
  public getCollections(): { [key: string]: string[] } {
    if (this.configuration.eventDataLoader) {
      return this.configuration.eventDataLoader.getCollections();
    }
    return {};
  }

  /**
   * Add a callback to onDisplayedEventChange array to call
   * the callback on changes to the displayed event.
   * @param callback Callback to be added to the onDisplayedEventChange array.
   * @returns Unsubscribe function to remove the callback.
   */
  public listenToDisplayedEventChange(
    callback: (event: any) => any,
  ): () => void {
    this.onDisplayedEventChange.push(callback);
    return () => {
      const index = this.onDisplayedEventChange.indexOf(callback);
      if (index > -1) {
        this.onDisplayedEventChange.splice(index, 1);
      }
    };
  }

  /**
   * Add a callback to onEventsChange array to call
   * the callback on changes to the events.
   * @param callback Callback to be added to the onEventsChange array.
   * @returns Unsubscribe function to remove the callback.
   */
  public listenToLoadedEventsChange(
    callback: (events: any) => any,
  ): () => void {
    this.onEventsChange.push(callback);
    return () => {
      const index = this.onEventsChange.indexOf(callback);
      if (index > -1) {
        this.onEventsChange.splice(index, 1);
      }
    };
  }

  /**
   * Add a callback to onStateChange array to call
   * when visibility or cuts change.
   * @param callback Callback to be added to the onStateChange array.
   * @returns Unsubscribe function to remove the callback.
   */
  public listenToStateChange(callback: () => void): () => void {
    this.onStateChange.push(callback);
    return () => {
      const index = this.onStateChange.indexOf(callback);
      if (index > -1) {
        this.onStateChange.splice(index, 1);
      }
    };
  }

  /** Timeout handle for debouncing state change triggers. */
  private stateChangeTimeout: any = null;

  /**
   * Trigger state change callbacks (e.g. on visibility or cut change).
   * Debounced to prevent performance degradation during loading or rapid UI changes.
   */
  public triggerStateChange(): void {
    if (this.loadingManager?.isCurrentlyLoading()) {
      return;
    }
    if (this.stateChangeTimeout) {
      return;
    }
    this.stateChangeTimeout = setTimeout(() => {
      this.stateChangeTimeout = null;
      this.onStateChange.forEach((callback) => callback());
    }, 0);
  }

  /**
   * Check if a collection group is visible in the 3D scene.
   * @param collectionName Name of the collection.
   * @returns Whether the collection group is visible.
   */
  public isCollectionVisible(collectionName: string): boolean {
    const sceneManager = this.getThreeManager()?.getSceneManager();
    if (!sceneManager) return true;
    const eventDataGroup = sceneManager
      .getScene()
      .getObjectByName(SceneManager.EVENT_DATA_ID);
    if (!eventDataGroup || !eventDataGroup.visible) return false;
    const collectionObject = findCollection(eventDataGroup, collectionName);
    if (!collectionObject) return false;

    let curr: any = collectionObject;
    while (curr && curr !== eventDataGroup) {
      if (curr.visible === false) return false;
      curr = curr.parent;
    }
    return true;
  }

  /**
   * Check if a specific event data object item is visible in the 3D scene (and passes cuts).
   * @param collectionName Name of the collection.
   * @param item The event data item.
   * @returns Whether the item is visible.
   */
  public isItemVisible(collectionName: string, item: any): boolean {
    return this.getVisibleItems(collectionName, [item]).length > 0;
  }

  /**
   * Get the event data items of a collection which are visible in the 3D scene
   * (and pass cuts). To check many items, this is much faster than calling
   * `isItemVisible` for each of them, as it goes through the scene only once.
   * @param collectionName Name of the collection.
   * @param items The event data items to check. Defaults to the whole collection.
   * @returns The visible items.
   */
  public getVisibleItems(
    collectionName: string,
    items: any[] = this.getCollection(collectionName),
  ): any[] {
    if (!Array.isArray(items) || !this.isCollectionVisible(collectionName)) {
      return [];
    }

    // An item without an object in the scene counts as visible.
    const hiddenIds = new Set<string>();
    findCollection(
      this.getThreeManager()
        ?.getSceneManager()
        ?.getScene()
        .getObjectByName(SceneManager.EVENT_DATA_ID),
      collectionName,
    )
      ?.children.filter((child) => !child.visible)
      .forEach((child) => {
        hiddenIds.add(child.uuid);
        hiddenIds.add(child.userData?.uuid);
      });

    const cuts =
      this.getUIManager()?.getPhoenixMenuUI()?.getCollectionCuts()?.[
        collectionName
      ] ?? [];

    return items.filter(
      (item) =>
        item &&
        !(item.uuid && hiddenIds.has(item.uuid)) &&
        cuts.every((cut) => {
          let val = item[cut.field];
          if (
            val === undefined &&
            cut.field === 'pT' &&
            item.dparams?.length >= 5
          ) {
            val = Math.abs(1 / item.dparams[4]) * Math.sin(item.dparams[3]);
          }
          return val === undefined || val === null || cut.cutPassed(val);
        }),
    );
  }

  /**
   * Get metadata associated to the displayed event (experiment info, time, run, event...).
   * @returns Metadata of the displayed event.
   */
  public getEventMetadata(): any[] {
    if (this.configuration.eventDataLoader) {
      return this.configuration.eventDataLoader.getEventMetadata();
    }
    return [];
  }

  /**
   * Enables calling specified event display methods in console.
   */
  private enableEventDisplayConsole() {
    // Defining an EventDisplay object in window to access methods through console
    window.EventDisplay = {
      loadGLTFGeometry: (sceneUrl: string, name: string) => {
        this.loadGLTFGeometry(sceneUrl, name);
      },
      loadOBJGeometry: (
        filename: string,
        name: string,
        colour: any,
        menuNodeName: string,
        doubleSided: boolean,
      ) => {
        this.loadOBJGeometry(filename, name, colour, menuNodeName, doubleSided);
      },
      loadJSONGeometry: (
        json: string | { [key: string]: any },
        name: string,
        menuNodeName: string,
        scale?: number,
        doubleSided?: boolean,
        initiallyVisible: boolean = true,
      ) => {
        this.loadJSONGeometry(
          json,
          name,
          menuNodeName,
          scale,
          doubleSided,
          initiallyVisible,
        );
      },
      buildGeometryFromParameters: (parameters: { [key: string]: any }) =>
        this.buildGeometryFromParameters(parameters),
      scene: this.getThreeManager().getSceneManager().getScene(),
      on: (eventName: string, callback: (data: any) => void) =>
        this.on(eventName, callback),
      emit: (eventName: string, data?: any) => this.emit(eventName, data),
    };
  }

  /**
   * Sets the renderer to be used to render the event display on the overlayed canvas.
   * @param overlayCanvas An HTML canvas on which the overlay renderer is to be set.
   */
  public setOverlayRenderer(overlayCanvas: HTMLCanvasElement) {
    this.graphicsLibrary.setOverlayRenderer(overlayCanvas);
  }

  /**
   * Initializes the object which will show information of the selected geometry/event data.
   * @param selectedObject Object to display the data.
   */
  public allowSelection(selectedObject: { name: string; attributes: any[] }) {
    this.graphicsLibrary.setSelectedObjectDisplay(selectedObject);
  }

  /**
   * Toggles the ability of selecting geometries/event data by clicking on the screen.
   * @param enable Value to enable or disable the functionality.
   */
  public enableSelecting(enable: boolean) {
    this.graphicsLibrary.enableSelecting(enable);
  }

  /**
   * Fixes the camera position of the overlay view.
   * @param fixed Whether the overlay view is to be fixed or not.
   */
  public fixOverlayView(fixed: boolean) {
    this.graphicsLibrary.fixOverlayView(fixed);
  }

  /**
   * Get the uuid of the currently selected object.
   * @returns uuid of the currently selected object.
   */
  public getActiveObjectId(): ActiveVariable<string> {
    return this.graphicsLibrary.getActiveObjectId();
  }

  /**
   * Move the camera to look at the object with the given uuid
   * and highlight it.
   * @param uuid uuid of the object.
   * @param detector whether the function is for detector objects or event data.
   */
  public lookAtObject(uuid: string, detector: boolean = false) {
    if (detector == true) {
      this.graphicsLibrary.lookAtObject(uuid, true);
      this.graphicsLibrary.highlightObject(uuid, true);
    } else {
      this.graphicsLibrary.lookAtObject(uuid);
      this.graphicsLibrary.highlightObject(uuid);
    }
  }

  /**
   * Highlight the object with the given uuid by giving it an outline.
   * @param uuid uuid of the object.
   * @param detector whether the function is for detector objects or event data.
   */
  public highlightObject(uuid: string, detector: boolean = false) {
    if (detector == true) {
      this.graphicsLibrary.highlightObject(uuid, true);
    } else {
      this.graphicsLibrary.highlightObject(uuid, false);
    }
  }

  /**
   * Enable highlighting of the objects.
   */
  public enableHighlighting() {
    this.graphicsLibrary.enableHighlighting();
  }

  /**
   * Disable highlighting of the objects.
   */
  public disableHighlighting() {
    this.graphicsLibrary.disableHighlighting();
  }

  /**
   * Enable keyboard controls for the event display.
   */
  public enableKeyboardControls() {
    this.ui.enableKeyboardControls();
    this.graphicsLibrary.enableKeyboardControls();

    // Remove previous event navigation listener if exists
    if (this.eventNavKeydownHandler) {
      document.removeEventListener('keydown', this.eventNavKeydownHandler);
    }

    // Shift+ArrowRight = next event, Shift+ArrowLeft = previous event
    this.eventNavKeydownHandler = (e: KeyboardEvent) => {
      if (
        !e.shiftKey ||
        isEditableTarget(e.target) ||
        (e.target instanceof Element && e.target.hasAttribute('tabindex'))
      ) {
        return;
      }

      if (e.code === 'ArrowRight') {
        e.preventDefault();
        this.nextEvent();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        this.previousEvent();
      }
    };
    document.addEventListener('keydown', this.eventNavKeydownHandler);

    // Remove previous session recording listener if exists
    if (this.sessionRecordKeydownHandler) {
      document.removeEventListener('keydown', this.sessionRecordKeydownHandler);
    }

    // Shift+S = toggle session recording
    this.sessionRecordKeydownHandler = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code !== 'KeyS' || isEditableTarget(e.target)) return;

      e.preventDefault();
      this.getSessionManager().toggleRecording();
    };
    document.addEventListener('keydown', this.sessionRecordKeydownHandler);
  }

  /**
   * Animate the camera through the event scene.
   * @param startPos Start position of the translation animation.
   * @param tweenDuration Duration of each tween in the translation animation.
   * @param onAnimationEnd Callback when the last animation ends.
   */
  public animateThroughEvent(
    startPos: number[],
    tweenDuration: number,
    onAnimationEnd?: () => void,
  ) {
    this.graphicsLibrary.animateThroughEvent(
      startPos,
      tweenDuration,
      onAnimationEnd,
    );
  }

  /**
   * Animate scene by animating camera through the scene and animating event collision.
   * @param animationPreset Preset for animation including positions to go through and
   * event collision animation options.
   * @param onEnd Function to call when the animation ends.
   */
  public animatePreset(animationPreset: AnimationPreset, onEnd?: () => void) {
    this.graphicsLibrary.animatePreset(animationPreset, onEnd);
  }

  /**
   * Animate the propagation and generation of event data with particle collison.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Function to call when all animations have ended.
   */
  public animateEventWithCollision(tweenDuration: number, onEnd?: () => void) {
    this.graphicsLibrary.animateEventWithCollision(tweenDuration, onEnd);
  }

  /**
   * Animate the propagation and generation of event data
   * using clipping planes after particle collison.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Function to call when all animations have ended.
   */
  public animateClippingWithCollision(
    tweenDuration: number,
    onEnd?: () => void,
  ) {
    this.graphicsLibrary.animateClippingWithCollision(tweenDuration, onEnd);
  }

  /**
   * Add label to a 3D object.
   * @param label Label to add to the event object.
   * @param collection Collection the event object is a part of.
   * @param indexInCollection Event object's index in collection.
   * @param uuid UUID of the three.js object.
   */
  public addLabelToObject(
    label: string,
    collection: string,
    indexInCollection: number,
    uuid: string,
  ) {
    if (!this.configuration.eventDataLoader) {
      return;
    }

    const labelId = this.configuration.eventDataLoader.addLabelToEventObject(
      label,
      collection,
      indexInCollection,
    );

    // Remove the label if the string is empty
    if (!label) {
      this.ui.removeLabel(labelId, true);
      return;
    }

    this.ui.addLabel(labelId);
    this.graphicsLibrary.addLabelToObject(label, uuid, labelId);
  }

  /**
   * Reset/remove all labels.
   */
  public resetLabels() {
    // labelsObject[EventDataType][Collection][Index]
    if (!this.configuration.eventDataLoader) {
      return;
    }
    const labelsObject = this.configuration.eventDataLoader.getLabelsObject();
    for (const eventDataType in labelsObject) {
      for (const collection in labelsObject[eventDataType]) {
        for (const index in labelsObject[eventDataType][collection]) {
          const labelId = getLabelTitle(eventDataType, collection, index);
          this.ui.removeLabel(labelId, true);

          delete labelsObject[eventDataType][collection][index];
        }
      }
    }
  }
}
