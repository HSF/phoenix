import { Component, Input, type OnDestroy } from '@angular/core';
import { type AnimationPreset, SceneManager } from 'phoenix-event-display';
import { EventDisplayService } from '../../../services/event-display.service';
import { Mesh } from 'three';
import RecordRTC from 'recordrtc';
import { MatDialog, type MatDialogRef } from '@angular/material/dialog';
import { DownloadAnimationDialogComponent } from './download-animation-dialog/download-animation-dialog.component';
import { BehaviorSubject } from 'rxjs';

export const defaultAnimationPresets: {
  [key: string]: AnimationPreset;
} = {
  'Cavern to ID': {
    name: 'Cavern to ID',
    positions: [
      {
        position: [66388.95051168812, 5264.228603228927, -46910.7848593543],
        duration: 1000,
      },
      {
        position: [12834.18729094943, 677.7571205763458, 135.68755273443463],
        duration: 2000,
      },
      {
        position: [312.02688693297375, 25.884223757326, 270.10019006776236],
        duration: 3500,
      },
      {
        position: [263.3640855132258, 19.874838262525053, -318.16541790248885],
        duration: 3000,
      },
      {
        position: [5534.140362338047, 234.03507981484574, -2933.619479808285],
        duration: 2000,
      },
      {
        position: [2681.277288705242, 646.5795158318147, 5628.5248735111745],
        duration: 1000,
      },
      {
        position: [-6062.586283740076, 790.5876682946184, 1381.1675900848818],
        duration: 1000,
      },
      {
        position: [-1766.7693725879053, 1007.1048030984678, -5928.901341784575],
        duration: 1000,
      },
      {
        position: [12814.982506255355, 2516.987185037266, -22891.902734328327],
        duration: 1000,
      },
    ],
    animateEventAfterInterval: 5000,
    collisionDuration: 6000,
  },
};

@Component({
  standalone: false,
  selector: 'app-animate-camera',
  templateUrl: './animate-camera.component.html',
  styleUrls: ['./animate-camera.component.scss'],
})
export class AnimateCameraComponent implements OnDestroy {
  private _animationPresets = defaultAnimationPresets;
  @Input()
  set animationPresets(value: typeof defaultAnimationPresets) {
    this._animationPresets = value ?? defaultAnimationPresets;
    this.animationPresetsKeys = Object.keys(this._animationPresets);
  }
  get animationPresets() {
    return this._animationPresets;
  }
  animationPresetsKeys = Object.keys(this._animationPresets);
  isAnimating = false;
  private progressIntervalId: ReturnType<typeof setInterval> | null = null;
  private activeRecorder: RecordRTC | null = null;
  private activeDialogRef: MatDialogRef<DownloadAnimationDialogComponent> | null =
    null;
  private isDestroyed = false;

  constructor(
    private eventDisplay: EventDisplayService,
    private dialog: MatDialog,
  ) {}

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.cleanupRecording();
  }

  private cleanupRecording(): void {
    if (this.progressIntervalId !== null) {
      if (typeof clearInterval === 'function') {
        clearInterval(this.progressIntervalId);
      }
      this.progressIntervalId = null;
    }
    const recorder = this.activeRecorder;
    const dialogRef = this.activeDialogRef;
    this.activeRecorder = null;
    this.activeDialogRef = null;
    if (recorder) {
      recorder.stopRecording(() => dialogRef?.close());
    } else {
      dialogRef?.close();
    }
  }

  playPreset(preset: string) {
    this.animatePreset(preset);
  }

  playAnimateCamera() {
    this.animateCamera();
  }

  downloadAnimation(preset?: string) {
    this.cleanupRecording();

    let totalDuration = 3000;
    if (preset && this.animationPresets[preset]) {
      totalDuration = this.animationPresets[preset].positions.reduce(
        (acc, pos) => acc + pos.duration,
        0,
      );
    }
    const safeDuration = Math.max(totalDuration, 1);

    const progress$ = new BehaviorSubject<number>(0);
    const dialogRef = this.dialog.open(DownloadAnimationDialogComponent, {
      data: { progress$ },
      disableClose: true,
      panelClass: 'dialog-no-padding',
    });
    this.activeDialogRef = dialogRef;

    const startTime = Date.now();
    this.progressIntervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(
        100,
        Math.round((elapsed / safeDuration) * 100),
      );
      progress$.next(progress);
    }, 100);

    const rendererManager = this.eventDisplay
      .getThreeManager()
      .getRendererManager();
    const canvas = rendererManager.getMainRenderer().domElement;
    const stream = (canvas as any).captureStream(60);
    const recorder = new RecordRTC(stream, {
      type: 'video',
      mimeType: 'video/webm',
    });
    this.activeRecorder = recorder;

    recorder.startRecording();

    const onEnd = () => {
      if (this.isDestroyed) {
        return;
      }
      if (this.progressIntervalId !== null) {
        clearInterval(this.progressIntervalId);
        this.progressIntervalId = null;
      }
      this.activeRecorder = null;
      this.activeDialogRef = null;
      progress$.next(100);
      recorder.stopRecording(() => {
        const blob = recorder.getBlob();
        RecordRTC.invokeSaveAsDialog(blob, `${preset || 'animation'}.webm`);
        dialogRef.close();
      });
    };

    // `animateCamera` refuses to start while another animation is running. If
    // it does not start, nothing will ever call `onEnd`, so the interval would
    // run forever behind a dialog the user cannot dismiss.
    const started = preset
      ? this.animatePreset(preset, onEnd)
      : this.animateCamera(onEnd);

    if (!started) {
      this.cleanupRecording();
    }
  }

  /**
   * Animate through the given preset.
   * @returns Whether the animation was started.
   */
  animatePreset(preset: string, onEnd?: () => void): boolean {
    this.setDetectorOpacity(0.2);
    this.eventDisplay.animatePreset(this.animationPresets[preset], () => {
      this.setDetectorOpacity(1);
      if (onEnd) onEnd();
    });
    return true;
  }

  /**
   * Animate the camera through the event.
   * @returns Whether the animation was started. It is refused while another
   * animation is already running.
   */
  animateCamera(onEnd?: () => void): boolean {
    if (this.isAnimating) {
      return false;
    }
    this.isAnimating = true;
    this.eventDisplay.animateThroughEvent([11976, 7262, 11927], 3000, () => {
      this.isAnimating = false;
      if (onEnd) onEnd();
    });
    return true;
  }

  private setDetectorOpacity(opacity: number) {
    const sceneManager = this.eventDisplay.getThreeManager().getSceneManager();
    const geometriesGroup = sceneManager.getObjectByName(
      SceneManager.GEOMETRIES_ID,
    );

    sceneManager.setGeometryOpacity(geometriesGroup as Mesh, opacity);
  }
}
