import {
  Component,
  type OnInit,
  ComponentRef,
  type OnDestroy,
} from '@angular/core';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { InfoPanelOverlayComponent } from './info-panel-overlay/info-panel-overlay.component';
import { OverlayCascadeService } from '../../../services/overlay-cascade.service';

/**
 * Component for toggling info panel overlay
 */
@Component({
  standalone: false,
  selector: 'app-info-panel',
  templateUrl: './info-panel.component.html',
  styleUrls: ['./info-panel.component.scss'],
})
export class InfoPanelComponent implements OnInit, OnDestroy {
  /** @ignore */
  showInfoPanel = false;
  /** Information panel overlay window */
  overlayWindow: ComponentRef<InfoPanelOverlayComponent>;
  private overlayRef?: OverlayRef;

  /**
   * Create the info panel toggle
   * @param overlay Info panel overlay containing logger data
   */
  constructor(
    private overlay: Overlay,
    private overlayCascade: OverlayCascadeService,
  ) {}

  /**
   * Create the info panel overlay
   */
  ngOnInit() {
    const positionStrategy = this.overlayCascade.getCascadePositionStrategy();
    this.overlayRef = this.overlay.create({ positionStrategy });
    const overlayPortal = new ComponentPortal(InfoPanelOverlayComponent);
    this.overlayWindow = this.overlayRef.attach(overlayPortal);
    this.overlayWindow.instance.showInfoPanel = this.showInfoPanel;
  }

  /**
   * Destroy the info panel overlay
   */
  ngOnDestroy(): void {
    this.overlayWindow?.destroy();
    this.overlayRef?.dispose();
  }

  /**
   * Toggle the info panel overlay
   */
  toggleOverlay() {
    this.showInfoPanel = !this.showInfoPanel;
    this.overlayWindow.instance.showInfoPanel = this.showInfoPanel;
  }
}
