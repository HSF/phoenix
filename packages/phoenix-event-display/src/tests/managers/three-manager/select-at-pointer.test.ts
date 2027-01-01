/**
 * @jest-environment jsdom
 */
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from 'three';
import { InfoLogger } from '../../../helpers/info-logger';
import { EffectsManager } from '../../../managers/three-manager/effects-manager';
import { SelectionManager } from '../../../managers/three-manager/selection-manager';
import THREE from '../../helpers/webgl-mock';

describe('selecting the object at the pointer', () => {
  let canvas: HTMLCanvasElement;
  let selectionManager: SelectionManager;
  let left: Mesh;
  let right: Mesh;
  let infoPanel: { name: string; attributes: any[] };

  // Points on the 200 x 100 canvas
  const onLeft = { clientX: 50, clientY: 50 };
  const onRight = { clientX: 150, clientY: 50 };
  const onNothing = { clientX: 100, clientY: 5 };
  type Point = typeof onLeft;

  beforeEach(() => {
    canvas = document.createElement('canvas');
    canvas.id = 'three-canvas';
    canvas.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect;
    document.body.appendChild(canvas);

    const camera = new PerspectiveCamera(90, 2);
    camera.position.z = 5;
    camera.updateMatrixWorld();
    const scene = new Scene();
    const box = (name: string, x: number) => {
      const mesh = new Mesh(new BoxGeometry(2, 2, 2), new MeshBasicMaterial());
      mesh.name = name;
      mesh.position.x = x;
      scene.add(mesh);
      return mesh;
    };
    left = box('left', -5);
    right = box('right', 5);
    scene.updateMatrixWorld();

    const effectsManager = new EffectsManager(
      camera,
      scene,
      new THREE.WebGLRenderer(),
    );
    effectsManager.composer.renderer.domElement = canvas;
    selectionManager = new SelectionManager();
    selectionManager.init(
      () => ({ object: camera, target: new Vector3() }),
      () => undefined,
      () => undefined,
      scene,
      effectsManager,
      new InfoLogger(),
    );
    infoPanel = { name: '', attributes: [] };
    selectionManager.setSelectedObject(infoPanel);
    selectionManager.setSelecting(true);
  });

  afterEach(() => {
    selectionManager.setSelecting(false);
    canvas.remove();
  });

  const selected = () =>
    [...selectionManager.getSelectedObjects()].map(({ name }) => name);

  /** Enough frames for the object at the pointer to be outlined. */
  const renderFrames = () => {
    for (let i = 0; i < 10; i++) {
      selectionManager.processStackedIntersection(16);
    }
  };

  describe('with a mouse', () => {
    const mouse = (type: string, point: Point) =>
      canvas.dispatchEvent(new MouseEvent(type, point));
    const click = (point: Point) => {
      mouse('mousedown', point);
      mouse('mouseup', point);
    };

    it('should select the clicked object before the next frames are drawn', () => {
      mouse('mousemove', onLeft);
      renderFrames();
      mouse('mousemove', onRight);
      click(onRight);

      expect(selected()).toEqual(['right']);
    });

    it('should clear the selection before the next frames are drawn', () => {
      for (const point of [onLeft, onRight]) {
        mouse('mousemove', point);
        renderFrames();
        click(point);
      }
      mouse('mousemove', onNothing);
      click(onNothing);

      expect(selected()).toEqual([]);
    });
  });

  describe('with touch', () => {
    /** Dispatch a touch event for the fingers on the canvas after it. */
    const touch = (type: string, fingers: Point[], changed: Point) => {
      const event: any = new Event(type, { cancelable: true });
      event.touches = event.targetTouches = fingers;
      event.changedTouches = [changed];
      canvas.dispatchEvent(event);
    };
    const tap = (point: Point) => {
      touch('touchstart', [point], point);
      touch('touchend', [], point);
      renderFrames();
    };

    it('should select the object of each tap', () => {
      tap(onLeft);
      expect(selected()).toEqual(['left']);
      tap(onRight);
      expect(selected()).toEqual(['left', 'right']);
      tap(onLeft);
      expect(selected()).toEqual(['right']);
    });

    it('should show the tapped object in the info panel', () => {
      tap(onRight);

      expect(infoPanel.name).toBe('right');
      expect(selectionManager.getActiveObjectId().value).toBe(right.uuid);
    });

    it('should clear the selection when nothing is tapped', () => {
      tap(onLeft);
      tap(onNothing);

      expect(selected()).toEqual([]);
    });

    it('should publish each selection change', () => {
      const published: string[][] = [];
      selectionManager
        .getSelectedObjectsObservable()
        .onUpdate((objects) =>
          published.push(objects.map((object) => object.name)),
        );

      tap(onLeft);
      tap(onRight);
      tap(onRight);
      tap(onNothing);

      expect(published).toEqual([['left'], ['left', 'right'], ['left'], []]);
    });

    it('should not select when the view is turned', () => {
      for (let i = 0; i < 2; i++) {
        touch('touchstart', [onLeft], onLeft);
        touch('touchend', [], onNothing);
        renderFrames();
      }

      expect(selected()).toEqual([]);
    });

    it('should not select when two fingers zoom', () => {
      tap(onLeft);
      touch('touchstart', [onRight], onRight);
      touch('touchstart', [onRight, onNothing], onNothing);
      touch('touchend', [onRight], onNothing);
      touch('touchend', [], onRight);

      expect(selected()).toEqual(['left']);
    });
  });
});
