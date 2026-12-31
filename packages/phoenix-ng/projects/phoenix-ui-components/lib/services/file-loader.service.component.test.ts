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

describe('FileLoaderService.loadEvent', () => {
  const eventDisplay = {} as EventDisplayService;
  let service: FileLoaderService;
  let makeRequest: jest.SpyInstance;
  let loadJSONEvent: jest.SpyInstance;
  let loadJiveXMLEvent: jest.SpyInstance;

  beforeEach(() => {
    service = new FileLoaderService();
    makeRequest = jest
      .spyOn(service, 'makeRequest')
      .mockImplementation(async (_url, _type, onData) => {
        onData('event data');
        return false;
      });
    loadJSONEvent = jest
      .spyOn(service, 'loadJSONEvent')
      .mockImplementation(() => {});
    loadJiveXMLEvent = jest
      .spyOn(service, 'loadJiveXMLEvent')
      .mockImplementation(() => {});
  });

  it.each([
    ['https://example.org/event.json?v=2', 'text', 'json'],
    ['https://example.org/event.xml#run1', 'text', 'xml'],
    ['events.json.zip#1', 'blob', 'json'],
    ['https://example.org/event.xml.zip?token=a.b', 'blob', 'xml'],
    ['event.json?name=other.xml#preview.zip', 'text', 'json'],
  ])(
    'should detect the type of %s from its path only',
    async (url, responseType, type) => {
      await service.loadEvent(url, eventDisplay);

      // The full URL, query and fragment included, is still requested
      expect(makeRequest).toHaveBeenCalledWith(
        url,
        responseType,
        expect.any(Function),
        {},
      );
      expect(loadJSONEvent).toHaveBeenCalledTimes(type === 'json' ? 1 : 0);
      expect(loadJiveXMLEvent).toHaveBeenCalledTimes(type === 'xml' ? 1 : 0);
    },
  );
});

describe('FileLoaderService JiveXML loading', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it.each([
    ['truncated JiveXML', '<Event><Track>', true],
    ['complete JiveXML', '<Event eventNumber="42"/>', false],
  ])('handles %s', async (_label, xml, hasError) => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      text: async () => xml,
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const render = jest.fn();
    const eventDisplay = {
      configuration: {},
      buildEventDataFromJSON: render,
    } as unknown as EventDisplayService;

    await expect(
      new FileLoaderService().loadEvent(
        'https://example.org/event.xml',
        eventDisplay,
      ),
    ).resolves.toBe(hasError);
    if (hasError) {
      expect(render).not.toHaveBeenCalled();
    } else {
      expect(render).toHaveBeenCalledWith(
        expect.objectContaining({ eventNumber: '42' }),
      );
    }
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
