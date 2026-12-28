import { Component, type OnDestroy, type OnInit, Input } from '@angular/core';
import { EventDisplayService } from '../../../../services/event-display.service';
import packageJson from 'phoenix-event-display/package.json';

/**
 * Component for displaying information from the logger
 */
@Component({
  standalone: false,
  selector: 'app-info-panel-overlay',
  templateUrl: './info-panel-overlay.component.html',
  styleUrls: ['./info-panel-overlay.component.scss'],
})
export class InfoPanelOverlayComponent implements OnInit, OnDestroy {
  /** @ignore */
  @Input() showInfoPanel: boolean;
  /** List of actions to be displayed in the info panel */
  actionsList: any[] = [];
  /** Whether log entries were recently copied to clipboard */
  copied = false;
  /** Get Phoenix Version */
  version = packageJson.version;
  /** Pending timeout handle for resetting copy feedback */
  private copyTimeoutId: ReturnType<typeof setTimeout> | null = null;

  /**
   * Create the information panel overlay
   * @param infoLogger Service containing operations related to info logs
   */
  constructor(private eventDisplay: EventDisplayService) {}

  /**
   * Get the list of logs from the info logger service
   */
  ngOnInit() {
    this.actionsList = this.eventDisplay.getInfoLogger().getInfoLoggerList();
  }

  /**
   * Clean up any pending copy feedback timer
   */
  ngOnDestroy() {
    if (this.copyTimeoutId !== null) {
      clearTimeout(this.copyTimeoutId);
      this.copyTimeoutId = null;
    }
  }

  /**
   * Clear all logged messages.
   */
  clearLogs(): void {
    const logger = this.eventDisplay.getInfoLogger();
    logger.clear();
    this.actionsList = logger.getInfoLoggerList();
  }

  /**
   * Copy all logged entries to the clipboard with execCommand fallback.
   */
  copyLogs(): void {
    if (this.actionsList.length === 0) {
      return;
    }

    const text = this.actionsList
      .map((action) => String(action ?? ''))
      .join('\n');
    const onCopied = () => {
      this.copied = true;
      if (this.copyTimeoutId !== null) {
        clearTimeout(this.copyTimeoutId);
      }
      this.copyTimeoutId = setTimeout(() => {
        this.copied = false;
        this.copyTimeoutId = null;
      }, 2000);
    };

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(onCopied, () => {
        if (this.legacyCopy(text)) {
          onCopied();
        }
      });
    } else if (this.legacyCopy(text)) {
      onCopied();
    }
  }

  /**
   * Legacy clipboard copy via a temporary textarea and execCommand.
   * @param text The text to copy.
   * @returns True if the copy command reported success.
   */
  private legacyCopy(text: string): boolean {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(el);
    return ok;
  }
}
