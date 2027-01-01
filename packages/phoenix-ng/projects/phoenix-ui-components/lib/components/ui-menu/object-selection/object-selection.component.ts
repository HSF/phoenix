import {
  Component,
  type OnInit,
  ComponentRef,
  type OnDestroy,
} from '@angular/core';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { ObjectSelectionOverlayComponent } from './object-selection-overlay/object-selection-overlay.component';
import { EventDisplayService } from '../../../services/event-display.service';

@Component({
  standalone: false,
  selector: 'app-object-selection',
  templateUrl: './object-selection.component.html',
  styleUrls: ['./object-selection.component.scss'],
})
export class ObjectSelectionComponent implements OnInit, OnDestroy {
  // Attributes for displaying the information of selected objects
  hiddenSelectedInfo = true;
  overlayWindow: ComponentRef<ObjectSelectionOverlayComponent>;
  private overlayRef?: OverlayRef;

  constructor(
    private overlay: Overlay,
    private eventDisplay: EventDisplayService,
  ) {}

  ngOnInit() {
    this.overlayRef = this.overlay.create();
    const overlayPortal = new ComponentPortal(ObjectSelectionOverlayComponent);
    this.overlayWindow = this.overlayRef.attach(overlayPortal);
    this.overlayWindow.instance.hiddenSelectedInfo = this.hiddenSelectedInfo;
  }

  ngOnDestroy(): void {
    if (!this.hiddenSelectedInfo) {
      this.eventDisplay.enableSelecting(false);
    }
    this.overlayWindow?.destroy();
    this.overlayRef?.dispose();
  }

  toggleOverlay() {
    this.hiddenSelectedInfo = !this.hiddenSelectedInfo;
    this.overlayWindow.instance.hiddenSelectedInfo = this.hiddenSelectedInfo;
    this.eventDisplay.enableSelecting(!this.hiddenSelectedInfo);
  }
}
