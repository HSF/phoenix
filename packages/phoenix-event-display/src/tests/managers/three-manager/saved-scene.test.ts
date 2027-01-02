/**
 * @jest-environment jsdom
 */
import { TextDecoder } from 'util';
import {
  BoxGeometry,
  FileLoader,
  Group,
  Mesh,
  MeshPhongMaterial,
  Object3D,
  Vector3,
} from 'three';
import { EventDisplay } from '../../../event-display';
import { ExportManager } from '../../../managers/three-manager/export-manager';
import { ImportManager } from '../../../managers/three-manager/import-manager';
import { ThreeManager } from '../../../managers/three-manager/index';
import { RenderScheduler } from '../../../managers/three-manager/render-scheduler';
import { SceneManager } from '../../../managers/three-manager/scene-manager';
import { saveFile } from '../../../helpers/file';

jest.mock('../../../helpers/file', () => ({ saveFile: jest.fn() }));

// Save and load the scene with the real exporter and loader, and keep the
// suite's stubs for the other three.js modules.
jest.mock('../../helpers/three-jsm-mock', () => {
  const path = jest.requireActual('path');
  const threeRoot = path.dirname(path.dirname(require.resolve('three')));
  return {
    ...jest.requireActual('../../helpers/three-jsm-mock'),
    ...jest.requireActual(
      path.join(threeRoot, 'examples/jsm/exporters/GLTFExporter.js'),
    ),
    ...jest.requireActual(
      path.join(threeRoot, 'examples/jsm/loaders/GLTFLoader.js'),
    ),
  };
});

describe('saving a scene and loading it again', () => {
  const box = (name: string) => {
    const mesh = new Mesh(new BoxGeometry(), new MeshPhongMaterial());
    mesh.name = name;
    return mesh;
  };
  const group = (name: string, ...children: Object3D[]) => {
    const parent = new Group().add(...children);
    parent.name = name;
    return parent;
  };

  const menu = { removeGeometry: jest.fn() };

  /** An event display with a real scene, but without a renderer or a menu. */
  const createDisplay = () => {
    const sceneManager = new SceneManager(['AmbientLight', 'DirectionalLight']);
    const three: any = Object.create(ThreeManager.prototype);
    three.sceneManager = sceneManager;
    three.renderScheduler = new RenderScheduler();
    three.exportManager = new ExportManager();
    three.importManager = new ImportManager(
      [],
      SceneManager.EVENT_DATA_ID,
      SceneManager.GEOMETRIES_ID,
    );

    const eventDisplay: any = Object.create(EventDisplay.prototype);
    eventDisplay.graphicsLibrary = three;
    eventDisplay.ui = {
      addEventDataFolder: jest.fn(),
      addLabelsFolder: jest.fn(),
      addEventDataTypeFolder: jest.fn(),
      addCollection: jest.fn(),
      addGeometry: jest.fn(),
      getPhoenixMenuUI: () => menu,
    };
    eventDisplay.loadingManager = {
      addLoadableItem: jest.fn(),
      itemLoaded: jest.fn(),
    };
    return { eventDisplay, three, sceneManager };
  };

  let loaded: ReturnType<typeof createDisplay>;
  let shownPixel: Mesh;
  let shownBeam: Mesh;

  beforeEach(async () => {
    (globalThis as any).TextDecoder ??= TextDecoder;
    // jsdom can't fetch the data URIs which hold the geometry
    jest
      .spyOn(FileLoader.prototype, 'load')
      .mockImplementation((url: string, onLoad?: (data: any) => void) => {
        const data = Buffer.from(url.split(',')[1], 'base64');
        onLoad?.(new Uint8Array(data).buffer);
        return undefined as any;
      });

    const { three, sceneManager } = createDisplay();
    sceneManager
      .getEventData()
      .add(
        group('Tracks', group('CombinedMuonTracks', box('Track'))),
        group(
          'Muons',
          group('Muons', box('Track')),
          group('Muons_xAOD', box('Track')),
        ),
      );
    const toroid = box('Barrel Toroid');
    toroid.position.x = 5;
    sceneManager.getGeometries().add(toroid, box('Pixel'));
    sceneManager.getGeometries().scale.setScalar(2);

    const saved = new Promise<string>((resolve) =>
      (saveFile as jest.Mock).mockImplementation(resolve),
    );
    three.exportPhoenixScene();

    loaded = createDisplay();
    shownPixel = box('Pixel');
    shownBeam = box('Beam');
    loaded.sceneManager.getGeometries().add(shownPixel, shownBeam);
    menu.removeGeometry.mockImplementation((geometry: Object3D) =>
      loaded.sceneManager.removeGeometry(geometry),
    );
    await loaded.eventDisplay.parsePhoenixDisplay(await saved);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const collectionNames = () =>
    loaded.sceneManager
      .getEventData()
      .children.map((type) => [type.name, type.children.map((c) => c.name)]);

  it('should put the event data where the menu looks for it', () => {
    expect(collectionNames()).toEqual([
      ['Tracks', ['CombinedMuonTracks']],
      ['Muons', ['Muons', 'Muons_xAOD']],
    ]);
  });

  it('should remove the event data of the scene when the event changes', () => {
    loaded.three.clearEventData();

    const names: string[] = [];
    loaded.sceneManager.getScene().traverse(({ name }) => names.push(name));
    expect(names).not.toContain('CombinedMuonTracks');
  });

  it('should add every geometry to the menu', () => {
    const geometries = loaded.eventDisplay.ui.addGeometry.mock.calls.map(
      ([geometry]: [Object3D]) => geometry,
    );
    expect(geometries.map(({ name }: Object3D) => name)).toEqual([
      'Barrel Toroid',
      'Pixel',
    ]);
  });

  it('should replace only the geometries which are in the saved scene', () => {
    expect(menu.removeGeometry.mock.calls).toEqual([[shownPixel]]);
    expect(
      loaded.sceneManager.getGeometries().children.map(({ name }) => name),
    ).toEqual(['Beam', 'Barrel Toroid', 'Pixel']);
  });

  const loadedToroid = () =>
    loaded.sceneManager
      .getGeometries()
      .getObjectByName('Barrel Toroid') as Mesh;

  it('should keep the position and scale of the geometries', () => {
    const toroid = loadedToroid();

    expect(toroid.getWorldPosition(new Vector3()).x).toBeCloseTo(10);
    expect(toroid.getWorldScale(new Vector3()).x).toBeCloseTo(2);
  });

  it('should let the color of the geometries be changed', () => {
    const toroid = loadedToroid();
    loaded.sceneManager.changeObjectColor(toroid, 0x00ff00);

    expect((toroid.material as MeshPhongMaterial).color.getHex()).toBe(
      0x00ff00,
    );
  });
});
