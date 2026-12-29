import {
  Color,
  InstancedMesh,
  MeshPhongMaterial,
  Mesh,
  Object3D,
  type Object3DEventMap,
  Line,
  Points,
  type ShaderMaterial,
} from 'three';
import { SceneManager } from './scene-manager';
import { normalizeVertexLinks } from '../../helpers/vertex-utils';

/**
 * Color manager for three.js functions related to coloring of objects.
 */
export class ColorManager {
  /**
   * Create the coloring manager.
   * @param sceneManager The scene manager responsible for managing the three.js scene.
   */
  constructor(private sceneManager: SceneManager) {}

  /**
   * Look up a named event-data collection inside EventData's type groups first
   * so collections sharing their parent type-group name (e.g.
   * `EventData > Tracks > Tracks`) resolve to the collection group.
   */
  private getCollection(collectionName: string): Object3D | undefined {
    const scene = this.sceneManager?.getScene();
    if (!scene) {
      return undefined;
    }
    const eventData = scene.getObjectByName(SceneManager.EVENT_DATA_ID);
    if (eventData) {
      for (const typeGroup of eventData.children) {
        const collection = typeGroup.children.find(
          (child) => child.name === collectionName,
        );
        if (collection) {
          return collection;
        }
      }
      const fallback = eventData.getObjectByName(collectionName);
      if (fallback) {
        return fallback;
      }
    }
    return scene.getObjectByName(collectionName);
  }

  /**
   * Color objects by a property's value or range.
   * @param color Color to set for the object.
   * @param objectsGroup Name of the object(s) group to color.
   * @param customCheck Function to custom check values against object params.
   */
  colorObjectsByProperty(
    color: any,
    objectsGroup: string,
    customCheck: (objectUserData: any) => boolean,
  ) {
    const objects = this.sceneManager.getScene().getObjectByName(objectsGroup);
    if (objects) {
      objects.traverse((object: any) => {
        if (object.material?.color && customCheck(object.userData)) {
          object.material.color.set(color);
        }
      });
    }
  }

  /**
   * Color objects by a color computed from each object's parameters.
   * The color is computed once per object of the group, and applied to all of
   * its parts (e.g. both the tube and the line of a track).
   * @param objectsGroup Name of the object(s) group to color.
   * @param getColor Function computing the color from object params, or
   * `undefined` to leave the object's color unchanged.
   */
  colorObjectsByComputedColor(
    objectsGroup: string,
    getColor: (objectUserData: any) => Color | string | undefined,
  ) {
    const objects = this.getCollection(objectsGroup);
    for (const object of objects?.children ?? []) {
      if (hasInstanceColors(object)) {
        // The parameters of each cell are kept in the order of the instances.
        const instanceData = object.userData._instanceData;
        setInstanceColors(object, (i) => getColor(instanceData?.[i]));
        continue;
      }

      const color = getColor(object.userData);
      if (color !== undefined) {
        object.traverse((part) => setColorForObject(part, color));
      }
    }
  }

  /**
   * Changes the color of all objects inside an event data collection.
   * @param collectionName Name of the collection.
   * @param color Hex value representing the color.
   */
  public collectionColor(collectionName: string, color: any) {
    const collection = this.getCollection(collectionName);

    if (collection) {
      for (const child of Object.values(collection.children)) {
        child.traverse((object) => {
          setColorForObject(object, color);
        });
      }
    }
  }

  /**
   * Changes the color of all objects inside an event data collection to some random color.
   * @param collectionName Name of the collection.
   */
  public collectionColorRandom(collectionName: string) {
    if (!this.sceneManager || !this.sceneManager.getScene()) {
      return;
    }
    const scene = this.sceneManager.getScene();
    if (scene) {
      const collection = this.getCollection(collectionName);

      if (collection) {
        // One random color per object, so that the parts an object is drawn
        // with - the tube and the line of a track - are not given one each.
        for (const child of Object.values(collection.children)) {
          const randomColor = Math.floor(Math.random() * 0xffffff);
          child.traverse((object) => {
            if (hasInstanceColors(object)) {
              setInstanceColors(object, () => Math.random() * 0xffffff);
            } else {
              setColorForObject(object, randomColor);
            }
          });
        }
      }
    }
  }

  /**
   * Color tracks by the vertex they are associated with, giving each vertex
   * (and its linked tracks) a distinct color.
   * @param collectionName Name of the track collection.
   * @returns The number of tracks that were colored.
   */
  public colorTracksByVertex(collectionName: string): number {
    const scene = this.sceneManager.getScene();
    const vertices = scene.getObjectByName('Vertices');
    if (!vertices) {
      return 0;
    }

    const vertexObjects: Object3D[] = [];
    vertices.traverse((object) => {
      if (object.name === 'Vertex') {
        vertexObjects.push(object);
      }
    });

    const trackCollection = this.getCollection(collectionName);
    // Tracks can be dropped on load, so prefer matching by the original index
    // stored in userData over the position in the collection.
    const tracksByIndex = new Map<number, Object3D>();
    trackCollection?.children.forEach((track) => {
      if (track.userData.index !== undefined) {
        tracksByIndex.set(track.userData.index, track);
      }
    });

    let coloredTracks = 0;
    vertexObjects.forEach((vertexObject, vertexIndex) => {
      const { linkedTrackCollection, linkedTracks } = normalizeVertexLinks(
        vertexObject.userData,
      );
      if (!trackCollection || !linkedTrackCollection || !linkedTracks) {
        return;
      }

      const collectionIndex = linkedTrackCollection.indexOf(collectionName);
      if (collectionIndex === -1) {
        return;
      }

      const tracksToColor = linkedTracks[collectionIndex] ?? [];

      // Use explicit vertex color if set in event data, otherwise the current
      // material color (e.g. set by the user via the UI), otherwise deterministic
      // distinct color per vertex (golden ratio hue steps).
      const materialColor =
        vertexObject instanceof Mesh
          ? ((vertexObject.material as any)?.color as Color | undefined)
          : undefined;
      const vertexColor =
        vertexObject.userData.color ??
        materialColor ??
        new Color().setHSL((vertexIndex * 0.618034) % 1, 0.9, 0.55);

      setColorForObject(vertexObject, vertexColor);
      tracksToColor.forEach((trackIndex: number) => {
        const track =
          tracksByIndex.get(trackIndex) ?? trackCollection.children[trackIndex];
        track?.traverse((trackObject) => {
          setColorForObject(trackObject, vertexColor);
        });
        if (track) {
          coloredTracks++;
        }
      });
    });

    return coloredTracks;
  }
}
/**
 * Get the colour an object is currently drawn with.
 *
 * This is the counterpart of `setColorForObject` and has to stay in step with
 * it: it is used to show the collection's real colour in the UI, rather than
 * guessing it from the event data.
 * @param object Object whose colour is to be read.
 * @returns The colour of the first coloured object found, or `undefined` if
 * there is none.
 */
export function getObjectColor(
  object: Object3D<Object3DEventMap>,
): Color | undefined {
  let objectColor: Color | undefined;

  object.traverse((child) => {
    if (!objectColor) {
      objectColor = hasInstanceColors(child)
        ? getFirstInstanceColor(child)
        : getMaterialsColors(child)[0]?.clone();
    }
  });

  return objectColor;
}

/**
 * Get the colors of the materials of an object, which are the colors it is
 * drawn with.
 *
 * Most materials have a `color`, but some - like the shader material jets are
 * drawn with - keep it in a uniform instead.
 * @param object Object whose material colors are to be found.
 * @returns The colors of the object's materials, as references which can be
 * changed to recolor the object.
 */
function getMaterialsColors(object: Object3D<Object3DEventMap>): Color[] {
  const material = (object as Mesh | Line | Points).material;
  if (!material) {
    return [];
  }

  const materials = Array.isArray(material) ? material : [material];

  return materials
    .map((singleMaterial) => {
      const color = (singleMaterial as MeshPhongMaterial)?.color;
      if (color) {
        return color;
      }

      const uniforms: { [key: string]: { value: any } } | undefined = (
        singleMaterial as ShaderMaterial
      )?.uniforms;
      return uniforms
        ? Object.values(uniforms).find(
            (uniform) => uniform?.value instanceof Color,
          )?.value
        : undefined;
    })
    .filter((color): color is Color => color !== undefined);
}

/**
 * Check if an object is an instanced mesh with a color for each instance.
 * These are multiplied with the material color when drawn, so the material
 * has to stay white and only the instance colors can be changed.
 * @param object Object to check.
 * @returns Whether the object has instance colors.
 */
function hasInstanceColors(object: Object3D): object is InstancedMesh {
  return object instanceof InstancedMesh && object.instanceColor !== null;
}

/**
 * Get the color of the first instance of an instanced mesh.
 * @param mesh Instanced mesh with instance colors.
 * @returns Color of the first instance, or `undefined` if there is none.
 */
function getFirstInstanceColor(mesh: InstancedMesh): Color | undefined {
  if (mesh.count === 0) {
    return undefined;
  }
  const color = new Color();
  mesh.getColorAt(0, color);
  return color;
}

/**
 * Set the colors of the instances of an instanced mesh.
 * @param mesh Instanced mesh with instance colors.
 * @param getColor Function which returns the color for the index of an
 * instance, or `undefined` to leave its color unchanged.
 */
function setInstanceColors(
  mesh: InstancedMesh,
  getColor: (index: number) => any,
) {
  const color = new Color();
  for (let i = 0; i < mesh.count; i++) {
    const instanceColor = getColor(i);
    if (instanceColor !== undefined) {
      mesh.setColorAt(i, color.set(instanceColor));
    }
  }
  mesh.instanceColor!.needsUpdate = true;
}

/**
 * Change colour of object.
 * @param object Object to be update
 * @param color Color to set for the object.
 */
function setColorForObject(object: Object3D<Object3DEventMap>, color: any) {
  if (hasInstanceColors(object)) {
    setInstanceColors(object, () => color);
    return;
  }

  for (const materialColor of getMaterialsColors(object)) {
    materialColor.set(color);
  }
}
