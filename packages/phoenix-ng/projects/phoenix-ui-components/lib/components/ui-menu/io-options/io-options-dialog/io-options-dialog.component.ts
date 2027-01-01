import { NotificationService } from '../../../../services/notification.service';
import { type OnInit, Component, Input } from '@angular/core';
import {
  CMSLoader,
  JiveXMLLoader,
  readZipFile,
  Edm4hepJsonLoader,
  PHYSLITELoader,
  ATLASESDLoader,
} from 'phoenix-event-display';
import { EventDisplayService } from '../../../../services/event-display.service';
import { MatDialogRef } from '@angular/material/dialog';
import {
  EventDataFormat,
  type EventDataImportOption,
  ImportOption,
} from '../../../../services/extras/event-data-import';

interface DropTarget {
  accept: string;
  handler: (files: FileList) => void;
}

@Component({
  standalone: false,
  selector: 'app-io-options-dialog',
  templateUrl: './io-options-dialog.component.html',
  styleUrls: ['./io-options-dialog.component.scss'],
})
export class IOOptionsDialogComponent implements OnInit {
  @Input()
  eventDataImportOptions: EventDataImportOption[] = [EventDataFormat.JSON];

  eventDataOptionsWithHandler: ImportOption[];

  /** Whether a file is currently being dragged over the dialog. */
  isDragOver = false;

  private dragCounter = 0;

  private supportedEventDataFormats = [
    new ImportOption(
      EventDataFormat.JSON,
      '.json',
      this.handleJSONEventDataInput.bind(this),
      '.json,application/json',
    ),
    new ImportOption(
      EventDataFormat.EDM4HEPJSON,
      '.edm4hep.json',
      this.handleEDM4HEPJSONEventDataInput.bind(this),
      '.edm4hep.json,application/json',
    ),
    new ImportOption(
      EventDataFormat.JIVEXML,
      '.xml',
      this.handleJiveXMLDataInput.bind(this),
      '.xml,text/xml',
    ),
    new ImportOption(
      EventDataFormat.ZIP,
      '.zip',
      this.handleZipEventDataInput.bind(this),
      '.zip,.json.zip,.phnxzip',
    ),
    // Both ROOT formats accept '.root', so the button labels have to say which
    // is which — the template renders "Load {{ fileType }}".
    new ImportOption(
      EventDataFormat.PHYSLITE,
      'PHYSLITE (.root)',
      this.handlePHYSLITEInput.bind(this),
      '.root',
    ),
    new ImportOption(
      EventDataFormat.ATLASESD,
      'ATLAS ESD (.root)',
      this.handleATLASESDInput.bind(this),
      '.root',
    ),
    new ImportOption(
      EventDataFormat.IG,
      '.ig',
      this.handleIgEventDataInput.bind(this),
      '.ig',
    ),
  ];

  /**
   * Handlers for the geometry and scene import buttons. These are always shown
   * in the dialog, unlike the configurable event data formats.
   */
  private geometryDropTargets: DropTarget[] = [
    {
      accept: '.obj',
      handler: (files) => this.handleOBJInput(files),
    },
    {
      accept: '.gltf,.glb,.gltf.zip,.glb.zip',
      handler: (files) => this.handleGLTFInput(files),
    },
    {
      accept: '.root',
      handler: (files) => this.handleROOTInput(files),
    },
    {
      accept: '.json.gz',
      handler: (files) => this.handleRootJSONInput(files),
    },
    {
      accept: '.phnx',
      handler: (files) => this.handlePhoenixInput(files),
    },
  ];

  constructor(
    private eventDisplay: EventDisplayService,
    public dialogRef: MatDialogRef<IOOptionsDialogComponent>,
    private notificationService: NotificationService,
  ) {}

  ngOnInit() {
    this.eventDataOptionsWithHandler = this.supportedEventDataFormats.filter(
      (eventDataFormat) =>
        this.eventDataImportOptions.includes(
          eventDataFormat.format as EventDataFormat,
        ),
    );

    this.eventDataImportOptions.forEach((eventDataImportOption) => {
      if (eventDataImportOption instanceof ImportOption) {
        const importHandler = eventDataImportOption.handler.bind(this);
        eventDataImportOption.handler = (files: FileList) => {
          importHandler(files);
          this.onClose();
        };

        this.eventDataOptionsWithHandler.push(eventDataImportOption);
      }
    });
  }

  /**
   * Highlight the dialog when a file is dragged over it.
   * @param event The drag event.
   */
  onDragEnter(event: DragEvent): void {
    if (!this.containsFiles(event)) {
      return;
    }
    event.preventDefault();
    this.dragCounter++;
    this.isDragOver = true;
  }

  /**
   * Allow files to be dropped on the dialog.
   * @param event The drag event.
   */
  onDragOver(event: DragEvent): void {
    if (!this.containsFiles(event)) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
    this.isDragOver = true;
  }

  /**
   * Clear the highlight once the dragged file leaves the dialog. A counter is
   * used because dragenter/dragleave also fire when crossing child elements.
   */
  onDragLeave(): void {
    if (this.dragCounter === 0) {
      return;
    }
    this.dragCounter--;
    if (this.dragCounter === 0) {
      this.isDragOver = false;
    }
  }

  /**
   * Load the first file dropped onto the dialog through the same handler as
   * its matching import button. Extra dropped files are ignored and reported,
   * since the dialog can only load one file at a time.
   * @param event The drop event.
   */
  onDrop(event: DragEvent): void {
    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) {
      return;
    }

    event.preventDefault();
    this.dragCounter = 0;
    this.isDragOver = false;

    const file = files[0];
    const target = this.findDropTarget(file);
    if (target) {
      if (files.length > 1) {
        const ignored = files.length - 1;
        this.notificationService.warning(
          `Only the first dropped file ("${file.name}") will be loaded; ` +
            `the other ${ignored} ${
              ignored === 1 ? 'file was' : 'files were'
            } ignored.`,
        );
      }
      target.handler(files);
      return;
    }

    const supportedExtensions = this.getSupportedDropExtensions();
    const ignoredNote =
      files.length > 1
        ? ` Only the first dropped file was checked; the other ${
            files.length - 1
          } ${files.length - 1 === 1 ? 'file was' : 'files were'} ignored.`
        : '';
    const message =
      `Unsupported file format "${file.name}" for drag and drop.` +
      ignoredNote +
      ` Supported formats: ${supportedExtensions}.`;
    console.error(message);
    this.eventDisplay.getInfoLogger().add(message, 'Error');
    this.notificationService.error(message);
  }

  private containsFiles(event: DragEvent): boolean {
    const dataTransfer = event.dataTransfer;
    if (!dataTransfer) {
      return false;
    }
    if (
      dataTransfer.types &&
      Array.from(dataTransfer.types).includes('Files')
    ) {
      return true;
    }
    return (dataTransfer.files?.length ?? 0) > 0;
  }

  /**
   * Pick the import handler whose accepted extension is the most specific
   * match for the dropped file - e.g. `.edm4hep.json` over `.json` and
   * `.gltf.zip` over `.zip`. Event data targets are checked before geometry
   * targets, so `.root` goes to an enabled event data format if there is one
   * and to ROOT geometry otherwise.
   */
  private findDropTarget(file: File): DropTarget | undefined {
    const fileName = file.name.toLowerCase();
    const fileType = (file.type ?? '').toLowerCase();
    let bestExtensionMatch:
      | { target: DropTarget; extensionLength: number }
      | undefined;
    let mimeMatch: DropTarget | undefined;

    for (const target of this.getDropTargets()) {
      const acceptTokens = (target.accept ?? '')
        .split(',')
        .map((token) => token.trim().toLowerCase())
        .filter((token) => token.length > 0);

      for (const token of acceptTokens) {
        if (token.startsWith('.')) {
          if (
            fileName.endsWith(token) &&
            (!bestExtensionMatch ||
              token.length > bestExtensionMatch.extensionLength)
          ) {
            bestExtensionMatch = { target, extensionLength: token.length };
          }
        } else if (
          !mimeMatch &&
          fileType &&
          this.matchesMimeType(fileType, token)
        ) {
          mimeMatch = target;
        }
      }
    }

    return bestExtensionMatch?.target ?? mimeMatch;
  }

  private getDropTargets(): DropTarget[] {
    const eventDataTargets: DropTarget[] =
      this.eventDataOptionsWithHandler?.map((option) => ({
        accept: option.accept ?? '',
        handler: option.handler,
      })) ?? [];

    return [...eventDataTargets, ...this.geometryDropTargets];
  }

  private matchesMimeType(fileType: string, acceptToken: string): boolean {
    if (acceptToken === '*/*') {
      return true;
    }
    if (acceptToken.endsWith('/*')) {
      return fileType.startsWith(acceptToken.slice(0, -1));
    }
    return fileType === acceptToken;
  }

  private getSupportedDropExtensions(): string {
    const extensions = new Set<string>();
    for (const target of this.getDropTargets()) {
      for (const token of (target.accept ?? '').split(',')) {
        const normalizedToken = token.trim().toLowerCase();
        if (normalizedToken.startsWith('.')) {
          extensions.add(normalizedToken);
        }
      }
    }
    return Array.from(extensions).join(', ');
  }

  getSupportedEventDataFormats() {
    return this.eventDataImportOptions
      .map((format) => {
        if (format instanceof ImportOption) {
          return format.format;
        }

        return format;
      })
      .filter((format) => format !== 'ZIP')
      .join(', ');
  }

  onClose(): void {
    this.dialogRef.close();
  }

  handleJSONEventDataInput(files: FileList) {
    if (!files?.length) {
      return;
    }
    const fileArray = Array.from(files);
    let hasLoaded = false;
    fileArray.forEach((file) => {
      const callback = (content: any) => {
        try {
          const json =
            typeof content === 'string' ? JSON.parse(content) : content;
          this.eventDisplay.parsePhoenixEvents(json, hasLoaded, file.name);
          hasLoaded = true;
        } catch (error) {
          this.eventDisplay
            .getInfoLogger()
            .add(
              'Could not parse JSON event file. Please ensure it is valid JSON.',
              'Error',
            );
          this.notificationService.error(
            'Could not parse JSON event file. Please ensure it is valid JSON.',
          );
          console.error('Error parsing JSON event file:', error);
        }
      };
      this.handleFileInput(file, 'json', callback);
    });
  }

  handleEDM4HEPJSONEventDataInput(files: FileList) {
    const callback = (content: any) => {
      try {
        const json =
          typeof content === 'string' ? JSON.parse(content) : content;
        const edm4hepJsonLoader = new Edm4hepJsonLoader();
        edm4hepJsonLoader.setRawEventData(json);
        edm4hepJsonLoader.processEventData();
        this.eventDisplay.parsePhoenixEvents(edm4hepJsonLoader.getEventData());
      } catch (error) {
        this.eventDisplay
          .getInfoLogger()
          .add(
            'Could not parse EDM4HEP JSON file. Please ensure it is valid JSON.',
            'Error',
          );
        this.notificationService.error(
          'Could not parse EDM4HEP JSON file. Please ensure it is valid JSON.',
        );
        console.error('Error parsing EDM4HEP JSON file:', error);
      }
    };
    this.handleFileInput(files[0], 'edm4hep.json', callback);
  }

  handleJiveXMLDataInput(files: FileList) {
    if (!files?.length) {
      return;
    }
    const fileArray = Array.from(files);
    const mergeMultiple = fileArray.length > 1;
    let hasLoaded = false;
    fileArray.forEach((file) => {
      const callback = (content: any) => {
        try {
          const jiveloader = this.getJiveXMLLoader();
          jiveloader.process(content);
          const eventData = jiveloader.getEventData();
          if (!eventData) {
            throw new Error('No event data found in the JiveXML file.');
          }
          if (mergeMultiple) {
            this.eventDisplay.parsePhoenixEvents(
              { [file.name]: eventData },
              hasLoaded,
              file.name,
            );
            hasLoaded = true;
          } else {
            this.eventDisplay.buildEventDataFromJSON(eventData);
          }
        } catch (error) {
          const message =
            'Could not parse JiveXML file. Please ensure it is valid JiveXML with an <Event> element.';
          this.eventDisplay.getInfoLogger().add(message, 'Error');
          this.notificationService.error(message);
          console.error('Error parsing JiveXML file:', error);
        }
      };
      this.handleFileInput(file, 'xml', callback);
    });
  }

  private getJiveXMLLoader(): JiveXMLLoader {
    if (
      this.eventDisplay?.configuration?.eventDataLoader instanceof JiveXMLLoader
    ) {
      return this.eventDisplay.configuration.eventDataLoader as JiveXMLLoader;
    } else {
      return new JiveXMLLoader();
    }
  }

  handleOBJInput(files: FileList) {
    const callback = (content: any, name: string) => {
      // The OBJ loader skips lines it does not understand instead of throwing,
      // so a file without vertices would load as an empty geometry.
      if (!/^\s*v\s/m.test(content)) {
        const message =
          'Could not load OBJ file. Please ensure it is a valid OBJ file with vertices.';
        this.eventDisplay.getInfoLogger().add(message, 'Error');
        this.notificationService.error(message);
        console.error(`Error loading OBJ file "${name}": no vertices found.`);
        return;
      }
      this.eventDisplay.parseOBJGeometry(content, name);
    };
    this.handleFileInput(files[0], 'obj', callback);
  }

  handleSceneInput(files: FileList) {
    const callback = (content: any) => {
      this.parsePhoenixFile(content);
    };
    this.handleFileInput(files[0], 'phnx', callback);
  }

  async handleGLTFInput(files: FileList) {
    if (!this.isFileOfExtension(files[0].name, 'gltf,glb,gltf.zip,glb.zip')) {
      return;
    }

    try {
      await this.eventDisplay.parseGLTFGeometry(files[0]);
    } catch (error) {
      this.notificationService.error(
        'Could not load glTF file. Please ensure it is a valid .gltf or .glb file.',
      );
      console.error('Error loading glTF file:', error);
    }
  }

  handlePhoenixInput(files: FileList) {
    const callback = (content: any) => {
      this.parsePhoenixFile(content);
    };
    this.handleFileInput(files[0], 'phnx', callback);
  }

  /**
   * Load a .phnx file, reporting malformed content instead of failing silently.
   *
   * `parsePhoenixDisplay` calls `JSON.parse` on the raw text. It is `async`, so
   * that failure surfaces as a rejected promise rather than a synchronous
   * throw, and it runs inside the `FileReader.onload` callback where nothing
   * awaits it - `onerror` only covers read failures. Both paths are handled
   * here: `try` for anything thrown before the first await, `catch` on the
   * promise for the rejection.
   * @param content Raw text content of the .phnx file.
   */
  private parsePhoenixFile(content: any) {
    const onError = (error: any) => {
      const message =
        'Could not parse .phnx file. Please ensure it is valid JSON.';
      this.eventDisplay.getInfoLogger().add(message, 'Error');
      this.notificationService.error(message);
      console.error('Error parsing .phnx file:', error);
    };

    try {
      Promise.resolve(this.eventDisplay.parsePhoenixDisplay(content)).catch(
        onError,
      );
    } catch (error) {
      onError(error);
    }
  }

  async handleROOTInput(files: FileList) {
    const rootObjectName = prompt('Enter object name in ROOT file');

    // The object URL pins the whole file in memory, so release it once the
    // geometry has been read - ROOT files are routinely hundreds of MB.
    const objectUrl = URL.createObjectURL(files[0]);
    try {
      await this.eventDisplay.loadRootGeometry(
        objectUrl,
        rootObjectName,
        files[0].name.split('.')[0],
      );
    } catch (error) {
      this.notificationService.error(
        'Could not load ROOT geometry. Please ensure it is a valid ROOT file and the object name is correct.',
      );
      console.error('Error loading ROOT geometry:', error);
      return;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }

    this.onClose();
  }

  async handleRootJSONInput(files: FileList) {
    if (!this.isFileOfExtension(files[0].name, 'gz')) {
      return;
    }

    const name = files[0].name.split('.')[0];
    const objectUrl = URL.createObjectURL(files[0]);
    try {
      await this.eventDisplay.loadRootJSONGeometry(objectUrl, name);
    } catch (error) {
      this.notificationService.error(
        'Could not load ROOT JSON geometry. Please ensure it is a valid .json.gz geometry file.',
      );
      console.error('Error loading ROOT JSON geometry:', error);
      return;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }

    this.onClose();
  }

  async handlePHYSLITEInput(files: FileList) {
    if (
      !this.isFileOfExtension(
        files[0].name,
        'root,root.1,pool.root,pool.root.1',
      )
    ) {
      return;
    }

    const loader = new PHYSLITELoader();

    try {
      const eventsData = await loader.getEventData(files[0] as any);
      const eventKeys = Object.keys(eventsData);
      this.eventDisplay.parsePhoenixEvents(eventsData);

      // Find and load the first event with substantial physics data
      // (the very first event may have no jets/tracks)
      const richEvent = eventKeys.find((key) => {
        const evt = eventsData[key];
        return (
          (evt['Jets'] &&
            Object.keys(evt['Jets']).some((c) => evt['Jets'][c].length > 0)) ||
          (evt['Tracks'] &&
            Object.keys(evt['Tracks']).some((c) => evt['Tracks'][c].length > 0))
        );
      });
      if (richEvent && richEvent !== eventKeys[0]) {
        this.eventDisplay.loadEvent(richEvent);
      }
    } catch (error) {
      this.eventDisplay
        .getInfoLogger()
        .add('Failed to load PHYSLITE file: ' + error.message, 'Error');
      this.notificationService.error(
        'Failed to load PHYSLITE file: ' + error.message,
      );
    }

    this.onClose();
  }

  async handleATLASESDInput(files: FileList) {
    if (
      !this.isFileOfExtension(
        files[0].name,
        'root,root.1,pool.root,pool.root.1',
      )
    ) {
      return;
    }

    const loader = new ATLASESDLoader();

    try {
      const eventsData = await loader.getEventData(files[0] as any);
      this.eventDisplay.parsePhoenixEvents(eventsData);
    } catch (error) {
      this.eventDisplay
        .getInfoLogger()
        .add('Failed to load ATLAS ESD file: ' + error.message, 'Error');
      this.notificationService.error(
        'Failed to load ATLAS ESD file: ' + error.message,
      );
    }

    this.onClose();
  }

  handleIgEventDataInput(files: FileList) {
    const cmsLoader = new CMSLoader();
    cmsLoader.readIgArchive(
      files[0],
      (allEvents: any[]) => {
        const allEventsData = cmsLoader.getAllEventsData(allEvents);
        this.eventDisplay.parsePhoenixEvents(allEventsData);
        this.onClose();
      },
      undefined,
      () => {
        // The loader has already logged the error to the console
        const message =
          'Could not load .ig file. Please ensure it is a valid .ig archive with at least one event.';
        this.eventDisplay.getInfoLogger().add(message, 'Error');
        this.notificationService.error(message);
      },
    );
  }

  async handleZipEventDataInput(files: FileList) {
    if (!this.isFileOfExtension(files[0].name, 'zip,json.zip,phnxzip')) {
      return;
    }

    try {
      await this.eventDisplay.parseZipEventData(files[0]);
    } catch (error) {
      console.error('Error while reading zip', error);
      this.notificationService.error('Could not read zip file.');
      return;
    }

    this.onClose();
  }

  handleFileInput(
    file: File,
    extensions: string,
    callback: (result: string, fileName?: string) => void,
  ) {
    const reader = new FileReader();

    if (this.isFileOfExtension(file.name, extensions)) {
      reader.onload = () => {
        callback(reader.result.toString(), file.name.split('.')[0]);
      };
      reader.onerror = () => {
        const errorMessage = `Failed to read file "${file.name}". The file may be corrupted, too large, or inaccessible.`;
        console.error('FileReader error:', reader.error);
        this.eventDisplay.getInfoLogger().add(errorMessage, 'Error');
        this.notificationService.error(errorMessage);
      };
      reader.readAsText(file);
    }
    this.onClose();
  }

  private isFileOfExtension(fileName: string, extensions: string): boolean {
    const extList = extensions.split(',');
    const lowerName = fileName.toLowerCase();
    if (extList.some((ext) => lowerName.endsWith('.' + ext.toLowerCase()))) {
      return true;
    }

    const accepted = extList.map((e) => '.' + e).join(', ');
    const msg =
      'Invalid file format! Possibly the file name "' +
      fileName +
      '" does not match the expected FILENAME.EXTENSION, ' +
      'where extension is one of: ' +
      accepted;
    console.error('Error: ' + msg);
    this.eventDisplay.getInfoLogger().add(msg, 'Error');
    this.notificationService.error(msg);

    return false;
  }

  saveScene() {
    this.eventDisplay.exportPhoenixDisplay();
  }

  exportOBJ() {
    this.eventDisplay.exportToOBJ();
  }
}
