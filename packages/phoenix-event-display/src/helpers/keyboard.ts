/**
 * Check whether a key event belongs to a form control or editable content.
 * @param target The keyboard event target.
 * @returns Whether the browser should handle typing instead of a shortcut.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches('input, textarea, select'))
  );
}

/**
 * Check whether a key event has a modifier which Phoenix shortcuts do not use.
 * Such combinations, like Ctrl+Shift+C, belong to the browser.
 * @param event The keyboard event.
 * @returns Whether the shortcut should be left alone.
 */
export function hasBrowserModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}
