import { Injectable, NgZone } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EventDisplay, LOAD_ERROR_EVENT } from 'phoenix-event-display';
import type { Configuration, LoadErrorEvent } from 'phoenix-event-display';
import { NotificationService } from './notification.service';

/** How each source of a load error is named in its notification. */
const LOAD_ERROR_SOURCES: Record<LoadErrorEvent['source'], string> = {
  event: 'the event file',
  config: 'the configuration file',
  session: 'the session replay',
};

/**
 * Service for all event display related functions.
 */
@Injectable({
  providedIn: 'root',
})
export class EventDisplayService extends EventDisplay {
  /**
   * Instantiate the event display by calling the parent constructor.
   */
  constructor(
    private ngZone: NgZone,
    private notificationService: NotificationService,
    private snackBar: MatSnackBar,
  ) {
    super();
  }

  /**
   * Initialize the event display, then move only the renderer's
   * animation loop outside Angular's zone.
   *
   * `super.init()` runs inside the zone so that URL-option loading,
   * event-change callbacks and other promise/fetch work still trigger
   * Angular change detection as expected.
   *
   * Only the `requestAnimationFrame` loop (Three.js render + stats)
   * is re-registered outside the zone, preventing ~60 unnecessary
   * change-detection cycles per second.
   *
   * @param configuration Configuration used to customize different aspects.
   */
  public override init(configuration: Configuration) {
    super.init(configuration);

    // Show the files of this view which cannot be loaded. `init()` clears
    // the event bus, so listen again for every view.
    this.on(LOAD_ERROR_EVENT, (loadError: LoadErrorEvent) =>
      this.showLoadError(loadError),
    );

    // Re-register the animation loop outside Angular's zone so that
    // requestAnimationFrame no longer triggers change detection.
    this.ngZone.runOutsideAngular(() => {
      const uiLoop = () => {
        this.getUIManager().updateUI();
      };
      this.getThreeManager().setAnimationLoop(uiLoop);
    });
  }

  /**
   * Clean up the view which is left, and close a notification that is still
   * open, so that an error of this view is not shown in the next one.
   */
  public override cleanup() {
    super.cleanup();
    this.snackBar.dismiss();
  }

  /**
   * Show an error notification for a file which could not be loaded.
   * @param loadError The load error from the event bus.
   */
  private showLoadError(loadError: LoadErrorEvent) {
    const fileName = loadError.url?.split(/[?#]/, 1)[0].split('/').pop();
    this.notificationService.error(
      `Could not load ${LOAD_ERROR_SOURCES[loadError.source]}` +
        (fileName ? ` "${fileName}"` : '') +
        `: ${loadError.reason}`,
    );
  }
}
