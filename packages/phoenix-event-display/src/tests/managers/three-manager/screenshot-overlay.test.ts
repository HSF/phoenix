/**
 * @jest-environment jsdom
 */
import { Color, PerspectiveCamera, Scene } from 'three';
import { ThreeManager } from '../../../managers/three-manager/index';

/** Gives an element a fixed bounding rectangle, as jsdom has no layout. */
const setRect = (
  element: HTMLElement,
  left: number,
  top: number,
  width: number,
  height: number,
) => {
  element.getBoundingClientRect = () =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
    }) as DOMRect;
};

describe('ThreeManager screenshot overlay', () => {
  const layout = { viewWidth: 2000, viewHeight: 1000, shiftX: 0, shiftY: 0 };

  let mainCanvas: HTMLCanvasElement;
  let overlayCanvas: HTMLCanvasElement;
  let scene: Scene;
  let mainCamera: PerspectiveCamera;
  let overlayCamera: PerspectiveCamera;
  let overlayRender: jest.Mock;
  let updateLights: jest.Mock;
  let context: {
    fillStyle: string;
    fillRect: jest.Mock;
    drawImage: jest.Mock;
  };
  let fakeThreeManager: any;

  const drawOverlay = () =>
    (ThreeManager.prototype as any).drawOverlayOnScreenShot.call(
      fakeThreeManager,
      context,
      layout,
    );

  beforeEach(() => {
    mainCanvas = document.createElement('canvas');
    overlayCanvas = document.createElement('canvas');
    overlayCanvas.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
    document.body.append(mainCanvas, overlayCanvas);
    setRect(mainCanvas, 0, 0, 1000, 500);
    setRect(overlayCanvas, 600, 300, 200, 100);

    scene = new Scene();
    scene.background = new Color(0x123456);
    mainCamera = new PerspectiveCamera();
    overlayCamera = new PerspectiveCamera();

    // Check the scene is drawn without its background, like on screen.
    overlayRender = jest.fn(() => expect(scene.background).toBeNull());
    updateLights = jest.fn();
    context = { fillStyle: '', fillRect: jest.fn(), drawImage: jest.fn() };

    fakeThreeManager = {
      rendererManager: {
        getMainRenderer: () => ({ domElement: mainCanvas }),
        getOverlayRenderer: () => ({
          domElement: overlayCanvas,
          render: overlayRender,
        }),
      },
      controlsManager: {
        getMainCamera: () => mainCamera,
        getOverlayCamera: () => overlayCamera,
      },
      sceneManager: {
        getScene: () => scene,
        updateLights,
      },
    };
  });

  afterEach(() => {
    mainCanvas.remove();
    overlayCanvas.remove();
  });

  it('should draw the overlay over the part of the picture it covers on screen', () => {
    drawOverlay();

    expect(overlayRender).toHaveBeenCalledWith(scene, overlayCamera);
    expect(context.fillRect).toHaveBeenCalledWith(1200, 600, 400, 200);
    expect(context.drawImage).toHaveBeenCalledWith(
      overlayCanvas,
      1200,
      600,
      400,
      200,
    );
    // The background is painted before the overlay is drawn on top of it.
    expect(context.fillRect.mock.invocationCallOrder[0]).toBeLessThan(
      context.drawImage.mock.invocationCallOrder[0],
    );
  });

  it('should restore the scene background and the main camera lights', () => {
    const background = scene.background;

    drawOverlay();

    expect(scene.background).toBe(background);
    expect(updateLights).toHaveBeenLastCalledWith(mainCamera);
  });

  it('should not draw the overlay when it is hidden', () => {
    overlayCanvas.hidden = true;

    drawOverlay();

    expect(overlayRender).not.toHaveBeenCalled();
    expect(context.drawImage).not.toHaveBeenCalled();
  });

  it('should not draw the overlay when it takes no space on screen', () => {
    setRect(overlayCanvas, 0, 0, 0, 0);

    drawOverlay();

    expect(context.drawImage).not.toHaveBeenCalled();
  });

  it('should not draw anything when there is no overlay', () => {
    fakeThreeManager.rendererManager.getOverlayRenderer = () => undefined;

    drawOverlay();

    expect(context.fillRect).not.toHaveBeenCalled();
    expect(context.drawImage).not.toHaveBeenCalled();
  });
});
