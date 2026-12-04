/**
 * @jest-environment jsdom
 */
import { Group as TweenGroup, Tween } from '@tweenjs/tween.js';
import { PerspectiveCamera } from 'three';
import { ThreeManager } from '../../../managers/three-manager/index';
import { RenderScheduler } from '../../../managers/three-manager/render-scheduler';

/**
 * These run the animation loop of a bare ThreeManager with stubbed managers,
 * so they do not need a WebGL context.
 */
describe('ThreeManager', () => {
  let three: any;
  let loop: (() => void) | null;
  let now: number;
  let camera: PerspectiveCamera;
  let controlsMoved: boolean;

  /** Run one animation frame at the given time, if the loop is running. */
  const frame = (time: number) => {
    now = time;
    loop?.();
  };
  const drawnFrames = () => three.render.mock.calls.length;

  beforeEach(() => {
    now = 0;
    jest.spyOn(performance, 'now').mockImplementation(() => now);
    camera = new PerspectiveCamera();
    controlsMoved = false;

    three = Object.create(ThreeManager.prototype);
    three.renderScheduler = new RenderScheduler();
    three.lastCameraState = [];
    three.renderRequestHandler = null;
    three.tweenGroup = new TweenGroup();
    three.rendererManager = {
      getMainRenderer: () => ({
        setAnimationLoop: (callback: (() => void) | null) => (loop = callback),
      }),
      cleanup: jest.fn(),
    };
    three.controlsManager = {
      getMainControls: () => ({ update: () => controlsMoved }),
      getOverlayControls: () => undefined,
      getMainCamera: () => camera,
      getOverlayCamera: () => undefined,
      cleanup: jest.fn(),
    };
    three.sceneManager = { alignText: jest.fn(), cleanup: jest.fn() };
    three.render = jest.fn();

    three.setAnimationLoop(jest.fn());
    // Start every test from an idle display: the first second after the start
    // is drawn completely, as the camera state is new.
    frame(0);
    frame(1000);
    three.render.mockClear();
  });

  afterEach(() => {
    three.cleanup();
    jest.restoreAllMocks();
  });

  describe('#setAnimationLoop()', () => {
    it('should skip frames while nothing changes', () => {
      for (let time = 1016; time < 1900; time += 16) frame(time);

      expect(drawnFrames()).toBe(0);
    });

    it('should still draw one frame per second while idle', () => {
      for (let time = 1016; time <= 4000; time += 16) frame(time);

      expect(drawnFrames()).toBe(2);
    });

    it('should draw while the controls move the camera', () => {
      controlsMoved = true;
      frame(1016);
      frame(1032);

      expect(drawnFrames()).toBe(2);
    });

    it('should draw when the camera is moved without the controls', () => {
      frame(1016);
      camera.position.x += 10;
      frame(1032);

      expect(drawnFrames()).toBe(1);
    });

    it('should draw when the camera projection changes', () => {
      frame(1016);
      camera.fov = 30;
      camera.updateProjectionMatrix();
      frame(1032);

      expect(drawnFrames()).toBe(1);
    });

    it('should draw while a tween is playing', () => {
      frame(1016);
      new Tween({ x: 0 }, three.tweenGroup).to({ x: 1 }, 1000).start(1016);
      frame(1032);
      frame(1048);

      expect(drawnFrames()).toBe(2);
    });

    it('should not draw for a tween that was created but not started', () => {
      frame(1016);
      new Tween({ x: 0 }, three.tweenGroup).to({ x: 1 }, 1000);
      frame(1032);

      expect(drawnFrames()).toBe(0);
    });

    it('should draw while a hover is waiting to be processed', () => {
      three.selectionManager = {
        hasPendingIntersection: () => true,
        cleanup: jest.fn(),
      };
      frame(1016);

      expect(drawnFrames()).toBe(1);
    });

    it('should draw while the selection outline is pulsing', () => {
      three.effectsManager = { isAnimating: () => true, cleanup: jest.fn() };
      frame(1016);
      frame(1032);

      expect(drawnFrames()).toBe(2);
    });

    it('should draw after user input', () => {
      frame(1016);
      window.dispatchEvent(new Event('pointermove'));
      frame(1032);

      expect(drawnFrames()).toBe(1);
    });

    it('should not count the skipped frames in the next frame time', () => {
      three.now_0 = 1000;
      frame(1016);

      expect(three.now_0).toBeNull();
    });
  });

  describe('#requestRender()', () => {
    it('should draw the next frames', () => {
      frame(1016);
      three.requestRender();
      frame(1032);
      frame(1048);

      expect(drawnFrames()).toBe(2);
    });
  });

  describe('#setRenderOnDemand()', () => {
    it('should draw every frame when disabled', () => {
      three.setRenderOnDemand(false);
      for (let time = 1016; time <= 1160; time += 16) frame(time);

      expect(drawnFrames()).toBe(10);
    });
  });

  describe('#cleanup()', () => {
    it('should stop drawing frames for user input', () => {
      three.cleanup();
      frame(1016);
      window.dispatchEvent(new Event('pointermove'));
      frame(1032);

      expect(drawnFrames()).toBe(0);
    });
  });
});
