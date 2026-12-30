/**
 * @jest-environment jsdom
 */
import { Group, Scene } from 'three';
import { ThreeManager } from '../../../managers/three-manager';
import { SceneManager } from '../../../managers/three-manager/scene-manager';

describe('ThreeManager rotation in XR', () => {
  let threeManager: any;
  let scene: Scene;
  let active: boolean;
  let controls: { autoRotate: boolean };

  const group = (name: string) => scene.getObjectByName(name)!;

  beforeEach(() => {
    active = true;
    controls = { autoRotate: false };
    scene = new Scene();
    for (const name of [
      SceneManager.EVENT_DATA_ID,
      SceneManager.GEOMETRIES_ID,
      SceneManager.LABELS_ID,
    ]) {
      const child = new Group();
      child.name = name;
      scene.add(child);
    }
    threeManager = Object.create(ThreeManager.prototype);
    threeManager.sceneManager = { getScene: () => scene };
    threeManager.activeXRManager = { isActive: () => active };
    threeManager.controlsManager = { getMainControls: () => controls };
    threeManager.xrRotating = false;
    threeManager.xrRotatedAt = 0;
  });

  it('should turn the detector and the event together while it is on', () => {
    threeManager.setXRRotating(true);
    expect(threeManager.isXRRotating()).toBe(true);
    const start = threeManager.xrRotatedAt;

    threeManager.updateXRRotation(start + 50);
    threeManager.updateXRRotation(start + 100);

    const angle = group(SceneManager.EVENT_DATA_ID).rotation.y;
    expect(angle).toBeGreaterThan(0);
    expect(group(SceneManager.GEOMETRIES_ID).rotation.y).toBeCloseTo(angle);
    expect(group(SceneManager.LABELS_ID).rotation.y).toBeCloseTo(angle);
  });

  it('should not leap after a pause', () => {
    threeManager.setXRRotating(true);
    threeManager.updateXRRotation(threeManager.xrRotatedAt + 60000);

    // No more than a tenth of a second of turning
    expect(group(SceneManager.EVENT_DATA_ID).rotation.y).toBeLessThan(0.02);
  });

  it('should be the automatic rotation of the normal view outside of a session', () => {
    active = false;
    threeManager.setXRRotating();

    expect(controls.autoRotate).toBe(true);
    expect(threeManager.isXRRotating()).toBe(true);
    threeManager.updateXRRotation(50);
    expect(group(SceneManager.EVENT_DATA_ID).rotation.y).toBe(0);

    threeManager.setXRRotating();
    expect(controls.autoRotate).toBe(false);
  });

  it('should put everything back when the session ends', () => {
    threeManager.setXRRotating(true);
    threeManager.updateXRRotation(threeManager.xrRotatedAt + 50);
    threeManager.stopXRRotation();

    expect(threeManager.xrRotating).toBe(false);
    expect(group(SceneManager.EVENT_DATA_ID).rotation.y).toBe(0);
  });

  it('should put everything back when it is turned off', () => {
    threeManager.setXRRotating();
    threeManager.updateXRRotation(threeManager.xrRotatedAt + 50);
    threeManager.setXRRotating();

    expect(threeManager.isXRRotating()).toBe(false);
    expect(group(SceneManager.EVENT_DATA_ID).rotation.y).toBe(0);
    expect(group(SceneManager.GEOMETRIES_ID).rotation.y).toBe(0);

    threeManager.updateXRRotation(threeManager.xrRotatedAt + 50);
    expect(group(SceneManager.EVENT_DATA_ID).rotation.y).toBe(0);
  });
});
