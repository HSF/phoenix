import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AtlasMasterclassComponent } from './atlas-masterclass.component';
import {
  CommandPaletteComponent,
  CommandPaletteToggleComponent,
  EventDisplayService,
  NaturalLanguageService,
  NotificationService,
  UiMenuComponent,
  UiMenuWrapperComponent,
  defaultUIMenuConfig,
  type UIMenuConfig,
} from 'phoenix-ui-components';

describe('AtlasMasterclassComponent', () => {
  let component: AtlasMasterclassComponent;
  let fixture: ComponentFixture<AtlasMasterclassComponent>;

  const mockEventDisplay = {
    init: jest.fn(),
    loadGLTFGeometry: jest.fn(),
    getLoadingManager: jest.fn().mockReturnThis(),
    addProgressListener: jest.fn().mockImplementation(() => {
      component.loadingProgress = 100;
    }),
    addLoadListenerWithCheck: jest.fn().mockImplementation(() => {
      component.loaded = true;
    }),
    getURLOptionsManager: jest.fn().mockReturnThis(),
    getURLOptions: jest.fn().mockReturnThis(),
    get: jest.fn().mockReturnThis(),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    });
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasMasterclassComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should hide VR, AR and animation toggles', () => {
    expect(component.uiConfig.showVRToggle).toBe(false);
    expect(component.uiConfig.showARToggle).toBe(false);
    expect(component.uiConfig.showAnimateCamera).toBe(false);
    expect(component.uiConfig.showAnimateEvent).toBe(false);
  });

  it('should enable the masterclass panel', () => {
    expect(component.uiConfig.showMasterclassPanel).toBe(true);
  });

  it('should enable the histogram panel', () => {
    expect(component.uiConfig.showHistogramPanel).toBe(true);
  });

  it('should use the ATLAS masterclass config', () => {
    expect(component.masterclassConfig.title).toContain('Masterclass');
    expect(component.masterclassConfig.particleTags.length).toBeGreaterThan(0);
  });

  it('should show 0 to 200 GeV in the histogram', () => {
    // Wide enough for J/psi, Z and Higgs candidates
    expect(component.histogramConfig.xmin).toBe(0);
    expect(component.histogramConfig.xmax).toBe(200);
  });

  it('should turn the command palette off for students', () => {
    expect(component.uiConfig.showCommandPalette).toBe(false);
  });
});

/**
 * Renders the real toolbar chain (ui-menu, wrapper, palette button, palette)
 * with the page's own uiConfig, so the check covers the button AND the global
 * Ctrl/Cmd+K listener, not just the flag value.
 */
describe('AtlasMasterclassComponent toolbar palette wiring', () => {
  function ctrlK(key: 'ctrlKey' | 'metaKey'): KeyboardEvent {
    return new KeyboardEvent('keydown', {
      key: 'k',
      [key]: true,
      bubbles: true,
      cancelable: true,
    });
  }

  function mountToolbar(uiConfig: UIMenuConfig) {
    TestBed.configureTestingModule({
      declarations: [
        UiMenuComponent,
        UiMenuWrapperComponent,
        CommandPaletteToggleComponent,
        CommandPaletteComponent,
      ],
      schemas: [NO_ERRORS_SCHEMA],
      imports: [CommonModule, FormsModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: { getCommandRegistry: () => ({ list: () => [] }) },
        },
        { provide: NotificationService, useValue: {} },
        { provide: NaturalLanguageService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(UiMenuComponent);
    fixture.componentInstance.uiConfig = uiConfig;
    fixture.detectChanges();
    return fixture;
  }

  function pageUiConfig(): UIMenuConfig {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: EventDisplayService,
          useValue: {
            init: jest.fn(),
            loadGLTFGeometry: jest.fn(),
            getLoadingManager: jest.fn().mockReturnThis(),
            addProgressListener: jest.fn(),
            addLoadListenerWithCheck: jest.fn(),
          },
        },
      ],
    });
    const page = TestBed.createComponent(AtlasMasterclassComponent);
    const config = page.componentInstance.uiConfig;
    page.destroy();
    TestBed.resetTestingModule();
    return config;
  }

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('shows no palette button and ignores Ctrl+K and Cmd+K on the page config', () => {
    const fixture = mountToolbar(pageUiConfig());
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('app-command-palette-toggle')).toBeNull();
    expect(root.querySelector('app-command-palette')).toBeNull();

    for (const key of ['ctrlKey', 'metaKey'] as const) {
      const event = ctrlK(key);
      document.dispatchEvent(event);
      fixture.detectChanges();
      expect(event.defaultPrevented).toBe(false);
      expect(root.querySelector('.cmdp-panel')).toBeNull();
    }
    fixture.destroy();
  });

  it('control: the default config shows the button and Ctrl+K opens the palette', () => {
    const fixture = mountToolbar({ ...defaultUIMenuConfig });
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('app-command-palette-toggle')).not.toBeNull();

    const event = ctrlK('ctrlKey');
    document.dispatchEvent(event);
    fixture.detectChanges();
    expect(event.defaultPrevented).toBe(true);
    expect(root.querySelector('.cmdp-panel')).not.toBeNull();
    fixture.destroy();
  });
});
