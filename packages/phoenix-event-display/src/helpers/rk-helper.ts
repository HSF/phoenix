import { RungeKutta } from './runge-kutta';
import { Vector3 } from 'three';
import { CoordinateHelper } from './coordinate-helper';

/**
 * Helper methods for RungeKutta functions.
 */
export class RKHelper {
  /**
   * Largest |z| in mm to extend a track to, so forward tracks do not run far
   * down the beam line. It is just past the end of the ATLAS calorimeters,
   * which reach |z| = 6.75 m in the ATLAS geometry.
   */
  private static readonly MAX_EXTENSION_Z = 7000;

  /**
   * Function used by the extrapolator to check if the extrapolation should continue.
   * @param pos Location to be tested
   * @returns A boolean: true, if the position is in-bounds, false otherwise.
   */
  public static extrapolationLimit(pos: Vector3) {
    if (pos.z > 3000) return false;
    if (Math.sqrt(pos.x * pos.x + pos.y * pos.y) > 1100) return false;
    return true;
  }

  /**
   * Get extrapolated tracks using RungeKutta.
   * @param tracksCollectionsEvent Event containing tracks collections.
   */
  public static getTracksWithRungeKutta(tracksCollectionsEvent: any) {
    const tracksCollections = Object.assign({}, tracksCollectionsEvent);
    for (const tracksCollection of Object.keys(tracksCollections)) {
      for (const track of tracksCollections[tracksCollection]) {
        track.pos = RKHelper.extrapolateTrackPositions(track);
      }
    }

    return tracksCollections;
  }

  /**
   * Extrapolate tracks using RungeKutta propagator.
   * @param track Track which is to be extrapolated.
   * @param inbounds Function which returns true until the passed position
   * is out of bounds, when it returns false. Default is RKHelper.extrapolationLimit
   * @returns An array of track positions.

   */
  public static extrapolateTrackPositions(
    track: { dparams: any },
    inbounds: (pos: Vector3) => boolean = RKHelper.extrapolationLimit,
  ): any {
    const dparams = track.dparams;
    // ATLAS uses mm, MeV
    const d0 = dparams[0];
    const z0 = dparams[1];
    const phi = dparams[2];
    let theta = dparams[3];
    const qop = dparams[4];

    if (theta < 0) {
      theta += Math.PI;
      // TODO - check if we need to flip phi here?
    }
    let p: number;
    if (qop !== 0) {
      p = Math.abs(1 / qop);
    } else {
      p = Number.MAX_VALUE;
    }
    const q = Math.round(p * qop);

    // Unit length: p is Number.MAX_VALUE when qop is 0, which overflows
    const startDir = CoordinateHelper.sphericalToCartesian(
      1,
      theta,
      phi,
    ).normalize();

    // Start at the perigee: d0 is the signed transverse distance from the
    // beam line, perpendicular to phi, and z0 is the z of that point.
    const startPos = new Vector3(-d0 * Math.sin(phi), d0 * Math.cos(phi), z0);

    // Wipe existing positions
    const positions: number[][] = [];
    positions.push([startPos.x, startPos.y, startPos.z]);

    const traj = RungeKutta.propagate(
      startPos,
      startDir,
      p,
      q,
      5,
      1500,
      inbounds,
    );

    // The steps of a nearly straight track are up to 1 m long, so the last one
    // can end far out of bounds. End the track where it crosses the limit.
    const end = traj[traj.length - 1].pos;
    const inside = (traj[traj.length - 2]?.pos ?? startPos).clone();
    if (!inbounds(end) && inbounds(inside)) {
      for (let i = 0; i < 20; i++) {
        const middle = inside.clone().lerp(end, 0.5);
        (inbounds(middle) ? inside : end).copy(middle);
      }
    }

    const extrapolatedPos = traj.map((val) => [
      val.pos.x,
      val.pos.y,
      val.pos.z,
    ]);

    return positions.concat(extrapolatedPos);
  }

  /**
   * Extrapolate track from its last measured position out to a given transverse radius.
   * Returns only the appended positions (does not include the last measured point).
   * @param track Track which is to be extrapolated (should have `pos` and `dparams`)
   * @param radius transverse radius in mm to extrapolate to
   */
  public static extrapolateFromLastPosition(
    track: { pos?: number[][]; dparams?: any },
    radius: number,
  ): number[][] {
    if (!track?.dparams) return [];

    const lastPosArr =
      track.pos && track.pos.length ? track.pos[track.pos.length - 1] : null;
    if (!lastPosArr) return [];

    const lastPos = new Vector3(lastPosArr[0], lastPosArr[1], lastPosArr[2]);

    // Infer start direction using last two measured points if available. The
    // last point can be repeated, so look for the last one that differs.
    let startDir: Vector3 | null = null;
    for (let i = track.pos.length - 2; i >= 0 && !startDir; i--) {
      const prev = track.pos[i];
      const step = lastPos.clone().sub(new Vector3(prev[0], prev[1], prev[2]));
      if (step.length() > 1e-6) startDir = step.normalize();
    }

    const dparams = track.dparams;
    const d0 = dparams[0];
    const z0 = dparams[1];
    const phi = dparams[2];
    let theta = dparams[3];
    const qop = dparams[4];

    if (theta < 0) theta += Math.PI;

    let p: number;
    if (qop !== 0) p = Math.abs(1 / qop);
    else p = Number.MAX_VALUE;
    const q = Math.round(p * qop);

    // Unit length: p is Number.MAX_VALUE when qop is 0, which overflows
    if (!startDir)
      startDir = CoordinateHelper.sphericalToCartesian(
        1,
        theta,
        phi,
      ).normalize();

    const maxZ = RKHelper.MAX_EXTENSION_Z;
    const inbounds = (pos: Vector3) =>
      Math.hypot(pos.x, pos.y) < radius && Math.abs(pos.z) < maxZ;

    // Nothing to extend if the last hit already reaches the radius or max |z|
    if (!inbounds(lastPos)) return [];

    // The path to the radius gets longer with the radius and for forward
    // tracks. An arc inside the radius that has not turned back yet is at most
    // half a circle of that radius long in the transverse plane.
    const sinTheta = Math.hypot(startDir.x, startDir.y);
    const maxPath = Math.min(
      (Math.PI * radius) / sinTheta,
      (2 * maxZ) / Math.abs(startDir.z),
    );

    // A low-pT track can curl back before the radius, so end it where it does
    let lastR = Math.hypot(lastPos.x, lastPos.y);
    let movingOut = false;
    const canReachRadius = (pos: Vector3) => {
      const r = Math.hypot(pos.x, pos.y);
      const turnedBack = movingOut && r < lastR;
      movingOut = r > lastR;
      lastR = r;
      return !turnedBack && inbounds(pos);
    };

    const traj = RungeKutta.propagate(
      lastPos,
      startDir,
      p,
      q,
      5,
      maxPath,
      canReachRadius,
    );

    const extrapolatedPos = traj.map((val) => [
      val.pos.x,
      val.pos.y,
      val.pos.z,
    ]);

    // The last step can cross the radius or max |z|: end it there instead
    const n = extrapolatedPos.length;
    const end = extrapolatedPos[n - 1];
    if (end && !inbounds(new Vector3(end[0], end[1], end[2]))) {
      const start = n > 1 ? extrapolatedPos[n - 2] : lastPosArr;
      let t = 1;
      if (Math.hypot(end[0], end[1]) > radius) {
        // Solve |start + t * (end - start)| = radius in the transverse plane
        const dx = end[0] - start[0];
        const dy = end[1] - start[1];
        const a = dx * dx + dy * dy;
        const b = start[0] * dx + start[1] * dy;
        const c = start[0] * start[0] + start[1] * start[1] - radius * radius;
        const s = Math.sqrt(b * b - a * c);
        t = b >= 0 ? -c / (b + s) : (s - b) / a;
      }
      if (Math.abs(end[2]) > maxZ) {
        const zLimit = Math.sign(end[2]) * maxZ;
        t = Math.min(t, (zLimit - start[2]) / (end[2] - start[2]));
      }
      extrapolatedPos[n - 1] = end.map((e, i) => start[i] + t * (e - start[i]));
    }

    // Remove any point equal to lastPos (first point of traj may be identical)
    const eps = 1e-6;
    return extrapolatedPos.filter((pArr) => {
      const dx = pArr[0] - lastPos.x;
      const dy = pArr[1] - lastPos.y;
      const dz = pArr[2] - lastPos.z;
      return Math.abs(dx) > eps || Math.abs(dy) > eps || Math.abs(dz) > eps;
    });
  }
}
