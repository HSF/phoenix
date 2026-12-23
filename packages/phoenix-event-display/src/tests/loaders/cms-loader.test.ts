/**
 * @jest-environment jsdom
 */
import { CMSLoader } from '../../loaders/cms-loader';

describe('CMSLoader', () => {
  it('should read track attributes using the associated track index ti', () => {
    const loader = new CMSLoader();
    (loader as any).data = {
      Types: {
        PATElectrons_V1: [
          ['pt', 'double'],
          ['eta', 'double'],
        ],
      },
      Collections: {
        PATElectrons_V1: [
          [0.5, 0.1],
          [12.5, 1.2],
        ],
        Extras_V1: [
          [
            [0, 0, 0],
            [0, 0, 1],
            [1, 1, 1],
            [0, 0, 1],
          ],
          [
            [2, 2, 2],
            [0, 0, 1],
            [3, 3, 3],
            [0, 0, 1],
          ],
        ],
      },
      Associations: {
        // Reverse order relative to PATElectrons_V1
        PATElectronExtras_V1: [
          [
            [0, 1],
            [0, 0],
          ],
          [
            [0, 0],
            [0, 1],
          ],
        ],
      },
    };

    const tracks = (loader as any).getTracks();
    expect(tracks.PATElectrons_V1).toHaveLength(1);
    expect(tracks.PATElectrons_V1[0].pt).toBe(12.5);
    expect(tracks.PATElectrons_V1[0].eta).toBe(1.2);
    expect(tracks.PATElectrons_V1[0].pos[0]).toEqual([0, 0, 0]);
  });
});
