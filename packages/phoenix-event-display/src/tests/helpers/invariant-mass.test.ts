import {
  fourMomentumFromTrack,
  fourMomentumFromCluster,
  invariantMass,
  atlasClassifyEvent,
  pairwiseInvariantMasses,
  transverseMass,
  deltaR,
  type TaggedParticle,
} from '../../helpers/invariant-mass';

describe('invariant-mass', () => {
  describe('fourMomentumFromTrack', () => {
    it('should compute 4-momentum from valid track kinematics', () => {
      const fm = fourMomentumFromTrack({ pT: 40000, eta: 0, phi: 0 }, 0.511);
      expect(fm).not.toBeNull();
      expect(fm!.px).toBeCloseTo(40000);
      expect(fm!.py).toBeCloseTo(0);
      expect(fm!.pz).toBeCloseTo(0);
      expect(fm!.E).toBeCloseTo(40000);
    });

    it('should return null when theta is 0 or PI (polar boundary) instead of Infinity/NaN', () => {
      expect(
        fourMomentumFromTrack({ pT: 10000, dparams: [0, 0, 0, 0, 0] }, 0.511),
      ).toBeNull();
      expect(
        fourMomentumFromTrack(
          { pT: 10000, dparams: [0, 0, 0, Math.PI, 0] },
          0.511,
        ),
      ).toBeNull();
      expect(
        fourMomentumFromTrack({ pT: 0, dparams: [0, 0, 0, 0, 0] }, 0.511),
      ).toBeNull();
    });

    it('should return null for missing, negative, or non-finite inputs', () => {
      expect(fourMomentumFromTrack(null, 0.511)).toBeNull();
      expect(
        fourMomentumFromTrack({ pT: -100, eta: 0, phi: 0 }, 0.511),
      ).toBeNull();
      expect(
        fourMomentumFromTrack({ pT: 10000, eta: NaN, phi: 0 }, 0.511),
      ).toBeNull();
      expect(
        fourMomentumFromTrack({ pT: 10000, eta: 0, phi: 0 }, -1),
      ).toBeNull();
    });
  });

  describe('fourMomentumFromCluster', () => {
    it('should return null for null, negative, or non-finite cluster inputs', () => {
      expect(fourMomentumFromCluster(null)).toBeNull();
      expect(
        fourMomentumFromCluster({ energy: -5, eta: 0, phi: 0 }),
      ).toBeNull();
      expect(
        fourMomentumFromCluster({ energy: 1000, eta: Infinity, phi: 0 }),
      ).toBeNull();
    });
  });

  describe('invariantMass', () => {
    it('should compute Z-like invariant mass for back-to-back electrons', () => {
      const e1 = fourMomentumFromTrack({ pT: 45600, eta: 0, phi: 0 }, 0.511)!;
      const e2 = fourMomentumFromTrack(
        { pT: 45600, eta: 0, phi: Math.PI },
        0.511,
      )!;
      expect(invariantMass([e1, e2])).toBeCloseTo(91200, 0);
    });

    it('should return 0 for fewer than 2 particles', () => {
      expect(invariantMass([])).toBe(0);
    });
  });

  describe('atlasClassifyEvent', () => {
    it('should classify standard ATLAS channels', () => {
      expect(atlasClassifyEvent({ electron: 2 })).toBe('e');
      expect(atlasClassifyEvent({ muon: 2 })).toBe('m');
      expect(atlasClassifyEvent({ electron: 2, muon: 2 })).toBe('2e2m');
      expect(atlasClassifyEvent({})).toBe('?');
    });
  });

  describe('pairwiseInvariantMasses', () => {
    const makeParticle = (
      uuid: string,
      tag: string,
      pT: number,
      eta: number,
      phi: number,
    ): TaggedParticle => ({
      uuid,
      tag,
      pT,
      eta,
      phi,
      fourMomentum: fourMomentumFromTrack({ pT, eta, phi }, 0.511)!,
    });

    it('should compute all unique pairs sorted descending by mass', () => {
      const particles = [
        makeParticle('1', 'electron', 45000, 0, 0),
        makeParticle('2', 'electron', 45000, 0, Math.PI),
        makeParticle('3', 'muon', 20000, 1.0, 0.5),
      ];

      const pairs = pairwiseInvariantMasses(particles);
      expect(pairs).toHaveLength(3);
      expect(pairs[0].mass).toBeGreaterThanOrEqual(pairs[1].mass);
      expect(pairs[1].mass).toBeGreaterThanOrEqual(pairs[2].mass);
      expect(pairs[0].mass).toBeCloseTo(90000, 0);
    });

    it('should filter by tag when filterTag is provided', () => {
      const particles = [
        makeParticle('1', 'electron', 45000, 0, 0),
        makeParticle('2', 'electron', 45000, 0, Math.PI),
        makeParticle('3', 'muon', 20000, 1.0, 0.5),
      ];

      const ePairs = pairwiseInvariantMasses(particles, 'electron');
      expect(ePairs).toHaveLength(1);
      expect(ePairs[0].pair.map((p) => p.uuid)).toEqual(['1', '2']);
      expect(pairwiseInvariantMasses(particles, 'muon')).toEqual([]);
    });

    it('should return empty array for degenerate inputs', () => {
      expect(pairwiseInvariantMasses([])).toEqual([]);
      expect(pairwiseInvariantMasses(null as any)).toEqual([]);
    });
  });

  describe('transverseMass', () => {
    it('should compute W-like transverse mass for back-to-back lepton and MET', () => {
      const lepton = fourMomentumFromTrack({ pT: 40000, eta: 1.2, phi: 0 }, 0)!;
      // Back-to-back MET along -x: M_T = sqrt(2 * 40000 * 40000 * 2) = 80000
      expect(transverseMass(lepton, -40000, 0)).toBeCloseTo(80000, 1);
      // Collinear MET along +x: M_T = 0
      expect(transverseMass(lepton, 40000, 0)).toBeCloseTo(0, 5);
    });

    it('should return 0 for invalid or non-finite inputs', () => {
      expect(transverseMass(null as any, 100, 100)).toBe(0);
      expect(transverseMass({ E: 100, px: NaN, py: 0, pz: 0 }, 100, 0)).toBe(0);
      expect(
        transverseMass({ E: 100, px: 100, py: 0, pz: 0 }, Infinity, 0),
      ).toBe(0);
    });
  });

  describe('deltaR', () => {
    it('should compute deltaR with proper phi wrapping across +/-PI', () => {
      expect(
        deltaR({ eta: 0, phi: Math.PI - 0.1 }, { eta: 0, phi: -Math.PI + 0.1 }),
      ).toBeCloseTo(0.2, 6);
      expect(deltaR({ eta: 1.0, phi: 0 }, { eta: 4.0, phi: 4.0 })).toBeCloseTo(
        Math.hypot(3.0, Math.atan2(Math.sin(-4.0), Math.cos(-4.0))),
        6,
      );
    });

    it('should return NaN for invalid or non-finite inputs', () => {
      expect(deltaR(null as any, { eta: 0, phi: 0 })).toBeNaN();
      expect(deltaR({ eta: NaN, phi: 0 }, { eta: 0, phi: 0 })).toBeNaN();
    });
  });
});
