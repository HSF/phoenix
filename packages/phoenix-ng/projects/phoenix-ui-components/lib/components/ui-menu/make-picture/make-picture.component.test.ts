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
    checkScreenShotCanvasSize: jest.fn().mockReturnValue(true),
  };

  const getSizeInputs = (): HTMLInputElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('input'));

  beforeEach(async () => {
    mockEventDisplay.makeScreenShot.mockClear();
    mockEventDisplay.checkScreenShotCanvasSize.mockClear();
    mockEventDisplay.checkScreenShotCanvasSize.mockReturnValue(true);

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

  it('should disable picture creation when the renderer does not support the size', () => {
    mockEventDisplay.checkScreenShotCanvasSize.mockReturnValue(false);

    component.setWidth('100000');

    expect(mockEventDisplay.checkScreenShotCanvasSize).toHaveBeenCalledWith(
      100000,
      2160,
      'Crop',
    );
    expect(component.sizeTooLarge).toBe(true);
    expect(component.disabled).toBe(true);
  });

  it('should allow picture creation again after a valid size is entered', () => {
    mockEventDisplay.checkScreenShotCanvasSize
      .mockReturnValueOnce(false)
      .mockReturnValue(true);

    component.setWidth('100000');
    expect(component.disabled).toBe(true);

    component.setWidth('3840');
    expect(component.disabled).toBe(false);

    component.makePicture();
    expect(mockEventDisplay.makeScreenShot).toHaveBeenCalledWith(
      3840,
      2160,
      'Crop',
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
});
