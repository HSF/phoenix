import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OverlayViewWindowComponent } from './overlay-view-window.component';
import { EventDisplayService } from '../../../../services/event-display.service';
import { ElementRef } from '@angular/core';
import { PhoenixUIModule } from '../../../phoenix-ui.module';

describe('OverlayViewWindowComponent', () => {
  let component: OverlayViewWindowComponent;
  let fixture: ComponentFixture<OverlayViewWindowComponent>;

  const mockThreeManager = {
    initOverlayControls: jest.fn(),
    revertMainCamera: jest.fn().mockReturnValue(false),
    revertOverlayCamera: jest.fn().mockReturnValue(true),
    linkOverlayToMain: jest.fn(),
    isOverlayLinked: jest.fn().mockReturnValue(true),
    switchContexts: jest.fn(),
    syncOverlayFromMain: jest.fn(),
  };

  const mockEventDisplay = {
    getUIManager: jest.fn().mockReturnThis(),
    toggleOrthographicView: jest.fn().mockReturnThis(),
    fixOverlayView: jest.fn(),
    setOverlayRenderer: jest.fn(),
    getThreeManager: jest.fn().mockReturnValue(mockThreeManager),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
      declarations: [OverlayViewWindowComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(OverlayViewWindowComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize overlay view window canvas', () => {
    jest.spyOn(component, 'initializeCanvas');

    const mockCanvasElement = new ElementRef(document.createElement('canvas'));
    component.overlayWindow = mockCanvasElement;

    component.ngAfterViewInit();

    expect(component.initializeCanvas).toHaveBeenCalledWith(
      mockCanvasElement.nativeElement,
    );
    expect(mockEventDisplay.setOverlayRenderer).toHaveBeenCalledWith(
      mockCanvasElement.nativeElement,
    );
  });

  it('should switch view of overlay view window', () => {
    expect(component.orthographicView).toBe(false);

    component.switchOverlayView();

    expect(component.orthographicView).toBe(true);
  });

  it('should fix overlay view', () => {
    expect(component.overlayViewFixed).toBe(false);

    component.fixOverlayView();

    expect(component.overlayViewFixed).toBe(true);
  });

  it('should not move or link the camera of a fixed overlay', () => {
    component.fixOverlayView();

    component.LinkOverlayView();
    component.syncOverlayFromMain();
    component.switchContexts();
    component.switchOverlayView();

    expect(component.overlayViewLinked).toBe(false);
    expect(mockThreeManager.linkOverlayToMain).not.toHaveBeenCalled();
    expect(mockThreeManager.syncOverlayFromMain).not.toHaveBeenCalled();
    expect(mockThreeManager.switchContexts).not.toHaveBeenCalled();
    expect(mockThreeManager.revertOverlayCamera).not.toHaveBeenCalled();
  });

  it('should not fix or sync a linked overlay', () => {
    component.LinkOverlayView();

    component.fixOverlayView();
    component.syncOverlayFromMain();

    expect(component.overlayViewLinked).toBe(true);
    expect(component.overlayViewFixed).toBe(false);
    expect(mockEventDisplay.fixOverlayView).not.toHaveBeenCalled();
    expect(mockThreeManager.syncOverlayFromMain).not.toHaveBeenCalled();
  });

  it('should toggle bg transparency', () => {
    expect(component.transparentBody).toBeFalsy();

    component.toggleBgTransparency();

    expect(component.transparentBody).toBeTruthy();
  });
});
