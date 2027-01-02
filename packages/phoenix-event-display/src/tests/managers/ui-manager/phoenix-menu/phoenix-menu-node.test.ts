/**
 * @jest-environment jsdom
 */
import { Cut } from '../../../../lib/models/cut.model';
import { PhoenixMenuNode } from '../../../../managers/ui-manager/phoenix-menu/phoenix-menu-node';

/**
 * The state of a node as it would be read back from a saved file, rather than
 * the live configs `getNodeState` hands out references to.
 */
const savedState = (node: PhoenixMenuNode) =>
  JSON.parse(JSON.stringify(node.getNodeState()));

describe('PhoenixMenuNode', () => {
  describe('loadStateFromJSON', () => {
    it('should restore the value of a select config and apply it', () => {
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('test');
      node.addConfig({
        type: 'select',
        label: 'Color by',
        options: ['Charge', 'Momentum'],
        onChange,
      });
      // Adding the config without a value should not apply anything.
      expect(onChange).not.toHaveBeenCalled();

      const state = node.getNodeState();
      state['configs'][0]['value'] = 'Momentum';
      node.loadStateFromJSON(state);

      expect(onChange).toHaveBeenCalledWith('Momentum');
    });

    it('should not overwrite the options of a select config from a saved state', () => {
      const node = new PhoenixMenuNode('test');
      const config = {
        type: 'select' as const,
        label: 'Color by',
        options: ['Charge', 'Momentum'],
        onChange: jest.fn(),
      };
      node.addConfig(config);

      // Simulate a state saved when the select had an extra option.
      const state = node.getNodeState();
      state['configs'][0] = {
        ...state['configs'][0],
        options: ['Charge', 'Momentum', 'Vertex'],
      };
      node.loadStateFromJSON(state);

      expect(config.options).toEqual(['Charge', 'Momentum']);
    });

    it('should keep the bounds of a range slider fitted to this event', () => {
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('Collection');
      const config = {
        type: 'rangeSlider' as const,
        label: 'Energy',
        min: 0,
        max: 856700,
        step: 1,
        value: 0,
        highValue: 856700,
        enableMin: true,
        enableMax: true,
        onChange,
        setEnableMin: jest.fn(),
        setEnableMax: jest.fn(),
      };
      node.addConfig(config);

      // A state saved on an event whose energy topped out at 10000 MeV, with
      // the slider left where it was.
      const state = savedState(node);
      state['configs'][0] = {
        ...state['configs'][0],
        min: 0,
        max: 10000,
        value: 0,
        highValue: 10000,
      };
      node.loadStateFromJSON(state);

      // The bounds are the ones fitted to the event which is loaded, and a
      // handle the user never moved stays on its bound - so nothing outside
      // the saved event's range is cut away.
      expect(config.min).toBe(0);
      expect(config.max).toBe(856700);
      expect(config.value).toBe(0);
      expect(config.highValue).toBe(856700);
      expect(onChange).toHaveBeenLastCalledWith({
        value: 0,
        highValue: 856700,
      });
    });

    it('should restore a range slider handle the user moved', () => {
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('Collection');
      const config = {
        type: 'rangeSlider' as const,
        label: 'Energy',
        min: 0,
        max: 856700,
        step: 1,
        value: 0,
        highValue: 856700,
        enableMin: true,
        enableMax: true,
        onChange,
        setEnableMin: jest.fn(),
        setEnableMax: jest.fn(),
      };
      node.addConfig(config);

      // The user moved the lower handle on the event the state was saved on,
      // and left the upper one alone.
      const state = savedState(node);
      state['configs'][0] = {
        ...state['configs'][0],
        min: 0,
        max: 10000,
        value: 2500,
        highValue: 10000,
      };
      node.loadStateFromJSON(state);

      // The narrowing the user chose is restored, and the bound they did not
      // touch follows this event.
      expect(config.value).toBe(2500);
      expect(config.highValue).toBe(856700);
      expect(onChange).toHaveBeenLastCalledWith({
        value: 2500,
        highValue: 856700,
      });
    });

    it('should not apply grouped color configs when adding them, only on state load', () => {
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('test');
      node.addConfig({
        type: 'color',
        label: 'q=1',
        group: 'charge',
        color: '#ff0000',
        onChange,
      });
      expect(onChange).not.toHaveBeenCalled();

      node.loadStateFromJSON(node.getNodeState());

      expect(onChange).toHaveBeenCalledWith('#ff0000');
    });

    it('should apply ungrouped color configs on state load but not on creation', () => {
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('test');
      node.addConfig({
        type: 'color',
        label: 'Color',
        color: '#00ff00',
        onChange,
      });
      // The collection already has this color when the menu is built.
      expect(onChange).not.toHaveBeenCalled();

      node.loadStateFromJSON(node.getNodeState());

      expect(onChange).toHaveBeenCalledWith('#00ff00');
    });

    it('should apply the collection color before the "Color by" options', () => {
      // The color by options paint over the collection color, so they have to
      // be applied after it for the restored state to look right.
      const applied: string[] = [];
      const node = new PhoenixMenuNode('test');
      node
        .addConfig({
          type: 'color',
          label: 'Color',
          color: '#00ff00',
          onChange: () => applied.push('Color'),
        })
        .addConfig({
          type: 'select',
          label: 'Color by',
          options: ['Charge q'],
          value: 'Charge q',
          onChange: () => applied.push('Color by'),
        })
        .addConfig({
          type: 'color',
          label: 'q=1',
          group: 'charge',
          color: '#ff0000',
          onChange: () => applied.push('q=1'),
        });

      const state = node.getNodeState();
      // Only the order in which the saved state is applied matters here.
      applied.length = 0;
      node.loadStateFromJSON(state);

      expect(applied).toEqual(['Color', 'Color by', 'q=1']);
    });

    it('should apply falsy config values from a saved state', () => {
      // A saved `false` or `0` describes the scene just as much as a truthy
      // value does, so it has to be applied too.
      const onCheckboxChange = jest.fn();
      const onSliderChange = jest.fn();
      const node = new PhoenixMenuNode('test');
      node
        .addConfig({
          type: 'checkbox',
          label: 'Wireframe',
          isChecked: false,
          onChange: onCheckboxChange,
        })
        .addConfig({
          type: 'slider',
          label: 'Opacity',
          value: 0,
          onChange: onSliderChange,
        });
      // Not applied when the configs are added.
      expect(onCheckboxChange).not.toHaveBeenCalled();
      expect(onSliderChange).not.toHaveBeenCalled();

      node.loadStateFromJSON(node.getNodeState());

      expect(onCheckboxChange).toHaveBeenCalledWith(false);
      expect(onSliderChange).toHaveBeenCalledWith(0);
    });

    it('should restore the rest of a node when a saved config is gone', () => {
      // The menu is built from the event data, so a state saved with one event
      // can hold configs another event has no equivalent of - a cut on an
      // attribute its objects do not have, for example.
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('Collection');
      node.addConfig({
        type: 'color',
        label: 'Color',
        color: '#ff0000',
        onChange,
      });

      const state = savedState(node);
      state['configs'].unshift({
        type: 'rangeSlider',
        label: 'A cut this event does not have',
        value: 1,
        highValue: 2,
      });
      state['configs'][1].color = '#0adb2d';

      node.loadStateFromJSON(state);

      expect(onChange).toHaveBeenCalledWith('#0adb2d');
    });

    it('should restore child nodes when a saved config is gone', () => {
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('Collection');
      const child = node.addChild('Color Options');
      child.addConfig({
        type: 'color',
        label: 'Color',
        color: '#ff0000',
        onChange,
      });

      const state = savedState(node);
      state['configs'].push({
        type: 'checkbox',
        label: 'An option this event does not have',
        isChecked: true,
      });
      state['children'][0].configs[0].color = '#0adb2d';

      node.loadStateFromJSON(state);

      expect(onChange).toHaveBeenCalledWith('#0adb2d');
    });

    it('should restore what it can from a partial state', () => {
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('Collection');
      node.addConfig({
        type: 'color',
        label: 'Color',
        color: '#ff0000',
        onChange,
      });

      // A hand written config file need not spell out every node.
      expect(() =>
        node.loadStateFromJSON({ name: 'Collection' }),
      ).not.toThrow();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should apply the color of a Labels node when the config is added', () => {
      const onChange = jest.fn();
      const node = new PhoenixMenuNode('Labels');
      node.addConfig({
        type: 'color',
        label: 'Color',
        color: '#a8a8a8',
        onChange,
      });

      expect(onChange).toHaveBeenCalledWith('#a8a8a8');
    });

    it('should warn when a node which can be toggled has no toggle state', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const node = new PhoenixMenuNode('Pixel', undefined, jest.fn());

      node.loadStateFromJSON({ name: 'Pixel' });

      expect(warn).toHaveBeenCalledWith(expect.stringContaining('Pixel'));
      warn.mockRestore();
    });

    it('should not warn about a node which has nothing to toggle', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const node = new PhoenixMenuNode('Cut Options');

      node.loadStateFromJSON({ name: 'Cut Options' });

      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });
  });

  describe('toggleSelfAndDescendants', () => {
    /** A group with two collections under it, as the event data menu is built. */
    const eventDataGroup = () => {
      const group = new PhoenixMenuNode('Hits', undefined, jest.fn());
      group.addChild('Pixel', jest.fn());
      group.addChild('SCT', jest.fn());
      return group;
    };

    it('does not restore stale visibility when a group is enabled again', () => {
      const group = eventDataGroup();
      group.toggleSelfAndDescendants(false);
      group.toggleSelfAndDescendants(true);
      const pixel = group.children[0];
      pixel.toggleSelfAndDescendants(false);
      group.toggleSelfAndDescendants(true);
      expect(pixel.toggleState).toBe(false);
      expect(pixel.onToggle).toHaveBeenLastCalledWith(false);
    });

    it('should restore the previous state of children toggled off through it', () => {
      const group = eventDataGroup();
      group.children[1].toggleSelfAndDescendants(false);

      group.toggleSelfAndDescendants(false);
      group.toggleSelfAndDescendants(true);

      expect(group.children[0].toggleState).toBe(true);
      expect(group.children[1].toggleState).toBe(false);
    });

    it('should not leave children without a toggle state when switched on first', () => {
      const group = eventDataGroup();
      // A loaded state switches the group off without descending into it, so
      // nothing is remembered about the children.
      group.loadStateFromJSON({ name: 'Hits', toggleState: false });

      group.toggleSelfAndDescendants(true);

      for (const child of group.children) {
        expect(child.toggleState).toBe(true);
        expect(child.onToggle).toHaveBeenCalledWith(true);
      }
    });

    it('should keep what children were before, when an ancestor is toggled off too', () => {
      const root = new PhoenixMenuNode('Event Data', undefined, jest.fn());
      const group = root.addChild('Hits', jest.fn());
      group.addChild('Pixel', jest.fn());
      group.addChild('SCT', jest.fn());

      group.children[1].toggleSelfAndDescendants(false); // SCT off
      group.toggleSelfAndDescendants(false); // the group off
      root.toggleSelfAndDescendants(false); // and all of Event Data off

      root.toggleSelfAndDescendants(true);
      group.toggleSelfAndDescendants(true);

      // Pixel was on before any of this, so it comes back on. Switching the
      // group off through Event Data must not have overwritten that with the
      // false the group had already imposed on it.
      expect(group.children[0].toggleState).toBe(true);
      expect(group.children[1].toggleState).toBe(false);
    });

    it('should restore the children of a node which was off when its state was saved', () => {
      const build = () => {
        const root = new PhoenixMenuNode('Event Data', undefined, jest.fn());
        const group = root.addChild('Hits', jest.fn());
        group.addChild('Pixel', jest.fn());
        group.addChild('SCT', jest.fn());
        return root;
      };
      const saved = build();
      saved.children[0].children[1].toggleSelfAndDescendants(false); // SCT off
      saved.toggleSelfAndDescendants(false); // and all of Event Data off

      // The menu is built again for every event, and given the saved state.
      const loaded = build();
      loaded.loadStateFromJSON(savedState(saved));
      const [pixel, sct] = loaded.children[0].children;
      expect(pixel.toggleState).toBe(false);

      loaded.toggleSelfAndDescendants(true);

      expect(loaded.children[0].toggleState).toBe(true);
      expect(pixel.toggleState).toBe(true);
      expect(pixel.onToggle).toHaveBeenLastCalledWith(true);
      expect(sct.toggleState).toBe(false);
      expect(sct.onToggle).toHaveBeenLastCalledWith(false);
    });

    it('should restore children which were added while their node was off', () => {
      const root = new PhoenixMenuNode('Event Data', undefined, jest.fn());
      const group = root.addChild('Hits', jest.fn());
      group.toggleSelfAndDescendants(false);
      // The next event has a collection the saved state knows nothing about.
      const pixel = group.addChild('Pixel', jest.fn());

      root.toggleSelfAndDescendants(false);
      root.toggleSelfAndDescendants(true);
      expect(group.toggleState).toBe(false);
      group.toggleSelfAndDescendants(true);

      expect(pixel.toggleState).toBe(true);
      expect(pixel.onToggle).toHaveBeenLastCalledWith(true);
    });

    it('should save a toggle state for every node', () => {
      const group = eventDataGroup();
      group.loadStateFromJSON({ name: 'Hits', toggleState: false });
      group.toggleSelfAndDescendants(true);
      group.children[0].toggleSelfAndDescendants(false);

      const state = savedState(group);

      expect(state['children'][0]).toHaveProperty('toggleState', false);
      expect(state['children'][1]).toHaveProperty('toggleState', true);
    });
  });

  describe('removeChild', () => {
    it('should remove an existing child node', () => {
      const parent = new PhoenixMenuNode('Parent');
      const child = parent.addChild('Child');

      expect(parent.children.length).toBe(1);
      parent.removeChild(child);
      expect(parent.children.length).toBe(0);
    });

    it('should not remove any child if child to remove is not found', () => {
      const parent = new PhoenixMenuNode('Parent');
      const child1 = parent.addChild('Child 1');
      const child2 = parent.addChild('Child 2');
      const orphan = new PhoenixMenuNode('Orphan');

      parent.removeChild(orphan);

      expect(parent.children.length).toBe(2);
      expect(parent.children[0]).toBe(child1);
      expect(parent.children[1]).toBe(child2);
    });
  });

  describe('removeConfig and removeConfigsByGroup', () => {
    it('should remove a config by reference', () => {
      const node = new PhoenixMenuNode('Test');
      const config = {
        type: 'button' as const,
        label: 'Action',
        onClick: jest.fn(),
      };
      node.addConfig(config);
      expect(node.configs.length).toBe(1);

      node.removeConfig(config);
      expect(node.configs.length).toBe(0);
    });

    it('should remove a config by label', () => {
      const node = new PhoenixMenuNode('Test');
      node.addConfig({
        type: 'button',
        label: 'Action',
        onClick: jest.fn(),
      });
      expect(node.configs.length).toBe(1);

      node.removeConfig('Action');
      expect(node.configs.length).toBe(0);
    });

    it('should remove configs by group', () => {
      const node = new PhoenixMenuNode('Test');
      node.addConfig({
        type: 'checkbox',
        label: 'Keep',
        onChange: jest.fn(),
      });
      node.addConfig({
        type: 'label',
        label: 'Header',
        group: 'test-group',
      });
      node.addConfig({
        type: 'button',
        label: 'Grouped Button',
        group: 'test-group',
        onClick: jest.fn(),
      });

      expect(node.configs.length).toBe(3);
      node.removeConfigsByGroup('test-group');
      expect(node.configs.length).toBe(1);
      expect(node.configs[0].label).toBe('Keep');
    });
  });

  it('should keep its own config functions when given the state of the previous event', () => {
    // On an event change the state is not serialized, so it has functions
    const build = () => {
      const cut = new Cut('pT', 0, 100);
      const node = new PhoenixMenuNode('Cut Options')
        .addConfig(cut.getConfigRangeSlider(() => {}))
        .addConfig({
          type: 'button',
          label: 'Reset cuts',
          onClick: () => cut.reset(),
        });
      return { cut, node };
    };
    const previous = build();
    const { cut, node } = build();
    node.loadStateFromJSON(previous.node.getNodeState());
    const [slider, resetButton] = node.configs as any[];

    slider.setEnableMin(false);
    expect(cut.minCutActive).toBe(false);
    expect(previous.cut.minCutActive).toBe(true);

    cut.minValue = 50;
    resetButton.onClick();
    expect(cut.minValue).toBe(0);
  });
});
