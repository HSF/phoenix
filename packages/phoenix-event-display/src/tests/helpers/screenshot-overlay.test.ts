/**
 * @jest-environment jsdom
 */
import {
  cssColorAlpha,
  overlayBackgroundColors,
  overlayRectInPicture,
} from '../../helpers/screenshot-overlay';

/** Gives an element a fixed bounding rectangle, as jsdom has no layout. */
const setRect = (
  element: HTMLElement,
  left: number,
  top: number,
  width: number,
  height: number,
) => {
  element.getBoundingClientRect = () =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
    }) as DOMRect;
};

describe('overlayRectInPicture', () => {
  const viewRect = { left: 0, top: 0, width: 1000, height: 500 };
  const overlayRect = { left: 600, top: 300, width: 200, height: 100 };

  it('should keep the overlay in place when the picture matches the view', () => {
    expect(
      overlayRectInPicture(viewRect, overlayRect, {
        viewWidth: 1000,
        viewHeight: 500,
        shiftX: 0,
        shiftY: 0,
      }),
    ).toEqual(overlayRect);
  });

  it('should scale the overlay with the picture', () => {
    expect(
      overlayRectInPicture(viewRect, overlayRect, {
        viewWidth: 2000,
        viewHeight: 1000,
        shiftX: 0,
        shiftY: 0,
      }),
    ).toEqual({ left: 1200, top: 600, width: 400, height: 200 });
  });

  it('should measure the overlay from the view, not the page', () => {
    expect(
      overlayRectInPicture(
        { left: 100, top: 50, width: 1000, height: 500 },
        { left: 700, top: 350, width: 200, height: 100 },
        { viewWidth: 1000, viewHeight: 500, shiftX: 0, shiftY: 0 },
      ),
    ).toEqual(overlayRect);
  });

  it('should move the overlay with a cropped view', () => {
    // A square 1000x1000 picture of a 2:1 view: the view is drawn 2000x1000
    // and 500px are cropped on each side.
    expect(
      overlayRectInPicture(viewRect, overlayRect, {
        viewWidth: 2000,
        viewHeight: 1000,
        shiftX: 500,
        shiftY: 0,
      }),
    ).toEqual({ left: 700, top: 600, width: 400, height: 200 });
  });

  it('should keep the overlay aspect ratio when the view is stretched', () => {
    // A 1000x1000 picture of a 2:1 view, stretched vertically.
    expect(
      overlayRectInPicture(viewRect, overlayRect, {
        viewWidth: 1000,
        viewHeight: 1000,
        shiftX: 0,
        shiftY: 0,
      }),
    ).toEqual({ left: 600, top: 600, width: 200, height: 100 });
  });
});

describe('cssColorAlpha', () => {
  it.each([
    ['rgb(10, 20, 30)', 1],
    ['rgba(0, 0, 0, 0.1)', 0.1],
    ['rgba(0, 0, 0, 0)', 0],
    ['rgb(0 0 0 / 50%)', 0.5],
    ['transparent', 0],
    ['', 0],
    ['red', 1],
  ])('should read the alpha of %p as %p', (color, alpha) => {
    expect(cssColorAlpha(color)).toBeCloseTo(alpha);
  });
});

describe('overlayBackgroundColors', () => {
  let card: HTMLDivElement;
  let body: HTMLDivElement;
  let wrapper: HTMLDivElement;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    card = document.createElement('div');
    body = document.createElement('div');
    wrapper = document.createElement('div');
    canvas = document.createElement('canvas');
    card.appendChild(body);
    body.appendChild(wrapper);
    wrapper.appendChild(canvas);
    document.body.appendChild(card);

    card.style.backgroundColor = 'rgb(255, 255, 255)';
    body.style.backgroundColor = 'rgb(20, 20, 20)';
    canvas.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';

    // The card has a title bar above the body, the body hugs the canvas.
    setRect(card, 90, 60, 220, 250);
    setRect(body, 100, 100, 200, 200);
    setRect(wrapper, 100, 100, 200, 200);
    setRect(canvas, 100, 100, 200, 200);
  });

  afterEach(() => {
    card.remove();
  });

  it('should stop at the first opaque background around the canvas', () => {
    expect(overlayBackgroundColors(canvas)).toEqual([
      'rgb(20, 20, 20)',
      'rgba(0, 0, 0, 0.1)',
    ]);
  });

  it('should not go past the elements which hug the canvas', () => {
    // With a transparent body, the card is reached next, but it reaches past
    // the canvas (its title bar), so its background is left out.
    body.style.backgroundColor = 'transparent';

    expect(overlayBackgroundColors(canvas)).toEqual(['rgba(0, 0, 0, 0.1)']);
  });
});
