import { Component, Input, type OnChanges } from '@angular/core';
import { type PhoenixMenuNode, SceneManager } from 'phoenix-event-display';
import { MatDialog } from '@angular/material/dialog';
import { ShortcutsDialogComponent } from './shortcuts-dialog/shortcuts-dialog.component';

@Component({
  standalone: false,
  selector: 'app-phoenix-menu',
  templateUrl: './phoenix-menu.component.html',
  styleUrls: ['./phoenix-menu.component.scss'],
})
export class PhoenixMenuComponent implements OnChanges {
  @Input() rootNode: PhoenixMenuNode;
  allExpanded = false;

  constructor(private dialog: MatDialog) {}

  ngOnChanges() {
    this.allExpanded = false;
  }

  get hasExpandableNodes(): boolean {
    return (
      this.rootNode?.children?.some(
        (child) =>
          child.name !== SceneManager.GEOMETRIES_ID &&
          child.children.length > 0,
      ) ?? false
    );
  }

  toggleExpandAll() {
    const expandable = this.getExpandableDescendants(this.rootNode);
    const shouldExpand = !this.allExpanded;
    if (shouldExpand && this.rootNode) {
      this.rootNode.childrenActive = true;
    }
    for (const node of expandable) {
      node.childrenActive = shouldExpand;
    }
    this.allExpanded = expandable.length > 0 && shouldExpand;
  }

  private getExpandableDescendants(root?: PhoenixMenuNode): PhoenixMenuNode[] {
    if (!root) {
      return [];
    }
    const result: PhoenixMenuNode[] = [];
    const stack = root.children.filter(
      (child) => child.name !== SceneManager.GEOMETRIES_ID,
    );
    while (stack.length > 0) {
      const current = stack.pop()!;
      if (current.children.length > 0) {
        result.push(current);
        stack.push(...current.children);
      }
    }
    return result;
  }

  openShortcutsDialog() {
    this.dialog.open(ShortcutsDialogComponent, {
      panelClass: 'dialog',
    });
  }
}
