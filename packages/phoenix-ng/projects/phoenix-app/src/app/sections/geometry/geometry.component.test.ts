import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  EventDisplayService,
  NotificationService,
} from 'phoenix-ui-components';

import { GeometryComponent } from './geometry.component';

describe('GeometryComponent', () => {
  let component: GeometryComponent;
  let fixture: ComponentFixture<GeometryComponent>;

  const mockEventDisplay = {
    init: jest.fn(),
    buildGeometryFromParameters: jest.fn(),
    getLoadingManager(): any {
      return {
        addProgressListener: jest.fn(),
        addLoadListenerWithCheck: jest.fn().mockReturnThis(),
      };
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(GeometryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    'clipboard',
  );

  afterEach(() => {
    if (originalClipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor);
    } else {
      delete (navigator as any).clipboard;
    }
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should copy code using Clipboard API and notify', async () => {
    const codeEl: HTMLElement =
      fixture.nativeElement.querySelector('#geometryCode');
    codeEl.textContent = 'const x = 1;';

    const writeText = jest.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const notifySpy = jest.spyOn(
      TestBed.inject(NotificationService),
      'success',
    );

    await component.copyCode();
    expect(writeText).toHaveBeenCalledWith('const x = 1;');
    expect(notifySpy).toHaveBeenCalledWith('Code copied to clipboard');
  });

  it('should fall back to execCommand when Clipboard API rejects', async () => {
    const codeEl: HTMLElement =
      fixture.nativeElement.querySelector('#geometryCode');
    codeEl.textContent = 'const y = 2;';

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: jest.fn(() => Promise.reject(new Error('denied'))) },
    });
    const execSpy = jest.fn(() => true);
    document.execCommand = execSpy;
    const appendSpy = jest.spyOn(document.body, 'appendChild');
    const removeSpy = jest.spyOn(document.body, 'removeChild');
    const notifySpy = jest.spyOn(
      TestBed.inject(NotificationService),
      'success',
    );

    await component.copyCode();
    expect(execSpy).toHaveBeenCalledWith('copy');
    expect(appendSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalled();
    expect(notifySpy).toHaveBeenCalledWith('Code copied to clipboard');
  });

  it('should show error notification when fallback copy returns false', async () => {
    const codeEl: HTMLElement =
      fixture.nativeElement.querySelector('#geometryCode');
    codeEl.textContent = 'const z = 3;';

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    document.execCommand = jest.fn(() => false);
    const errorSpy = jest.spyOn(TestBed.inject(NotificationService), 'error');

    await component.copyCode();
    expect(errorSpy).toHaveBeenCalledWith('Failed to copy code');
  });
});
