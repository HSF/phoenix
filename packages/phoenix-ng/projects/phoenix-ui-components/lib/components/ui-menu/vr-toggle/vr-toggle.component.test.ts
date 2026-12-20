import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VrToggleComponent } from './vr-toggle.component';
import { EventDisplayService } from '../../../services/event-display.service';
import { NotificationService } from '../../../services/notification.service';
import { PhoenixUIModule } from '../../phoenix-ui.module';

describe('VrToggleComponent', () => {
  let component: VrToggleComponent;
  let fixture: ComponentFixture<VrToggleComponent>;

  const mockEventDisplay = {
    initXR: jest.fn(),
    endXR: jest.fn(),
  };

  const mockNotificationService = {
    error: jest.fn(),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
      ],
      declarations: [VrToggleComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(VrToggleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle VR', () => {
    component.toggleVr();

    expect(component.vrActive).toBe(true);
    expect(mockEventDisplay.initXR).toHaveBeenCalled();

    component.toggleVr();

    expect(component.vrActive).toBe(false);
    expect(mockEventDisplay.endXR).toHaveBeenCalled();
  });

  it('should reset VR and show an error if the VR session fails to start', () => {
    mockEventDisplay.initXR.mockImplementationOnce(
      (_type, _onSessionEnded, onSessionError) =>
        onSessionError(new Error('VR session failed')),
    );

    component.toggleVr();

    expect(component.vrActive).toBe(false);
    expect(mockNotificationService.error).toHaveBeenCalledWith(
      expect.stringContaining('Could not start VR'),
    );
  });
});
