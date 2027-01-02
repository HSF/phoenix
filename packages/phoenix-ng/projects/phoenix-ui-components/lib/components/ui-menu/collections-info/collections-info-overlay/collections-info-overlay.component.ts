import {
  Component,
  ElementRef,
  Input,
  type OnInit,
  type OnDestroy,
} from '@angular/core';
import {
  ActiveVariable,
  PrettySymbols,
  SceneManager,
} from 'phoenix-event-display';
import { EventDisplayService } from '../../../../services/event-display.service';

@Component({
  standalone: false,
  selector: 'app-collections-info-overlay',
  templateUrl: './collections-info-overlay.component.html',
  styleUrls: ['./collections-info-overlay.component.scss'],
})
export class CollectionsInfoOverlayComponent implements OnInit, OnDestroy {
  @Input() showObjectsInfo: boolean;
  /** Columns to exclude from the collection info table. */
  @Input() excludedColumns: string[] = [
    'uuid',
    'hits',
    'isCut',
    'labelText',
    '_instanceId',
    '_position',
    'index',
  ];
  hideInvisible: boolean;
  searchQuery: string = '';
  collections: { type: string; collections: string[] }[];
  selectedCollection = '';
  showingCollection: any;
  collectionColumns: string[];
  getPrettySymbol = PrettySymbols.getPrettySymbol;
  activeObject: ActiveVariable<string>;
  private unsubscribes: (() => void)[] = [];
  /** Show the new event's objects, or clear the table if it can't. */
  private refreshTable() {
    const isAvailable = this.collections?.some(({ collections }) =>
      collections.includes(this.selectedCollection),
    );
    if (this.showObjectsInfo && isAvailable) {
      this.changeCollection(this.selectedCollection);
    } else {
      this.selectedCollection = '';
      this.showingCollection = undefined;
      this.collectionColumns = [];
    }
  }

  /** Index of each shown row's object in its collection, kept when the table is sorted. */
  private collectionIndices = new WeakMap<object, number>();

  /** Cells whose long list is shown in full, by row and column. */
  private expandedCells = new WeakMap<object, Set<string>>();

  /** Lists whose formatted text is longer than this are collapsed. */
  static readonly MAX_INLINE_LENGTH = 40;

  constructor(
    private elementRef: ElementRef,
    private eventDisplay: EventDisplayService,
  ) {}

  ngOnInit() {
    const updateCollections = () => {
      const collectionsGrouped: { [key: string]: string[] } =
        this.eventDisplay.getCollections();
      if (collectionsGrouped) {
        this.collections = Object.entries(collectionsGrouped).map(
          ([type, collections]: [string, string[]]) => ({
            type,
            collections,
          }),
        );
      }
    };

    updateCollections();

    this.unsubscribes.push(
      this.eventDisplay.listenToDisplayedEventChange(() => {
        updateCollections();
        this.refreshTable();
      }),
      this.eventDisplay.listenToStateChange(() => {
        if (this.showingCollection) {
          this.updateCutRows();
        }
      }),
    );

    this.activeObject = this.eventDisplay.getActiveObjectId();
    this.unsubscribes.push(
      this.activeObject.onUpdate((value: string) => {
        if (document.getElementById(value)) {
          document.getElementById(value).scrollIntoView(false);
        }
      }),
    );
  }

  ngOnDestroy() {
    this.unsubscribes.forEach((unsubscribe) => unsubscribe?.());
  }

  changeCollection(selectedCollection: string) {
    this.selectedCollection = selectedCollection;
    this.searchQuery = '';

    this.showingCollection = (
      this.eventDisplay.getCollection(selectedCollection) ?? []
    ).map((object: any, index: number) => {
      const row = { ...object };
      this.collectionIndices.set(row, index);
      return row;
    });
    this.updateCutRows();

    this.collectionColumns =
      this.showingCollection.length > 0
        ? Object.keys(this.showingCollection[0]).filter(
            (column) => !this.excludedColumns.includes(column),
          )
        : [];
  }

  /** Mark the rows whose objects are hidden by filtering, keeping their order. */
  private updateCutRows() {
    // Searching the scene for each row would be slow for large collections
    const sceneObjects = new Map<string, any>();
    this.getEventDataGroup()?.traverse((object: any) =>
      sceneObjects.set(object.uuid, object),
    );

    for (const row of this.showingCollection) {
      row.isCut = this.isObjectCut(row, sceneObjects.get(row.uuid));
    }
  }

  /**
   * Returns true if the given row matches the current search query across displayed columns.
   */
  matchesSearch(object: any): boolean {
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) {
      return true;
    }
    return (this.collectionColumns ?? []).some((column) => {
      const value = object[column];
      return (
        value != null &&
        String(this.formatValue(value)).toLowerCase().includes(query)
      );
    });
  }

  /**
   * Check whether an object is hidden by filtering.
   * For InstancedMesh CaloCells, checks the instance matrix for zero-scale.
   */
  private isObjectCut(object: any, sceneObject: any): boolean {
    if (!sceneObject) return false;

    // InstancedMesh: check if instance matrix is zero-scale
    if (
      sceneObject.userData?._isInstancedCaloCells &&
      object._instanceId !== undefined
    ) {
      if (!sceneObject.userData._originalMatrices) {
        return false; // No filtering applied yet — all visible
      }
      const arr = sceneObject.instanceMatrix.array;
      const off = object._instanceId * 16;
      // Zero-scale matrix has diagonal elements [0],[5],[10] = 0
      return arr[off] === 0 && arr[off + 5] === 0 && arr[off + 10] === 0;
    }

    return !sceneObject.visible;
  }

  sort(column: string, order: string) {
    if (order === 'asc')
      this.showingCollection.sort((a, b) => (a[column] < b[column] ? -1 : 1));
    else
      this.showingCollection.sort((a, b) => (a[column] > b[column] ? -1 : 1));
  }

  lookAtObject(uuid: string) {
    if (uuid) {
      this.activeObject.update(uuid);
      this.eventDisplay.lookAtObject(uuid);
    }
  }

  highlightObject(uuid: string) {
    if (uuid) {
      this.activeObject.update(uuid);
      this.eventDisplay.highlightObject(uuid);
    }
  }

  enableHighlighting() {
    this.eventDisplay.enableHighlighting();
  }

  disableHighlighting() {
    this.eventDisplay.disableHighlighting();
  }

  toggleInvisible(checked: boolean) {
    this.hideInvisible = checked;
  }

  get totalRowCount(): number {
    return this.showingCollection?.length ?? 0;
  }

  get visibleRowCount(): number {
    if (!this.showingCollection) {
      return 0;
    }
    return this.showingCollection.filter((object: any) =>
      this.isRowShown(object),
    ).length;
  }

  /** Whether a row is shown, so that the table and the row count agree. */
  isRowShown(object: any): boolean {
    return !(object.isCut && this.hideInvisible) && this.matchesSearch(object);
  }

  formatValue(value: any): string {
    if (typeof value === 'number') {
      return Number.isInteger(value) ? String(value) : value.toFixed(2);
    }
    if (Array.isArray(value)) {
      // Handles nested arrays too, e.g. track `pos`: an array of [x, y, z]
      // points, so each element is itself an array, not a number.
      return `[${value.map((v) => this.formatValue(v)).join(', ')}]`;
    }
    // Vector-like objects (e.g. THREE.Vector3), which otherwise stringify
    // to the unhelpful "[object Object]".
    if (
      value &&
      typeof value === 'object' &&
      typeof value.x === 'number' &&
      typeof value.y === 'number'
    ) {
      const parts = [value.x, value.y, value.z].filter(
        (v) => typeof v === 'number',
      );
      return `[${parts.map((v) => this.formatValue(v)).join(', ')}]`;
    }
    return String(value);
  }

  /**
   * Whether a value is a list too long to show inline, such as a track's
   * `pos` (all its points). These are collapsed to a summary by default
   * so that one column does not push the rows far apart.
   */
  isLongValue(value: any): boolean {
    return (
      Array.isArray(value) &&
      value.length > 1 &&
      this.formatValue(value).length >
        CollectionsInfoOverlayComponent.MAX_INLINE_LENGTH
    );
  }

  /** Short description of a long list, e.g. "37 points" or "120 values". */
  summarizeValue(value: any[]): string {
    const isPoints = value.every(
      (item) =>
        Array.isArray(item) ||
        (item && typeof item === 'object' && typeof item.x === 'number'),
    );
    const noun = isPoints ? 'point' : 'value';
    return `${value.length} ${noun}${value.length === 1 ? '' : 's'}`;
  }

  isExpanded(row: object, column: string): boolean {
    return this.expandedCells.get(row)?.has(column) ?? false;
  }

  /** Show or hide the full list in one cell. */
  toggleExpanded(row: object, column: string) {
    let columns = this.expandedCells.get(row);
    if (!columns) {
      columns = new Set<string>();
      this.expandedCells.set(row, columns);
    }
    if (!columns.delete(column)) {
      columns.add(column);
    }
  }

  addLabel(index: number, uuid: string) {
    const labelValue = this.elementRef.nativeElement.querySelector(
      `#label${index}`,
    ).value;
    if (this.selectedCollection) {
      // The table may be sorted, so the row number is not always the
      // object's index in its collection.
      const row = this.showingCollection?.[index];
      const indexInCollection = this.collectionIndices.get(row) ?? index;
      // Empty labelValue will remove the label object
      this.eventDisplay.addLabelToObject(
        labelValue,
        this.selectedCollection,
        indexInCollection,
        uuid,
      );
    }
  }

  private getEventDataGroup() {
    return this.eventDisplay
      .getThreeManager()
      .getSceneManager()
      .getScene()
      .getObjectByName(SceneManager.EVENT_DATA_ID);
  }
}
