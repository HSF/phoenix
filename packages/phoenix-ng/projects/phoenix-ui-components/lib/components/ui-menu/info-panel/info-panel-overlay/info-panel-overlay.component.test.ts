import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InfoPanelOverlayComponent } from './info-panel-overlay.component';
import { EventDisplayService } from '../../../../services/event-display.service';
import { PhoenixUIModule } from '../../../phoenix-ui.module';

describe('InfoPanelOverlayComponent', () => {
  let component: InfoPanelOverlayComponent;
  let fixture: ComponentFixture<InfoPanelOverlayComponent>;

  const mockLogger = {
    getInfoLoggerList: jest
      .fn()
      .mockReturnValue(['Loaded event 1', 'Track selected', 'Loaded event 2']),
    clear: jest.fn(),
  };

  const mockEventDisplay = {
    getInfoLogger: jest.fn().mockReturnValue(mockLogger),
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

  it('should clear logs on clearLogs', () => {
    component.ngOnInit();
    component.clearLogs();

    expect(mockLogger.clear).toHaveBeenCalled();
  });

  it('should copy logs via Clipboard API and reset copied state', async () => {
    jest.useFakeTimers();
    const writeTextMock = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    component.ngOnInit();
    component.copyLogs();
    await Promise.resolve();

    expect(writeTextMock).toHaveBeenCalledWith(
      'Loaded event 1\nTrack selected\nLoaded event 2',
    );
    expect(component.copied).toBe(true);

    jest.advanceTimersByTime(2000);
    expect(component.copied).toBe(false);
    jest.useRealTimers();
  });

  it('should fall back to execCommand when Clipboard API is unavailable or fails', async () => {
    jest.useFakeTimers();
    const originalExecCommand = (document as any).execCommand;
    const execCommandMock = jest.fn().mockReturnValue(true);
    (document as any).execCommand = execCommandMock;
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: jest.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    });

    try {
      component.ngOnInit();
      component.copyLogs();
      await Promise.resolve();
      await Promise.resolve();

      expect(execCommandMock).toHaveBeenCalledWith('copy');
      expect(component.copied).toBe(true);

      // When fallback also fails, copied stays false
      jest.advanceTimersByTime(2000);
      expect(component.copied).toBe(false);
      execCommandMock.mockReturnValue(false);
      Object.defineProperty(navigator, 'clipboard', {
        value: undefined,
        configurable: true,
      });
      component.copyLogs();
      expect(component.copied).toBe(false);
    } finally {
      (document as any).execCommand = originalExecCommand;
      jest.useRealTimers();
    }
  });

  it('should clear pending copy timeout on destroy', async () => {
    jest.useFakeTimers();
    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: jest.fn().mockResolvedValue(undefined) },
      configurable: true,
    });

    component.ngOnInit();
    component.copyLogs();
    await Promise.resolve();
    component.ngOnDestroy();

    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
    jest.useRealTimers();
  });
});
