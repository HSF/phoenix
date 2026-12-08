/**
 * @jest-environment jsdom
 */
import { PerspectiveCamera, Scene } from 'three';
import { ThreeManager } from '../../../managers/three-manager';

describe('ThreeManager fixed overlay', () => {
  const snapshot = { geometries: new Map(), eventData: new Map() };
  let threeManager: any;
  let sceneManager: any;
  let rendererManager: any;
  let camera: PerspectiveCamera;
  let overlayControls: { enabled: boolean };
  let calls: string[];

  beforeEach(() => {
    calls = [];
    camera = new PerspectiveCamera();
    sceneManager = {
      captureVisibilitySnapshot: jest.fn(() => snapshot),
      applyVisibilitySnapshot: jest.fn(() => () => calls.push('restore')),
      getScene: jest.fn(() => new Scene()),
      updateLights: jest.fn(),
    };
    rendererManager = {
      fixed: false,
      setFixOverlay: jest.fn((fixed: boolean) => {
        rendererManager.fixed = fixed;
      }),
      isFixedOverlay: jest.fn(() => rendererManager.fixed),
      renderOverlayOnce: jest.fn(() => calls.push('render')),
    };
    threeManager = Object.create(ThreeManager.prototype);
    threeManager.sceneManager = sceneManager;
    threeManager.rendererManager = rendererManager;
    overlayControls = { enabled: true };
    threeManager.controlsManager = {
      getOverlayCamera: () => camera,
      getOverlayControls: () => overlayControls,
    };
  });

  it('should draw the new event once with the recorded visibility', () => {
    threeManager.fixOverlayView(true);
    expect(sceneManager.captureVisibilitySnapshot).toHaveBeenCalled();

    threeManager.refreshFixedOverlay();

    expect(sceneManager.applyVisibilitySnapshot).toHaveBeenCalledWith(snapshot);
    expect(rendererManager.renderOverlayOnce).toHaveBeenCalledWith(
      expect.any(Scene),
      camera,
    );
    // Main view visibility is back after the single overlay frame
    expect(calls).toEqual(['render', 'restore']);
  });

  it('should only allow moving the overlay camera while it is not fixed', () => {
    threeManager.fixOverlayView(true);
    expect(overlayControls.enabled).toBe(false);

    threeManager.fixOverlayView(false);
    expect(overlayControls.enabled).toBe(true);
  });

  it('should not draw the overlay if it is not fixed', () => {
    threeManager.fixOverlayView(true);
    threeManager.fixOverlayView(false);

    threeManager.refreshFixedOverlay();

    expect(rendererManager.renderOverlayOnce).not.toHaveBeenCalled();
  });
});
