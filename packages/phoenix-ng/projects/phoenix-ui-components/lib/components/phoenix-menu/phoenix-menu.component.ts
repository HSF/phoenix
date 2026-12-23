import { Component, HostListener, Input } from '@angular/core';
import type { PhoenixMenuNode } from 'phoenix-event-display';
import { MatDialog } from '@angular/material/dialog';
import { ShortcutsDialogComponent } from './shortcuts-dialog/shortcuts-dialog.component';

@Component({
  standalone: false,
  selector: 'app-phoenix-menu',
  templateUrl: './phoenix-menu.component.html',
  styleUrls: ['./phoenix-menu.component.scss'],
})
export class PhoenixMenuComponent {
  @Input() rootNode: PhoenixMenuNode;
  isMenuHidden = false;

  constructor(private dialog: MatDialog) {}

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (
      event.shiftKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.key.toLowerCase() === 'm'
    ) {
      this.isMenuHidden = !this.isMenuHidden;
    }
  }

  openShortcutsDialog() {
    this.dialog.open(ShortcutsDialogComponent, {
      panelClass: 'dialog',
    });
  }
}
