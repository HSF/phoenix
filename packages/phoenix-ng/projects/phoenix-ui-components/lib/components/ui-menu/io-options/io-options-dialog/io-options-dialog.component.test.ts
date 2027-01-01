import JSZip from 'jszip';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CMSLoader, JiveXMLLoader } from 'phoenix-event-display';

import { IOOptionsDialogComponent } from './io-options-dialog.component';
import { MatDialogRef } from '@angular/material/dialog';
import { EventDisplayService } from '../../../../services/event-display.service';
import {
  EventDataFormat,
  type EventDataImportOption,
  ImportOption,
} from '../../../../services/extras/event-data-import';
import { PhoenixUIModule } from '../../../phoenix-ui.module';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

const mockFileList = (files: File[]): FileList => {
  const fileList: any = {
    length: files.length,
    item: (index: number) => files[index] || null,
    [Symbol.iterator]: () => files[Symbol.iterator](),
  };

  // Add array-like access
  files.forEach((file, index) => {
    fileList[index] = file;
  });

  return fileList as FileList;
};

describe('IoOptionsDialogComponent', () => {
  let component: IOOptionsDialogComponent;
  let fixture: ComponentFixture<IOOptionsDialogComponent>;

  const mockDialogRef = {
    close: jest.fn(),
  };

  const mockEventDisplayService = {
    buildEventDataFromJSON: jest.fn(),
    parsePhoenixEvents: jest.fn(),
    parseZipEventData: jest.fn(),
    parseOBJGeometry: jest.fn(),
    parsePhoenixDisplay: jest.fn(),
    parseGLTFGeometry: jest.fn(),
    exportPhoenixDisplay: jest.fn(),
    exportToOBJ: jest.fn(),
    getInfoLogger: () => ({
      add: jest.fn(),
    }),
  };

  beforeEach(() => {
    mockDialogRef.close.mockClear();
    mockEventDisplayService.buildEventDataFromJSON.mockClear();
    mockEventDisplayService.parseZipEventData.mockReset();

    TestBed.configureTestingModule({
      imports: [BrowserAnimationsModule, PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplayService,
        },
        {
          provide: MatDialogRef,
          useValue: mockDialogRef,
        },
      ],
      declarations: [IOOptionsDialogComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IOOptionsDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should close the IOOptionsDialog', () => {
    component.onClose();

    expect(mockDialogRef.close).toHaveBeenCalled();
  });

  it('should handle glTF file input', () => {
    const files = mockFileList([
      new File(['{}'], 'testfile.gltf', {
        type: 'application/json',
      }),
    ]);
    component.handleGLTFInput(files);
  });

  describe('handleFileInput', () => {
    beforeEach(() => {
      jest.spyOn(component, 'handleFileInput').mockImplementation(() => {});
    });

    it('should parse JiveXML event data from the file input callback', () => {
      const xml =
        '<Event eventNumber="42" runNumber="7" lumiBlock="3" dateTime="2026-01-01"/>';
      const file = new File([xml], 'testfile.xml', { type: 'text/xml' });

      component.handleJiveXMLDataInput(mockFileList([file]));

      expect(component.handleFileInput).toHaveBeenCalledWith(
        file,
        'xml',
        expect.any(Function),
      );
      const [, , parseJiveXML] = jest.mocked(component.handleFileInput).mock
        .calls[0];
      parseJiveXML(xml);

      expect(
        mockEventDisplayService.buildEventDataFromJSON,
      ).toHaveBeenCalledTimes(1);
      expect(
        mockEventDisplayService.buildEventDataFromJSON,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          eventNumber: '42',
          runNumber: '7',
          lumiBlock: '3',
          time: '2026-01-01',
        }),
      );
    });

    describe('handleFileInput sync', () => {
      afterEach(() => {
        expect(component.handleFileInput).toHaveBeenCalled();
      });

      it('should log error for wrong file', () => {
        const filesWrong = mockFileList([
          new File(['test data'], 'testfile.xml', {
            type: 'text/xml',
          }),
        ]);
        component.handleJSONEventDataInput(filesWrong);
      });

      it('should handle JSON event data input', () => {
        const files = mockFileList([
          new File(['{}'], 'testfile.json', {
            type: 'application/json',
          }),
        ]);
        component.handleJSONEventDataInput(files);
      });

      it('should handle OBJ file input', () => {
        const files = mockFileList([
          new File(['test data'], 'testfile.obj', {
            type: 'text/plain',
          }),
        ]);
        component.handleOBJInput(files);
      });

      it('should handle scene file input', () => {
        const files = mockFileList([
          new File(['test data'], 'testfile.phnx', {
            type: 'text/plain',
          }),
        ]);
        component.handleSceneInput(files);
      });

      it('should handle phoenix file input', () => {
        const files = mockFileList([
          new File(['{}'], 'testfile.phnx', {
            type: 'application/json',
          }),
        ]);
        component.handlePhoenixInput(files);
      });
    });
  });

  it('should close after the selected ZIP file has finished parsing', async () => {
    const file = new File([], 'test_data.zip', { type: 'application/zip' });
    let completeParsing: () => void;
    const parsing = new Promise<void>((resolve) => {
      completeParsing = resolve;
    });
    mockEventDisplayService.parseZipEventData.mockReturnValueOnce(parsing);

    const handling = component.handleZipEventDataInput(mockFileList([file]));

    expect(mockEventDisplayService.parseZipEventData).toHaveBeenCalledTimes(1);
    expect(mockEventDisplayService.parseZipEventData).toHaveBeenCalledWith(
      file,
    );
    expect(mockDialogRef.close).not.toHaveBeenCalled();

    completeParsing();
    await handling;

    expect(mockDialogRef.close).toHaveBeenCalledTimes(1);
  });

  it('should notify error and keep dialog open if ZIP parsing fails', async () => {
    const file = new File([], 'corrupt.zip', { type: 'application/zip' });
    mockEventDisplayService.parseZipEventData.mockRejectedValueOnce(
      new Error('Corrupt zip archive'),
    );
    const notificationErrorSpy = jest
      .spyOn((component as any).notificationService, 'error')
      .mockImplementation(() => {});
    const consoleErrorSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    await component.handleZipEventDataInput(mockFileList([file]));

    expect(mockEventDisplayService.parseZipEventData).toHaveBeenCalledWith(
      file,
    );
    expect(notificationErrorSpy).toHaveBeenCalledWith(
      'Could not read zip file.',
    );
    expect(mockDialogRef.close).not.toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  it('should handle ig event data', async () => {
    const ig = new JSZip();
    ig.file('test_data', '{}');
    const igBlob = await ig.generateAsync({ type: 'blob' });
    const files = mockFileList([new File([igBlob], 'test_data.ig')]);
    component.handleZipEventDataInput(files);
  });

  it('should save scene', () => {
    component.saveScene();
    expect(mockEventDisplayService.exportPhoenixDisplay).toHaveBeenCalled();
  });

  it('should export to OBJ', () => {
    component.exportOBJ();
    expect(mockEventDisplayService.exportToOBJ).toHaveBeenCalled();
  });
});

/**
 * A .phnx file is read by FileReader and handed to `parsePhoenixDisplay`,
 * which calls `JSON.parse` on the raw text. `parsePhoenixDisplay` is `async`,
 * so a malformed file surfaces as a rejected promise, and nothing in the
 * `FileReader.onload` callback awaits it - `reader.onerror` only fires for
 * read failures. The rejection goes unhandled and the user, who picked a file
 * and pressed a button, sees nothing happen at all.
 *
 * The sibling JSON handlers (`handleJSONEventDataInput`,
 * `handleEDM4HEPJSONEventDataInput`) already report malformed input this way.
 */
describe('IOOptionsDialogComponent invalid .phnx handling', () => {
  let component: IOOptionsDialogComponent;
  let fixture: ComponentFixture<IOOptionsDialogComponent>;

  const infoLoggerAdd = jest.fn();
  const notificationError = jest.fn();
  /** Stands in for the real async parse: JSON.parse throws after the async
   * boundary, so the caller sees a rejected promise, not a sync throw. */
  const parsePhoenixDisplay = jest.fn(
    async (content: string) => JSON.parse(content) as unknown,
  );

  const mockDialogRef = { close: jest.fn() };

  const mockEventDisplayService = {
    parsePhoenixDisplay,
    getInfoLogger: () => ({ add: infoLoggerAdd }),
  };

  beforeEach(() => {
    infoLoggerAdd.mockClear();
    notificationError.mockClear();
    parsePhoenixDisplay.mockClear();

    TestBed.configureTestingModule({
      imports: [BrowserAnimationsModule, PhoenixUIModule],
      providers: [
        { provide: EventDisplayService, useValue: mockEventDisplayService },
        { provide: MatDialogRef, useValue: mockDialogRef },
      ],
      declarations: [IOOptionsDialogComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IOOptionsDialogComponent);
    component = fixture.componentInstance;
    (component as any).notificationService = { error: notificationError };
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  /**
   * Run a handler and return the callback it passed to handleFileInput, so the
   * parse path can be driven directly without a real FileReader.
   */
  function captureCallback(
    run: (files: FileList) => void,
  ): (content: string, name?: string) => void {
    let captured: (content: string, name?: string) => void;
    jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation((_file, _ext, callback) => {
        captured = callback;
      });
    run.call(
      component,
      mockFileList([
        new File(['not json'], 'broken.phnx', { type: 'text/plain' }),
      ]),
    );
    return captured;
  }

  it.each([
    ['scene', (c: IOOptionsDialogComponent) => c.handleSceneInput.bind(c)],
    ['phoenix', (c: IOOptionsDialogComponent) => c.handlePhoenixInput.bind(c)],
  ])('reports an error for an invalid %s file', async (_label, pick) => {
    const callback = captureCallback(pick(component));

    expect(() => callback('not json')).not.toThrow();
    // The rejection is handled on a later microtask.
    await Promise.resolve();
    await Promise.resolve();

    expect(parsePhoenixDisplay).toHaveBeenCalled();
    expect(notificationError).toHaveBeenCalledWith(
      expect.stringContaining('.phnx'),
    );
    expect(infoLoggerAdd).toHaveBeenCalled();
  });

  it('loads a valid .phnx file without reporting an error', async () => {
    const callback = captureCallback(
      component.handlePhoenixInput.bind(component),
    );

    callback('{"sceneConfiguration":{},"scene":{}}');
    await Promise.resolve();
    await Promise.resolve();

    expect(parsePhoenixDisplay).toHaveBeenCalled();
    expect(notificationError).not.toHaveBeenCalled();
  });
});

describe('IOOptionsDialogComponent bad file handling', () => {
  let component: IOOptionsDialogComponent;
  let fixture: ComponentFixture<IOOptionsDialogComponent>;

  const infoLoggerAdd = jest.fn();
  const notificationError = jest.fn();
  const mockDialogRef = { close: jest.fn() };
  const mockEventDisplayService = {
    buildEventDataFromJSON: jest.fn(),
    parseOBJGeometry: jest.fn(),
    parseGLTFGeometry: jest.fn(),
    loadRootGeometry: jest.fn(),
    loadRootJSONGeometry: jest.fn(),
    parsePhoenixEvents: jest.fn(),
    getInfoLogger: () => ({ add: infoLoggerAdd }),
  };
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    TestBed.configureTestingModule({
      imports: [BrowserAnimationsModule, PhoenixUIModule],
      providers: [
        { provide: EventDisplayService, useValue: mockEventDisplayService },
        { provide: MatDialogRef, useValue: mockDialogRef },
      ],
      declarations: [IOOptionsDialogComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IOOptionsDialogComponent);
    component = fixture.componentInstance;
    (component as any).notificationService = { error: notificationError };
    fixture.detectChanges();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    fixture.destroy();
  });

  /**
   * Run a handler and return the callback it passed to handleFileInput, so the
   * parse path can be driven directly without a real FileReader.
   */
  function captureCallback(
    run: (files: FileList) => void,
    fileName: string,
  ): (content: string, name?: string) => void {
    let captured: (content: string, name?: string) => void;
    jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation((_file, _ext, callback) => {
        captured = callback;
      });
    run.call(component, mockFileList([new File([''], fileName)]));
    return captured;
  }

  describe('JiveXML', () => {
    it('reports an error for a file without an <Event> element', () => {
      const callback = captureCallback(
        component.handleJiveXMLDataInput.bind(component),
        'bad.xml',
      );

      expect(() => callback('<foo/>')).not.toThrow();
      expect(notificationError).toHaveBeenCalledWith(
        expect.stringContaining('JiveXML'),
      );
      expect(infoLoggerAdd).toHaveBeenCalledWith(
        expect.stringContaining('JiveXML'),
        'Error',
      );
      expect(
        mockEventDisplayService.buildEventDataFromJSON,
      ).not.toHaveBeenCalled();
    });

    it('reports an error when the loader returns no event data', () => {
      const getEventData = jest
        .spyOn(JiveXMLLoader.prototype, 'getEventData')
        .mockReturnValue(undefined);
      const callback = captureCallback(
        component.handleJiveXMLDataInput.bind(component),
        'bad.xml',
      );

      callback('<foo/>');

      expect(notificationError).toHaveBeenCalledWith(
        expect.stringContaining('JiveXML'),
      );
      expect(
        mockEventDisplayService.buildEventDataFromJSON,
      ).not.toHaveBeenCalled();
      getEventData.mockRestore();
    });

    it('loads a valid file without reporting an error', () => {
      const callback = captureCallback(
        component.handleJiveXMLDataInput.bind(component),
        'good.xml',
      );

      callback('<Event eventNumber="1" runNumber="2"/>');

      expect(
        mockEventDisplayService.buildEventDataFromJSON,
      ).toHaveBeenCalledTimes(1);
      expect(notificationError).not.toHaveBeenCalled();
    });
  });

  describe('OBJ', () => {
    it('reports an error for a file without vertices', () => {
      const callback = captureCallback(
        component.handleOBJInput.bind(component),
        'bad.obj',
      );

      callback('this is a plain text file, not OBJ', 'bad');

      expect(notificationError).toHaveBeenCalledWith(
        expect.stringContaining('OBJ'),
      );
      expect(infoLoggerAdd).toHaveBeenCalledWith(
        expect.stringContaining('OBJ'),
        'Error',
      );
      expect(mockEventDisplayService.parseOBJGeometry).not.toHaveBeenCalled();
    });

    it('loads a file with vertices without reporting an error', () => {
      const callback = captureCallback(
        component.handleOBJInput.bind(component),
        'good.obj',
      );
      const obj = '# triangle\nv 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n';

      callback(obj, 'good');

      expect(mockEventDisplayService.parseOBJGeometry).toHaveBeenCalledWith(
        obj,
        'good',
      );
      expect(notificationError).not.toHaveBeenCalled();
    });
  });

  describe('glTF', () => {
    it('reports an error if the geometry cannot be parsed', async () => {
      mockEventDisplayService.parseGLTFGeometry.mockRejectedValueOnce(
        new SyntaxError('Unexpected token'),
      );

      await component.handleGLTFInput(
        mockFileList([new File(['not glTF'], 'bad.glb')]),
      );

      expect(notificationError).toHaveBeenCalledWith(
        expect.stringContaining('glTF'),
      );
    });

    it('loads a valid file without reporting an error', async () => {
      mockEventDisplayService.parseGLTFGeometry.mockResolvedValueOnce(
        undefined,
      );
      const file = new File(['{}'], 'good.gltf');

      await component.handleGLTFInput(mockFileList([file]));

      expect(mockEventDisplayService.parseGLTFGeometry).toHaveBeenCalledWith(
        file,
      );
      expect(notificationError).not.toHaveBeenCalled();
    });
  });

  describe('.ig', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    /** Make readIgArchive call back like it does for the given outcome. */
    const readIgArchive = (outcome: 'events' | 'error') =>
      jest
        .spyOn(CMSLoader.prototype, 'readIgArchive')
        .mockImplementation((...args: any[]) => {
          const [, onFileRead, , onError] = args;
          if (outcome === 'events') {
            onFileRead([{ eventPath: 'Events/Run_1/Event_1' }]);
          } else {
            onError?.(new Error('Corrupted zip'));
          }
        });

    it('reports an error and keeps the dialog open if the archive cannot be read', () => {
      readIgArchive('error');

      component.handleIgEventDataInput(
        mockFileList([new File(['not a zip'], 'bad.ig')]),
      );

      const message =
        'Could not load .ig file. Please ensure it is a valid .ig archive with at least one event.';
      expect(notificationError).toHaveBeenCalledWith(message);
      expect(infoLoggerAdd).toHaveBeenCalledWith(message, 'Error');
      expect(mockEventDisplayService.parsePhoenixEvents).not.toHaveBeenCalled();
      expect(mockDialogRef.close).not.toHaveBeenCalled();
    });

    it('loads the events and closes the dialog if the archive is read', () => {
      readIgArchive('events');
      jest
        .spyOn(CMSLoader.prototype, 'getAllEventsData')
        .mockReturnValue({ 'Event 1': {} } as any);

      component.handleIgEventDataInput(
        mockFileList([new File([''], 'good.ig')]),
      );

      expect(mockEventDisplayService.parsePhoenixEvents).toHaveBeenCalledWith({
        'Event 1': {},
      });
      expect(notificationError).not.toHaveBeenCalled();
      expect(mockDialogRef.close).toHaveBeenCalledTimes(1);
    });
  });

  describe('ROOT geometry', () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    beforeEach(() => {
      URL.createObjectURL = jest.fn(() => 'blob:geometry');
      URL.revokeObjectURL = jest.fn();
      jest.spyOn(window, 'prompt').mockReturnValue('geometry');
    });

    afterEach(() => {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
      jest.mocked(window.prompt).mockRestore();
    });

    it('reports an error and keeps the dialog open if loading fails', async () => {
      mockEventDisplayService.loadRootGeometry.mockRejectedValueOnce(
        new Error('Not a ROOT file'),
      );

      await component.handleROOTInput(
        mockFileList([new File(['not ROOT'], 'bad.root')]),
      );

      expect(notificationError).toHaveBeenCalledWith(
        expect.stringContaining('ROOT'),
      );
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:geometry');
      expect(mockDialogRef.close).not.toHaveBeenCalled();
    });

    it('closes the dialog without reporting an error if loading succeeds', async () => {
      mockEventDisplayService.loadRootGeometry.mockResolvedValueOnce(undefined);

      await component.handleROOTInput(
        mockFileList([new File([''], 'good.root')]),
      );

      expect(mockEventDisplayService.loadRootGeometry).toHaveBeenCalledWith(
        'blob:geometry',
        'geometry',
        'good',
      );
      expect(notificationError).not.toHaveBeenCalled();
      expect(mockDialogRef.close).toHaveBeenCalledTimes(1);
    });

    it('reports an error and keeps the dialog open if a .json.gz geometry fails', async () => {
      mockEventDisplayService.loadRootJSONGeometry.mockRejectedValueOnce(
        new TypeError('Decompression failed'),
      );

      await component.handleRootJSONInput(
        mockFileList([new File(['not gzip'], 'bad.json.gz')]),
      );

      expect(notificationError).toHaveBeenCalledWith(
        expect.stringContaining('ROOT JSON geometry'),
      );
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:geometry');
      expect(mockDialogRef.close).not.toHaveBeenCalled();
    });
  });
});

describe('IOOptionsDialogComponent drag and drop', () => {
  let component: IOOptionsDialogComponent;
  let fixture: ComponentFixture<IOOptionsDialogComponent>;

  const infoLoggerAdd = jest.fn();
  const notificationError = jest.fn();
  const notificationWarning = jest.fn();
  const mockDialogRef = { close: jest.fn() };
  const mockEventDisplayService = {
    buildEventDataFromJSON: jest.fn(),
    parsePhoenixEvents: jest.fn(),
    parseZipEventData: jest.fn(),
    parseOBJGeometry: jest.fn(),
    parsePhoenixDisplay: jest.fn(),
    parseGLTFGeometry: jest.fn(),
    loadRootGeometry: jest.fn(),
    loadRootJSONGeometry: jest.fn(),
    exportPhoenixDisplay: jest.fn(),
    exportToOBJ: jest.fn(),
    getInfoLogger: () => ({ add: infoLoggerAdd }),
  };

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  let consoleErrorSpy: jest.SpyInstance;

  const mockDataTransfer = (files: File[] = []): DataTransfer =>
    ({
      files: mockFileList(files),
      types: files.length > 0 ? ['Files'] : [],
      dropEffect: 'none',
    }) as unknown as DataTransfer;

  const mockDragEvent = (type: string, files: File[] = []): DragEvent => {
    const event = new Event(type, {
      bubbles: true,
      cancelable: true,
    }) as DragEvent;
    Object.defineProperty(event, 'dataTransfer', {
      value: mockDataTransfer(files),
    });
    return event;
  };

  const createComponent = (options?: EventDataImportOption[]) => {
    fixture = TestBed.createComponent(IOOptionsDialogComponent);
    component = fixture.componentInstance;
    if (options) {
      component.eventDataImportOptions = options;
    }
    (component as any).notificationService = {
      error: notificationError,
      warning: notificationWarning,
    };
    fixture.detectChanges();
    return component;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockEventDisplayService.parseZipEventData.mockResolvedValue(undefined);
    mockEventDisplayService.parseGLTFGeometry.mockResolvedValue(undefined);
    mockEventDisplayService.parsePhoenixDisplay.mockResolvedValue(undefined);
    mockEventDisplayService.loadRootGeometry.mockResolvedValue(undefined);
    mockEventDisplayService.loadRootJSONGeometry.mockResolvedValue(undefined);
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    TestBed.configureTestingModule({
      imports: [BrowserAnimationsModule, PhoenixUIModule],
      providers: [
        { provide: EventDisplayService, useValue: mockEventDisplayService },
        { provide: MatDialogRef, useValue: mockDialogRef },
      ],
      declarations: [IOOptionsDialogComponent],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    consoleErrorSpy.mockRestore();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    jest.restoreAllMocks();
  });

  it('highlights the dialog on dragover and accepts the drop', () => {
    createComponent();
    const file = new File(['{}'], 'event.json', {
      type: 'application/json',
    });
    const event = mockDragEvent('dragover', [file]);

    component.onDragOver(event);

    expect(event.defaultPrevented).toBe(true);
    expect(event.dataTransfer.dropEffect).toBe('copy');
    expect(component.isDragOver).toBe(true);
  });

  it('ignores drags that do not contain files', () => {
    createComponent();
    const event = mockDragEvent('dragover');

    component.onDragOver(event);

    expect(event.defaultPrevented).toBe(false);
    expect(component.isDragOver).toBe(false);
  });

  it('keeps the highlight while dragging over child elements', () => {
    createComponent();
    const event = mockDragEvent('dragenter', [
      new File(['{}'], 'event.json', { type: 'application/json' }),
    ]);

    component.onDragEnter(event);
    component.onDragEnter(event);
    expect(component.isDragOver).toBe(true);

    component.onDragLeave();
    expect(component.isDragOver).toBe(true);

    component.onDragLeave();
    expect(component.isDragOver).toBe(false);
  });

  it('routes dropped JSON event data through the JSON handler and reuses the file input path', () => {
    createComponent([EventDataFormat.JSON]);
    const handleFileInputSpy = jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation(() => {});
    const file = new File(['{}'], 'event.json', {
      type: 'application/json',
    });

    component.onDrop(mockDragEvent('drop', [file]));

    expect(handleFileInputSpy).toHaveBeenCalledWith(
      file,
      'json',
      expect.any(Function),
    );
    expect(notificationWarning).not.toHaveBeenCalled();
    expect(component.isDragOver).toBe(false);
  });

  it('warns that only the first of several dropped files is loaded', () => {
    createComponent([EventDataFormat.JSON]);
    const handleFileInputSpy = jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation(() => {});
    const first = new File(['{}'], 'first.json', {
      type: 'application/json',
    });
    const second = new File(['{}'], 'second.json', {
      type: 'application/json',
    });
    const third = new File(['{}'], 'third.json', {
      type: 'application/json',
    });

    component.onDrop(mockDragEvent('drop', [first, second, third]));

    expect(handleFileInputSpy).toHaveBeenCalledWith(
      first,
      'json',
      expect.any(Function),
    );
    expect(notificationWarning).toHaveBeenCalledWith(
      'Only the first dropped file ("first.json") will be loaded; ' +
        'the other 2 files were ignored.',
    );
    expect(notificationError).not.toHaveBeenCalled();
  });

  it('prefers the most specific matching extension', () => {
    createComponent([EventDataFormat.JSON, EventDataFormat.EDM4HEPJSON]);
    const handleFileInputSpy = jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation(() => {});

    const edm4hepFile = new File(['{}'], 'event.edm4hep.json', {
      type: 'application/json',
    });
    component.onDrop(mockDragEvent('drop', [edm4hepFile]));
    expect(handleFileInputSpy).toHaveBeenCalledWith(
      edm4hepFile,
      'edm4hep.json',
      expect.any(Function),
    );

    handleFileInputSpy.mockClear();
    const jsonFile = new File(['{}'], 'event.json', {
      type: 'application/json',
    });
    component.onDrop(mockDragEvent('drop', [jsonFile]));
    expect(handleFileInputSpy).toHaveBeenCalledWith(
      jsonFile,
      'json',
      expect.any(Function),
    );
  });

  it('routes dropped XML event data to JiveXML when it is enabled', () => {
    createComponent([EventDataFormat.JSON, EventDataFormat.JIVEXML]);
    const handleFileInputSpy = jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation(() => {});
    const file = new File(['<Event/>'], 'event.xml', { type: 'text/xml' });

    component.onDrop(mockDragEvent('drop', [file]));

    expect(handleFileInputSpy).toHaveBeenCalledWith(
      file,
      'xml',
      expect.any(Function),
    );
  });

  it('routes dropped OBJ and scene files through their existing handlers', () => {
    createComponent();
    const handleFileInputSpy = jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation(() => {});

    const objFile = new File(['v 0 0 0\n'], 'shape.obj');
    component.onDrop(mockDragEvent('drop', [objFile]));
    expect(handleFileInputSpy).toHaveBeenCalledWith(
      objFile,
      'obj',
      expect.any(Function),
    );

    handleFileInputSpy.mockClear();
    const sceneFile = new File(['{}'], 'scene.phnx', {
      type: 'application/json',
    });
    component.onDrop(mockDragEvent('drop', [sceneFile]));
    expect(handleFileInputSpy).toHaveBeenCalledWith(
      sceneFile,
      'phnx',
      expect.any(Function),
    );
  });

  it('routes dropped glTF files and glTF zips to the glTF handler', async () => {
    createComponent([EventDataFormat.JSON, EventDataFormat.ZIP]);
    const file = new File(['{}'], 'detector.glb');

    component.onDrop(mockDragEvent('drop', [file]));
    await Promise.resolve();

    expect(mockEventDisplayService.parseGLTFGeometry).toHaveBeenCalledWith(
      file,
    );
    expect(mockEventDisplayService.parseZipEventData).not.toHaveBeenCalled();

    mockEventDisplayService.parseGLTFGeometry.mockClear();
    const zipFile = new File(['zip'], 'detector.gltf.zip');
    component.onDrop(mockDragEvent('drop', [zipFile]));
    await Promise.resolve();

    expect(mockEventDisplayService.parseGLTFGeometry).toHaveBeenCalledWith(
      zipFile,
    );
    expect(mockEventDisplayService.parseZipEventData).not.toHaveBeenCalled();
  });

  it('routes dropped ZIP event data to the ZIP handler', async () => {
    createComponent([EventDataFormat.JSON, EventDataFormat.ZIP]);
    const file = new File(['zip'], 'events.zip', { type: 'application/zip' });

    component.onDrop(mockDragEvent('drop', [file]));
    await Promise.resolve();

    expect(mockEventDisplayService.parseZipEventData).toHaveBeenCalledWith(
      file,
    );
  });

  it('routes dropped .json.gz files to the ROOT JSON geometry handler', async () => {
    createComponent([EventDataFormat.JSON]);
    URL.createObjectURL = jest.fn(() => 'blob:root-json');
    URL.revokeObjectURL = jest.fn();
    const file = new File(['gz'], 'detector.json.gz', {
      type: 'application/gzip',
    });

    component.onDrop(mockDragEvent('drop', [file]));
    await Promise.resolve();

    expect(mockEventDisplayService.loadRootJSONGeometry).toHaveBeenCalledWith(
      'blob:root-json',
      'detector',
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:root-json');
    expect(mockDialogRef.close).toHaveBeenCalledTimes(1);
  });

  it('routes .root files to ROOT geometry when no ROOT event data format is enabled', async () => {
    createComponent([EventDataFormat.JSON]);
    URL.createObjectURL = jest.fn(() => 'blob:root-geometry');
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(window, 'prompt').mockReturnValue('geometry');
    const file = new File(['root'], 'geometry.root');

    component.onDrop(mockDragEvent('drop', [file]));
    await Promise.resolve();

    expect(mockEventDisplayService.loadRootGeometry).toHaveBeenCalledWith(
      'blob:root-geometry',
      'geometry',
      'geometry',
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:root-geometry');
    expect(mockDialogRef.close).toHaveBeenCalledTimes(1);
  });

  it('prefers enabled event data formats over geometry for ambiguous extensions', () => {
    const customRootHandler = jest.fn();
    createComponent([
      EventDataFormat.JSON,
      new ImportOption('CUSTOM_ROOT', '.root', customRootHandler, '.root'),
    ]);
    URL.createObjectURL = jest.fn(() => 'blob:root');
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(window, 'prompt').mockReturnValue('geometry');
    const file = new File(['root'], 'event.root');

    component.onDrop(mockDragEvent('drop', [file]));

    expect(customRootHandler).toHaveBeenCalledTimes(1);
    expect(mockEventDisplayService.loadRootGeometry).not.toHaveBeenCalled();
  });

  it('routes files to custom ImportOptions and closes the dialog afterwards', () => {
    const customHandler = jest.fn();
    createComponent([
      EventDataFormat.JSON,
      new ImportOption('CUSTOM', '.custom', customHandler, '.custom'),
    ]);
    const file = new File(['data'], 'events.custom');

    component.onDrop(mockDragEvent('drop', [file]));

    expect(customHandler).toHaveBeenCalledTimes(1);
    expect(customHandler).toHaveBeenCalledWith(expect.anything());
    expect(customHandler.mock.calls[0][0][0]).toBe(file);
    expect(mockDialogRef.close).toHaveBeenCalledTimes(1);
  });

  it('matches custom ImportOptions by MIME type when the filename has no matching extension', () => {
    const customHandler = jest.fn();
    createComponent([
      new ImportOption('CUSTOM_PNG', 'PNG', customHandler, 'image/png'),
    ]);
    const file = new File(['png'], 'scan.bin', { type: 'image/png' });

    component.onDrop(mockDragEvent('drop', [file]));

    expect(customHandler).toHaveBeenCalledTimes(1);
  });

  it('reports an error and keeps the dialog open for unsupported files', () => {
    createComponent([EventDataFormat.JSON]);
    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });

    component.onDrop(mockDragEvent('drop', [file]));

    const expectedMessage = expect.stringContaining(
      'Unsupported file format "notes.txt"',
    );
    expect(notificationError).toHaveBeenCalledWith(expectedMessage);
    expect(infoLoggerAdd).toHaveBeenCalledWith(expectedMessage, 'Error');
    expect(notificationWarning).not.toHaveBeenCalled();
    expect(mockEventDisplayService.parsePhoenixEvents).not.toHaveBeenCalled();
    expect(mockDialogRef.close).not.toHaveBeenCalled();
  });

  it('mentions ignored files when the first dropped file is unsupported', () => {
    createComponent([EventDataFormat.JSON]);
    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    const second = new File(['{}'], 'event.json', {
      type: 'application/json',
    });

    component.onDrop(mockDragEvent('drop', [file, second]));

    expect(notificationError).toHaveBeenCalledWith(
      expect.stringContaining(
        'Only the first dropped file was checked; ' +
          'the other 1 file was ignored.',
      ),
    );
    expect(notificationWarning).not.toHaveBeenCalled();
    expect(mockEventDisplayService.parsePhoenixEvents).not.toHaveBeenCalled();
  });

  it('handles drop events through the template bindings on the dialog', () => {
    createComponent([EventDataFormat.JSON]);
    const handleFileInputSpy = jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation(() => {});
    const file = new File(['{}'], 'event.json', {
      type: 'application/json',
    });
    const dialog: HTMLElement = fixture.nativeElement.querySelector('.dialog');

    dialog.dispatchEvent(mockDragEvent('dragover', [file]));
    fixture.detectChanges();
    expect(component.isDragOver).toBe(true);
    expect(dialog.classList).toContain('drag-over');
    expect(dialog.querySelector('.drop-overlay')).not.toBeNull();

    dialog.dispatchEvent(mockDragEvent('drop', [file]));
    fixture.detectChanges();
    expect(handleFileInputSpy).toHaveBeenCalledWith(
      file,
      'json',
      expect.any(Function),
    );
    expect(component.isDragOver).toBe(false);
    expect(dialog.querySelector('.drop-overlay')).toBeNull();
  });

  it('merges multiple JSON event files when selected together', () => {
    createComponent([EventDataFormat.JSON]);
    jest
      .spyOn(component, 'handleFileInput')
      .mockImplementation((file, _ext, callback) => {
        callback(
          file.name === 'first.json' ? '{"Event1":{}}' : '{"Event2":{}}',
          file.name,
        );
      });

    const first = new File(['{"Event1":{}}'], 'first.json');
    const second = new File(['{"Event2":{}}'], 'second.json');
    component.handleJSONEventDataInput(mockFileList([first, second]));

    expect(mockEventDisplayService.parsePhoenixEvents).toHaveBeenNthCalledWith(
      1,
      { Event1: {} },
      false,
      'first.json',
    );
    expect(mockEventDisplayService.parsePhoenixEvents).toHaveBeenNthCalledWith(
      2,
      { Event2: {} },
      true,
      'second.json',
    );
  });
});
