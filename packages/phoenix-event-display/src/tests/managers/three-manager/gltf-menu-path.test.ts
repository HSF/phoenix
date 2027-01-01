/**
 * @jest-environment jsdom
 */
import { Scene } from 'three';
import { ImportManager } from '../../../managers/three-manager/import-manager';

describe('ImportManager GLTF menu path', () => {
  it('uses the menu path from the scene name when none is given', async () => {
    const scene = new Scene();
    scene.name = 'Detector_>_Tracker_>_Pixel';
    const importManager = new ImportManager([], 'EventData', 'Geometries');
    // Skip real file parsing and hand the importer a ready-made scene
    jest.spyOn(importManager as any, 'getGLTFLoader').mockReturnValue({
      parse: (_data: unknown, _path: string, onLoad: (gltf: any) => void) =>
        onLoad({ scene, scenes: [scene] }),
    });
    const file = {
      name: 'pixel.glb',
      arrayBuffer: async () => new ArrayBuffer(0),
    } as File;

    const [geometry] = await importManager.parseGLTFGeometry(file);

    expect(geometry.menuNodeName).toBe('Detector > Tracker');
  });
});
