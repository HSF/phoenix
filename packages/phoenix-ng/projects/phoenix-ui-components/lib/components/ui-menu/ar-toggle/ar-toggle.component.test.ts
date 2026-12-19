import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EventDisplayService } from '../../../services/event-display.service';
import { NotificationService } from '../../../services/notification.service';
import { PhoenixUIModule } from '../../phoenix-ui.module';

import { ArToggleComponent } from './ar-toggle.component';

describe('ArToggleComponent', () => {
  let component: ArToggleComponent;
  let fixture: ComponentFixture<ArToggleComponent>;

  const mockEventDisplay = {
    initXR: jest.fn(),
    endXR: jest.fn(),
  };

  const mockNotificationService = {
    error: jest.fn(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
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
      declarations: [ArToggleComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArToggleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle AR from OFF to ON and vice-versa', () => {
    expect(component.arActive).toBeFalsy();

    component.toggleAr(true);
    expect(component.arActive).toBeTruthy();

    component.toggleAr(false);
    expect(component.arActive).toBeFalsy();
  });

  it('should reset AR and show an error if the AR session fails to start', () => {
    mockEventDisplay.initXR.mockImplementationOnce(
      (_type, _onSessionEnded, onSessionError) =>
        onSessionError(new Error('AR session failed')),
    );

    component.toggleAr(true);

    expect(component.arActive).toBe(false);
    expect(mockNotificationService.error).toHaveBeenCalledWith(
      expect.stringContaining('Could not start AR'),
    );
  });
});
