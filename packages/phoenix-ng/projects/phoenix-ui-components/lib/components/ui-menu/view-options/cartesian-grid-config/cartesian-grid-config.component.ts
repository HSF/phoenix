import { Component, Inject, type OnInit } from '@angular/core';
import { Vector3 } from 'three';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EventDisplayService } from '../../../../services/event-display.service';
import { Subscription } from 'rxjs';

const DEFAULT_CARTESIAN_GRID_CONFIG = {
  showXY: true,
  showYZ: true,
  showZX: true,
  xDistance: 0,
  yDistance: 0,
  zDistance: 0,
  sparsity: 2,
};

@Component({
  standalone: false,
  selector: 'app-cartesian-grid-config',
  templateUrl: './cartesian-grid-config.component.html',
  styleUrls: ['./cartesian-grid-config.component.scss'],
})
export class CartesianGridConfigComponent implements OnInit {
  cartesianPos = new Vector3();
  originChangedSub: Subscription = null;
  stopShiftingSub: Subscription = null;
  showCartesianGrid: boolean;
  gridConfig: {
    showXY: boolean;
    showYZ: boolean;
    showZX: boolean;
    xDistance: number;
    yDistance: number;
    zDistance: number;
    sparsity: number;
  };
  scale: number;
  shiftGrid: boolean;

  constructor(
    @Inject(MAT_DIALOG_DATA)
    public data: { gridVisible: boolean; scale: number },
    private dialogRef: MatDialogRef<CartesianGridConfigComponent>,
    private eventDisplay: EventDisplayService,
  ) {}

  ngOnInit(): void {
    this.shiftGrid = this.eventDisplay.getThreeManager().shiftGrid;
    this.showCartesianGrid = this.data.gridVisible;
    this.scale = this.data.scale;
    this.gridConfig = this.eventDisplay.getUIManager().getCartesianGridConfig();
    this.cartesianPos = this.eventDisplay.getThreeManager().origin;
  }

  onClose() {
    this.dialogRef.close();
  }

  onSave(x, y, z) {
    this.shiftCartesianGridByValues(new Vector3(x * 10, y * 10, z * 10));
  }

  resetToDefault() {
    this.gridConfig = { ...DEFAULT_CARTESIAN_GRID_CONFIG };
    this.shiftCartesianGridByValues(new Vector3(0, 0, 0));
    this.callSetShowCartesianGrid();
  }

  shiftCartesianGridByPointer() {
    this.shiftGrid = true;
    this.eventDisplay.getUIManager().shiftCartesianGridByPointer();
    // Drop any subscriptions from a previous shift before starting a new one.
    this.clearShiftSubscriptions();
    this.originChangedSub = this.eventDisplay
      .getThreeManager()
      .originChanged.subscribe((intersect) => {
        this.translateGrid(intersect);
      });
    // `stopShifting` may emit synchronously during `subscribe`, in which case
    // the handler runs before `stopShiftingSub` has been assigned. Track that
    // with a flag so the teardown still happens (and never dereferences null).
    let stoppedDuringSubscribe = false;
    this.stopShiftingSub = this.eventDisplay
      .getThreeManager()
      .stopShifting.subscribe((stop) => {
        if (!stop) {
          return;
        }
        if (this.stopShiftingSub) {
          this.clearShiftSubscriptions();
        } else {
          stoppedDuringSubscribe = true;
        }
      });
    if (stoppedDuringSubscribe) {
      this.clearShiftSubscriptions();
    }
    // The dialog closes here, but the clicks that move the grid come after, so
    // these subscriptions must outlive the component. They end when
    // `stopShifting` emits: on a right click, or when a new shift starts.
    this.onClose();
  }

  /**
   * Unsubscribe from the grid-shifting subscriptions, if any are active.
   */
  private clearShiftSubscriptions() {
    this.originChangedSub?.unsubscribe();
    this.originChangedSub = null;
    this.stopShiftingSub?.unsubscribe();
    this.stopShiftingSub = null;
  }

  shiftCartesianGridByValues(position: Vector3) {
    this.translateGrid(position);
    this.eventDisplay.getThreeManager().originChangedEmit(position);
  }

  translateGrid(position: Vector3) {
    const finalPos = position;
    const initialPos = this.cartesianPos;
    const difference = new Vector3(
      finalPos.x - initialPos.x,
      finalPos.y - initialPos.y,
      finalPos.z - initialPos.z,
    );
    this.eventDisplay.getUIManager().translateCartesianGrid(difference.clone());
    this.eventDisplay
      .getUIManager()
      .translateCartesianLabels(difference.clone());
    this.cartesianPos = finalPos;
  }

  addXYPlanes(zDistance: Event) {
    this.gridConfig.zDistance = Number(
      (zDistance.target as HTMLInputElement).value,
    );
    this.callSetShowCartesianGrid();
  }

  addYZPlanes(xDistance: Event) {
    this.gridConfig.xDistance = Number(
      (xDistance.target as HTMLInputElement).value,
    );
    this.callSetShowCartesianGrid();
  }

  addZXPlanes(yDistance: Event) {
    this.gridConfig.yDistance = Number(
      (yDistance.target as HTMLInputElement).value,
    );
    this.callSetShowCartesianGrid();
  }

  changeSparsity(sparsity: Event) {
    this.gridConfig.sparsity = Number(
      (sparsity.target as HTMLInputElement).value,
    );
    this.callSetShowCartesianGrid();
  }

  showXYPlanes(change: MatCheckboxChange) {
    this.gridConfig.showXY = change.checked;
    this.callSetShowCartesianGrid();
  }

  showYZPlanes(change: MatCheckboxChange) {
    this.gridConfig.showYZ = change.checked;
    this.callSetShowCartesianGrid();
  }

  showZXPlanes(change: MatCheckboxChange) {
    this.gridConfig.showZX = change.checked;
    this.callSetShowCartesianGrid();
  }

  callSetShowCartesianGrid() {
    this.eventDisplay
      .getUIManager()
      .setShowCartesianGrid(
        this.showCartesianGrid,
        this.scale,
        this.gridConfig,
      );
  }

  // helper function to calculate number of planes
  calcPlanes(dis: number) {
    return Math.max(
      0,
      1 + 2 * Math.floor((dis * 10) / (this.scale * this.gridConfig.sparsity)),
    );
  }
}
