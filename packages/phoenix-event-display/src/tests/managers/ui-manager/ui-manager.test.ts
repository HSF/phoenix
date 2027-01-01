/**
 * @jest-environment jsdom
 */
import { Group, Mesh, Scene } from 'three';
import { ThreeManager } from '../../../managers/three-manager';
import { SceneManager } from '../../../managers/three-manager/scene-manager';
import { UIManager } from '../../../managers/ui-manager';
import { StateManager } from '../../../managers/state-manager';
import { PhoenixMenuNode } from '../../../managers/ui-manager/phoenix-menu/phoenix-menu-node';
import { PhoenixMenuUI } from '../../../managers/ui-manager/phoenix-menu/phoenix-menu-ui';
import { getDefaultObjectTypeConfigs } from '../../../loaders/object-type-registry';

describe('UIManager theme and auto-rotate state', () => {
  let three: any;
  let controls: { autoRotate: boolean };
  let ui: UIManager;

  const pressShift = (code: string, target: HTMLElement = document.body) =>
    target.dispatchEvent(
      new KeyboardEvent('keydown', { code, shiftKey: true, bubbles: true }),
    );

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

    // Real ThreeManager keyboard handling, only the controls are stubbed.
    controls = { autoRotate: false };
    three = Object.create(ThreeManager.prototype);
    three.controlsManager = { getMainControls: () => controls };
    three.setDarkColor = jest.fn();
    three.enableKeyboardControls();

    ui = new UIManager(three);
    ui.enableKeyboardControls();
  });

  afterEach(() => {
    ui.cleanup();
    document.removeEventListener('keydown', three.keydownHandler);
  });

  it.each(['input', 'textarea', 'select', 'contenteditable'])(
    'ignores theme and auto-rotate shortcuts in %s',
    (kind) => {
      const target = document.createElement(
        kind === 'contenteditable' ? 'div' : kind,
      );
      if (kind === 'contenteditable') {
        // jsdom does not compute isContentEditable.
        Object.defineProperty(target, 'isContentEditable', { value: true });
      }
      ui.setDarkTheme(false);
      document.body.appendChild(target);
      pressShift('KeyT', target);
      pressShift('KeyR', target);
      target.remove();

      expect(ui.getDarkTheme()).toBe(false);
      expect(controls.autoRotate).toBe(false);
    },
  );

  it.each(['ctrlKey', 'metaKey', 'altKey'])(
    'leaves theme and auto-rotate alone with %s held',
    (modifier) => {
      ui.setDarkTheme(false);

      for (const code of ['KeyT', 'KeyR']) {
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', {
            code,
            shiftKey: true,
            [modifier]: true,
            bubbles: true,
          }),
        );
      }

      expect(ui.getDarkTheme()).toBe(false);
      expect(controls.autoRotate).toBe(false);
    },
  );

  describe('dark theme', () => {
    it('should report the theme it was last set to', () => {
      ui.setDarkTheme(true);
      expect(ui.getDarkTheme()).toBe(true);

      ui.setDarkTheme(false);
      expect(ui.getDarkTheme()).toBe(false);
    });

    it('should switch the theme back and forth with Shift+T', () => {
      ui.setDarkTheme(false);

      pressShift('KeyT');
      expect(ui.getDarkTheme()).toBe(true);
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
      expect(localStorage.getItem('theme')).toBe('dark');
      expect(three.setDarkColor).toHaveBeenLastCalledWith(true);

      pressShift('KeyT');
      expect(ui.getDarkTheme()).toBe(false);
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
      expect(localStorage.getItem('theme')).toBe('light');
      expect(three.setDarkColor).toHaveBeenLastCalledWith(false);

      pressShift('KeyT');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    it('should toggle relative to a theme set from elsewhere', () => {
      ui.setDarkTheme(false);
      // e.g. the theme icon or a command, not the keyboard
      ui.setDarkTheme(true);

      pressShift('KeyT');

      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });
  });

  describe('auto rotate', () => {
    it('should report the flag that Shift+R toggles', () => {
      expect(ui.getAutoRotate()).toBe(false);

      pressShift('KeyR');
      expect(controls.autoRotate).toBe(true);
      expect(ui.getAutoRotate()).toBe(true);

      pressShift('KeyR');
      expect(ui.getAutoRotate()).toBe(false);
    });

    it('should report what setAutoRotate sets', () => {
      ui.setAutoRotate(true);
      expect(ui.getAutoRotate()).toBe(true);

      ui.setAutoRotate(false);
      expect(ui.getAutoRotate()).toBe(false);
    });

    it('should report off before the controls exist', () => {
      three.controlsManager = undefined;

      expect(ui.getAutoRotate()).toBe(false);
    });
  });
});

describe('UIManager cleanup', () => {
  it('should empty the menus, which hold on to the objects of the scene', () => {
    const root = new PhoenixMenuNode('Phoenix Menu');
    const three: any = {
      getSceneManager: () => new SceneManager([]),
      setGeometryClipping: jest.fn(),
    };
    const ui = new UIManager(three);
    ui['uiMenus'] = [new PhoenixMenuUI(root, three)];
    ui.addGeometry(new Mesh());
    expect(root.children).toHaveLength(1);

    ui.cleanup();

    expect(root.children).toHaveLength(0);
    expect(ui.getUIMenus()).toHaveLength(0);
  });
});

describe('UIManager clipping shortcut', () => {
  let three: any;
  let ui: UIManager;
  let stateManager: StateManager;
  let localClipping: boolean;

  /** Press Shift+C with the focus on the given element. */
  const pressShiftC = (target: HTMLElement = document.body) =>
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        code: 'KeyC',
        shiftKey: true,
        bubbles: true,
      }),
    );

  beforeEach(() => {
    stateManager = new StateManager();
    stateManager.resetForViewTransition();

    // Real ThreeManager keyboard handling, only the renderer is stubbed.
    localClipping = false;
    three = Object.create(ThreeManager.prototype);
    three.rendererManager = {
      getLocalClipping: () => localClipping,
      setLocalClippingEnabled: (value: boolean) => (localClipping = value),
    };
    three.setClippingAngle = jest.fn();
    three.enableKeyboardControls();

    ui = new UIManager(three);
    (ui as any).stateManager = stateManager;
    ui.enableKeyboardControls();
  });

  afterEach(() => {
    ui.cleanup();
    document.removeEventListener('keydown', three.keydownHandler);
    stateManager.resetForViewTransition();
  });

  it('should toggle the clipping and keep the state in step with it', () => {
    const onUpdate = jest.fn();
    stateManager.clippingEnabled.onUpdate(onUpdate);

    pressShiftC();
    expect(localClipping).toBe(true);
    expect(stateManager.clippingEnabled.value).toBe(true);
    expect(onUpdate).toHaveBeenLastCalledWith(true);

    pressShiftC();
    expect(localClipping).toBe(false);
    expect(stateManager.clippingEnabled.value).toBe(false);
    expect(onUpdate).toHaveBeenLastCalledWith(false);
  });

  it('should store the angles it clips with', () => {
    pressShiftC();

    expect(three.setClippingAngle).toHaveBeenLastCalledWith(0, 180);
    expect(stateManager.getStartClippingAngle()).toBe(0);
    expect(stateManager.getOpeningClippingAngle()).toBe(180);
  });

  it('should be included in the saved state', () => {
    pressShiftC();

    expect(stateManager.getStateAsJSON()['eventDisplay']).toMatchObject({
      startClippingAngle: 0,
      openingClippingAngle: 180,
    });
  });

  it('should turn off clipping which was turned on from the menu', () => {
    ui.setClipping(true);

    pressShiftC();

    expect(localClipping).toBe(false);
    expect(stateManager.clippingEnabled.value).toBe(false);
  });

  it.each(['ctrlKey', 'metaKey', 'altKey'])(
    'should leave the clipping alone with %s held',
    (modifier) => {
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', {
          code: 'KeyC',
          shiftKey: true,
          [modifier]: true,
          bubbles: true,
        }),
      );

      expect(localClipping).toBe(false);
      expect(stateManager.clippingEnabled.value).toBe(false);
    },
  );

  it('should ignore the shortcut while typing', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);

    pressShiftC(input);
    input.remove();

    expect(localClipping).toBe(false);
    expect(stateManager.clippingEnabled.value).toBe(false);
  });
});

describe('UIManager cut ranges', () => {
  /**
   * Build a UI manager whose scene holds one collection, and capture what the
   * menu is given for it.
   */
  const uiWithCollection = (
    collectionName: string,
    objects: { [key: string]: any }[],
  ) => {
    const scene = new Scene();
    const eventData = new Group();
    eventData.name = SceneManager.EVENT_DATA_ID;
    const collection = new Group();
    collection.name = collectionName;
    for (const userData of objects) {
      const object = new Mesh();
      object.userData = userData;
      collection.add(object);
    }
    eventData.add(collection);
    scene.add(eventData);

    const three: any = Object.create(ThreeManager.prototype);
    three.getSceneManager = () => ({ getScene: () => scene });

    const ui = new UIManager(three);
    const menu = { addCollection: jest.fn() };
    (ui as any).uiMenus = [menu];

    return { ui, menu };
  };

  /** The default cuts the loader offers for a collection type. */
  const defaultCuts = (typeName: string) =>
    getDefaultObjectTypeConfigs()
      .find((config) => config.typeName === typeName)
      .cuts.map((cut) => cut.clone());

  it('should widen the energy cut to the clusters it is applied to', () => {
    // Energies of the clusters in the event which ships with the app, in MeV.
    // The configured range stops at 10000 MeV, i.e. 10 GeV, so it covers only
    // part of the collection.
    const energies = [2231, 8092.86, 50270, 1687, 856700];
    const { ui, menu } = uiWithCollection(
      'CaloCalTopoClusters',
      energies.map((energy) => ({ energy, eta: 1.2, phi: 0.4 })),
    );
    const cuts = defaultCuts('CaloClusters');

    ui.addCollection('CaloClusters', 'CaloCalTopoClusters', cuts);

    const energyCut = cuts.find((cut) => cut.field === 'energy');
    expect(energyCut.maxValue).toBe(856700);
    for (const energy of energies) {
      expect(energyCut.cutPassed(energy)).toBe(true);
    }

    // The menu shows the cut which is applied, so it gets the widened one.
    const [offeredCuts] = menu.addCollection.mock.calls[0].slice(2);
    expect(offeredCuts.find((cut) => cut.field === 'energy').maxValue).toBe(
      856700,
    );
  });

  it('should keep a range which already covers the collection', () => {
    const { ui } = uiWithCollection('Tracks', [
      { phi: -3.129, eta: 1.4, pT: 45280, chi2: 1.2, dof: 12 },
    ]);
    const cuts = defaultCuts('Tracks');

    ui.addCollection('Tracks', 'Tracks', cuts);

    expect(cuts.find((cut) => cut.field === 'phi').maxValue).toBe(3.14);
    expect(cuts.find((cut) => cut.field === 'eta').maxValue).toBe(4);
  });

  it('should read the values of an instanced collection', () => {
    const scene = new Scene();
    const eventData = new Group();
    eventData.name = SceneManager.EVENT_DATA_ID;
    const collection = new Group();
    collection.name = 'Tile';
    const cells = new Mesh();
    cells.userData = { _instanceData: [{ energy: 0.4 }, { energy: 20000 }] };
    collection.add(cells);
    eventData.add(collection);
    scene.add(eventData);

    const three: any = Object.create(ThreeManager.prototype);
    three.getSceneManager = () => ({ getScene: () => scene });
    const ui = new UIManager(three);
    (ui as any).uiMenus = [{ addCollection: jest.fn() }];

    const cuts = defaultCuts('CaloCells');
    ui.addCollection('CaloCells', 'Tile', cuts);

    expect(cuts.find((cut) => cut.field === 'energy').maxValue).toBe(20000);
  });
});
