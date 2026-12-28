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

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should copy code using Clipboard API and notify', async () => {
    const codeEl = document.createElement('div');
    codeEl.id = 'geometryCode';
    codeEl.textContent = 'const x = 1;';
    document.body.appendChild(codeEl);

    const writeText = jest.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const notifySpy = jest.spyOn(
      TestBed.inject(NotificationService),
      'success',
    );

    try {
      await component.copyCode();
      expect(writeText).toHaveBeenCalledWith('const x = 1;');
      expect(notifySpy).toHaveBeenCalledWith('Code copied to clipboard');
    } finally {
      document.body.removeChild(codeEl);
    }
  });

  it('should fall back to execCommand when Clipboard API is unavailable', async () => {
    const codeEl = document.createElement('div');
    codeEl.id = 'geometryCode';
    codeEl.textContent = 'const y = 2;';
    document.body.appendChild(codeEl);

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    const execSpy = jest.fn(() => true);
    document.execCommand = execSpy;
    const appendSpy = jest.spyOn(document.body, 'appendChild');
    const removeSpy = jest.spyOn(document.body, 'removeChild');
    const notifySpy = jest.spyOn(
      TestBed.inject(NotificationService),
      'success',
    );

    try {
      await component.copyCode();
      expect(execSpy).toHaveBeenCalledWith('copy');
      expect(appendSpy).toHaveBeenCalled();
      expect(removeSpy).toHaveBeenCalled();
      expect(notifySpy).toHaveBeenCalledWith('Code copied to clipboard');
    } finally {
      document.body.removeChild(codeEl);
    }
  });
});
