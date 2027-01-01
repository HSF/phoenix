import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CMSComponent } from './cms.component';
import { EventDisplayService } from 'phoenix-ui-components';
import { CMSLoader, LOAD_ERROR_EVENT } from 'phoenix-event-display';

describe('CMSComponent event data errors', () => {
  let eventDisplay: any;
  let onError: (error: Error) => void;

  beforeEach(() => {
    eventDisplay = {
      init: jest.fn(),
      loadRootJSONGeometry: jest.fn(),
      emit: jest.fn(),
      getInfoLogger: jest.fn().mockReturnValue({ add: jest.fn() }),
      getLoadingManager: jest.fn().mockReturnValue({
        addProgressListener: jest.fn(),
        addLoadListenerWithCheck: jest.fn(),
      }),
    };
    jest
      .spyOn(CMSLoader.prototype, 'readIgArchive')
      .mockImplementation((_file, _onFileRead, _eventPath, onReadError) => {
        onError = onReadError;
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should emit a load error when the .ig archive cannot be read', () => {
    const component = new CMSComponent(eventDisplay);
    component.ngOnInit();

    onError(new Error('HTTP error! status: 404'));

    expect(eventDisplay.emit).toHaveBeenCalledWith(LOAD_ERROR_EVENT, {
      source: 'event',
      url: 'assets/files/cms/Hto4l_120-130GeV.ig',
      reason: 'HTTP error! status: 404',
    });
  });

  it('should not emit a load error after the page is left', () => {
    const component = new CMSComponent(eventDisplay);
    component.ngOnInit();
    component.ngOnDestroy();

    onError(new Error('HTTP error! status: 404'));

    expect(eventDisplay.emit).not.toHaveBeenCalled();
  });
});

describe.skip('CMSComponent', () => {
  let component: CMSComponent;
  let fixture: ComponentFixture<CMSComponent>;

  const mockJSROOT = {
    NewHttpRequest: jest.fn(),
  };

  mockJSROOT.NewHttpRequest.mockImplementation(() => ({
    send: jest.fn(),
  }));

  const mockEventDisplay = {
    init: jest.fn(),
    loadRootJSONGeometry: jest.fn(),
    parsePhoenixEvents: jest.fn(),
    loadingManager: jest.fn().mockReturnThis(),
    itemLoaded: jest.fn().mockReturnThis(),
    getLoadingManager: jest.fn().mockReturnThis(),
  };

  const mockCMSLoader = {};

  beforeAll(() => {
    window.fetch = jest.fn();
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CMSLoader,
          useValue: mockCMSLoader,
        },
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    });
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CMSComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Test if three.js is initialized
  it('should initialize three.js canvas', () => {
    jest.spyOn(mockEventDisplay, 'parsePhoenixEvents');
    component.ngOnInit();
    expect(document.getElementById('three-canvas')).toBeTruthy();
  });
});
