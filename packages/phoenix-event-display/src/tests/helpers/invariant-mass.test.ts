import {
  fourMomentumFromCluster,
  invariantMass,
} from '../../helpers/invariant-mass';

describe('fourMomentumFromCluster', () => {
  it('should treat et as the transverse energy', () => {
    const p = fourMomentumFromCluster({
      et: 40000,
      energy: 40000,
      eta: 1.5,
      phi: 0.3,
    });

    expect(p.E).toBeCloseTo(40000 * Math.cosh(1.5), 6);
    expect(Math.hypot(p.px, p.py)).toBeCloseTo(40000, 6);
    expect(p.pz).toBeCloseTo(40000 * Math.sinh(1.5), 6);
  });

  it('should use energy as the total energy when there is no et', () => {
    const p = fourMomentumFromCluster({ energy: 40000, eta: 1.5, phi: 0.3 });

    expect(p.E).toBe(40000);
    expect(Math.hypot(p.px, p.py, p.pz)).toBeCloseTo(40000, 6);
  });

  it('should give the mass of two forward photons from their et', () => {
    const photons = [
      { et: 40000, eta: 1.2, phi: 0 },
      { et: 40000, eta: -1.2, phi: Math.PI },
    ].map((cluster) => fourMomentumFromCluster(cluster));

    // m^2 = 2 * et1 * et2 * (cosh(deta) - cos(dphi))
    const expected = Math.sqrt(2 * 40000 * 40000 * (Math.cosh(2.4) + 1));
    expect(invariantMass(photons)).toBeCloseTo(expected, 3);
  });
});
