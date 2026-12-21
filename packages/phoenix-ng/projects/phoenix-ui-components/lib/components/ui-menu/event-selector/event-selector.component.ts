import { Component, type OnInit, type OnDestroy } from '@angular/core';
import { EventDisplayService } from '../../../services/event-display.service';

@Component({
  standalone: false,
  selector: 'app-event-selector',
  templateUrl: './event-selector.component.html',
  styleUrls: ['./event-selector.component.scss'],
})
export class EventSelectorComponent implements OnInit, OnDestroy {
  // Array containing the keys of the multiple loaded events
  events: string[];
  // Key of the event shown in the display, so the selector follows it
  currentEvent: string | null = null;
  private unsubscribes: (() => void)[] = [];

  /** Prevents callbacks on destroyed component */
  private isDestroyed = false;

  constructor(private eventDisplay: EventDisplayService) {}

  ngOnInit() {
    this.unsubscribes.push(
      this.eventDisplay.listenToLoadedEventsChange((events) => {
        if (!this.isDestroyed) {
          this.events = events;
          this.currentEvent = this.eventDisplay.getCurrentEventKey();
        }
      }),
    );
    // The event can also be changed without this selector (keyboard
    // shortcuts, the event browser, cycling through events)
    this.unsubscribes.push(
      this.eventDisplay.listenToDisplayedEventChange(() => {
        if (!this.isDestroyed) {
          this.currentEvent = this.eventDisplay.getCurrentEventKey();
        }
      }),
    );
  }

  ngOnDestroy() {
    this.isDestroyed = true;
    this.unsubscribes.forEach((unsubscribe) => unsubscribe?.());
  }

  changeEvent(selected: any) {
    const value = selected.target.value;
    this.eventDisplay.loadEvent(value);
  }
}
