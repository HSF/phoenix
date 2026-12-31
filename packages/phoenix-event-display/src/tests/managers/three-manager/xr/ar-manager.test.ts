/**
 * @jest-environment jsdom
 */
import { PerspectiveCamera, Scene } from 'three';
import { ARManager } from '../../../../managers/three-manager/xr/ar-manager';
import { XRManager } from '../../../../managers/three-manager/xr/xr-manager';

describe('ARManager', () => {
  afterEach(() => {
    ARManager.enableDomOverlay = false;
    document.body.style.removeProperty('background-color');
    jest.restoreAllMocks();
  });

  const createManager = () => {
    const scene = new Scene();
    scene.scale.set(2, 2, 2);
    const camera = new PerspectiveCamera(60, 1, 10, 1000);
    const manager = new ARManager(scene, camera);

    const setReferenceSpaceType = jest.fn();
    (manager as any).renderer = {
      xr: { setReferenceSpaceType },
    };

    return { scene, camera, manager, setReferenceSpaceType };
  };

  it('uses immersive-ar session type and disables DOM overlay by default', () => {
    expect(ARManager.SESSION_TYPE).toBe('immersive-ar');
    expect(ARManager.enableDomOverlay).toBe(false);
  });

  it('returns empty sessionInit by default and dom-overlay options when enabled', () => {
    const { manager } = createManager();

    expect((manager as any).sessionInit()).toEqual({});

    ARManager.enableDomOverlay = true;
    expect((manager as any).sessionInit()).toEqual({
      optionalFeatures: ['dom-overlay'],
      domOverlay: { root: document.body },
    });
  });

  it('applies AR overrides on session start and restores previous values on end', async () => {
    const { scene, camera, manager, setReferenceSpaceType } = createManager();
    const superStartSpy = jest
      .spyOn(XRManager.prototype as any, 'onXRSessionStarted')
      .mockResolvedValue(undefined);
    const superEndSpy = jest
      .spyOn(XRManager.prototype as any, 'onXRSessionEnded')
      .mockImplementation(() => {});
    const scaleWorldSpy = jest
      .spyOn(manager as any, 'scaleWorld')
      .mockImplementation(() => {});

    const session = { end: jest.fn() };
    await (manager as any).onXRSessionStarted(session);

    expect(document.body.style.getPropertyValue('background-color')).toBe(
      'transparent',
    );
    expect(scaleWorldSpy).toHaveBeenCalledWith(0.00001);
    expect(camera.near).toBe(0.01);
    expect(setReferenceSpaceType).toHaveBeenCalledWith('local');
    expect(superStartSpy).toHaveBeenCalledWith(session);

    (manager as any).onXRSessionEnded();

    expect(document.body.style.getPropertyValue('background-color')).toBe('');
    expect(scaleWorldSpy).toHaveBeenLastCalledWith(scene.scale.x);
    expect(camera.near).toBe(10);
    expect(superEndSpy).toHaveBeenCalledTimes(1);
  });
});
