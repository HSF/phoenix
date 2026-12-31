import { getDefaultObjectTypeConfigs } from '../../loaders/object-type-registry';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';

describe('getDefaultObjectTypeConfigs', () => {
  const getConfig = (typeName: string) =>
    getDefaultObjectTypeConfigs().find((c) => c.typeName === typeName);

  it('registers all built-in object types with expected compound placeholders', () => {
    const configs = getDefaultObjectTypeConfigs();
    const names = configs.map((c) => c.typeName);

    expect(names).toEqual([
      'Tracks',
      'Jets',
      'Hits',
      'CaloClusters',
      'CaloCells',
      'PlanarCaloCells',
      'IrregularCaloCells',
      'Muons',
      'Photons',
      'Electrons',
      'Vertices',
      'MissingEnergy',
    ]);

    for (const compound of ['Muons', 'Photons', 'Electrons']) {
      expect(getConfig(compound)?.getObject).toBeNull();
    }
  });

  it('delegates CaloClusters getObject to PhoenixObjects.getCluster', () => {
    const spy = jest
      .spyOn(PhoenixObjects, 'getCluster')
      .mockReturnValue({} as any);
    const params = { energy: 100, eta: 0, phi: 0 };

    getConfig('CaloClusters')?.getObject(params);

    expect(spy).toHaveBeenCalledWith(params);
    spy.mockRestore();
  });

  it('flattens PlanarCaloCells collections and normalizes each plane vector', () => {
    const preprocess = getConfig('PlanarCaloCells')?.preprocessData;
    expect(preprocess).toBeDefined();

    const result = preprocess!({
      ECAL: {
        plane: [3, 4, 0, 120],
        cells: [{ energy: 10 }, { energy: 25 }],
      },
    });

    expect(result.ECAL).toHaveLength(2);
    expect(result.ECAL[0].energy).toBe(10);
    expect(result.ECAL[1].energy).toBe(25);
    expect(result.ECAL[0].plane[0]).toBeCloseTo(0.6);
    expect(result.ECAL[0].plane[1]).toBeCloseTo(0.8);
    expect(result.ECAL[0].plane[2]).toBeCloseTo(0);
    expect(result.ECAL[0].plane[3]).toBe(120);
  });

  it('wires MissingEnergy extendUI slider callbacks for both dat.GUI and PhoenixMenu', () => {
    const extendUI = getConfig('MissingEnergy')?.extendUI;
    expect(extendUI).toBeDefined();

    const scaleChildObjects = jest.fn();
    let guiOnChange: ((value: number) => void) | undefined;
    const sizeMenu = {
      name: jest.fn().mockReturnThis(),
      onChange: jest.fn((cb: (value: number) => void) => {
        guiOnChange = cb;
      }),
    };
    const typeFolder = {
      add: jest.fn().mockReturnValue(sizeMenu),
    } as any;

    let pmOnChange: ((value: number) => void) | undefined;
    const typeFolderPM = {
      addConfig: jest.fn((cfg: any) => {
        pmOnChange = cfg.onChange;
      }),
    } as any;

    extendUI!(typeFolder, typeFolderPM, scaleChildObjects);

    expect(typeFolder.add).toHaveBeenCalledWith(
      { jetsScale: 100 },
      'jetsScale',
      1,
      200,
    );
    expect(sizeMenu.name).toHaveBeenCalledWith('Size (%)');
    expect(typeFolderPM.addConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'slider',
        label: 'Size (%)',
        value: 100,
        min: 1,
        max: 200,
        allowCustomValue: true,
      }),
    );

    guiOnChange!(150);
    pmOnChange!(75);
    expect(scaleChildObjects).toHaveBeenNthCalledWith(1, 'MissingEnergy', 150);
    expect(scaleChildObjects).toHaveBeenNthCalledWith(2, 'MissingEnergy', 75);
  });

  it('skips missing UI folders cleanly in MissingEnergy extendUI', () => {
    const extendUI = getConfig('MissingEnergy')?.extendUI;
    const scaleChildObjects = jest.fn();

    expect(() =>
      extendUI!(null as any, null as any, scaleChildObjects),
    ).not.toThrow();
    expect(scaleChildObjects).not.toHaveBeenCalled();
  });
});
