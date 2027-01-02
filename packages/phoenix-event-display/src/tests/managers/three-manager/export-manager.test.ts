/**
 * @jest-environment jsdom
 */
import { Color, Group, Mesh, Object3D, Scene, ShaderMaterial } from 'three';
import { ExportManager } from '../../../managers/three-manager/export-manager';
import { saveFile } from '../../../helpers/file';

jest.mock('../../../helpers/file', () => ({
  saveFile: jest.fn(),
}));

describe('ExportManager', () => {
  let exportManager: ExportManager;

  beforeEach(() => {
    exportManager = new ExportManager();
    jest.clearAllMocks();
  });

  it('should export scene to OBJ', () => {
    const scene = new Scene();

    exportManager.exportSceneToOBJ(scene);

    expect(saveFile).toHaveBeenCalledWith(
      expect.any(String),
      'phoenix-obj.obj',
      'text/plain',
    );
  });

  it('should save event data configuration', () => {
    const eventData = new Group();
    const tracks = new Group();
    tracks.name = 'Tracks';
    const trackCol = new Object3D();
    trackCol.name = 'TrackCollection';
    const unnamed = new Object3D();
    tracks.add(trackCol, unnamed);

    const unnamedType = new Group();
    eventData.add(tracks, unnamedType);

    const config = (exportManager as any).saveEventDataConfiguration(eventData);

    expect(config).toEqual({
      Tracks: ['TrackCollection'],
    });
  });

  it('should save geometries configuration excluding EventData', () => {
    const geometries = new Group();
    const detector = new Object3D();
    detector.name = 'Detector';
    const eventData = new Object3D();
    eventData.name = 'EventData';
    geometries.add(detector, eventData);

    const config = (exportManager as any).saveGeometriesConfiguration(
      geometries,
    );

    expect(config).toEqual(['Detector']);
  });

  it('should export phoenix scene with sceneConfiguration and scene', () => {
    const scene = new Scene();
    const eventData = new Group();
    const jets = new Group();
    jets.name = 'Jets';
    const jetCol = new Object3D();
    jetCol.name = 'JetCollection';
    jets.add(jetCol);
    eventData.add(jets);

    const geometries = new Group();
    const barrel = new Object3D();
    barrel.name = 'Barrel';
    geometries.add(barrel);

    exportManager.exportPhoenixScene(scene, eventData, geometries);

    expect(saveFile).toHaveBeenCalledWith(
      expect.any(String),
      'phoenix-scene.phnx',
      'text/plain',
    );
    const saved = JSON.parse(jest.mocked(saveFile).mock.calls[0][0] as string);
    expect(saved.sceneConfiguration).toEqual({
      eventData: { Jets: ['JetCollection'] },
      geometries: ['Barrel'],
    });
    expect(saved).toHaveProperty('scene');
  });

  it('should give jets a material which can be saved', () => {
    const scene = new Scene();
    const color = new Color(0x2194ce);
    const jet = new Mesh(
      undefined,
      new ShaderMaterial({ uniforms: { jetColor: { value: color } } }),
    );
    scene.add(jet);

    exportManager.exportPhoenixScene(scene, new Group(), new Group());

    const material = jet.material as any;
    expect(material.isMeshStandardMaterial).toBe(true);
    expect(material.color.getHex()).toBe(0x2194ce);
    expect(material.transparent).toBe(true);
  });
});
