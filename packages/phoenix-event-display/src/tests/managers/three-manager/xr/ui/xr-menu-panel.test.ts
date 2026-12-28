import { PhoenixMenuNode } from '../../../../../managers/ui-manager/phoenix-menu/phoenix-menu-node';
import {
  XRMenuPanel,
  XR_MENU_PALETTE,
} from '../../../../../managers/three-manager/xr/ui/xr-menu-panel';
import { clickRegion, createFakeCanvas, drag } from './fake-canvas';

/** The interactive regions the last repaint of a panel registered. */
const regionsOf = (panel: XRMenuPanel): any[] => {
  panel.update();
  return (panel as any).regions;
};

/** Drag along the first draggable region of a panel, between two fractions of its width. */
const dragTrack = (panel: XRMenuPanel, from: number, to: number) => {
  const track = regionsOf(panel).find((region) => region.onDrag);
  const y = track.y + track.h / 2;
  drag(panel, [track.x + track.w * from, y], [track.x + track.w * to, y]);
};

describe('XRMenuPanel', () => {
  let root: PhoenixMenuNode;
  let panel: XRMenuPanel;
  let onChange: jest.Mock;

  beforeEach(() => {
    root = new PhoenixMenuNode('Phoenix Menu');
    panel = new XRMenuPanel(createFakeCanvas());
    panel.setRoot(root);
    onChange = jest.fn();
    panel.onChange = onChange;
  });

  it('should say whether it has a menu', () => {
    expect(panel.hasRoot()).toBe(true);
    panel.setRoot(undefined);
    expect(panel.hasRoot()).toBe(false);
    expect(regionsOf(panel)).toHaveLength(0);
  });

  it('should toggle a node and its descendants', () => {
    const onToggle = jest.fn();
    const onChildToggle = jest.fn();
    const node = root.addChild('Detector', onToggle);
    node.addChild('Calorimeter', onChildToggle);

    // Regions of the row: the row itself, then its toggle
    clickRegion(panel, 1);

    expect(node.toggleState).toBe(false);
    expect(onToggle).toHaveBeenCalledWith(false);
    expect(onChildToggle).toHaveBeenCalledWith(false);
    expect(onChange).toHaveBeenCalled();
  });

  it('should expand and collapse the children of a node', () => {
    const node = root.addChild('Detector');
    node.addChild('Calorimeter');
    node.addChild('Magnets');
    expect(regionsOf(panel)).toHaveLength(1);

    clickRegion(panel, 0);
    expect(node.childrenActive).toBe(true);
    expect(regionsOf(panel)).toHaveLength(3);

    clickRegion(panel, 0);
    expect(node.childrenActive).toBe(false);
    expect(regionsOf(panel)).toHaveLength(1);
  });

  it('should show the configs of a node when its options are opened', () => {
    const onCheck = jest.fn();
    const node = root.addChild('Tracks');
    node.addConfig({
      type: 'checkbox',
      label: 'Wireframe',
      isChecked: false,
      onChange: onCheck,
    });
    // The row, which opens the options of a node without children, and the
    // options button
    expect(regionsOf(panel)).toHaveLength(2);

    clickRegion(panel, 1);
    expect(regionsOf(panel)).toHaveLength(3);

    clickRegion(panel, 2);
    expect(onCheck).toHaveBeenCalledWith(true);
    expect((node.configs[0] as any).isChecked).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('should not show hidden configs', () => {
    const node = root.addChild('Tracks');
    node.addConfig({
      type: 'checkbox',
      label: 'Hidden',
      hidden: true,
      onChange: jest.fn(),
    });
    // Nothing to open, so there is no options button
    expect(regionsOf(panel)).toHaveLength(1);
  });

  it('should set a slider to where it is dragged, in steps', () => {
    const onSlide = jest.fn();
    const node = root.addChild('Jets');
    node.addConfig({
      type: 'slider',
      label: 'Opacity',
      value: 0,
      min: 0,
      max: 1,
      step: 0.1,
      onChange: onSlide,
    });
    clickRegion(panel, 1);

    dragTrack(panel, 0, 0.68);
    expect((node.configs[0] as any).value).toBe(0.7);
    expect(onSlide).toHaveBeenLastCalledWith(0.7);
  });

  it('should move the nearer end of a range slider', () => {
    const onRange = jest.fn();
    const node = root.addChild('Cut Options');
    node.addConfig({
      type: 'rangeSlider',
      label: 'pT',
      value: 0,
      highValue: 100,
      min: 0,
      max: 100,
      step: 1,
      enableMin: true,
      enableMax: true,
      onChange: onRange,
      setEnableMin: jest.fn(),
      setEnableMax: jest.fn(),
    });
    clickRegion(panel, 1);
    const config = node.configs[0] as any;

    dragTrack(panel, 0.1, 0.3);
    expect(config.value).toBe(30);
    expect(config.highValue).toBe(100);
    expect(onRange).toHaveBeenLastCalledWith({ value: 30, highValue: 100 });

    dragTrack(panel, 0.9, 0.6);
    expect(config.value).toBe(30);
    expect(config.highValue).toBe(60);

    // An end cannot be dragged past the other one
    dragTrack(panel, 0.6, 0.1);
    expect(config.highValue).toBe(30);
  });

  it('should switch the bounds of a range slider on and off', () => {
    const setEnableMin = jest.fn();
    const setEnableMax = jest.fn();
    const node = root.addChild('Cut Options');
    node.addConfig({
      type: 'rangeSlider',
      label: 'eta',
      min: -4,
      max: 4,
      step: 0.1,
      enableMin: true,
      enableMax: true,
      onChange: jest.fn(),
      setEnableMin,
      setEnableMax,
    });
    clickRegion(panel, 1);
    setEnableMin.mockClear();
    setEnableMax.mockClear();

    // Regions of the config: the two checkboxes, then the track
    clickRegion(panel, 2);
    expect(setEnableMin).toHaveBeenCalledWith(false);
    clickRegion(panel, 3);
    expect(setEnableMax).toHaveBeenCalledWith(false);
  });

  it('should step through the options of a select in both directions', () => {
    const onSelect = jest.fn();
    const node = root.addChild('Color Options');
    node.addConfig({
      type: 'select',
      label: 'Color by',
      options: ['Uniform', 'Charge', 'Momentum'],
      onChange: onSelect,
    });
    clickRegion(panel, 1);

    // Regions of the config: the arrow back, then the arrow forward
    clickRegion(panel, 3);
    expect(onSelect).toHaveBeenLastCalledWith('Charge');
    clickRegion(panel, 2);
    clickRegion(panel, 2);
    expect(onSelect).toHaveBeenLastCalledWith('Momentum');
    expect((node.configs[0] as any).value).toBe('Momentum');
  });

  it('should set a color from the palette', () => {
    const onColor = jest.fn();
    const node = root.addChild('Tracks');
    node.addConfig({ type: 'color', label: 'Color', onChange: onColor });
    clickRegion(panel, 1);

    clickRegion(panel, 2 + 3);
    expect(onColor).toHaveBeenCalledWith(XR_MENU_PALETTE[3]);
    expect((node.configs[0] as any).color).toBe(XR_MENU_PALETTE[3]);
  });

  it('should press a button', () => {
    const onClick = jest.fn();
    const node = root.addChild('Labels');
    node.addConfig({ type: 'button', label: 'Save Labels', onClick });
    clickRegion(panel, 1);

    clickRegion(panel, 2);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should show the configs of the root from the title bar', () => {
    const onCheck = jest.fn();
    root.configs.push({
      type: 'checkbox',
      label: 'Show everything',
      onChange: onCheck,
    } as any);
    expect(regionsOf(panel)).toHaveLength(1);

    clickRegion(panel, 0);
    clickRegion(panel, 1);
    expect(onCheck).toHaveBeenCalledWith(true);
  });

  it('should scroll when the menu is longer than the panel', () => {
    for (let i = 0; i < 40; i++) root.addChild(`Collection ${i}`);
    panel.update();
    expect((panel as any).maxScroll).toBeGreaterThan(0);

    panel.scrollBy(100000);
    panel.update();
    const regions = regionsOf(panel);
    // Only the rows in view can be pressed, and the scrollbar
    expect(regions.length).toBeLessThan(40);
    expect(regions.every((region) => region.y >= 84)).toBe(true);
  });

  it('should notice when the menu is changed from outside', () => {
    const node = root.addChild('Detector', jest.fn());
    panel.update(0);
    expect(panel.update(1000)).toBe(false);

    node.toggleState = false;
    expect(panel.update(2000)).toBe(true);

    root.addChild('Event Data');
    expect(panel.update(3000)).toBe(true);
    expect(panel.update(4000)).toBe(false);
  });
});
