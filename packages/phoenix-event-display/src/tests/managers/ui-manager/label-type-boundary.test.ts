/**
 * @jest-environment jsdom
 */
import { loadFile } from '../../../helpers/file';
import { PhoenixLoader } from '../../../loaders/phoenix-loader';
import { ThreeManager } from '../../../managers/three-manager';
import { UIManager } from '../../../managers/ui-manager';

jest.mock('../../../helpers/file');

describe('UIManager loadLabelsFile eventDataType', () => {
  it('passes eventDataType to addLabelToEventObject and skips unknown targets', () => {
    jest.clearAllMocks();
    const loader = new PhoenixLoader();
    (loader as any).eventData = {
      Tracks: { shared: [{ uuid: 'track-uuid' }] },
      Vertices: { shared: [{ uuid: 'vertex-uuid' }] },
    };

    const three = {
      addLabelToObject: jest.fn(),
    } as unknown as ThreeManager;
    const ui = new UIManager(three);
    (ui as any).configuration = { eventDataLoader: loader };
    const addLabelSpy = jest.spyOn(ui, 'addLabel').mockImplementation();
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation();

    const saved = JSON.stringify({
      Vertices: { shared: { 0: 'vertexLabel' } },
      Jets: { shared: { 0: 'missingTypeLabel' } },
    });
    jest.mocked(loadFile).mockImplementation((cb) => cb(saved));

    (ui as any).loadLabelsFile();

    expect(addLabelSpy).toHaveBeenCalledTimes(1);
    expect(addLabelSpy).toHaveBeenCalledWith('Vertices > shared > 0');
    expect(three.addLabelToObject).toHaveBeenCalledWith(
      'vertexLabel',
      'track-uuid',
      'Vertices > shared > 0',
    );
    expect(loader.getLabelsObject().Vertices.shared[0]).toBe('vertexLabel');
    expect(loader.getLabelsObject().Jets).toBeUndefined();
    expect(warnSpy).toHaveBeenCalledWith(
      'Skipping label with no target in the current event:',
      'Jets',
      'shared',
      '0',
    );

    warnSpy.mockRestore();
  });
});
