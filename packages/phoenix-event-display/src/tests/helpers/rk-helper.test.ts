import { Vector3 } from 'three';
import { RKHelper } from '../../helpers/rk-helper';

describe('RKHelper', () => {
  let rkHelper: RKHelper;

  beforeEach(() => {
    rkHelper = new RKHelper();
  });

  afterEach(() => {
    rkHelper = undefined;
  });

  it('should create an instance', () => {
    expect(rkHelper).toBeTruthy();
  });

  it('should check if the extrapolation should continue', () => {
    const pos = new Vector3(0, 0, 0);
    expect(RKHelper.extrapolationLimit(pos)).toBe(true);
    pos.z = 3000;
    expect(RKHelper.extrapolationLimit(pos)).toBe(true);
    pos.z = -3000;
    expect(RKHelper.extrapolationLimit(pos)).toBe(true);

    pos.set(1000, 1000, 5000);
    expect(RKHelper.extrapolationLimit(pos)).toBe(false);
    pos.set(2000, 2000, 0);
    expect(RKHelper.extrapolationLimit(pos)).toBe(false);
  });

  it('should get extrapolated tracks using Runge-Kutta', () => {
    const trackParams = {
      TestTracks: [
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
      ],
    };

    const result = RKHelper.getTracksWithRungeKutta(trackParams);
    expect(result.TestTracks).toHaveLength(2);
    expect(result.TestTracks[0].pos.length).toBeGreaterThan(0);
    expect(result.TestTracks[1].pos.length).toBeGreaterThan(0);
  });

  it('should extrapolate tracks using RungeKutta propagator', () => {
    const track = {
      dparams: [0, 0, 0, 0, 0],
      pos: [0, 1, 0],
    };

    const inbounds = (pos: Vector3) => {
      if (pos.z > 3000) return false;
      if (Math.sqrt(pos.x * pos.x + pos.y * pos.y) > 1100) return false;
      return true;
    };

    const pos = RKHelper.extrapolateTrackPositions(track, inbounds);

    // qop is 0: a straight line along the beam axis
    expect(pos.length).toBe(3);
    pos.forEach((point: number[], i: number) => {
      expect(point[0]).toBeCloseTo(0);
      expect(point[1]).toBeCloseTo(0);
      expect(point[2]).toBeCloseTo(1000 * i);
    });
  });

  it('should extrapolate a straight track from dparams when qop is 0', () => {
    const pos = RKHelper.extrapolateTrackPositions({
      dparams: [0, 0, 0, Math.PI / 2, 0],
    });

    expect(pos.length).toBeGreaterThan(1);
    const end = pos[pos.length - 1];
    expect(end[0]).toBeGreaterThan(1000);
    expect(end[1]).toBeCloseTo(0);
    expect(end[2]).toBeCloseTo(0);
  });

  it.each([1, 5, 20, 200])(
    'should end a %d GeV track on the radius limit',
    (energy) => {
      const pos = RKHelper.extrapolateTrackPositions({
        dparams: [0, 0, 0.3, Math.PI / 2, 1 / (energy * 1000)],
      });

      const end = pos[pos.length - 1];
      expect(Math.hypot(end[0], end[1])).toBeCloseTo(1100, 1);
    },
  );

  it('should end a track on the z limit', () => {
    const pos = RKHelper.extrapolateTrackPositions({
      dparams: [0, 2500, 0, 0.1, 0],
    });

    const end = pos[pos.length - 1];
    expect(end[2]).toBeCloseTo(3000, 1);
    expect(end[0]).toBeCloseTo(500 * Math.tan(0.1), 1);
  });

  it('should still extrapolate a track that starts out of bounds', () => {
    const pos = RKHelper.extrapolateTrackPositions({
      dparams: [0, 3500, 0, 0.1, 0],
    });

    expect(pos).toHaveLength(2);
    expect(pos[1][2]).toBeGreaterThan(4000);
  });

  it('should extrapolate from last measured position to a given radius', () => {
    const track = {
      dparams: [0, 0, 0, 1.5707963705062866, 0.001],
      pos: [[0, 0, 0]],
    };

    const out = RKHelper.extrapolateFromLastPosition(track, 100);
    expect(Array.isArray(out)).toBe(true);
    if (out.length > 0) {
      expect(out[0].length).toBe(3);
    }
  });

  it('should end the extension on the given radius', () => {
    for (const lastHit of [500, 950]) {
      const track = {
        dparams: [0, 0, 0, Math.PI / 2, 0.001],
        pos: [
          [0, 0, 0],
          [lastHit, 0, 0],
        ],
      };

      const out = RKHelper.extrapolateFromLastPosition(track, 1000);
      expect(out.length).toBeGreaterThan(0);
      const end = out[out.length - 1];
      expect(Math.hypot(end[0], end[1])).toBeCloseTo(1000);

      // a track that already reaches the radius is not extended
      expect(RKHelper.extrapolateFromLastPosition(track, lastHit)).toEqual([]);
    }
  });

  // The menu lets the radius go up to 5000 mm
  it.each([
    [1500, 0],
    [1500, 2],
    [5000, 0],
    [5000, 1],
  ])('should extend a high-pT track to %d mm at eta %d', (radius, eta) => {
    const theta = 2 * Math.atan(Math.exp(-eta));
    const dparams = [0, 0, 0.3, theta, Math.sin(theta) / 50000];
    const pos = RKHelper.extrapolateTrackPositions({ dparams });

    const out = RKHelper.extrapolateFromLastPosition({ pos, dparams }, radius);
    const end = out[out.length - 1];
    expect(Math.hypot(end[0], end[1])).toBeCloseTo(radius);
  });

  it('should extend a track that first crosses the beam line', () => {
    const track = {
      dparams: [0, 0, 0, Math.PI / 2, 0],
      pos: [
        [-3000, 0, 0],
        [-2500, 0, 0],
      ],
    };

    const out = RKHelper.extrapolateFromLastPosition(track, 4000);
    expect(out[out.length - 1][0]).toBeCloseTo(4000);
  });

  it('should end a track that curls back before the radius where it turns', () => {
    // 500 MeV in 2 T: a circle with a radius of about 833 mm
    const dparams = [0, 0, 0, Math.PI / 2, 1 / 500];
    const track = { dparams, pos: [[0, 0, 0]] };

    const out = RKHelper.extrapolateFromLastPosition(track, 5000);
    const radii = out.map((pos) => Math.hypot(pos[0], pos[1]));
    expect(Math.max(...radii)).toBeCloseTo(1666.65, 0);
    expect(radii[radii.length - 1]).toBeGreaterThan(1600);
  });

  // At eta 2.5 a track reaches a radius of 1500 mm only at |z| = 9 m
  it.each([2.5, -2.5])(
    'should end a forward track at eta %d on the z limit',
    (eta) => {
      const theta = 2 * Math.atan(Math.exp(-eta));
      const dparams = [0, 0, 0.3, theta, Math.sin(theta) / 50000];
      const pos = RKHelper.extrapolateTrackPositions({ dparams });

      const out = RKHelper.extrapolateFromLastPosition({ pos, dparams }, 1500);
      const end = out[out.length - 1];
      expect(end[2]).toBeCloseTo(Math.sign(eta) * 7000);
      expect(Math.hypot(end[0], end[1])).toBeLessThan(1500);
    },
  );

  it('should end a track along the beam line on the z limit', () => {
    const track = { dparams: [0, 0, 0, 0, 0], pos: [[0, 0, 0]] };

    const out = RKHelper.extrapolateFromLastPosition(track, 1500);
    expect(out[out.length - 1][2]).toBeCloseTo(7000);

    // a track that already reaches the z limit is not extended
    track.pos = [[0, 0, 8000]];
    expect(RKHelper.extrapolateFromLastPosition(track, 1500)).toEqual([]);
  });

  it('should extend a track whose last hit is repeated', () => {
    const track = {
      dparams: [0, 0, 0, Math.PI / 2, 0],
      pos: [
        [0, 0, 0],
        [500, 0, 0],
        [500, 0, 0],
      ],
    };

    const out = RKHelper.extrapolateFromLastPosition(track, 1500);
    expect(out[out.length - 1][0]).toBeCloseTo(1500);
  });

  it('should extend a straight track that has a single hit', () => {
    const track = {
      dparams: [0, 0, 0, Math.PI / 2, 0],
      pos: [[100, 0, 0]],
    };

    const out = RKHelper.extrapolateFromLastPosition(track, 1000);
    expect(out.length).toBe(1);
    expect(out[0][0]).toBeCloseTo(1000);
    expect(out[0][1]).toBeCloseTo(0);
    expect(out[0][2]).toBeCloseTo(0);
  });

  it('should start the extrapolation at the perigee given by d0 and z0', () => {
    // Straight track along +x (phi = 0, theta = pi/2) with d0 = 5 mm and
    // z0 = 100 mm. Its perigee is (-d0 sin(phi), d0 cos(phi), z0) = (0, 5, 100).
    const pos = RKHelper.extrapolateTrackPositions({
      dparams: [5, 100, 0, Math.PI / 2, 0],
    });

    expect(pos[0][0]).toBeCloseTo(0);
    expect(pos[0][1]).toBeCloseTo(5);
    expect(pos[0][2]).toBeCloseTo(100);

    // A straight track keeps its d0 and z0 all the way out
    const end = pos[pos.length - 1];
    expect(end[0]).toBeGreaterThan(1000);
    expect(end[1]).toBeCloseTo(5);
    expect(end[2]).toBeCloseTo(100);
  });
});
