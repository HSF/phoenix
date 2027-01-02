/**
 * @jest-environment jsdom
 */
import { Group, Object3D } from 'three';
import { SceneManager } from 'phoenix-event-display';
import { KinematicsPanelOverlayComponent } from './kinematics-panel-overlay.component';

/**
 * The anchor click starts the download asynchronously, so revoking the object
 * URL in the same task can cancel it before the browser has taken its own
 * reference to the blob. `saveFile` defers the revoke for exactly this reason
 * (see helpers/file.ts); this panel must do the same.
 */
describe('KinematicsPanelOverlayComponent export', () => {
  const OBJECT_URL = 'blob:phoenix/kinematics';

  const originalCreate = (URL as any).createObjectURL;
  const originalRevoke = (URL as any).revokeObjectURL;

  let createObjectURL: jest.Mock;
  let revokeObjectURL: jest.Mock;

  beforeEach(() => {
    jest.useFakeTimers();
    createObjectURL = jest.fn().mockReturnValue(OBJECT_URL);
    revokeObjectURL = jest.fn();
    // jsdom does not implement the object URL APIs.
    (URL as any).createObjectURL = createObjectURL;
    (URL as any).revokeObjectURL = revokeObjectURL;
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    (URL as any).createObjectURL = originalCreate;
    (URL as any).revokeObjectURL = originalRevoke;
  });

  /**
   * Build a bare instance. `exportTSV` only touches `rows`, `config.columns`
   * and `selectedCollection`, so constructing through Angular DI is
   * unnecessary.
   */
  function makeComponent(): KinematicsPanelOverlayComponent {
    const component: KinematicsPanelOverlayComponent = Object.create(
      KinematicsPanelOverlayComponent.prototype,
    );
    component.rows = [
      { uuid: 'a', values: { pt: 10 } },
      { uuid: 'b', values: { pt: 20 } },
    ] as any;
    component.config = {
      columns: [{ id: 'pt', label: 'pT', unit: 'GeV', precision: 1 }],
    } as any;
    component.selectedCollection = 'Tracks';
    return component;
  }

  it('does not revoke the object URL synchronously', () => {
    const component = makeComponent();

    component.exportTSV();

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    // Revoking here would cancel the download the click just started.
    expect(revokeObjectURL).not.toHaveBeenCalled();

    jest.runAllTimers();

    expect(revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);
  });

  it('revokes every object URL it creates', () => {
    const component = makeComponent();

    component.exportTSV();
    component.exportTSV();
    jest.runAllTimers();

    expect(createObjectURL).toHaveBeenCalledTimes(2);
    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it('does not leave the temporary anchor in the document', () => {
    const component = makeComponent();

    component.exportTSV();
    jest.runAllTimers();

    expect(document.querySelectorAll('a[download]')).toHaveLength(0);
  });
});

describe('KinematicsPanelOverlayComponent data', () => {
  it('should only collect the data while the panel is open', () => {
    const scene = new Group();
    const eventData = new Group();
    eventData.name = SceneManager.EVENT_DATA_ID;
    scene.add(eventData);
    const [shown, hidden] = [new Object3D(), new Object3D()];
    hidden.visible = false;
    eventData.add(shown, hidden);

    let eventChanged: () => void;
    const getCollection = jest
      .fn()
      .mockReturnValue([
        { uuid: shown.uuid },
        { uuid: hidden.uuid },
        { uuid: 'not in the scene' },
      ]);
    const component = new KinematicsPanelOverlayComponent(
      {
        listenToDisplayedEventChange: (callback: () => void) => {
          eventChanged = callback;
          return jest.fn();
        },
        listenToStateChange: () => jest.fn(),
        getActiveObjectId: () => ({ onUpdate: () => jest.fn() }),
        getCollections: () => ({ Tracks: ['Tracks'] }),
        getCollection,
        getThreeManager: () => ({
          getSceneManager: () => ({ getScene: () => scene }),
        }),
      } as any,
      { detectChanges: jest.fn() } as any,
    );
    component.config = { columns: [] } as any;
    component.ngOnInit();

    eventChanged();
    expect(getCollection).not.toHaveBeenCalled();

    component.showKinematics = true;
    expect(getCollection).toHaveBeenCalledTimes(1);
    const isCut = (component as any).allRows.map((row: any) => row.isCut);
    expect(isCut).toEqual([false, true, true]);

    eventChanged();
    expect(getCollection).toHaveBeenCalledTimes(2);
  });

  it('should update the cut rows when a cut changes while the panel is open', () => {
    const scene = new Group();
    const eventData = new Group();
    eventData.name = SceneManager.EVENT_DATA_ID;
    scene.add(eventData);
    const [low, high] = [new Object3D(), new Object3D()];
    eventData.add(low, high);

    let stateChanged: () => void;
    const component = new KinematicsPanelOverlayComponent(
      {
        listenToDisplayedEventChange: () => jest.fn(),
        listenToStateChange: (callback: () => void) => {
          stateChanged = callback;
          return jest.fn();
        },
        getActiveObjectId: () => ({ onUpdate: () => jest.fn() }),
        getCollections: () => ({ Tracks: ['Tracks'] }),
        getCollection: () => [
          { uuid: low.uuid, pT: 1000 },
          { uuid: high.uuid, pT: 5000 },
        ],
        getThreeManager: () => ({
          getSceneManager: () => ({ getScene: () => scene }),
        }),
      } as any,
      { detectChanges: jest.fn() } as any,
    );
    component.ngOnInit();
    component.showKinematics = true;
    const isCut = () => component.rows.map((row) => row.isCut);
    // Sorted by pT, highest first
    expect(isCut()).toEqual([false, false]);

    low.visible = false;
    stateChanged();
    expect(isCut()).toEqual([false, true]);

    low.visible = true;
    stateChanged();
    expect(isCut()).toEqual([false, false]);
  });
});

describe('KinematicsPanelOverlayComponent pair selection', () => {
  function makeComponent(): any {
    const component = Object.create(KinematicsPanelOverlayComponent.prototype);
    component.config = { columns: [] };
    component.pairUuids = [];
    component.pair = null;
    component.allRows = ['a', 'b', 'c'].map((uuid, i) => ({
      uuid,
      data: { pT: 1000, eta: 0, phi: i },
    }));
    return component;
  }

  it('shows pair values only when exactly two rows are picked', () => {
    const component = makeComponent();

    component.togglePair('a');
    expect(component.pair).toBeNull();

    component.togglePair('b');
    expect(component.pair.dR).toBeCloseTo(1);

    component.togglePair('c');
    expect(component.pair).toBeNull();

    component.togglePair('a');
    expect(component.pair.dPhi).toBeCloseTo(1);

    component.clearPair();
    expect(component.pairUuids).toEqual([]);
    expect(component.pair).toBeNull();
  });
});
