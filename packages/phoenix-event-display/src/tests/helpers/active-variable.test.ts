import { ActiveVariable } from '../../../src/helpers/active-variable';

describe('ActiveVariable', () => {
  let activeVariable: ActiveVariable<number>;

  beforeEach(() => {
    activeVariable = new ActiveVariable();
  });

  afterEach(() => {
    activeVariable = undefined;
  });

  it('should exist', () => {
    expect(activeVariable.value).toBeUndefined();
  });

  it('should update the value of variable', () => {
    activeVariable.update(1);
    expect(activeVariable.value).toBe(1);
  });

  it('should call a function on updating the value of variable', () => {
    const callback = jest.fn();
    activeVariable.onUpdate(callback);
    activeVariable.update(1);
    expect(callback).toHaveBeenCalledWith(1);
  });

  it('should call multiple callbacks', () => {
    const callback1 = jest.fn();
    const callback2 = jest.fn();
    activeVariable.onUpdate(callback1);
    activeVariable.onUpdate(callback2);
    activeVariable.update(1);
    expect(callback1).toHaveBeenCalledWith(1);
    expect(callback2).toHaveBeenCalledWith(1);
    expect(callback1).toHaveBeenCalledTimes(1);
  });

  it('keeps notifying listeners when a callback unsubscribes itself', () => {
    const calls: string[] = [];
    const unsubscribe = activeVariable.onUpdate((value) => {
      calls.push(`A${value}`);
      unsubscribe();
    });
    activeVariable.onUpdate((value) => calls.push(`B${value}`));

    activeVariable.update(1);
    activeVariable.update(2);

    expect(calls).toEqual(['A1', 'B1', 'B2']);
  });

  it('skips a cancelled listener and defers its replacement until the next update', () => {
    const original = jest.fn();
    const replacement = jest.fn();
    activeVariable.onUpdate((value) => {
      if (value === 1) {
        unsubscribe();
        activeVariable.onUpdate(replacement);
      }
    });
    const unsubscribe = activeVariable.onUpdate(original);

    activeVariable.update(1);
    activeVariable.update(2);

    expect(original).not.toHaveBeenCalled();
    expect(replacement.mock.calls).toEqual([[2]]);
  });

  it('keeps separate subscriptions to the same callback independent', () => {
    const callback = jest.fn();
    const unsubscribe = activeVariable.onUpdate(callback);
    activeVariable.onUpdate(callback);

    activeVariable.update(1);
    unsubscribe();
    unsubscribe();
    activeVariable.update(2);

    expect(callback.mock.calls).toEqual([[1], [1], [2]]);
  });
});
