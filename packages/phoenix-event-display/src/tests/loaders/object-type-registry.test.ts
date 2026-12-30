/**
 * @jest-environment jsdom
 */
import { Group, Line, Scene } from 'three';
import { getDefaultObjectTypeConfigs } from '../../loaders/object-type-registry';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';
import { PhoenixMenuNode } from '../../managers/ui-manager/phoenix-menu/phoenix-menu-node';
import { SceneManager } from '../../managers/three-manager/scene-manager';

describe('MissingEnergy size option', () => {
  const metConfig = getDefaultObjectTypeConfigs().find(
    ({ typeName }) => typeName === 'MissingEnergy',
  );

  it('should draw the line at the percentage of its size shown in the menu', () => {
    const line = PhoenixObjects.getMissingEnergy({
      etx: 30,
      ety: 40,
    }) as Line;
    const group = new Group();
    group.name = 'MissingEnergy';
    group.add(line);
    const scene = new Scene();
    scene.add(group);

    const folder = new PhoenixMenuNode(null, 'MissingEnergy');
    metConfig.extendUI(undefined, folder, (typeName, value) =>
      SceneManager.prototype.scaleChildObjects.call({ scene }, typeName, value),
    );
    const slider = folder.configs.find(({ type }) => type === 'slider') as any;

    slider.onChange(slider.value);
    expect(line.scale.x).toBe(1);

    slider.onChange(50);
    expect(line.scale.x).toBe(0.5);

    slider.onChange(200);
    expect(line.scale.x).toBe(2);
  });
});
