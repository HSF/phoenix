/**
 * @jest-environment jsdom
 */
import JSZip from 'jszip';
import { CMSLoader } from '../../loaders/cms-loader';

describe('CMSLoader', () => {
  it.each(['Events/Run_1/Event_1', 'Event_1', '1'])(
    'should only read the requested event "%s" from an ig archive',
    async (eventPathName) => {
      const archive = new JSZip();
      for (const eventNumber of [12, 21, 2, 1]) {
        archive.file(`Events/Run_1/Event_${eventNumber}`, '{}');
      }
      const file = new File([], 'events.ig');
      jest
        .spyOn(JSZip.prototype, 'loadAsync')
        .mockImplementation(async function (this: JSZip) {
          this.files = archive.files;
          return this;
        });

      const events = await new Promise<any[]>((resolve) =>
        new CMSLoader().readIgArchive(file, resolve, eventPathName),
      );

      expect(events.map((event) => event.eventPath)).toEqual([
        'Events/Run_1/Event_1',
      ]);
    },
  );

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
