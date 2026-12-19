/**
 * @jest-environment jsdom
 */
import { ThreeManager } from '../../../managers/three-manager';
import { UIManager } from '../../../managers/ui-manager';

describe('UIManager theme and auto-rotate state', () => {
  let three: any;
  let controls: { autoRotate: boolean };
  let ui: UIManager;

  /** Press a shortcut with the focus on the page body, as a user would. */
  const pressShift = (code: string) =>
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { code, shiftKey: true, bubbles: true }),
    );

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

    // Real ThreeManager keyboard handling, only the controls are stubbed.
    controls = { autoRotate: false };
    three = Object.create(ThreeManager.prototype);
    three.controlsManager = { getMainControls: () => controls };
    three.setDarkColor = jest.fn();
    three.enableKeyboardControls();

    ui = new UIManager(three);
    ui.enableKeyboardControls();
  });

  afterEach(() => {
    ui.cleanup();
    document.removeEventListener('keydown', three.keydownHandler);
  });

  describe('dark theme', () => {
    it('should report the theme it was last set to', () => {
      ui.setDarkTheme(true);
      expect(ui.getDarkTheme()).toBe(true);

      ui.setDarkTheme(false);
      expect(ui.getDarkTheme()).toBe(false);
    });

    it('should switch the theme back and forth with Shift+T', () => {
      ui.setDarkTheme(false);

      pressShift('KeyT');
      expect(ui.getDarkTheme()).toBe(true);
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
      expect(localStorage.getItem('theme')).toBe('dark');
      expect(three.setDarkColor).toHaveBeenLastCalledWith(true);

      pressShift('KeyT');
      expect(ui.getDarkTheme()).toBe(false);
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
      expect(localStorage.getItem('theme')).toBe('light');
      expect(three.setDarkColor).toHaveBeenLastCalledWith(false);

      pressShift('KeyT');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    it('should toggle relative to a theme set from elsewhere', () => {
      ui.setDarkTheme(false);
      // e.g. the theme icon or a command, not the keyboard
      ui.setDarkTheme(true);

      pressShift('KeyT');

      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });
  });

  describe('auto rotate', () => {
    it('should report the flag that Shift+R toggles', () => {
      expect(ui.getAutoRotate()).toBe(false);

      pressShift('KeyR');
      expect(controls.autoRotate).toBe(true);
      expect(ui.getAutoRotate()).toBe(true);

      pressShift('KeyR');
      expect(ui.getAutoRotate()).toBe(false);
    });

    it('should report what setAutoRotate sets', () => {
      ui.setAutoRotate(true);
      expect(ui.getAutoRotate()).toBe(true);

      ui.setAutoRotate(false);
      expect(ui.getAutoRotate()).toBe(false);
    });

    it('should report off before the controls exist', () => {
      three.controlsManager = undefined;

      expect(ui.getAutoRotate()).toBe(false);
    });
  });
});
