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
  };

  const getSizeInputs = (): HTMLInputElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('input'));

  beforeEach(async () => {
    mockEventDisplay.makeScreenShot.mockClear();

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

  it('should display the default size that is actually used', () => {
    const [widthInput, heightInput] = getSizeInputs();
    expect(component.width).toBe(3840);
    expect(component.height).toBe(2160);
    expect(widthInput.value).toBe('3840');
    expect(heightInput.value).toBe('2160');
  });

  it('should set Width', () => {
    component.setWidth(20);
    expect(component.width).toBe(20);
  });

  it('should set Height', () => {
    component.setHeight(25);
    expect(component.height).toBe(25);
  });

  it('should parse string values from the inputs into numbers', () => {
    component.setWidth('1920');
    component.setHeight('1080');
    expect(component.width).toBe(1920);
    expect(component.height).toBe(1080);
    expect(component.disabled).toBe(false);
  });

  it('should reject empty, non-positive, fractional and non-numeric sizes', () => {
    for (const badValue of ['', '0', '-100', '12.5', 'abc']) {
      component.setWidth(badValue);
      expect(component.widthInvalid).toBe(true);
      expect(component.disabled).toBe(true);

      component.setWidth('3840');
      expect(component.widthInvalid).toBe(false);
      expect(component.disabled).toBe(false);

      component.setHeight(badValue);
      expect(component.heightInvalid).toBe(true);
      expect(component.disabled).toBe(true);

      component.setHeight('2160');
      expect(component.heightInvalid).toBe(false);
      expect(component.disabled).toBe(false);
    }
  });

  it('should allow sizes larger than the GPU renderbuffer limit', () => {
    component.setWidth('20000');
    component.setHeight('20000');

    expect(component.disabled).toBe(false);

    component.makePicture();
    expect(mockEventDisplay.makeScreenShot).toHaveBeenCalledWith(
      20000,
      20000,
      'Crop',
      { format: 'png', transparentBackground: false },
    );
  });

  it('should not take a picture when the size is invalid', () => {
    component.setHeight('');
    component.makePicture();
    expect(mockEventDisplay.makeScreenShot).not.toHaveBeenCalled();
  });

  it('should call makeScreenShot on eventDisplay', () => {
    component.makePicture();
    expect(mockEventDisplay.makeScreenShot).toHaveBeenCalledWith(
      3840,
      2160,
      'Crop',
      { format: 'png', transparentBackground: false },
    );
  });

  it('should pass format and disable transparency for JPEG', () => {
    component.format = 'webp';
    component.transparentBackground = true;
    component.makePicture();
    expect(mockEventDisplay.makeScreenShot).toHaveBeenLastCalledWith(
      3840,
      2160,
      'Crop',
      { format: 'webp', transparentBackground: true },
    );

    component.format = 'jpeg';
    component.makePicture();
    expect(mockEventDisplay.makeScreenShot).toHaveBeenLastCalledWith(
      3840,
      2160,
      'Crop',
      { format: 'jpeg', transparentBackground: false },
    );
  });

  it('should validate and highlight the changed input', () => {
    const [widthInput, heightInput] = getSizeInputs();

    heightInput.value = '0';
    heightInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.height).toBe(0);
    expect(component.disabled).toBe(true);
    expect(heightInput.classList.contains('badSize')).toBe(true);
    expect(widthInput.classList.contains('badSize')).toBe(false);

    heightInput.value = '2160';
    heightInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.height).toBe(2160);
    expect(component.disabled).toBe(false);
    expect(heightInput.classList.contains('badSize')).toBe(false);

    heightInput.value = '';
    heightInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.heightInvalid).toBe(true);
    expect(component.disabled).toBe(true);
    expect(heightInput.classList.contains('badSize')).toBe(true);
    expect(heightInput.value).toBe('');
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
