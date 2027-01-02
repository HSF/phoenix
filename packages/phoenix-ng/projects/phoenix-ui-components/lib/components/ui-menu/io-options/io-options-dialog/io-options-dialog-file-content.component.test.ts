import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { FileContentError, PhoenixLoader } from 'phoenix-event-display';
import { IOOptionsDialogComponent } from './io-options-dialog.component';
import { EventDisplayService } from '../../../../services/event-display.service';
import { PhoenixUIModule } from '../../../phoenix-ui.module';

/** A FileList of the given files, as a file input gives it. */
const fileList = (files: File[]): FileList => {
  const list: any = { length: files.length, item: (i: number) => files[i] };
  files.forEach((file, index) => (list[index] = file));
  return list as FileList;
};

/** Wait for the FileReader to read the file and the handler to run. */
const fileRead = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('IOOptionsDialogComponent files which are not event data', () => {
  let component: IOOptionsDialogComponent;
  let fixture: ComponentFixture<IOOptionsDialogComponent>;

  const infoLoggerAdd = jest.fn();
  const notificationError = jest.fn();
  const mockDialogRef = { close: jest.fn() };
  const mockEventDisplayService = {
    // Checks the file like the event display does, before it replaces the events
    parsePhoenixEvents: jest.fn((data: unknown) =>
      new PhoenixLoader().checkEventsData(data),
    ),
    parsePhoenixDisplay: jest.fn(),
    getInfoLogger: () => ({ add: infoLoggerAdd }),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});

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
    jest.restoreAllMocks();
    fixture.destroy();
  });

  /** Import the JSON event file through the dialog. */
  const loadJSON = async (content: string) => {
    component.handleJSONEventDataInput(
      fileList([new File([content], 'events.json')]),
    );
    await fileRead();
  };

  it.each([
    [
      'an object with unrelated keys',
      '{"name":"x","values":[1,2]}',
      'This file does not contain Phoenix event data.',
    ],
    ['an empty object', '{}', 'No events were found in this file.'],
    [
      'an array',
      '[{"id":1}]',
      'This file does not contain Phoenix event data.',
    ],
    [
      'a Phoenix configuration',
      '{"ATLAS":{"geometries":[]},"theme":{}}',
      'This file does not contain Phoenix event data.',
    ],
  ])(
    'shows why %s is not loaded and keeps the dialog open',
    async (_, content, message) => {
      await loadJSON(content);

      expect(notificationError).toHaveBeenCalledWith(message);
      expect(infoLoggerAdd).toHaveBeenCalledWith(message, 'Error');
      expect(mockDialogRef.close).not.toHaveBeenCalled();
    },
  );

  it('keeps the dialog open for a file which is not JSON', async () => {
    await loadJSON('not json');

    expect(notificationError).toHaveBeenCalledWith(
      'Could not parse JSON event file. Please ensure it is valid JSON.',
    );
    expect(mockDialogRef.close).not.toHaveBeenCalled();
  });

  it('closes the dialog once the events are loaded', async () => {
    await loadJSON('{"Event":{"eventNumber":1,"runNumber":2}}');

    expect(mockEventDisplayService.parsePhoenixEvents).toHaveBeenCalledWith({
      Event: { eventNumber: 1, runNumber: 2 },
    });
    expect(notificationError).not.toHaveBeenCalled();
    expect(mockDialogRef.close).toHaveBeenCalledTimes(1);
  });

  it('shows why a .phnx file without a scene is not loaded', async () => {
    const error = new FileContentError(
      'This file does not contain a Phoenix scene.',
    );
    mockEventDisplayService.parsePhoenixDisplay.mockRejectedValue(error);

    component.handleSceneInput(
      fileList([new File(['{"version":1}'], 'scene.phnx')]),
    );
    await fileRead();

    expect(notificationError).toHaveBeenCalledWith(error.message);
    expect(infoLoggerAdd).toHaveBeenCalledWith(error.message, 'Error');
  });
});
