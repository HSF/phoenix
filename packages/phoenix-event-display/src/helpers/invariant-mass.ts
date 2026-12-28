/** A Lorentz 4-momentum vector (E, px, py, pz) in MeV. */
export interface FourMomentum {
  /** Total energy in MeV. */
  E: number;
  /** Momentum x-component in MeV. */
  px: number;
  /** Momentum y-component in MeV. */
  py: number;
  /** Momentum z-component in MeV. */
  pz: number;
}

/** A tagged particle with its physics properties. */
export interface TaggedParticle {
  /** Unique identifier of the underlying 3D object. */
  uuid: string;
  /** Tag id assigned to this particle (e.g. 'electron', 'muon'). */
  tag: string;
  /** Lorentz 4-momentum computed from track/cluster kinematics. */
  fourMomentum: FourMomentum;
  /** Transverse momentum in MeV. */
  pT: number;
  /** Pseudorapidity. */
  eta: number;
  /** Azimuthal angle in radians. */
  phi: number;
}

/** Definition of a particle tag for use in masterclass exercises. */
export interface ParticleTagDef {
  /** Unique identifier, e.g. 'electron', 'kaon'. */
  id: string;
  /** Human-readable label, e.g. 'Electron'. */
  label: string;
  /** Symbol for display, e.g. 'e\u00B1', 'K\u00B1'. */
  symbol: string;
  /** CSS color for the tag button and badge. */
  color: string;
  /** Rest mass in MeV/c\u00B2. */
  mass: number;
}

/**
 * Configuration for experiment-specific masterclass exercises.
 * Each experiment (ATLAS, LHCb, CMS, ...) provides its own config.
 */
export interface MasterclassConfig {
  /** Panel title, e.g. 'ATLAS Z-Path Masterclass'. */
  title: string;
  /** Available particle tags for this exercise. */
  particleTags: ParticleTagDef[];
  /** Educational hints shown when invariant mass is computed. */
  hints: string[];
  /**
   * Classify an event from the tag counts.
   * Receives a map of tag id to count, e.g. { electron: 2, muon: 0 }.
   * Returns a short label like "e", "4e", "2e2m".
   */
  classifyEvent: (tagCounts: Record<string, number>) => string;
  /**
   * Collection types shown in the "Select particles" dropdown, e.g. ['Tracks'].
   * Restricts the list to taggable types so detector-level collections (hits
   * such as CSCs, calo cells) do not appear. Defaults to ['Tracks'] when unset.
   */
  collectionTypes?: string[];
}

/**
 * Extract a 4-momentum vector from track userData.
 * Tracks have pT, eta/phi (or dparams), and we assign mass from the tag definition.
 * @param userData Track user data containing kinematic properties.
 * @param mass Particle rest mass in MeV/c².
 */
export function fourMomentumFromTrack(
  userData: any,
  mass: number,
): FourMomentum | null {
  if (!userData || !Number.isFinite(mass) || mass < 0) return null;
  const pT = userData.pT;
  if (pT == null || !Number.isFinite(pT) || pT < 0) return null;

  const phi = userData.phi ?? userData.dparams?.[2];
  // theta from dparams, or compute from eta
  let theta = userData.dparams?.[3];
  if (theta == null && userData.eta != null) {
    theta = 2 * Math.atan(Math.exp(-userData.eta));
  }
  if (
    phi == null ||
    theta == null ||
    !Number.isFinite(phi) ||
    !Number.isFinite(theta)
  ) {
    return null;
  }

  const tanTheta = Math.tan(theta);
  if (theta <= 0 || theta >= Math.PI || Math.abs(tanTheta) < 1e-12) {
    return null;
  }

  const px = pT * Math.cos(phi);
  const py = pT * Math.sin(phi);
  const pz = pT / tanTheta;
  const p2 = px * px + py * py + pz * pz;
  const E = Math.sqrt(p2 + mass * mass);

  return { E, px, py, pz };
}

/**
 * Extract a 4-momentum vector from a calorimeter cluster.
 * Clusters have energy, eta, phi (treated as massless).
 */
export function fourMomentumFromCluster(userData: any): FourMomentum | null {
  if (!userData) return null;
  const energy = userData.energy;
  const eta = userData.eta;
  const phi = userData.phi;
  if (
    energy == null ||
    eta == null ||
    phi == null ||
    !Number.isFinite(energy) ||
    energy < 0 ||
    !Number.isFinite(eta) ||
    !Number.isFinite(phi)
  ) {
    return null;
  }

  const theta = 2 * Math.atan(Math.exp(-eta));
  const px = energy * Math.sin(theta) * Math.cos(phi);
  const py = energy * Math.sin(theta) * Math.sin(phi);
  const pz = energy * Math.cos(theta);

  return { E: energy, px, py, pz };
}

/**
 * Extract a 4-momentum vector from anything that can be tagged: a track, an
 * electron or photon, or a calorimeter cluster.
 * The transverse momentum is used when there is one (`pT` for tracks, `pt` for
 * electrons and photons), since not every loader gives these an energy in MeV.
 * @param userData User data of the object containing kinematic properties.
 * @param mass Particle rest mass in MeV/c².
 */
export function fourMomentumFromObject(
  userData: any,
  mass: number,
): FourMomentum | null {
  // Only tracks have positions, and their `pt` is not always in MeV (e.g. CMS)
  const pT = userData.pT ?? (userData.pos ? null : userData.pt);
  return (
    fourMomentumFromTrack({ ...userData, pT }, mass) ??
    fourMomentumFromCluster(userData)
  );
}

/**
 * Compute the invariant mass of a set of particles in MeV.
 * M² = (ΣE)² - (Σpx)² - (Σpy)² - (Σpz)²
 */
export function invariantMass(momenta: FourMomentum[]): number {
  if (momenta.length < 2) return 0;

  let sumE = 0,
    sumPx = 0,
    sumPy = 0,
    sumPz = 0;
  for (const p of momenta) {
    sumE += p.E;
    sumPx += p.px;
    sumPy += p.py;
    sumPz += p.pz;
  }

  const m2 = sumE * sumE - sumPx * sumPx - sumPy * sumPy - sumPz * sumPz;
  return m2 > 0 ? Math.sqrt(m2) : 0;
}

/** A pair of tagged particles and their combined invariant mass. */
export interface InvariantMassPair {
  /** The two tagged particles forming the pair. */
  pair: [TaggedParticle, TaggedParticle];
  /** Invariant mass of the pair in MeV. */
  mass: number;
}

/**
 * Compute all unique pairwise invariant masses from a list of tagged particles,
 * sorted in descending order of mass. Useful for multi-lepton channels (e.g.
 * identifying Z1 / Z2 candidates in 4-lepton Higgs decays).
 * @param particles Tagged particles to pair.
 * @param filterTag Optional tag id to restrict pairing to particles of one type.
 */
export function pairwiseInvariantMasses(
  particles: TaggedParticle[],
  filterTag?: string,
): InvariantMassPair[] {
  if (!Array.isArray(particles) || particles.length < 2) {
    return [];
  }

  const pool = filterTag
    ? particles.filter((p) => p?.tag === filterTag)
    : particles;

  const results: InvariantMassPair[] = [];
  for (let i = 0; i < pool.length; i++) {
    const p1 = pool[i];
    if (!p1?.fourMomentum) continue;
    for (let j = i + 1; j < pool.length; j++) {
      const p2 = pool[j];
      if (!p2?.fourMomentum) continue;
      results.push({
        pair: [p1, p2],
        mass: invariantMass([p1.fourMomentum, p2.fourMomentum]),
      });
    }
  }

  return results.sort((a, b) => b.mass - a.mass);
}

/**
 * Compute the transverse mass M_T (in MeV) of a particle and missing
 * transverse energy vector (metX, metY):
 * M_T² = 2 * p_T * E_T^miss - 2 * (px * metX + py * metY).
 * @param momentum Particle 4-momentum in MeV.
 * @param metX Missing transverse energy x-component in MeV.
 * @param metY Missing transverse energy y-component in MeV.
 */
export function transverseMass(
  momentum: FourMomentum,
  metX: number,
  metY: number,
): number {
  if (
    !momentum ||
    !Number.isFinite(momentum.px) ||
    !Number.isFinite(momentum.py) ||
    !Number.isFinite(metX) ||
    !Number.isFinite(metY)
  ) {
    return 0;
  }

  const pt = Math.hypot(momentum.px, momentum.py);
  const met = Math.hypot(metX, metY);
  const mt2 = 2 * (pt * met - (momentum.px * metX + momentum.py * metY));
  return mt2 > 0 ? Math.sqrt(mt2) : 0;
}

/**
 * Compute the angular separation ΔR = sqrt(Δη² + Δφ²) between two objects,
 * wrapping Δφ into [-π, π].
 * @param p1 First object with eta and phi (radians).
 * @param p2 Second object with eta and phi (radians).
 */
export function deltaR(
  p1: { eta: number; phi: number },
  p2: { eta: number; phi: number },
): number {
  if (
    !p1 ||
    !p2 ||
    !Number.isFinite(p1.eta) ||
    !Number.isFinite(p1.phi) ||
    !Number.isFinite(p2.eta) ||
    !Number.isFinite(p2.phi)
  ) {
    return NaN;
  }

  const dEta = p1.eta - p2.eta;
  const dPhi = Math.atan2(Math.sin(p1.phi - p2.phi), Math.cos(p1.phi - p2.phi));
  return Math.hypot(dEta, dPhi);
}

/**
 * Default event classifier for ATLAS Z-path masterclass.
 * Classifies events by electron/muon/photon counts.
 */
export function atlasClassifyEvent(tagCounts: Record<string, number>): string {
  const e = tagCounts['electron'] ?? 0;
  const m = tagCounts['muon'] ?? 0;
  const g = tagCounts['photon'] ?? 0;

  if (e === 2 && m === 0 && g === 0) return 'e';
  if (e === 0 && m === 2 && g === 0) return 'm';
  if (e === 0 && m === 0 && g === 2) return 'g';
  if (e === 4 && m === 0 && g === 0) return '4e';
  if (e === 2 && m === 2 && g === 0) return '2e2m';
  if (e === 0 && m === 4 && g === 0) return '4m';

  const parts: string[] = [];
  if (e > 0) parts.push(`${e}e`);
  if (m > 0) parts.push(`${m}m`);
  if (g > 0) parts.push(`${g}g`);
  return parts.join('') || '?';
}

/** Default masterclass configuration for ATLAS Z-path exercises. */
export const ATLAS_MASTERCLASS_CONFIG: MasterclassConfig = {
  title: 'Masterclass: Invariant Mass',
  particleTags: [
    {
      id: 'electron',
      label: 'Electron',
      symbol: 'e\u00B1',
      color: '#f0c040',
      mass: 0.511,
    },
    {
      id: 'muon',
      label: 'Muon',
      symbol: '\u03BC\u00B1',
      color: '#40c060',
      mass: 105.658,
    },
    {
      id: 'photon',
      label: 'Photon',
      symbol: '\u03B3',
      color: '#e04040',
      mass: 0,
    },
  ],
  hints: [
    'Z boson \u2248 91 GeV',
    'Higgs \u2248 125 GeV',
    'J/\u03C8 \u2248 3.1 GeV',
  ],
  classifyEvent: atlasClassifyEvent,
  collectionTypes: ['Tracks', 'Electrons', 'Photons'],
};
