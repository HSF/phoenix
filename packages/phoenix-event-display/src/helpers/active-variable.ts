/** Callback function type. */
export type CallbackFunction<T = any> = (updatedValue: T) => void;

/**
 * An active variable whose value can be changed and the change can be observed.
 */
export class ActiveVariable<T = any> {
  /**
   * Create the observable active variable.
   * @param value Initial value.
   */
  constructor(public value?: T) {}

  /**
   * Callbacks to call on update.
   */
  private callbacks: CallbackFunction<T>[] = [];

  /**
   * Update the value of variable.
   * @param updatedValue New updated value.
   */
  public update(updatedValue: T) {
    this.value = updatedValue;
    // Unsubscribing during notification must not shift the remaining listeners.
    this.callbacks.slice().forEach((callback) => callback(updatedValue));
  }

  /**
   * Call a function on updating the value of variable.
   * @param callback Callback to call with updated value when the variable is updated.
   * @returns Unsubscribe function to remove the callback.
   */
  public onUpdate(callback: CallbackFunction<T>): () => void {
    // A listener can be cancelled while it is still in the current snapshot.
    let active = true;
    const listener = (value: T) => {
      if (active) callback(value);
    };
    this.callbacks.push(listener);
    return () => {
      const index = this.callbacks.indexOf(listener);
      if (index > -1) {
        active = false;
        this.callbacks.splice(index, 1);
      }
    };
  }
}
