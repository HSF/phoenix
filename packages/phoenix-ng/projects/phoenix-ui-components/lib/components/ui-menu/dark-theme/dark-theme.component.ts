import { Component, type DoCheck } from '@angular/core';
import { EventDisplayService } from '../../../services/event-display.service';

@Component({
  standalone: false,
  selector: 'app-dark-theme',
  templateUrl: './dark-theme.component.html',
  styleUrls: ['./dark-theme.component.scss'],
})
export class DarkThemeComponent implements DoCheck {
  /** If the dark theme is on, as the UI manager has it. */
  darkTheme = false;

  constructor(private eventDisplay: EventDisplayService) {}

  /**
   * The theme also changes without this component (Shift+T),
   * so read it from the UI manager on every check.
   */
  ngDoCheck(): void {
    this.darkTheme = this.eventDisplay.getUIManager().getDarkTheme();
  }

  setDarkTheme() {
    const ui = this.eventDisplay.getUIManager();
    this.darkTheme = !ui.getDarkTheme();
    ui.setDarkTheme(this.darkTheme);
  }
}
