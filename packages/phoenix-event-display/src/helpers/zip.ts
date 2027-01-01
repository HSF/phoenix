import JSZip from 'jszip';
import type { JiveXMLLoader } from '../loaders/jivexml-loader';
import type { InfoLogger } from './info-logger';

/**
 * Read a zip file and return its contents as an object.
 * @param file The file or array buffer to be read.
 * @returns An object with file paths in zip as keys and the files'
 * string contents as values.
 */
export const readZipFile = async (file: File | ArrayBuffer) => {
  const archive = new JSZip();
  const filesWithData: { [fileName: string]: string } = {};

  await archive.loadAsync(file);
  for (const filePath in archive.files) {
    if (archive.files[filePath].dir) {
      continue;
    }
    const fileData =
      (await archive.file(filePath)?.async('string')) ?? 'Unable to read file';
    filesWithData[filePath] = fileData;
  }

  return filesWithData;
};

const isMacOSMetadata = (filePath: string): boolean => {
  const parts = filePath.split(/[\\/]/);
  const fileName = parts[parts.length - 1] ?? '';
  return parts.includes('__MACOSX') || fileName.startsWith('._');
};

/**
 * Extract and parse all JSON and XML (JiveXML) event files contained inside a zip archive.
 * @param file The zip file or array buffer to be read.
 * @param jiveXMLLoader Optional JiveXMLLoader instance to process XML events.
 * @param infoLogger Optional InfoLogger instance to log info, warning, and error messages.
 * @returns Object with parsed event names as keys and event data objects as values.
 */
export const loadEventsFromZip = async (
  file: File | ArrayBuffer,
  jiveXMLLoader?: JiveXMLLoader,
  infoLogger?: InfoLogger,
): Promise<{ [key: string]: any }> => {
  const filesWithData = await readZipFile(file);
  const allEventsObject: { [key: string]: any } = {};
  const addEvent = (name: string, event: any, fileName: string) => {
    let key = name;
    if (Object.prototype.hasOwnProperty.call(allEventsObject, key)) {
      const base = `${name} (${fileName})`;
      key = base;
      let suffix = 2;
      while (Object.prototype.hasOwnProperty.call(allEventsObject, key)) {
        key = `${base} ${suffix++}`;
      }
    }
    Object.defineProperty(allEventsObject, key, {
      value: event,
      enumerable: true,
      configurable: true,
      writable: true,
    });
  };

  const eventFiles = Object.keys(filesWithData).filter(
    (filePath) => !isMacOSMetadata(filePath),
  );

  // Parse JSON event data
  eventFiles
    .filter((fileName) => fileName.toLowerCase().endsWith('.json'))
    .forEach((fileName) => {
      try {
        const events = JSON.parse(filesWithData[fileName]);
        if (!events || typeof events !== 'object' || Array.isArray(events)) {
          infoLogger?.add(
            `Skipped ${fileName}: expected an event map.`,
            'Warning',
          );
          return;
        }
        for (const [name, event] of Object.entries(events)) {
          addEvent(name, event, fileName);
        }
      } catch (error) {
        console.error(`Could not parse ${fileName} - invalid JSON.`, error);
        infoLogger?.add(`Could not parse ${fileName}`, 'Error');
      }
    });

  // Parse JiveXML event data if present
  const xmlFiles = eventFiles.filter((filePath) => {
    const fileName = filePath.split('/').pop() ?? '';
    const isJiveXML =
      fileName.startsWith('JiveXML') && fileName.toLowerCase().endsWith('.xml');
    return filePath.endsWith('.xml') || isJiveXML;
  });

  if (xmlFiles.length > 0) {
    if (jiveXMLLoader) {
      xmlFiles.forEach((fileName) => {
        try {
          jiveXMLLoader.process(filesWithData[fileName]);
          const eventData = jiveXMLLoader.getEventData();
          if (eventData) {
            addEvent(fileName, eventData, fileName);
          }
        } catch (error) {
          console.error(
            `Error parsing JiveXML file ${fileName} from zip:`,
            error,
          );
          infoLogger?.add(`Could not parse ${fileName}`, 'Error');
        }
      });
    } else {
      const message =
        'XML event files found in zip archive, but no JiveXML loader is available to decode them.';
      console.warn(message);
      infoLogger?.add(message, 'Warning');
    }
  }

  return allEventsObject;
};
