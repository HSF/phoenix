import {
  XRCanvasPanel,
  type XRPanelRegion,
} from '../../../../../managers/three-manager/xr/ui/xr-canvas-panel';
import { clickAt, createFakeCanvas, drag } from './fake-canvas';

/** A panel with the regions a test gives it. */
class TestPanel extends XRCanvasPanel {
  public testRegions: XRPanelRegion[] = [];
  public paintCount = 0;

  constructor() {
    super(200, 400, createFakeCanvas());
  }

  public setMaxScroll(maxScroll: number) {
    this.maxScroll = maxScroll;
  }

  public getScrollOffset() {
    return this.scrollOffset;
  }

  protected paint() {
    this.paintCount++;
    this.testRegions.forEach((region) => this.addRegion(region));
  }
}

describe('XRCanvasPanel', () => {
  let panel: TestPanel;

  beforeEach(() => {
    panel = new TestPanel();
  });

  it('should size its mesh to the canvas', () => {
    expect(panel.mesh.scale.x).toBeCloseTo(
      200 / XRCanvasPanel.PIXELS_PER_METRE,
    );
    expect(panel.mesh.scale.y).toBeCloseTo(
      400 / XRCanvasPanel.PIXELS_PER_METRE,
    );
    panel.setDisplayScale(0.5);
    expect(panel.mesh.scale.x).toBeCloseTo(
      100 / XRCanvasPanel.PIXELS_PER_METRE,
    );
  });

  it('should only repaint when something changed', () => {
    expect(panel.update()).toBe(true);
    expect(panel.update()).toBe(false);
    panel.invalidate();
    expect(panel.update()).toBe(true);
    expect(panel.paintCount).toBe(2);
  });

  it('should not repaint while hidden, and repaint when shown again', () => {
    panel.update();
    panel.visible = false;
    panel.invalidate();
    expect(panel.update()).toBe(false);
    panel.visible = true;
    expect(panel.update()).toBe(true);
  });

  it('should click the region which is pressed and released', () => {
    const onClick = jest.fn();
    panel.testRegions = [{ x: 0, y: 0, w: 100, h: 100, onClick }];
    panel.update();

    clickAt(panel, 50, 50);
    expect(onClick).toHaveBeenCalledTimes(1);

    clickAt(panel, 150, 50);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should click the topmost of overlapping regions', () => {
    const below = jest.fn();
    const above = jest.fn();
    panel.testRegions = [
      { x: 0, y: 0, w: 200, h: 100, onClick: below },
      { x: 0, y: 0, w: 50, h: 100, onClick: above },
    ];
    panel.update();

    clickAt(panel, 25, 50);
    expect(above).toHaveBeenCalledTimes(1);
    expect(below).not.toHaveBeenCalled();
  });

  it('should not click when the press is released somewhere else', () => {
    const onClick = jest.fn();
    panel.testRegions = [{ x: 0, y: 0, w: 100, h: 100, onClick }];
    drag(panel, [50, 50], [150, 300]);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('should not click when the pointer leaves during the press', () => {
    const onClick = jest.fn();
    panel.testRegions = [{ x: 0, y: 0, w: 100, h: 100, onClick }];
    panel.update();
    panel.pointerDown(0.25, 0.9);
    panel.pointerLeave();
    panel.pointerUp();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('should report a drag as a fraction of the region', () => {
    const onDrag = jest.fn();
    panel.testRegions = [{ x: 50, y: 100, w: 100, h: 50, onDrag }];
    drag(panel, [75, 125], [500, 125]);

    expect(onDrag).toHaveBeenNthCalledWith(1, 0.25, 0.5, 'start');
    // Past the end of the region is still the end of it
    expect(onDrag).toHaveBeenNthCalledWith(2, 1, 0.5, 'move');
    expect(onDrag).toHaveBeenNthCalledWith(3, 1, 0.5, 'end');
  });

  it('should scroll when dragged, instead of clicking', () => {
    const onClick = jest.fn();
    panel.testRegions = [{ x: 0, y: 0, w: 200, h: 400, onClick }];
    panel.setMaxScroll(300);

    drag(panel, [100, 300], [100, 200]);
    expect(panel.getScrollOffset()).toBe(100);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('should keep the scroll offset within the content', () => {
    panel.setMaxScroll(300);
    panel.scrollBy(1000);
    expect(panel.getScrollOffset()).toBe(300);
    panel.scrollBy(-1000);
    expect(panel.getScrollOffset()).toBe(0);
  });

  it('should repaint when the pointer moves onto another region', () => {
    panel.testRegions = [
      { x: 0, y: 0, w: 100, h: 100 },
      { x: 100, y: 0, w: 100, h: 100 },
    ];
    panel.update();

    panel.pointerMove(0.25, 0.9);
    expect(panel.update()).toBe(true);
    // Moving within the same region changes nothing to draw
    panel.pointerMove(0.3, 0.9);
    expect(panel.update()).toBe(false);
    panel.pointerMove(0.75, 0.9);
    expect(panel.update()).toBe(true);
  });
});
