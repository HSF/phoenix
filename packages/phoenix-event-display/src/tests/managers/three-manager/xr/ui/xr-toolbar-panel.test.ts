import { XRToolbarPanel } from '../../../../../managers/three-manager/xr/ui/xr-toolbar-panel';
import { XRInfoPanel } from '../../../../../managers/three-manager/xr/ui/xr-info-panel';
import { clickRegion, createFakeCanvas } from './fake-canvas';

describe('XRToolbarPanel', () => {
  let panel: XRToolbarPanel;

  beforeEach(() => {
    panel = new XRToolbarPanel(createFakeCanvas());
  });

  it('should press the button of an action', () => {
    const first = jest.fn();
    const second = jest.fn();
    panel.setActions([
      { id: 'first', label: 'First', onClick: first },
      { id: 'second', label: 'Second', onClick: second },
    ]);

    clickRegion(panel, 1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('should leave out the actions which are not visible', () => {
    const hidden = jest.fn();
    const shown = jest.fn();
    panel.setActions([
      {
        id: 'hidden',
        label: 'Hidden',
        onClick: hidden,
        isVisible: () => false,
      },
      { id: 'shown', label: 'Shown', onClick: shown },
    ]);

    panel.update();
    expect((panel as any).regions).toHaveLength(1);
    clickRegion(panel, 0);
    expect(shown).toHaveBeenCalledTimes(1);
  });

  it('should grow with its buttons and wrap them into rows', () => {
    const actions = [1, 2, 3, 4, 5].map((n) => ({
      id: `action-${n}`,
      label: `Action ${n}`,
      onClick: jest.fn(),
    }));
    panel.setActions(actions.slice(0, 1));
    const single = { width: panel.width, height: panel.height };

    panel.setActions(actions);
    expect(panel.width).toBeGreaterThan(single.width * 4);
    expect(panel.height).toBeCloseTo(single.height);

    panel.setMaxColumns(2);
    expect(panel.width).toBeLessThan(single.width * 2.2);
    expect(panel.height).toBeGreaterThan(single.height * 2.5);
  });

  it('should make room for the status text', () => {
    panel.setActions([{ id: 'only', label: 'Only', onClick: jest.fn() }]);
    const height = panel.height;
    panel.setStatus(() => 'Event 42');
    expect(panel.height).toBeGreaterThan(height);
  });

  it('should collapse to the buttons which stay', () => {
    const stays = jest.fn();
    panel.setActions([
      { id: 'first', label: 'First', onClick: jest.fn() },
      { id: 'second', label: 'Second', onClick: jest.fn() },
      { id: 'stays', label: 'Stays', onClick: stays, showWhenCollapsed: true },
    ]);
    panel.setStatus(() => 'Event 1');
    panel.update();
    const { width, height } = panel;

    panel.setCollapsed(true);
    panel.update();
    expect(panel.isCollapsed()).toBe(true);
    expect((panel as any).regions).toHaveLength(1);
    expect(panel.width).toBeLessThan(width);
    expect(panel.height).toBeLessThan(height);
    clickRegion(panel, 0);
    expect(stays).toHaveBeenCalledTimes(1);

    panel.setCollapsed(false);
    panel.update();
    expect((panel as any).regions).toHaveLength(3);
    expect(panel.width).toBe(width);
    expect(panel.height).toBe(height);
  });

  it('should notice when a button changes', () => {
    let active = false;
    let visible = true;
    panel.setActions([
      {
        id: 'toggle',
        label: 'Toggle',
        onClick: jest.fn(),
        isActive: () => active,
      },
      {
        id: 'sometimes',
        label: 'Sometimes',
        onClick: jest.fn(),
        isVisible: () => visible,
      },
    ]);
    panel.update(0);
    expect(panel.update(1000)).toBe(false);

    active = true;
    expect(panel.update(2000)).toBe(true);

    const width = panel.width;
    visible = false;
    expect(panel.update(3000)).toBe(true);
    expect(panel.width).toBeLessThan(width);
  });
});

describe('XRInfoPanel', () => {
  it('should be hidden until it has something to show', () => {
    const panel = new XRInfoPanel(createFakeCanvas());
    expect(panel.visible).toBe(false);
  });

  it('should grow with its content, up to a limit', () => {
    const panel = new XRInfoPanel(createFakeCanvas());
    panel.visible = true;
    panel.setContent('Track', [['pT', '12.5']]);
    const short = panel.height;

    panel.setContent('Track', [
      ['pT', '12.5'],
      ['eta', '0.3'],
      ['phi', '1.2'],
    ]);
    expect(panel.height).toBeGreaterThan(short);

    const many = Array.from({ length: 50 }, (_, i): [string, string] => [
      `property ${i}`,
      `${i}`,
    ]);
    panel.setContent('Track', many);
    const tall = panel.height;
    panel.update();
    expect((panel as any).maxScroll).toBeGreaterThan(0);
    panel.setContent('Track', [...many, ['one more', '1']]);
    expect(panel.height).toBe(tall);
  });

  it('should tell when it is closed', () => {
    const panel = new XRInfoPanel(createFakeCanvas());
    panel.visible = true;
    panel.onClose = jest.fn();
    panel.setContent('Track', []);

    clickRegion(panel, 0);
    expect(panel.onClose).toHaveBeenCalledTimes(1);
  });
});
