import { Camera, Raycaster, Vector2 } from 'three';
import type { XRUIManager } from './xr-ui-manager';

/** ID of the pointer the mouse or the touch screen is to the XR user interface. */
const POINTER_ID = 'dom';

/** Events which are kept from the event display while the pointer is on the user interface. */
const SWALLOWED_EVENTS = [
  'mousedown',
  'mousemove',
  'mouseup',
  'click',
  'dblclick',
  'contextmenu',
  'touchstart',
];

/**
 * Lets the mouse or the touch screen use the XR user interface outside of an
 * XR session, where there is no controller to point with. This is how the XR
 * user interface can be tried out, and developed, without any XR device.
 *
 * While the pointer is on a panel its events do not reach the event display,
 * so that using the menu does not rotate the view or select what is behind.
 */
export class XRUIDomPointer {
  /** Raycaster turning a position on the canvas into a ray. */
  private raycaster = new Raycaster();
  /** Whether the pointer is over a panel. */
  private overUI = false;
  /** Whether a panel is being pressed. */
  private pressed = false;
  /** Time until which clicks are still part of a press on a panel. */
  private swallowClicksUntil = 0;
  /** Whether the listeners are added. */
  private enabled = false;

  /**
   * Create the pointer.
   * @param ui The XR user interface.
   * @param canvas Canvas the event display is rendered on.
   * @param getCamera Function returning the camera the canvas is rendered with.
   */
  constructor(
    private ui: XRUIManager,
    private canvas: HTMLElement,
    private getCamera: () => Camera,
  ) {}

  /** Start listening to the mouse and the touch screen. */
  public enable() {
    if (this.enabled) return;
    this.enabled = true;
    // On the window and capturing, to come before every listener of the
    // event display, whichever element it is on.
    window.addEventListener('pointermove', this.onPointerMove, true);
    window.addEventListener('pointerdown', this.onPointerDown, true);
    window.addEventListener('pointerup', this.onPointerUp, true);
    window.addEventListener('pointercancel', this.onPointerUp, true);
    window.addEventListener('wheel', this.onWheel, {
      capture: true,
      passive: false,
    });
    for (const type of SWALLOWED_EVENTS) {
      window.addEventListener(type, this.swallow, true);
    }
  }

  /** Stop listening to the mouse and the touch screen. */
  public disable() {
    if (!this.enabled) return;
    this.enabled = false;
    window.removeEventListener('pointermove', this.onPointerMove, true);
    window.removeEventListener('pointerdown', this.onPointerDown, true);
    window.removeEventListener('pointerup', this.onPointerUp, true);
    window.removeEventListener('pointercancel', this.onPointerUp, true);
    window.removeEventListener('wheel', this.onWheel, true);
    for (const type of SWALLOWED_EVENTS) {
      window.removeEventListener(type, this.swallow, true);
    }
    this.ui.removePointer(POINTER_ID);
    this.overUI = false;
    this.pressed = false;
  }

  /** Point the ray of the raycaster through the position of an event. */
  private setRay(event: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const position = new Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    const camera = this.getCamera();
    camera.updateMatrixWorld();
    this.raycaster.setFromCamera(position, camera);
  }

  /** Keep an event from the event display. */
  private stop(event: Event) {
    event.stopImmediatePropagation();
    if (event.cancelable) event.preventDefault();
  }

  /** Point at the user interface when the mouse or a finger moves. */
  private onPointerMove = (event: PointerEvent) => {
    if (!this.pressed && event.target !== this.canvas) {
      if (this.overUI) {
        this.ui.removePointer(POINTER_ID);
        this.overUI = false;
      }
      return;
    }
    this.setRay(event);
    this.overUI = this.ui.pointerMove(POINTER_ID, this.raycaster.ray) !== null;
    if (this.overUI || this.pressed) this.stop(event);
  };

  /** Press the user interface. */
  private onPointerDown = (event: PointerEvent) => {
    if (event.target !== this.canvas || event.button !== 0) return;
    this.setRay(event);
    if (!this.ui.pointerDown(POINTER_ID, this.raycaster.ray)) return;
    this.pressed = true;
    this.overUI = true;
    this.stop(event);
  };

  /** Release the press on the user interface. */
  private onPointerUp = (event: PointerEvent) => {
    if (!this.pressed) return;
    this.pressed = false;
    this.ui.pointerUp(POINTER_ID);
    this.stop(event);
    // The click of this press is only sent after the release
    this.swallowClicksUntil = performance.now() + 400;
    // A finger does not hover: once lifted it points at nothing
    if (event.pointerType !== 'mouse') {
      this.ui.removePointer(POINTER_ID);
      this.overUI = false;
    }
  };

  /** Scroll the panel under the mouse with its wheel. */
  private onWheel = (event: WheelEvent) => {
    if (!this.overUI || event.target !== this.canvas) return;
    this.ui.pointerScroll(POINTER_ID, event.deltaY);
    this.stop(event);
  };

  /** Keep an event on the user interface from the event display. */
  private swallow = (event: Event) => {
    const isLateClick =
      (event.type === 'click' || event.type === 'dblclick') &&
      performance.now() < this.swallowClicksUntil;
    if (
      (this.overUI || this.pressed || isLateClick) &&
      event.target === this.canvas
    ) {
      this.stop(event);
    }
  };
}
