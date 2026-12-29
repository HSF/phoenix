import { Component, type OnInit, Input } from '@angular/core';
import { EventDisplayService } from '../../../../services/event-display.service';
import { NotificationService } from '../../../../services/notification.service';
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
export class InfoPanelOverlayComponent implements OnInit {
  /** @ignore */
  @Input() showInfoPanel: boolean;
  /** List of actions to be displayed in the info panel */
  actionsList: string[] = [];
  /** Parallel timestamps aligned with actionsList */
  timestamps: string[] = [];
  /** Get Phoenix Version */
  version = packageJson.version;

  /**
   * Create the information panel overlay
   * @param eventDisplay Service containing operations related to info logs
   * @param notificationService Service for displaying toast notifications
   */
  constructor(
    private eventDisplay: EventDisplayService,
    private notificationService: NotificationService,
  ) {}

  /**
   * Get the list of logs from the info logger service
   */
  ngOnInit() {
    const infoLogger = this.eventDisplay.getInfoLogger();
    this.actionsList = infoLogger.getInfoLoggerList();
    this.timestamps = infoLogger.getTimestamps?.() ?? [];
  }

  /** Clear all entries from the info logger. */
  clearLogs() {
    this.eventDisplay.getInfoLogger().clear?.();
  }

  /** Copy all log entries to the clipboard. */
  async copyLogs() {
    const text = this.actionsList
      .map((action, i) =>
        this.timestamps[i] ? `[${this.timestamps[i]}] ${action}` : action,
      )
      .join('\n');
    if (!text) {
      return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        this.notificationService.success('Logs copied to clipboard');
        return;
      }
    } catch {
      // Fall back to execCommand when Clipboard API is blocked or rejects.
    }
    if (this.legacyCopy(text)) {
      this.notificationService.success('Logs copied to clipboard');
    } else {
      this.notificationService.error('Failed to copy logs');
    }
  }

  private legacyCopy(text: string): boolean {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    try {
      textarea.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}
