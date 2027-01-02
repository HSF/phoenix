import { Component, type OnInit, type OnDestroy } from '@angular/core';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { EventDisplayService } from '../../../services/event-display.service';

@Component({
  standalone: false,
  selector: 'app-object-clipping',
  templateUrl: './object-clipping.component.html',
  styleUrls: ['./object-clipping.component.scss'],
})
export class ObjectClippingComponent implements OnInit, OnDestroy {
  clippingEnabled: boolean;
  startClippingAngle: number;
  openingClippingAngle: number;
  zClippingEnabled: boolean;
  zClippingPosition: number | null = null;
  zClippingFlipped: boolean;
  zRange = { min: -1000, max: 1000 };
  private unsubscribes: (() => void)[] = [];

  constructor(private eventDisplay: EventDisplayService) {}

  ngOnInit() {
    const stateManager = this.eventDisplay.getStateManager();
    this.unsubscribes.push(
      stateManager.clippingEnabled.onUpdate(
        (clippingValue) => (this.clippingEnabled = clippingValue),
      ),
    );
    this.unsubscribes.push(
      stateManager.startClippingAngle.onUpdate(
        (value) => (this.startClippingAngle = value),
      ),
    );
    this.unsubscribes.push(
      stateManager.openingClippingAngle.onUpdate(
        (value) => (this.openingClippingAngle = value),
      ),
    );
    this.unsubscribes.push(
      stateManager.zClippingEnabled.onUpdate(
        (value) => (this.zClippingEnabled = value),
      ),
      stateManager.zClippingPosition.onUpdate(
        (value) => (this.zClippingPosition = value),
      ),
      stateManager.zClippingFlipped.onUpdate(
        (value) => (this.zClippingFlipped = value),
      ),
    );
  }

  ngOnDestroy() {
    this.unsubscribes.forEach((unsubscribe) => unsubscribe?.());
  }

  changeStartClippingAngle(startingAngle: number) {
    this.eventDisplay.getUIManager().rotateStartAngleClipping(startingAngle);
  }

  changeOpeningClippingAngle(openingAngle: number) {
    this.eventDisplay.getUIManager().rotateOpeningAngleClipping(openingAngle);
  }

  toggleClipping(change: MatCheckboxChange) {
    const value = change.checked;
    this.eventDisplay.getUIManager().setClipping(value);
    this.clippingEnabled = value;
  }

  /** Refresh the slider range, as geometries can be loaded at any time. */
  updateZRange() {
    this.zRange = this.eventDisplay.getUIManager().getZClippingRange();
  }

  toggleZClipping(change: MatCheckboxChange) {
    this.updateZRange();
    this.applyZClipping(change.checked);
  }

  changeZClippingPosition(position: number) {
    // The number input gives NaN when it is cleared
    if (!Number.isFinite(position)) return;
    this.zClippingPosition = position;
    this.applyZClipping(this.zClippingEnabled);
  }

  toggleZClippingFlip(change: MatCheckboxChange) {
    this.zClippingFlipped = change.checked;
    this.applyZClipping(this.zClippingEnabled);
  }

  private applyZClipping(enabled: boolean) {
    this.zClippingEnabled = !!enabled;
    // Start in the middle of the detector, so that the cut can be seen
    this.zClippingPosition ??= Math.round(
      (this.zRange.min + this.zRange.max) / 2,
    );
    this.eventDisplay
      .getUIManager()
      .setZClipping(
        this.zClippingEnabled,
        this.zClippingPosition,
        !!this.zClippingFlipped,
      );
  }
}
