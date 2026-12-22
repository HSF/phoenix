/**
 * @jest-environment jsdom
 */
import { CMSLoader } from '../../loaders/cms-loader';

describe('CMSLoader getObjectCollections cuts', () => {
  it('should apply min/max cuts when attribute value or bound is 0', () => {
    const loader = new CMSLoader();
    (loader as any).data = {
      Types: {
        TestJets: [['et', 'double']],
      },
      Collections: {
        TestJets: [[0], [5], [15]],
      },
    };

    const minFiltered = (loader as any).getObjectCollections(
      ['TestJets'],
      undefined,
      [{ attribute: 'et', min: 10 }],
    );
    expect(minFiltered.TestJets).toEqual([{ et: 15 }]);

    const maxFiltered = (loader as any).getObjectCollections(
      ['TestJets'],
      undefined,
      [{ attribute: 'et', max: 0 }],
    );
    expect(maxFiltered.TestJets).toEqual([{ et: 0 }]);

    (loader as any).data.Collections.TestJets = [[-5], [0], [5]];
    const zeroMinFiltered = (loader as any).getObjectCollections(
      ['TestJets'],
      undefined,
      [{ attribute: 'et', min: 0 }],
    );
    expect(zeroMinFiltered.TestJets).toEqual([{ et: 0 }, { et: 5 }]);
  });
});
