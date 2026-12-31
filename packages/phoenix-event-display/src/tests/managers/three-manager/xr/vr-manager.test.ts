/**
 * @jest-environment jsdom
 */
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { VRManager } from '../../../../managers/three-manager/xr/vr-manager';
import { SceneManager } from '../../../../managers/three-manager/scene-manager';
import { FakeRenderer, FakeSession, createScene } from './fake-xr';

describe('VRManager', () => {
  let scene: Scene;
  let renderer: FakeRenderer;
  let session: FakeSession;
  let vrManager: VRManager;

  const eventData = () => scene.getObjectByName(SceneManager.EVENT_DATA_ID)!;
  const rig = () => vrManager.getCameraGroup();
  /** Run a number of frames of a given length in seconds. */
  const frames = (count: number, delta: number = 0.1) => {
    for (let i = 0; i < count; i++) vrManager.update(delta, 0);
  };

  beforeEach(async () => {
    scene = createScene();
    renderer = new FakeRenderer();
    session = new FakeSession();
    vrManager = new VRManager(scene);
    (vrManager as any).renderer = renderer;
    await (vrManager as any).onXRSessionStarted(session);
    // What the three manager does once the session started
    scene.add(vrManager.getCameraGroup(new PerspectiveCamera()));
    renderer.setHead(new Vector3(0, 1.6, 0));
  });

  it('should show the event display at the default size', () => {
    expect(vrManager.getScalePreset()?.name).toBe('Room');
    expect(eventData().scale.x).toBe(0.0001);
    // Beside the detector, with the beamline above the floor
    expect(rig().position.x).toBeGreaterThan(0);
    expect(rig().position.y).toBeLessThan(0);
  });

  it('should set the camera up for a scene in metres', () => {
    const camera = vrManager.getXRCamera() as PerspectiveCamera;
    expect(camera.near).toBeLessThan(0.1);
    expect(camera.far).toBeLessThan(10000);
  });

  it('should show the next event at the same size', () => {
    const sceneManager = new SceneManager([]);
    (sceneManager as any).scene = scene;
    const firstEvent = eventData();

    sceneManager.clearEventData();

    expect(eventData()).not.toBe(firstEvent);
    expect(eventData().scale.toArray()).toEqual([0.0001, 0.0001, 0.0001]);
  });

  it('should step through the sizes and start over', () => {
    const names = VRManager.scalePresets.map((preset) => preset.name);
    const start = names.indexOf('Room');
    for (let i = 1; i <= names.length; i++) {
      vrManager.nextScalePreset();
      expect(vrManager.getScalePreset()?.name).toBe(
        names[(start + i) % names.length],
      );
    }
    vrManager.setScalePreset('Real size');
    expect(eventData().scale.x).toBe(0.001);
  });

  it('should ignore a size which does not exist', () => {
    vrManager.setScalePreset('Gigantic');
    expect(vrManager.getScalePreset()?.name).toBe('Room');
  });

  it('should put the scene back as it was when the session ends', () => {
    session.end();
    expect(eventData().scale.x).toBe(1);
    expect(scene.children).not.toContain(rig());
  });

  it('should keep the size for the next session', async () => {
    vrManager.setScalePreset('Tabletop');
    session.end();
    await (vrManager as any).onXRSessionStarted(new FakeSession());
    vrManager.getCameraGroup(new PerspectiveCamera());
    expect(eventData().scale.x).toBe(0.00002);
  });

  it('should leave the scene alone when it was not given one', async () => {
    const plain = new VRManager();
    (plain as any).renderer = new FakeRenderer();
    await (plain as any).onXRSessionStarted(new FakeSession());
    plain.getCameraGroup(new PerspectiveCamera());
    expect(plain.getScalePreset()).toBeUndefined();
    expect(eventData().scale.x).toBe(0.0001);
  });

  it('should fly where the controller points while the trigger is held', () => {
    renderer.connect(1, new Vector3(0, 1, 0), new Vector3(0, 1, -5));
    const start = rig().position.clone();
    const forward = new Vector3(0, 0, -1).transformDirection(rig().matrixWorld);

    renderer.select(1, true);
    frames(5);
    const moved = rig().position.clone().sub(start);
    // Half a second at the speed of the size
    expect(moved.length()).toBeCloseTo(vrManager.getScalePreset()!.speed * 0.5);
    expect(moved.normalize().dot(forward)).toBeCloseTo(1);

    renderer.select(1, false);
    const stopped = rig().position.clone();
    frames(5);
    expect(rig().position.distanceTo(stopped)).toBeCloseTo(0);
  });

  it('should stop flying when the session ends with the trigger held', () => {
    renderer.connect(1, new Vector3(0, 1, 0), new Vector3(0, 1, -5));
    renderer.select(1, true);
    frames(2);

    // The session ends while the trigger is held, so "selectend" never arrives
    session.end();
    expect((vrManager as any).flyingController).toBeNull();
  });

  it('should give each controller its model only once over several sessions', () => {
    // What starting a session does, each time
    for (let i = 0; i < 3; i++) (vrManager as any).setupVRControls();

    for (const index of [0, 1]) {
      const grip = renderer.xr.getControllerGrip(index);
      expect(grip.children).toHaveLength(1);
      expect(grip.parent).toBe(rig());
    }
  });

  it('should walk with the left thumbstick, staying level', () => {
    const inputSource = renderer.connect(
      0,
      new Vector3(0, 1, 0),
      new Vector3(0, 1, -5),
      { handedness: 'left', gamepad: { axes: [0, 0, 0, -1] } },
    );
    const start = rig().position.clone();

    frames(5);
    const moved = rig().position.clone().sub(start);
    expect(moved.y).toBeCloseTo(0);
    expect(moved.length()).toBeCloseTo(vrManager.getScalePreset()!.speed * 0.5);

    // Letting go of the stick stops
    inputSource.gamepad.axes = [0, 0, 0, 0];
    const stopped = rig().position.clone();
    frames(5);
    expect(rig().position.distanceTo(stopped)).toBeCloseTo(0);
  });

  it('should turn once per push of the right thumbstick, around the head', () => {
    const inputSource = renderer.connect(
      1,
      new Vector3(0, 1, 0),
      new Vector3(0, 1, -5),
      { handedness: 'right', gamepad: { axes: [0, 0, 0, 0] } },
    );
    frames(1);
    const headBefore = new Vector3().setFromMatrixPosition(
      (vrManager as any).headMatrixWorld,
    );
    const turnBefore = rig().rotation.y;

    inputSource.gamepad.axes = [0, 0, 1, 0];
    frames(5);
    expect(rig().rotation.y).toBeCloseTo(turnBefore - Math.PI / 6);
    const headAfter = new Vector3().setFromMatrixPosition(
      (vrManager as any).headMatrixWorld,
    );
    expect(headAfter.distanceTo(headBefore)).toBeCloseTo(0);

    // Only after the stick was let go does it turn again
    inputSource.gamepad.axes = [0, 0, 0, 0];
    frames(1);
    inputSource.gamepad.axes = [0, 0, -1, 0];
    frames(1);
    expect(rig().rotation.y).toBeCloseTo(turnBefore);
  });

  it('should move up and down with the right thumbstick', () => {
    renderer.connect(1, new Vector3(0, 1, 0), new Vector3(0, 1, -5), {
      handedness: 'right',
      gamepad: { axes: [0, 0, 0, -1] },
    });
    const start = rig().position.y;
    frames(5);
    expect(rig().position.y).toBeGreaterThan(start);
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

  it('should place the viewer above the floor, also after AR', () => {
    expect(renderer.xr.setReferenceSpaceType).toHaveBeenLastCalledWith(
      'local-floor',
    );
  });
});
