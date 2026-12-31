/**
 * @jest-environment jsdom
 */
import { Vector3 } from 'three';
import { InfoLogger } from '../../../helpers/info-logger';
import { ThreeManager } from '../../../managers/three-manager/index';

jest.mock('../../../managers/three-manager/renderer-manager');

/**
 * These exercise the window-listener bookkeeping of `shiftCartesianGrid`
 * directly, so they do not need a WebGL context.
 */
describe('ThreeManager grid shifting listeners', () => {
  let three: any;
  let listeners: { type: string; callback: any }[];
  let origAdd: any;
  let origRemove: any;

  /** Number of listeners currently registered for a given event type. */
  const countFor = (type: string) =>
    listeners.filter((l) => l.type === type).length;

  beforeEach(() => {
    listeners = [];
    origAdd = window.addEventListener;
    origRemove = window.removeEventListener;
    window.addEventListener = jest.fn((type: string, callback: any) => {
      listeners.push({ type, callback });
    }) as any;
    window.removeEventListener = jest.fn((type: string, callback: any) => {
      const index = listeners.findIndex(
        (l) => l.type === type && l.callback === callback,
      );
      if (index >= 0) listeners.splice(index, 1);
    }) as any;

    three = new ThreeManager(new InfoLogger());
    // The renderer manager is mocked, so give it a renderer for `cleanup` to
    // stop the animation loop on.
    three.rendererManager.getMainRenderer = jest
      .fn()
      .mockReturnValue({ setAnimationLoop: jest.fn() });
    three.filterRayIntersect = jest.fn();
  });

  afterEach(() => {
    window.addEventListener = origAdd;
    window.removeEventListener = origRemove;
  });

  it('notifies origin listeners only while subscribed', () => {
    const point = new Vector3(1, 2, 3);
    three.getMainIntersect = jest.fn().mockReturnValue({ point });
    const onOrigin = jest.fn();
    const unsubscribe = three.originChanged.onUpdate(onOrigin);
    three.shiftCartesianGrid();
    const click = listeners.find((l) => l.type === 'click');
    click?.callback(new MouseEvent('click'));
    expect(onOrigin).toHaveBeenCalledWith(point);
    unsubscribe();
    click?.callback(new MouseEvent('click'));
    expect(onOrigin).toHaveBeenCalledTimes(1);
  });

  it('should not stack up listeners over repeated shifts', () => {
    three.shiftCartesianGrid();
    three.shiftCartesianGrid();
    three.shiftCartesianGrid();

    expect(countFor('contextmenu')).toBe(1);
    expect(countFor('click')).toBe(1);
  });

  it('should end an active shift before starting another one', () => {
    const onStop = jest.fn();
    const unsubscribe = three.stopShifting.onUpdate(onStop);
    // A shift outlives the dialog that started it, so the next shift may come
    // from a new dialog. Emitting `stopShifting` lets the earlier dialog's
    // subscriptions unsubscribe instead of leaking.
    three.shiftCartesianGrid();
    expect(onStop).not.toHaveBeenCalled();

    three.shiftCartesianGrid();

    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onStop).toHaveBeenCalledWith(true);
    unsubscribe();
    three.shiftCartesianGrid();
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(three.shiftGrid).toBe(true);
    expect(countFor('contextmenu')).toBe(1);
    expect(countFor('click')).toBe(1);
  });

  it('should remove both listeners when shifting is stopped by right click', () => {
    three.shiftCartesianGrid();
    const onStop = jest.fn();
    three.stopShifting.onUpdate(onStop);
    const stopShifting = listeners.find((l) => l.type === 'contextmenu');
    stopShifting?.callback(new MouseEvent('contextmenu'));

    expect(onStop).toHaveBeenCalledWith(true);
    expect(three.shiftGrid).toBe(false);
    expect(countFor('contextmenu')).toBe(0);
    expect(countFor('click')).toBe(0);
  });

  it('should remove the listeners it added on cleanup', () => {
    three.shiftCartesianGrid();
    const onStop = jest.fn();
    three.stopShifting.onUpdate(onStop);
    three.cleanup();
    expect(onStop).toHaveBeenCalledWith(true);

    expect(countFor('contextmenu')).toBe(0);
    expect(countFor('click')).toBe(0);
  });
});
