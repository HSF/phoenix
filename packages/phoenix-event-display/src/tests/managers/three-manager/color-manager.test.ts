import {
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  Object3D,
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

  describe('colorEachObject', () => {
    const buildScene = (collection: Group) => {
      const scene = new Scene();
      collection.name = 'TestCollection';
      scene.add(collection);
      return new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);
    };

    it('should give the tube and the line of a track the same color', () => {
      const makeTrack = () => {
        const track = new Group();
        track.add(
          new Mesh(new BufferGeometry(), new MeshPhongMaterial()),
          new Line(new BufferGeometry(), new LineBasicMaterial()),
        );
        return track;
      };
      const collection = new Group();
      collection.add(makeTrack(), makeTrack());
      const colorManager = buildScene(collection);

      colorManager.colorEachObject('TestCollection', (index) =>
        index === 0 ? new Color(0xff0000) : new Color(0x0000ff),
      );

      const colorsOf = (track: Object3D) =>
        track.children.map((child) =>
          ((child as Mesh).material as MeshPhongMaterial).color.getHexString(),
        );
      expect(colorsOf(collection.children[0])).toEqual(['ff0000', 'ff0000']);
      expect(colorsOf(collection.children[1])).toEqual(['0000ff', '0000ff']);
    });

    it('should color jets, which are drawn with a shader material', () => {
      const jetColor = new Color(0x2194ce);
      const collection = new Group();
      collection.add(
        new Mesh(
          new BufferGeometry(),
          new ShaderMaterial({ uniforms: { jetColor: { value: jetColor } } }),
        ),
      );
      const colorManager = buildScene(collection);

      colorManager.colorEachObject('TestCollection', () => new Color(0x00ff00));

      expect(jetColor.getHexString()).toBe('00ff00');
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
});
