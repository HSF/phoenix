/**
 * @jest-environment jsdom
 */
import { Line3, LineSegments, Points, Vector3 } from 'three';
import { JiveXMLLoader } from '../../loaders/jivexml-loader';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';

/**
 * The SCT strips hit by a 45 GeV muon in the default ATLAS event, in cm:
 * x0, y0, z0, x1, y1, z1
 */
const STRIPS = [
  [12.6489, 26.5232, 12.318, 12.6638, 26.5352, -0.290978],
  [12.5694, 26.6455, 12.2098, 13.0593, 26.4884, -0.388723],
  [15.9851, 33.4665, 12.2962, 15.5247, 33.5731, -0.303917],
  [15.9845, 33.5577, 12.3183, 16.0146, 33.5471, -0.290613],
  [18.9638, 39.7845, 24.6938, 18.9331, 39.8115, 12.0848],
  [18.5635, 39.997, 24.6045, 19.0157, 39.8793, 12.0042],
  [22.5942, 46.6965, 24.6232, 22.1077, 46.8089, 12.0241],
  [22.2621, 46.8628, 24.6873, 22.2672, 46.8634, 12.0783],
];

/** Where the fitted track of that muon crosses each strip, in cm. */
const TRACK = [
  [12.651, 26.5269, 9.0834],
  [12.6891, 26.6072, 9.10742],
  [15.9449, 33.4758, 11.1613],
  [15.9836, 33.5575, 11.1857],
  [18.9391, 39.8083, 13.0539],
  [18.9774, 39.8892, 13.0781],
  [22.2278, 46.7811, 15.137],
  [22.2664, 46.8631, 15.1615],
];

describe('JiveXMLLoader SCT hits', () => {
  const getHits = (names: string[]) => {
    const all = ['x0', 'y0', 'z0', 'x1', 'y1', 'z1'];
    const coordinates = names
      .map((name) => {
        const values = STRIPS.map((strip) => strip[all.indexOf(name)]);
        return `<${name}>${values.join(' ')}</${name}>`;
      })
      .join('');

    const loader = new JiveXMLLoader();
    loader.process(`<Event eventNumber="1" runNumber="1">
      <STC count="${STRIPS.length}">
        <id>1 2 3 4 5 6 7 8</id>
        <phiModule>5 5 7 7 8 8 10 10</phiModule>
        <side>1 0 1 0 1 0 1 0</side>
        ${coordinates}
      </STC>
    </Event>`);
    return loader.getEventData().Hits.SCT;
  };

  it('should read both ends of the strips in mm', () => {
    const [hit] = getHits(['x0', 'y0', 'z0', 'x1', 'y1', 'z1']);

    expect(hit.type).toBe('Line');
    [126.489, 265.232, 123.18, 126.638, 265.352, -2.90978].forEach((value, i) =>
      expect(hit.pos[i]).toBeCloseTo(value),
    );
    expect(hit).toMatchObject({ id: 1, phiModule: 5, side: 1 });
  });

  it('should draw each hit where the track crosses the strip', () => {
    const object = PhoenixObjects.getHits(
      getHits(['x0', 'y0', 'z0', 'x1', 'y1', 'z1']),
    ) as LineSegments;
    const { position } = object.geometry.attributes;

    expect(object).toBeInstanceOf(LineSegments);
    expect(position.count).toBe(2 * STRIPS.length);
    TRACK.forEach((point, i) => {
      const onTrack = new Vector3(...point).multiplyScalar(10);
      const strip = new Line3(
        new Vector3().fromBufferAttribute(position, 2 * i),
        new Vector3().fromBufferAttribute(position, 2 * i + 1),
      );
      const nearest = strip.closestPointToPoint(onTrack, true, new Vector3());

      expect(nearest.distanceTo(onTrack)).toBeLessThan(1);
    });
  });

  it('should draw points if the file has only one end of the strips', () => {
    const hits = getHits(['x0', 'y0', 'z0']);
    const object = PhoenixObjects.getHits(hits) as Points;

    expect(hits[0].pos).toHaveLength(3);
    expect(object).toBeInstanceOf(Points);
    expect(object.geometry.attributes.position.count).toBe(STRIPS.length);
  });
});
