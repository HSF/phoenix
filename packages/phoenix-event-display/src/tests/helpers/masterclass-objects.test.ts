import {
  ATLAS_MASTERCLASS_CONFIG,
  fourMomentumFromObject,
  invariantMass,
} from '../../helpers/invariant-mass';

// Reconstructed objects of the ATLAS Z-path masterclass exercise 2, as the
// JiveXML loader stores them: pt in MeV, energy still in GeV or missing.
const photons = [
  { pt: 64100, energy: 264.761, eta: 2.095, phi: 0 },
  { pt: 27100, energy: 27.1494, eta: 0.06, phi: Math.PI },
];

describe('fourMomentumFromObject', () => {
  it('should use the pt of a photon and not its energy', () => {
    const p = fourMomentumFromObject(photons[0], 0);

    expect(p.E).toBeCloseTo(64100 * Math.cosh(2.095), 3);
    expect(Math.hypot(p.px, p.py)).toBeCloseTo(64100, 3);
  });

  it('should give the mass of two photons in MeV', () => {
    const [a, b] = photons;
    const expected = Math.sqrt(
      2 * a.pt * b.pt * (Math.cosh(a.eta - b.eta) - Math.cos(a.phi - b.phi)),
    );

    const momenta = photons.map((photon) => fourMomentumFromObject(photon, 0));
    expect(invariantMass(momenta)).toBeCloseTo(expected, 3);
  });

  it('should work for an electron that has no energy', () => {
    const p = fourMomentumFromObject(
      { pt: 43200, energy: undefined, eta: 0.61, phi: 1 },
      0.511,
    );

    expect(Math.hypot(p.px, p.py)).toBeCloseTo(43200, 3);
    expect(p.E).toBeCloseTo(43200 * Math.cosh(0.61), 3);
  });

  it('should still use the pT of a track', () => {
    const track = { pT: 40000, dparams: [0, 0, 0.3, Math.PI / 2, 0] };
    const p = fourMomentumFromObject(track, 105.658);

    expect(p.px).toBeCloseTo(40000 * Math.cos(0.3), 3);
    expect(p.E).toBeCloseTo(Math.hypot(40000, 105.658), 3);
  });

  it('should fall back to the energy when there is no pt', () => {
    const p = fourMomentumFromObject({ energy: 40000, eta: 1.5, phi: 0.3 }, 0);

    expect(p.E).toBe(40000);
  });

  it('should not use the pt of a track, which is in GeV for CMS', () => {
    const track = { pt: 45, eta: 0.5, phi: 1, pos: [[0, 0, 0]] };

    expect(fourMomentumFromObject(track, 0.511)).toBeNull();
  });

  it('should return null when there is nothing to build a momentum from', () => {
    expect(fourMomentumFromObject({ eta: 1, phi: 1 }, 0)).toBeNull();
  });
});

describe('ATLAS_MASTERCLASS_CONFIG', () => {
  it('should offer electrons and photons next to tracks', () => {
    expect(ATLAS_MASTERCLASS_CONFIG.collectionTypes).toEqual([
      'Tracks',
      'Electrons',
      'Photons',
    ]);
  });
});
