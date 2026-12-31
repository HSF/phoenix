import { Injectable } from '@angular/core';
import JSZip from 'jszip';
import { EventDisplayService } from './event-display.service';
import { JiveXMLLoader } from 'phoenix-event-display';

/**
 * Service makeing file loading easier
 */
@Injectable({
  providedIn: 'root',
})
export class FileLoaderService {
  private lastEventsURL: string = '';
  private lastEventsOptions: any = {};

  async unzip(data: ArrayBuffer) {
    const archive = new JSZip();
    await archive.loadAsync(data);
    // Folders are entries of the archive too (e.g. "events/" when the event
    // file is stored in a folder), so only look at the files.
    const files = Object.values(archive.files).filter((entry) => !entry.dir);
    if (files.length === 0) {
      throw new Error('Zip archive does not contain any file');
    }
    if (files.length > 1) {
      console.error(
        'Zip archive contains more than one file. Ignoring all but first',
      );
    }
    return files[0].async('string');
  }

  // returns whether an error was found
  async makeRequest(
    urlPath: string,
    responseType: 'json' | 'text' | 'blob',
    onData: (data: any) => void,
    options: any = {},
  ): Promise<boolean> {
    try {
      const res = await fetch(urlPath, options);
      if (!res.ok) {
        console.error(
          `Request failed for ${urlPath}: ${res.status} ${res.statusText}`,
        );
        return true;
      }
      if (responseType === 'blob') {
        const buf = await res.arrayBuffer();
        const unzipped = await this.unzip(buf);
        onData(unzipped);
      } else {
        const data = await res[responseType]();
        onData(data);
      }
      return false;
    } catch (error) {
      console.error(error);
      return true;
    }
  }

  loadJSONEvent(eventData: string, eventDisplay: EventDisplayService) {
    eventDisplay.parsePhoenixEvents(JSON.parse(eventData));
  }

  loadJiveXMLEvent(eventData: string, eventDisplay: EventDisplayService) {
    let jiveXMLLoader = undefined;

    if (eventDisplay.configuration.eventDataLoader instanceof JiveXMLLoader) {
      jiveXMLLoader = eventDisplay.configuration
        .eventDataLoader as JiveXMLLoader;
    } else {
      jiveXMLLoader = new JiveXMLLoader();
    }

    jiveXMLLoader.process(eventData);
    const processedEventData = jiveXMLLoader.getEventData();
    if (!processedEventData) {
      throw new Error('Could not parse JiveXML event file.');
    }
    eventDisplay.buildEventDataFromJSON(processedEventData);
  }

  async loadEvent(
    file: string,
    eventDisplay: EventDisplayService,
    options: any = {},
  ): Promise<boolean> {
    this.lastEventsURL = file;
    this.lastEventsOptions = options;
    // Detect the file type from the path only, so a query string or fragment
    // (e.g. "event.json?v=2") doesn't hide it, but still request the full URL.
    const [filePath] = file.split(/[?#]/, 1);
    const isZip = filePath.endsWith('.zip');
    const rawfile = isZip ? filePath.slice(0, -'.zip'.length) : filePath;
    return this.makeRequest(
      file,
      isZip ? 'blob' : 'text',
      (eventData) => {
        switch (rawfile.split('.').pop()) {
          case 'xml':
            this.loadJiveXMLEvent(eventData, eventDisplay);
            break;
          case 'json':
            this.loadJSONEvent(eventData, eventDisplay);
            break;
        }
      },
      options,
    );
  }

  reloadLastEvents(eventDisplay: EventDisplayService) {
    if (this.lastEventsURL.length > 0) {
      // Force ignoring caches when reloading for live cycling
      const reloadOptions = {
        ...(this.lastEventsOptions || {}),
        cache: 'no-store',
      };
      this.loadEvent(this.lastEventsURL, eventDisplay, reloadOptions);
    }
  }
}
