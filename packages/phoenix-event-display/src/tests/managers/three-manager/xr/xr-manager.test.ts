/**
 * @jest-environment jsdom
 */
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { XRUIManager } from '../../../../../src/managers/three-manager/xr/ui/xr-ui-manager';
import {
  FakeRenderer,
  FakeSession as FakeXRSession,
  createScene,
} from './fake-xr';
import { createFakeCanvas } from './ui/fake-canvas';
import {
  XRManager,
  XRSessionType,
} from '../../../../../src/managers/three-manager/xr/xr-manager';
import THREE from '../../../helpers/webgl-mock';

describe('XRManager', () => {
  let xrManager: XRManager;

  beforeEach(() => {
    xrManager = new XRManager(XRSessionType.AR);
  });

  afterEach(() => {
    xrManager.endXRSession();
    xrManager = undefined;
  });

  it('should create an instance of XRManager', () => {
    expect(xrManager).toBeTruthy();
  });

  it('should set and configure the XR session', () => {
    jest
      .spyOn(xrManager as any, 'onXRSessionStarted')
      .mockImplementation(jest.fn());
    const onSessionStarted = jest.fn();
    const onSessionEnded = jest.fn();
    const requestSessionSpy = jest.fn().mockResolvedValue(Promise.resolve({}));

    Object.defineProperty(window.navigator, 'xr', {
      value: {
        requestSession: requestSessionSpy,
      },
    });

    xrManager.setXRSession(
      new THREE.WebGLRenderer(),
      onSessionStarted,
      onSessionEnded,
    );
    expect(requestSessionSpy).toHaveBeenCalled();
  });

  it('should get the group containing the camera for XR', () => {
    xrManager.xrCamera = new PerspectiveCamera();
    const cameraGroup = xrManager.getCameraGroup(xrManager.xrCamera);
    expect(cameraGroup.type).toBe('Group');
  });

  it('should get the camera used by XR', () => {
    const camera = new PerspectiveCamera();
    xrManager.xrCamera = camera;
    expect(xrManager.getXRCamera()).toBe(camera);
  });

  describe('when the session ends', () => {
    /** Minimal stand-in for an XRSession, which jsdom does not provide. */
    class FakeSession {
      listeners: { [type: string]: (() => void)[] } = {};
      addEventListener(type: string, callback: () => void) {
        (this.listeners[type] ||= []).push(callback);
      }
      removeEventListener(type: string, callback: () => void) {
        const forType = this.listeners[type] ?? [];
        const index = forType.indexOf(callback);
        if (index >= 0) forType.splice(index, 1);
      }
      /** End the session the way the headset or `endXRSession` does. */
      end() {
        (this.listeners['end'] ?? []).slice().forEach((callback) => callback());
      }
    }

    let session: FakeSession;

    beforeEach(async () => {
      session = new FakeSession();
      (xrManager as any).renderer = { xr: { setSession: jest.fn() } };
      await (xrManager as any).onXRSessionStarted(session);
    });

    it('should remove the end listener it added', () => {
      session.end();
      expect(session.listeners['end']).toHaveLength(0);
    });

    it('should notify the caller that the session ended', () => {
      const onSessionEnded = jest.fn();
      (xrManager as any).onSessionEnded = onSessionEnded;
      session.end();
      expect(onSessionEnded).toHaveBeenCalledTimes(1);
    });

    it('should not throw or notify twice when ended again', () => {
      const onSessionEnded = jest.fn();
      (xrManager as any).onSessionEnded = onSessionEnded;
      session.end();
      expect(() => session.end()).not.toThrow();
      expect(onSessionEnded).toHaveBeenCalledTimes(1);
    });
  });
  describe('with the user interface', () => {
    let scene: Scene;
    let renderer: FakeRenderer;
    let session: FakeXRSession;
    let ui: XRUIManager;
    let onClick: jest.Mock;
    let hooks: { [name: string]: jest.Mock };

    /** Start the session the way the three manager does. */
    const start = async () => {
      (xrManager as any).renderer = renderer;
      await (xrManager as any).onXRSessionStarted(session);
      scene.add(xrManager.getCameraGroup(new PerspectiveCamera()));
      xrManager.attachUI();
      renderer.setHead(new Vector3(0, 1.6, 0));
      xrManager.update(0.02, 0);
    };
    /** Where the toolbar is, in the space of the session. */
    const toolbar = () => {
      const mesh = (ui as any).toolbar.mesh;
      mesh.updateWorldMatrix(true, false);
      return xrManager
        .getCameraGroup()
        .worldToLocal(mesh.getWorldPosition(new Vector3()));
    };
    const hand = new Vector3(0.2, 1.2, 0);
    const nowhere = new Vector3(0.2, 1.2, 10);

    beforeEach(() => {
      scene = createScene();
      renderer = new FakeRenderer();
      session = new FakeXRSession();
      onClick = jest.fn();
      ui = new XRUIManager(createFakeCanvas);
      ui.setToolbarActions([{ id: 'only', label: 'Only', onClick }]);
      xrManager.setUI(ui);
      hooks = {
        onWorldPress: jest.fn(),
        pickObject: jest.fn().mockReturnValue(false),
      };
      (xrManager as any).onWorldPress = hooks.onWorldPress;
      xrManager.pickObject = hooks.pickObject;
    });

    it('should stand the panels in the world for a headset', async () => {
      await start();
      expect(ui.isAttached()).toBe(true);
      expect(ui.getLayout()).toBe('world');
      expect(ui.anchor.parent).toBe(xrManager.getCameraGroup());
    });

    it('should fix the panels to the view of a handheld screen', async () => {
      session.interactionMode = 'screen-space';
      await start();
      expect(ui.getLayout()).toBe('hud');
    });

    it('should take a single view for a handheld screen when the browser does not say', async () => {
      renderer.camera.cameras.length = 1;
      await start();
      expect(ui.getLayout()).toBe('hud');
    });

    it('should take two views from the same place for a handheld screen', async () => {
      // What the WebXR Viewer for iOS gives a phone
      renderer.eyeDistance = 0;
      await start();
      expect(ui.getLayout()).toBe('hud');
    });

    it('should aim a touch on a handheld screen from the eye, not along its ray', async () => {
      renderer.eyeDistance = 0;
      await start();
      // The touch is where the toolbar is seen, but its ray points elsewhere
      const eye = new Vector3(0, 1.6, 0);
      const touch = eye.clone().lerp(toolbar(), 0.1);
      renderer.connect(0, touch, touch.clone().add(new Vector3(0, 1, -1)), {
        targetRayMode: 'screen',
      });
      renderer.select(0, true);
      renderer.select(0, false);
      xrManager.update(0.02, 0);

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should let a handheld screen change to panels in the world and back', async () => {
      renderer.eyeDistance = 0;
      await start();
      expect(xrManager.isHandheld()).toBe(true);

      xrManager.setUILayout();
      expect(ui.getLayout()).toBe('world');
      xrManager.setUILayout();
      expect(ui.getLayout()).toBe('hud');
    });

    it('should keep the panels of a headset in the world', async () => {
      await start();
      expect(xrManager.isHandheld()).toBe(false);
      xrManager.setUILayout('hud');
      expect(ui.getLayout()).toBe('world');
    });

    it('should leave the user interface to the web page with a DOM overlay', async () => {
      session.domOverlayState = { type: 'screen' };
      await start();
      expect(ui.isAttached()).toBe(false);
    });

    it('should press the user interface with the trigger', async () => {
      await start();
      renderer.connect(0, hand, toolbar());
      renderer.select(0, true);
      renderer.select(0, false);
      xrManager.update(0.02, 0);

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(hooks.pickObject).not.toHaveBeenCalled();
      expect(hooks.onWorldPress).not.toHaveBeenCalled();
    });

    it('should select what the controller points at beside the user interface', async () => {
      hooks.pickObject.mockReturnValue(true);
      await start();
      renderer.connect(0, hand, nowhere);
      renderer.select(0, true);
      xrManager.update(0.02, 0);

      expect(hooks.pickObject).toHaveBeenCalledTimes(1);
      expect(hooks.onWorldPress).not.toHaveBeenCalled();
    });

    it('should tell when the trigger is held on nothing', async () => {
      await start();
      renderer.connect(0, hand, nowhere);
      renderer.select(0, true);
      xrManager.update(0.02, 0);
      expect(hooks.onWorldPress).toHaveBeenLastCalledWith(
        expect.anything(),
        true,
      );

      renderer.select(0, false);
      xrManager.update(0.02, 0);
      expect(hooks.onWorldPress).toHaveBeenLastCalledWith(
        expect.anything(),
        false,
      );
    });

    it('should wait with a press for the pose of the controller', async () => {
      await start();
      // A touch on a screen is reported before it has a pose
      (renderer.controllers[0] as any).dispatchEvent({
        type: 'connected',
        data: {},
      });
      renderer.select(0, true);
      xrManager.update(0.02, 0);
      expect(onClick).not.toHaveBeenCalled();

      renderer.aim(0, hand, toolbar());
      xrManager.update(0.02, 0);
      renderer.select(0, false);
      xrManager.update(0.02, 0);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should press with a tap which is over before the next frame', async () => {
      await start();
      renderer.connect(0, hand, toolbar());
      renderer.select(0, true);
      renderer.select(0, false);
      // The finger is lifted, and its input source goes with it
      (renderer.xr.getController(0) as any).visible = false;
      (renderer.xr.getController(0) as any).dispatchEvent({
        type: 'disconnected',
      });
      xrManager.update(0.02, 0);

      expect(onClick).toHaveBeenCalledTimes(1);
      expect((xrManager as any).controllers[0].pending).toHaveLength(0);
    });

    it('should drop a press which never had a pose', async () => {
      await start();
      renderer.select(0, true);
      renderer.select(0, false);
      xrManager.update(0.02, 0);

      expect(hooks.pickObject).not.toHaveBeenCalled();
      expect(hooks.onWorldPress).not.toHaveBeenCalled();
      expect((xrManager as any).controllers[0].pending).toHaveLength(0);
    });

    it('should scroll the panel pointed at with the thumbstick', async () => {
      await start();
      const scroll = jest.spyOn(ui, 'pointerScroll');
      renderer.connect(0, hand, toolbar(), {
        handedness: 'left',
        gamepad: { axes: [0, 0, 0, 1] },
      });
      xrManager.update(0.02, 0);
      expect(scroll).toHaveBeenCalledWith(0, expect.any(Number));
      expect(scroll.mock.calls[0][1]).toBeGreaterThan(0);
    });

    it('should bring the panels back when the grip is squeezed', async () => {
      await start();
      const before = toolbar();
      renderer.setHead(new Vector3(3, 1.6, 0));
      (renderer.controllers[0] as any).dispatchEvent({ type: 'squeezestart' });
      xrManager.update(0.02, 0);
      expect(toolbar().x - before.x).toBeCloseTo(3);
    });

    it('should take everything down when the session ends', async () => {
      await start();
      const rig = xrManager.getCameraGroup();
      renderer.connect(0, hand, nowhere);
      renderer.select(0, true);
      xrManager.update(0.02, 0);

      session.end();
      expect(ui.isAttached()).toBe(false);
      expect(scene.children).not.toContain(rig);
      expect(renderer.controllers[0].parent).toBeNull();
      // The press which was in progress is released
      expect(hooks.onWorldPress).toHaveBeenLastCalledWith(
        expect.anything(),
        false,
      );
      expect(xrManager.isActive()).toBe(false);
    });
  });
});
