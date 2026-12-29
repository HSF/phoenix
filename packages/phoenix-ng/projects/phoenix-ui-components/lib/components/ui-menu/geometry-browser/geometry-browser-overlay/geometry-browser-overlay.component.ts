import { Component, type OnInit, type OnDestroy, Input } from '@angular/core';
import { ActiveVariable } from 'phoenix-event-display';
import { EventDisplayService } from '../../../../services/event-display.service';
import { Object3D, type Object3DEventMap } from 'three';

@Component({
  standalone: false,
  selector: 'app-geometry-browser-overlay',
  templateUrl: './geometry-browser-overlay.component.html',
  styleUrls: ['./geometry-browser-overlay.component.scss'],
})
export class GeometryBrowserOverlayComponent implements OnInit, OnDestroy {
  @Input() browseDetectorParts: boolean;
  selectedCollection: string;
  showingCollection: any;
  searchQuery = '';
  activeObject: ActiveVariable<string>;
  children: Object3D<Object3DEventMap>[];
  private unsubscribe: () => void;

  constructor(private eventDisplay: EventDisplayService) {}

  ngOnInit() {
    this.children = this.eventDisplay
      .getThreeManager()
      .getSceneManager()
      .getGeometries().children;

    this.activeObject = this.eventDisplay.getActiveObjectId();
    this.unsubscribe = this.activeObject.onUpdate((value: string) => {
      if (document.getElementById(value)) {
        document.getElementById(value).scrollIntoView(false);
      }
    });
  }

  ngOnDestroy() {
    this.unsubscribe?.();
  }

  changeCollection(selectedCollection: string) {
    this.selectedCollection = selectedCollection;
    this.searchQuery = '';
    for (const child of this.children) {
      if (child.name === this.selectedCollection) {
        this.showingCollection = child.children;
        break;
      }
    }
  }

  get filteredCollection(): {
    object: Object3D<Object3DEventMap>;
    index: number;
  }[] {
    if (!this.showingCollection) {
      return [];
    }
    const entries = (this.showingCollection as Object3D<Object3DEventMap>[]).map(
      (object, index) => ({ object, index }),
    );
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) {
      return entries;
    }
    return entries.filter(({ object }) =>
      (object.name ?? '').toLowerCase().includes(query),
    );
  }

  lookAtObject(uuid: string) {
    if (uuid) {
      this.activeObject.update(uuid);
      this.eventDisplay.lookAtObject(uuid, true);
    }
  }

  highlightObject(uuid: string) {
    if (uuid) {
      this.activeObject.update(uuid);
      this.eventDisplay.highlightObject(uuid, true);
    }
  }

  enableHighlighting() {
    this.eventDisplay.enableHighlighting();
  }

  disableHighlighting() {
    this.eventDisplay.disableHighlighting();
  }
}
