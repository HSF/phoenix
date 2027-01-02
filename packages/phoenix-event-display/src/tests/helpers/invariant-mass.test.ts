import {
  fourMomentumFromTrack,
  fourMomentumFromCluster,
  fourMomentumFromObject,
  invariantMass,
  atlasClassifyEvent,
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
    it.each([0, 10])(
      'rejects overflowing cluster momentum with et=%s',
      (et) => {
        expect(fourMomentumFromCluster({ et, eta: -999, phi: 0 })).toBeNull();
      },
    );

    it('should return null for null, negative, or non-finite cluster inputs', () => {
      expect(fourMomentumFromCluster(null)).toBeNull();
      expect(
        fourMomentumFromCluster({ energy: -5, eta: 0, phi: 0 }),
      ).toBeNull();
      expect(
        fourMomentumFromCluster({ energy: 1000, eta: Infinity, phi: 0 }),
      ).toBeNull();
    });

    it('should treat et as the transverse energy', () => {
      const p = fourMomentumFromCluster({
        et: 40000,
        energy: 40000,
        eta: 1.5,
        phi: 0.3,
      })!;

      expect(p.E).toBeCloseTo(40000 * Math.cosh(1.5), 6);
      expect(Math.hypot(p.px, p.py)).toBeCloseTo(40000, 6);
      expect(p.pz).toBeCloseTo(40000 * Math.sinh(1.5), 6);
    });

    it('should use energy as the total energy when there is no et', () => {
      const p = fourMomentumFromCluster({
        energy: 40000,
        eta: 1.5,
        phi: 0.3,
      })!;

      expect(p.E).toBe(40000);
      expect(Math.hypot(p.px, p.py, p.pz)).toBeCloseTo(40000, 6);
    });

    it('should give the mass of two forward photons from their et', () => {
      const photons = [
        { et: 40000, eta: 1.2, phi: 0 },
        { et: 40000, eta: -1.2, phi: Math.PI },
      ].map((cluster) => fourMomentumFromCluster(cluster)!);

      // m^2 = 2 * et1 * et2 * (cosh(deta) - cos(dphi))
      const expected = Math.sqrt(2 * 40000 * 40000 * (Math.cosh(2.4) + 1));
      expect(invariantMass(photons)).toBeCloseTo(expected, 3);
    });
  });

  describe('fourMomentumFromObject', () => {
    it.each([null, undefined])(
      'should return null for %s user data',
      (data) => {
        expect(fourMomentumFromObject(data, 0)).toBeNull();
      },
    );

    it('should compute momentum for a particle with lowercase pt', () => {
      const momentum = fourMomentumFromObject({ pt: 100, eta: 0, phi: 0 }, 0);

      expect(momentum?.px).toBeCloseTo(100);
      expect(momentum?.E).toBeCloseTo(100);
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
});
