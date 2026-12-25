/**
 * @jest-environment jsdom
 */
import { VRManager } from '../../../../managers/three-manager/xr/vr-manager';

describe('VRManager', () => {
  it('should stop the movement interval when the session ends mid-press', () => {
    jest.useFakeTimers();

    const vrManager: any = Object.create(VRManager.prototype);

    const controller = {
      position: { toArray: () => [0, 0, 0] },
      add: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };

    vrManager.renderer = {
      xr: {
        getController: () => controller,
        getControllerGrip: () => ({ add: jest.fn() }),
      },
    };
    vrManager.getCameraGroup = () => ({ add: jest.fn() });
    vrManager.cameraGroup = { position: { toArray: () => [0, 0, 0] } };
    vrManager.moveInDirection = jest.fn();
    vrManager.currentXRSession = { removeEventListener: jest.fn() };

    vrManager.setupVRControls();

    // The trigger is pressed, which starts the movement interval.
    vrManager.onControllerSelectStart();
    jest.advanceTimersByTime(100);
    expect(vrManager.moveInDirection).toHaveBeenCalled();

    // The session ends while the trigger is still held, so "selectend" never fires.
    vrManager.onXRSessionEnded();

    vrManager.moveInDirection.mockClear();
    jest.advanceTimersByTime(1000);

    expect(vrManager.moveInDirection).not.toHaveBeenCalled();

    jest.useRealTimers();
  });

  describe('setXRSession', () => {
    let vrManager: any;
    let requestSession: jest.Mock;

    beforeEach(() => {
      vrManager = new VRManager();
      jest.spyOn(vrManager, 'setupVRControls').mockImplementation(() => {});
      jest.spyOn(vrManager, 'onXRSessionStarted').mockImplementation(() => {});
      requestSession = jest.fn();
      Object.defineProperty(window.navigator, 'xr', {
        value: { requestSession },
        configurable: true,
      });
      jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    // Let the requestSession promise and its .then/.catch run
    const flushPromises = () => new Promise((resolve) => setTimeout(resolve));

    it('should set up the VR controls once the session starts', async () => {
      requestSession.mockResolvedValue({});
      const onSessionStarted = jest.fn();

      vrManager.setXRSession({}, onSessionStarted);
      await flushPromises();

      expect(vrManager.setupVRControls).toHaveBeenCalledTimes(1);
      expect(onSessionStarted).toHaveBeenCalled();
    });

    it('should not set up the VR controls if the session fails to start', async () => {
      requestSession.mockRejectedValue(new Error('VR session failed'));
      const onSessionError = jest.fn();

      vrManager.setXRSession({}, undefined, undefined, onSessionError);
      await flushPromises();

      expect(onSessionError).toHaveBeenCalled();
      expect(vrManager.setupVRControls).not.toHaveBeenCalled();
    });
  });
});
