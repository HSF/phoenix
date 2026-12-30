/**
 * @jest-environment jsdom
 */
import { ControlsManager } from '../../../managers/three-manager/controls-manager';
import { RendererManager } from '../../../managers/three-manager/renderer-manager';
import { OrthographicCamera, PerspectiveCamera, Vector3 } from 'three';

jest.mock('three', () => {
  const actualThree = jest.requireActual('three');
  return {
    ...actualThree,
    WebGLRenderer: jest.fn().mockImplementation(() => ({
      setSize: jest.fn(),
      setPixelRatio: jest.fn(),
      setAnimationLoop: jest.fn(),
      render: jest.fn(),
      dispose: jest.fn(),
      domElement: document.createElement('canvas'),
      localClippingEnabled: false,
    })),
  };
});

describe('ControlsManager', () => {
  let rendererManager: RendererManager;
  let controlsManager: ControlsManager;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    rendererManager = new RendererManager();
    canvas = rendererManager.getMainRenderer().domElement;
    Object.defineProperty(canvas, 'offsetWidth', {
      configurable: true,
      value: 800,
    });
    Object.defineProperty(canvas, 'offsetHeight', {
      configurable: true,
      value: 600,
    });
    controlsManager = new ControlsManager(rendererManager);
  });

  afterEach(() => {
    controlsManager.cleanup();
  });

  it('should not set NaN or Infinity aspect on PerspectiveCamera when canvas has zero dimensions', () => {
    const camera = controlsManager.getMainCamera() as PerspectiveCamera;
    expect(Number.isFinite(camera.aspect)).toBe(true);
    const initialAspect = camera.aspect;

    Object.defineProperty(canvas, 'offsetWidth', {
      configurable: true,
      value: 0,
    });
    Object.defineProperty(canvas, 'offsetHeight', {
      configurable: true,
      value: 0,
    });

    window.dispatchEvent(new Event('resize'));

    expect(Number.isFinite(camera.aspect)).toBe(true);
    expect(camera.aspect).toBe(initialAspect);
  });

  it('should not set NaN or Infinity frustum bounds on OrthographicCamera when canvas has zero height', () => {
    controlsManager.revertCameraType(controlsManager.getMainCamera());
    const camera = controlsManager.getMainCamera() as OrthographicCamera;
    const initialTop = camera.top;

    Object.defineProperty(canvas, 'offsetHeight', {
      configurable: true,
      value: 0,
    });

    window.dispatchEvent(new Event('resize'));

    expect(Number.isFinite(camera.top)).toBe(true);
    expect(Number.isFinite(camera.bottom)).toBe(true);
    expect(camera.top).toBe(initialTop);
  });

  it('should initialize camera with finite aspect ratio even when canvas starts with 0x0 dimensions', () => {
    const zeroCanvas = document.createElement('canvas');
    Object.defineProperty(zeroCanvas, 'offsetWidth', {
      configurable: true,
      value: 0,
    });
    Object.defineProperty(zeroCanvas, 'offsetHeight', {
      configurable: true,
      value: 0,
    });
    const zeroRendererManager = new RendererManager();
    zeroRendererManager.getMainRenderer().domElement = zeroCanvas;

    const mgr = new ControlsManager(zeroRendererManager);
    const cam = mgr.getMainCamera() as PerspectiveCamera;
    expect(Number.isFinite(cam.aspect)).toBe(true);
    expect(cam.aspect).toBe(1);
    mgr.cleanup();
  });

  describe.each(['perspective', 'orthographic'])(
    'zoomTo in the %s view',
    (view) => {
      /** How far from the middle of the screen a point is drawn. */
      const distanceOnScreen = () => {
        const camera = controlsManager.getMainCamera();
        camera.updateMatrixWorld();
        return new Vector3(100, 0, 0).project(camera).x;
      };

      beforeEach(() => {
        if (view === 'orthographic') {
          controlsManager.revertCameraType(controlsManager.getMainCamera());
        }
      });

      it('should zoom in with a factor smaller than 1', () => {
        const before = distanceOnScreen();
        controlsManager.zoomTo(1 / 1.2, 100);

        expect(distanceOnScreen()).toBeCloseTo(before * 1.2);
      });

      it('should zoom out with a factor greater than 1', () => {
        const before = distanceOnScreen();
        controlsManager.zoomTo(1.2, 100);

        expect(distanceOnScreen()).toBeCloseTo(before / 1.2);
      });
    },
  );

  it('should keep the zoom when changing between the views', () => {
    const camera = () => controlsManager.getMainCamera();
    const distance = camera().position.length();
    controlsManager.revertCameraType(camera());
    controlsManager.zoomTo(1 / 1.2, 100);
    controlsManager.revertCameraType(camera());

    expect(camera()).toBeInstanceOf(PerspectiveCamera);
    expect(camera().position.length()).toBeCloseTo(distance / 1.2);
  });
});
