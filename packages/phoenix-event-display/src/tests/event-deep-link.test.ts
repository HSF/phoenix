/**
 * @jest-environment jsdom
 */
import { EventDisplay } from '../event-display';
import { PhoenixLoader } from '../loaders/phoenix-loader';

describe('opening a specific event', () => {
  const events = { first: {}, second: {} };
  let eventDisplay: any;
  let warn: jest.Mock;
  let onLoaded: (() => void)[];

  beforeEach(() => {
    warn = jest.fn();
    onLoaded = [];
    // A bare instance, so that no WebGL context is needed
    eventDisplay = Object.create(EventDisplay.prototype);
    eventDisplay.configuration = { eventDataLoader: new PhoenixLoader() };
    eventDisplay.onEventsChange = [];
    eventDisplay.loadEvent = jest.fn();
    eventDisplay.getInfoLogger = () => ({ add: warn });
    eventDisplay.getLoadingManager = () => ({
      addLoadListenerWithCheck: (listener: () => void) =>
        onLoaded.push(listener),
    });
  });

  it('loads the requested event', () => {
    eventDisplay.parsePhoenixEvents(events, 'second');

    expect(eventDisplay.loadEvent).toHaveBeenCalledWith('second');
    expect(warn).not.toHaveBeenCalled();
  });

  it('loads the first event when none is requested', () => {
    eventDisplay.parsePhoenixEvents(events);

    expect(eventDisplay.loadEvent).toHaveBeenCalledWith('first');
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns and loads the first event for an unknown key', () => {
    eventDisplay.parsePhoenixEvents(events, 'missing');

    expect(eventDisplay.loadEvent).toHaveBeenCalledWith('first');
    // Only once loading has finished, so that later messages do not hide it
    expect(warn).not.toHaveBeenCalled();
    onLoaded.forEach((listener) => listener());
    expect(warn).toHaveBeenCalledWith(expect.any(String), 'Warning');
  });
});
