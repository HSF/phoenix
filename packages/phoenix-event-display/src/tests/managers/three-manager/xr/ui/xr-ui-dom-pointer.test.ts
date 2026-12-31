/**
 * @jest-environment jsdom
 */
import { PerspectiveCamera } from 'three';
import { XRUIDomPointer } from '../../../../../managers/three-manager/xr/ui/xr-ui-dom-pointer';
import type { XRUIManager } from '../../../../../managers/three-manager/xr/ui/xr-ui-manager';

describe('XRUIDomPointer', () => {
  const createPointer = (uiOverrides: Record<string, jest.Mock> = {}) => {
    const ui = {
      pointerMove: jest.fn().mockReturnValue({}),
      pointerDown: jest.fn().mockReturnValue(true),
      pointerUp: jest.fn(),
      pointerScroll: jest.fn(),
      removePointer: jest.fn(),
      ...uiOverrides,
    };

    const canvas = document.createElement('canvas');
    canvas.getBoundingClientRect = jest.fn().mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
    });
    document.body.appendChild(canvas);

    const camera = new PerspectiveCamera(60, 2, 0.1, 100);
    camera.position.set(0, 0, 5);
    const pointer = new XRUIDomPointer(
      ui as unknown as XRUIManager,
      canvas,
      () => camera,
    );

    return { ui, canvas, pointer };
  };

  afterEach(() => {
    document.body.innerHTML = '';
    jest.restoreAllMocks();
  });

  const makePointerEvent = (
    type: string,
    opts: {
      button?: number;
      clientX?: number;
      clientY?: number;
      pointerType?: string;
    } = {},
  ) => {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      button: opts.button ?? 0,
      clientX: opts.clientX ?? 100,
      clientY: opts.clientY ?? 50,
    });
    Object.defineProperty(event, 'pointerType', {
      value: opts.pointerType ?? 'mouse',
    });
    return event;
  };

  it('enables and disables idempotently and removes the pointer on disable', () => {
    const { ui, canvas, pointer } = createPointer();

    pointer.disable(); // no-op before enable
    expect(ui.removePointer).not.toHaveBeenCalled();

    pointer.enable();
    pointer.enable(); // idempotent
    canvas.dispatchEvent(makePointerEvent('pointermove'));
    expect(ui.pointerMove).toHaveBeenCalledTimes(1);

    pointer.disable();
    expect(ui.removePointer).toHaveBeenCalledWith('dom');
    canvas.dispatchEvent(makePointerEvent('pointermove'));
    expect(ui.pointerMove).toHaveBeenCalledTimes(1);
  });

  it('swallows pointermove when hitting UI and clears pointer when moving off canvas', () => {
    const { ui, canvas, pointer } = createPointer();
    pointer.enable();

    const moveOnCanvas = makePointerEvent('pointermove');
    canvas.dispatchEvent(moveOnCanvas);
    expect(ui.pointerMove).toHaveBeenCalledWith('dom', expect.any(Object));
    expect(moveOnCanvas.defaultPrevented).toBe(true);

    // Moving to a different element while not pressed clears hover state
    document.body.dispatchEvent(makePointerEvent('pointermove'));
    expect(ui.removePointer).toHaveBeenCalledWith('dom');

    // Moving again on a different element when already off UI is a no-op
    ui.removePointer.mockClear();
    document.body.dispatchEvent(makePointerEvent('pointermove'));
    expect(ui.removePointer).not.toHaveBeenCalled();

    pointer.disable();
  });

  it('does not swallow pointermove when missing UI', () => {
    const { ui, canvas, pointer } = createPointer({
      pointerMove: jest.fn().mockReturnValue(null),
    });
    pointer.enable();

    const moveEvent = makePointerEvent('pointermove');
    canvas.dispatchEvent(moveEvent);

    expect(ui.pointerMove).toHaveBeenCalledTimes(1);
    expect(moveEvent.defaultPrevented).toBe(false);

    pointer.disable();
  });

  it('ignores non-canvas or non-primary pointerdown events and missed hits', () => {
    const { ui, canvas, pointer } = createPointer({
      pointerDown: jest.fn().mockReturnValue(false),
    });
    pointer.enable();

    document.body.dispatchEvent(makePointerEvent('pointerdown'));
    canvas.dispatchEvent(makePointerEvent('pointerdown', { button: 2 }));
    expect(ui.pointerDown).not.toHaveBeenCalled();

    const missEvent = makePointerEvent('pointerdown');
    canvas.dispatchEvent(missEvent);
    expect(ui.pointerDown).toHaveBeenCalledTimes(1);
    expect(missEvent.defaultPrevented).toBe(false);

    pointer.disable();
  });

  it('handles pointerdown, pointerup (mouse vs touch), wheel, and late click swallowing', () => {
    let now = 1000;
    jest.spyOn(performance, 'now').mockImplementation(() => now);
    const { ui, canvas, pointer } = createPointer();
    pointer.enable();

    // Mouse press and release keeps hover state
    const down = makePointerEvent('pointerdown');
    canvas.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    expect(ui.pointerDown).toHaveBeenCalledWith('dom', expect.any(Object));

    const up = makePointerEvent('pointerup', { pointerType: 'mouse' });
    canvas.dispatchEvent(up);
    expect(up.defaultPrevented).toBe(true);
    expect(ui.pointerUp).toHaveBeenCalledWith('dom');
    expect(ui.removePointer).not.toHaveBeenCalled();

    // Wheel scrolls when over UI
    const wheel = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 120,
    });
    canvas.dispatchEvent(wheel);
    expect(ui.pointerScroll).toHaveBeenCalledWith('dom', 120);
    expect(wheel.defaultPrevented).toBe(true);

    // Non-mouse release removes pointer hover state
    canvas.dispatchEvent(makePointerEvent('pointerdown'));
    canvas.dispatchEvent(
      makePointerEvent('pointerup', { pointerType: 'touch' }),
    );
    expect(ui.removePointer).toHaveBeenCalledWith('dom');

    // Late click within 400ms is swallowed even though overUI is false
    now = 1200;
    const lateClick = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    });
    canvas.dispatchEvent(lateClick);
    expect(lateClick.defaultPrevented).toBe(true);

    // After 400ms, click is no longer swallowed
    now = 1500;
    const normalClick = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    });
    canvas.dispatchEvent(normalClick);
    expect(normalClick.defaultPrevented).toBe(false);

    // pointerup when not pressed is a no-op
    ui.pointerUp.mockClear();
    canvas.dispatchEvent(makePointerEvent('pointerup'));
    expect(ui.pointerUp).not.toHaveBeenCalled();

    pointer.disable();
  });
});
