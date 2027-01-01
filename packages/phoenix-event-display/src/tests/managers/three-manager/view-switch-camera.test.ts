/**
 * @jest-environment jsdom
 */
import { Group as TweenGroup } from '@tweenjs/tween.js';
import { Scene } from 'three';
import { StateManager } from '../../../managers/state-manager';
import { ThreeManager } from '../../../managers/three-manager';
import { AnimationsManager } from '../../../managers/three-manager/animations-manager';
import { ControlsManager } from '../../../managers/three-manager/controls-manager';

describe('ThreeManager camera after switching the view', () => {
  let threeManager: any;
  let controlsManager: ControlsManager;
  let animationsManager: AnimationsManager;

  beforeEach(() => {
    const canvases = [0, 1].map(() => document.createElement('canvas'));
    const rendererManager: any = {
      getMainRenderer: () => ({ domElement: canvases[0] }),
      getOverlayRenderer: () => ({ domElement: canvases[1] }),
    };
    controlsManager = new ControlsManager(rendererManager, [0, 0, 500]);
    animationsManager = new AnimationsManager(
      new Scene(),
      controlsManager.getMainCamera(),
      rendererManager,
      new TweenGroup(),
    );
    new StateManager().setCamera(controlsManager.getMainCamera());

    threeManager = Object.create(ThreeManager.prototype);
    threeManager.controlsManager = controlsManager;
    threeManager.animationsManager = animationsManager;
  });

  afterEach(() => {
    controlsManager.cleanup();
  });

  const switches: [string, () => void][] = [
    ['to orthographic', () => threeManager.revertMainCamera()],
    [
      'to orthographic and back',
      () => {
        threeManager.revertMainCamera();
        threeManager.revertMainCamera();
      },
    ],
    [
      'with the overlay',
      () => {
        threeManager.initOverlayControls();
        threeManager.switchContexts();
      },
    ],
  ];

  describe('zoom of a saved state', () => {
    let stateManager: StateManager;

    beforeEach(() => {
      threeManager.getControlsManager = () => controlsManager;
      stateManager = StateManager.getInstance();
      stateManager.setEventDisplay({
        getThreeManager: () => threeManager,
        getUIManager: () => ({ setClipping: jest.fn() }),
      } as any);
    });

    afterEach(() => {
      stateManager.setEventDisplay(undefined);
    });

    const zoomIn = () => {
      const camera: any = controlsManager.getMainCamera();
      if (threeManager.isMainCameraOrthographic()) {
        camera.zoom = 4;
        camera.updateProjectionMatrix();
      } else {
        camera.position.multiplyScalar(0.25);
      }
    };

    it.each([
      [false, false],
      [false, true],
      [true, false],
      [true, true],
    ])(
      'should be restored (saved orthographic: %s, loaded orthographic: %s)',
      (savedOrthographic, loadedOrthographic) => {
        if (savedOrthographic) threeManager.revertMainCamera();
        zoomIn();
        const height = controlsManager.getVisibleHeight();
        const state = JSON.parse(JSON.stringify(stateManager.getStateAsJSON()));

        // Zoom out again before the state is loaded
        controlsManager.setVisibleHeight(height * 10);
        if (savedOrthographic !== loadedOrthographic) {
          threeManager.revertMainCamera();
        }
        expect(controlsManager.getVisibleHeight()).toBeCloseTo(height * 10);

        stateManager.loadStateFromJSON(state);

        expect(threeManager.isMainCameraOrthographic()).toBe(
          loadedOrthographic,
        );
        expect(controlsManager.getVisibleHeight()).toBeCloseTo(height);
      },
    );

    it('should be left alone by a state which does not have it', () => {
      threeManager.revertMainCamera();
      zoomIn();
      const height = controlsManager.getVisibleHeight();
      const state = stateManager.getStateAsJSON();
      delete state['eventDisplay'].visibleHeight;

      stateManager.loadStateFromJSON(state);

      expect(controlsManager.getVisibleHeight()).toBeCloseTo(height);
    });

    it.each([0, -5, NaN, Infinity, 'abc', null])(
      'should be left alone by a wrong value (%s)',
      (wrong) => {
        const height = controlsManager.getVisibleHeight();
        stateManager.loadStateFromJSON({
          eventDisplay: { visibleHeight: wrong },
        });
        expect(controlsManager.getVisibleHeight()).toBeCloseTo(height);
      },
    );
  });

  it.each(switches)('should animate the shown camera (%s)', (_, switchView) => {
    switchView();
    animationsManager.getCameraTween([1, 2, 3], 0).start().end();

    expect(controlsManager.getMainCamera().position.toArray()).toEqual([
      1, 2, 3,
    ]);
  });

  it.each(switches)('should save the shown camera (%s)', (_, switchView) => {
    switchView();
    controlsManager.getMainCamera().position.set(4, 5, 6);

    const { cameraPosition } = new StateManager().getStateAsJSON().eventDisplay;
    expect(cameraPosition).toEqual([4, 5, 6]);
  });

  it.each(switches)('should load the shown camera (%s)', (_, switchView) => {
    switchView();
    new StateManager().loadStateFromJSON({
      eventDisplay: { cameraPosition: [7, 8, 9] },
    });

    expect(controlsManager.getMainCamera().position.toArray()).toEqual([
      7, 8, 9,
    ]);
  });
});
