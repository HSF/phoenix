import { pairKinematics, wrapDeltaPhi } from '../../helpers/pair-kinematics';

describe('pair kinematics', () => {
  const track = (pT: number, eta: number, phi: number) => ({ pT, eta, phi });

  it('should wrap dPhi across the -pi/pi boundary', () => {
    const pair = pairKinematics(track(1000, 0, 3), track(1000, 0, -3));
    expect(pair.dPhi).toBeCloseTo(2 * Math.PI - 6);
    expect(pair.dR).toBeCloseTo(2 * Math.PI - 6);
    expect(wrapDeltaPhi(-6)).toBeCloseTo(2 * Math.PI - 6);
  });

  it('should compute dR from dEta and dPhi', () => {
    const pair = pairKinematics(track(1000, 0, 0), track(1000, 0.3, 0.4));
    expect(pair.dR).toBeCloseTo(0.5);
  });

  it('should compute the mass of back-to-back objects in MeV', () => {
    const pair = pairKinematics(track(45000, 0, 0), track(45000, 0, Math.PI));
    expect(pair.mass).toBeCloseTo(90000);
  });

  it('should include the assumed particle mass', () => {
    const pair = pairKinematics(track(0, 0, 0), track(0, 0, 0), 100);
    expect(pair.mass).toBeCloseTo(200);
  });

  it('should use the track parameters when eta and phi are missing', () => {
    const first = { pT: 1000, dparams: [0, 0, 0, Math.PI / 2, 0.001] };
    const pair = pairKinematics(first, track(1000, 0, 1));
    expect(pair.dR).toBeCloseTo(1);
    expect(pair.mass).not.toBeNull();
  });

  it('should get the momentum of tracks without pT from q/p', () => {
    // 45 GeV tracks along +x and -x, as in the ATLAS JSON events (no pT)
    const pair = pairKinematics(
      { dparams: [0, 0, 0, Math.PI / 2, 1 / 45000] },
      { dparams: [0, 0, Math.PI, -Math.PI / 2, -1 / 45000] },
    );
    expect(pair.mass).toBeCloseTo(90000);
    expect(pair.dR).toBeCloseTo(Math.PI);
  });

  it('should give null for values that cannot be computed', () => {
    expect(pairKinematics({}, track(1000, 0, 0))).toEqual({
      dPhi: null,
      dR: null,
      mass: null,
    });
    const noMomentum = pairKinematics({ eta: 0, phi: 0 }, track(1000, 0, 1));
    expect(noMomentum.dR).toBeCloseTo(1);
    expect(noMomentum.mass).toBeNull();
  });
});
