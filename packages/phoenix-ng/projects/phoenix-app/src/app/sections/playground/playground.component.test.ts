import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EventDisplayService } from 'phoenix-ui-components';
import { PlaygroundComponent } from './playground.component';
import { AppModule } from '../../app.module';
import { Vector3 } from 'three';
import { of } from 'rxjs/internal/observable/of';

describe('PlaygroundComponent', () => {
  let component: PlaygroundComponent;
  let fixture: ComponentFixture<PlaygroundComponent>;

  const origin = new Vector3(100, 200, 300);

  const mockEventDisplay = {
    init: jest.fn(),
    getSessionManager: jest.fn().mockReturnValue({
      state: { value: { kind: 'idle' }, onUpdate: jest.fn(() => jest.fn()) },
    }),
    getCommandRegistry: jest.fn().mockReturnValue({
      list: jest.fn(() => []),
    }),
    getLoadingManager: jest.fn().mockReturnThis(),
    addProgressListener: jest.fn().mockImplementation(() => {
      component.loadingProgress = 100;
    }),
    addLoadListenerWithCheck: jest.fn().mockImplementation(() => {
      component.loaded = true;
    }),
    getStateManager: jest.fn().mockReturnThis(),
    clippingEnabled: jest.fn().mockReturnThis(),
    startClippingAngle: jest.fn().mockReturnThis(),
    openingClippingAngle: jest.fn().mockReturnThis(),
    listenToLoadedEventsChange: jest.fn(() => jest.fn()),
    listenToDisplayedEventChange: jest.fn(() => jest.fn()),
    getCurrentEventKey: jest.fn(() => null),
    getUIManager: jest.fn().mockReturnThis(),
    getThreeManager: jest.fn().mockReturnThis(),
    getPresetViews: jest.fn().mockReturnThis().mockReturnValue([]),
    getDarkTheme: jest.fn().mockReturnThis(),
    getAutoRotate: jest.fn().mockReturnValue(false),
    setOverlayRenderer: jest.fn().mockReturnThis(),
    allowSelection: jest.fn().mockReturnThis(),
    getInfoLogger: jest.fn().mockReturnThis(),
    getInfoLoggerList: jest.fn().mockReturnThis(),
    originChanged: of(origin),
  };

  const mockStateManager = mockEventDisplay.getStateManager();
  mockStateManager.clippingEnabled.onUpdate = jest.fn(() => jest.fn());
  mockStateManager.startClippingAngle.onUpdate = jest.fn(() => jest.fn());
  mockStateManager.openingClippingAngle.onUpdate = jest.fn(() => jest.fn());

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PlaygroundComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
