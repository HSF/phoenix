import {
  Component,
  ViewEncapsulation,
  type OnDestroy,
  type OnInit,
} from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-ss-mode',
  templateUrl: './ss-mode.component.html',
  styleUrls: ['./ss-mode.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class SSModeComponent implements OnInit, OnDestroy {
  ssMode: boolean = false;
  /** Pending timer that defers attaching the document listeners. */
  private ssTimeoutId: ReturnType<typeof setTimeout> | null = null;
  /** Whether the last fullscreen request didn't start fullscreen. */
  private fullscreenFailed: boolean = false;

  private onFullscreenChange = () => {
    if (!document.fullscreenElement && this.ssMode) {
      this.toggleSSMode();
    }
  };

  ngOnInit() {
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
  }

  toggleSSMode() {
    this.ssMode = !this.ssMode;
    document.body.classList.toggle('ss-mode');
    if (this.ssMode) {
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

  /**
   * Clean up event listeners and fullscreen state when the component is destroyed.
   */
  ngOnDestroy() {
    // Prevent any further toggleSSMode calls from fullscreenchange during teardown.
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    // Cancel the deferred attachment, otherwise it re-adds the listeners just
    // after the removals below and they stay on document for good.
    this.clearSSTimeout();
    // Remove input event listeners.
    document.removeEventListener('click', this.onDocumentClick);
    document.removeEventListener('touchstart', this.onDocumentClick);
    // If still in fullscreen or ssMode is active, exit fullscreen and reset UI state.
    if (document.fullscreenElement || this.ssMode) {
      document.exitFullscreen?.();
    }
    // Ensure the ss-mode class and internal state are cleared.
    document.body.classList.remove('ss-mode');
    this.ssMode = false;
  }
}
