import {
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
} from 'three';
import {
  ColorManager,
  getObjectColor,
} from '../../../managers/three-manager/color-manager';
import { SceneManager } from '../../../managers/three-manager/scene-manager';
import { PhoenixObjects } from '../../../loaders/objects/phoenix-objects';

describe('getObjectColor', () => {
  it('should read the color of a mesh', () => {
    const mesh = new Mesh(
      new BufferGeometry(),
      new MeshPhongMaterial({ color: 0xff0000 }),
    );

    expect(getObjectColor(mesh)?.getHexString()).toBe('ff0000');
  });

  it('should read the color of a mesh with several materials', () => {
    const mesh = new Mesh(new BufferGeometry(), [
      new MeshPhongMaterial({ color: 0x00ff00 }),
      new MeshPhongMaterial({ color: 0x0000ff }),
    ]);

    expect(getObjectColor(mesh)?.getHexString()).toBe('00ff00');
  });

  it('should read the color of lines and points', () => {
    const line = new Line(
      new BufferGeometry(),
      new LineBasicMaterial({ color: 0x0000ff }),
    );
    const points = new Points(
      new BufferGeometry(),
      new PointsMaterial({ color: 0xffd166 }),
    );

    expect(getObjectColor(line)?.getHexString()).toBe('0000ff');
    expect(getObjectColor(points)?.getHexString()).toBe('ffd166');
  });

  it('should read the color of an instanced mesh', () => {
    const instancedMesh = new InstancedMesh(
      new BufferGeometry(),
      new MeshBasicMaterial({ color: 0xfff69a }),
      4,
    );

    expect(getObjectColor(instancedMesh)?.getHexString()).toBe('fff69a');
  });

  it('should find the color of a nested object', () => {
    const group = new Group();
    const child = new Group();
    child.add(
      new Mesh(
        new BufferGeometry(),
        new MeshPhongMaterial({ color: 0x2194ce }),
      ),
    );
    group.add(child);

    expect(getObjectColor(group)?.getHexString()).toBe('2194ce');
  });

  it('should return undefined when there is nothing colored', () => {
    expect(getObjectColor(new Group())).toBeUndefined();
  });

  it('should read the color of a shader material held in a uniform', () => {
    // Jets are drawn with a shader material, which has no `color` of its own.
    const mesh = new Mesh(
      new BufferGeometry(),
      new ShaderMaterial({
        uniforms: { jetColor: { value: new Color(0x2194ce) } },
      }),
    );

    expect(getObjectColor(mesh)?.getHexString()).toBe('2194ce');
  });

  it('should not return a reference to the material color', () => {
    const material = new MeshPhongMaterial({ color: 0xff0000 });
    const mesh = new Mesh(new BufferGeometry(), material);

    const color = getObjectColor(mesh);
    color?.set(0x000000);

    expect(material.color.getHexString()).toBe('ff0000');
  });
});

describe('ColorManager', () => {
  it('should read back the color it applied to a collection', () => {
    // The color shown in the menu has to be the color the collection is
    // actually drawn with, which is what these two doing the same thing means.
    const scene = new Scene();
    const eventData = new Group();
    eventData.name = SceneManager.EVENT_DATA_ID;
    const collection = new Group();
    collection.name = 'TestCollection';
    collection.add(
      new Mesh(
        new BufferGeometry(),
        new MeshPhongMaterial({ color: 0xff0000 }),
      ),
    );
    eventData.add(collection);
    scene.add(eventData);

    const colorManager = new ColorManager({
      getScene: () => scene,
    } as unknown as SceneManager);

    colorManager.collectionColor('TestCollection', '#0adb2d');

    expect(getObjectColor(collection)?.getHexString()).toBe('0adb2d');
  });

  it('should color objects drawn with a shader material', () => {
    // Jets used to be left out when a collection was recolored, as their color
    // lives in a uniform rather than on the material.
    const scene = new Scene();
    const eventData = new Group();
    eventData.name = SceneManager.EVENT_DATA_ID;
    const collection = new Group();
    collection.name = 'Jets';
    const jetMaterial = new ShaderMaterial({
      uniforms: { jetColor: { value: new Color(0x2194ce) } },
    });
    collection.add(new Mesh(new BufferGeometry(), jetMaterial));
    eventData.add(collection);
    scene.add(eventData);

    const colorManager = new ColorManager({
      getScene: () => scene,
    } as unknown as SceneManager);

    colorManager.collectionColor('Jets', '#0adb2d');

    expect(jetMaterial.uniforms.jetColor.value.getHexString()).toBe('0adb2d');
  });

  describe('calorimeter cells', () => {
    let cells: InstancedMesh;
    let collection: Group;
    let colorManager: ColorManager;

    /** Get the colors the cells are drawn with, as three.js computes them. */
    const drawnColors = () =>
      Array.from({ length: cells.count }, (_, i) => {
        const color = new Color();
        cells.getColorAt(i, color);
        return color
          .multiply((cells.material as MeshPhongMaterial).color)
          .getHexString();
      });

    beforeEach(() => {
      cells = PhoenixObjects.getCaloCellsInstanced([
        { energy: 1, phi: 0, eta: 0, color: '#ff0000' },
        { energy: 2, phi: 1, eta: 1, color: '#0000ff' },
        { energy: 3, phi: 2, eta: 2 },
      ]) as InstancedMesh;

      const scene = new Scene();
      const eventData = new Group();
      eventData.name = SceneManager.EVENT_DATA_ID;
      collection = new Group();
      collection.name = 'LAr';
      collection.add(cells);
      eventData.add(collection);
      scene.add(eventData);
      colorManager = new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);
    });

    it('should draw each cell with its own color', () => {
      expect(drawnColors()).toEqual(['ff0000', '0000ff', 'ffd166']);
    });

    it('should draw the cells with the color chosen for the collection', () => {
      colorManager.collectionColor('LAr', '#2194ce');

      expect(drawnColors()).toEqual(['2194ce', '2194ce', '2194ce']);
      expect(getObjectColor(collection)?.getHexString()).toBe('2194ce');
    });

    it('should compute the color of each cell from its parameters', () => {
      colorManager.colorObjectsByComputedColor('LAr', ({ energy }) =>
        energy === 2 ? undefined : energy === 1 ? '#00ff00' : '#2194ce',
      );

      // The second cell keeps its color.
      expect(drawnColors()).toEqual(['00ff00', '0000ff', '2194ce']);
    });

    it('should give each cell a random color', () => {
      const random = jest
        .spyOn(Math, 'random')
        .mockReturnValueOnce(0)
        .mockReturnValueOnce(0.25)
        .mockReturnValueOnce(0.5)
        .mockReturnValueOnce(0.75);

      colorManager.collectionColorRandom('LAr');
      random.mockRestore();

      expect(new Set(drawnColors()).size).toBe(3);
    });
  });

  describe('colorObjectsByComputedColor', () => {
    /** Put the objects in a collection of a scene and get a manager for it. */
    const setUp = (...objects: (Mesh | Group)[]) => {
      const scene = new Scene();
      const collection = new Group();
      collection.name = 'TestCollection';
      collection.add(...objects);
      scene.add(collection);
      return new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);
    };

    it('should give all parts of an object the same color', () => {
      // A track is a group of a tube and a line inside it.
      const tube = new Mesh(
        new BufferGeometry(),
        new MeshPhongMaterial({ color: 0xff0000 }),
      );
      const line = new Line(
        new BufferGeometry(),
        new LineBasicMaterial({ color: 0xff0000 }),
      );
      const track = new Group();
      track.add(tube, line);

      let objectIndex = 0;
      const colors = ['#0adb2d', '#2d0adb'];
      setUp(track).colorObjectsByComputedColor(
        'TestCollection',
        () => colors[objectIndex++],
      );

      expect(objectIndex).toBe(1);
      expect(tube.material.color.getHexString()).toBe('0adb2d');
      expect(line.material.color.getHexString()).toBe('0adb2d');
    });

    it('should color objects drawn with a shader material', () => {
      const jetMaterial = new ShaderMaterial({
        uniforms: { jetColor: { value: new Color(0x2194ce) } },
      });

      setUp(
        new Mesh(new BufferGeometry(), jetMaterial),
      ).colorObjectsByComputedColor('TestCollection', () => '#0adb2d');

      expect(jetMaterial.uniforms.jetColor.value.getHexString()).toBe('0adb2d');
    });
  });

  describe('colorTracksByVertex', () => {
    it('should color tracks by vertex when linkedTracks is a 2D array', () => {
      const scene = new Scene();
      const vertices = new Group();
      vertices.name = 'Vertices';
      const vertex = new Mesh(
        new BufferGeometry(),
        new MeshPhongMaterial({ color: 0xff0000 }),
      );
      vertex.name = 'Vertex';
      vertex.userData = {
        linkedTrackCollection: ['Tracks'],
        linkedTracks: [[0]],
        color: new Color(0xff0000),
      };
      vertices.add(vertex);
      scene.add(vertices);

      const trackCollection = new Group();
      trackCollection.name = 'Tracks';
      const track = new Line(
        new BufferGeometry(),
        new LineBasicMaterial({ color: 0x000000 }),
      );
      trackCollection.add(track);
      scene.add(trackCollection);

      const colorManager = new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);

      const colored = colorManager.colorTracksByVertex('Tracks');
      expect(colored).toBe(1);
      expect(getObjectColor(track)?.getHexString()).toBe('ff0000');
    });

    it('should color tracks by vertex when linkedTracks is a 1D array (JiveXML / legacy)', () => {
      const scene = new Scene();
      const vertices = new Group();
      vertices.name = 'Vertices';
      const vertex = new Mesh(
        new BufferGeometry(),
        new MeshPhongMaterial({ color: 0x00ff00 }),
      );
      vertex.name = 'Vertex';
      vertex.userData = {
        linkedTrackCollection: 'Tracks',
        linkedTracks: [0],
        color: new Color(0x00ff00),
      };
      vertices.add(vertex);
      scene.add(vertices);

      const trackCollection = new Group();
      trackCollection.name = 'Tracks';
      const track = new Line(
        new BufferGeometry(),
        new LineBasicMaterial({ color: 0x000000 }),
      );
      trackCollection.add(track);
      scene.add(trackCollection);

      const colorManager = new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);

      const colored = colorManager.colorTracksByVertex('Tracks');
      expect(colored).toBe(1);
      expect(getObjectColor(track)?.getHexString()).toBe('00ff00');
    });

    it('should not color tracks when collectionName does not match', () => {
      const scene = new Scene();
      const vertices = new Group();
      vertices.name = 'Vertices';
      const vertex = new Mesh(
        new BufferGeometry(),
        new MeshPhongMaterial({ color: 0x0000ff }),
      );
      vertex.name = 'Vertex';
      vertex.userData = {
        linkedTrackCollection: 'Tracks',
        linkedTracks: [0],
      };
      vertices.add(vertex);
      scene.add(vertices);

      const trackCollection = new Group();
      trackCollection.name = 'Tracks';
      const track = new Line(
        new BufferGeometry(),
        new LineBasicMaterial({ color: 0x111111 }),
      );
      trackCollection.add(track);
      scene.add(trackCollection);

      const colorManager = new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);

      const colored = colorManager.colorTracksByVertex('OtherTracks');
      expect(colored).toBe(0);
      expect(getObjectColor(track)?.getHexString()).toBe('111111');
    });

    it('should not match legacy 1D linkedTrackCollection by substring', () => {
      const scene = new Scene();
      const vertices = new Group();
      vertices.name = 'Vertices';
      const vertex = new Mesh(
        new BufferGeometry(),
        new MeshPhongMaterial({ color: 0x0000ff }),
      );
      vertex.name = 'Vertex';
      vertex.userData = {
        linkedTrackCollection: 'CombinedInDetTracks',
        linkedTracks: [0],
      };
      vertices.add(vertex);
      scene.add(vertices);

      const trackCollection = new Group();
      trackCollection.name = 'Tracks';
      const track = new Line(
        new BufferGeometry(),
        new LineBasicMaterial({ color: 0x111111 }),
      );
      trackCollection.add(track);
      scene.add(trackCollection);

      const colorManager = new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);

      const colored = colorManager.colorTracksByVertex('Tracks');
      expect(colored).toBe(0);
      expect(getObjectColor(track)?.getHexString()).toBe('111111');
    });
  });

  describe('collectionColorRandom', () => {
    it('should give the tube and the line of a track the same color', () => {
      const scene = new Scene();
      const eventData = new Group();
      eventData.name = SceneManager.EVENT_DATA_ID;
      const collection = new Group();
      collection.name = 'TestCollection';
      const track = new Group();
      const tubeMaterial = new MeshPhongMaterial();
      const lineMaterial = new LineBasicMaterial();
      track.add(
        new Mesh(new BufferGeometry(), tubeMaterial),
        new Line(new BufferGeometry(), lineMaterial),
      );
      collection.add(track);
      eventData.add(collection);
      scene.add(eventData);
      const colorManager = new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);

      colorManager.collectionColorRandom('TestCollection');

      expect(tubeMaterial.color.getHexString()).toBe(
        lineMaterial.color.getHexString(),
      );
    });
  });

  describe('EventData type-group name collision', () => {
    it('resolves the inner collection when it shares its type-group name', () => {
      const scene = new Scene();
      const eventData = new Group();
      eventData.name = SceneManager.EVENT_DATA_ID;
      const typeGroup = new Group();
      typeGroup.name = 'Tracks';

      const tracksCollection = new Group();
      tracksCollection.name = 'Tracks';
      const trackMat = new LineBasicMaterial({ color: 0x111111 });
      const track = new Line(new BufferGeometry(), trackMat);
      track.userData = { mom: 100 };
      tracksCollection.add(track);

      const otherCollection = new Group();
      otherCollection.name = 'MuonTracks';
      const otherMat = new LineBasicMaterial({ color: 0x222222 });
      const otherTrack = new Line(new BufferGeometry(), otherMat);
      otherCollection.add(otherTrack);

      typeGroup.add(tracksCollection, otherCollection);
      eventData.add(typeGroup);
      scene.add(eventData);

      const colorManager = new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);

      colorManager.collectionColor('Tracks', 0xff0000);
      expect(trackMat.color.getHexString()).toBe('ff0000');
      expect(otherMat.color.getHexString()).toBe('222222');

      colorManager.colorObjectsByComputedColor('Tracks', (data) =>
        data.mom === 100 ? '#00ff00' : undefined,
      );
      expect(trackMat.color.getHexString()).toBe('00ff00');
      expect(otherMat.color.getHexString()).toBe('222222');
    });
  });
});
