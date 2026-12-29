import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InfoPanelOverlayComponent } from './info-panel-overlay.component';
import { EventDisplayService } from '../../../../services/event-display.service';
import { NotificationService } from '../../../../services/notification.service';
import { PhoenixUIModule } from '../../../phoenix-ui.module';

describe('InfoPanelOverlayComponent', () => {
  let component: InfoPanelOverlayComponent;
  let fixture: ComponentFixture<InfoPanelOverlayComponent>;

  const mockEventDisplay = {
    getInfoLogger: jest.fn().mockReturnThis(),
    getInfoLoggerList: jest.fn().mockReturnThis(),
    getTimestamps: jest.fn().mockReturnValue([]),
    clear: jest.fn(),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
      declarations: [InfoPanelOverlayComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(InfoPanelOverlayComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call getInfoLoggerList', () => {
    component.ngOnInit();

    expect(
      mockEventDisplay.getInfoLogger().getInfoLoggerList,
    ).toHaveBeenCalled();
    expect(component.actionsList).toBeTruthy();
  });

  it('should clear logs via InfoLogger.clear', () => {
    component.clearLogs();
    expect(mockEventDisplay.clear).toHaveBeenCalledTimes(1);
  });

  it('should copy formatted logs with timestamps to clipboard', async () => {
    const originalClipboard = Object.getOwnPropertyDescriptor(
      navigator,
      'clipboard',
    );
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
      component.actionsList = ['Info: Loaded', 'Warning: Missing'];
      component.timestamps = ['10:00:00', '10:00:05'];
      await component.copyLogs();

      expect(writeText).toHaveBeenCalledWith(
        '[10:00:00] Info: Loaded\n[10:00:05] Warning: Missing',
      );
      expect(notifySpy).toHaveBeenCalledWith('Logs copied to clipboard');
    } finally {
      if (originalClipboard) {
        Object.defineProperty(navigator, 'clipboard', originalClipboard);
      } else {
        delete (navigator as any).clipboard;
      }
    }
  });
});
