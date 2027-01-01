import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EtaPhiPanelOverlayComponent } from './eta-phi-panel-overlay.component';
import { EventDisplayService } from '../../../../services/event-display.service';
import { PhoenixUIModule } from '../../../phoenix-ui.module';

describe('EtaPhiPanelOverlayComponent', () => {
  let component: EtaPhiPanelOverlayComponent;
  let fixture: ComponentFixture<EtaPhiPanelOverlayComponent>;

  const mockEventDisplay = {
    listenToDisplayedEventChange: jest.fn((callback) => {
      callback();
      return jest.fn();
    }),
    listenToStateChange: jest.fn((callback) => {
      callback();
      return jest.fn();
    }),
    getCollections: jest.fn().mockReturnValue({
      CaloCells: ['CaloCellsCollection'],
      Tracks: ['TracksCollection'],
      Jets: ['JetsCollection'],
    }),
    getCollection: jest.fn().mockImplementation((name: string) => {
      if (name === 'CaloCellsCollection') {
        return [{ eta: 0.1, phi: 0.2, energy: 5000 }];
      }
      if (name === 'TracksCollection') {
        return [{ eta: 0.5, phi: 0.5, pT: 2000, uuid: 'trk1' }];
      }
      if (name === 'JetsCollection') {
        return [{ eta: -0.2, phi: 1.0, energy: 10000, uuid: 'jet1' }];
      }
      return [];
    }),
    isCollectionVisible: jest.fn().mockReturnValue(true),
    getVisibleItems: jest.fn((_collName: string, items: any[]) => items),
    highlightObject: jest.fn(),
    lookAtObject: jest.fn(),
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
      declarations: [EtaPhiPanelOverlayComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(EtaPhiPanelOverlayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  /** Move or click the mouse over the given eta and phi. */
  const mouseAt = (type: string, eta: number, phi: number) => {
    const canvas = component.canvasRef.nativeElement;
    jest.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: canvas.width,
      height: canvas.height,
    } as DOMRect);
    const { etaRange, phiRange } = (component as any).config;
    const { top, right, bottom, left } = (component as any).MARGIN;
    const plotW = canvas.width - left - right;
    const plotH = canvas.height - top - bottom;
    canvas.dispatchEvent(
      new MouseEvent(type, {
        clientX:
          left + ((eta - etaRange[0]) / (etaRange[1] - etaRange[0])) * plotW,
        clientY:
          top + ((phiRange[1] - phi) / (phiRange[1] - phiRange[0])) * plotH,
      }),
    );
  };

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should listen to state changes on init', () => {
    expect(mockEventDisplay.listenToStateChange).toHaveBeenCalled();
  });

  it('should only collect the data while the panel is open', () => {
    const eventChanged =
      mockEventDisplay.listenToDisplayedEventChange.mock.calls.at(-1)[0];
    const stateChanged =
      mockEventDisplay.listenToStateChange.mock.calls.at(-1)[0];
    mockEventDisplay.getVisibleItems.mockClear();

    eventChanged();
    stateChanged();
    expect(mockEventDisplay.getVisibleItems).not.toHaveBeenCalled();

    component.showPanel = true;
    expect((component as any).markers).toHaveLength(2);

    mockEventDisplay.getVisibleItems.mockClear();
    eventChanged();
    expect(mockEventDisplay.getVisibleItems).toHaveBeenCalled();
  });

  it('should filter markers when a collection is not visible', () => {
    component.showPanel = true;
    mockEventDisplay.isCollectionVisible.mockImplementation(
      (collName: string) => collName !== 'TracksCollection',
    );
    (component as any).rebuildData();
    const trackMarker = (component as any).markers.find(
      (m: any) => m.type === 'track',
    );
    expect(trackMarker).toBeUndefined();
  });

  it('should filter markers when item is hidden by cuts', () => {
    component.showPanel = true;
    mockEventDisplay.isCollectionVisible.mockReturnValue(true);
    mockEventDisplay.getVisibleItems.mockImplementation(
      (_collName: string, items: any[]) =>
        items.filter((item) => item.uuid !== 'trk1'),
    );
    (component as any).rebuildData();
    const trackMarker = (component as any).markers.find(
      (m: any) => m.type === 'track',
    );
    expect(trackMarker).toBeUndefined();
  });

  it('should select the closest object, and a jet only if nothing else is there', () => {
    (component as any).markers = [
      { type: 'jet', label: 'Jet 1', eta: 0, phi: 0, radius: 0.4 },
      { type: 'track', label: 'Track 1', uuid: 'trk1', eta: 0.1, phi: 0 },
      { type: 'track', label: 'Track 2', uuid: 'trk2', eta: 0.2, phi: 0 },
    ];

    mouseAt('mousemove', 0.1, 0);
    expect((component as any).currentTooltip).toBe('Track 1');
    mouseAt('mousemove', 0.2, 0);
    expect((component as any).currentTooltip).toBe('Track 2');
    mouseAt('click', 0.2, 0);
    expect(mockEventDisplay.lookAtObject).toHaveBeenLastCalledWith('trk2');

    mouseAt('mousemove', -0.3, 0);
    expect((component as any).currentTooltip).toBe('Jet 1');
  });

  it('should not hover or select overlays that are turned off', () => {
    (component as any).markers = [
      {
        type: 'jet',
        label: 'Jet 1',
        uuid: 'jet1',
        eta: 0,
        phi: 0,
        radius: 0.4,
      },
    ];
    mockEventDisplay.lookAtObject.mockClear();

    mouseAt('mousemove', 0, 0);
    expect((component as any).currentTooltip).toBe('Jet 1');
    mouseAt('click', 0, 0);
    expect(mockEventDisplay.lookAtObject).toHaveBeenCalledWith('jet1');
    mockEventDisplay.lookAtObject.mockClear();

    component.toggleOverlays();

    mouseAt('mousemove', 0, 0);
    expect((component as any).currentTooltip).toBeNull();
    mouseAt('click', 0, 0);
    expect(mockEventDisplay.lookAtObject).not.toHaveBeenCalled();
  });

  it('should display muon and electron pT from either pT or pt', () => {
    const prevCollections = mockEventDisplay.getCollections();
    const prevGetCollection =
      mockEventDisplay.getCollection.getMockImplementation();
    const prevGetVisibleItems =
      mockEventDisplay.getVisibleItems.getMockImplementation();

    mockEventDisplay.isCollectionVisible.mockReturnValue(true);
    mockEventDisplay.getVisibleItems.mockImplementation(
      (_collName: string, items: any[]) => items,
    );
    mockEventDisplay.getCollections.mockReturnValue({
      Muons: ['Muons_xAOD'],
      Electrons: ['Electrons_xAOD'],
    });
    mockEventDisplay.getCollection.mockImplementation((name: string) => {
      if (name === 'Muons_xAOD') {
        return [
          { eta: 0.1, phi: 0.2, pt: 15147, uuid: 'mu1' },
          { eta: 0.3, phi: 0.4, pT: 25300, uuid: 'mu2' },
          { eta: 0.5, phi: 0.6, uuid: 'mu3' },
        ];
      }
      if (name === 'Electrons_xAOD') {
        return [
          { eta: -0.1, phi: -0.2, pt: 78963, uuid: 'el1' },
          { eta: -0.3, phi: -0.4, pT: 29400, uuid: 'el2' },
          { eta: -0.5, phi: -0.6, uuid: 'el3' },
        ];
      }
      return [];
    });

    try {
      component.showPanel = true;
      (component as any).rebuildData();
      const markers = (component as any).markers;
      expect(markers.map((m: any) => m.label)).toEqual([
        'Muon 1: pT=15 GeV',
        'Muon 2: pT=25 GeV',
        'Muon 3: pT=0 GeV',
        'Electron 1: pT=79 GeV',
        'Electron 2: pT=29 GeV',
        'Electron 3: pT=0 GeV',
      ]);
    } finally {
      mockEventDisplay.getCollections.mockReturnValue(prevCollections);
      if (prevGetCollection) {
        mockEventDisplay.getCollection.mockImplementation(prevGetCollection);
      }
      if (prevGetVisibleItems) {
        mockEventDisplay.getVisibleItems.mockImplementation(
          prevGetVisibleItems,
        );
      }
    }
  });
});
