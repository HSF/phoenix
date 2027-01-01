/**
 * @jest-environment jsdom
 */
import { ControlsManager } from '../../../managers/three-manager/controls-manager';
import { RendererManager } from '../../../managers/three-manager/renderer-manager';
import {
  CatmullRomCurve3,
  Group,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  Scene,
  TubeGeometry,
  Vector3,
} from 'three';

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

  it('should keep hiding the tubes of tracks on zoom after changing the view', () => {
    // The controls are mocked, so keep their listeners here
    const listeners = new Map<any, ((event: any) => void)[]>();
    const prototype = Object.getPrototypeOf(controlsManager.getMainControls());
    jest.spyOn(prototype, 'addEventListener').mockImplementation(function (
      this: any,
      _: string,
      listener: any,
    ) {
      listeners.set(this, [...(listeners.get(this) ?? []), listener]);
    });
    const moveCameraTo = (distance: number) => {
      const target = controlsManager.getMainControls();
      target.object.position.set(0, 0, distance);
      listeners.get(target)?.forEach((listener) => listener({ target }));
    };

    const curve = new CatmullRomCurve3([new Vector3(), new Vector3(0, 0, 1)]);
    const tube = new Mesh(new TubeGeometry(curve));
    tube.name = 'Track';
    const tracks = new Group().add(tube);
    tracks.name = 'Tracks';
    controlsManager.hideTubeTracksOnZoom(new Scene().add(tracks), 200);

    moveCameraTo(100);
    expect(tube.visible).toBe(false);

    // Change to the orthographic view and back while the tubes are hidden
    controlsManager.revertCameraType(controlsManager.getMainCamera());
    controlsManager.revertCameraType(controlsManager.getMainCamera());

    moveCameraTo(1000);
    expect(tube.visible).toBe(true);
    moveCameraTo(100);
    expect(tube.visible).toBe(false);
    jest.restoreAllMocks();
  });
});
