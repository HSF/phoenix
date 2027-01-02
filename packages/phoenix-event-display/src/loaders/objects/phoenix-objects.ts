import {
  Vector3,
  Object3D,
  Color,
  CatmullRomCurve3,
  TubeGeometry,
  MeshToonMaterial,
  Mesh,
  BufferGeometry,
  LineBasicMaterial,
  Line,
  Group,
  Quaternion,
  CylinderGeometry,
  MeshBasicMaterial,
  BufferAttribute,
  PointsMaterial,
  Points,
  BoxGeometry,
  MeshPhongMaterial,
  SphereGeometry,
  LineSegments,
  LineDashedMaterial,
  CanvasTexture,
  ShaderMaterial,
  DoubleSide,
  InstancedMesh,
  Matrix4,
} from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { EVENT_DATA_TYPE_COLORS, JET_OPACITY } from '../../helpers/constants';
import { parseColor } from '../../helpers/color-utils';
import { normalizeVertexLinks } from '../../helpers/vertex-utils';
import { RKHelper } from '../../helpers/rk-helper';
import { CoordinateHelper } from '../../helpers/coordinate-helper';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TracksMaterial, TracksMesh } from './tracks';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MissingEnergyParams } from '../../lib/types/event-data';

/**
 * Physics objects that make up an event in Phoenix.
 */
export class PhoenixObjects {
  /**
   * Calculates and populates missing track properties (d0, z0, phi, eta, dca, angle) for cuts.
   */
  private static calculateTrackParams(track: any) {
    if (track?.dparams) {
      if (track.phi == null) {
        track.phi = track.dparams[2];
      }
      if (track.eta == null) {
        track.eta = CoordinateHelper.thetaToEta(track.dparams[3]);
      }
      if (track.d0 == null) {
        track.d0 = track.dparams[0];
      }
      if (track.z0 == null) {
        track.z0 = track.dparams[1];
      }
    }

    const positions = track.pos;
    if (positions && positions.length >= 2) {
      const p0 = positions[0];
      const p1 = positions[1];
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const dz = p1[2] - p0[2];
      const d_xy = Math.sqrt(dx * dx + dy * dy);
      const v_len = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (track.phi == null) {
        track.phi = Math.atan2(dy, dx);
      }
      if (track.eta == null && v_len > 0) {
        const theta = Math.acos(dz / v_len);
        track.eta = CoordinateHelper.thetaToEta(theta);
      }
      if (track.d0 == null) {
        if (d_xy > 0) {
          // Same sign as in dparams: the perigee is (-d0 sin(phi), d0 cos(phi))
          track.d0 = (p0[1] * dx - p0[0] * dy) / d_xy;
        } else {
          track.d0 = Math.sqrt(p0[0] * p0[0] + p0[1] * p0[1]);
        }
      }
      if (track.z0 == null) {
        if (d_xy > 0) {
          track.z0 = p0[2] - (dz * (p0[0] * dx + p0[1] * dy)) / (d_xy * d_xy);
        } else {
          track.z0 = p0[2];
        }
      }
      if (track.dca == null) {
        track.dca = Math.abs(track.d0);
      }
      if (track.angle == null) {
        if (track.dparams && track.dparams[3] !== undefined) {
          track.angle = track.dparams[3] * (180 / Math.PI);
        } else if (v_len > 0) {
          track.angle = Math.acos(dz / v_len) * (180 / Math.PI);
        }
      }
    }
  }

  /**
   * Remove invalid positions before deciding if a track needs extrapolation.
   * @param track Track to prepare for rendering.
   * @returns The usable track positions.
   */
  private static prepareTrackPositions(track: any): number[][] | undefined {
    const isUsable = (position: number[]) =>
      position.every((value) => isFinite(value));
    let positions = track.pos?.filter(isUsable);

    if (!(positions?.length > 2)) {
      if (track.dparams) {
        const extrapolated =
          RKHelper.extrapolateTrackPositions(track).filter(isUsable);
        if (extrapolated.length >= 2) {
          positions = extrapolated;
        }
      }
      track.extended = true;
    }

    track.pos = positions;
    return positions;
  }

  /**
   * Get tracks as three.js obejct.
   * @param tracks Tracks params to construct tacks from.
   * @returns The object containing tracks.
   */
  public static getTracks(tracks: any): Object3D {
    const tracksMesh = new TracksMesh();
    const tracksMaterial = new TracksMaterial({ linewidth: 2 });

    for (const track of tracks) {
      const positions = PhoenixObjects.prepareTrackPositions(track);
      if (!positions || positions.length < 2) {
        continue;
      }

      // For cuts etc we currently need to have the cut parameters on the track
      PhoenixObjects.calculateTrackParams(track);

      const points = positions.map(
        (p: (number | undefined)[]) => new Vector3(p[0], p[1], p[2]),
      );
      const curve = new CatmullRomCurve3(points);
      const vertices = curve.getPoints(50);

      const color =
        parseColor(track.color)?.getHex() ??
        EVENT_DATA_TYPE_COLORS.Tracks.getHex();

      track.tid = tracksMesh.addTrack(vertices, color, track.linewidth);
      track.material = tracksMaterial;
    }
    tracksMesh.process();

    const tracksObject = new Mesh(tracksMesh, tracksMaterial);
    tracksObject.name = 'Track';
    for (const track of tracks) {
      track.uuid = tracksObject.uuid;
    }
    return tracksObject;
  }

  /**
   * Create and return a Track object from the given parameters
   * @param trackParams Parameters of the Track.
   * @returns Track object.
   */
  public static getTrack(trackParams: any): Object3D {
    const positions = PhoenixObjects.prepareTrackPositions(trackParams);
    const trackObject = new Group();

    // Check again, in case there was an issue with the extrapolation.
    if (!positions || positions.length < 2) {
      return trackObject;
    }

    // For cuts etc we currently need to have the cut parameters on the track
    PhoenixObjects.calculateTrackParams(trackParams);

    // const length = 100;
    const objectColor =
      parseColor(trackParams.color)?.getHex() ??
      EVENT_DATA_TYPE_COLORS.Tracks.getHex();

    const linewidth = trackParams.linewidth ? trackParams.linewidth : 2;
    const points = [];

    for (let i = 0; i < positions.length; i++) {
      points.push(
        new Vector3(positions[i][0], positions[i][1], positions[i][2]),
      );
      const radius = Math.sqrt(
        positions[i][0] * positions[i][0] +
          positions[i][1] * positions[i][1] +
          positions[i][2] * positions[i][2],
      );
      const thetaFromPos = Math.acos(positions[i][2] / radius);
      // const deltaTheta = Math.abs(trackParams.dparams[3]-thetaFromPos);
      // if (deltaTheta>0.1) {
      //   console.log( 'theta:', trackParams.dparams[3], 'theta from hit', thetaFromPos, 'radius', radius );
      // }
    }

    // attributes
    const curve = new CatmullRomCurve3(points);

    // TubeGeometry
    const geometry = new TubeGeometry(curve, undefined, linewidth);
    const material = new MeshToonMaterial({ color: objectColor });
    const tubeObject = new Mesh(geometry, material);

    // Line - Creating a Line to put inside the tube to show tracks even on zoom out
    const vertices = curve.getPoints(50);
    const lineGeometry = new BufferGeometry().setFromPoints(vertices);
    const lineMaterial = new LineBasicMaterial({
      color: objectColor,
      linewidth: linewidth,
    });
    const lineObject = new Line(lineGeometry, lineMaterial);
    lineObject.name = 'Track';

    // Creating a group to add both the Tube curve and the Line
    trackObject.add(tubeObject);
    trackObject.add(lineObject);

    // Setting info to the tubeObject and trackObject for selection and cuts
    for (const object of [tubeObject, trackObject, lineObject]) {
      object.userData = Object.assign({}, trackParams);
      object.name = 'Track';
    }

    // Setting uuid for selection from collections info
    trackParams.uuid = trackObject.uuid;

    return trackObject;
  }

  /**
   * Create and return a Jet object from the given parameters.
   * @param jetParams Parameters for the Jet.
   * @returns Jet object.
   */
  public static getJet(jetParams: any): Object3D {
    const eta = jetParams.eta;
    const phi = jetParams.phi;
    // If theta is given then use that else calculate from eta
    const theta = jetParams.theta
      ? jetParams.theta
      : CoordinateHelper.etaToTheta(eta);
    // Jet magnitude parameter can be 'energy', 'et' or 'pt' (first one given is used)
    // An explicit zero takes precedence over lower-priority magnitudes.
    // A loader that reports energies in MeV can pass a displayScale to keep
    // the cone the size it had when the same energy was in a smaller unit.
    const length =
      (jetParams.energy ?? jetParams.et ?? jetParams.pt ?? 0) *
      0.2 *
      (jetParams.displayScale ?? 1);

    // Add displacement of the origin of the jet
    // If x is given else jet is at origin
    const origin_X = jetParams.origin_X ? jetParams.origin_X : 0;
    // If y is given else jet is at origin
    const origin_Y = jetParams.origin_Y ? jetParams.origin_Y : 0;
    // If z is given else jet is at origin
    const origin_Z = jetParams.origin_Z ? jetParams.origin_Z : 0;

    const sphi = Math.sin(phi);
    const cphi = Math.cos(phi);
    const stheta = Math.sin(theta);
    const ctheta = Math.cos(theta);
    //
    const translation = new Vector3(
      0.5 * length * cphi * stheta + origin_X,
      0.5 * length * sphi * stheta + origin_Y,
      0.5 * length * ctheta + origin_Z,
    );

    const width = jetParams.coneR
      ? length * Math.sin(jetParams.coneR)
      : length * 0.1;

    const x = cphi * stheta;
    const y = sphi * stheta;
    const z = ctheta;
    const v1 = new Vector3(0, 1, 0);
    const v2 = new Vector3(x, y, z);
    const quaternion = new Quaternion();
    quaternion.setFromUnitVectors(v1, v2);

    // CylinderGeometry divides by height when computing normals.
    const geometry =
      length === 0
        ? new BufferGeometry()
        : new CylinderGeometry(width, 10, length, 50, 50, false);

    // Fresnel shader: edges facing away from camera are more opaque,
    // interior facing camera is transparent. This conveys that jets are
    // regions of energy deposition (particle showers), not solid objects,
    // while keeping overlapping jets visually distinguishable.
    const jetColor =
      parseColor(jetParams.color) ?? EVENT_DATA_TYPE_COLORS.Jets.clone();
    const material = new ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 jetColor;
        uniform float baseOpacity;
        uniform float edgeOpacity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fresnel = 1.0 - abs(dot(normalize(vNormal), normalize(vViewDir)));
          float alpha = mix(baseOpacity, edgeOpacity, pow(fresnel, 1.5));
          gl_FragColor = vec4(jetColor, alpha);
        }
      `,
      uniforms: {
        jetColor: { value: jetColor },
        baseOpacity: { value: JET_OPACITY.base },
        edgeOpacity: { value: JET_OPACITY.edge },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });

    const mesh = new Mesh(geometry, material);
    mesh.position.copy(translation);
    mesh.quaternion.copy(quaternion);
    mesh.userData = Object.assign({}, jetParams);
    mesh.name = 'Jet';
    jetParams.uuid = mesh.uuid;

    return mesh;
  }

  /**
   * Create and return a Hits object according to the given parameters.
   * @param hitsParams Either an array of positions, or of Hit objects. If objects, they must contain 'pos', the array of [x,y,z] positions,
   * Can optionally contain extraInfo, which will be added to the resultant hit.
   * `type` tells Phoenix how to draw this - currently can be Point (default), or Line.
   * @returns Hits object.
   */
  public static getHits(hitsParams: any): Object3D {
    let hitsParamsClone: any;
    let type: string = 'Point'; // Default is point and 3 coordinates per hit
    let coordlength = 3;
    let isSimpleArray = false;

    // if (typeof hitsParams === 'object' && !Array.isArray(hitsParams)) {
    //   positions = [hitsParams.pos];
    //   hitsParamsClone = hitsParams;
    // } else {
    //   positions = hitsParams;
    //   hitsParamsClone = { pos: hitsParams };
    // }

    if (hitsParams.length > 0) {
      // Peek at first one. Would be better to make these properties of the collections.
      const first = hitsParams[0];
      if (Array.isArray(first)) {
        isSimpleArray = true;
        hitsParamsClone = { pos: hitsParams };
      } else {
        hitsParamsClone = hitsParams;
        if ('type' in first) {
          type = first.type;
        }
      }
    } else {
      console.log('No hits! Aborting from getHits.');
      return new Object3D();
    }

    // Lines need 6 coords
    if (type === 'Line' || type === 'Box') {
      coordlength = 6;
    }

    // attributes
    const hitLength = hitsParams.length * coordlength;
    const pointPos = new Float32Array(hitLength);
    let i = 0;
    for (const hit of hitsParams) {
      for (let j = 0; j < coordlength; ++j, ++i) {
        if (isSimpleArray) {
          pointPos[i] = hit[j];
        } else {
          pointPos[i] = hit.pos[j];
        }
      }
    }

    // geometry
    switch (type) {
      case 'Point':
        return PhoenixObjects.hitsToPoints(
          pointPos,
          hitsParams,
          hitsParamsClone,
        );
      case 'CircularPoint':
        return PhoenixObjects.hitsToCircularPoints(
          pointPos,
          hitsParams,
          hitsParamsClone,
        );
      case 'Line':
        return PhoenixObjects.hitsToLines(
          pointPos,
          hitsParams,
          hitsParamsClone,
        );
      case 'Box':
        return PhoenixObjects.hitsToBoxes(
          pointPos,
          hitsParams,
          hitsParamsClone,
        );
      default:
        console.log('ERROR: Unknown hit type!');
        return new Object3D();
    }
  }

  /**
   * Get a Points object from Hits parameters.
   * @param pointPos Position of the point.
   * @param hitsParams Parameters of the Hit.
   * @param hitParamsClone Cloned parameters of the Hit to avoid object references.
   * @returns A 3D object of type `Points`.
   */
  private static hitsToPoints(
    pointPos: any,
    hitsParams: any,
    _hitParamsClone: any,
  ): Object3D {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(pointPos, 3));
    geometry.computeBoundingSphere();
    // material
    const material = new PointsMaterial({
      size: 10,
      color: parseColor(hitsParams[0].color) ?? EVENT_DATA_TYPE_COLORS.Hits,
    });
    // object
    const pointsObj = new Points(geometry, material);
    // Disabling for now because the data isn't readable on object selection.
    // pointsObj.userData = Object.assign({}, hitParamsClone);
    pointsObj.userData = {};
    pointsObj.name = 'Hit';
    // Setting uuid for selection from collections info
    hitsParams.uuid = pointsObj.uuid;

    return pointsObj;
  }

  /**
   * Get a Circular Points object from Hits parameters.
   * @param pointPos Position of the point.
   * @param hitsParams Parameters of the Hit.
   * @param hitParamsClone Cloned parameters of the Hit to avoid object references.
   * @returns A 3D object of type `Points`.
   */
  private static hitsToCircularPoints(
    pointPos: any,
    hitsParams: any,
    _hitParamsClone: any,
  ): Object3D {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(pointPos, 3));
    geometry.computeBoundingSphere();
    // material
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    if (context) {
      context.clearRect(0, 0, 128, 128);
      context.fillStyle = 'white';
      context.beginPath();
      context.arc(64, 64, 64, 0, 2 * Math.PI);
      context.fill();
    }
    const texture = new CanvasTexture(canvas);

    const material = new PointsMaterial({
      size: hitsParams[0]?.size ?? 10,
      color: parseColor(hitsParams[0]?.color) ?? EVENT_DATA_TYPE_COLORS.Hits,
      map: texture,
      alphaMap: texture,
      alphaTest: 0.5,
    });
    // object
    const pointsObj = new Points(geometry, material);
    // Disabling for now because the data isn't readable on object selection.
    // pointsObj.userData = Object.assign({}, hitParamsClone);
    pointsObj.userData = {};
    pointsObj.name = 'CircularHit';
    // Setting uuid for selection from collections info
    hitsParams.uuid = pointsObj.uuid;

    return pointsObj;
  }

  /**
   * Get a Lines object from Hits parameters.
   * @param pointPos Position of the HIt.
   * @param hitsParams Parameters of the Hit.
   * @param hitParamsClone Cloned parameters of the Hit to avoid object references.
   * @returns A 3D object of type `LineSegments`.
   */
  private static hitsToLines(
    pointPos: any,
    hitsParams: any,
    _hitParamsClone: any,
  ): Object3D {
    // geometry
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(pointPos, 3));
    geometry.computeBoundingSphere();
    // material
    const material = new LineBasicMaterial({
      linewidth: 2,
      color: parseColor(hitsParams[0]?.color) ?? EVENT_DATA_TYPE_COLORS.Hits,
    });
    // object
    const linesObj = new LineSegments(geometry, material);
    // Disabling for now because the data isn't readable on object selection.
    // linesObj.userData = Object.assign({}, hitParamsClone);
    linesObj.userData = {};
    linesObj.name = 'LineHit';
    // Setting uuid for selection from collections info
    hitsParams.uuid = linesObj.uuid;

    return linesObj;
  }

  /**
   * Get a Mesh object from Hits parameters. The Mesh is actually a set of boxes, one per hit
   * @param pointPos Positions and dimensions of boxes
   * @param hitsParams Parameters of the Hit.
   * @param hitParamsClone Cloned parameters of the Hit to avoid object references.
   * @returns A 3D object of type `Mesh`.
   */
  private static hitsToBoxes(
    pointPos: any,
    hitsParams: any,
    _hitParamsClone: any,
  ): Object3D {
    // geometry
    const geometries = [];
    for (let i = 0; i < pointPos.length; i += 6) {
      const boxGeometry = new BoxGeometry(
        pointPos[i + 3],
        pointPos[i + 4],
        pointPos[i + 5],
      );
      boxGeometry.translate(pointPos[i], pointPos[i + 1], pointPos[i + 2]);
      geometries.push(boxGeometry);
    }
    const geometry = mergeGeometries(geometries);
    // Dispose intermediate geometries to free GPU memory
    for (const geom of geometries) {
      geom.dispose();
    }
    geometry.computeBoundingSphere();
    // material
    const material = new MeshPhongMaterial({
      color: parseColor(hitsParams[0].color) ?? EVENT_DATA_TYPE_COLORS.Hits,
    });
    // object
    const box = new Mesh(geometry, material);

    // Disabling for now because the data isn't readable on object selection.
    // linesObj.userData = Object.assign({}, hitParamsClone);
    box.userData = {};
    box.name = 'BoxHit';
    // Setting uuid for selection from collections info
    hitsParams.uuid = box.uuid;

    return box;
  }

  /**
   * Create and return a Cluster object from the given parameters.
   * @param clusterParams Parameters for the Cluster.
   * @param defaultRadius Default cylindrical radius (rho) where to draw barrel Clusters.
   * @param defaultZ Default plane in z where to draw endcap Clusters.
   * @param energyScaling Amount to multiply the energy by to get the depth of the cluster.
   * @returns Cluster object.
   */
  public static getCluster(
    clusterParams: {
      energy: number;
      phi: number;
      eta: number;
      radius?: number;
      z?: number;
      side?: number;
      length?: number;
      displayScale?: number;
      color?: string;
      theta?: number;
      uuid?: string;
    },
    defaultRadius: number = 1800,
    defaultZ: number = 3600,
    energyScaling: number = 0.03,
  ): Object3D {
    const position = PhoenixObjects.getCaloPosition(
      clusterParams,
      defaultRadius,
      defaultZ,
    );

    // Skip clusters with NaN positions before allocating the cube geometry/material
    if (
      !isFinite(position.x) ||
      !isFinite(position.y) ||
      !isFinite(position.z)
    ) {
      return new Group();
    }

    const clusterLength =
      clusterParams.energy * energyScaling * (clusterParams.displayScale ?? 1);
    const clusterWidth = clusterParams.side ?? 40;

    // geometry
    const cube = PhoenixObjects.getCaloCube(
      clusterParams,
      clusterWidth,
      clusterLength,
    );

    cube.position.copy(position);

    cube.lookAt(new Vector3(0, 0, 0));
    cube.userData = Object.assign({}, clusterParams);
    cube.name = 'Cluster';
    // Setting uuid for selection from collections info
    clusterParams.uuid = cube.uuid;

    return cube;
  }

  /**
   * Get the position for a Calo hit in cartesian coordinates
   * @param clusterParams Parameters for the Cluster (which must include theta and phi)
   * @param defaultRadius Default cylindrical radius (rho) where to draw barrel Clusters. Ignored if clusterParams contains radius.
   * @param defaultZ Default position along the z axis. Ignored if clusterParams contains z.
   * @param cylindrical If true, if clusterParams do not contain radius and z, then constrain to a cylinder of radius defaultRadius and length z
   * @returns Corrected cartesian position.
   */
  private static getCaloPosition(
    clusterParams: {
      phi: number;
      eta: number;
      radius?: number;
      z?: number;
      theta?: number;
    },
    defaultRadius: number = 1800,
    defaultZ: number = 3600,
    cylindrical: boolean = true,
  ) {
    const theta =
      clusterParams.theta ?? CoordinateHelper.etaToTheta(clusterParams.eta);

    // if radius is not part of clusterParams then set it to defaultRadius (if cylindrical is false), or radius+defaultZ otherwise
    const radius = cylindrical
      ? (clusterParams.radius ?? defaultRadius + defaultZ)
      : (clusterParams.radius ?? defaultRadius);

    const position = CoordinateHelper.sphericalToCartesian(
      radius,
      theta,
      clusterParams.phi,
    );

    if (clusterParams.z && position.z !== 0) {
      position.setLength(
        (position.length() * Math.abs(clusterParams.z)) / Math.abs(position.z),
      );
    }

    if (!clusterParams.radius && !clusterParams.z) {
      if (Math.abs(position.z) > defaultZ) {
        position.setLength(
          (position.length() * defaultZ) / Math.abs(position.z),
        );
      }
      const cylRadius2 = position.x * position.x + position.y * position.y;
      const maxR2 = defaultRadius * defaultRadius;
      if (cylRadius2 > maxR2) {
        position.setLength(
          (position.length() * Math.sqrt(maxR2)) / Math.sqrt(cylRadius2),
        );
      }
    }

    return position;
  }

  /**
   * Get the cuboid geometry for a Calorimeter hit
   * @param clusterParams  Parameters for the Cluster (can include color)
   * @param defaultCellWidth width of the cuboid
   * @param defaultCellLength length of the cuboid
   * @returns Geometry.
   */
  private static getCaloCube(
    clusterParams: {
      length?: number;
      side?: number;
      color?: string;
      opacity?: number;
    },
    defaultCellWidth: number = 30,
    defaultCellLength: number = 30,
  ) {
    let cellWidth = clusterParams.side ?? defaultCellWidth;
    let cellLength = clusterParams.length ?? defaultCellLength;

    // Guard against NaN dimensions
    if (!isFinite(cellWidth)) cellWidth = defaultCellWidth;
    if (!isFinite(cellLength)) cellLength = defaultCellLength;

    if (cellLength < cellWidth) {
      cellLength = cellWidth;
    }

    const geometry = new BoxGeometry(cellWidth, cellWidth, cellLength);

    // material
    const material = new MeshPhongMaterial({
      color:
        parseColor(clusterParams.color) ?? EVENT_DATA_TYPE_COLORS.CaloClusters,
      opacity: clusterParams.opacity ?? 1.0,
      transparent: (clusterParams.opacity ?? 1.0) == 1.0 ? false : true,
    });

    // object
    const cube = new Mesh(geometry, material);
    return cube;
  }

  /**
   * Create and return a Calorimeter cell object from the given parameters.
   * @param caloCells Parameters for the CaloCell.
   * @returns Calorimeter Cell object.
   */
  public static getCaloCell(caloCellParams: {
    energy: number;
    phi: number;
    eta: number;
    radius?: number;
    z?: number;
    theta?: number;
    color?: string;
    opacity?: number;
    side?: number;
    length?: number;
    uuid: string;
  }): Object3D {
    const defaultRadius = 1700;
    const defaultZ = 2000;
    const defaultSide = 30;
    const defaultLength = 30;

    const position = PhoenixObjects.getCaloPosition(
      caloCellParams,
      defaultRadius,
      defaultZ,
    );

    // Skip cells with NaN positions before allocating the cube geometry/material
    if (
      !isFinite(position.x) ||
      !isFinite(position.y) ||
      !isFinite(position.z)
    ) {
      return new Group();
    }

    // geometry
    const cube = PhoenixObjects.getCaloCube(
      caloCellParams,
      defaultSide,
      defaultLength,
    );
    cube.position.copy(position);

    if (!caloCellParams.radius && !caloCellParams.z) {
      cube.lookAt(new Vector3(0, 0, 0));
    } else if (caloCellParams.z && !caloCellParams.radius) {
      cube.lookAt(new Vector3(position.x, position.y, 0));
    }
    if (caloCellParams.radius) {
      cube.lookAt(new Vector3(0, 0, position.z));
    }

    cube.userData = Object.assign({}, caloCellParams);
    cube.name = 'Cluster';
    // Setting uuid for selection from collections info
    caloCellParams.uuid = cube.uuid;

    return cube;
  }

  /**
   * Create all CaloCells as a single InstancedMesh for performance.
   * Receives the entire collection array and returns one object with
   * per-instance transforms and colors, reducing 187K draw calls to 1.
   * @param cellsParams Array of all cell parameters in the collection.
   * @returns InstancedMesh containing all cells.
   */
  public static getCaloCellsInstanced(cellsParams: any[]): Object3D {
    const defaultRadius = 1700;
    const defaultZ = 2000;
    const defaultSide = 30;
    const defaultLength = 30;

    const count = cellsParams.length;
    const unitBox = new BoxGeometry(1, 1, 1);
    // The material color is multiplied with the color of each cell, so it has
    // to stay white.
    const material = new MeshPhongMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.7,
    });

    const mesh = new InstancedMesh(unitBox, material, count);

    // Reusable temporaries to avoid per-iteration allocation
    const tempMatrix = new Matrix4();
    const tempPosition = new Vector3();
    const tempScale = new Vector3();
    const tempColor = new Color();
    const tempObj = new Object3D();

    for (let i = 0; i < count; i++) {
      const cell = cellsParams[i];

      // Position (reuse existing helper)
      const position = PhoenixObjects.getCaloPosition(
        cell,
        defaultRadius,
        defaultZ,
      );

      // Cell dimensions — scale encodes variable width/length
      let cellWidth = cell.side ?? defaultSide;
      let cellLength = cell.length ?? defaultLength;
      // Guard against NaN dimensions
      if (!isFinite(cellWidth)) cellWidth = defaultSide;
      if (!isFinite(cellLength)) cellLength = defaultLength;
      if (cellLength < cellWidth) {
        cellLength = cellWidth;
      }

      // Orientation via lookAt (same 3-branch logic as getCaloCell)
      tempObj.position.copy(position);
      tempObj.rotation.set(0, 0, 0);
      tempObj.updateMatrix();
      if (!cell.radius && !cell.z) {
        tempObj.lookAt(0, 0, 0);
      } else if (cell.z && !cell.radius) {
        tempObj.lookAt(position.x, position.y, 0);
      }
      if (cell.radius) {
        tempObj.lookAt(0, 0, position.z);
      }

      // Compose transform: position + orientation + scale
      tempScale.set(cellWidth, cellWidth, cellLength);
      tempMatrix.compose(position, tempObj.quaternion, tempScale);
      // A NaN position would spoil the bounding sphere of the whole mesh, so
      // keep the instance (indices must match the data) but make it too small
      // to be seen. Not zero, so that the matrix can still be decomposed.
      if (![position.x, position.y, position.z].every(isFinite)) {
        tempMatrix.makeScale(1e-6, 1e-6, 1e-6);
      }
      mesh.setMatrixAt(i, tempMatrix);

      mesh.setColorAt(
        i,
        parseColor(cell.color, tempColor) ??
          EVENT_DATA_TYPE_COLORS.CaloClusters,
      );

      // Write back identifiers for filtering and collection lookups
      cell._instanceId = i;
      cell.uuid = mesh.uuid;
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }

    // Compute bounding sphere across all instances for correct frustum culling.
    // Without this, Three.js uses the unit-box bounding sphere and cells
    // disappear when panning.
    mesh.computeBoundingSphere();

    mesh.name = 'CaloCell';
    mesh.userData = {
      _isInstancedCaloCells: true,
      _instanceData: cellsParams,
      _originalMatrices: null, // lazily populated on first filter
      _scaleValue: 1, // current scale factor (for filter↔scale coordination)
      _scaleAxis: null as string | null,
    };

    return mesh;
  }

  /**
   * Get the planar calo cells from parameters.
   * @param caloCells Parameters to build planar calo cells.
   * @returns Geometry.
   */
  public static getPlanarCaloCells(caloCells: any[]): Object3D {
    if (!Array.isArray(caloCells) || caloCells.length === 0) {
      return new Object3D();
    }

    const geoms = [];
    for (const caloCell of caloCells) {
      const position = caloCell?.pos;
      const plane = caloCell?.plane;
      if (!position || !plane) {
        continue;
      }

      const length = caloCell.energy * 0.22;
      const size = caloCell.cellSize;

      // geometry
      const geometry = new BoxGeometry(size, size, length);
      geometry.translate(position[0], position[1], plane[3] + length / 2);
      const qrot = new Quaternion();
      qrot.setFromUnitVectors(
        new Vector3(0, 0, 1),
        new Vector3(...plane.slice(0, 3)),
      );
      geometry.applyQuaternion(qrot);
      geoms.push(geometry);
    }

    if (geoms.length === 0) {
      return new Object3D();
    }

    const material = new MeshPhongMaterial({
      color:
        parseColor(caloCells[0]?.color) ??
        EVENT_DATA_TYPE_COLORS.PlanarCaloCells,
    });

    const mergedGeometry = BufferGeometryUtils.mergeGeometries(geoms);
    // Dispose intermediate geometries to free GPU memory
    for (const geom of geoms) {
      geom.dispose();
    }
    if (!mergedGeometry) {
      material.dispose();
      return new Object3D();
    }

    const outerBox = new Mesh(mergedGeometry, material);

    outerBox.userData = Object.assign({}, caloCells[0]);
    outerBox.name = 'PlanarCaloCell';
    for (const caloCell of caloCells) {
      caloCell.uuid = outerBox.uuid;
    }
    return outerBox;
  }

  /**
   * Create and return a PlanarCaloCell object from the given parameters.
   * @param caloCells Parameters for the Planar Calorimeter.
   * @returns Planar Calorimeter object.
   */
  public static getPlanarCaloCell(caloCells: any): Object3D {
    const position = caloCells.pos;
    if (!position) {
      return new Object3D();
    }

    const length = caloCells.energy * 0.22;
    const size = caloCells.cellSize;
    const plane = caloCells.plane;

    // geometry
    const geometry = new BoxGeometry(size, size, length);

    // there is a need of an outer box to place the proper one inside of it
    const outerBox = new Object3D();

    // material
    const material = new MeshPhongMaterial({
      color:
        parseColor(caloCells.color) ?? EVENT_DATA_TYPE_COLORS.PlanarCaloCells,
    });

    // object
    const box = new Mesh(geometry, material);

    // adding the original box to the outter created one, for proper translation / rotation purposes
    outerBox.add(box);

    // creating the box in the z direction, and moving it by d, along the z
    const boxPosition = new Vector3(
      ...position.slice(0, 2),
      plane[3] + length / 2,
    );

    box.position.copy(boxPosition);

    // transforming the box from the z axis to the x,y,z of the plane
    const qrot = new Quaternion();
    qrot.setFromUnitVectors(
      new Vector3(0, 0, 1),
      new Vector3(...plane.slice(0, 3)),
    );

    outerBox.quaternion.copy(qrot);

    outerBox.userData = Object.assign({}, caloCells);
    outerBox.name = 'PlanarCaloCell';
    caloCells.uuid = outerBox.uuid;

    return outerBox;
  }

  /**
   * Create and return a Vertex object from the given parameters.
   * @param vertexParams Parameters for the Vertex.
   * @returns Vertex object.
   */
  public static getVertex(vertexParams: any): Object3D {
    // geometry
    const geometry = new SphereGeometry(vertexParams.size ?? 3);
    // material
    const material = new MeshPhongMaterial({
      color: parseColor(vertexParams.color) ?? EVENT_DATA_TYPE_COLORS.Vertices,
    });
    // object
    const sphere = new Mesh(geometry, material);
    if ('pos' in vertexParams) {
      sphere.position.x = vertexParams.pos[0];
      sphere.position.y = vertexParams.pos[1];
      sphere.position.z = vertexParams.pos[2];
    } else {
      sphere.position.x = vertexParams.x;
      sphere.position.y = vertexParams.y;
      sphere.position.z = vertexParams.z;
    }
    sphere.userData = Object.assign({}, vertexParams);
    const { linkedTrackCollection, linkedTracks } =
      normalizeVertexLinks(vertexParams);
    if (linkedTrackCollection !== undefined) {
      sphere.userData.linkedTrackCollection = linkedTrackCollection;
    }
    if (linkedTracks !== undefined) {
      sphere.userData.linkedTracks = linkedTracks;
    }
    sphere.name = 'Vertex';
    // Setting uuid for selection from collections info
    vertexParams.uuid = sphere.uuid;

    return sphere;
  }

  /**
   * Create and return a MET object from the given parameters.
   * @param metParams Parameters for missing transverse energy.
   * @returns MET object.
   */
  public static getMissingEnergy(metParams: MissingEnergyParams): Object3D {
    const displayScale = metParams.displayScale ?? 1;
    const points = [
      new Vector3(0, 0, 0),
      new Vector3(
        metParams.etx * displayScale,
        metParams.ety * displayScale,
        0,
      ),
    ];

    const geometry = new BufferGeometry().setFromPoints(points);

    // material
    const material = new LineDashedMaterial({
      linewidth: 2,
      dashSize: 2,
      color:
        parseColor(metParams.color) ?? EVENT_DATA_TYPE_COLORS.MissingEnergy,
    });
    // object
    const object = new Line(geometry, material);
    object.computeLineDistances();
    object.userData = Object.assign({}, metParams);
    object.name = 'Missing Energy';
    // Setting uuid for selection from collections info
    metParams.uuid = object.uuid;

    return object;
  }

  /**
   * Type for drawing irregular calorimeter cell comprising 8 xyz vertices in arbitrary geometry.
   * @param irrCells Properties of irregular calo cell.
   * @param irrCells.layer Calorimeter layer
   * @param irrCells.vtx Flattened list of 8 vertex coordinates (24 floats)
   * @param irrCells.color [R,G,B] integer list or colour string
   * @param irrCells.opacity value from 0 to 1
   * @returns the cell
   */
  public static getIrregularCaloCell(irrCells: {
    type: any;
    layer: number;
    vtx: any;
    color?: string | number[];
    opacity: any;
    uuid: any;
  }): Object3D {
    const verticesOfCube = [];
    for (let i = 0; i < 24; i += 3) {
      verticesOfCube.push(
        new Vector3(irrCells.vtx[i], irrCells.vtx[i + 1], irrCells.vtx[i + 2]),
      );
    }
    const geometry = new ConvexGeometry(verticesOfCube);
    const cell_color = Array.isArray(irrCells.color)
      ? new Color(
          `rgb(${irrCells.color[0]},${irrCells.color[1]},${irrCells.color[2]})`,
        )
      : (parseColor(irrCells.color) ??
        EVENT_DATA_TYPE_COLORS.CaloClusters.clone());

    // material
    const material = new MeshPhongMaterial({
      color: cell_color,
      transparent: true,
      opacity: irrCells.opacity,
    });

    // object
    const cell = new Mesh(geometry, material);
    cell.userData = Object.assign({}, irrCells);
    cell.name = 'IrregularCaloCell';

    // Setting uuid for selection from collections info
    irrCells.uuid = cell.uuid;

    return cell;
  }
}
