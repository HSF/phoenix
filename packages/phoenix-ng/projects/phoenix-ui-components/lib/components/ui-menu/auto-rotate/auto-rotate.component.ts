import { Component, type DoCheck } from '@angular/core';
import { EventDisplayService } from '../../../services/event-display.service';

@Component({
  standalone: false,
  selector: 'app-auto-rotate',
  templateUrl: './auto-rotate.component.html',
  styleUrls: ['./auto-rotate.component.scss'],
})
export class AutoRotateComponent implements DoCheck {
  /** If the controls are auto rotating, as the UI manager has it. */
  autoRotate = false;

  constructor(private eventDisplay: EventDisplayService) {}

  /**
   * Auto rotate also changes without this component (Shift+R),
   * so read it from the UI manager on every check.
   */
  ngDoCheck(): void {
    this.autoRotate = this.eventDisplay.getUIManager().getAutoRotate();
  }

  toggleAutoRotate() {
    const ui = this.eventDisplay.getUIManager();
    this.autoRotate = !ui.getAutoRotate();
    ui.setAutoRotate(this.autoRotate);
  }
}
