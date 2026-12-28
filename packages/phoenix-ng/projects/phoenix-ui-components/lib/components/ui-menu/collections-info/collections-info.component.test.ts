import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentPortal } from '@angular/cdk/portal';
import { Overlay } from '@angular/cdk/overlay';

import { CollectionsInfoComponent } from './collections-info.component';
import { PhoenixUIModule } from '../../phoenix-ui.module';
import { CollectionsInfoOverlayComponent } from './collections-info-overlay/collections-info-overlay.component';
import { EventDisplayService } from '../../../services/event-display.service';

describe('CollectionsInfoComponent', () => {
  let component: CollectionsInfoComponent;
  let fixture: ComponentFixture<CollectionsInfoComponent>;

  const mockOverlay = {
    create: jest.fn().mockReturnThis(),
    attach: jest.fn().mockReturnThis(),
    overlayWindow: jest.fn().mockReturnThis(),
    instance: {
      enableHighlighting: jest.fn(),
    },
    destroy: jest.fn(),
    dispose: jest.fn(),
    position: jest.fn().mockReturnThis(),
    global: jest.fn().mockReturnThis(),
    bottom: jest.fn().mockReturnThis(),
    right: jest.fn().mockReturnThis(),
  };

  let eventChangeCallback: (() => void) | undefined;
  const unsubscribeSpy = jest.fn();
  const mockEventDisplay = {
    getCollections: jest.fn().mockReturnValue({
      Hits: ['hits1', 'hits2'],
      Tracks: ['tracks1'],
    }),
    listenToDisplayedEventChange: jest.fn((cb: () => void) => {
      eventChangeCallback = cb;
      return unsubscribeSpy;
    }),
  };

  beforeEach(() => {
    eventChangeCallback = undefined;
    unsubscribeSpy.mockClear();
    mockEventDisplay.getCollections.mockReturnValue({
      Hits: ['hits1', 'hits2'],
      Tracks: ['tracks1'],
    });
    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: Overlay,
          useValue: mockOverlay,
        },
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CollectionsInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize/create collections info overlay', () => {
    const overlayRef = mockOverlay.create();
    const overlayPortal = new ComponentPortal(CollectionsInfoOverlayComponent);

    mockOverlay.overlayWindow = overlayRef.attach(overlayPortal);

    component.ngOnInit();

    expect(component.overlayWindow).toBeTruthy();

    component.ngOnDestroy();
    expect(component.overlayWindow.destroy).toHaveBeenCalled();
  });

  it('should toggle collections info overlay', () => {
    expect(component.showObjectsInfo).toBe(false);

    component.toggleOverlay();

    expect(component.showObjectsInfo).toBe(true);

    // Expect the overlay window to be visible
    expect(component.overlayWindow.instance.showObjectsInfo).toBe(true);

    expect(
      component.overlayWindow.instance.enableHighlighting,
    ).toHaveBeenCalled();
  });

  it('should compute and update collectionCount on displayed event changes', () => {
    expect(component.collectionCount).toBe(3);

    mockEventDisplay.getCollections.mockReturnValue({
      Jets: ['jets1', 'jets2'],
    });
    eventChangeCallback?.();

    expect(component.collectionCount).toBe(2);

    component.ngOnDestroy();
    expect(unsubscribeSpy).toHaveBeenCalled();
  });
});
