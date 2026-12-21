import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ThreeManager, UIManager } from 'phoenix-event-display';

import { AutoRotateComponent } from './auto-rotate.component';
import { EventDisplayService } from '../../../services/event-display.service';
import { PhoenixUIModule } from '../../phoenix-ui.module';

describe('AutoRotateComponent', () => {
  let component: AutoRotateComponent;
  let fixture: ComponentFixture<AutoRotateComponent>;
  let three: any;
  let controls: { autoRotate: boolean };
  let ui: UIManager;

  /** Press Shift+R with the focus on the page body, as a user would. */
  const pressShiftR = () =>
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', {
        code: 'KeyR',
        shiftKey: true,
        bubbles: true,
      }),
    );

  const iconIsActive = () =>
    !!fixture.nativeElement.querySelector('svg.active-icon');

  const clickIcon = () => {
    fixture.nativeElement.querySelector('app-menu-toggle').click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    // Real UI manager and keyboard handling, only the orbit controls are stubbed.
    controls = { autoRotate: false };
    three = Object.create(ThreeManager.prototype);
    three.controlsManager = { getMainControls: () => controls };
    three.enableKeyboardControls();
    ui = new UIManager(three);

    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: { getUIManager: () => ui },
        },
      ],
      declarations: [AutoRotateComponent],
    }).compileComponents();
  });

  const createComponent = () => {
    fixture = TestBed.createComponent(AutoRotateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  afterEach(() => {
    document.removeEventListener('keydown', three.keydownHandler);
  });

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  it('should show the state the controls already have', () => {
    controls.autoRotate = true;
    createComponent();

    expect(iconIsActive()).toBe(true);
  });

  it('should toggle auto rotate and the icon on click', () => {
    createComponent();
    expect(iconIsActive()).toBe(false);

    clickIcon();
    expect(controls.autoRotate).toBe(true);
    expect(iconIsActive()).toBe(true);

    clickIcon();
    expect(controls.autoRotate).toBe(false);
    expect(iconIsActive()).toBe(false);
  });

  it('should follow Shift+R', () => {
    createComponent();

    pressShiftR();
    fixture.detectChanges();
    expect(controls.autoRotate).toBe(true);
    expect(iconIsActive()).toBe(true);

    pressShiftR();
    fixture.detectChanges();
    expect(controls.autoRotate).toBe(false);
    expect(iconIsActive()).toBe(false);
  });

  it('should follow auto rotate set from elsewhere', () => {
    createComponent();

    ui.setAutoRotate(true);
    fixture.detectChanges();

    expect(iconIsActive()).toBe(true);
  });

  it('should switch auto rotate off on click after Shift+R switched it on', () => {
    createComponent();
    pressShiftR();
    fixture.detectChanges();
    expect(controls.autoRotate).toBe(true);

    clickIcon();

    // the icon and the rotation change together, not just the icon
    expect(controls.autoRotate).toBe(false);
    expect(iconIsActive()).toBe(false);
  });

  it('should not break before the event display has its controls', () => {
    three.controlsManager = undefined;

    expect(() => createComponent()).not.toThrow();
    expect(iconIsActive()).toBe(false);
  });
});
