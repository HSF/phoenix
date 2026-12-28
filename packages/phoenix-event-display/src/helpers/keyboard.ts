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
