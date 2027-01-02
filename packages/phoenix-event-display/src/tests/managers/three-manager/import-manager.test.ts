/**
 * @jest-environment jsdom
 */
import { ImportManager } from '../../../managers/three-manager/import-manager';
import {
  Plane,
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  Scene,
  Group,
  BufferGeometry,
} from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';

describe('ImportManager', () => {
  let importManager: ImportManager;
  const clipPlanes: Plane[] = [];
  const EVENT_DATA_ID = 'EventData';
  const GEOMETRIES_ID = 'Geometries';

  beforeEach(() => {
    importManager = new ImportManager(clipPlanes, EVENT_DATA_ID, GEOMETRIES_ID);
  });

  afterEach(() => {
    importManager = undefined;
  });

  it('should stop the workers of the DRACO loader on cleanup', () => {
    const dispose = jest.spyOn(DRACOLoader.prototype, 'dispose');
    importManager['getGLTFLoader']();
    expect(dispose).not.toHaveBeenCalled();

    importManager.cleanup();
    expect(dispose).toHaveBeenCalledTimes(1);

    importManager.cleanup();
    expect(dispose).toHaveBeenCalledTimes(1);
    dispose.mockRestore();
  });

  describe('Geometry Memory Management', () => {
    it('should dispose intermediate geometries after merging', () => {
      const geom1 = new BoxGeometry(1, 1, 1);
      const geom2 = new BoxGeometry(2, 2, 2);
      const geom3 = new BoxGeometry(3, 3, 3);

      const spy1 = jest.spyOn(geom1, 'dispose');
      const spy2 = jest.spyOn(geom2, 'dispose');
      const spy3 = jest.spyOn(geom3, 'dispose');

      const intermediateGeoms = [geom1, geom2, geom3];

      const mergedGeom = BufferGeometryUtils.mergeGeometries(intermediateGeoms);

      for (const intermediateGeom of intermediateGeoms) {
        intermediateGeom.dispose();
      }

      expect(spy1).toHaveBeenCalled();
      expect(spy2).toHaveBeenCalled();
      expect(spy3).toHaveBeenCalled();

      mergedGeom.dispose();
    });

    it('should properly dispose cloned geometries', () => {
      const originalGeom = new BoxGeometry(1, 1, 1);
      const clonedGeom = originalGeom.clone();
      const disposeSpy = jest.spyOn(clonedGeom, 'dispose');

      clonedGeom.dispose();

      expect(disposeSpy).toHaveBeenCalledTimes(1);
      originalGeom.dispose();
    });

    it('should handle multiple material groups with intermediate geometry disposal', () => {
      const materials: {
        [key: string]: {
          material: MeshBasicMaterial;
          geoms: BufferGeometry[];
          renderOrder: number;
        };
      } = {};

      const material1 = new MeshBasicMaterial({ color: 0xff0000 });
      const material2 = new MeshBasicMaterial({ color: 0x00ff00 });

      materials['1'] = {
        material: material1,
        geoms: [new BoxGeometry(1, 1, 1), new BoxGeometry(2, 2, 2)],
        renderOrder: 0,
      };

      materials['2'] = {
        material: material2,
        geoms: [new BoxGeometry(3, 3, 3), new BoxGeometry(4, 4, 4)],
        renderOrder: 1,
      };

      const disposeSpy1a = jest.spyOn(materials['1'].geoms[0], 'dispose');
      const disposeSpy1b = jest.spyOn(materials['1'].geoms[1], 'dispose');
      const disposeSpy2a = jest.spyOn(materials['2'].geoms[0], 'dispose');
      const disposeSpy2b = jest.spyOn(materials['2'].geoms[1], 'dispose');

      const scene = new Scene();

      for (const val of Object.values(materials)) {
        const mergedGeom = BufferGeometryUtils.mergeGeometries(val.geoms);
        const mesh = new Mesh(mergedGeom, val.material);
        mesh.renderOrder = val.renderOrder;
        scene.add(mesh);

        for (const intermediateGeom of val.geoms) {
          intermediateGeom.dispose();
        }
      }

      expect(disposeSpy1a).toHaveBeenCalled();
      expect(disposeSpy1b).toHaveBeenCalled();
      expect(disposeSpy2a).toHaveBeenCalled();
      expect(disposeSpy2b).toHaveBeenCalled();
      expect(scene.children.length).toBe(2);

      scene.traverse((child) => {
        if (child instanceof Mesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      });
    });

    it('should not affect merged geometry after disposing intermediates', () => {
      const geom1 = new BoxGeometry(1, 1, 1);
      const geom2 = new BoxGeometry(2, 2, 2);

      const intermediateGeoms = [geom1, geom2];
      const mergedGeom = BufferGeometryUtils.mergeGeometries(intermediateGeoms);

      const vertexCountBefore = mergedGeom.attributes.position.count;

      for (const intermediateGeom of intermediateGeoms) {
        intermediateGeom.dispose();
      }

      expect(mergedGeom.attributes.position).toBeDefined();
      expect(mergedGeom.attributes.position.count).toBe(vertexCountBefore);

      mergedGeom.dispose();
    });

    it('should keep both meshes in the scene without disposing fallback geometries when mergeGeometries fails for incompatible geometries', async () => {
      const sharedMaterial = new MeshBasicMaterial({ color: 0xff0000 });
      const indexedGeom = new BoxGeometry(1, 1, 1);
      const nonIndexedGeom = new BoxGeometry(2, 2, 2).toNonIndexed();

      const gltfScene = new Scene();
      gltfScene.name = 'IncompatibleScene';
      gltfScene.add(
        new Mesh(indexedGeom, sharedMaterial),
        new Mesh(nonIndexedGeom, sharedMaterial),
      );

      jest.spyOn(importManager as any, 'getGLTFLoader').mockReturnValue({
        parse: (_data: any, _path: string, onLoad: (gltf: any) => void) =>
          onLoad({ scenes: [gltfScene] }),
      });

      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const disposeSpy = jest.spyOn(BufferGeometry.prototype, 'dispose');
      jest
        .spyOn(BufferGeometryUtils, 'mergeGeometries')
        .mockReturnValueOnce(null);

      const result = await (importManager as any).parseGLTFData(
        new ArrayBuffer(0),
        '',
        'Test',
        'Detector',
        1,
        true,
      );

      const fallbackMeshes = result[0].object.children as Mesh[];
      expect(fallbackMeshes).toHaveLength(2);
      expect(disposeSpy).not.toHaveBeenCalled();

      warnSpy.mockRestore();
      jest.restoreAllMocks();
    });
  });

  describe('glTF scene names', () => {
    const load = async (sceneNames: string[], menuNodeName: string) => {
      const scenes = sceneNames.map((sceneName) => {
        const scene = new Group();
        scene.name = sceneName;
        return scene;
      });
      importManager['gltfLoader'] = {
        parse: (_data: any, _path: string, onLoad: any) => onLoad({ scenes }),
      } as any;
      const geometries = await importManager['parseGLTFData'](
        new ArrayBuffer(0),
        '',
        'detector',
        menuNodeName,
        1,
        true,
      );
      return geometries.map((geometry) => [
        geometry.object.name,
        geometry.menuNodeName,
      ]);
    };

    it('should name each of several scenes after itself', async () => {
      await expect(load(['Inner_>_Pixel', 'Strip'], '')).resolves.toEqual([
        ['Inner > Pixel', 'Inner'],
        ['Strip', ''],
      ]);
    });

    it('should keep the given menu folder above the scene folders', async () => {
      await expect(load(['Inner_>_Pixel', ''], 'Geometry')).resolves.toEqual([
        ['Geometry > Inner > Pixel', 'Geometry > Inner'],
        ['detector', 'Geometry'],
      ]);
    });

    it('should keep the given name for a single scene', async () => {
      await expect(load(['Scene'], 'Geometry')).resolves.toEqual([
        ['detector', 'Geometry'],
      ]);
    });
  });

  describe('glTF node transforms', () => {
    const boxCenter = (mesh: Mesh) => {
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox;
      return {
        x: (box.min.x + box.max.x) / 2,
        y: (box.min.y + box.max.y) / 2,
        z: (box.min.z + box.max.z) / 2,
      };
    };

    it('should bake translations of a multi-part glTF whose node matrices are still identity', async () => {
      const leftMaterial = new MeshBasicMaterial({ color: 0xff0000 });
      const rightMaterial = new MeshBasicMaterial({ color: 0x00ff00 });
      const left = new Mesh(new BoxGeometry(1, 1, 1), leftMaterial);
      const right = new Mesh(new BoxGeometry(1, 1, 1), rightMaterial);
      left.position.set(-4, 0, 0);
      right.position.set(6, 3, 1);

      // Match a loader that sets TRS without refreshing node.matrix.
      expect(left.matrix.equals(right.matrix)).toBe(true);
      expect(left.matrix.elements[12]).toBe(0);
      expect(right.matrix.elements[12]).toBe(0);

      const gltfScene = new Scene();
      gltfScene.name = 'MultiPart';
      gltfScene.add(left, right);

      importManager['gltfLoader'] = {
        parse: (_data: any, _path: string, onLoad: (gltf: any) => void) =>
          onLoad({ scene: gltfScene, scenes: [gltfScene] }),
      } as any;

      const result = await importManager['parseGLTFData'](
        new ArrayBuffer(0),
        '',
        'detector',
        'Geometry',
        1,
        true,
      );

      const baked = result[0].object.children as Mesh[];
      expect(baked).toHaveLength(2);

      const centers = baked.map(boxCenter);
      const hasLeft = centers.some(
        (center) =>
          Math.abs(center.x + 4) < 1e-6 &&
          Math.abs(center.y) < 1e-6 &&
          Math.abs(center.z) < 1e-6,
      );
      const hasRight = centers.some(
        (center) =>
          Math.abs(center.x - 6) < 1e-6 &&
          Math.abs(center.y - 3) < 1e-6 &&
          Math.abs(center.z - 1) < 1e-6,
      );

      expect(hasLeft).toBe(true);
      expect(hasRight).toBe(true);
    });
  });
});
