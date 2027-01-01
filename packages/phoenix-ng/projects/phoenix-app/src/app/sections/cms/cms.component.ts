import { Component, type OnInit, type OnDestroy } from '@angular/core';
import {
  type Configuration,
  PresetView,
  CMSLoader,
  PhoenixMenuNode,
  LOAD_ERROR_EVENT,
  type LoadErrorEvent,
} from 'phoenix-event-display';
import {
  EventDataFormat,
  type EventDataImportOption,
  EventDisplayService,
} from 'phoenix-ui-components';

@Component({
  standalone: false, // this is now required when using NgModule
  selector: 'app-cms',
  templateUrl: './cms.component.html',
  styleUrls: ['./cms.component.scss'],
})
export class CMSComponent implements OnInit, OnDestroy {
  phoenixMenuRoot: PhoenixMenuNode = new PhoenixMenuNode(
    'Phoenix Menu',
    'phoenix-menu',
  );
  loaded = false;
  loadingProgress = 0;
  eventDataImportOptions: EventDataImportOption[] = [
    EventDataFormat.JSON,
    EventDataFormat.IG,
  ];

  /** Prevents callbacks on destroyed component */
  private isDestroyed = false;

  constructor(private eventDisplay: EventDisplayService) {}

  ngOnDestroy() {
    this.isDestroyed = true;
  }

  ngOnInit(): void {
    const cmsLoader = new CMSLoader();

    const configuration: Configuration = {
      eventDataLoader: cmsLoader,
      presetViews: [
        new PresetView('Left View', [0, 0, -12000], [0, 0, 0], 'left-cube'),
        new PresetView('Center View', [-500, 12000, 0], [0, 0, 0], 'top-cube'),
        new PresetView('Right View', [0, 0, 12000], [0, 0, 0], 'right-cube'),
      ],
      defaultView: [4000, 0, 4000, 0, 0, 0],
      phoenixMenuRoot: this.phoenixMenuRoot,
    };

    this.eventDisplay.init(configuration);

    this.eventDisplay.loadRootJSONGeometry(
      'https://root.cern/js/files/geom/cms.json.gz',
      'CMS Detector',
      undefined,
      10,
      true,
    );

    const igFile = 'assets/files/cms/Hto4l_120-130GeV.ig';
    cmsLoader.readIgArchive(
      igFile,
      (allEvents: any[]) => {
        if (this.isDestroyed) return;
        const allEventsData = cmsLoader.getAllEventsData(allEvents);
        this.eventDisplay.parsePhoenixEvents(allEventsData);
      },
      undefined,
      (error: Error) => {
        if (this.isDestroyed) return;
        this.eventDisplay
          .getInfoLogger()
          .add('Could not load the CMS event data.', 'Error');
        const loadError: LoadErrorEvent = {
          source: 'event',
          url: igFile,
          reason: error.message,
        };
        this.eventDisplay.emit(LOAD_ERROR_EVENT, loadError);
      },
    );

    this.eventDisplay.getLoadingManager().addProgressListener((progress) => {
      if (!this.isDestroyed) {
        this.loadingProgress = progress;
      }
    });

    this.eventDisplay.getLoadingManager().addLoadListenerWithCheck(() => {
      if (!this.isDestroyed) {
        this.loaded = true;
      }
    });
  }
}
