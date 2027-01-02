/**
 * @jest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Object3D } from 'three';
import { CMSLoader } from '../../loaders/cms-loader';
import type { ObjectTypeConfig } from '../../loaders/object-type-registry';
import { FileContentError, PhoenixLoader } from '../../loaders/phoenix-loader';

/** Files which the Phoenix app ships with. */
const appFiles = resolve(
  __dirname,
  '../../../../phoenix-ng/projects/phoenix-app/src/assets/files',
);
const readAppFile = (path: string) =>
  JSON.parse(readFileSync(resolve(appFiles, path), 'utf8'));

const NOT_EVENT_DATA = 'This file does not contain Phoenix event data.';
const NO_EVENTS = 'No events were found in this file.';

/** A loader which adds an object type to its registry. */
class RegistryLoader extends PhoenixLoader {
  protected getObjectTypeConfigs(): ObjectTypeConfig[] {
    return [
      ...super.getObjectTypeConfigs(),
      { typeName: 'Strips', getObject: () => new Object3D() },
    ];
  }
}

describe('PhoenixLoader checkEventsData', () => {
  const loader = new PhoenixLoader();

  /** Check the data and return the error it is rejected with. */
  const rejection = (data: unknown, checker: PhoenixLoader = loader) => {
    try {
      checker.checkEventsData(data);
    } catch (error) {
      return error;
    }
    return undefined;
  };

  describe('event data which has to load', () => {
    it.each([
      'event_data/ATLAS_calibration.json',
      'event_data/atlas.json',
      'lhcb/LHCbEventData.json',
    ])('accepts %s, shipped with the app', (path) => {
      expect(rejection(readAppFile(path))).toBeUndefined();
    });

    it('accepts events which only have an event and run number', () => {
      expect(
        rejection({
          EventA: { eventNumber: 1, runNumber: 100 },
          EventB: { 'event number': 2, 'run number': 100 },
        }),
      ).toBeUndefined();
    });

    it('accepts a file where some events are empty', () => {
      expect(
        rejection({
          Event1: {},
          Event2: null,
          Event3: { Tracks: { tracks: [{ pos: [[0, 0, 0]] }] } },
        }),
      ).toBeUndefined();
    });

    it('accepts a file where all events are empty', () => {
      expect(rejection({ first: {}, second: {} })).toBeUndefined();
    });

    it('accepts object types of the loader without collections, and calorimeter planes', () => {
      expect(rejection({ Event: { Jets: {} } })).toBeUndefined();
      expect(
        rejection({
          Event: {
            PlanarCaloCells: { ecal: { plane: [0, 0, 1, 0], cells: [] } },
          },
        }),
      ).toBeUndefined();
    });

    it('accepts object types which a loader adds in loadObjectTypes', () => {
      expect(
        rejection({ Event: { CustomPhysicsObject: { mine: [{ x: 1 }] } } }),
      ).toBeUndefined();
      // Like hits, whose objects can be positions
      expect(
        rejection({ Event: { CustomHits: { hits: [[1, 2, 3]] } } }),
      ).toBeUndefined();
    });

    it('accepts object types which a loader adds to its registry', () => {
      expect(
        rejection({ Event: { MuonChambers: {} } }, new CMSLoader()),
      ).toBeUndefined();
      expect(
        rejection({ Event: { Strips: {} } }, new RegistryLoader()),
      ).toBeUndefined();
      // The default loader does not know them
      expect(rejection({ Event: { Strips: {} } })).toBeInstanceOf(
        FileContentError,
      );
    });
  });

  describe('data which is not event data', () => {
    it.each([
      ['an array', [{ id: 1 }, { id: 2 }]],
      ['a number', 5],
      ['a string', 'text'],
      ['null', null],
      [
        'an object with other keys',
        { name: 'detector-survey', values: [1, 2, 3], owner: { team: 'CERN' } },
      ],
      ['objects with other keys', { settings: { colors: ['red'], size: {} } }],
      [
        'a Phoenix scene',
        {
          sceneConfiguration: { eventData: { Tracks: ['InDetTracks'] } },
          scene: { object: {} },
        },
      ],
      ['events next to other values', { Event: { Jets: {} }, version: 2 }],
      ['empty events next to others', { Event1: {}, Event2: { a: { b: 1 } } }],
    ])('rejects %s', (_, data) => {
      const error = rejection(data);
      expect(error).toBeInstanceOf(FileContentError);
      expect(error.message).toBe(NOT_EVENT_DATA);
    });

    it.each(['config/phoenix-config.json', 'config/atlas-config.json'])(
      'rejects the configuration %s, shipped with the app',
      (path) => {
        expect(rejection(readAppFile(path)).message).toBe(NOT_EVENT_DATA);
      },
    );

    it('rejects the scene file shipped with the app', () => {
      const scene = JSON.parse(
        readFileSync(resolve(appFiles, 'phnx/phoenix-scene.phnx'), 'utf8'),
      );
      expect(rejection(scene).message).toBe(NOT_EVENT_DATA);
    });

    it('rejects the LHCb file shipped in its own older format', () => {
      // No loader reads this format any more
      expect(
        rejection(readAppFile('lhcb/00191749_0005296728.json')).message,
      ).toBe(NOT_EVENT_DATA);
    });

    it.each([
      ['an empty object', {}],
      ['only null events', { Event: null }],
    ])('says that no events were found in %s', (_, data) => {
      const error = rejection(data);
      expect(error).toBeInstanceOf(FileContentError);
      expect(error.message).toBe(NO_EVENTS);
    });
  });
});
