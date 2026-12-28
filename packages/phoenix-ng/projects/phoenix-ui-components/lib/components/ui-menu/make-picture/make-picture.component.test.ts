import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { EventDisplayService } from '../../../services/event-display.service';

import { MakePictureComponent } from './make-picture.component';

describe('MakePictureComponent', () => {
  let component: MakePictureComponent;
  let fixture: ComponentFixture<MakePictureComponent>;

  const mockEventDisplay = {
    makeScreenShot: jest.fn(),
    getThreeManager: jest.fn().mockReturnThis(),
    checkScreenShotCanvasSize: jest.fn().mockResolvedValue(true),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MakePictureComponent],
      imports: [CommonModule], // Explicitly import base module; add others (e.g., FormsModule) if component uses them
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MakePictureComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.ngOnInit();
  });

  afterEach(() => {
    document.body.classList.remove('ss-mode');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should set Width', () => {
    component.setWidth(20);
    expect(component.width).toBe(20);
  });

  it('should set Height', () => {
    component.setHeight(25);
    expect(component.height).toBe(25);
  });

  it('should call makeScreenShot on eventDisplay', () => {
    component.makePicture();
    expect(mockEventDisplay.makeScreenShot).toHaveBeenCalled();
  });

  it('should toggle screenshot mode', () => {
    component.toggleSSMode();
    expect(component.ssMode).toBe(true);
    expect(document.body.classList.contains('ss-mode')).toBe(true);
    component.toggleSSMode();
    expect(component.ssMode).toBe(false);
  });

  describe('when fullscreen does not start', () => {
    beforeEach(() => jest.useFakeTimers());

    afterEach(() => {
      jest.useRealTimers();
      delete (document.documentElement as any).requestFullscreen;
    });

    /** Turn screenshot mode on, then tap once the listeners are attached. */
    const enterAndTap = async () => {
      component.toggleSSMode();
      await Promise.resolve();
      jest.runAllTimers();
      document.dispatchEvent(new Event('click'));
    };

    it('leaves screenshot mode on a tap if the API is missing', async () => {
      (document.documentElement as any).requestFullscreen = undefined;

      await enterAndTap();

      expect(component.ssMode).toBe(false);
      expect(document.body.classList.contains('ss-mode')).toBe(false);
    });

    it('leaves screenshot mode on a tap if the request is refused', async () => {
      document.documentElement.requestFullscreen = jest.fn(() =>
        Promise.reject(new TypeError('Fullscreen request denied')),
      );

      await enterAndTap();

      expect(component.ssMode).toBe(false);
      expect(document.body.classList.contains('ss-mode')).toBe(false);
    });

    it('stays in screenshot mode on a tap while the request is pending', async () => {
      document.documentElement.requestFullscreen = jest.fn(
        () => new Promise<void>(() => {}),
      );

      await enterAndTap();

      expect(component.ssMode).toBe(true);
    });
  });

  it('should cancel pending listener attachment when toggled off before timeout fires', () => {
    jest.useFakeTimers();
    const exitFullscreen = jest.fn();
    Object.defineProperty(document, 'exitFullscreen', {
      configurable: true,
      value: exitFullscreen,
    });

    try {
      component.toggleSSMode();
      component.toggleSSMode();
      const toggleSpy = jest.spyOn(component, 'toggleSSMode');
      jest.runAllTimers();

      document.dispatchEvent(new Event('click'));
      expect(exitFullscreen).not.toHaveBeenCalled();
      expect(toggleSpy).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });
});
