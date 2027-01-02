import { fourMomentumFromObject, invariantMass } from './invariant-mass';

/** Observables of a pair of physics objects. A value is null if unknown. */
export interface PairKinematics {
  /** Azimuthal separation (second minus first), in [-pi, pi]. */
  dPhi: number | null;
  /** Angular separation sqrt(dEta^2 + dPhi^2). */
  dR: number | null;
  /** Invariant mass of the pair in MeV. */
  mass: number | null;
}

/** Wrap an angle in radians into [-pi, pi]. */
export function wrapDeltaPhi(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** Direction of an object, from eta/phi or else the track parameters. */
function direction(data: any): { eta: number; phi: number } {
  const theta = data?.dparams?.[3];
  return {
    eta: data?.eta ?? (theta != null ? -Math.log(Math.tan(theta / 2)) : NaN),
    phi: data?.phi ?? data?.dparams?.[2] ?? NaN,
  };
}

/**
 * Fill in the pT of tracks which only have track parameters, from q/p and
 * theta. Negative theta is handled as in RKHelper.
 */
function withMomentum(data: any): any {
  let theta = data?.dparams?.[3];
  const qOverP = data?.dparams?.[4];
  if (theta == null) return data;
  if (theta < 0) theta += Math.PI;
  const dparams = [...data.dparams];
  dparams[3] = theta;
  const pT =
    data.pT ?? (qOverP ? Math.abs(Math.sin(theta) / qOverP) : undefined);
  return { ...data, dparams, pT };
}

/**
 * Compute the observables of a pair of objects.
 * @param first User data of the first object (momenta in MeV).
 * @param second User data of the second object (momenta in MeV).
 * @param particleMass Rest mass assumed for each object, in MeV.
 */
export function pairKinematics(
  first: any,
  second: any,
  particleMass = 0,
): PairKinematics {
  const trackA = withMomentum(first);
  const trackB = withMomentum(second);
  const a = direction(trackA);
  const b = direction(trackB);
  const dPhi = wrapDeltaPhi(b.phi - a.phi);
  const dR = Math.hypot(b.eta - a.eta, dPhi);
  const p1 = fourMomentumFromObject(trackA, particleMass);
  const p2 = fourMomentumFromObject(trackB, particleMass);

  return {
    dPhi: Number.isFinite(dPhi) ? dPhi : null,
    dR: Number.isFinite(dR) ? dR : null,
    mass: p1 && p2 ? invariantMass([p1, p2]) : null,
  };
}
