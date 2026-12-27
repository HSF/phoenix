import {
  Component,
  Optional,
  type OnInit,
  ComponentRef,
  type OnDestroy,
} from '@angular/core';
import { CollectionsInfoOverlayComponent } from './collections-info-overlay/collections-info-overlay.component';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { EventDisplayService } from '../../../services/event-display.service';

@Component({
  standalone: false, // this is now required when using NgModule
  selector: 'app-collections-info',
  templateUrl: './collections-info.component.html',
  styleUrls: ['./collections-info.component.scss'],
})
export class CollectionsInfoComponent implements OnInit, OnDestroy {
  showObjectsInfo = false;
  collectionCount = 0;
  overlayWindow: ComponentRef<CollectionsInfoOverlayComponent>;
  private overlayRef?: OverlayRef;
  private unsubscribeEventChange?: () => void;

  constructor(
    private overlay: Overlay,
    @Optional() private eventDisplay?: EventDisplayService,
  ) {}

  ngOnInit() {
    const positionStrategy = this.overlay
      .position()
      .global()
      .bottom('80px')
      .right('15px');

    this.overlayRef = this.overlay.create({ positionStrategy });
    const overlayPortal = new ComponentPortal(CollectionsInfoOverlayComponent);
    this.overlayWindow = this.overlayRef.attach(overlayPortal);
    this.overlayWindow.instance.showObjectsInfo = this.showObjectsInfo;

    const updateCount = () => {
      const grouped = this.eventDisplay?.getCollections?.();
      this.collectionCount = grouped
        ? Object.values(grouped).reduce(
            (sum: number, list: any) =>
              sum + (Array.isArray(list) ? list.length : 0),
            0,
          )
        : 0;
    };
    updateCount();
    this.unsubscribeEventChange =
      this.eventDisplay?.listenToDisplayedEventChange?.(() => updateCount());
  }

  ngOnDestroy(): void {
    this.unsubscribeEventChange?.();
    this.overlayWindow?.destroy();
    this.overlayRef?.dispose();
  }

  toggleOverlay() {
    this.showObjectsInfo = !this.showObjectsInfo;
    this.overlayWindow.instance.showObjectsInfo = this.showObjectsInfo;
    if (this.showObjectsInfo) {
      this.overlayWindow.instance.enableHighlighting();
    } else {
      this.overlayWindow.instance.disableHighlighting();
    }
  }
}
