import type { OnDestroy, OnInit } from '@angular/core';
import type { Overlay } from '@angular/cdk/overlay';
import type { EventDisplayService } from '../../services/event-display.service';
import type { OverlayCascadeService } from '../../services/overlay-cascade.service';
import { CollectionsInfoComponent } from './collections-info/collections-info.component';
import { EtaPhiPanelComponent } from './eta-phi-panel/eta-phi-panel.component';
import { EventBrowserComponent } from './event-browser/event-browser.component';
import { GeometryBrowserComponent } from './geometry-browser/geometry-browser.component';
import { HistogramPanelComponent } from './histogram-panel/histogram-panel.component';
import { InfoPanelComponent } from './info-panel/info-panel.component';
import { KinematicsPanelComponent } from './kinematics-panel/kinematics-panel.component';
import { MasterclassPanelComponent } from './masterclass-panel/masterclass-panel.component';

type OverlayComponent = OnInit & OnDestroy;

/**
 * The ui-menu components that open their window in a CDK overlay. Each one
 * must dispose the OverlayRef it creates, or its host and pane elements stay
 * in the overlay container after the component is destroyed.
 */
const mockEventDisplay = {
  getCollections: jest.fn(() => ({})),
  listenToDisplayedEventChange: jest.fn(() => jest.fn()),
} as unknown as EventDisplayService;

const components: [
  string,
  (overlay: Overlay, cascade: OverlayCascadeService) => OverlayComponent,
][] = [
  [
    'CollectionsInfoComponent',
    (o) => new CollectionsInfoComponent(o, mockEventDisplay),
  ],
  ['EtaPhiPanelComponent', (o, c) => new EtaPhiPanelComponent(o, c)],
  ['EventBrowserComponent', (o) => new EventBrowserComponent(o)],
  ['GeometryBrowserComponent', (o) => new GeometryBrowserComponent(o)],
  ['HistogramPanelComponent', (o) => new HistogramPanelComponent(o)],
  ['InfoPanelComponent', (o, c) => new InfoPanelComponent(o, c)],
  ['KinematicsPanelComponent', (o, c) => new KinematicsPanelComponent(o, c)],
  ['MasterclassPanelComponent', (o) => new MasterclassPanelComponent(o)],
];

describe('ui-menu overlay components', () => {
  let overlayWindow: { instance: any; destroy: jest.Mock };
  let overlayRef: { attach: jest.Mock; dispose: jest.Mock };
  let overlay: Overlay;
  let cascade: OverlayCascadeService;

  beforeEach(() => {
    overlayWindow = { instance: {}, destroy: jest.fn() };
    overlayRef = {
      attach: jest.fn(() => overlayWindow),
      dispose: jest.fn(),
    };
    const positionBuilder: any = {};
    for (const method of ['position', 'global', 'bottom', 'right', 'top']) {
      positionBuilder[method] = jest.fn(() => positionBuilder);
    }
    overlay = {
      ...positionBuilder,
      create: jest.fn(() => overlayRef),
    } as unknown as Overlay;
    cascade = {
      getCascadePositionStrategy: jest.fn(() => ({})),
    } as unknown as OverlayCascadeService;
  });

  describe.each(components)('%s', (_name, createComponent) => {
    it('should destroy its window and dispose its overlay on destroy', () => {
      const component = createComponent(overlay, cascade);
      component.ngOnInit();

      component.ngOnDestroy();

      expect(overlayWindow.destroy).toHaveBeenCalledTimes(1);
      expect(overlayRef.dispose).toHaveBeenCalledTimes(1);
    });

    it('should not throw when destroyed before init', () => {
      const component = createComponent(overlay, cascade);

      expect(() => component.ngOnDestroy()).not.toThrow();
    });
  });
});
