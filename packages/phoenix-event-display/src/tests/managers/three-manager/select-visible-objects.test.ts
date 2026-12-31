/**
 * @jest-environment jsdom
 */
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshPhongMaterial,
  PerspectiveCamera,
  Plane,
  Scene,
  Vector3,
} from 'three';
import { InfoLogger } from '../../../helpers/info-logger';
import { Cut } from '../../../lib/models/cut.model';
import { ThreeManager } from '../../../managers/three-manager/index';
import { SceneManager } from '../../../managers/three-manager/scene-manager';
import { SelectionManager } from '../../../managers/three-manager/selection-manager';

/** Position of the mouse in the tests, which is the middle of the canvas. */
const MIDDLE = { clientX: 50, clientY: 50 };

describe('Selecting only what is visible', () => {
  let canvas: HTMLCanvasElement;
  let sceneManager: SceneManager;
  let scene: Scene;
  let camera: PerspectiveCamera;
  let renderer: { domElement: HTMLElement; localClippingEnabled: boolean };
  let selectionManager: SelectionManager;
  let selectedObject: { name: string; attributes: any[] };
  let detectorPart: Group;
  let detectorMaterial: MeshPhongMaterial;

  /** Add a mesh inside of a group to a parent. */
  const addPart = (name: string, z: number, parent: Group) => {
    const group = new Group();
    const mesh = new Mesh(new BoxGeometry(10, 10, 1), new MeshPhongMaterial());
    mesh.name = name;
    group.position.z = z;
    group.add(mesh);
    parent.add(group);
    return group;
  };

  /** Move the mouse to the middle and get the name of the hovered object. */
  const hover = () => {
    // The mouse moves away first, so that the same object is found again
    selectionManager.applyIntersectionResult(null);
    scene.updateMatrixWorld();
    canvas.dispatchEvent(new MouseEvent('mousemove', MIDDLE));
    for (let frame = 0; frame < 10; frame++) {
      selectionManager.processStackedIntersection(16);
    }
    return selectedObject.name;
  };

  beforeEach(() => {
    canvas = document.createElement('canvas');
    canvas.id = 'three-canvas';
    canvas.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
    document.body.appendChild(canvas);

    // The camera looks at the tracks through a part of the detector
    camera = new PerspectiveCamera();
    camera.position.z = 100;
    camera.updateMatrixWorld();

    sceneManager = new SceneManager([]);
    scene = sceneManager.getScene();
    detectorPart = addPart('Magnet', 50, sceneManager.getGeometries() as Group);
    detectorMaterial = (detectorPart.children[0] as Mesh)
      .material as MeshPhongMaterial;

    const collection = new Group();
    collection.name = 'MyTracks';
    sceneManager.addEventDataTypeGroup('Tracks').add(collection);
    addPart('Soft track', 10, collection).userData = { pT: 1 };
    addPart('Hard track', 0, collection).userData = { pT: 100 };
    // The scene has been drawn before anything is hidden
    scene.updateMatrixWorld();

    renderer = { domElement: canvas, localClippingEnabled: false };
    selectionManager = new SelectionManager();
    selectedObject = { name: '', attributes: [] };
    selectionManager.setSelectedObject(selectedObject);
    selectionManager.init(
      () => ({ object: camera, target: new Vector3(), update: jest.fn() }),
      undefined,
      undefined,
      scene,
      {
        composer: { renderer },
        setAntialiasing: jest.fn(),
        setHoverOutline: jest.fn(),
        clearAllSelections: jest.fn(),
      } as any,
      new InfoLogger(),
    );
    selectionManager.setSelecting(true);
  });

  afterEach(() => {
    selectionManager.setSelecting(false);
    canvas.remove();
  });

  it('should find the front object while everything is visible', () => {
    expect(hover()).toBe('Magnet');
  });

  it('should ignore the detector when its group is hidden', () => {
    sceneManager.groupVisibility(SceneManager.GEOMETRIES_ID, false);
    expect(hover()).toBe('Soft track');

    sceneManager.groupVisibility(SceneManager.GEOMETRIES_ID, true);
    expect(hover()).toBe('Magnet');
  });

  it('should ignore a geometry which is hidden', () => {
    detectorPart.visible = false;
    expect(hover()).toBe('Soft track');
  });

  it('should ignore the event data when its group is hidden', () => {
    detectorPart.visible = false;
    sceneManager.groupVisibility(SceneManager.EVENT_DATA_ID, false);
    expect(hover()).toBe('');
  });

  it('should ignore tracks which are removed by a cut', () => {
    detectorPart.visible = false;
    sceneManager.collectionFilter('MyTracks', [new Cut('pT', 50, 200)]);
    expect(hover()).toBe('Hard track');
  });

  describe('with clipping', () => {
    // Only the half with a positive y is cut away by the first plane, and
    // only the half with a negative x by the second one
    const cutsPoint = new Plane(new Vector3(0, -1, 0), -0.1);
    const keepsPoint = new Plane(new Vector3(1, 0, 0), 0.1);

    beforeEach(() => {
      renderer.localClippingEnabled = true;
      detectorMaterial.clippingPlanes = [cutsPoint];
    });

    it('should ignore the part of the detector which is cut away', () => {
      expect(hover()).toBe('Soft track');
    });

    it('should find the detector while clipping is off', () => {
      renderer.localClippingEnabled = false;
      expect(hover()).toBe('Magnet');
    });

    it('should find a geometry which is excluded from the clipping', () => {
      detectorMaterial.clippingPlanes = [];
      detectorMaterial.clipIntersection = true;
      expect(hover()).toBe('Magnet');
    });

    it.each([
      [false, 'Soft track'],
      [true, 'Magnet'],
    ])('should follow clipIntersection when it is %s', (value, name) => {
      detectorMaterial.clippingPlanes = [cutsPoint, keepsPoint];
      detectorMaterial.clipIntersection = value;
      expect(hover()).toBe(name);
    });
  });

  it('should not move the orbit target to a hidden object', () => {
    sceneManager.groupVisibility(SceneManager.GEOMETRIES_ID, false);
    scene.updateMatrixWorld();

    const hit = (selectionManager as any).getDetailedIntersection(MIDDLE);

    expect(hit.object.name).toBe('Soft track');
    expect(hit.point.z).toBeCloseTo(10.5);
  });

  it('should not show the 3D coordinates of a hidden object', () => {
    const three = Object.create(ThreeManager.prototype);
    three.controlsManager = { getMainCamera: () => camera };
    three.sceneManager = sceneManager;
    three.stateManager = { clippingEnabled: { value: false } };
    const event = {
      clientX: window.innerWidth / 2,
      clientY: window.innerHeight / 2,
    };
    scene.updateMatrixWorld();

    expect(three.getMainIntersect(event).object.name).toBe('Magnet');

    sceneManager.groupVisibility(SceneManager.GEOMETRIES_ID, false);
    expect(three.getMainIntersect(event).object.name).toBe('Soft track');
  });
});
