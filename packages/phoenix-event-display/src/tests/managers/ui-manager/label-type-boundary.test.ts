/**
 * @jest-environment jsdom
 */
import { loadFile } from '../../../helpers/file';
import { PhoenixLoader } from '../../../loaders/phoenix-loader';
import { ThreeManager } from '../../../managers/three-manager';
import { UIManager } from '../../../managers/ui-manager';

jest.mock('../../../helpers/file');

describe('UIManager loadLabelsFile eventDataType', () => {
  it.each(['null', '{"Tracks":null}', '{"Tracks":{"shared":null}}'])(
    'handles invalid label maps in %s without throwing',
    (saved) => {
      const loader = new PhoenixLoader();
      (loader as any).eventData = { Tracks: { shared: [{ uuid: 'track' }] } };
      const three = { addLabelToObject: jest.fn() } as unknown as ThreeManager;
      const ui = new UIManager(three);
      (ui as any).configuration = { eventDataLoader: loader };
      jest.mocked(loadFile).mockImplementation((read) => read(saved));

      expect(() => ui['loadLabelsFile']()).not.toThrow();
      expect(three.addLabelToObject).not.toHaveBeenCalled();
    },
  );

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
      Tracks: { shared: null },
      Vertices: { shared: { 0: 'vertexLabel' } },
      Jets: { shared: { 0: 'missingTypeLabel' } },
    });
    jest.mocked(loadFile).mockImplementation((cb) => cb(saved));

    (ui as any).loadLabelsFile();

    expect(addLabelSpy).toHaveBeenCalledTimes(1);
    expect(addLabelSpy).toHaveBeenCalledWith('Vertices > shared > 0');
    // The label is drawn on the vertex, not on the track sharing its
    // collection name.
    expect(three.addLabelToObject).toHaveBeenCalledTimes(1);
    expect(three.addLabelToObject).toHaveBeenCalledWith(
      'vertexLabel',
      'vertex-uuid',
      'Vertices > shared > 0',
    );
    expect(loader.getLabelsObject().Vertices.shared[0]).toBe('vertexLabel');
    expect(loader.getLabelsObject().Tracks).toBeUndefined();
    expect(loader.getLabelsObject().Jets).toBeUndefined();
    expect(warnSpy).toHaveBeenCalledWith('Skipping invalid label map:', null);
    expect(warnSpy).toHaveBeenCalledWith(
      'Skipping labels for a collection not in the current event:',
      'Jets',
      'shared',
    );

    warnSpy.mockRestore();
  });
});
