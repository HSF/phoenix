import {
  Scene,
  Object3D,
  Color,
  LineSegments,
  Material,
  Mesh,
  MeshPhongMaterial,
  LineBasicMaterial,
  LineDashedMaterial,
  Vector3,
  Group,
  AmbientLight,
  DirectionalLight,
  MeshBasicMaterial,
  Camera,
  BufferGeometry,
  Quaternion,
  DoubleSide,
  BoxGeometry,
  CatmullRomCurve3,
  TubeGeometry,
  MeshToonMaterial,
  MeshStandardMaterial,
  Line,
  InstancedMesh,
  ShaderMaterial,
  Matrix4,
  type Object3DEventMap,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { Cut } from '../../lib/models/cut.model';
import { JET_OPACITY } from '../../helpers/constants';
import { CoordinateHelper } from '../../helpers/coordinate-helper';
import { RKHelper } from '../../helpers/rk-helper';
import { findCollection } from '../../helpers/event-data-collection';
import HelvetikerFont from './fonts/helvetiker_regular.typeface.json';

/** Visibility of an object: its `visible` flag and its layers. */
export type VisibilityState = { visible: boolean; mask: number };

/** Visibility of geometries (by uuid) and event data collections (by name). */
export type VisibilitySnapshot = {
  geometries: Map<string, VisibilityState>;
  eventData: Map<string, VisibilityState>;
};

/**
 * Manager for managing functions of the three.js scene.
 */
export class SceneManager {
  /** Object group ID containing event data. */
  public static EVENT_DATA_ID = 'EventData';
  /** Object group ID containing detector geometries. */
  public static GEOMETRIES_ID = 'Geometries';
  /** Object group ID containing label texts. */
  public static LABELS_ID = 'Labels';

  /** Three.js scene containing all the objects and event data. */
  private scene: Scene;
  /** List of objects to ignore for getting a clean scene. */
  private ignoreList: string[];
  /** An axes helper for visualizing the x, y and z-axis. */
  private axis: Object3D;
  /** Transparency of the geometry materials before they were wireframed. */
  private beforeWireframe = new WeakMap<
    Material,
    { transparent: boolean; opacity: number }
  >();
  /** Labels for the x, y and z-axis. */
  private axisLabels: Object3D;
  /** Eta/phi grid */
  private etaPhiGrid: Object3D;
  /** Cartesian grid */
  private cartesianGrid: Object3D;
  /**
   * Number of grid steps from the centre of the cartesian grid to each edge.
   * The grid spans [-scale, scale] in steps of `0.1 * scale`, so each axis has
   * `2 * CARTESIAN_GRID_STEPS + 1` planes (the centre plane plus both halves).
   */
  private static readonly CARTESIAN_GRID_STEPS = 10;
  /** Number of planes built per axis, derived from CARTESIAN_GRID_STEPS. */
  private static readonly CARTESIAN_PLANES_PER_AXIS =
    2 * SceneManager.CARTESIAN_GRID_STEPS + 1;
  /** Cartesian Grid Config */
  private cartesianGridConfig = {
    showXY: true,
    showYZ: true,
    showZX: true,
    xDistance: 0,
    yDistance: 0,
    zDistance: 0,
    sparsity: 2,
  };
  /** Cartesian grid labels */
  private cartesianLabels: Object3D;
  /** Whether to use directional light placed at the camera position. */
  private useCameraLight: boolean = true;
  /** Directional light following the camera position. */
  public cameraLight: DirectionalLight;
  /** Font for text geometry. */
  private textFont: Font = new Font(HelvetikerFont);
  /** Unsubscribe functions for the camera listener owned by each label. */
  private labelCameraSubscriptions = new Map<string, () => void>();
  /** Numbers on the X, Y and Z axes */
  private axesNumbers: Mesh[] = [];

  /**
   * Create the scene manager.
   * @param ignoreList List of objects to ignore for getting a clean scene.
   * @param useCameraLight Whether to use directional light placed at the camera position.
   */
  constructor(ignoreList: string[], useCameraLight: boolean = true) {
    this.getScene();
    this.ignoreList = ignoreList;
    this.setLights(useCameraLight);
  }

  /**
   * Initializes the lights in the scene.
   * @param useCameraLight Whether to use directional light placed at the camera position.
   */
  private setLights(useCameraLight: boolean = true) {
    this.useCameraLight = useCameraLight;

    const ambientLight = new AmbientLight(0xffffff, 1.2);
    this.scene.add(ambientLight);

    if (this.useCameraLight) {
      this.cameraLight = new DirectionalLight(0xffffff, 0.9);
      this.cameraLight.position.set(0, 0, 10);
      this.scene.add(this.cameraLight);
    } else {
      [
        [-100, -50, 100], // Bottom left
        [100, 50, -100], // Top right
        [-100, 50, -100], // Top left
        [100, -50, 100], // Bottom right
      ].forEach((position) => {
        const directionalLight = new DirectionalLight(0xffffff, 0.2);
        directionalLight.position.set(position[0], position[1], position[2]);
        this.scene.add(directionalLight);
      });
    }
  }

  /**
   * Update position of directional light for each frame rendered.
   * @param camera Camera for setting the position of directional light.
   */
  public updateLights(camera: Camera) {
    if (this.useCameraLight) {
      this.cameraLight.position.copy(camera.position);
    }
  }

  /**
   * Get the current scene and create new if it doesn't exist.
   * @returns The scene.
   */
  public getScene(): Scene {
    if (!this.scene) {
      this.scene = new Scene();
    }
    return this.scene;
  }

  /**
   * Get a clean copy of the scene.
   * @returns A clear scene with no objects from the ignoreList.
   */
  public getCleanScene(): Scene {
    const clearScene = this.scene.clone() as Scene;
    const removeList: Object3D<Object3DEventMap>[] = [];

    clearScene.traverse((object: Object3D) => {
      if (this.ignoreList.includes(object.type)) {
        removeList.push(object);
      }
    });

    clearScene.remove(...removeList);

    return clearScene;
  }

  /**
   * Modifies an object's opacity.
   * @param object Object whose opacity needs to be changed.
   * @param value Value of opacity, between 0 (transparent) and 1 (opaque).
   */
  public setGeometryOpacity(object: Mesh, value: number) {
    if (object && (value === 0 || value)) {
      object.traverse((child) => {
        for (const material of this.getMaterials(child)) {
          material.transparent = true;
          material.opacity = value;
          // The jet shader ignores `opacity`, so scale its own values
          const uniforms = (material as ShaderMaterial).uniforms;
          if (uniforms?.baseOpacity) {
            uniforms.baseOpacity.value = JET_OPACITY.base * value;
            uniforms.edgeOpacity.value = JET_OPACITY.edge * value;
          }
          // Keep this opacity when the wireframe is turned off
          this.beforeWireframe.delete(material);
        }
      });
    }
  }

  /**
   * Get the materials of an object.
   * @param object Object to get the materials of.
   * @returns All materials of the object, or none if it has no material.
   */
  private getMaterials(object: Object3D): Material[] {
    const material = (object as Mesh).material;
    return material ? [material].flat() : [];
  }

  /**
   * Changes color of an OBJ geometry.
   * @param object Object to change the color of.
   * @param value Value representing the color in hex format.
   */
  public changeObjectColor(object: Object3D, value: any) {
    if (object) {
      object.traverse((child) => {
        if (child instanceof Mesh || child instanceof LineSegments) {
          if (
            child.material instanceof MeshPhongMaterial ||
            child.material instanceof MeshBasicMaterial ||
            child.material instanceof MeshStandardMaterial ||
            child.material instanceof LineBasicMaterial
          ) {
            (child.material.color as Color).set(value);
          }
        }
      });
    }
  }

  /**
   * Changes objects visibility.
   * @param object Object to change the visibility of.
   * @param visible If the object will be visible (true) or hidden (false).
   */
  public objectVisibility(object: Object3D, visible: boolean) {
    if (object) {
      object.visible = visible;
      object.traverse((child) => {
        if (!visible) {
          child.layers.disable(0);
          child.layers.enable(1);
        } else {
          child.layers.enable(0);
          child.layers.disable(1);
        }
      });
    }
  }

  /**
   * Record which geometries and event data collections are currently shown.
   * Geometries are keyed by uuid (they survive event changes), event data by
   * `type > collection` name (those objects are rebuilt for every event).
   * @returns A snapshot to be passed to `applyVisibilitySnapshot`.
   */
  public captureVisibilitySnapshot(): VisibilitySnapshot {
    const snapshot: VisibilitySnapshot = {
      geometries: new Map(),
      eventData: new Map(),
    };
    this.getGeometries().traverse((object) => {
      snapshot.geometries.set(object.uuid, this.getVisibilityState(object));
    });
    this.forEachEventDataGroup((key, object) => {
      snapshot.eventData.set(key, this.getVisibilityState(object));
    });
    return snapshot;
  }

  /**
   * Temporarily apply a visibility snapshot to the scene.
   * Objects that are not part of the snapshot are left untouched.
   * @param snapshot Snapshot taken with `captureVisibilitySnapshot`.
   * @returns A function that restores the visibility the scene had before.
   */
  public applyVisibilitySnapshot(snapshot: VisibilitySnapshot): () => void {
    const restore: (() => void)[] = [];
    const set = (object: Object3D, state: VisibilityState) => {
      const previous = this.getVisibilityState(object);
      restore.push(() => {
        object.visible = previous.visible;
        object.layers.mask = previous.mask;
      });
      object.visible = state.visible;
      object.layers.mask = state.mask;
    };

    this.getGeometries().traverse((object) => {
      const state = snapshot.geometries.get(object.uuid);
      if (state) {
        set(object, state);
      }
    });
    // Groups come from the root down, so a collection's own state wins over
    // that of its type, as it does when objectVisibility is called on both.
    this.forEachEventDataGroup((key, object) => {
      const state = snapshot.eventData.get(key);
      if (!state) {
        return;
      }
      // Like objectVisibility, the layers apply to the whole group while
      // `visible` is only set on the group itself.
      object.traverse((child) =>
        set(child, {
          visible: child === object ? state.visible : child.visible,
          mask: state.mask,
        }),
      );
    });

    return () => restore.reverse().forEach((undo) => undo());
  }

  /**
   * Get the current visibility of an object.
   * @param object Object to read the visibility of.
   * @returns The `visible` flag and layers mask of the object.
   */
  private getVisibilityState(object: Object3D): VisibilityState {
    return { visible: object.visible, mask: object.layers.mask };
  }

  /**
   * Call a function for the event data group, then for every type in it
   * (e.g. `Tracks`), then for every collection. All of these can be hidden
   * from the Phoenix menu.
   * @param callback Receives the key (`''` for the event data group, the type
   * name, or `type > collection`) and the group.
   */
  private forEachEventDataGroup(
    callback: (key: string, group: Object3D) => void,
  ) {
    const eventData = this.getEventData();
    callback('', eventData);
    for (const type of eventData.children) {
      callback(type.name, type);
    }
    for (const type of eventData.children) {
      for (const collection of type.children) {
        callback(`${type.name} > ${collection.name}`, collection);
      }
    }
  }

  /**
   * Gets an object's position.
   * @param name Name of the object.
   * @returns Object position.
   */
  public getObjectPosition(name: string): Vector3 | undefined {
    const object = this.scene.getObjectByName(name);
    if (object) {
      return object.position;
    }
    return undefined;
  }

  /**
   * Removes a geometry from the scene.
   * @param object Geometry object to be removed.
   */
  public removeGeometry(object: Object3D) {
    const geometries = this.getGeometries() as Group;
    if (object.parent && object.parent !== geometries) {
      object.parent.remove(object);
    }
    geometries.remove(object);
  }

  /**
   * Adds a geometry to the scene.
   * @param object Geometry object to be added.
   * @param parent Optional parent to add the geometry to (defaults to geometries group).
   */
  public addGeometry(object: Object3D, parent?: Object3D) {
    const targetParent = parent ?? (this.getGeometries() as Group);
    targetParent.add(object);
  }

  /**
   * Remove label from the scene.
   * @param name Name of the label to remove.
   */
  public removeLabel(name: string) {
    this.labelCameraSubscriptions.get(name)?.();
    this.labelCameraSubscriptions.delete(name);
    const labelsGroup = this.getObjectsGroup(SceneManager.LABELS_ID);
    const object = labelsGroup.children.find((child) => child.name === name);
    if (object) {
      labelsGroup.remove(object);
      this.disposeObject3D(object);
    }
  }

  /**
   * Scales an object.
   * @param object Object to scale.
   * @param value Value to scale the object by.
   */
  public scaleObject(object: Object3D, value: any) {
    object.scale.setScalar(value);
  }

  /**
   * Adds new type of objects (Jets, Tracks...) to the event data group.
   * @param objectType Name of the object type.
   * @returns The new group added to the event data.
   */
  public addEventDataTypeGroup(objectType: string): Group {
    const eventData = this.getEventData();
    let typeGroup = this.scene.getObjectByName(objectType) as Group;
    if (!typeGroup) {
      typeGroup = new Group();
    }
    typeGroup.name = objectType;
    eventData.add(typeGroup);
    return typeGroup;
  }

  /**
   * Applies a cut to all objects inside a collection, filtering them given a parameter.
   * @param collectionName Name of the collection.
   * @param filters Cuts used to filter the objects in the collection.
   */
  public collectionFilter(collectionName: string, filters: Cut[]) {
    const eventData = this.getScene().getObjectByName(
      SceneManager.EVENT_DATA_ID,
    );
    if (!eventData) {
      return;
    }

    const collection = findCollection(eventData, collectionName);
    if (collection) {
      for (const child of Object.values(collection.children)) {
        // InstancedMesh: filter by scaling hidden instances to zero
        if (
          child.userData?._isInstancedCaloCells &&
          child instanceof InstancedMesh
        ) {
          this.filterInstancedMesh(child, filters);
          continue;
        }

        if (child.userData) {
          for (const filter of filters) {
            const value = child.userData[filter.field];
            if (value !== undefined && value !== null) {
              if (filter.cutPassed(value)) {
                child.visible = true;
              } else {
                child.visible = false;
                // Break even if one filter hides the object
                break;
              }
            }
          }
        }
      }
    }
  }

  /**
   * Changes the visibility of all elements in a group.
   * @param name Name of the group.
   * @param visible If the group will be visible (true) or hidden (false).
   * @param parentName Name of the parent object to look inside for object
   * whose visibility is to be toggled.
   */
  public groupVisibility(name: string, visible: boolean, parentName?: string) {
    const parent = parentName
      ? this.scene.getObjectByName(parentName)
      : this.scene;
    if (!parent) {
      return;
    }
    const collection =
      parentName === SceneManager.EVENT_DATA_ID
        ? findCollection(parent, name)
        : parent.getObjectByName(name);
    if (collection) {
      for (const child of Object.values(collection.children)) {
        child.visible = visible;
      }
    }
  }

  /**
   * Gets a group of objects from the scene.
   * @param identifier String that identifies the group's name.
   * @returns The object.
   */
  public getObjectsGroup(identifier: string): Object3D {
    let group = this.scene.getObjectByName(identifier);
    if (group == null) {
      group = new Group();
      group.name = identifier;
      this.scene.add(group);
    }
    return group;
  }

  /**
   * Get event data inside the scene.
   * @returns A group of objects with event data.
   */
  public getEventData(): Object3D {
    return this.getObjectsGroup(SceneManager.EVENT_DATA_ID);
  }

  /**
   * Optionally extend all tracks in a named collection out to a transverse radius.
   * Rebuilds the per-track geometries (tube + line) by appending RK extrapolated points.
   * NOTE: For large collections, consider throttling this method or computing on a worker thread.
   * @param collectionName name of the collection group under EventData
   * @param radius transverse radius in mm to extend to
   * @param enable whether to enable (append extrapolated points) or disable (revert to measured only)
   */
  public extendCollectionTracks(
    collectionName: string,
    radius: number,
    enable: boolean,
  ) {
    const eventData = this.getEventData();
    if (!eventData) return;
    const collection = findCollection(eventData, collectionName) as Group;
    if (!collection) return;

    for (const child of Object.values(collection.children)) {
      const trackGroup = child as Group;
      const trackParams = (trackGroup as any).userData;
      if (!trackParams) continue;
      if (!trackParams.pos || !trackParams.dparams) continue;

      const basePos: number[][] = trackParams.pos;
      let positions: number[][] = basePos;
      let extendedPos: number[][] = [];

      if (enable) {
        const extra = RKHelper.extrapolateFromLastPosition(trackParams, radius);
        if (extra && extra.length) {
          positions = basePos.concat(extra);
          extendedPos = extra;
        }
      }

      // Persist extension state in userData for downstream code/export
      trackParams.extendedToRadius = enable;
      trackParams.extendRadius = radius;
      trackParams.extendedPos = extendedPos;

      // Build new geometries from positions
      const points: Vector3[] = positions.map(
        (p) => new Vector3(p[0], p[1], p[2]),
      );
      const curve = new CatmullRomCurve3(points);
      const vertices = curve.getPoints(50);

      const { tubeObject, lineObject } = this.getTrackObjects(trackGroup);

      const linewidth = SceneManager.getTrackTubeRadius(trackParams);

      if (tubeObject) {
        try {
          const newGeo: any = new TubeGeometry(curve, undefined, linewidth);
          if (tubeObject.geometry) tubeObject.geometry.dispose?.();
          tubeObject.geometry = newGeo;
        } catch (e) {
          // Fall back silently if TubeGeometry not available
        }
      }

      if (lineObject) {
        const newLineGeom = new BufferGeometry().setFromPoints(vertices);
        if (lineObject.geometry) lineObject.geometry.dispose?.();
        lineObject.geometry = newLineGeom;
      }

      // Update trackGroup userData to reflect current state
      (trackGroup as any).userData = trackParams;
    }
  }

  /**
   * Scale the line width (tube radius) of all the tracks in a named collection.
   * The `linewidth` of each track from the event data is used as the base width
   * (or the default width if not given) and is multiplied by the scale.
   * The scale is stored in the `userData` of each track so it is also applied
   * when the tracks are rebuilt, e.g. when extending them to a radius.
   * @param collectionName Name of the track collection group under EventData.
   * @param scale Factor to multiply the line width of the tracks with. Has to be greater than 0.
   */
  public setCollectionLineWidthScale(collectionName: string, scale: number) {
    if (!Number.isFinite(scale) || scale <= 0) {
      return;
    }
    const collection = findCollection(this.getEventData(), collectionName);
    if (!collection) return;

    for (const trackGroup of collection.children) {
      const trackParams = trackGroup.userData;
      if (!trackParams) continue;

      trackParams.lineWidthScale = scale;

      const { tubeObject } = this.getTrackObjects(trackGroup);
      const oldGeometry = tubeObject?.geometry as TubeGeometry | undefined;
      const path = oldGeometry?.parameters?.path;
      if (!tubeObject || !path) continue;

      const { tubularSegments, radius, radialSegments, closed } =
        oldGeometry.parameters;
      const newRadius = SceneManager.getTrackTubeRadius(trackParams);
      // Rebuilding every tube is slow for large collections, so skip the
      // tubes which already have this width.
      if (newRadius === radius) continue;

      tubeObject.geometry = new TubeGeometry(
        path,
        tubularSegments,
        newRadius,
        radialSegments,
        closed,
      );
      oldGeometry.dispose();
    }
  }

  /**
   * Get the radius of the tube of a track from its parameters.
   * @param trackParams Parameters (`userData`) of the track.
   * @returns The `linewidth` of the track (or the default one) multiplied by its `lineWidthScale`.
   */
  private static getTrackTubeRadius(trackParams: any): number {
    const linewidth = trackParams.linewidth ? trackParams.linewidth : 2;
    return linewidth * (trackParams.lineWidthScale ?? 1);
  }

  /**
   * Get the tube (mesh) and the line objects of a track group.
   * @param trackGroup Group of a single track containing its tube and line.
   * @returns The tube and line objects of the track if they exist.
   */
  private getTrackObjects(trackGroup: Object3D): {
    tubeObject?: Mesh;
    lineObject?: Line;
  } {
    let tubeObject: Mesh | undefined;
    let lineObject: Line | undefined;
    for (const obj of trackGroup.children) {
      if ((obj as Mesh).isMesh) {
        tubeObject = obj as Mesh;
      } else if ((obj as Line).isLine) {
        lineObject = obj as Line;
      }
    }
    return { tubeObject, lineObject };
  }

  /**
   * Get geometries inside the scene.
   * @returns A group of objects with geometries.
   */
  public getGeometries(): Object3D {
    return this.getObjectsGroup(SceneManager.GEOMETRIES_ID);
  }

  /**
   * Clears event data of the scene.
   * Properly disposes of all GPU resources (geometries, materials, textures)
   * to prevent memory leaks during event switching.
   */
  public clearEventData() {
    this.labelCameraSubscriptions.forEach((_unsubscribe, labelId) => {
      this.removeLabel(labelId);
    });
    const eventData = this.getEventData();
    if (eventData != null) {
      this.disposeObject3D(eventData);
      this.scene.remove(eventData);
    }
    // The group is scaled down in VR and AR, and the next event has to be too
    this.getEventData().scale.copy(eventData.scale);
  }

  /**
   * Dispose everything in the scene, including the geometries of the detector.
   * The renderer is reused for the next view and would keep them otherwise.
   */
  public cleanup() {
    this.clearEventData();
    this.disposeObject3D(this.scene);
    this.scene.clear();
  }

  /**
   * Recursively disposes of all GPU resources in an Object3D hierarchy.
   * @param object The Object3D to dispose.
   */
  private disposeObject3D(object: Object3D) {
    object.traverse((child: Object3D) => {
      const mesh = child as Mesh | LineSegments | Line;

      // Dispose geometry
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }

      // Dispose material(s)
      if (mesh.material) {
        const materials = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];

        for (const material of materials) {
          // Dispose any textures attached to the material
          if ((material as any).map) {
            (material as any).map.dispose();
          }
          if ((material as any).alphaMap) {
            (material as any).alphaMap.dispose();
          }
          if ((material as any).aoMap) {
            (material as any).aoMap.dispose();
          }
          if ((material as any).bumpMap) {
            (material as any).bumpMap.dispose();
          }
          if ((material as any).displacementMap) {
            (material as any).displacementMap.dispose();
          }
          if ((material as any).emissiveMap) {
            (material as any).emissiveMap.dispose();
          }
          if ((material as any).envMap) {
            (material as any).envMap.dispose();
          }
          if ((material as any).lightMap) {
            (material as any).lightMap.dispose();
          }
          if ((material as any).metalnessMap) {
            (material as any).metalnessMap.dispose();
          }
          if ((material as any).normalMap) {
            (material as any).normalMap.dispose();
          }
          if ((material as any).roughnessMap) {
            (material as any).roughnessMap.dispose();
          }
          if ((material as any).specularMap) {
            (material as any).specularMap.dispose();
          }
          material.dispose();
        }
      }
    });
  }

  /** Returns a mesh representing the passed text. It will use this.textFont. */
  public getText(text: string, colour: Color): Mesh {
    const textGeometry = new TextGeometry(text, {
      font: this.textFont,
      size: 60,
      curveSegments: 1,
      depth: 1,
    });

    const mesh = new Mesh(
      textGeometry,
      new MeshBasicMaterial({
        color: new Color(colour),
      }),
    );
    return mesh;
  }

  /**
   * Sets scene axis visibility.
   * @param visible If the axes will be visible (true) osr hidden (false).
   * @param scale Set the scale of the axes.
   * @param labels If true (default), show labels on the end of the axes.
   */
  public setAxis(
    visible: boolean,
    scale: number = 2000,
    labels: boolean = true,
  ) {
    if (this.axis == null) {
      this.axis = new Group();

      const xColor = new Color(0xd63333);
      const yColor = new Color(0x33d633);
      const zColor = new Color(0x3333d6);
      const xMaterial = new LineBasicMaterial({ color: xColor });
      const yMaterial = new LineBasicMaterial({ color: yColor });
      const zMaterial = new LineBasicMaterial({ color: zColor });

      // X axis
      let points = [new Vector3(-scale, 0, 0), new Vector3(scale, 0, 0)];
      let geometry = new BufferGeometry().setFromPoints(points);
      const xAxis = new LineSegments(geometry, xMaterial);
      this.axis.add(xAxis);

      // Y axis
      points = [new Vector3(0, -scale, 0), new Vector3(0, scale, 0)];
      geometry = new BufferGeometry().setFromPoints(points);
      const yAxis = new LineSegments(geometry, yMaterial);
      this.axis.add(yAxis);

      // Z axis
      points = [new Vector3(0, 0, -scale), new Vector3(0, 0, scale)];
      geometry = new BufferGeometry().setFromPoints(points);
      const zAxis = new LineSegments(geometry, zMaterial);
      this.axis.add(zAxis);

      this.axis.name = 'gridline';
      this.axis.traverse((child) => (child.name = 'gridline'));
      this.scene.add(this.axis);
    }
    this.axis.visible = visible;

    if (labels && this.axisLabels == null) {
      this.axisLabels = new Group();

      const labels = ['X [cm]', 'Y [cm]', 'Z [cm]'];
      const colours = [0xff0000, 0x00ff00, 0x0000ff];
      let colourIndex = 0;
      for (const label of labels) {
        const mesh = this.getText(label, new Color(colours[colourIndex++]));
        this.axisLabels.add(mesh);
      }
      this.axisLabels.children[0].position.set(scale + 200, 0, 0);
      this.axisLabels.children[1].position.set(0, scale + 200, 0);
      this.axisLabels.children[2].position.set(0, 0, scale + 200);

      this.axisLabels.name = 'XYZ Labels';
      this.axisLabels.traverse((child) => (child.name = 'XYZ Labels'));

      this.scene.add(this.axisLabels);
    }
    if (this.axisLabels) {
      this.axisLabels.visible = visible;
    }
  }

  /**
   * Creates the cartesian grid if doesn't exist already
   * @param scale the maximum scale (dimensions: height, width, length) of the grid
   */
  private createCartesianGrid(scale: number = 3000) {
    if (this.cartesianGrid == null) {
      this.cartesianGrid = new Group();

      const xColor = new Color(0xd63333);
      const yColor = new Color(0x33d633);
      const zColor = new Color(0x3333d6);

      const xMaterial = new LineDashedMaterial({
        color: xColor,
        dashSize: 0.5,
        gapSize: 0.1,
        scale: 0.01,
      });
      const yMaterial = new LineDashedMaterial({
        color: yColor,
        dashSize: 0.5,
        gapSize: 0.1,
        scale: 0.01,
      });
      const zMaterial = new LineDashedMaterial({
        color: zColor,
        dashSize: 0.5,
        gapSize: 0.1,
        scale: 0.01,
      });

      // xy plane
      let xyPlane = new Group();
      for (
        let zStep = -SceneManager.CARTESIAN_GRID_STEPS;
        zStep <= SceneManager.CARTESIAN_GRID_STEPS;
        zStep += 1
      ) {
        const z = zStep * 0.1 * scale;
        xyPlane = new Group();

        let points = [];
        for (
          let yStep = -SceneManager.CARTESIAN_GRID_STEPS;
          yStep <= SceneManager.CARTESIAN_GRID_STEPS;
          yStep += 1
        ) {
          const y = yStep * 0.1 * scale;
          points.push(new Vector3(-scale, y, z));
          points.push(new Vector3(scale, y, z));
        }
        let geometry = new BufferGeometry().setFromPoints(points);
        const material = zMaterial;
        let lines = new LineSegments(geometry, material);
        lines.computeLineDistances();
        xyPlane.add(lines);

        points = [];
        for (
          let xStep = -SceneManager.CARTESIAN_GRID_STEPS;
          xStep <= SceneManager.CARTESIAN_GRID_STEPS;
          xStep += 1
        ) {
          const x = xStep * 0.1 * scale;
          points.push(new Vector3(x, -scale, z));
          points.push(new Vector3(x, scale, z));
        }
        geometry = new BufferGeometry().setFromPoints(points);
        lines = new LineSegments(geometry, material);
        lines.computeLineDistances();
        xyPlane.add(lines);
        this.cartesianGrid.add(xyPlane);
      }

      // YZ plane
      let yzPlane = new Group();
      for (
        let xStep = -SceneManager.CARTESIAN_GRID_STEPS;
        xStep <= SceneManager.CARTESIAN_GRID_STEPS;
        xStep += 1
      ) {
        const x = xStep * 0.1 * scale;
        yzPlane = new Group();

        let points = [];
        for (
          let yStep = -SceneManager.CARTESIAN_GRID_STEPS;
          yStep <= SceneManager.CARTESIAN_GRID_STEPS;
          yStep += 1
        ) {
          const y = yStep * 0.1 * scale;
          points.push(new Vector3(x, y, -scale));
          points.push(new Vector3(x, y, scale));
        }
        let geometry = new BufferGeometry().setFromPoints(points);
        const material = xMaterial;
        let lines = new LineSegments(geometry, material);
        lines.computeLineDistances();
        yzPlane.add(lines);

        points = [];
        for (
          let zStep = -SceneManager.CARTESIAN_GRID_STEPS;
          zStep <= SceneManager.CARTESIAN_GRID_STEPS;
          zStep += 1
        ) {
          const z = zStep * 0.1 * scale;
          points.push(new Vector3(x, -scale, z));
          points.push(new Vector3(x, scale, z));
        }
        geometry = new BufferGeometry().setFromPoints(points);
        lines = new LineSegments(geometry, material);
        lines.computeLineDistances();
        yzPlane.add(lines);
        this.cartesianGrid.add(yzPlane);
      }

      // ZX plane
      let zxPlane = new Group();
      for (
        let yStep = -SceneManager.CARTESIAN_GRID_STEPS;
        yStep <= SceneManager.CARTESIAN_GRID_STEPS;
        yStep += 1
      ) {
        const y = yStep * 0.1 * scale;
        zxPlane = new Group();

        let points = [];
        for (
          let xStep = -SceneManager.CARTESIAN_GRID_STEPS;
          xStep <= SceneManager.CARTESIAN_GRID_STEPS;
          xStep += 1
        ) {
          const x = xStep * 0.1 * scale;
          points.push(new Vector3(x, y, -scale));
          points.push(new Vector3(x, y, scale));
        }
        let geometry = new BufferGeometry().setFromPoints(points);
        const material = yMaterial;
        let lines = new LineSegments(geometry, material);
        lines.computeLineDistances();
        zxPlane.add(lines);

        points = [];
        for (
          let zStep = -SceneManager.CARTESIAN_GRID_STEPS;
          zStep <= SceneManager.CARTESIAN_GRID_STEPS;
          zStep += 1
        ) {
          const z = zStep * 0.1 * scale;
          points.push(new Vector3(-scale, y, z));
          points.push(new Vector3(scale, y, z));
        }
        geometry = new BufferGeometry().setFromPoints(points);
        lines = new LineSegments(geometry, material);
        lines.computeLineDistances();
        zxPlane.add(lines);
        this.cartesianGrid.add(zxPlane);
      }

      this.cartesianGrid.name = 'gridline';
      this.cartesianGrid.traverse((child) => (child.name = 'gridline'));
      this.cartesianGrid.children.forEach((child) => (child.visible = false));
      this.scene.add(this.cartesianGrid);
    }
  }

  /**
   * Sets scene cartesian grid visibility.
   * @param visible If the grid will be visible.
   * @param showXY If the XY planes are to be shown.
   * @param showYZ If the YZ planes are to be shown.
   * @param showZX If the ZX planes are to be shown.
   * @param xDistance The distance in x direction upto which YZ planes will be shown.
   * @param yDistance The distance in y direction upto which ZX planes will be shown.
   * @param zDistance The distance in z direction upto which XY planes will be shown.
   * @param sparsity Sparsity of the gridlines.
   * @param scale Set the scale of the grid.
   */
  public setCartesianGrid(
    visible: boolean,
    scale: number,
    config?: {
      showXY: boolean;
      showYZ: boolean;
      showZX: boolean;
      xDistance: number;
      yDistance: number;
      zDistance: number;
      sparsity: number;
    },
  ) {
    this.createCartesianGrid(scale);
    this.cartesianGrid.children.forEach((child) => (child.visible = false));

    if (typeof config === 'undefined') {
      config = this.cartesianGridConfig;
    } else {
      this.cartesianGridConfig = config;
    }

    const planesPerAxis = SceneManager.CARTESIAN_PLANES_PER_AXIS;
    // Centre plane of each axis block: the grid is laid out as three
    // consecutive blocks of `planesPerAxis` planes (XY, YZ, ZX), and the
    // centre of each block sits CARTESIAN_GRID_STEPS planes into it.
    const centres = [0, 1, 2].map(
      (axis) => axis * planesPerAxis + SceneManager.CARTESIAN_GRID_STEPS,
    );
    const distances = [config.zDistance, config.xDistance, config.yDistance];
    const visiblePlanes = [config.showXY, config.showYZ, config.showZX];

    if (!visible) {
      return;
    }

    // Guard against a zero/NaN sparsity, which would never advance the loop.
    const sparsity = config.sparsity > 0 ? config.sparsity : 1;

    for (let axis = 0; axis < 3; axis += 1) {
      if (!visiblePlanes[axis]) {
        continue;
      }

      const centre = centres[axis];
      // How many planes out from the centre this axis extends. Clamped to the
      // axis' own block so it can never reach into a neighbouring axis or off
      // the end of the children array.
      const reach = Math.min(
        Math.floor((distances[axis] * 10) / scale),
        SceneManager.CARTESIAN_GRID_STEPS,
      );

      for (let offset = 0; offset <= reach; offset += sparsity) {
        this.cartesianGrid.children[centre - offset].visible = true;
        this.cartesianGrid.children[centre + offset].visible = true;
      }
    }
  }

  /**
   * Returns the cartesian grid configuration
   */
  public getCartesianGridConfig() {
    return this.cartesianGridConfig;
  }

  /**
   * Toggle depthTest of event data by updating all children's depthTest and renderOrder.
   * @param value If depthTest will be true or false.
   */
  public eventDataDepthTest(value: boolean) {
    const object = this.getEventData();

    if (object !== null) {
      // Traversing all event data objects to change material's depthTest
      object.traverse((objectChild: any) => {
        if (objectChild.material) {
          // Changing renderOrder to make event data render on top of geometry
          // Arbitrarily setting a high value of 999
          // eslint-disable-next-line
          value
            ? (objectChild.renderOrder = 0)
            : (objectChild.renderOrder = 999);
          // Applying depthTest
          objectChild.material.depthTest = value;
        }
      });
    }
  }

  /**
   * Wireframe geometries and decrease their opacity. Turning it off gives them
   * back the transparency they had before.
   * @param value A boolean to specify if geometries are to be wireframed or not.
   */
  public wireframeGeometries(value: boolean) {
    this.getGeometries().traverse((object) => {
      for (const material of this.getMaterials(object)) {
        (material as MeshBasicMaterial).wireframe = value;
        const before = this.beforeWireframe.get(material);
        if (value) {
          if (!before) {
            const { transparent, opacity } = material;
            this.beforeWireframe.set(material, { transparent, opacity });
          }
          material.transparent = true;
          material.opacity = 0.1;
        } else if (before) {
          Object.assign(material, before);
          // three.js drew it differently while it was transparent
          material.needsUpdate = true;
          this.beforeWireframe.delete(material);
        }
      }
    });
  }

  /**
   * Wireframe a group of objects.
   * @param objectsGroup Group of the objects to be wireframed.
   * @param value A boolean to specify if objects are to be wireframed or not.
   */
  public wireframeObjects(objectsGroup: Object3D, value: boolean) {
    objectsGroup.traverse((object: any) => {
      if (object.material) {
        object.material.wireframe = value;
      }
    });
  }

  /**
   * Scale a jet cone while keeping its tip anchored at its stored origin.
   * @param jet Jet object whose scale and position are updated.
   * @param value New uniform scale factor.
   */
  public static scaleJetAboutOrigin(jet: Object3D, value: number) {
    const previousScale = jet.scale.x;
    jet.scale.setScalar(value);
    if (previousScale === 0) {
      return;
    }
    const originX = jet.userData?.origin_X || 0;
    const originY = jet.userData?.origin_Y || 0;
    const originZ = jet.userData?.origin_Z || 0;
    jet.position.set(
      originX + ((jet.position.x - originX) / previousScale) * value,
      originY + ((jet.position.y - originY) / previousScale) * value,
      originZ + ((jet.position.z - originZ) / previousScale) * value,
    );
  }

  /**
   * Change the scale of Jets.
   * @param value Factor by which the Jets are to be scaled.
   */
  public scaleJets(value: number) {
    if (value <= 0) return;

    const jets = this.scene.getObjectByName('Jets');
    if (!jets) return;
    jets.traverse((objectChild: Object3D) => {
      if (objectChild.name === 'Jet') {
        SceneManager.scaleJetAboutOrigin(objectChild, value);
      }
    });
  }

  /**
   * Scale lowest level objects in a group.
   * @param groupName Name of the group to scale objects of.
   * @param value Value of the scale. Default is 1.
   * @param axis If passed, the local axis to scale.
   */
  public scaleChildObjects(groupName: string, value: number, axis?: string) {
    const object = this.scene.getObjectByName(groupName);
    if (!object) return;
    object.traverse((objectChild: Object3D) => {
      if (objectChild.children.length === 0) {
        switch (axis) {
          case 'x':
            objectChild.scale.x = value;
            break;
          case 'y':
            objectChild.scale.y = value;
            break;
          case 'z':
            objectChild.scale.z = value;
            break;
          default:
            objectChild.scale.setScalar(value);
        }
      }
    });
  }

  /**
   * Filter an InstancedMesh by setting hidden instances to zero-scale.
   * Respects current scale factor so filter and scale don't conflict.
   * @param mesh The InstancedMesh to filter.
   * @param filters Cuts used to determine visibility of each instance.
   */
  private filterInstancedMesh(mesh: InstancedMesh, filters: Cut[]) {
    const instanceData: any[] = mesh.userData._instanceData;
    if (!instanceData) return;

    this.ensureOriginalMatrices(mesh);

    const originalMatrices: Float32Array = mesh.userData._originalMatrices;
    const scaleValue: number = mesh.userData._scaleValue ?? 1;
    const scaleAxis: string | null = mesh.userData._scaleAxis ?? null;
    const zeroMatrix = new Matrix4().makeScale(0, 0, 0);
    const tempMatrix = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scl = new Vector3();

    for (let i = 0; i < instanceData.length; i++) {
      const cell = instanceData[i];
      let visible = true;

      for (const filter of filters) {
        const value = cell[filter.field];
        if (value !== undefined && !filter.cutPassed(value)) {
          visible = false;
          break;
        }
      }

      if (visible) {
        tempMatrix.fromArray(originalMatrices, i * 16);
        // Re-apply current scale factor so filtering doesn't reset scale
        if (scaleValue !== 1) {
          tempMatrix.decompose(pos, quat, scl);
          this.applyAxisScale(scl, scaleValue, scaleAxis);
          tempMatrix.compose(pos, quat, scl);
        }
        mesh.setMatrixAt(i, tempMatrix);
      } else {
        mesh.setMatrixAt(i, zeroMatrix);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Scale instances in an InstancedMesh along an axis.
   * Stores scale state so filtering preserves it. Skips zero-scaled (filtered) instances.
   * Falls back to scaleChildObjects for non-instanced groups.
   * @param groupName Name of the group containing the InstancedMesh.
   * @param value Scale factor (1 = original size).
   * @param axis Optional axis to scale along ('x', 'y', 'z').
   */
  public scaleInstancedObjects(
    groupName: string,
    value: number,
    axis?: string,
  ) {
    const object = this.scene.getObjectByName(groupName);
    if (!object) return;

    let handled = false;
    object.traverse((child: Object3D) => {
      if (
        child.userData?._isInstancedCaloCells &&
        child instanceof InstancedMesh
      ) {
        handled = true;
        const instanceData: any[] = child.userData._instanceData;
        if (!instanceData) return;

        this.ensureOriginalMatrices(child);

        // Store scale state for filter coordination
        child.userData._scaleValue = value;
        child.userData._scaleAxis = axis ?? null;

        const originalMatrices: Float32Array = child.userData._originalMatrices;
        const tempMatrix = new Matrix4();
        const currentMatrix = new Matrix4();
        const pos = new Vector3();
        const quat = new Quaternion();
        const scl = new Vector3();

        for (let i = 0; i < instanceData.length; i++) {
          // Skip instances that are currently filtered out (zero-scale)
          child.getMatrixAt(i, currentMatrix);
          const e = currentMatrix.elements;
          if (e[0] === 0 && e[5] === 0 && e[10] === 0) continue;

          tempMatrix.fromArray(originalMatrices, i * 16);
          tempMatrix.decompose(pos, quat, scl);
          this.applyAxisScale(scl, value, axis);
          tempMatrix.compose(pos, quat, scl);
          child.setMatrixAt(i, tempMatrix);
        }

        child.instanceMatrix.needsUpdate = true;
      }
    });

    // Fallback for non-instanced objects in the same group
    if (!handled) {
      this.scaleChildObjects(groupName, value, axis);
    }
  }

  /** Snapshot the original instance matrices on first use. */
  private ensureOriginalMatrices(mesh: InstancedMesh) {
    if (!mesh.userData._originalMatrices) {
      mesh.userData._originalMatrices =
        mesh.instanceMatrix.array.slice() as Float32Array;
    }
  }

  /** Apply a scale factor to a Vector3 along a specific axis or uniformly. */
  private applyAxisScale(scl: Vector3, value: number, axis?: string | null) {
    switch (axis) {
      case 'x':
        scl.x *= value;
        break;
      case 'y':
        scl.y *= value;
        break;
      case 'z':
        scl.z *= value;
        break;
      default:
        scl.multiplyScalar(value);
    }
  }

  /**
   * Add label to the three.js object.
   * @param label Label to add to the event object.
   * @param uuid UUID of the three.js object.
   * @param labelId Unique ID of the label.
   * @param objectPosition Position of the object to place the label.
   * @param cameraControls Camera controls for making the text face the camera.
   */
  public addLabelToObject(
    label: string,
    uuid: string,
    labelId: string,
    objectPosition: Vector3,
    cameraControls: OrbitControls,
  ) {
    const object = this.scene.getObjectByProperty('uuid', uuid);
    if (!object) return;
    object.userData.label = label;

    this.removeLabel(labelId);
    const labelsGroup = this.getObjectsGroup(SceneManager.LABELS_ID);

    const textMesh = this.getText(label, new Color('#a8a8a8'));
    textMesh.position.fromArray(objectPosition.toArray());
    textMesh.name = labelId;

    labelsGroup.add(textMesh);

    this.turnLabelToCamera(labelId, textMesh, cameraControls);
  }

  /**
   * Make all labels face the camera of other controls, for example after
   * switching the view has created new ones.
   * @param cameraControls The controls whose camera the labels have to face.
   */
  public setLabelControls(cameraControls: OrbitControls) {
    for (const label of this.getObjectsGroup(SceneManager.LABELS_ID).children) {
      if (this.labelCameraSubscriptions.has(label.name)) {
        this.turnLabelToCamera(label.name, label, cameraControls);
      }
    }
  }

  /**
   * Turn a label to the camera now and whenever the camera moves.
   * @param labelId Unique ID of the label.
   * @param label The label.
   * @param cameraControls The controls of the camera.
   */
  private turnLabelToCamera(
    labelId: string,
    label: Object3D,
    cameraControls: OrbitControls,
  ) {
    this.labelCameraSubscriptions.get(labelId)?.();
    const lookAtCamera = () => {
      label.lookAt(cameraControls.object.position);
    };
    lookAtCamera();
    cameraControls.addEventListener('change', lookAtCamera);
    this.labelCameraSubscriptions.set(labelId, () => {
      cameraControls.removeEventListener('change', lookAtCamera);
    });
  }

  /**
   * Translate the cartesianGrid
   */
  public translateCartesianGrid(translate: Vector3) {
    this.createCartesianGrid();

    const distance = translate.length();
    const unitVector = translate.normalize();
    this.cartesianGrid.translateOnAxis(unitVector, distance);
  }

  /**
   * Translate Cartesian labels
   */
  public translateCartesianLabels(translate: Vector3) {
    this.createCartesianLabels();

    const distance = translate.length();
    const unitVector = translate.normalize();
    this.cartesianLabels.translateOnAxis(unitVector, distance);
    this.axis.translateOnAxis(unitVector, distance);
    this.axisLabels.translateOnAxis(unitVector, distance);
  }

  /**
   * Adds numbers (coordinates) to the axes.
   * @param scale The maximum length upto which labels are to be shown
   */
  private createCartesianLabels(scale: number = 3000) {
    if (this.cartesianLabels == null) {
      this.cartesianLabels = new Group();
      this.cartesianLabels.name = 'XYZ Labels';

      const xColor = new Color(0xd63333);
      const yColor = new Color(0x33d633);
      const zColor = new Color(0x3333d6);
      const xMaterial = new MeshBasicMaterial({
        color: xColor,
        side: DoubleSide,
      });
      const yMaterial = new MeshBasicMaterial({
        color: yColor,
        side: DoubleSide,
      });
      const zMaterial = new MeshBasicMaterial({
        color: zColor,
        side: DoubleSide,
      });

      // X Labels
      for (
        let xStep = -SceneManager.CARTESIAN_GRID_STEPS;
        xStep <= SceneManager.CARTESIAN_GRID_STEPS;
        xStep += 1
      ) {
        const x = xStep * 0.1 * scale;
        const text = this.getText((x / 10).toString(), xColor);
        text.position.set(x, 40, 0);
        this.axesNumbers.push(text);
        this.cartesianLabels.add(text);

        const geometry = new BoxGeometry(10, 30, 10);
        geometry.translate(x, 0, 0);
        const xTicks = new Mesh(geometry, xMaterial);
        this.cartesianLabels.add(xTicks);
      }

      // Y Labels
      for (
        let yStep = -SceneManager.CARTESIAN_GRID_STEPS;
        yStep <= SceneManager.CARTESIAN_GRID_STEPS;
        yStep += 1
      ) {
        const y = yStep * 0.1 * scale;
        const text = this.getText((y / 10).toString(), yColor);
        text.position.set(-40, y, 0);
        this.axesNumbers.push(text);
        this.cartesianLabels.add(text);

        const geometry = new BoxGeometry(30, 10, 10);
        geometry.translate(0, y, 0);
        const yTicks = new Mesh(geometry, yMaterial);
        this.cartesianLabels.add(yTicks);
      }

      // Z Labels
      for (
        let zStep = -SceneManager.CARTESIAN_GRID_STEPS;
        zStep <= SceneManager.CARTESIAN_GRID_STEPS;
        zStep += 1
      ) {
        const z = zStep * 0.1 * scale;
        const text = this.getText((z / 10).toString(), zColor);
        text.position.set(-40, 0, z);
        this.axesNumbers.push(text);
        this.cartesianLabels.add(text);

        const geometry = new BoxGeometry(30, 10, 10);
        geometry.translate(0, 0, z);
        const zTicks = new Mesh(geometry, zMaterial);
        this.cartesianLabels.add(zTicks);
      }

      this.cartesianLabels.traverse((child) => (child.name = 'XYZ Labels'));
      this.scene.add(this.cartesianLabels);
      this.cartesianLabels.children.forEach((child) => (child.visible = false));

      this.setAxis(false, 3000);
    }
  }

  /**
   * Aligns the axes numbers always towards the main camera
   */
  public alignText(camera: Camera) {
    if (this.cartesianLabels != null)
      this.axesNumbers.forEach((element) => {
        element.lookAt(camera.position);
      });

    if (this.axisLabels != null) {
      this.axisLabels.children.forEach((element) =>
        element.lookAt(camera.position),
      );
    }
  }

  /**
   * Show labels of the cartesian grid.
   */
  public showLabels(visible: boolean) {
    this.createCartesianLabels();
    this.setAxis(visible, 3000);
    this.cartesianLabels.children.forEach((child) => (child.visible = visible));
  }

  /**
   * Sets scene eta/phi grid visibility.
   * @param visible If the axes will be visible (true) osr hidden (false).
   * @param scale Set the scale of the axes.
   */
  public setEtaPhiGrid(visible: boolean, scale: number = 3000) {
    if (this.etaPhiGrid == null) {
      this.etaPhiGrid = new Group();

      // Currently hardcoding some of this
      let points = [];
      const radius = scale;
      const etaColour = new Color(0x0000ff);
      for (let eta = -3.0; eta <= 3.0; eta += 1.0) {
        points.push(new Vector3(0, 0, 0));
        const etaVec = CoordinateHelper.etaPhiToCartesian(
          radius,
          eta,
          Math.PI / 2.0,
        );
        const text = this.getText('η=' + eta.toPrecision(2), etaColour);
        text.position.set(etaVec.x, etaVec.y, etaVec.z);
        text.rotateOnWorldAxis(new Vector3(0, 1, 0), Math.PI / 2.0);
        this.etaPhiGrid.add(text);
        points.push(etaVec);
      }

      const etaGeometry = new BufferGeometry().setFromPoints(points);
      const etaMaterial = new LineDashedMaterial({
        color: etaColour,
        dashSize: 2,
        gapSize: 1,
        scale: 0.01,
      });
      const etaLines = new LineSegments(etaGeometry, etaMaterial);
      etaLines.computeLineDistances(); // Needed for dashed lines

      const step = (2 * Math.PI) / 8; // 8 steps
      const phiLabels = [
        '-π',
        '-3π/4',
        '-π/2,',
        '-π/4',
        '0',
        'π/4',
        'π/2,',
        '3π/4',
      ];
      let labelIndex = 0;
      const phiColor = new Color(0xff0000);
      points = [];
      const phiradius = radius * 0.9;
      for (let phi = -Math.PI; phi < Math.PI; phi += step) {
        points.push(new Vector3(0, 0, 0));
        const phiVec = CoordinateHelper.etaPhiToCartesian(phiradius, 0.0, phi);
        const text = this.getText('φ=' + phiLabels[labelIndex++], phiColor);
        text.position.set(phiVec.x, phiVec.y, phiVec.z);
        this.etaPhiGrid.add(text);
        points.push(phiVec);
      }
      const phiGeometry = new BufferGeometry().setFromPoints(points);
      const phiMaterial = new LineDashedMaterial({
        color: phiColor,
        dashSize: 1,
        gapSize: 1,
        scale: 0.01,
      });
      const phiLines = new LineSegments(phiGeometry, phiMaterial);
      phiLines.computeLineDistances(); // Needed for dashed lines

      // Add to group and scene
      this.etaPhiGrid.add(etaLines);
      this.etaPhiGrid.add(phiLines);

      this.etaPhiGrid.name = 'gridline';
      this.etaPhiGrid.traverse((child) => (child.name = 'gridline'));
      this.scene.add(this.etaPhiGrid);

      // Now, for debugging, draw phi / theta native to threejs (though flipping for azimuthal)
      // eslint-disable-next-line no-constant-condition
      if (false) {
        points = [];
        for (let polar = 0; polar < Math.PI; polar += step) {
          for (let azi = -Math.PI; azi < Math.PI; azi += step) {
            if (polar === 0 && azi > -Math.PI) continue;
            points.push(new Vector3(0, 0, 0));
            const end = new Vector3(0, 0, 0);
            end.setFromSphericalCoords(radius, polar, azi); // For threejs, phi=polar, theta=azimuthal

            const v1 = new Vector3(0, 1, 0);
            const v2 = new Vector3(0, 0, 1);
            const quaternion = new Quaternion();
            quaternion.setFromUnitVectors(v1, v2);
            end.applyQuaternion(quaternion);

            points.push(end);
            const text = this.getText(
              '(\u03C6,\u03B8) = ' +
                azi.toPrecision(1) +
                ' , ' +
                polar.toPrecision(1),
              new Color(0x00ff00),
            );
            text.position.set(end.x, end.y, end.z);
            this.etaPhiGrid.add(text);
          }
        }
        const geometry2 = new BufferGeometry().setFromPoints(points);
        const material2 = new LineDashedMaterial({ color: 0x00ff00 });
        const lines2 = new LineSegments(geometry2, material2);
        this.etaPhiGrid.add(lines2);
        this.scene.add(this.etaPhiGrid);
      }
    }
    this.etaPhiGrid.visible = visible;
  }

  /**
   * Get an object by its name.
   * @param name Name of the object.
   * @returns The object.
   */
  public getObjectByName(name: string): Object3D {
    const object = this.scene.getObjectByName(name);
    if (object) return object;
    return new Object3D();
  }
  /**
   * Toggle visibility of all labels in the scene.
   * @param visible If the labels will be visible (true) or hidden (false).
   */
  public toggleLables(visible: boolean): void {
    const labelsGroup = this.getObjectsGroup(SceneManager.LABELS_ID);
    if (labelsGroup) {
      labelsGroup.visible = visible;

      labelsGroup.traverse((child: Object3D) => {
        child.visible = visible;
      });
    }
  }
}
