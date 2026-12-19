import { AfterViewInit, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ThreeManager, UIManager } from 'phoenix-event-display';

import { DarkThemeComponent } from './dark-theme.component';
import { EventDisplayService } from '../../../services/event-display.service';
import { PhoenixUIModule } from '../../phoenix-ui.module';

/** Like the home page, which detects the theme after its view is checked. */
@Component({
  standalone: false,
  template: '<app-dark-theme></app-dark-theme>',
})
class LateThemeHostComponent implements AfterViewInit {
  constructor(private eventDisplay: EventDisplayService) {}

  ngAfterViewInit() {
    this.eventDisplay.getUIManager().setDarkTheme(true);
  }
}

describe('DarkThemeComponent', () => {
  let component: DarkThemeComponent;
  let fixture: ComponentFixture<DarkThemeComponent>;
  let three: any;
  let ui: UIManager;

  /** Press Shift+T with the focus on the page body, as a user would. */
  const pressShiftT = () =>
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', {
        code: 'KeyT',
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

  const currentTheme = () =>
    document.documentElement.getAttribute('data-theme');

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

    // Real UI manager and keyboard handling, only the renderer is stubbed.
    three = Object.create(ThreeManager.prototype);
    three.setDarkColor = jest.fn();
    ui = new UIManager(three);
    ui.setDarkTheme(false);
    ui.enableKeyboardControls();

    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: { getUIManager: () => ui },
        },
      ],
      declarations: [DarkThemeComponent, LateThemeHostComponent],
    }).compileComponents();
  });

  const createComponent = () => {
    fixture = TestBed.createComponent(DarkThemeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  afterEach(() => {
    ui.cleanup();
  });

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  it('should show the theme the UI manager already has', () => {
    ui.setDarkTheme(true);
    createComponent();

    expect(iconIsActive()).toBe(true);
  });

  it('should switch the theme and the icon on click', () => {
    createComponent();

    clickIcon();
    expect(currentTheme()).toBe('dark');
    expect(iconIsActive()).toBe(true);

    clickIcon();
    expect(currentTheme()).toBe('light');
    expect(iconIsActive()).toBe(false);
  });

  it('should follow Shift+T', () => {
    createComponent();

    pressShiftT();
    fixture.detectChanges();
    expect(currentTheme()).toBe('dark');
    expect(iconIsActive()).toBe(true);

    pressShiftT();
    fixture.detectChanges();
    expect(currentTheme()).toBe('light');
    expect(iconIsActive()).toBe(false);
  });

  it('should follow a theme set from elsewhere', () => {
    createComponent();

    ui.setDarkTheme(true);
    fixture.detectChanges();

    expect(iconIsActive()).toBe(true);
  });

  it('should change the theme on click after Shift+T did', () => {
    createComponent();
    pressShiftT();
    fixture.detectChanges();
    expect(currentTheme()).toBe('dark');

    clickIcon();

    // the icon and the theme change together, not just the icon
    expect(currentTheme()).toBe('light');
    expect(iconIsActive()).toBe(false);
  });

  it('should pick up a theme that is detected after its first check', () => {
    const hostFixture = TestBed.createComponent(LateThemeHostComponent);

    expect(() => hostFixture.detectChanges()).not.toThrow();
    hostFixture.detectChanges();

    expect(
      hostFixture.nativeElement.querySelector('svg.active-icon'),
    ).not.toBeNull();
  });
});
