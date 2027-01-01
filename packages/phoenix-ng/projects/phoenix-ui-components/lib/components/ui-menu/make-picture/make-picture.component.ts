import {
  Component,
  type OnDestroy,
  type OnInit,
  ViewEncapsulation,
} from '@angular/core';
import { EventDisplayService } from '../../../services/event-display.service';

@Component({
  standalone: false,
  selector: 'app-make-picture',
  templateUrl: './make-picture.component.html',
  styleUrls: ['./make-picture.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class MakePictureComponent implements OnInit, OnDestroy {
  fittings: string[] = ['Crop', 'Stretch'];
  fitting: string = 'Crop';
  formats: ('png' | 'jpeg' | 'webp')[] = ['png', 'jpeg', 'webp'];
  format: 'png' | 'jpeg' | 'webp' = 'png';
  transparentBackground: boolean = false;
  width: number = 3840;
  height: number = 2160;
  /** Whether the width input is not a positive whole number. */
  widthInvalid: boolean = false;
  /** Whether the height input is not a positive whole number. */
  heightInvalid: boolean = false;
  ssMode: boolean = false;
  private ssTimeoutId: ReturnType<typeof setTimeout> | null = null;
  /** Whether the last fullscreen request didn't start fullscreen. */
  private fullscreenFailed: boolean = false;
  private fullscreenHandler: (() => void) | null = null;
  constructor(private eventDisplay: EventDisplayService) {}
  ngOnInit() {
    this.fullscreenHandler = () => {
      if (!document.fullscreenElement && this.ssMode) {
        this.toggleSSMode();
      }
    };
    document.addEventListener('fullscreenchange', this.fullscreenHandler);
  }

  /** Whether the picture cannot be created with the current size. */
  get disabled(): boolean {
    return this.widthInvalid || this.heightInvalid;
  }

  setWidth(value: string | number) {
    this.width = this.parseSize(value);
    this.widthInvalid = !this.isValidDimension(this.width);
  }

  setHeight(value: string | number) {
    this.height = this.parseSize(value);
    this.heightInvalid = !this.isValidDimension(this.height);
  }

  buttonText() {
    return 'Create picture';
  }

  private parseSize(value: string | number): number {
    if (typeof value === 'string' && value.trim() === '') {
      return NaN;
    }
    return Number(value);
  }

  private isValidDimension(value: number): boolean {
    return Number.isSafeInteger(value) && value > 0;
  }
  toggleSSMode() {
    this.ssMode = !this.ssMode;
    document.body.classList.toggle('ss-mode');
    if (this.ssMode) {
      this.clearSSTimeout();
      // WORKAROUND - Adding the event listener directly somehow calls it on the first click
      this.ssTimeoutId = setTimeout(() => {
        this.ssTimeoutId = null;
        document.addEventListener('click', this.onDocumentClick);
        document.addEventListener('touchstart', this.onDocumentClick);
      }, 1);
      this.enterFullscreen();
    } else {
      this.clearSSTimeout();
      document.removeEventListener('click', this.onDocumentClick);
      document.removeEventListener('touchstart', this.onDocumentClick);
    }
  }

  /** Cancel the deferred listener attachment, if one is pending. */
  private clearSSTimeout() {
    if (this.ssTimeoutId != null) {
      clearTimeout(this.ssTimeoutId);
      this.ssTimeoutId = null;
    }
  }
  makePicture() {
    if (this.disabled) {
      return;
    }
    this.eventDisplay
      .getThreeManager()
      .makeScreenShot(this.width, this.height, this.fitting, {
        format: this.format,
        transparentBackground:
          this.format !== 'jpeg' && this.transparentBackground,
      });
  }

  /**
   * Request fullscreen, and remember if it didn't start. The API is missing on
   * iPhone Safari, and the request is refused in some iframes.
   */
  private enterFullscreen() {
    this.fullscreenFailed = !document.documentElement.requestFullscreen;
    document.documentElement.requestFullscreen?.()?.catch(() => {
      this.fullscreenFailed = true;
    });
  }

  private onDocumentClick = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else if (this.fullscreenFailed) {
      // No fullscreenchange event will follow, so leave screenshot mode here.
      this.toggleSSMode();
    }
  };

  ngOnDestroy() {
    if (this.fullscreenHandler) {
      document.removeEventListener('fullscreenchange', this.fullscreenHandler);
      this.fullscreenHandler = null;
    }
    this.clearSSTimeout();
    document.removeEventListener('click', this.onDocumentClick);
    document.removeEventListener('touchstart', this.onDocumentClick);
    if (this.ssMode) {
      if (document.fullscreenElement) {
        document.exitFullscreen?.();
      }
      document.body.classList.remove('ss-mode');
      this.ssMode = false;
    }
  }
}
