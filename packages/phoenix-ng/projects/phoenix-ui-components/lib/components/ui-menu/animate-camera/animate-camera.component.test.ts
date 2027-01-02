import { ComponentFixture, TestBed } from '@angular/core/testing';

jest.mock('recordrtc', () => {
  const RecordRTCMock: any = jest.fn().mockImplementation(() => ({
    startRecording: jest.fn(),
    stopRecording: jest.fn((cb: () => void) => cb()),
    getBlob: jest.fn(),
  }));
  RecordRTCMock.invokeSaveAsDialog = jest.fn();
  return { __esModule: true, default: RecordRTCMock };
});

import { AnimateCameraComponent } from './animate-camera.component';
import { EventDisplayService } from '../../../services/event-display.service';
import { PhoenixUIModule } from '../../phoenix-ui.module';
import { MatDialog } from '@angular/material/dialog';
import { Group, Mesh, MeshPhongMaterial } from 'three';

describe('AnimateCameraComponent', () => {
  let component: AnimateCameraComponent;
  let fixture: ComponentFixture<AnimateCameraComponent>;

  const mockEventDisplay = {
    animateThroughEvent: jest.fn(),
    getThreeManager: jest.fn().mockReturnThis(),
    getSceneManager: jest.fn().mockReturnThis(),
    animatePreset: jest.fn(),
  };

  const mockScene = mockEventDisplay.getSceneManager();
  mockScene.getObjectByName = jest.fn();
  mockScene.setGeometryOpacity = jest.fn();

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      declarations: [AnimateCameraComponent],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AnimateCameraComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should update animationPresetsKeys when animationPresets input changes', () => {
    const customPresets = {
      'Custom Preset': {
        positions: [{ position: [1, 2, 3], duration: 1000 }],
        animateEventAfterInterval: 1000,
        collisionDuration: 2000,
      },
    };

    component.animationPresets = customPresets;

    expect(component.animationPresets).toBe(customPresets);
    expect(component.animationPresetsKeys).toEqual(['Custom Preset']);
  });

  it('should start animation on toggle', () => {
    expect(component.isAnimating).toBe(false);

    component.animateCamera();

    expect(component.isAnimating).toBe(true);
    expect(mockEventDisplay.animateThroughEvent).toHaveBeenCalled();
  });

  it('should animate preset', () => {
    jest.spyOn(mockEventDisplay, 'animateThroughEvent');
    component.animatePreset('test');
    expect(mockEventDisplay.animateThroughEvent).toHaveBeenCalled();
  });

  describe('detector opacity around a preset', () => {
    let endPreset: (() => void)[];
    let solid: MeshPhongMaterial;
    let seeThrough: MeshPhongMaterial;
    let detector: Group;

    beforeEach(() => {
      solid = new MeshPhongMaterial();
      seeThrough = new MeshPhongMaterial({ opacity: 0.1, transparent: true });
      detector = new Group();
      detector.add(
        new Mesh(undefined, solid),
        // A part can also have several materials
        new Mesh(undefined, [seeThrough, seeThrough.clone()]),
      );

      endPreset = [];
      mockScene.getObjectByName.mockReturnValue(detector);
      mockScene.setGeometryOpacity.mockImplementation(
        (object: Group, opacity: number) =>
          object.traverse((child) => {
            for (const material of [(child as Mesh).material ?? []].flat()) {
              material.transparent = true;
              material.opacity = opacity;
            }
          }),
      );
      mockEventDisplay.animatePreset.mockImplementation((_preset, onEnd) =>
        endPreset.push(onEnd),
      );
    });

    afterEach(() => {
      mockScene.getObjectByName.mockReset();
      mockScene.setGeometryOpacity.mockReset();
      mockEventDisplay.animatePreset.mockReset();
    });

    const expectOriginalMaterials = () => {
      expect([solid.opacity, solid.transparent]).toEqual([1, false]);
      expect([seeThrough.opacity, seeThrough.transparent]).toEqual([0.1, true]);
    };

    it('should give every part back its own opacity when the preset ends', () => {
      component.playPreset('Cavern to ID');
      expect([solid.opacity, seeThrough.opacity]).toEqual([0.2, 0.2]);
      const { version } = solid;

      endPreset[0]();
      expectOriginalMaterials();
      // The shader is built again, as `transparent` is part of it
      expect(solid.version).toBeGreaterThan(version);
    });

    it('should not remember the dimmed detector when a preset is started twice', () => {
      component.playPreset('Cavern to ID');
      component.playPreset('Cavern to ID');

      endPreset.forEach((end) => end());
      expectOriginalMaterials();
    });

    it('should keep an opacity which was changed while the preset played', () => {
      component.playPreset('Cavern to ID');
      seeThrough.opacity = 0.7;

      endPreset[0]();
      expect([seeThrough.opacity, seeThrough.transparent]).toEqual([0.7, true]);
      expect([solid.opacity, solid.transparent]).toEqual([1, false]);
    });
  });

  describe('downloadAnimation while an animation is already running', () => {
    it('should close the progress dialog and stop the timer', () => {
      jest.useFakeTimers();
      const close = jest.fn();
      const dialog = TestBed.inject(MatDialog);
      jest.spyOn(dialog, 'open').mockReturnValue({ close } as any);

      // The canvas is only reachable through the renderer, which the mock
      // display does not build, so stub the capture path.
      const canvas = document.createElement('canvas');
      (canvas as any).captureStream = jest.fn().mockReturnValue({});
      (mockEventDisplay as any).getRendererManager = jest
        .fn()
        .mockReturnValue({ getMainRenderer: () => ({ domElement: canvas }) });

      // An animation is already in flight, so `animateCamera` bails out.
      component.isAnimating = true;
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

      component.downloadAnimation();

      expect(close).toHaveBeenCalled();
      expect(clearIntervalSpy).toHaveBeenCalled();
      jest.useRealTimers();
    });

    it('should leave the dialog open while the animation records', () => {
      jest.useFakeTimers();
      const close = jest.fn();
      const dialog = TestBed.inject(MatDialog);
      jest.spyOn(dialog, 'open').mockReturnValue({ close } as any);

      const canvas = document.createElement('canvas');
      (canvas as any).captureStream = jest.fn().mockReturnValue({});
      (mockEventDisplay as any).getRendererManager = jest
        .fn()
        .mockReturnValue({ getMainRenderer: () => ({ domElement: canvas }) });

      component.isAnimating = false;
      component.downloadAnimation();

      // The animation started, so the dialog stays up until it finishes.
      expect(close).not.toHaveBeenCalled();
      fixture.destroy();
      jest.useRealTimers();
    });

    it('should clear progress interval, stop recorder, and close dialog on ngOnDestroy', () => {
      jest.useFakeTimers();
      const close = jest.fn();
      const dialog = TestBed.inject(MatDialog);
      jest.spyOn(dialog, 'open').mockReturnValue({ close } as any);

      const canvas = document.createElement('canvas');
      (canvas as any).captureStream = jest.fn().mockReturnValue({});
      (mockEventDisplay as any).getRendererManager = jest
        .fn()
        .mockReturnValue({ getMainRenderer: () => ({ domElement: canvas }) });

      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
      component.isAnimating = false;
      component.downloadAnimation();

      expect(close).not.toHaveBeenCalled();
      component.ngOnDestroy();

      expect(clearIntervalSpy).toHaveBeenCalled();
      expect(close).toHaveBeenCalled();
      jest.useRealTimers();
    });
  });

  describe('custom camera keyframe recorder', () => {
    it('captures, plays, and clears custom camera keyframes with target and zoom', () => {
      const pos = { x: 10, y: 20, z: 30 };
      const target = { x: 0, y: 5, z: -10 };
      const camera = { position: pos, zoom: 1.5 };
      (mockEventDisplay as any).getControlsManager = jest.fn().mockReturnValue({
        getMainCamera: () => camera,
        getMainControls: () => ({ target }),
      });
      mockEventDisplay.animatePreset.mockClear();

      expect(component.playRecordedKeyframes()).toBe(false);

      component.captureKeyframe(1000);
      pos.x = 50;
      target.x = 100;
      camera.zoom = 3;
      component.captureKeyframe(2000);
      expect(component.recordedKeyframes).toEqual([
        {
          position: [10, 20, 30],
          target: [0, 5, -10],
          zoom: 1.5,
          duration: 1000,
        },
        {
          position: [50, 20, 30],
          target: [100, 5, -10],
          zoom: 3,
          duration: 2000,
        },
      ]);

      expect(component.playRecordedKeyframes()).toBe(true);
      expect(mockEventDisplay.animatePreset).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Custom Keyframes',
          positions: [
            {
              position: [10, 20, 30],
              target: [0, 5, -10],
              zoom: 1.5,
              duration: 1000,
            },
            {
              position: [50, 20, 30],
              target: [100, 5, -10],
              zoom: 3,
              duration: 2000,
            },
          ],
        }),
        expect.any(Function),
      );

      component.clearKeyframes();
      expect(component.recordedKeyframes).toEqual([]);
    });
  });
});
