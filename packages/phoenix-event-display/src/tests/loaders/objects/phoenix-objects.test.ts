import {
  Color,
  CylinderGeometry,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshPhongMaterial,
  Object3D,
  Points,
  PointsMaterial,
  ShaderMaterial,
  InstancedMesh,
  Matrix4,
  Vector3,
} from 'three';
import { PhoenixObjects } from '../../../loaders/objects/phoenix-objects';
import { EVENT_DATA_TYPE_COLORS } from '../../../helpers/constants';
import { RKHelper } from '../../../helpers/rk-helper';

describe('PhoenixObjects', () => {
  let phoenixObjects: PhoenixObjects;

  beforeEach(() => {
    phoenixObjects = new PhoenixObjects();
  });

  afterEach(() => {
    phoenixObjects = undefined;
  });

  it('should create an instance', () => {
    expect(phoenixObjects).toBeTruthy();
  });

  it('should get tracks as a three.js object', () => {
    const trackParams = [
      {
        chi2: 0.0,
        dof: 0.0,
        dparams: [0.0, 0.0, 0.0, 1.5707963705062866, 0.0],
        label: '0.000000/0.000000',
        pos: [
          [0.0, 0.0, -0.0],
          [999.999999999999, 0.0, -4.371139000186444e-5],
          [1999.999999999998, 0.0, -8.742278000372887e-5],
          [2999.999999999997, 0.0, -0.00013113417000559332],
        ],
      },
      {
        chi2: 0.0,
        dof: 0.0,
        dparams: [0.0, 0.0, 0.0, 2.43656587600708, 0.0],
        label: '1.000000/0.000000',
        pos: [
          [0.0, 0.0, -0.0],
          [648.0542234195947, 0.0, -761.5941987095399],
          [1296.1084468391894, 0.0, -1523.1883974190798],
          [1944.162670258784, 0.0, -2284.78259612862],
        ],
      },
    ];

    const tracksObj = PhoenixObjects.getTracks(trackParams);

    expect(tracksObj.name).toBe('Track');
    expect(tracksObj.type).toBe('Mesh');
  });

  it('should create a Track from the given parameters and get it as an object', () => {
    const trackParams = {
      pos: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
      ],
      dparams: [1, 0, 0, 3],
      extended: false,
      indices: [0, 1, 2],
      phi: 0,
      eta: 0,
      d0: 0,
      z0: 0,
      color: 0xffffff,
    };

    const trackObject = PhoenixObjects.getTrack(trackParams);

    expect(trackObject.children.length).toBe(2);
    expect(trackObject.children[0].type).toBe('Mesh');
    expect(trackObject.children[0].name).toBe('Track');
    expect(trackObject.children[1].type).toBe('Line');
    expect(trackObject.children[1].name).toBe('Track');

    expect(trackParams).toMatchObject(trackObject.userData);
  });

  describe.each([
    [
      'single tracks',
      (track: any) => PhoenixObjects.getTrack(track).children.length,
    ],
    [
      'batched tracks',
      (track: any) =>
        (PhoenixObjects.getTracks([track]) as Mesh).geometry.getAttribute(
          'position',
        ).count,
    ],
  ])('when rendering %s with invalid positions', (_mode, countGeometry) => {
    const positions = () => [
      [0, 0, 0],
      [NaN, 0, 0],
      [2, Infinity, 0],
    ];

    it('extrapolates from helix parameters when too few usable positions remain', () => {
      const track = {
        pos: positions(),
        dparams: [0, 0, 0, Math.PI / 2, 0.001],
      };

      expect(countGeometry(track)).toBeGreaterThan(0);
    });

    it('skips tracks with one usable point and no helix parameters', () => {
      expect(countGeometry({ pos: positions() })).toBe(0);
    });

    it('keeps usable measured positions when extrapolation fails', () => {
      const track = {
        pos: [
          [0, 0, 0],
          [1, 0, 0],
          [NaN, 0, 0],
        ],
        dparams: [0, 0, 0, Math.PI / 2, NaN],
      };

      expect(countGeometry(track)).toBeGreaterThan(0);
      expect(track.pos).toEqual([
        [0, 0, 0],
        [1, 0, 0],
      ]);
    });
  });

  it('should dynamically calculate track parameters (dca, angle, d0, z0, phi, eta) from pos when missing', () => {
    const trackParams: any = {
      pos: [
        [0.0, 10.0, 0.0],
        [10.0, 10.0, 10.0],
      ],
      color: '0xffffff',
    };

    const trackObject = PhoenixObjects.getTrack(trackParams);

    expect(trackParams).toHaveProperty('d0');
    expect(trackParams).toHaveProperty('z0');
    expect(trackParams).toHaveProperty('phi');
    expect(trackParams).toHaveProperty('eta');
    expect(trackParams).toHaveProperty('dca');
    expect(trackParams).toHaveProperty('angle');

    expect(trackParams.d0).toBeCloseTo(10, 4);
    expect(trackParams.dca).toBeCloseTo(10, 4);
    expect(trackParams.angle).toBeCloseTo(45, 4);
  });

  it.each([
    [5, 0],
    [5, 2],
    [-3, -1],
  ])(
    'should derive d0 = %d (phi = %d) from pos with the sign it has in dparams',
    (d0, phi) => {
      // Very high momentum, so that the track is straight
      const pos = RKHelper.extrapolateTrackPositions({
        dparams: [d0, 7, phi, 1.2, 1e-9],
      });
      const trackParams: any = { pos };

      PhoenixObjects.getTrack(trackParams);

      expect(trackParams.d0).toBeCloseTo(d0, 3);
      expect(trackParams.z0).toBeCloseTo(7, 3);
      expect(trackParams.dca).toBeCloseTo(Math.abs(d0), 3);
    },
  );

  it('should preserve valid 0 values for track parameters and not treat them as missing', () => {
    const trackParams: any = {
      pos: [
        [0.0, 10.0, 0.0],
        [10.0, 10.0, 10.0],
      ],
      d0: 0,
      z0: 0,
      phi: 0,
      eta: 0,
      dca: 0,
      angle: 0,
      color: '0xffffff',
    };

    PhoenixObjects.getTrack(trackParams);

    expect(trackParams.d0).toBe(0);
    expect(trackParams.z0).toBe(0);
    expect(trackParams.phi).toBe(0);
    expect(trackParams.eta).toBe(0);
    expect(trackParams.dca).toBe(0);
    expect(trackParams.angle).toBe(0);
  });

  it('should not overwrite explicit 0 track values with dparams values', () => {
    const trackParams: any = {
      pos: [
        [0.0, 10.0, 0.0],
        [10.0, 10.0, 10.0],
      ],
      dparams: [15.0, 25.0, 1.5, 1.2],
      d0: 0,
      z0: 0,
      phi: 0,
      eta: 0,
      color: '0xffffff',
    };

    PhoenixObjects.getTrack(trackParams);

    expect(trackParams.d0).toBe(0);
    expect(trackParams.z0).toBe(0);
    expect(trackParams.phi).toBe(0);
    expect(trackParams.eta).toBe(0);
  });

  it('should create a Jet from the given parameters and get it as an object', () => {
    const jetParams = {
      eta: 1,
      phi: 1,
      theta: 1,
      energy: 1,
      et: 1,
      coneR: 1,
      color: '#000000',
    };

    const jetObject = PhoenixObjects.getJet(jetParams) as Mesh;

    expect(jetObject.name).toBe('Jet');
    expect(jetObject.type).toBe('Mesh');

    expect(jetParams).toMatchObject(jetObject.userData);
  });

  it.each(['ff0000', '#ff0000', '0xff0000'])(
    'renders the hexadecimal jet color %s as red',
    (color) => {
      const jet = PhoenixObjects.getJet({
        eta: 0,
        phi: 0,
        energy: 5000,
        color,
      }) as Mesh;
      const material = jet.material as ShaderMaterial;
      expect(material.uniforms.jetColor.value.getHexString()).toBe('ff0000');
    },
  );

  it.each([
    { energy: 0 },
    { energy: 0, et: 10, pt: 20 },
    { et: 0, pt: 20 },
    { pt: 0 },
    {},
  ])('keeps a jet with no magnitude at its origin for %j', (magnitude) => {
    const params = {
      eta: 0,
      phi: 0,
      origin_X: 1,
      origin_Y: 2,
      origin_Z: 3,
      ...magnitude,
    };
    const jet = PhoenixObjects.getJet(params) as Mesh;

    expect(jet.position.toArray()).toEqual([1, 2, 3]);
    expect(jet.geometry.getAttribute('position')?.count ?? 0).toBe(0);
    expect(jet.userData).toMatchObject(magnitude);
    expect(params).toHaveProperty('uuid', jet.uuid);
  });

  it('should use pt to set the Jet length when energy and et are not given', () => {
    const jetObject = PhoenixObjects.getJet({
      eta: 1,
      phi: 1,
      pt: 10,
      color: '#000000',
    }) as Mesh;

    const geometry = jetObject.geometry as CylinderGeometry;
    expect(geometry.parameters.height).toBeCloseTo(2, 4);
  });

  it('should draw a Jet at the size its displayScale asks for', () => {
    const full = PhoenixObjects.getJet({
      eta: 0,
      phi: 0,
      energy: 1000,
    }) as Mesh;
    const scaled = PhoenixObjects.getJet({
      eta: 0,
      phi: 0,
      energy: 1000,
      displayScale: 0.1,
    }) as Mesh;

    const fullGeometry = full.geometry as CylinderGeometry;
    const scaledGeometry = scaled.geometry as CylinderGeometry;

    expect(fullGeometry.parameters.height).toBeCloseTo(200, 4);
    expect(scaledGeometry.parameters.height).toBeCloseTo(20, 4);
    // The cone shrinks towards its origin instead of staying out at the old distance.
    expect(scaled.position.length()).toBeCloseTo(
      full.position.length() / 10,
      4,
    );
  });

  it('should create Hits of Line type from the given parameters and get it as an object', () => {
    const hitsParamsLine = [
      {
        pos: [
          -2545.135009765625, -2425.1064453125, 7826.09912109375,
          -2545.135009765625, -1.1222461462020874, 7826.09912109375,
        ],
        type: 'Line',
      },
    ];
    const hitsObjectLine = PhoenixObjects.getHits(hitsParamsLine) as Line;

    expect(hitsObjectLine).toBeInstanceOf(LineSegments);
    expect(hitsObjectLine.name).toBe('LineHit');

    expect(hitsParamsLine).toMatchObject(hitsObjectLine.userData);
  });

  it('should create Hits of Point type from the given parameters and get it as an object', () => {
    const hitsParamsPoint = [
      {
        pos: [
          -2545.135009765625, -2425.1064453125, 7826.09912109375,
          -2545.135009765625, -1.1222461462020874, 7826.09912109375,
        ],
        type: 'Point',
      },
    ];
    const hitsObjectPoint = PhoenixObjects.getHits(hitsParamsPoint) as Points;

    expect(hitsObjectPoint.type).toBe('Points');
    expect(hitsObjectPoint.name).toBe('Hit');

    expect(hitsParamsPoint).toMatchObject(hitsObjectPoint.userData);
  });

  it('should create Hits of Box type from the given parameters and get it as an object', () => {
    const hitsParamsBox = [
      {
        pos: [
          4846.200000000001, 2321.5798098701052, 18738.159131891938, 126.0,
          156.27835278734665, 34.06297770415404,
        ],
        type: 'Box',
      },
    ];
    const hitsObjectBox = PhoenixObjects.getHits(hitsParamsBox) as Mesh;

    expect(hitsObjectBox.type).toBe('Mesh');
    expect(hitsObjectBox.name).toBe('BoxHit');

    expect(hitsParamsBox).toMatchObject(hitsObjectBox.userData);
  });

  it.each([
    ['Point', 'Points'],
    ['Line', 'LineSegments'],
    ['Box', 'Mesh'],
  ])(
    'should draw %s hits without a color in the default color for hits',
    (type) => {
      // Hits used to end up black, as the color of hits without one of their
      // own was parsed as NaN.
      const hits = PhoenixObjects.getHits([
        {
          pos: [
            -2545.135009765625, -2425.1064453125, 7826.09912109375,
            -2545.135009765625, -1.1222461462020874, 7826.09912109375,
          ],
          type,
        },
      ]) as Points | Mesh | LineSegments;

      expect((hits.material as PointsMaterial).color.getHexString()).toBe(
        EVENT_DATA_TYPE_COLORS.Hits.getHexString(),
      );
    },
  );

  it.each(['00ff00', '#00ff00', '0x00ff00'])(
    'should draw hits with the color %p given in the event data',
    (color) => {
      const hits = PhoenixObjects.getHits([
        {
          pos: [
            -2545.135009765625, -2425.1064453125, 7826.09912109375,
            -2545.135009765625, -1.1222461462020874, 7826.09912109375,
          ],
          type: 'Point',
          color,
        },
      ]) as Points;

      expect((hits.material as PointsMaterial).color.getHexString()).toBe(
        '00ff00',
      );
    },
  );

  it.each(['00ff00', '#00ff00', '0x00ff00'])(
    'should draw Line hits with the color %p given in the event data',
    (color) => {
      const hits = PhoenixObjects.getHits([
        {
          pos: [
            -2545.135009765625, -2425.1064453125, 7826.09912109375,
            -2545.135009765625, -1.1222461462020874, 7826.09912109375,
          ],
          type: 'Line',
          color,
        },
      ]) as LineSegments;

      expect((hits.material as LineBasicMaterial).color.getHexString()).toBe(
        '00ff00',
      );
    },
  );

  it.each([
    ['ff0000', 'ff0000'],
    ['0xff0000', 'ff0000'],
    ['#ff0000', 'ff0000'],
    ['not-a-color', EVENT_DATA_TYPE_COLORS.CaloClusters.getHexString()],
  ])('parses calorimeter color %s consistently', (color, expected) => {
    const params = { energy: 10, eta: 0, phi: 0, color };
    const cluster = PhoenixObjects.getCluster({ ...params }) as Mesh;
    const cell = PhoenixObjects.getCaloCell({ ...params, uuid: '' }) as Mesh;
    const cells = PhoenixObjects.getCaloCellsInstanced([
      { ...params },
    ]) as InstancedMesh;
    const instanceColor = new Color();
    cells.getColorAt(0, instanceColor);

    expect([
      (cluster.material as MeshPhongMaterial).color.getHexString(),
      (cell.material as MeshPhongMaterial).color.getHexString(),
      instanceColor.getHexString(),
    ]).toEqual([expected, expected, expected]);
  });

  it('should create a Cluster and get it as an object', () => {
    const clusterParams = {
      energy: 23.54,
      phi: 1.26548,
      eta: -0.21854,
      theta: 1.78762,
    };
    const clusterObject = PhoenixObjects.getCluster(clusterParams) as Mesh;

    expect(clusterObject.name).toBe('Cluster');
    expect(clusterObject.type).toBe('Mesh');

    expect(clusterParams).toMatchObject(clusterObject.userData);
  });

  it('should create a Calocell from the given parameters and get it as an object', () => {
    const caloCells = {
      energy: 1,
      phi: 1,
      eta: 1,
      theta: 1,
      uuid: 'test',
    };

    const caloCellObject = PhoenixObjects.getCaloCell(caloCells) as Mesh;

    expect(caloCellObject.name).toBe('Cluster');
    expect(caloCellObject.type).toBe('Mesh');

    const caloCell = (({ uuid, ...o }) => o)(caloCells);

    expect(caloCellObject.userData).toMatchObject(caloCell);
  });

  it('should preserve negative z direction for CaloCell in negative endcap', () => {
    const caloCellObject = PhoenixObjects.getCaloCell({
      energy: 1,
      phi: 0.5,
      eta: -2.0,
      z: -3600,
      uuid: 'test-neg-z',
    }) as Mesh;

    expect(caloCellObject.position.z).toBeLessThan(0);
    expect(caloCellObject.position.x).toBeGreaterThan(0);
    expect(caloCellObject.position.y).toBeGreaterThan(0);
  });

  it('should create a PlanarCaloCell from the given parameters and get it as an object', () => {
    const planarCaloCellParams = {
      pos: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
      ],
      cellSize: 1,
      plane: [1, 0, 0],
      energy: 1,
      phi: 0,
      eta: 0,
      theta: 0,
      color: '#000000',
    };

    const planarCaloCellObject =
      PhoenixObjects.getPlanarCaloCell(planarCaloCellParams);

    expect(planarCaloCellObject).toBeInstanceOf(Object3D);
    expect(planarCaloCellObject.name).toBe('PlanarCaloCell');
    expect(planarCaloCellObject.type).toBe('Object3D');

    expect(planarCaloCellParams).toMatchObject(planarCaloCellObject.userData);
  });

  it('should create a Vertex from the given parameters and get it as an object', () => {
    const vertexParams = {
      pos: [1, 0, 0],
      color: '#000000',
    };

    const vertexObject = PhoenixObjects.getVertex(vertexParams) as Mesh;

    expect(vertexObject.name).toBe('Vertex');
    expect(vertexObject.type).toBe('Mesh');

    expect(vertexParams).toMatchObject(vertexObject.userData);
  });

  it('should normalize legacy 1D linkedTracks and linkedTrackCollection on Vertex userData', () => {
    const vertexObject = PhoenixObjects.getVertex({
      x: 1,
      y: 2,
      z: 3,
      linkedTrackCollection: 'Tracks',
      linkedTracks: [0, 2],
    }) as Mesh;

    expect(vertexObject.userData.linkedTrackCollection).toEqual(['Tracks']);
    expect(vertexObject.userData.linkedTracks).toEqual([[0, 2]]);
  });

  it('should get the planar calo cells from parameters and get it as an object', () => {
    const caloCellsObj = [
      {
        pos: [
          [0, 0, 0],
          [1, 0, 0],
          [1, 1, 0],
        ],
        cellSize: 1,
        plane: [1, 0, 0],
        energy: 1,
        phi: 0,
        eta: 0,
        theta: 0,
        color: '#000000',
      },
    ];

    const obj = PhoenixObjects.getPlanarCaloCells(caloCellsObj);

    expect(obj).toBeInstanceOf(Object3D);
    expect(obj.name).toBe('PlanarCaloCell');
    expect(obj.type).toBe('Mesh');
  });

  it('uses the default color for invalid CaloCell colors regardless of the previous cell', () => {
    const cell = { eta: 0, phi: 0, energy: 10 };
    const mesh = PhoenixObjects.getCaloCellsInstanced([
      { ...cell, color: 'red' },
      { ...cell, color: 'not-a-color' },
      { ...cell, color: 'blue' },
      { ...cell, color: 'not-a-color' },
      { ...cell },
    ]) as InstancedMesh;

    const color = new Color();
    const fallback = EVENT_DATA_TYPE_COLORS.CaloClusters.getHex();
    const expected = [0xff0000, fallback, 0x0000ff, fallback, fallback];
    expected.forEach((value, index) => {
      mesh.getColorAt(index, color);
      expect(color.getHex()).toBe(value);
    });
  });

  it('should create an InstancedMesh from CaloCells parameters', () => {
    const cellsParams: any[] = [
      { energy: 100, phi: 0.5, eta: 1.0, theta: 0.8 },
      { energy: 200, phi: -0.3, eta: -1.5, theta: 2.1 },
      { energy: 50, phi: 1.2, eta: 0.0, theta: 1.57 },
    ];

    const result = PhoenixObjects.getCaloCellsInstanced(cellsParams);

    expect(result).toBeInstanceOf(InstancedMesh);
    expect(result.name).toBe('CaloCell');

    const mesh = result as InstancedMesh;
    expect(mesh.count).toBe(3);
    expect(mesh.userData._isInstancedCaloCells).toBe(true);
    expect(mesh.userData._instanceData).toBe(cellsParams);
    expect(mesh.userData._originalMatrices).toBeNull();

    // Each cell should have been assigned an _instanceId and shared uuid
    expect(cellsParams[0]._instanceId).toBe(0);
    expect(cellsParams[1]._instanceId).toBe(1);
    expect(cellsParams[2]._instanceId).toBe(2);
    expect(cellsParams[0].uuid).toBe(mesh.uuid);
    expect(cellsParams[1].uuid).toBe(mesh.uuid);
    expect(cellsParams[2].uuid).toBe(mesh.uuid);
  });

  it('should use unscaled MET components for the line by default', () => {
    const metParams = {
      etx: 1,
      ety: 1,
      etz: 1,
      color: '#000000',
    };

    const metObject = PhoenixObjects.getMissingEnergy(metParams) as Line;

    expect(metObject.name).toBe('Missing Energy');
    expect(metObject.type).toBe('Line');

    const position = metObject.geometry.getAttribute('position');
    expect([position.getX(1), position.getY(1)]).toEqual([1, 1]);
    expect(metParams).toMatchObject(metObject.userData);
  });

  it('should preserve negative z without flipping cluster direction', () => {
    const baseCluster = PhoenixObjects.getCluster({
      energy: 100,
      eta: -2.0,
      phi: 0.5,
    }) as Mesh;
    const endcapCluster = PhoenixObjects.getCluster({
      energy: 100,
      eta: -2.0,
      phi: 0.5,
      z: -2000,
    }) as Mesh;

    expect(endcapCluster.position.z).toBeCloseTo(-2000);
    expect(
      endcapCluster.position
        .clone()
        .normalize()
        .distanceTo(baseCluster.position.clone().normalize()),
    ).toBeCloseTo(0);
  });

  it('should preserve negative z for calo cells and instanced calo cells', () => {
    const cellParams = {
      energy: 50,
      eta: -2.0,
      phi: 0.5,
      z: -2000,
    };

    const caloCell = PhoenixObjects.getCaloCell({
      ...cellParams,
      uuid: 'test',
    }) as Mesh;
    expect(caloCell.position.z).toBeCloseTo(-2000);

    const instancedMesh = PhoenixObjects.getCaloCellsInstanced([
      { ...cellParams },
    ]) as InstancedMesh;
    const matrix = new Matrix4();
    instancedMesh.getMatrixAt(0, matrix);
    const instancedPosition = new Vector3().setFromMatrixPosition(matrix);
    expect(instancedPosition.z).toBeCloseTo(-2000);
  });

  it('should not produce NaN cluster position when theta is PI/2 and z is set', () => {
    const cluster = PhoenixObjects.getCluster({
      energy: 100,
      eta: 0,
      theta: Math.PI / 2,
      phi: 0,
      z: 2000,
    });

    expect(cluster.name).toBe('Cluster');
    expect(Number.isFinite(cluster.position.x)).toBe(true);
    expect(Number.isFinite(cluster.position.y)).toBe(true);
    expect(Number.isFinite(cluster.position.z)).toBe(true);
  });

  it('should return empty Object3D for empty or position-less PlanarCaloCells without throwing', () => {
    expect(PhoenixObjects.getPlanarCaloCells([])).toBeInstanceOf(Object3D);
    expect(PhoenixObjects.getPlanarCaloCells(null as any)).toBeInstanceOf(
      Object3D,
    );
    expect(
      PhoenixObjects.getPlanarCaloCells([{ energy: 10, cellSize: 5 }]),
    ).toBeInstanceOf(Object3D);
  });

  it('should not allocate cube geometry/material when cluster or calo cell position is non-finite', () => {
    const spy = jest.spyOn(PhoenixObjects as any, 'getCaloCube');

    const cluster = PhoenixObjects.getCluster({
      energy: 100,
      eta: NaN,
      phi: 0,
    });
    const cell = PhoenixObjects.getCaloCell({
      energy: 100,
      eta: NaN,
      phi: 0,
      uuid: 'nan-cell',
    });

    expect(spy).not.toHaveBeenCalled();
    expect(cluster.children).toHaveLength(0);
    expect(cell.children).toHaveLength(0);
    spy.mockRestore();
  });

  it('should support RGB arrays, hex strings, and missing colors in getIrregularCaloCell', () => {
    const vtx = [
      0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1,
    ];

    const fromRgb = PhoenixObjects.getIrregularCaloCell({
      type: 'test',
      layer: 0,
      vtx,
      color: [255, 0, 0],
      opacity: 0.5,
      uuid: 'rgb',
    }) as any;
    expect(fromRgb.material.color.getHexString()).toBe('ff0000');

    const fromHex = PhoenixObjects.getIrregularCaloCell({
      type: 'test',
      layer: 0,
      vtx,
      color: '#00ff00',
      opacity: 0.5,
      uuid: 'hex',
    }) as any;
    expect(fromHex.material.color.getHexString()).toBe('00ff00');

    expect(() =>
      PhoenixObjects.getIrregularCaloCell({
        type: 'test',
        layer: 0,
        vtx,
        opacity: 0.5,
        uuid: 'missing',
      }),
    ).not.toThrow();
  });

  describe.each(['ff0000', '#ff0000', '0xff0000'])('color %s', (color) => {
    const getColor = (object: any) =>
      (object.material ?? object.children[0].material).color.getHexString();

    it('should draw a vertex in red', () => {
      const vertex = PhoenixObjects.getVertex({ x: 0, y: 0, z: 0, color });
      expect(getColor(vertex)).toBe('ff0000');
    });

    it('should draw missing energy in red', () => {
      const met = PhoenixObjects.getMissingEnergy({ etx: 1, ety: 1, color });
      expect(getColor(met)).toBe('ff0000');
    });

    it('should draw planar calo cells in red', () => {
      const cell = {
        pos: [0, 0],
        plane: [0, 0, 1, 10],
        energy: 10,
        cellSize: 10,
        color,
      };
      expect(getColor(PhoenixObjects.getPlanarCaloCell(cell))).toBe('ff0000');
      expect(getColor(PhoenixObjects.getPlanarCaloCells([cell]))).toBe(
        'ff0000',
      );
    });
  });

  it('should use the default color for a color which cannot be parsed', () => {
    const vertex: any = PhoenixObjects.getVertex({
      pos: [0, 0, 0],
      color: 'not a color',
    });
    expect(vertex.material.color.getHex()).toBe(
      EVENT_DATA_TYPE_COLORS.Vertices.getHex(),
    );
  });
});
