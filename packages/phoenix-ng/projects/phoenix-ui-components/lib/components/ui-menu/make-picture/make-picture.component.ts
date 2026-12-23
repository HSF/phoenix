import {
  Component,
  Input,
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
  width: number = 3840;
  height: number = 2160;
  disabled: boolean = false;
  ssMode: boolean = false;
  private ssTimeoutId: ReturnType<typeof setTimeout> | null = null;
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

  setWidth(value) {
    this.width = value;
    this.disabled = false;
  }
  setHeight(value) {
    this.height = value;
    this.disabled = false;
  }
  buttonText() {
    return 'Create picture';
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
      document.documentElement.requestFullscreen?.();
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
    this.eventDisplay
      .getThreeManager()
      .makeScreenShot(this.width, this.height, this.fitting);
  }

  private onDocumentClick = () => {
    document.exitFullscreen?.();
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
