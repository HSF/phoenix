import { ColorOptions } from '../../../managers/ui-manager/color-options';

describe('Color by charge', () => {
  const matches = (objectParams: any, charge: number): boolean =>
    (ColorOptions.prototype as any).shouldColorByCharge(objectParams, charge);

  it('should read the charge from the sign of q/p', () => {
    expect(matches({ dparams: [0, 0, 0, 0, 0.0002] }, 1)).toBe(true);
    expect(matches({ dparams: [0, 0, 0, 0, -0.0002] }, -1)).toBe(true);
  });

  it('should treat a track with zero q/p as neutral', () => {
    expect(matches({ dparams: [0, 0, 0, 0, 0] }, 0)).toBe(true);
    expect(matches({ dparams: [0, 0, 0, 0, 0] }, 1)).toBe(false);
  });
});
