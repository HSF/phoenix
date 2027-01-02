/**
 * @jest-environment jsdom
 */
import JSZip from 'jszip';
import { readZipFile, loadEventsFromZip } from '../../helpers/zip';
import { JiveXMLLoader } from '../../loaders/jivexml-loader';

describe('Zip Helper', () => {
  it('should read zip file and return contents', async () => {
    const zip = new JSZip();
    zip.file('test.json', '{"event": 1}');
    const blob = await zip.generateAsync({ type: 'arraybuffer' });

    const contents = await readZipFile(blob);
    expect(contents['test.json']).toBe('{"event": 1}');
  });

  it('should skip directory entries when reading a zip file', async () => {
    const zip = new JSZip();
    zip.folder('events');
    zip.file('events/test.json', '{"event": 1}');
    const blob = await zip.generateAsync({ type: 'arraybuffer' });

    const contents = await readZipFile(blob);
    expect(contents['events/']).toBeUndefined();
    expect(contents['events/test.json']).toBe('{"event": 1}');
  });

  it('should not return macOS metadata entries from a zip file', async () => {
    const zip = new JSZip();
    zip.file('__MACOSX/._event.json', new Uint8Array([0, 255]));
    zip.file('run/._event.json', new Uint8Array([0, 255]));
    zip.file('run/ordinary__MACOSX.json', '{"event": 1}');
    const archive = await zip.generateAsync({ type: 'arraybuffer' });

    const contents = await readZipFile(archive);
    expect(contents['__MACOSX/._event.json']).toBeUndefined();
    expect(contents['run/._event.json']).toBeUndefined();
    expect(contents['run/ordinary__MACOSX.json']).toBe('{"event": 1}');
  });

  it('should extract and parse JSON events from zip', async () => {
    const zip = new JSZip();
    zip.file('event1.json', '{"Event1": {"Tracks": {}}}');
    zip.file('event2.json', '{"Event2": {"Jets": {}}}');
    const blob = await zip.generateAsync({ type: 'arraybuffer' });

    const events = await loadEventsFromZip(blob);
    expect(events['Event1']).toBeDefined();
    expect(events['Event2']).toBeDefined();
  });

  it('ignores AppleDouble JSON metadata and does not log a parse error', async () => {
    const zip = new JSZip();
    zip.file('event.json', '{"Event1": {"Tracks": {}}}');
    zip.file('__MACOSX/._event.json', new Uint8Array([0, 255]));
    const archive = await zip.generateAsync({ type: 'arraybuffer' });
    const infoLogger = { add: jest.fn() };
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      await expect(
        loadEventsFromZip(archive, undefined, infoLogger as any),
      ).resolves.toEqual({ Event1: { Tracks: {} } });
      expect(infoLogger.add).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('ignores nested AppleDouble JSON metadata', async () => {
    const zip = new JSZip();
    zip.file('run/._event.json', new Uint8Array([0, 255]));
    const archive = await zip.generateAsync({ type: 'arraybuffer' });
    const infoLogger = { add: jest.fn() };
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      await expect(
        loadEventsFromZip(archive, undefined, infoLogger as any),
      ).resolves.toEqual({});
      expect(infoLogger.add).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('does not process AppleDouble JiveXML metadata', async () => {
    const zip = new JSZip();
    zip.file('JiveXML_1.xml', '<g></g>');
    zip.file('__MACOSX/._JiveXML_1.xml', new Uint8Array([0, 255]));
    const archive = await zip.generateAsync({ type: 'arraybuffer' });
    const mockJiveLoader = {
      process: jest.fn(),
      getEventData: jest.fn().mockReturnValue({ EventXML: {} }),
    };

    const events = await loadEventsFromZip(archive, mockJiveLoader as any);

    expect(mockJiveLoader.process).toHaveBeenCalledTimes(1);
    expect(mockJiveLoader.process).toHaveBeenCalledWith('<g></g>');
    expect(events).toEqual({ 'JiveXML_1.xml': { EventXML: {} } });
  });

  it('loads normal JSON filenames containing ._ after the first character', async () => {
    const zip = new JSZip();
    zip.file('run/my._event.json', '{"Event1": {"Tracks": {}}}');
    const archive = await zip.generateAsync({ type: 'arraybuffer' });

    await expect(loadEventsFromZip(archive)).resolves.toEqual({
      Event1: { Tracks: {} },
    });
  });

  it('recognizes mixed-case JSON extensions in nested archive entries', async () => {
    const zip = new JSZip();
    zip.file('run/EVENT.JSON', '{"First": {"eventNumber": 1}}');
    zip.file('run/second.JsOn', '{"Second": {"eventNumber": 2}}');
    zip.file('run/backup.json.bak', '{"Backup": {}}');
    const archive = await zip.generateAsync({ type: 'arraybuffer' });

    expect(await loadEventsFromZip(archive)).toEqual({
      First: { eventNumber: 1 },
      Second: { eventNumber: 2 },
    });
  });

  it('skips JSON archive entries that are not event maps', async () => {
    const zip = new JSZip();
    zip.file('notes.json', '"text"');
    zip.file('list.json', '[{"Tracks":{}}]');
    zip.file('event.json', '{"Event1":{"Tracks":{}}}');
    const archive = await zip.generateAsync({ type: 'arraybuffer' });

    await expect(loadEventsFromZip(archive)).resolves.toEqual({
      Event1: { Tracks: {} },
    });
  });

  it('preserves events when JSON files share a name', async () => {
    const zip = new JSZip();
    zip.file('first.json', JSON.stringify({ 'Event 1': { eventNumber: 101 } }));
    zip.file(
      'second.json',
      JSON.stringify({ 'Event 1': { eventNumber: 202 } }),
    );
    const archive = await zip.generateAsync({ type: 'arraybuffer' });

    const events = await loadEventsFromZip(archive);
    expect(
      Object.values(events)
        .map((event) => event.eventNumber)
        .sort(),
    ).toEqual([101, 202]);
  });

  it('preserves XML and JSON events when names and generated names collide', async () => {
    const zip = new JSZip();
    zip.file(
      'events.json',
      JSON.stringify({
        'event.xml': { eventNumber: 1 },
        'event.xml (event.xml)': { eventNumber: 2 },
      }),
    );
    zip.file('event.xml', '<Event eventNumber="3"/>');
    const archive = await zip.generateAsync({ type: 'arraybuffer' });

    const events = await loadEventsFromZip(archive, new JiveXMLLoader());
    expect(Object.keys(events)).toEqual([
      'event.xml',
      'event.xml (event.xml)',
      'event.xml (event.xml) 2',
    ]);
    expect(
      Object.values(events).map((event) => String(event.eventNumber)),
    ).toEqual(['1', '2', '3']);
  });

  it('should parse XML events using JiveXMLLoader when provided', async () => {
    const zip = new JSZip();
    zip.file('JiveXML_1.xml', '<g></g>');
    const blob = await zip.generateAsync({ type: 'arraybuffer' });

    const mockJiveLoader = {
      process: jest.fn(),
      getEventData: jest.fn().mockReturnValue({ EventXML: {} }),
    };

    const events = await loadEventsFromZip(blob, mockJiveLoader as any);
    expect(mockJiveLoader.process).toHaveBeenCalledWith('<g></g>');
    expect(events['JiveXML_1.xml']).toEqual({ EventXML: {} });
  });

  it('should ignore non-XML files with a JiveXML filename prefix', async () => {
    const zip = new JSZip();
    zip.file('events/JiveXML_event.XML', '<Event/>');
    zip.file('JiveXML_readme.txt', 'Not an XML file');
    zip.file('JiveXML_manifest', 'No extension');
    const archive = await zip.generateAsync({ type: 'arraybuffer' });
    const mockJiveLoader = {
      process: jest.fn(),
      getEventData: jest.fn().mockReturnValue({ EventXML: {} }),
    };

    const events = await loadEventsFromZip(archive, mockJiveLoader as any);

    expect(mockJiveLoader.process).toHaveBeenCalledTimes(1);
    expect(mockJiveLoader.process).toHaveBeenCalledWith('<Event/>');
    expect(events).toEqual({ 'events/JiveXML_event.XML': { EventXML: {} } });
  });

  it('should preserve JSON events and parse JiveXML metadata from a mixed zip', async () => {
    const jsonEvent = { eventNumber: '21', Tracks: {} };
    const xml =
      '<Event eventNumber="42" runNumber="7" lumiBlock="3" dateTime="2026-01-01"/>';
    const zip = new JSZip();
    zip.file('test_data.json', JSON.stringify({ jsonEvent }));
    zip.file('test_data.xml', xml);
    const archive = await zip.generateAsync({ type: 'arraybuffer' });

    const events = await loadEventsFromZip(archive, new JiveXMLLoader());

    expect(Object.keys(events).sort()).toEqual(['jsonEvent', 'test_data.xml']);
    expect(events.jsonEvent).toEqual(jsonEvent);
    expect(events['test_data.xml']).toMatchObject({
      eventNumber: '42',
      runNumber: '7',
      lumiBlock: '3',
      time: '2026-01-01',
    });
  });

  it('should warn when zip contains XML files but no decoder is available', async () => {
    const zip = new JSZip();
    zip.file('JiveXML_1.xml', '<g></g>');
    const blob = await zip.generateAsync({ type: 'arraybuffer' });

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const mockInfoLogger = {
      add: jest.fn(),
    };

    const events = await loadEventsFromZip(
      blob,
      undefined,
      mockInfoLogger as any,
    );

    expect(warnSpy).toHaveBeenCalledWith(
      'XML event files found in zip archive, but no JiveXML loader is available to decode them.',
    );
    expect(mockInfoLogger.add).toHaveBeenCalledWith(
      'XML event files found in zip archive, but no JiveXML loader is available to decode them.',
      'Warning',
    );
    expect(events).toEqual({});
    warnSpy.mockRestore();
  });

  it('should warn without infoLogger when zip contains XML files and no decoder', async () => {
    const zip = new JSZip();
    zip.file('JiveXML_1.xml', '<g></g>');
    const blob = await zip.generateAsync({ type: 'arraybuffer' });

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const events = await loadEventsFromZip(blob);

    expect(warnSpy).toHaveBeenCalledWith(
      'XML event files found in zip archive, but no JiveXML loader is available to decode them.',
    );
    expect(events).toEqual({});
    warnSpy.mockRestore();
  });
});
