import { Component } from '@angular/core';
import { EventDisplayService } from '../../../services/event-display.service';
import { NotificationService } from '../../../services/notification.service';
import { ARManager, XRSessionType } from 'phoenix-event-display';

@Component({
  standalone: false,
  selector: 'app-ar-toggle',
  templateUrl: './ar-toggle.component.html',
  styleUrls: ['./ar-toggle.component.scss'],
})
export class ArToggleComponent {
  arSupported: boolean = false;
  arActive: boolean = false;

  constructor(
    private eventDisplay: EventDisplayService,
    private notificationService: NotificationService,
  ) {
    // NOTE: WebXR needs secure HTTPS context
    // Query for permissions of XR before using it (not supported by browsers yet). See https://developer.mozilla.org/en-US/docs/Web/API/Permissions/query
    (navigator as any).xr
      ?.isSessionSupported?.(ARManager.SESSION_TYPE)
      .then((supported: boolean) => {
        if (supported) {
          this.arSupported = true;
        }
      })
      .catch((err: any) => console.warn('Error in AR', err));
  }

  toggleAr(enableDomOverlay: boolean = true) {
    ARManager.enableDomOverlay = enableDomOverlay;

    // If toggling AR on
    if (!this.arActive) {
      // Set before initXR so a failure callback can always reset it
      this.arActive = true;
      this.eventDisplay.initXR(
        XRSessionType.AR,
        () => {
          this.arActive = false;
          // Disable renderer XR and remove animation loop
          this.eventDisplay.endXR(XRSessionType.AR);
        },
        () => {
          this.arActive = false;
          this.notificationService.error(
            'Could not start AR. Your device or browser may not support it, or camera access was blocked.',
          );
        },
      );
    } else {
      this.eventDisplay.endXR(XRSessionType.AR);
      this.arActive = false;
    }
  }
}
