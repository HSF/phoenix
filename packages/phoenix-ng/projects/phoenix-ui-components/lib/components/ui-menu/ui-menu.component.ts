import { Component, HostListener, Input } from '@angular/core';
import {
  EventDataFormat,
  type EventDataImportOption,
} from '../../services/extras/event-data-import';
import { defaultAnimationPresets } from './animate-camera/animate-camera.component';
import type {
  HistogramConfig,
  KinematicsConfig,
  MasterclassConfig,
} from 'phoenix-event-display';

export interface UIMenuConfig {
  showVRToggle?: boolean;
  showARToggle?: boolean;
  showShareLink?: boolean;
  showPerformanceToggle?: boolean;
  showGeometryBrowser?: boolean;
  showObjectClipping?: boolean;
  showOverlayView?: boolean;
  showAnimateEvent?: boolean;
  showAnimateCamera?: boolean;
  showCollectionsInfo?: boolean;
  showMakePicture?: boolean;
  showObjectSelection?: boolean;
  showInfoPanel?: boolean;
  showEventBrowser?: boolean;
  showEtaPhiPanel?: boolean;
  showKinematicsPanel?: boolean;
  showMasterclassPanel?: boolean;
  showHistogramPanel?: boolean;
  showCommandPalette?: boolean;
}

export const defaultUIMenuConfig: UIMenuConfig = {
  showVRToggle: true,
  showARToggle: true,
  showShareLink: true,
  showPerformanceToggle: true,
  showGeometryBrowser: true,
  showObjectClipping: true,
  showOverlayView: true,
  showAnimateEvent: true,
  showAnimateCamera: true,
  showCollectionsInfo: true,
  showMakePicture: true,
  showObjectSelection: true,
  showInfoPanel: true,
  showEventBrowser: true,
  showEtaPhiPanel: true,
  showKinematicsPanel: true,
  showMasterclassPanel: false,
  showHistogramPanel: false,
  showCommandPalette: true,
};

@Component({
  standalone: false,
  selector: 'app-ui-menu',
  templateUrl: './ui-menu.component.html',
  styleUrls: ['./ui-menu.component.scss'],
})
export class UiMenuComponent {
  @Input()
  eventDataImportOptions: EventDataImportOption[] =
    Object.values(EventDataFormat);

  @Input()
  animationPresets = defaultAnimationPresets;
  @Input()
  histogramConfig?: HistogramConfig;

  @Input()
  uiConfig: UIMenuConfig = { ...defaultUIMenuConfig };

  @Input()
  kinematicsConfig?: KinematicsConfig;

  @Input()
  masterclassConfig?: MasterclassConfig;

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
      event.code === 'KeyF'
    ) {
      if (document.fullscreenElement) {
        document.exitFullscreen?.()?.catch(() => {});
      } else {
        document.documentElement.requestFullscreen?.()?.catch(() => {});
      }
    }
  }
}
