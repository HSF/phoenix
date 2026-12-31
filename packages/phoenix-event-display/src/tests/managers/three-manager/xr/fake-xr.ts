import { ArrayCamera, Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import { SceneManager } from '../../../../managers/three-manager/scene-manager';

/** Minimal stand-in for an XRSession, which jsdom does not provide. */
export class FakeSession {
  listeners: { [type: string]: (() => void)[] } = {};
  domOverlayState?: { type: string };
  interactionMode?: string;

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

/** Stand-in for the WebXR side of the three.js renderer. */
export class FakeRenderer {
  /** Distance between the eyes of a headset in metres. */
  eyeDistance = 0.064;
  /** The camera of the session, with the views of the two eyes of a headset. */
  camera = new ArrayCamera([new PerspectiveCamera(), new PerspectiveCamera()]);
  controllers = [new Group(), new Group()];
  grips = [new Group(), new Group()];
  xr = {
    setSession: jest.fn(),
    setReferenceSpaceType: jest.fn(),
    getCamera: () => this.camera,
    getController: (index: number) => this.controllers[index],
    getControllerGrip: (index: number) => this.grips[index],
  };

  constructor() {
    this.setHead(new Vector3());
    // three.js hides a controller until it has a pose
    this.controllers.forEach((controller) => (controller.visible = false));
  }

  /**
   * Put the head of the user somewhere in the space of the session.
   * @param position Position of the head.
   */
  setHead(position: Vector3) {
    this.camera.cameras.forEach((view, index) =>
      view.matrix.makeTranslation(
        position.x + index * this.eyeDistance,
        position.y,
        position.z,
      ),
    );
  }

  /**
   * Connect a controller and point it somewhere.
   * @param index Index of the controller.
   * @param position Position in the space of the session.
   * @param target Point in the space of the session it points at.
   * @param inputSource The WebXR input source of the controller.
   * @returns The input source.
   */
  connect(
    index: number,
    position: Vector3,
    target: Vector3,
    inputSource: any = { handedness: index === 0 ? 'left' : 'right' },
  ) {
    const controller = this.controllers[index];
    (controller as any).dispatchEvent({ type: 'connected', data: inputSource });
    this.aim(index, position, target);
    return inputSource;
  }

  /** Point a connected controller somewhere. */
  aim(index: number, position: Vector3, target: Vector3) {
    const controller = this.controllers[index];
    controller.visible = true;
    controller.position.copy(position);
    // A controller points along its negative z axis, like a camera
    controller.lookAt(
      controller.parent
        ? controller.parent.localToWorld(target.clone())
        : target,
    );
    controller.rotateY(Math.PI);
  }

  /** Press or release the trigger of a controller. */
  select(index: number, pressed: boolean) {
    (this.controllers[index] as any).dispatchEvent({
      type: pressed ? 'selectstart' : 'selectend',
    });
  }
}

/**
 * A scene with the groups of the event display.
 * @returns The scene.
 */
export function createScene(): Scene {
  const scene = new Scene();
  for (const name of [
    SceneManager.EVENT_DATA_ID,
    SceneManager.GEOMETRIES_ID,
    SceneManager.LABELS_ID,
  ]) {
    const group = new Group();
    group.name = name;
    scene.add(group);
  }
  return scene;
}
