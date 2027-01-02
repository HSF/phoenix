/**
 * @jest-environment jsdom
 */
import { Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { InfoLogger } from '../../helpers/info-logger';
import { PhoenixLoader } from '../../loaders/phoenix-loader';
import { ThreeManager } from '../../managers/three-manager/index';
import { SceneManager } from '../../managers/three-manager/scene-manager';
import { UIManager } from '../../managers/ui-manager/index';

jest.mock('../../managers/three-manager/index');

describe('PhoenixLoader', () => {
  let phoenixLoader: PhoenixLoader;

  const eventData = {
    Event: {
      'event number': 1,
      'run number': 1,
      Hits: {
        hitsCollection: [
          {
            pos: [
              -2545.135009765625, -2425.1064453125, 7826.09912109375,
              -2545.135009765625, -1.1222461462020874, 7826.09912109375,
            ],
            type: 'Line',
          },
        ],
      },
    },
    Event2: {
      'event number': 2,
      'run number': 2,
      Hits: {
        hitsCollection: [
          {
            pos: [
              -2545.135009765625, -2425.1064453125, 7826.09912109375,
              -2545.135009765625, -1.1222461462020874, 7826.09912109375,
            ],
            type: 'Line',
          },
        ],
      },
    },
  };

  beforeEach(() => {
    phoenixLoader = new PhoenixLoader();

    const infoLogger = new InfoLogger();
    const threeManager = new ThreeManager(infoLogger);
    const uiManager = new UIManager(threeManager);

    jest
      .spyOn(threeManager, 'addEventDataTypeGroup')
      .mockReturnValue(new Group());

    phoenixLoader.buildEventData(
      eventData['Event'],
      threeManager,
      uiManager,
      infoLogger,
    );
  });

  afterEach(() => {
    phoenixLoader = undefined;
  });

  describe('compound objects without linked tracks', () => {
    it.each(['pt', 'pT'])('should draw a track from %s', (field) => {
      phoenixLoader['eventData'] = {} as any;

      const muon = phoenixLoader['getCompoundTrack']({
        [field]: 40000,
        eta: 0.5,
        phi: 1,
        pdgId: -13,
      });

      let lines = 0;
      muon.traverse((object: any) => {
        if (object.isLine) lines++;
      });
      expect(lines).toBe(1);
    });

    it.each([
      [13, 1],
      [-13, -1],
      // JiveXML forward electrons have no charge
      [0, 0],
      [-0, 0],
      [undefined, 0],
    ])('should draw pdgId %p with charge %p', (pdgId, charge) => {
      phoenixLoader['eventData'] = {} as any;

      const electron = phoenixLoader['getCompoundTrack']({
        pt: 10000,
        eta: 0,
        phi: 1,
        pdgId,
      });

      const qOverP = electron.children[0].userData.dparams[4];
      expect(Math.sign(qOverP)).toBeCloseTo(charge);
    });
  });

  it('should create an instance', () => {
    expect(phoenixLoader).toBeTruthy();
  });

  it('should not get the list of collections and collection with the given collection name from the event data', () => {
    // Set eventData to undefined to simulate no data available
    phoenixLoader['eventData'] = undefined;

    // Test getCollections()
    const collections = phoenixLoader.getCollections();
    expect(collections).toEqual({}); // Expect an empty object instead of an array

    // Test getCollection() for a specific collection name
    const collection = phoenixLoader.getCollection('hitsCollection');
    expect(collection).toBeFalsy(); // Ensure it doesn't return a valid collection

    // Restore eventData for other tests
    phoenixLoader['eventData'] = eventData['Event'];
  });

  describe('damaged event data', () => {
    it('should skip the damaged objects and load the rest', () => {
      jest.spyOn(console, 'warn').mockImplementation(() => {});
      const infoLogger = new InfoLogger();
      const threeManager = new ThreeManager(infoLogger);
      const groups: Group[] = [];
      jest
        .spyOn(threeManager, 'addEventDataTypeGroup')
        .mockImplementation(() => groups[groups.push(new Group()) - 1]);
      const jet = { eta: 0, phi: 0, energy: 1000 };

      phoenixLoader.buildEventData(
        {
          Hits: { h: [{ pos: [1, 2, 3] }, { id: 1 }] },
          Jets: { j: [null, jet, null], k: [jet] },
        } as any,
        threeManager,
        new UIManager(threeManager),
        infoLogger,
      );

      const drawn = groups.flatMap((type) =>
        type.children.map((collection) => [
          collection.name,
          collection.children.length,
        ]),
      );
      expect(drawn).toEqual(
        expect.arrayContaining([
          ['j', 1],
          ['k', 1],
          ['h', 0],
        ]),
      );
    });
  });

  it('should get the list of event names from the event data', () => {
    const eventsList = phoenixLoader.getEventsList(eventData);

    expect(eventsList).toHaveLength(2);
    expect(eventsList[0]).toBe('Event');
    expect(eventsList[1]).toBe('Event2');
  });

  it('should get list of collections in the event data', () => {
    const collectionList = phoenixLoader.getCollections();

    expect(collectionList).toEqual({
      Hits: ['hitsCollection'],
    });
  });

  it('should get the collection with the given collection name from the event data', () => {
    const expectedCollection = eventData['Event']['Hits']['hitsCollection'];

    const collection = phoenixLoader.getCollection('hitsCollection');

    expect(collection).toEqual(expectedCollection);
  });

  it('get metadata associated to any event', () => {
    const metadata = phoenixLoader.getEventMetadata();

    expect(metadata).toEqual([
      {
        label: 'Run / Event',
        value: '1 / 1',
      },
    ]);
  });

  it('returns empty metadata when no event data is loaded', () => {
    const emptyLoader = new PhoenixLoader();

    expect(emptyLoader.getEventMetadata()).toEqual([]);
  });

  it('should get the object containing labels of events', () => {
    // as we didnt add labels for any event, it should return back an empty object
    expect(phoenixLoader.getLabelsObject()).toEqual({});
  });

  it('should get function to add options to scale event object type by given factor', () => {
    // it should be called with these arguments as an anonymous function
    expect(
      phoenixLoader.addScaleOptions('configKey', 'configLabel', () => {}),
    ).toBeInstanceOf(Function);
  });

  it('should scale the length of calo cells without moving them', () => {
    const infoLogger = new InfoLogger();
    const threeManager = new ThreeManager(infoLogger);
    const uiManager = new UIManager(threeManager);
    const sceneManager = new SceneManager([]);
    jest.spyOn(threeManager, 'getSceneManager').mockReturnValue(sceneManager);
    jest
      .spyOn(threeManager, 'addEventDataTypeGroup')
      .mockImplementation((typeName) =>
        sceneManager.addEventDataTypeGroup(typeName),
      );
    const addScaleOptions = jest.spyOn(phoenixLoader, 'addScaleOptions');

    phoenixLoader.buildEventData(
      {
        CaloCells: {
          cells: [{ energy: 1000, phi: 1, eta: 1, side: 20, length: 40 }],
        },
      } as any,
      threeManager,
      uiManager,
      infoLogger,
    );

    const cells = sceneManager
      .getObjectByName('CaloCells')
      .getObjectByName('CaloCell') as InstancedMesh;
    const getCell = () => {
      const matrix = new Matrix4();
      const position = new Vector3();
      const scale = new Vector3();
      cells.getMatrixAt(0, matrix);
      cells.updateMatrix();
      matrix
        .premultiply(cells.matrix)
        .decompose(position, new Quaternion(), scale);
      return { position, scale };
    };
    const before = getCell();

    const scaleCells = addScaleOptions.mock.calls.find(
      ([key]) => key === 'caloCellsScale',
    )[2];
    scaleCells(2);

    const after = getCell();
    expect(after.position.distanceTo(before.position)).toBeCloseTo(0);
    expect(after.scale.z).toBeCloseTo(80, 3);
  });

  it('should add label of event object to the labels object', () => {
    const label = 'hitsLabel';
    const collectionName = 'hitsCollection';
    const index = 0;

    expect(
      phoenixLoader.addLabelToEventObject(label, collectionName, index),
    ).toBe('Hits > hitsCollection > 0');
  });

  it('should respect eventDataType when provided and keep untyped fallback', () => {
    const loader = new PhoenixLoader();
    (loader as any).eventData = {
      Tracks: { shared: [{ pos: [0, 0, 0] }] },
      Vertices: { shared: [{ pos: [1, 1, 1] }] },
    };

    // Typed lookup hits the requested type rather than the first match
    expect(
      loader.addLabelToEventObject('vLabel', 'shared', 0, 'Vertices'),
    ).toBe('Vertices > shared > 0');
    expect(loader.getLabelsObject().Vertices.shared[0]).toBe('vLabel');
    expect(loader.getLabelsObject().Tracks).toBeUndefined();

    // Missing type returns 'Unknown' instead of falling back to another type
    expect(loader.addLabelToEventObject('jLabel', 'shared', 0, 'Jets')).toBe(
      'Unknown',
    );

    // Untyped call keeps old behaviour (first matching type)
    expect(loader.addLabelToEventObject('tLabel', 'shared', 0)).toBe(
      'Tracks > shared > 0',
    );
    expect(loader.getLabelsObject().Tracks.shared[0]).toBe('tLabel');

    // getCollection follows the same rules
    expect(loader.getCollection('shared', 'Vertices')[0].pos).toEqual([
      1, 1, 1,
    ]);
    expect(loader.getCollection('shared', 'Jets')).toBeNull();
    expect(loader.getCollection('shared')[0].pos).toEqual([0, 0, 0]);
  });

  describe('jet magnitude cuts', () => {
    const jet = (magnitude: { [field: string]: number }) => ({
      eta: 0.5,
      phi: 1.2,
      coneR: 0.4,
      ...magnitude,
    });

    /** Loads one jet collection and returns the cut fields offered for it. */
    const loadJetCutFields = (magnitude: { [field: string]: number }) => {
      const loader = new PhoenixLoader();
      const infoLogger = new InfoLogger();
      const threeManager = new ThreeManager(infoLogger);
      const uiManager = new UIManager(threeManager);
      jest
        .spyOn(threeManager, 'addEventDataTypeGroup')
        .mockReturnValue(new Group());
      const addCollection = jest
        .spyOn(uiManager, 'addCollection')
        .mockImplementation(() => {});

      loader.buildEventData(
        { Jets: { jetCollection: [jet(magnitude)] } },
        threeManager,
        uiManager,
        infoLogger,
      );

      const jetCall = addCollection.mock.calls.find(
        ([typeName]) => typeName === 'Jets',
      );
      return jetCall[2].map((cut) => cut.field);
    };

    it('should offer an energy cut for jets which provide energy', () => {
      expect(loadJetCutFields({ energy: 50000 })).toContain('energy');
    });

    it('should offer an et cut for jets which only provide et', () => {
      expect(loadJetCutFields({ et: 50000 })).toContain('et');
    });

    it('should offer a pt cut for jets which only provide pt', () => {
      expect(loadJetCutFields({ pt: 50000 })).toContain('pt');
    });
  });

  describe('cuts on compound objects', () => {
    const particles = [
      { eta: 0.5, phi: 1.2, pt: 40000, energy: 45000 },
      { eta: -0.5, phi: -1.2, pt: 5000, energy: 6000 },
    ];

    /** Loads one collection into a scene and returns the scene and its cuts. */
    const loadCollection = (typeName: string) => {
      const loader = new PhoenixLoader();
      const infoLogger = new InfoLogger();
      const threeManager = new ThreeManager(infoLogger);
      const uiManager = new UIManager(threeManager);

      const sceneManager = new SceneManager([]);
      jest.spyOn(threeManager, 'getSceneManager').mockReturnValue(sceneManager);
      jest
        .spyOn(threeManager, 'addEventDataTypeGroup')
        .mockImplementation((name) => {
          const typeGroup = new Group();
          typeGroup.name = name;
          sceneManager.getEventData().add(typeGroup);
          return typeGroup;
        });
      const addCollection = jest.spyOn(uiManager, 'addCollection');

      loader.buildEventData(
        { [typeName]: { particles: particles.map((p) => ({ ...p })) } } as any,
        threeManager,
        uiManager,
        infoLogger,
      );

      const cuts = addCollection.mock.calls.find(
        ([type]) => type === typeName,
      )[2];
      return { sceneManager, cuts };
    };

    it.each(['Muons', 'Electrons', 'Photons'])(
      'should hide the %s which do not pass a cut',
      (typeName) => {
        const { sceneManager, cuts } = loadCollection(typeName);
        const collection = sceneManager
          .getEventData()
          .getObjectByName('particles');

        cuts.find((cut) => cut.field === 'phi').minValue = 0;
        sceneManager.collectionFilter('particles', cuts);

        expect(collection.children.map((object) => object.visible)).toEqual([
          true,
          false,
        ]);
      },
    );

    it.each(['Muons', 'Electrons', 'Photons'])(
      'should offer a pt cut for %s which provide pt',
      (typeName) => {
        const { sceneManager, cuts } = loadCollection(typeName);
        const collection = sceneManager
          .getEventData()
          .getObjectByName('particles');

        expect(cuts.map((cut) => cut.field)).not.toContain('pT');
        cuts.find((cut) => cut.field === 'pt').minValue = 10000;
        sceneManager.collectionFilter('particles', cuts);

        expect(collection.children.map((object) => object.visible)).toEqual([
          true,
          false,
        ]);
      },
    );

    it('should offer an energy range which covers the collection', () => {
      const { cuts } = loadCollection('Electrons');

      expect(cuts.find((cut) => cut.field === 'energy').maxValue).toBe(45000);
    });
  });

  describe('PlanarCaloCells collections', () => {
    const cell = { pos: [0, 0], cellSize: 10, energy: 5 };
    const planar = { ECal: { plane: [0, 0, 1, 100], cells: [cell] } };

    it('should give the cells as the collection and label one', () => {
      phoenixLoader['eventData'] = { PlanarCaloCells: planar } as any;

      expect(phoenixLoader.getCollection('ECal')).toEqual([cell]);
      expect(phoenixLoader.getCollection('ECal', 'PlanarCaloCells')).toEqual([
        cell,
      ]);
      expect(phoenixLoader.addLabelToEventObject('a', 'ECal', 0)).toBe(
        'PlanarCaloCells > ECal > 0',
      );
    });

    it('should skip an empty collection while loading', () => {
      const infoLogger = new InfoLogger();
      const threeManager = new ThreeManager(infoLogger);
      jest
        .spyOn(threeManager, 'addEventDataTypeGroup')
        .mockReturnValue(new Group());

      expect(() =>
        phoenixLoader.buildEventData(
          { PlanarCaloCells: { ...planar, HCal: null } } as any,
          threeManager,
          new UIManager(threeManager),
          infoLogger,
        ),
      ).not.toThrow();
    });
  });
});
