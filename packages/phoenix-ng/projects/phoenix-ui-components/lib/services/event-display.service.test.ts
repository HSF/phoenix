import {
  EventDisplay,
  LOAD_ERROR_EVENT,
  type LoadErrorEvent,
} from 'phoenix-event-display';
import { EventDisplayService } from './event-display.service';

describe('EventDisplayService load errors', () => {
  let service: EventDisplayService;
  let notificationService: { error: jest.Mock };
  let snackBar: { dismiss: jest.Mock };

  const loadError: LoadErrorEvent = {
    source: 'event',
    url: 'https://example.com/data/events.json?version=2',
    reason: 'Bad response from server (404 Not Found)',
  };

  beforeEach(() => {
    notificationService = { error: jest.fn() };
    snackBar = { dismiss: jest.fn() };
    // The constructor of the event display needs WebGL, so build the service
    // without it, with only the event bus, as in the event display tests.
    service = Object.assign(Object.create(EventDisplayService.prototype), {
      ngZone: { runOutsideAngular: (run: () => void) => run() },
      notificationService,
      snackBar,
      eventBus: new Map(),
      eventBusWildcard: new Set(),
    });

    // Leave out the three.js and UI set up, but clean up the last view
    // first like the real init() does.
    jest.spyOn(EventDisplay.prototype, 'init').mockImplementation(function (
      this: any,
    ) {
      if (this.isInitialized) {
        this.cleanup();
      }
      this.isInitialized = true;
    });
    jest
      .spyOn(service, 'getThreeManager')
      .mockReturnValue({ setAnimationLoop: jest.fn() } as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should show a notification for each source of a load error', () => {
    service.init({});

    service.emit(LOAD_ERROR_EVENT, loadError);
    service.emit(LOAD_ERROR_EVENT, {
      source: 'config',
      url: 'config.json',
      reason: 'The server sent an HTML page instead of a JSON file.',
    });
    service.emit(LOAD_ERROR_EVENT, {
      source: 'session',
      url: null,
      reason: 'The replay is not valid.',
    });

    expect(notificationService.error.mock.calls).toEqual([
      [
        'Could not load the event file "events.json": Bad response from server (404 Not Found)',
      ],
      [
        'Could not load the configuration file "config.json": The server sent an HTML page instead of a JSON file.',
      ],
      ['Could not load the session replay: The replay is not valid.'],
    ]);
  });

  it('should show a load error which is emitted before it listens', () => {
    (EventDisplay.prototype.init as jest.Mock).mockImplementation(function (
      this: EventDisplay,
    ) {
      this.emit(LOAD_ERROR_EVENT, loadError);
    });

    service.init({});

    expect(notificationService.error).toHaveBeenCalledTimes(1);
  });

  it('should show load errors after leaving an experiment and opening another', () => {
    service.init({});
    service.cleanup();
    service.init({});
    service.emit(LOAD_ERROR_EVENT, loadError);

    // Opening the next experiment straight away, without cleanup()
    service.init({});
    service.emit(LOAD_ERROR_EVENT, loadError);

    expect(notificationService.error).toHaveBeenCalledTimes(2);
  });

  it('should not show a load error of the previous experiment on the next one', () => {
    service.init({});
    service.emit(LOAD_ERROR_EVENT, loadError);
    expect(notificationService.error).toHaveBeenCalledTimes(1);

    service.cleanup();
    // The open notification of the experiment which is left is closed
    expect(snackBar.dismiss).toHaveBeenCalled();
    // An error of that experiment which arrives late is not shown
    service.emit(LOAD_ERROR_EVENT, loadError);
    service.init({});

    expect(notificationService.error).toHaveBeenCalledTimes(1);
  });
});
