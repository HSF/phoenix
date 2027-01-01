import {
  ChangeDetectorRef,
  Component,
  type OnDestroy,
  type OnInit,
  Input,
} from '@angular/core';
import type { Mesh } from 'three';
import type { SelectionManager } from 'phoenix-event-display';
import { EventDisplayService } from '../../../../services/event-display.service';

@Component({
  standalone: false,
  selector: 'app-object-selection-overlay',
  templateUrl: './object-selection-overlay.component.html',
  styleUrls: ['./object-selection-overlay.component.scss'],
})
export class ObjectSelectionOverlayComponent implements OnInit, OnDestroy {
  // Attributes for displaying the information of selected objects
  @Input() hiddenSelectedInfo: boolean;
  selectedObject = { name: 'Object', attributes: [] };
  selectedObjects: Mesh[] = [];
  private selectionManager: SelectionManager;
  private unsubscribes: (() => void)[] = [];

  constructor(
    private eventDisplay: EventDisplayService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.eventDisplay.allowSelection(this.selectedObject);

    this.selectionManager = this.eventDisplay
      .getThreeManager()
      .getSelectionManager();
    this.selectedObjects = Array.from(
      this.selectionManager.getSelectedObjects(),
    );
    this.unsubscribes.push(
      this.selectionManager
        .getSelectedObjectsObservable()
        .onUpdate((objects) => {
          this.selectedObjects = objects;
          this.cdr.detectChanges();
        }),
    );
  }

  ngOnDestroy() {
    this.unsubscribes.forEach((unsubscribe) => unsubscribe?.());
  }

  /**
   * Display name for a selected object.
   * @param object Selected mesh object.
   * @returns Object name, or a fallback for unnamed objects.
   */
  objectName(object: Mesh): string {
    return object.name || 'Unnamed object';
  }

  /**
   * Track selected objects by uuid so list rows stay stable.
   * @param index Row index.
   * @param object Selected mesh object.
   * @returns Object uuid.
   */
  trackByUuid(index: number, object: Mesh): string {
    return object.uuid;
  }

  /**
   * Deselect a single sticky-selected object.
   * @param object Object to remove from the selection.
   */
  deselectObject(object: Mesh): void {
    this.selectionManager.deselectObject(object);
  }

  /**
   * Clear all sticky-selected objects.
   */
  clearSelection(): void {
    this.selectionManager.clearAllSelections();
  }
}
