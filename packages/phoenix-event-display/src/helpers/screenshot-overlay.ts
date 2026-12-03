/** A rectangle on screen or in a picture, in pixels. */
export type PictureRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/**
 * Where the main view ends up in a screenshot. The whole view is drawn into a
 * `viewWidth` x `viewHeight` area, moved left and up by `shiftX` and `shiftY`
 * (when cropping, the parts outside the picture are lost).
 */
export type PictureLayout = {
  viewWidth: number;
  viewHeight: number;
  shiftX: number;
  shiftY: number;
};

/**
 * Computes where the overlay window should be drawn in a screenshot, so that
 * it sits over the same part of the view as it does on screen.
 * The overlay keeps its aspect ratio: if the picture stretches the view, the
 * overlay is scaled by the smaller of the two stretch factors.
 * @param viewRect The main view on screen.
 * @param overlayRect The overlay canvas on screen.
 * @param layout Where the main view ends up in the picture.
 * @returns The rectangle to draw the overlay into, in picture pixels.
 */
export function overlayRectInPicture(
  viewRect: PictureRect,
  overlayRect: PictureRect,
  layout: PictureLayout,
): PictureRect {
  const scaleX = layout.viewWidth / viewRect.width;
  const scaleY = layout.viewHeight / viewRect.height;
  const scale = Math.min(scaleX, scaleY);

  return {
    left: (overlayRect.left - viewRect.left) * scaleX - layout.shiftX,
    top: (overlayRect.top - viewRect.top) * scaleY - layout.shiftY,
    width: overlayRect.width * scale,
    height: overlayRect.height * scale,
  };
}

/**
 * Gets the alpha of a CSS color as returned by `getComputedStyle`.
 * @param color A CSS color such as `rgb(1, 2, 3)` or `rgba(1, 2, 3, 0.5)`.
 * @returns The alpha, from 0 to 1. Colors which can't be parsed count as opaque.
 */
export function cssColorAlpha(color: string): number {
  const value = color.trim().toLowerCase();
  if (value === '' || value === 'transparent' || value === 'none') {
    return 0;
  }
  const match = value.match(/^rgba?\((.*)\)$/);
  if (!match) {
    return 1;
  }
  const parts = match[1].split(/[\s,/]+/).filter((part) => part !== '');
  if (parts.length < 4) {
    return 1;
  }
  const alpha = parts[3].endsWith('%')
    ? parseFloat(parts[3]) / 100
    : parseFloat(parts[3]);
  return Number.isFinite(alpha) ? alpha : 1;
}

/**
 * Collects the background colors the overlay canvas is seen through on screen:
 * its own and those of the elements around it, up to the first opaque one.
 * Only elements which hug the canvas are considered (such as the overlay
 * window's body), so that the page behind the window is not included.
 * @param canvas The overlay canvas.
 * @param tolerance How far, in pixels, an element may reach past the canvas
 * and still count as being around it.
 * @returns The background colors, from the outermost to the canvas's own.
 */
export function overlayBackgroundColors(
  canvas: HTMLElement,
  tolerance: number = 16,
): string[] {
  const canvasRect = canvas.getBoundingClientRect();
  const colors: string[] = [];

  let element: HTMLElement | null = canvas;
  while (element) {
    if (element !== canvas) {
      const rect = element.getBoundingClientRect();
      const hugsCanvas =
        rect.left >= canvasRect.left - tolerance &&
        rect.top >= canvasRect.top - tolerance &&
        rect.right <= canvasRect.right + tolerance &&
        rect.bottom <= canvasRect.bottom + tolerance;
      if (!hugsCanvas) {
        break;
      }
    }

    const color = getComputedStyle(element).backgroundColor;
    const alpha = cssColorAlpha(color);
    if (alpha > 0) {
      colors.unshift(color);
    }
    if (alpha >= 1) {
      break;
    }
    element = element.parentElement;
  }

  return colors;
}
