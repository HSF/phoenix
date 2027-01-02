/**
 * @jest-environment jsdom
 */
import { SceneManager } from '../../../managers/three-manager/scene-manager';
import { PhoenixObjects } from '../../../loaders/objects/phoenix-objects';
import { Cut } from '../../../lib/models/cut.model';
import {
  Object3D,
  Scene,
  Vector3,
  PerspectiveCamera,
  LineSegments,
} from 'three';
import {
  AmbientLight,
  AxesHelper,
  BoxGeometry,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  TubeGeometry,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

describe('SceneManager', () => {
  let sceneManager: SceneManager;
  const ignoreList = [
    new AmbientLight().type,
    new DirectionalLight().type,
    new AxesHelper().type,
  ];

  beforeEach(() => {
    sceneManager = new SceneManager(ignoreList, true);
  });

  afterEach(() => {
    sceneManager = undefined;
  });

  it('should update position of directional light for each frame rendered', () => {
    const camera = new PerspectiveCamera();
    camera.position.set(7, 7, 7);
    sceneManager.cameraLight = new DirectionalLight();

    sceneManager.updateLights(camera);

    expect(sceneManager.cameraLight.position.x).toBe(7);
    expect(sceneManager.cameraLight.position.y).toBe(7);
    expect(sceneManager.cameraLight.position.z).toBe(7);
  });

  it('should get a clean copy of the scene', () => {
    const cleanScene = sceneManager.getCleanScene();

    expect(cleanScene).toBeInstanceOf(Scene);
    expect(cleanScene.children.length).toBe(0);
  });

  it('should dispose the detector and the event data on cleanup', () => {
    const detector = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    sceneManager.getGeometries().add(detector);
    const track = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    sceneManager.addEventDataTypeGroup('Tracks').add(track);
    const disposed = [detector, track].flatMap(({ geometry, material }) => [
      jest.spyOn(geometry, 'dispose'),
      jest.spyOn(material, 'dispose'),
    ]);

    sceneManager.cleanup();

    disposed.forEach((dispose) => expect(dispose).toHaveBeenCalled());
    expect(sceneManager.getScene().children).toEqual([]);
  });

  it('should remove a label from the scene', () => {
    const labelObject = new Object3D();
    labelObject.name = 'label';
    sceneManager.getObjectsGroup(SceneManager.LABELS_ID).add(labelObject);

    sceneManager.removeLabel('label');

    const labelFromScene = sceneManager
      .getObjectsGroup(SceneManager.LABELS_ID)
      .getObjectByName('label');

    expect(labelFromScene).toBeFalsy();
  });

  it('should add new types of objects (Jets, Tracks...) to the event data group', () => {
    const eventGroup = sceneManager.addEventDataTypeGroup('object');

    expect(eventGroup).toBeInstanceOf(Group);
    expect(eventGroup.parent.name).toBe('EventData');
  });

  it('should toggle depthTest of event data by updating all childrens depthTest and renderOrder', () => {
    const eventGroup = sceneManager.addEventDataTypeGroup('object');
    const childObj = new Mesh(
      new BoxGeometry(1, 1, 1),
      new MeshBasicMaterial(),
    );
    eventGroup.add(childObj);

    sceneManager.eventDataDepthTest(true);

    expect(childObj.renderOrder).toBe(0);
    expect(childObj.material.depthTest).toBe(true);

    sceneManager.eventDataDepthTest(false);

    expect(childObj.renderOrder).toBe(999);
    expect(childObj.material.depthTest).toBe(false);
  });

  it('should set the visibility of the scene eta/phi grid ', () => {
    sceneManager.setEtaPhiGrid(true);
    expect(sceneManager['etaPhiGrid'].visible).toBe(true);

    sceneManager.setEtaPhiGrid(false);
    expect(sceneManager['etaPhiGrid'].visible).toBe(false);
  });

  it('should set cartesian grid', () => {
    sceneManager.setCartesianGrid(false, 3000);
    sceneManager['cartesianGrid'].children.forEach((child) =>
      expect(child.visible).toBe(false),
    );
  });

  it('should build the same number of grid planes at any scale', () => {
    // The plane count must not depend on the scale: it was previously derived
    // from a float-accumulating loop, which dropped a plane at some scales.
    const expected = 63;
    for (const scale of [3000, 7, 1, 0.1]) {
      const manager = new SceneManager(ignoreList, true);
      manager.setCartesianGrid(false, scale);
      expect(manager['cartesianGrid'].children.length).toBe(expected);
    }
  });

  it('should set cartesian grid at a non-default scale without throwing', () => {
    // Regression: indexing assumed exactly 63 children, so a scale producing
    // fewer planes dereferenced undefined.
    for (const scale of [7, 1, 0.1, 250]) {
      const manager = new SceneManager(ignoreList, true);
      expect(() => manager.setCartesianGrid(true, scale)).not.toThrow();
    }
  });

  it('should keep grid plane indices in bounds for extreme configs', () => {
    const config = {
      showXY: true,
      showYZ: true,
      showZX: true,
      // Distances far beyond the grid extent must clamp, not overrun.
      xDistance: 999999,
      yDistance: 999999,
      zDistance: 999999,
      sparsity: 1,
    };
    expect(() =>
      sceneManager.setCartesianGrid(true, 3000, config),
    ).not.toThrow();
    sceneManager['cartesianGrid'].children.forEach((child) =>
      expect(child.visible).toBe(true),
    );
  });

  it('should not hang when sparsity is zero', () => {
    const config = {
      showXY: true,
      showYZ: true,
      showZX: true,
      xDistance: 3000,
      yDistance: 3000,
      zDistance: 3000,
      sparsity: 0,
    };
    expect(() =>
      sceneManager.setCartesianGrid(true, 3000, config),
    ).not.toThrow();
  });

  it('should return cartesian grid config', () => {
    const VALUE1 = sceneManager['cartesianGridConfig'];

    const VALUE2 = sceneManager.getCartesianGridConfig();

    expect(VALUE1).toBe(VALUE2);
  });

  it('should translate cartesian grid', () => {
    const VALUE = new Vector3(100, 100, 100);

    const distance = VALUE.length();
    const unitVector = VALUE.clone().normalize();

    const spy1 = jest.spyOn(
      SceneManager.prototype as any,
      'createCartesianGrid',
    );

    sceneManager.translateCartesianGrid(VALUE.clone());

    expect(spy1).toHaveBeenCalled();

    const spy2 = jest.spyOn(sceneManager['cartesianGrid'], 'translateOnAxis');

    sceneManager.translateCartesianGrid(VALUE.clone());
    expect(spy2).toHaveBeenCalledWith(unitVector, distance);
  });

  it('should translate cartesian labels', () => {
    const VALUE = new Vector3(100, 200, 100);

    const distance = VALUE.length();
    const unitVector = VALUE.clone().normalize();

    const spy1 = jest.spyOn(
      SceneManager.prototype as any,
      'createCartesianLabels',
    );

    sceneManager.translateCartesianLabels(VALUE.clone());

    expect(spy1).toHaveBeenCalled();

    const spy2 = jest.spyOn(sceneManager['cartesianLabels'], 'translateOnAxis');
    const spy3 = jest.spyOn(sceneManager['axis'], 'translateOnAxis');
    const spy4 = jest.spyOn(sceneManager['axisLabels'], 'translateOnAxis');

    sceneManager.translateCartesianLabels(VALUE.clone());

    expect(spy2).toHaveBeenCalledWith(unitVector, distance);
    expect(spy3).toHaveBeenCalledWith(unitVector, distance);
    expect(spy4).toHaveBeenCalledWith(unitVector, distance);
  });

  it('should show labels', () => {
    sceneManager.showLabels(true);
    sceneManager['cartesianLabels'].children.forEach((child) => {
      expect(child.visible).toBe(true);
    });

    sceneManager.showLabels(false);
    sceneManager['cartesianLabels'].children.forEach((child) => {
      expect(child.visible).toBe(false);
    });
  });

  describe('With object in scene', () => {
    let object: Mesh<BufferGeometry, MeshBasicMaterial>;
    const OBJECT_NAME = 'TestCube';

    beforeEach(() => {
      sceneManager = new SceneManager(ignoreList, true);

      const geometry = new BoxGeometry(1, 1, 1);
      const material = new MeshBasicMaterial({ color: 'white' });
      object = new Mesh(geometry, material);
      object.name = OBJECT_NAME;
      object.uuid = 'uuid';

      sceneManager.getScene().add(object);
    });

    afterEach(() => {
      sceneManager.getScene().remove(object);
    });

    it('should clear event data of the scene', () => {
      sceneManager.addEventDataTypeGroup('eventData');

      expect(sceneManager.getEventData().children.length).toBe(1);

      sceneManager.clearEventData();

      expect(sceneManager.getEventData().children.length).toBe(0);
    });

    it('should wireframe a group of objects', () => {
      sceneManager.wireframeObjects(object, true);
      expect(object.material.wireframe).toBe(true);

      sceneManager.wireframeObjects(object, false);
      expect(object.material.wireframe).toBe(false);
    });

    it('should modify opacity of an object', () => {
      sceneManager.setGeometryOpacity(object, 0.5);
      expect(object.material.opacity).toBe(0.5);

      sceneManager.setGeometryOpacity(object, 0.25);
      expect(object.material.opacity).toBe(0.25);

      sceneManager.setGeometryOpacity(object, undefined);
    });

    it('should set the opacity of an object to zero', () => {
      sceneManager.setGeometryOpacity(object, 0.5);
      sceneManager.setGeometryOpacity(object, 0);

      expect(object.material.opacity).toBe(0);
    });

    it('should change color of an OBJ geometry', () => {
      const newColor = new Color('red');
      sceneManager.changeObjectColor(object, newColor);

      expect(object.material.color).toEqual(newColor);

      const childObj = new LineSegments(new BufferGeometry());
      object.add(childObj);
      const color2 = new Color('blue');
      sceneManager.changeObjectColor(childObj, color2);
    });

    it('should change object visibility', () => {
      sceneManager.objectVisibility(object, false);
      expect(object.visible).toBe(false);

      sceneManager.objectVisibility(object, true);
      expect(object.visible).toBe(true);
    });

    it('should get position of an object', () => {
      const objPosition = sceneManager.getObjectPosition(OBJECT_NAME);

      expect(objPosition).toBeInstanceOf(Vector3);
      expect(objPosition.x).toBe(0);
      expect(objPosition.y).toBe(0);
      expect(objPosition.z).toBe(0);
    });

    it('should not get position of an object that does not exist', () => {
      const objPosition = sceneManager.getObjectPosition('nonExistingObject');

      expect(objPosition).toBeUndefined();
    });

    it('should remove a geometry from the scene', () => {
      jest.spyOn(sceneManager.getGeometries(), 'remove');

      sceneManager.removeGeometry(object);

      expect(sceneManager.getGeometries().remove).toHaveBeenCalled();
    });

    it('should remove a geometry from its parent if nested', () => {
      const parentGroup = new Group();
      const childObj = new Object3D();
      parentGroup.add(childObj);
      jest.spyOn(parentGroup, 'remove');
      jest.spyOn(sceneManager.getGeometries(), 'remove');

      sceneManager.removeGeometry(childObj);

      expect(parentGroup.remove).toHaveBeenCalledWith(childObj);
      expect(sceneManager.getGeometries().remove).toHaveBeenCalledWith(
        childObj,
      );
    });

    it('should add a geometry to the scene or custom parent', () => {
      const geom = new Object3D();
      jest.spyOn(sceneManager.getGeometries(), 'add');

      sceneManager.addGeometry(geom);
      expect(sceneManager.getGeometries().add).toHaveBeenCalledWith(geom);

      const customParent = new Group();
      jest.spyOn(customParent, 'add');
      sceneManager.addGeometry(geom, customParent);
      expect(customParent.add).toHaveBeenCalledWith(geom);
    });

    it('should scale an object', () => {
      sceneManager.scaleObject(object, 0.5);
      expect(object.scale.x).toBe(0.5);
    });

    it('should scale lowest level objects in a group', () => {
      sceneManager.addEventDataTypeGroup('object');
      const object = sceneManager.getObjectByName('object');
      const objectChild = new Mesh(new BoxGeometry(1, 1, 1));
      object.add(objectChild);

      sceneManager.scaleChildObjects('object', 1.5);
      expect(objectChild.scale.x).toBe(1.5);

      sceneManager.scaleChildObjects('object', 0.5, 'x');
      expect(objectChild.scale['x']).toBe(0.5);
    });

    it('should add label to the three.js object', () => {
      const camera = new PerspectiveCamera();
      const htmlElement = document.createElement('div');
      sceneManager.addLabelToObject(
        'label',
        'uuid',
        'labelId',
        new Vector3(0, 0, 0),
        new OrbitControls(camera, htmlElement),
      );

      expect(object.userData.label).toBe('label');
    });

    it('should change group visibility', () => {
      const group = new Group();
      group.name = 'objectsGroup';
      const childObj = new Mesh(
        new BoxGeometry(1, 1, 1),
        new MeshBasicMaterial(),
      );
      group.add(childObj);
      sceneManager.getScene().add(group);

      sceneManager.groupVisibility('objectsGroup', false, 'objectsGroup');
      expect(childObj.visible).toBe(false);

      sceneManager.groupVisibility('objectsGroup', true, 'objectsGroup');
      expect(childObj.visible).toBe(true);

      // it should not change visibility of objects that are not in the group
      sceneManager.groupVisibility('objectsGroup', false);
      expect(object.visible).toBe(true);
    });

    it('should set axis', () => {
      sceneManager.setAxis(true);
      expect((sceneManager as any).axis?.visible).toBeTruthy();

      sceneManager.setAxis(false);
      expect((sceneManager as any).axis.visible).toBeFalsy();
    });

    it('should wireframe geometries', () => {
      const testObj = new Mesh(
        new BoxGeometry(1, 1, 1),
        new MeshBasicMaterial({ wireframe: false }),
      );
      const geometryGroup = new Group();
      geometryGroup.name = SceneManager.GEOMETRIES_ID;
      geometryGroup.add(testObj);
      sceneManager.getScene().add(geometryGroup);

      sceneManager.wireframeGeometries(true);
      expect(testObj.material.wireframe).toBe(true);
      expect(testObj.material.transparent).toBe(true);
      expect(testObj.material.opacity).toBe(0.1);

      sceneManager.wireframeGeometries(false);

      expect(testObj.material.transparent).toBe(false);
      expect(testObj.material.opacity).toBe(1);
    });

    describe('wireframe and transparency', () => {
      let geometries: Object3D;

      beforeEach(() => {
        geometries = sceneManager.getGeometries();
      });

      const addPart = <T extends Material | Material[]>(material: T) => {
        const part = new Mesh(new BoxGeometry(1, 1, 1), material);
        geometries.add(part);
        return part;
      };
      const seeThrough = () =>
        new MeshBasicMaterial({ transparent: true, opacity: 0.4 });
      const state = ({
        wireframe,
        transparent,
        opacity,
      }: MeshBasicMaterial) => ({
        wireframe,
        transparent,
        opacity,
      });
      const SOLID = { wireframe: false, transparent: false, opacity: 1 };
      const SEE_THROUGH = { wireframe: false, transparent: true, opacity: 0.4 };
      const WIREFRAME = { wireframe: true, transparent: true, opacity: 0.1 };

      it('should give each part its own transparency back', () => {
        const solid = addPart(new MeshBasicMaterial());
        const glass = addPart(seeThrough());

        sceneManager.wireframeGeometries(true);
        expect([solid, glass].map((part) => state(part.material))).toEqual([
          WIREFRAME,
          WIREFRAME,
        ]);

        sceneManager.wireframeGeometries(false);
        expect(state(solid.material)).toEqual(SOLID);
        expect(state(glass.material)).toEqual(SEE_THROUGH);
      });

      it('should update the materials when it is turned off', () => {
        const { material } = addPart(new MeshBasicMaterial());

        sceneManager.wireframeGeometries(true);
        const { version } = material;
        sceneManager.wireframeGeometries(false);

        expect(material.version).toBeGreaterThan(version);
      });

      it('should not change the transparency when it is turned off without being on', () => {
        // Loading a saved state turns it off like this
        const { material } = addPart(seeThrough());

        sceneManager.wireframeGeometries(false);

        expect(state(material)).toEqual(SEE_THROUGH);
      });

      it('should remember the transparency when it is turned on twice', () => {
        const { material } = addPart(seeThrough());

        sceneManager.wireframeGeometries(true);
        sceneManager.wireframeGeometries(true);
        sceneManager.wireframeGeometries(false);

        expect(state(material)).toEqual(SEE_THROUGH);
      });

      it('should keep an opacity which was set while it is on', () => {
        const { material } = addPart(new MeshBasicMaterial());

        sceneManager.wireframeGeometries(true);
        sceneManager.setGeometryOpacity(geometries as Mesh, 0.7);
        expect(material.opacity).toBe(0.7);

        sceneManager.wireframeGeometries(false);
        expect(state(material)).toEqual({ ...SEE_THROUGH, opacity: 0.7 });
      });

      it('should wireframe parts with several or shared materials', () => {
        const materials = [new MeshBasicMaterial(), seeThrough()];
        addPart(materials);
        addPart(materials[1]);

        sceneManager.wireframeGeometries(true);
        expect(materials.map(state)).toEqual([WIREFRAME, WIREFRAME]);

        sceneManager.wireframeGeometries(false);
        expect(materials.map(state)).toEqual([SOLID, SEE_THROUGH]);
      });

      it('should not change parts which were added while it is on', () => {
        sceneManager.wireframeGeometries(true);
        const { material } = addPart(seeThrough());

        sceneManager.wireframeGeometries(false);

        expect(state(material)).toEqual(SEE_THROUGH);
      });
    });

    it('should scale Jets', () => {
      const testJet = new Mesh(
        new BoxGeometry(1, 1, 1),
        new MeshBasicMaterial(),
      );
      testJet.name = 'Jet';
      const jetsGroup = new Group();
      jetsGroup.name = 'Jets';
      jetsGroup.add(testJet);
      sceneManager.getScene().add(jetsGroup);

      sceneManager.scaleJets(10);
      expect(testJet.scale.x).toBe(10);
    });

    it('should not scale Jets', () => {
      const testJet = new Mesh(
        new BoxGeometry(1, 1, 1),
        new MeshBasicMaterial(),
      );
      testJet.name = 'Jet2';
      const jetsGroup = new Group();
      jetsGroup.name = 'Jets2';
      jetsGroup.add(testJet);
      sceneManager.getScene().add(jetsGroup);

      sceneManager.scaleJets(0);
      expect(testJet.scale.x).toBe(1);
    });

    it('should keep displaced jets anchored at their origin when scaling', () => {
      const jet = PhoenixObjects.getJet({
        eta: 0,
        phi: 0,
        energy: 1000,
        origin_X: 10,
        origin_Y: -20,
        origin_Z: 30,
      });
      const zeroEnergyJet = PhoenixObjects.getJet({
        eta: 0,
        phi: 0,
        energy: 0,
        origin_X: 10,
        origin_Y: -20,
        origin_Z: 30,
      });
      const jetsGroup = new Group();
      jetsGroup.name = 'Jets';
      jetsGroup.add(jet, zeroEnergyJet);
      sceneManager.getScene().add(jetsGroup);

      // eta=0, phi=0, energy=1000 -> length=200 along +x, center=[110, -20, 30]
      sceneManager.scaleJets(5);
      expect(jet.scale.x).toBe(5);
      expect(jet.position.x).toBeCloseTo(510, 6);
      expect(jet.position.y).toBeCloseTo(-20, 6);
      expect(jet.position.z).toBeCloseTo(30, 6);
      expect(zeroEnergyJet.position.toArray()).toEqual([10, -20, 30]);

      sceneManager.scaleJets(2);
      expect(jet.scale.x).toBe(2);
      expect(jet.position.x).toBeCloseTo(210, 6);
      expect(jet.position.y).toBeCloseTo(-20, 6);
      expect(jet.position.z).toBeCloseTo(30, 6);
      expect(zeroEnergyJet.position.toArray()).toEqual([10, -20, 30]);
    });

    it('should not produce NaN when scaling a jet whose previous scale is zero', () => {
      const jet = PhoenixObjects.getJet({
        eta: 0,
        phi: 0,
        energy: 1000,
        origin_X: 10,
        origin_Y: -20,
        origin_Z: 30,
      });
      jet.scale.setScalar(0);
      const jetsGroup = new Group();
      jetsGroup.name = 'Jets';
      jetsGroup.add(jet);
      sceneManager.getScene().add(jetsGroup);

      sceneManager.scaleJets(2);
      expect(jet.position.toArray().every(Number.isFinite)).toBe(true);
      expect(jet.position.x).toBeCloseTo(110, 6);
      expect(jet.position.y).toBeCloseTo(-20, 6);
      expect(jet.position.z).toBeCloseTo(30, 6);
    });

    it('should get an object by its name', () => {
      const objName = sceneManager.getObjectByName(OBJECT_NAME) as Mesh;

      expect(objName).toBeInstanceOf(Object3D);
      expect(objName.name).toBe('TestCube');
      expect(objName.parent.type).toBe('Scene');
    });

    it('should extend collection tracks to a radius and persist extension state', () => {
      // Create mock track collection
      const eventData = sceneManager.getEventData();
      const tracksTypeGroup = sceneManager.addEventDataTypeGroup('Tracks');
      const collection = new Group();
      collection.name = 'TestTracks';
      tracksTypeGroup.add(collection);

      // Add a mock track with pos and dparams
      const trackGroup = new Group();
      trackGroup.name = 'Track';
      const trackParams = {
        pos: [
          [0, 0, 0],
          [100, 0, 0],
          [200, 0, 0],
        ],
        dparams: [0, 0, 0, 1.5707963705062866, 0.001],
      };
      (trackGroup as any).userData = trackParams;
      collection.add(trackGroup);

      // Enable extension to radius 500
      sceneManager.extendCollectionTracks('TestTracks', 500, true);

      // Verify extension state is persisted in userData
      const updatedParams = (trackGroup as any).userData;
      expect(updatedParams.extendedToRadius).toBe(true);
      expect(updatedParams.extendRadius).toBe(500);
      expect(Array.isArray(updatedParams.extendedPos)).toBe(true);

      // Disable extension
      sceneManager.extendCollectionTracks('TestTracks', 500, false);
      const disabledParams = (trackGroup as any).userData;
      expect(disabledParams.extendedToRadius).toBe(false);
      expect(disabledParams.extendedPos.length).toBe(0);
    });

    describe('track line width', () => {
      const createTrackCollection = (collectionName: string, tracks: any[]) => {
        const tracksTypeGroup = sceneManager.addEventDataTypeGroup('Tracks');
        const collection = new Group();
        collection.name = collectionName;
        tracksTypeGroup.add(collection);
        const trackGroups = tracks.map((track) => {
          const trackGroup = PhoenixObjects.getTrack(track);
          collection.add(trackGroup);
          return trackGroup;
        });
        return trackGroups;
      };

      const getTube = (trackGroup: Object3D) =>
        trackGroup.children.find((child) => (child as Mesh).isMesh) as Mesh;

      const getRadius = (trackGroup: Object3D) =>
        (getTube(trackGroup).geometry as TubeGeometry).parameters.radius;

      const getTrackParams = (linewidth?: number) => ({
        pos: [
          [0, 0, 0],
          [100, 0, 0],
          [200, 50, 0],
        ],
        dparams: [0, 0, 0, 1.5707963705062866, 0.001],
        linewidth,
      });

      it('should scale the line width of all tracks in a collection', () => {
        const [defaultTrack, thickTrack] = createTrackCollection('Scaled', [
          getTrackParams(),
          getTrackParams(10),
        ]);
        expect(getRadius(defaultTrack)).toBe(2);
        expect(getRadius(thickTrack)).toBe(10);

        sceneManager.setCollectionLineWidthScale('Scaled', 3);

        expect(getRadius(defaultTrack)).toBe(6);
        expect(getRadius(thickTrack)).toBe(30);
        expect(defaultTrack.userData.lineWidthScale).toBe(3);

        // The scale is relative to the original line width
        sceneManager.setCollectionLineWidthScale('Scaled', 0.5);

        expect(getRadius(defaultTrack)).toBe(1);
        expect(getRadius(thickTrack)).toBe(5);
      });

      it('should keep the shape of the tracks when scaling the line width', () => {
        const [trackGroup] = createTrackCollection('Shape', [getTrackParams()]);
        const oldParameters = (getTube(trackGroup).geometry as TubeGeometry)
          .parameters;

        sceneManager.setCollectionLineWidthScale('Shape', 2);

        const newParameters = (getTube(trackGroup).geometry as TubeGeometry)
          .parameters;
        expect(newParameters.path).toBe(oldParameters.path);
        expect(newParameters.tubularSegments).toBe(
          oldParameters.tubularSegments,
        );
        expect(newParameters.radialSegments).toBe(oldParameters.radialSegments);
      });

      it('should only scale the tracks of the given collection', () => {
        const [trackGroup] = createTrackCollection('First', [getTrackParams()]);
        const [otherTrackGroup] = createTrackCollection('Second', [
          getTrackParams(),
        ]);

        sceneManager.setCollectionLineWidthScale('First', 4);

        expect(getRadius(trackGroup)).toBe(8);
        expect(getRadius(otherTrackGroup)).toBe(2);
      });

      it('should not rebuild the tubes when the line width scale has not changed', () => {
        const [trackGroup] = createTrackCollection('Unchanged', [
          getTrackParams(),
        ]);
        const geometry = getTube(trackGroup).geometry;
        const dispose = jest.spyOn(geometry, 'dispose');

        // The default scale, as applied when the menu of a collection is added
        sceneManager.setCollectionLineWidthScale('Unchanged', 1);

        expect(getTube(trackGroup).geometry).toBe(geometry);
        expect(dispose).not.toHaveBeenCalled();

        sceneManager.setCollectionLineWidthScale('Unchanged', 2);
        const scaledGeometry = getTube(trackGroup).geometry;
        sceneManager.setCollectionLineWidthScale('Unchanged', 2);

        expect(getTube(trackGroup).geometry).toBe(scaledGeometry);
        expect(getRadius(trackGroup)).toBe(4);
      });

      it('should rebuild the tubes when the line width scale changes', () => {
        const [trackGroup] = createTrackCollection('Changed', [
          getTrackParams(),
        ]);
        const geometry = getTube(trackGroup).geometry;
        const dispose = jest.spyOn(geometry, 'dispose');

        sceneManager.setCollectionLineWidthScale('Changed', 2);

        expect(getTube(trackGroup).geometry).not.toBe(geometry);
        expect(dispose).toHaveBeenCalledTimes(1);
        expect(getRadius(trackGroup)).toBe(4);

        sceneManager.setCollectionLineWidthScale('Changed', 1);

        expect(getRadius(trackGroup)).toBe(2);
      });

      it('should ignore invalid scales and unknown collections', () => {
        const [trackGroup] = createTrackCollection('Invalid', [
          getTrackParams(),
        ]);

        for (const scale of [0, -1, NaN, Infinity]) {
          sceneManager.setCollectionLineWidthScale('Invalid', scale);
          expect(getRadius(trackGroup)).toBe(2);
        }
        expect(() =>
          sceneManager.setCollectionLineWidthScale('Unknown', 2),
        ).not.toThrow();
      });

      it('should keep the line width scale when extending tracks to a radius', () => {
        const [trackGroup] = createTrackCollection('Extended', [
          getTrackParams(5),
        ]);
        sceneManager.setCollectionLineWidthScale('Extended', 2);
        const oldPath = (getTube(trackGroup).geometry as TubeGeometry)
          .parameters.path;

        sceneManager.extendCollectionTracks('Extended', 500, true);

        const tubeGeometry = getTube(trackGroup).geometry as TubeGeometry;
        expect(tubeGeometry.parameters.radius).toBe(10);
        // The tube is rebuilt from the extended track
        expect(tubeGeometry.parameters.path).not.toBe(oldPath);
      });
    });
  });

  describe('visibility snapshot', () => {
    const addCollection = (type: string, name: string) => {
      const typeGroup =
        sceneManager.getEventData().getObjectByName(type) ?? new Group();
      typeGroup.name = type;
      const collection = new Group();
      collection.name = name;
      collection.add(new Mesh(new BoxGeometry(), new MeshBasicMaterial()));
      typeGroup.add(collection);
      sceneManager.getEventData().add(typeGroup);
      return collection;
    };

    it('should apply the recorded visibility to a rebuilt collection and restore it', () => {
      const first = addCollection('Tracks', 'Hidden');
      sceneManager.objectVisibility(first, false);
      const snapshot = sceneManager.captureVisibilitySnapshot();

      // A new event rebuilds all objects, all visible again
      sceneManager.clearEventData();
      const rebuilt = addCollection('Tracks', 'Hidden');
      const other = addCollection('Tracks', 'Other');
      expect(rebuilt.visible).toBe(true);

      const restore = sceneManager.applyVisibilitySnapshot(snapshot);
      expect(rebuilt.visible).toBe(false);
      expect(rebuilt.children[0].layers.isEnabled(0)).toBe(false);
      // Collections that were not recorded are left alone
      expect(other.visible).toBe(true);

      restore();
      expect(rebuilt.visible).toBe(true);
      expect(rebuilt.children[0].layers.isEnabled(0)).toBe(true);
    });

    it('should keep a type shown that was hidden in the main view after the snapshot', () => {
      addCollection('Tracks', 'Shown');
      const snapshot = sceneManager.captureVisibilitySnapshot();

      // New event, then the whole Tracks type is hidden from the menu
      sceneManager.clearEventData();
      const rebuilt = addCollection('Tracks', 'Shown');
      const tracks = sceneManager.getEventData().getObjectByName('Tracks');
      sceneManager.objectVisibility(tracks, false);

      const restore = sceneManager.applyVisibilitySnapshot(snapshot);
      expect(tracks.visible).toBe(true);
      expect(rebuilt.visible).toBe(true);
      expect(rebuilt.children[0].layers.isEnabled(0)).toBe(true);

      restore();
      expect(tracks.visible).toBe(false);
      expect(rebuilt.children[0].layers.isEnabled(0)).toBe(false);
    });

    it('should keep a collection hidden inside a type that was shown', () => {
      addCollection('Tracks', 'Shown');
      const hidden = addCollection('Tracks', 'Hidden');
      sceneManager.objectVisibility(hidden, false);
      const snapshot = sceneManager.captureVisibilitySnapshot();

      // In the main view, the type is toggled off and on again
      const tracks = sceneManager.getEventData().getObjectByName('Tracks');
      sceneManager.objectVisibility(tracks, false);
      sceneManager.objectVisibility(tracks, true);
      expect(hidden.children[0].layers.isEnabled(0)).toBe(true);

      sceneManager.applyVisibilitySnapshot(snapshot);
      expect(hidden.visible).toBe(false);
      expect(hidden.children[0].layers.isEnabled(0)).toBe(false);
    });

    it('should keep the geometries as they were when the snapshot was taken', () => {
      const geometry = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      sceneManager.getGeometries().add(geometry);
      const snapshot = sceneManager.captureVisibilitySnapshot();

      sceneManager.objectVisibility(geometry, false);
      const restore = sceneManager.applyVisibilitySnapshot(snapshot);
      expect(geometry.visible).toBe(true);
      expect(geometry.layers.isEnabled(0)).toBe(true);

      restore();
      expect(geometry.visible).toBe(false);
      expect(geometry.layers.isEnabled(0)).toBe(false);
    });
  });

  describe('collectionFilter', () => {
    it('should evaluate cuts when an object attribute value is 0', () => {
      const collection = new Group();
      collection.name = 'TestTracks';

      const zeroEtaTrack = new Object3D();
      zeroEtaTrack.userData = { eta: 0 };
      const nonZeroEtaTrack = new Object3D();
      nonZeroEtaTrack.userData = { eta: 2 };
      collection.add(zeroEtaTrack, nonZeroEtaTrack);

      sceneManager.getEventData().add(collection);

      sceneManager.collectionFilter('TestTracks', [new Cut('eta', 1, 5)]);
      expect(zeroEtaTrack.visible).toBe(false);
      expect(nonZeroEtaTrack.visible).toBe(true);

      sceneManager.collectionFilter('TestTracks', [new Cut('eta', -1, 1)]);
      expect(zeroEtaTrack.visible).toBe(true);
      expect(nonZeroEtaTrack.visible).toBe(false);
    });
  });

  it('should apply the opacity to the jet shader', () => {
    const jet = PhoenixObjects.getJet({
      eta: 0,
      phi: 0,
      energy: 1000,
    }) as Mesh;
    const { uniforms } = jet.material as any;

    sceneManager.setGeometryOpacity(jet, 0.5);
    expect(uniforms.baseOpacity.value).toBeCloseTo(0.075);
    expect(uniforms.edgeOpacity.value).toBeCloseTo(0.35);

    sceneManager.setGeometryOpacity(jet, 1);
    expect(uniforms.edgeOpacity.value).toBeCloseTo(0.7);
  });
});
