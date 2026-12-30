/**
 * @jest-environment jsdom
 */
import { Group, Mesh, MeshBasicMaterial } from 'three';
import { findCollection } from '../../helpers/event-data-collection';
import { InfoLogger } from '../../helpers/info-logger';
import { Cut } from '../../lib/models/cut.model';
import { ThreeManager } from '../../managers/three-manager';
import { ColorManager } from '../../managers/three-manager/color-manager';
import { SceneManager } from '../../managers/three-manager/scene-manager';
import { PhoenixMenuNode } from '../../managers/ui-manager/phoenix-menu/phoenix-menu-node';
import { PhoenixMenuUI } from '../../managers/ui-manager/phoenix-menu/phoenix-menu-ui';

jest.mock('../../managers/three-manager');

describe('a collection with the same name as its type', () => {
  let sceneManager: SceneManager;
  let colorManager: ColorManager;
  let typeGroup: Group;
  let sameName: Group;
  let other: Group;
  let sameNameNode: PhoenixMenuNode;

  const addCollection = (name: string) => {
    const collection = new Group();
    collection.name = name;
    for (const phi of [-1, 1]) {
      const muon = new Mesh(
        undefined,
        new MeshBasicMaterial({ color: 0xff0000 }),
      );
      muon.name = 'Muon';
      muon.userData = { phi };
      collection.add(muon);
    }
    typeGroup.add(collection);
    return collection;
  };

  const colors = (collection: Group) =>
    collection.children.map((muon) =>
      ((muon as Mesh).material as MeshBasicMaterial).color.getHex(),
    );

  beforeEach(() => {
    sceneManager = new SceneManager([]);
    colorManager = new ColorManager(sceneManager);
    typeGroup = sceneManager.addEventDataTypeGroup('Muons');
    other = addCollection('Muons_xAOD');
    sameName = addCollection('Muons');

    const three = new ThreeManager(new InfoLogger());
    jest.spyOn(three, 'getSceneManager').mockReturnValue(sceneManager);
    jest.spyOn(three, 'getColorManager').mockReturnValue(colorManager);

    const menu = new PhoenixMenuUI(new PhoenixMenuNode('root'), three);
    menu.addEventDataFolder();
    menu.addEventDataTypeFolder('Muons');
    menu.addCollection('Muons', 'Muons');
    sameNameNode = menu
      .getEventDataTypeFolder('Muons')
      .children.find((node) => node.name === 'Muons');
  });

  it('should be found inside its type group', () => {
    const eventData = sceneManager.getEventData();

    expect(findCollection(eventData, 'Muons')).toBe(sameName);
    expect(findCollection(eventData, 'Muons_xAOD')).toBe(other);
    expect(findCollection(eventData, 'Jets')).toBeUndefined();
    expect(findCollection(undefined, 'Muons')).toBeUndefined();
  });

  it('should be hidden without hiding the other collections', () => {
    sameNameNode.toggleSelfAndDescendants(false);

    expect(sameName.visible).toBe(false);
    expect(typeGroup.visible).toBe(true);
    expect(other.visible).toBe(true);
  });

  it('should be colored without coloring the other collections', () => {
    colorManager.collectionColor('Muons', 0x00ff00);

    expect(colors(sameName)).toEqual([0x00ff00, 0x00ff00]);
    expect(colors(other)).toEqual([0xff0000, 0xff0000]);

    colorManager.colorObjectsByComputedColor('Muons', () => '#0000ff');

    expect(colors(sameName)).toEqual([0x0000ff, 0x0000ff]);
    expect(colors(other)).toEqual([0xff0000, 0xff0000]);
  });

  it('should follow its cuts', () => {
    sceneManager.collectionFilter('Muons', [new Cut('phi', 0, 3)]);

    expect(sameName.children.map((muon) => muon.visible)).toEqual([
      false,
      true,
    ]);
    expect(other.children.every((muon) => muon.visible)).toBe(true);
  });
});
