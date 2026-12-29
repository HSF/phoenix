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
