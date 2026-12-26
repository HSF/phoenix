import JSZip from 'jszip';
import { FileLoaderService } from './file-loader.service';
import { EventDisplayService } from './event-display.service';

describe.skip('FileLoaderService', () => {
  let service: FileLoaderService;
  let mockEventDisplay: any;

  const mockFileLoaderService = {
    loadEvent: jest.fn(),
    loadJSONEvent: jest.fn(),
    loadJiveXMLEvent: jest.fn(),
  };

  beforeEach(() => {
    mockEventDisplay = {};
  });

  it('should load event based on file type', () => {
    jest
      .spyOn(FileLoaderService.prototype, 'makeRequest')
      .mockImplementation(
        (
          _arg1: string,
          _arg2: 'json' | 'text' | 'blob',
          onData: (data: any) => void,
        ) => {
          onData('test');
          return true;
        },
      );
    jest.spyOn(FileLoaderService.prototype, 'loadJSONEvent');
    service.loadEvent(
      'https://example.com/event_data/test.json',
      mockEventDisplay,
    );
    expect(mockFileLoaderService.loadJSONEvent).toHaveBeenCalled();

    jest.spyOn(FileLoaderService.prototype, 'loadJiveXMLEvent');
    service.loadEvent(
      'https://example.com/event_data/test.xml',
      mockEventDisplay,
    );
    expect(mockFileLoaderService.loadJiveXMLEvent).toHaveBeenCalled();

    jest.spyOn(FileLoaderService.prototype, 'loadEvent');
    service.reloadLastEvents(mockEventDisplay);
    expect(mockFileLoaderService.loadEvent).toHaveBeenCalledWith(
      'https://example.com/event_data/test.xml',
    );
  });
});

describe('FileLoaderService.unzip', () => {
  const service = new FileLoaderService();
  const eventJSON = '{"event":{}}';

  const zipOf = (build: (zip: JSZip) => void) => {
    const zip = new JSZip();
    build(zip);
    return zip.generateAsync({ type: 'arraybuffer' });
  };

  it('should read the file of an archive', async () => {
    const data = await zipOf((zip) => zip.file('event.json', eventJSON));
    await expect(service.unzip(data)).resolves.toBe(eventJSON);
  });

  it('should read a file stored in a folder', async () => {
    const data = await zipOf((zip) =>
      zip.folder('events').file('event.json', eventJSON),
    );
    await expect(service.unzip(data)).resolves.toBe(eventJSON);
  });

  it('should reject an archive without any file', async () => {
    const data = await zipOf((zip) => zip.folder('events'));
    await expect(service.unzip(data)).rejects.toThrow(
      'Zip archive does not contain any file',
    );
  });
});
