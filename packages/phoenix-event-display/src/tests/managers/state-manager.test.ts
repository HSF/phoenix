/**
 * @jest-environment jsdom
 */
import { PhoenixMenuNode } from '../../managers/ui-manager/phoenix-menu/phoenix-menu-node';
import { StateManager } from '../../managers/state-manager';
import { PerspectiveCamera } from 'three';
import { EventDisplay } from '../../event-display';
import * as file from '../../helpers/file';

jest.mock('../../event-display');

describe('StateManager', () => {
  let stateManager: StateManager;

  beforeEach(() => {
    stateManager = new StateManager();
  });

  afterEach(() => {
    stateManager = undefined;
  });

  it('should create an instance', () => {
    expect(stateManager).toBeTruthy();
  });

  it('should get the same instance of StateManager each time we create a new object', () => {
    expect(new StateManager()).toBe(stateManager);
    expect(StateManager.getInstance()).toBe(stateManager);
  });

  it('should set the root node of Phoenix menu', () => {
    const phoenixMenuRoot = new PhoenixMenuNode('root');
    stateManager.setPhoenixMenuRoot(phoenixMenuRoot);
    expect(stateManager.phoenixMenuRoot).toBe(phoenixMenuRoot);
  });

  it('should save the state of the event display as JSON', () => {
    stateManager.activeCamera = new PerspectiveCamera();
    global.URL.createObjectURL = jest.fn();

    jest.spyOn(stateManager.phoenixMenuRoot, 'getNodeState');
    jest.spyOn(file, 'saveFile');

    stateManager.saveStateAsJSON();

    expect(stateManager.phoenixMenuRoot.getNodeState).toHaveBeenCalled();
    expect(file.saveFile).toHaveBeenCalled();

    expect(stateManager.eventMetadata.runNumber).toBe('000');
    expect(stateManager.eventMetadata.eventNumber).toBe('000');
  });

  it('should not throw when the loaded state file is not valid JSON', () => {
    const phoenixMenuRoot = new PhoenixMenuNode('root');
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    // Feed the 'Load state' button a malformed file.
    jest
      .spyOn(file, 'loadFile')
      .mockImplementation((onFileRead) => onFileRead('not json'));
    const loadSpy = jest.spyOn(stateManager, 'loadStateFromJSON');

    stateManager.setPhoenixMenuRoot(phoenixMenuRoot);
    const loadStateButton = phoenixMenuRoot.configs.find(
      (config: any) => config.label === 'Load state',
    ) as any;

    expect(() => loadStateButton.onClick()).not.toThrow();
    expect(loadSpy).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalled();
  });

  it('should load the state of the event display from JSON', () => {
    stateManager.phoenixMenuRoot = new PhoenixMenuNode('root');

    const jsonData = {
      eventDisplay: {
        startClippingAngle: 0,
        openingClippingAngle: 0,
        cameraPosition: { x: 1, y: 2, z: 3 },
      },
    };

    const uiManager = {
      setClipping: jest.fn(),
      rotateStartAngleClipping: jest.fn(),
      rotateOpeningAngleClipping: jest.fn(),
    };
    stateManager.eventDisplay = {
      getUIManager: () => uiManager,
    } as any;
    jest.spyOn(stateManager, 'setClippingEnabled');

    stateManager.loadStateFromJSON(JSON.stringify(jsonData));

    // saveStateAsJSON() writes null for both angles when clipping is off,
    // so 0/0 can only come from a state saved with clipping on.
    expect(stateManager.setClippingEnabled).toHaveBeenCalledWith(true);
    expect(uiManager.setClipping).toHaveBeenCalledWith(true);
    expect(uiManager.rotateStartAngleClipping).toHaveBeenCalledWith(0);
    expect(uiManager.rotateOpeningAngleClipping).toHaveBeenCalledWith(0);
  });

  it('should disable clipping when the state was saved with clipping off', () => {
    const uiManager = {
      setClipping: jest.fn(),
      rotateStartAngleClipping: jest.fn(),
      rotateOpeningAngleClipping: jest.fn(),
    };
    stateManager.eventDisplay = {
      getUIManager: () => uiManager,
    } as any;
    // Clipping is on before the state is loaded
    stateManager.setClippingEnabled(true);

    // saveStateAsJSON() writes null for both angles when clipping is off
    stateManager.loadStateFromJSON({
      eventDisplay: { startClippingAngle: null, openingClippingAngle: null },
    });

    expect(stateManager.clippingEnabled.value).toBe(false);
    expect(uiManager.setClipping).toHaveBeenCalledWith(false);
    expect(uiManager.setClipping).not.toHaveBeenCalledWith(true);
    expect(uiManager.rotateStartAngleClipping).not.toHaveBeenCalled();
    expect(uiManager.rotateOpeningAngleClipping).not.toHaveBeenCalled();
  });

  it('should leave clipping as it is when the state has no clipping angles', () => {
    const uiManager = {
      setClipping: jest.fn(),
      rotateStartAngleClipping: jest.fn(),
      rotateOpeningAngleClipping: jest.fn(),
    };
    stateManager.eventDisplay = {
      getUIManager: () => uiManager,
    } as any;
    stateManager.setClippingEnabled(true);

    // e.g. a hand-written state that only sets the camera
    stateManager.loadStateFromJSON({ eventDisplay: {} });

    expect(stateManager.clippingEnabled.value).toBe(true);
    expect(uiManager.setClipping).not.toHaveBeenCalled();
  });

  it('should restore a start clipping angle of 0 from JSON', () => {
    const uiManager = {
      setClipping: jest.fn(),
      rotateStartAngleClipping: jest.fn(),
      rotateOpeningAngleClipping: jest.fn(),
    };
    stateManager.eventDisplay = {
      getUIManager: () => uiManager,
    } as any;

    stateManager.loadStateFromJSON({
      eventDisplay: { startClippingAngle: 0, openingClippingAngle: 180 },
    });

    expect(uiManager.setClipping).toHaveBeenCalledWith(true);
    expect(uiManager.rotateStartAngleClipping).toHaveBeenCalledWith(0);
    expect(uiManager.rotateOpeningAngleClipping).toHaveBeenCalledWith(180);
  });

  it('should set the state of clipping', () => {
    stateManager.setClippingEnabled(true);
    expect(stateManager.clippingEnabled.value).toBe(true);

    stateManager.setClippingEnabled(false);
    expect(stateManager.clippingEnabled.value).toBe(false);
  });

  it('should set the start clipping angle of clipping', () => {
    stateManager.setStartClippingAngle(0);
    expect(stateManager.startClippingAngle.value).toBe(0);

    stateManager.setStartClippingAngle(90);
    expect(stateManager.startClippingAngle.value).toBe(90);
  });

  it('should get the start clipping angle of clipping', () => {
    stateManager.setStartClippingAngle(70);
    expect(stateManager.getStartClippingAngle()).toBe(70);

    stateManager.setStartClippingAngle(88);
    expect(stateManager.getStartClippingAngle()).toBe(88);
  });

  it('should set the opening clipping angle of clipping', () => {
    stateManager.setOpeningClippingAngle(50);
    expect(stateManager.openingClippingAngle.value).toBe(50);

    stateManager.setOpeningClippingAngle(100);
    expect(stateManager.openingClippingAngle.value).toBe(100);
  });

  it('should get the opening clipping angle of clipping', () => {
    stateManager.setOpeningClippingAngle(70);
    expect(stateManager.getOpeningClippingAngle()).toBe(70);

    stateManager.setOpeningClippingAngle(80);
    expect(stateManager.getOpeningClippingAngle()).toBe(80);
  });

  it('should set the scene camera for state', () => {
    const camera = new PerspectiveCamera();
    stateManager.setCamera(camera);
    expect(stateManager.activeCamera).toBe(camera);
  });

  it('should set the event display for state', () => {
    const eventDisplay = new EventDisplay();
    stateManager.setEventDisplay(eventDisplay);
    expect(stateManager.eventDisplay).toBe(eventDisplay);
  });

  describe('cut state serialization', () => {
    let mockPhoenixMenuUI: any;
    let mockUIManager: any;

    beforeEach(() => {
      mockPhoenixMenuUI = {
        getCollectionCuts: jest.fn().mockReturnValue({}),
        setCollectionCuts: jest.fn(),
        reapplyCollectionCuts: jest.fn(),
      };
      mockUIManager = {
        getPhoenixMenuUI: jest.fn().mockReturnValue(mockPhoenixMenuUI),
        setClipping: jest.fn(),
        rotateStartAngleClipping: jest.fn(),
        rotateOpeningAngleClipping: jest.fn(),
      };
      // Wire the mock eventDisplay to return our mock UIManager
      (stateManager as any).eventDisplay = {
        getUIManager: jest.fn().mockReturnValue(mockUIManager),
        getThreeManager: jest.fn().mockReturnValue({
          getControlsManager: jest.fn().mockReturnValue({
            getMainControls: jest.fn().mockReturnValue({
              target: { toArray: jest.fn().mockReturnValue([0, 0, 0]) },
            }),
          }),
        }),
      };
      stateManager.activeCamera = {
        position: { toArray: jest.fn().mockReturnValue([0, 0, 0]) },
      } as any;
    });

    it('should include a cuts key in getStateAsJSON output', () => {
      const state = stateManager.getStateAsJSON();
      expect(state).toHaveProperty('cuts');
    });

    it('should serialize active cuts from the registry', () => {
      const { Cut } = jest.requireActual('../../lib/models/cut.model');
      const cut = new Cut('eta', -0.5, 0.5, 0.1, true, true);
      mockPhoenixMenuUI.getCollectionCuts.mockReturnValue({ Tracks: [cut] });

      const state = stateManager.getStateAsJSON();

      expect(state['cuts']['Tracks']).toHaveLength(1);
      expect(state['cuts']['Tracks'][0].field).toBe('eta');
      expect(state['cuts']['Tracks'][0].minValue).toBe(-0.5);
    });

    it('should return empty cuts object when registry is empty', () => {
      mockPhoenixMenuUI.getCollectionCuts.mockReturnValue({});
      const state = stateManager.getStateAsJSON();
      expect(state['cuts']).toEqual({});
    });

    it('should return empty cuts when PhoenixMenuUI is unavailable', () => {
      mockUIManager.getPhoenixMenuUI.mockReturnValue(undefined);
      const state = stateManager.getStateAsJSON();
      expect(state['cuts']).toEqual({});
    });

    it('should exclude collections where all cuts are inactive', () => {
      const { Cut } = jest.requireActual('../../lib/models/cut.model');
      const cut = new Cut('phi', -3.14, 3.14);
      cut.minCutActive = false;
      cut.maxCutActive = false;
      mockPhoenixMenuUI.getCollectionCuts.mockReturnValue({ Tracks: [cut] });

      const state = stateManager.getStateAsJSON();
      expect(state['cuts']).toEqual({});
    });

    it('should call setCollectionCuts with reconstructed Cut instances on loadStateFromJSON', () => {
      stateManager.loadStateFromJSON({
        cuts: {
          Tracks: [
            {
              field: 'eta',
              minValue: -0.5,
              maxValue: 0.5,
              step: 0.1,
              minCutActive: true,
              maxCutActive: true,
            },
          ],
        },
      });

      expect(mockPhoenixMenuUI.setCollectionCuts).toHaveBeenCalledWith(
        'Tracks',
        expect.arrayContaining([
          expect.objectContaining({ field: 'eta', minValue: -0.5 }),
        ]),
      );
    });

    it('should keep cut bounds fitted to the loaded event when the saved handles were not moved', () => {
      const { Cut } = jest.requireActual('../../lib/models/cut.model');
      const cut = new Cut('energy', 0, 856700, 1);
      cut.getConfigRangeSlider(jest.fn());
      mockPhoenixMenuUI.getCollectionCuts.mockReturnValue({ Tracks: [cut] });

      stateManager.loadStateFromJSON({
        cuts: {
          Tracks: [
            {
              field: 'energy',
              minValue: 0,
              maxValue: 10000,
              step: 1,
              minCutActive: true,
              maxCutActive: true,
              defaults: {
                minValue: 0,
                maxValue: 10000,
                minCutActive: true,
                maxCutActive: true,
              },
            },
          ],
        },
      });

      const restored = mockPhoenixMenuUI.setCollectionCuts.mock.calls[0][1][0];
      expect(restored).toBe(cut);
      expect(cut.minValue).toBe(0);
      expect(cut.maxValue).toBe(856700);
      expect(cut.configRangeSlider.value).toBe(0);
      expect(cut.configRangeSlider.highValue).toBe(856700);
      expect(cut.configRangeSlider.min).toBe(0);
      expect(cut.configRangeSlider.max).toBe(856700);

      cut.reset();
      expect(cut.minValue).toBe(0);
      expect(cut.maxValue).toBe(856700);
    });

    it('should restore a saved cut handle the user moved onto the loaded event', () => {
      const { Cut } = jest.requireActual('../../lib/models/cut.model');
      const cut = new Cut('energy', 0, 856700, 1);
      cut.getConfigRangeSlider(jest.fn());
      mockPhoenixMenuUI.getCollectionCuts.mockReturnValue({ Tracks: [cut] });

      stateManager.loadStateFromJSON({
        cuts: {
          Tracks: [
            {
              field: 'energy',
              minValue: 2500,
              maxValue: 10000,
              step: 1,
              minCutActive: true,
              maxCutActive: false,
              defaults: {
                minValue: 0,
                maxValue: 10000,
                minCutActive: true,
                maxCutActive: true,
              },
            },
          ],
        },
      });

      expect(cut.minValue).toBe(2500);
      expect(cut.maxValue).toBe(856700);
      expect(cut.minCutActive).toBe(true);
      expect(cut.maxCutActive).toBe(false);
      expect(cut.configRangeSlider.value).toBe(2500);
      expect(cut.configRangeSlider.highValue).toBe(856700);
      expect(cut.configRangeSlider.enableMax).toBe(false);

      cut.reset();
      expect(cut.minValue).toBe(0);
      expect(cut.maxValue).toBe(856700);
    });

    it('should not restore legacy saved boundaries over fitted cut bounds after menu restore', () => {
      const { Cut } = jest.requireActual('../../lib/models/cut.model');
      const cut = new Cut('energy', 0, 856700, 1);
      mockPhoenixMenuUI.getCollectionCuts.mockReturnValue({ Tracks: [cut] });
      (stateManager as any).phoenixMenuRoot = {
        loadStateFromJSON: jest.fn(),
        configActive: false,
      };

      stateManager.loadStateFromJSON({
        phoenixMenu: {},
        cuts: {
          Tracks: [
            {
              field: 'energy',
              minValue: 0,
              maxValue: 10000,
              step: 1,
              minCutActive: true,
              maxCutActive: true,
            },
          ],
        },
      });

      expect(cut.minValue).toBe(0);
      expect(cut.maxValue).toBe(856700);
      (stateManager as any).phoenixMenuRoot = undefined;
    });

    it('should call reapplyCollectionCuts once after restoring cuts', () => {
      stateManager.loadStateFromJSON({
        cuts: {
          Tracks: [
            {
              field: 'eta',
              minValue: -0.5,
              maxValue: 0.5,
              step: 0.1,
              minCutActive: true,
              maxCutActive: true,
            },
          ],
        },
      });
      expect(mockPhoenixMenuUI.reapplyCollectionCuts).toHaveBeenCalledTimes(1);
    });

    it('should not call cut methods when no cuts key is present in JSON', () => {
      stateManager.loadStateFromJSON({ eventDisplay: {} });
      expect(mockPhoenixMenuUI.setCollectionCuts).not.toHaveBeenCalled();
      expect(mockPhoenixMenuUI.reapplyCollectionCuts).not.toHaveBeenCalled();
    });

    it('should not throw when PhoenixMenuUI is unavailable during restore', () => {
      mockUIManager.getPhoenixMenuUI.mockReturnValue(undefined);
      expect(() =>
        stateManager.loadStateFromJSON({
          cuts: {
            Tracks: [
              {
                field: 'eta',
                minValue: -0.5,
                maxValue: 0.5,
                step: 0.1,
                minCutActive: true,
                maxCutActive: true,
              },
            ],
          },
        }),
      ).not.toThrow();
    });
  });

  describe('undo / redo history', () => {
    it('records snapshots, supports undo/redo, and ignores duplicate snapshots', () => {
      stateManager.clearHistory();
      let currentState = { cuts: { Tracks: [{ field: 'eta', minValue: 0 }] } };
      jest
        .spyOn(stateManager, 'getStateAsJSON')
        .mockImplementation(() => currentState);
      const loadSpy = jest
        .spyOn(stateManager, 'loadStateFromJSON')
        .mockImplementation((json: any) => {
          currentState = typeof json === 'string' ? JSON.parse(json) : json;
        });

      expect(stateManager.canUndo()).toBe(false);
      expect(stateManager.undo()).toBe(false);

      stateManager.recordSnapshot();
      stateManager.recordSnapshot(); // duplicate ignored
      currentState = { cuts: { Tracks: [{ field: 'eta', minValue: 2 }] } };

      expect(stateManager.canUndo()).toBe(true);
      expect(stateManager.undo()).toBe(true);
      expect(currentState.cuts.Tracks[0].minValue).toBe(0);
      expect(stateManager.canRedo()).toBe(true);

      expect(stateManager.redo()).toBe(true);
      expect(currentState.cuts.Tracks[0].minValue).toBe(2);
      expect(stateManager.canRedo()).toBe(false);
      expect(loadSpy).toHaveBeenCalledTimes(2);
    });

    it('ignores recordSnapshot calls triggered while restoring via undo/redo', () => {
      stateManager.clearHistory();
      let currentState = { cuts: { Tracks: [{ field: 'eta', minValue: 0 }] } };
      jest
        .spyOn(stateManager, 'getStateAsJSON')
        .mockImplementation(() => currentState);
      jest
        .spyOn(stateManager, 'loadStateFromJSON')
        .mockImplementation((json: any) => {
          currentState = typeof json === 'string' ? JSON.parse(json) : json;
          // Simulate a menu toggle/cut callback firing during restore.
          stateManager.recordSnapshot();
        });

      stateManager.recordSnapshot();
      currentState = { cuts: { Tracks: [{ field: 'eta', minValue: 5 }] } };

      expect(stateManager.undo()).toBe(true);
      expect(stateManager.canUndo()).toBe(false);
      expect(stateManager.canRedo()).toBe(true);
    });

    it('registers Undo and Redo buttons on the Phoenix menu root', () => {
      const addedLabels: string[] = [];
      const mockRoot: any = {
        addConfig(cfg: any) {
          addedLabels.push(cfg.label);
          return this;
        },
      };

      stateManager.setPhoenixMenuRoot(mockRoot);

      expect(addedLabels).toContain('Undo');
      expect(addedLabels).toContain('Redo');
    });
  });
});
