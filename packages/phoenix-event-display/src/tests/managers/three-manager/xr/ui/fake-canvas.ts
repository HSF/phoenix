/**
 * A stand-in for a canvas, as jsdom has no 2D canvas. Everything drawn on it
 * is ignored and every character of a text is 12 pixels wide.
 * @returns The fake canvas.
 */
export function createFakeCanvas(): HTMLCanvasElement {
  const context = new Proxy({} as { [key: string | symbol]: any }, {
    get: (target, property) => {
      if (property === 'measureText') {
        return (text: string) => ({ width: text.length * 12 });
      }
      return target[property] ?? (() => {});
    },
    set: (target, property, value) => {
      target[property] = value;
      return true;
    },
  });
  return { width: 0, height: 0, getContext: () => context } as any;
}

/**
 * Press and release a panel at a position on its canvas.
 * @param panel The panel.
 * @param x Horizontal position in pixels.
 * @param y Vertical position in pixels.
 */
export function clickAt(panel: any, x: number, y: number) {
  const u = x / panel.canvas.width;
  const v = 1 - y / panel.canvas.height;
  panel.pointerMove(u, v);
  panel.pointerDown(u, v);
  panel.pointerUp();
  panel.update();
}

/**
 * Press and release the middle of an interactive region of a panel.
 * @param panel The panel.
 * @param index Index of the region, in the order the regions are drawn.
 */
export function clickRegion(panel: any, index: number) {
  panel.update();
  const region = panel.regions[index];
  clickAt(panel, region.x + region.w / 2, region.y + region.h / 2);
}

/**
 * Drag on a panel from one position on its canvas to another.
 * @param panel The panel.
 * @param from Position in pixels the drag starts at.
 * @param to Position in pixels the drag ends at.
 */
export function drag(panel: any, from: [number, number], to: [number, number]) {
  const uv = ([x, y]: [number, number]): [number, number] => [
    x / panel.canvas.width,
    1 - y / panel.canvas.height,
  ];
  panel.update();
  panel.pointerDown(...uv(from));
  panel.pointerMove(...uv(to));
  panel.pointerUp();
  panel.update();
}
