/**
 * @jest-environment jsdom
 */
import { EventDisplay } from '../../../event-display';
import { JiveXMLLoader } from '../../../loaders/jivexml-loader';
import { URLOptionsManager } from '../../../managers/url-options-manager';
import {
  CommandRegistry,
  COMMAND_EXECUTED_EVENT,
} from '../../../managers/command-registry';

function makeEventDisplay(): EventDisplay {
  const ed = Object.create(EventDisplay.prototype) as EventDisplay;
  (ed as any).eventBus = new Map();
  (ed as any).eventBusWildcard = new Set();
  (ed as any).commandRegistry = null;
  (ed as any).ui = { setDarkTheme: jest.fn() };
  (ed as any).graphicsLibrary = { revertMainCamera: jest.fn() };
  (ed as any).stateManager = {};
  (ed as any).nextEvent = jest.fn();
  (ed as any).eventsData = { evt1: {} };
  (ed as any).getCollection = jest.fn(() => [{ uuid: 'u0' }, { uuid: 'u1' }]);
  return ed;
}

describe('EventDisplay command registry wiring', () => {
  it('returns a singleton registry populated with defaults', () => {
    const ed = makeEventDisplay();
    const reg = ed.getCommandRegistry();
    expect(reg).toBeInstanceOf(CommandRegistry);
    expect(ed.getCommandRegistry()).toBe(reg);
    expect(reg.list().length).toBeGreaterThan(10);
  });

  it('emits command-executed on the real bus when a command runs', async () => {
    const ed = makeEventDisplay();
    const seen: any[] = [];
    ed.on(COMMAND_EXECUTED_EVENT, (d) => seen.push(d));
    await ed.getCommandRegistry().execute('next-event');
    expect((ed as any).nextEvent).toHaveBeenCalled();
    expect(seen).toHaveLength(1);
    expect(seen[0].name).toBe('next-event');
  });

  it('buildCommandHost.resolveObject maps collection+index to uuid', () => {
    const ed = makeEventDisplay();
    const host = (ed as any).buildCommandHost();
    expect(host.resolveObject('Tracks', 1)).toEqual({ uuid: 'u1' });
    expect(host.resolveObject('Tracks', 9)).toBeUndefined();
  });

  it('describe-event and next-event see a single JiveXML event loaded by URLOptionsManager', async () => {
    const originalFetch = window.fetch;
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const loader = new JiveXMLLoader();
      const ed = Object.create(EventDisplay.prototype) as EventDisplay;
      Object.assign(ed as any, {
        configuration: { eventDataLoader: loader },
        currentEventKey: null,
        eventBus: new Map(),
        eventBusWildcard: new Set(),
        onEventsChange: [],
        onDisplayedEventChange: [],
        onStateChange: [],
        stateChangeTimeout: null,
        commandRegistry: null,
        infoLogger: { add: jest.fn() },
        ui: {
          addEventDataFolder: jest.fn(),
          addLabelsFolder: jest.fn(),
          addEventDataTypeFolder: jest.fn(),
          addCollection: jest.fn(),
          getUIMenus: jest.fn(() => []),
          loadEventFolderPhoenixMenuState: jest.fn(),
        },
        graphicsLibrary: {
          clearEventData: jest.fn(),
          refreshFixedOverlay: jest.fn(),
          addEventDataTypeGroup: jest.fn(),
          getSceneManager: jest.fn(() => ({
            clearLabels: jest.fn(),
          })),
        },
        stateManager: {},
      });
      jest.spyOn(ed, 'resetLabels').mockImplementation(() => {});
      jest.spyOn(ed, 'triggerStateChange').mockImplementation(() => {});

      const xml =
        '<?xml version="1.0"?><Event eventNumber="2327102923" runNumber="336567" lumiBlock="794" dateTime="2017-09-25 15:38:38 CEST"></Event>';
      window.fetch = jest.fn().mockResolvedValue({
        status: 200,
        text: async () => xml,
      }) as any;

      const manager: any = new URLOptionsManager(ed, ed.configuration);
      await manager.handleJiveXMLEvent(
        'assets/files/JiveXML/JiveXML_336567_2327102923.xml',
      );

      expect(await ed.getCommandRegistry().execute('describe-event')).toEqual({
        ok: true,
        result: {
          eventKey: 'JiveXML_336567_2327102923.xml',
          metadata: [
            {
              label: 'Run / Event / LumiBlock',
              value: '336567 / 2327102923 / 794',
            },
            {
              label: 'Data recorded',
              value: '2017-09-25 15:38:38 CEST',
            },
          ],
        },
      });
      expect((await ed.getCommandRegistry().execute('next-event')).ok).toBe(
        true,
      );
      expect((await ed.getCommandRegistry().execute('previous-event')).ok).toBe(
        true,
      );
    } finally {
      window.fetch = originalFetch;
      logSpy.mockRestore();
    }
  });
});
