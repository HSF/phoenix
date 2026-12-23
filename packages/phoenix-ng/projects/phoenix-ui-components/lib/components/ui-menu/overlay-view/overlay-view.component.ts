import {
  Component,
  ComponentRef,
  type OnDestroy,
  type OnInit,
} from '@angular/core';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { OverlayViewWindowComponent } from './overlay-view-window/overlay-view-window.component';

@Component({
  standalone: false,
  selector: 'app-overlay-view',
  templateUrl: './overlay-view.component.html',
  styleUrls: ['./overlay-view.component.scss'],
})
export class OverlayViewComponent implements OnInit, OnDestroy {
  overlayWindow: ComponentRef<OverlayViewWindowComponent>;
  showOverlay = false;
  private overlayRef?: OverlayRef;

  constructor(private overlay: Overlay) {}

  ngOnInit() {
    this.overlayRef = this.overlay.create();
    const overlayPortal = new ComponentPortal(OverlayViewWindowComponent);
    this.overlayWindow = this.overlayRef.attach(overlayPortal);
    this.overlayWindow.instance.showOverlay = this.showOverlay;
  }

  ngOnDestroy(): void {
    this.overlayWindow?.destroy();
    this.overlayRef?.dispose();
  }

  toggleOverlay() {
    this.showOverlay = !this.showOverlay;
    this.overlayWindow.instance.showOverlay = this.showOverlay;
  }
}
