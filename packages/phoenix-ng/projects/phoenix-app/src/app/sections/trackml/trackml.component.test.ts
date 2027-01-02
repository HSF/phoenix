import { ComponentFixture, TestBed, fakeAsync } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TrackmlComponent } from './trackml.component';
import { EventDisplayService } from 'phoenix-ui-components';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { of } from 'rxjs/internal/observable/of';
import { Subject, throwError } from 'rxjs';
import { LoadingManager } from 'phoenix-event-display';
import { AppModule } from '../../app.module';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

describe('TrackmlComponent', () => {
  let component: TrackmlComponent;
  let http: HttpClient;
  let fixture: ComponentFixture<TrackmlComponent>;

  const mockEventDisplay = {
    init: jest.fn(),
    getSessionManager: jest.fn().mockReturnValue({
      state: { value: { kind: 'idle' }, onUpdate: jest.fn(() => jest.fn()) },
    }),
    getCommandRegistry: jest.fn().mockReturnValue({
      list: jest.fn(() => []),
    }),
    getStateManager: jest.fn().mockReturnThis(),
    clippingEnabled: jest.fn().mockReturnThis(),
    startClippingAngle: jest.fn().mockReturnThis(),
    openingClippingAngle: jest.fn().mockReturnThis(),
    loadOBJGeometry: jest.fn(),
    getLoadingManager: jest.fn().mockReturnThis(),
    addLoadableItem: jest.fn(),
    itemLoaded: jest.fn(),
    addProgressListener: jest.fn().mockImplementation(() => {
      component.loadingProgress = 100;
    }),
    addLoadListenerWithCheck: jest.fn().mockImplementation(() => {
      component.loaded = true;
    }),
    listenToLoadedEventsChange: jest.fn(() => jest.fn()),
    listenToDisplayedEventChange: jest.fn(() => jest.fn()),
    getCollections: jest.fn(() => ({})),
    getCurrentEventKey: jest.fn(() => null),
    getUIManager: jest.fn().mockReturnThis(),
    getThreeManager: jest.fn().mockReturnThis(),
    getPresetViews: jest.fn().mockReturnValue([]),
    getDarkTheme: jest.fn().mockReturnThis(),
    getAutoRotate: jest.fn().mockReturnValue(false),
    buildEventDataFromJSON: jest.fn(),
    setOverlayRenderer: jest.fn().mockReturnThis(),
    allowSelection: jest.fn().mockReturnThis(),
    getInfoLogger: jest.fn().mockReturnThis(),
    getInfoLoggerList: jest.fn().mockReturnThis(),
    originChanged: { onUpdate: jest.fn(() => jest.fn()) },
  };

  const mockStateManager = mockEventDisplay.getStateManager();
  mockStateManager.clippingEnabled.onUpdate = jest.fn(() => jest.fn());
  mockStateManager.startClippingAngle.onUpdate = jest.fn(() => jest.fn());
  mockStateManager.openingClippingAngle.onUpdate = jest.fn(() => jest.fn());
  Object.assign(mockStateManager, {
    zClippingEnabled: { onUpdate: jest.fn() },
    zClippingPosition: { onUpdate: jest.fn() },
    zClippingFlipped: { onUpdate: jest.fn() },
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppModule, NoopAnimationsModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
      schemas: [
        NO_ERRORS_SCHEMA, // 🔑 blocks phoenix-ui-components internals
      ],
    }).compileComponents();

    http = TestBed.inject(HttpClient);
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TrackmlComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should process event data', fakeAsync(() => {
    jest.spyOn<any, any>(component, 'loadHits');
    jest.spyOn<any, any>(component, 'loadParticles');
    jest.spyOn<any, any>(component, 'loadTruth');

    jest
      .spyOn<any, any>(component, 'loadTrackMLData')
      .mockImplementation(() => {
        (component as any).loadHits(`hit_id,x,y,z,volume_id,layer_id,module_id
1,-64.4099,-7.1637,-1502.5,7,2,1
2,-55.3361,0.635342,-1502.5,7,2,1`);

        (component as any).loadParticles(`particle_id,vx,vy,vz,px,py,pz,q,nhits
4503668346847232,-0.00928816,0.00986098,-0.0778789,-0.0552689,0.323272,-0.203492,-1,8
4503737066323968,-0.00928816,0.00986098,-0.0778789,-0.948125,0.470892,2.01006,1,11`);

        (component as any)
          .loadTruth(`hit_id,particle_id,tx,ty,tz,tpx,tpy,tpz,weight
1,0,-64.4116,-7.16412,-1502.5,250710,-149908,-956385,0
2,22525763437723648,-55.3385,0.630805,-1502.5,-0.570605,0.0283904,-15.4922,9.86408e-06`);
      });

    component.ngOnInit();

    expect((component as any).loadTrackMLData).toHaveBeenCalled();
    expect((component as any).loadHits).toHaveBeenCalled();
    expect((component as any).loadParticles).toHaveBeenCalled();
    expect((component as any).loadTruth).toHaveBeenCalled();
  }));

  it('should load TrackML data', () => {
    jest.spyOn<any, any>(component, 'loadTrackMLData');
    jest.spyOn(http, 'get').mockReturnValue(
      of(`hit_id,x,y,z,volume_id,layer_id,module_id
1,-64.4099,-7.1637,-1502.5,7,2,1
2,-55.3361,0.635342,-1502.5,7,2,1`),
    );

    component.ngOnInit();

    expect((component as any).loadTrackMLData).toHaveBeenCalled();
  });

  describe('loading screen', () => {
    const loadingManager = new LoadingManager();
    let files: { [file: string]: string };

    const mockDownloads = (
      getFile: (url: string) => any = (url) => of(files[url]),
    ) => jest.spyOn(http, 'get').mockImplementation(getFile as any);

    beforeEach(() => {
      files = {
        [component.hitsFile]: `hit_id,x,y,z,volume_id,layer_id,module_id
1,-64.4099,-7.1637,-1502.5,7,2,1`,
        [component.particlesFile]: `particle_id,vx,vy,vz,px,py,pz,q,nhits
4503668346847232,-0.00928816,0.00986098,-0.0778789,-0.0552689,0.323272,-0.203492,-1,8`,
        [component.truthFile]: `hit_id,particle_id,tx,ty,tz,tpx,tpy,tpz,weight
1,4503668346847232,-64.4116,-7.16412,-1502.5,250710,-149908,-956385,0`,
      };
      loadingManager.reset();
      component.loaded = false;
      mockEventDisplay.getLoadingManager.mockReturnValue(loadingManager);
      mockEventDisplay.buildEventDataFromJSON.mockClear();
    });

    afterEach(() => {
      loadingManager.reset();
      mockEventDisplay.getLoadingManager.mockReturnThis();
      mockEventDisplay.buildEventDataFromJSON.mockReset();
    });

    it('should stay up until the event is built', () => {
      const truth = new Subject<string>();
      mockDownloads((url) =>
        url === component.truthFile ? truth : of(files[url]),
      );

      component.ngOnInit();

      expect(component.loaded).toBe(false);

      truth.next(files[component.truthFile]);
      truth.complete();

      expect(mockEventDisplay.buildEventDataFromJSON).toHaveBeenCalledTimes(1);
      expect(component.loaded).toBe(true);
    });

    it.each(['hitsFile', 'particlesFile', 'truthFile'] as const)(
      'should clear when the %s cannot be downloaded',
      (file) => {
        const consoleError = jest
          .spyOn(console, 'error')
          .mockImplementation(() => {});
        mockDownloads((url) =>
          url === component[file]
            ? throwError(
                () =>
                  new HttpErrorResponse({ url, status: 404, statusText: '' }),
              )
            : of(files[url]),
        );

        component.ngOnInit();

        expect(mockEventDisplay.buildEventDataFromJSON).not.toHaveBeenCalled();
        expect(component.loaded).toBe(true);
        expect(consoleError).toHaveBeenCalledWith(
          'Could not load the TrackML event.',
          expect.any(HttpErrorResponse),
        );
        consoleError.mockRestore();
      },
    );

    it('should clear when the event cannot be built', () => {
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      mockEventDisplay.buildEventDataFromJSON.mockImplementation(() => {
        throw new Error('Invalid event');
      });
      mockDownloads();

      component.ngOnInit();

      expect(component.loaded).toBe(true);
      expect(consoleError).toHaveBeenCalledWith(
        'Could not load the TrackML event.',
        expect.any(Error),
      );
      consoleError.mockRestore();
    });
  });
});
