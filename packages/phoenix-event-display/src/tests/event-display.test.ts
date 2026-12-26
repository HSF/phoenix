/**
 * @jest-environment jsdom
 */
import JSZip from 'jszip';
import { Group, Object3D } from 'three';
import { EventDisplay } from '../event-display';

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

      eventDisplay.parsePhoenixEvents({});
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

    it('should ignore loadEvent calls for keys not in eventsData', () => {
      eventDisplay.parsePhoenixEvents({
        Event1: { eventNumber: 1, runNumber: 1 },
      });

      eventDisplay.loadEvent('UnknownEvent');
      expect(eventDisplay.getCurrentEventKey()).toBe('Event1');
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
