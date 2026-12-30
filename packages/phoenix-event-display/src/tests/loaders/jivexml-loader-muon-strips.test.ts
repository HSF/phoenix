/**
 * @jest-environment jsdom
 */
import { Line3, Vector3 } from 'three';
import { JiveXMLLoader } from '../../loaders/jivexml-loader';

/**
 * Hits on the muons in the default ATLAS event, in cm: x, y, z, length, swidth
 * and lwidth, with the nearest point of the fitted track.
 */
const HITS: {
  [name: string]: {
    [identifier: string]: { hit: number[]; track: [number, number, number] };
  };
} = {
  RPC: {
    '7/BML/2/5/RPC/1/1/2/2/1/3': {
      hit: [-682.236, -6.36033, 228.416, 87],
      track: [-681.93, -6.12, 215.94],
    },
    '7/BOS/6/1/RPC/1/1/1/2/1/37': {
      hit: [978.994, 319.221, 1134.97, 87],
      track: [978.99, 319.15, 1157.9],
    },
    '7/BMS/2/2/RPC/1/1/1/2/0/9': {
      hit: [368, 693.34, 212.099, 148],
      track: [327.78, 714.82, 212.91],
    },
  },
  TGC: {
    '7/T1F/1/15/TGC/3/1/26': {
      hit: [-218.434, -198.197, 1333.31, 203.54, 1.72, 3.55],
      track: [-155.82, -142.15, 1333.47],
    },
    '7/T1F/1/15/TGC/2/0/6': {
      hit: [-165.159, -126.731, 1330.88, 2.88, 30.0409, 30.8141],
      track: [-155.54, -141.86, 1330.49],
    },
  },
  CSC: {
    '7/CSL/1/6/CSC/2/1/1/20': {
      hit: [-111.911, -99.1839, 765.435, 101.928],
      track: [-94.13, -83.29, 765.6],
    },
    '7/CSL/1/6/CSC/2/1/0/52': {
      hit: [-88.976, -89.5736, 770.834, 65.7312],
      track: [-94.74, -83.83, 770.55],
    },
  },
};

describe('JiveXMLLoader muon hits', () => {
  /** Load hits, given the values of each tag. */
  const load = (tag: string, values: { [key: string]: any[] }) => {
    const count = values.x.length;
    const loader = new JiveXMLLoader();
    loader.process(`<Event eventNumber="1" runNumber="1">
      <${tag} count="${count}">
        ${Object.entries({ id: values.x.map((_, i) => i), ...values })
          .map(([key, list]) => `<${key}>${list.join(' ')}</${key}>`)
          .join('')}
      </${tag}>
    </Event>`);
    return loader.getEventData().Hits[tag === 'CSCD' ? 'CSC' : tag];
  };

  const loadHits = (name: string) => {
    const hits = Object.values(HITS[name]).map(({ hit }) => hit);
    const column = (i: number) => hits.map((hit) => hit[i] ?? 0);
    return load(name === 'CSC' ? 'CSCD' : name, {
      identifier: Object.keys(HITS[name]),
      x: column(0),
      y: column(1),
      z: column(2),
      length: column(3),
      ...(name === 'TGC' && { swidth: column(4), lwidth: column(5) }),
    });
  };

  const toLine = (pos: number[]) =>
    new Line3(new Vector3(...pos.slice(0, 3)), new Vector3(...pos.slice(3)));

  const cases = Object.entries(HITS).flatMap(([name, hits]) =>
    Object.entries(hits).map(
      ([identifier, { track }], i) => [identifier, name, i, track] as const,
    ),
  );

  it.each(cases)('should draw %s where the track crosses it', (...args) => {
    const [, name, i, track] = args;
    const onTrack = new Vector3(...track).multiplyScalar(10);
    const nearest = toLine(loadHits(name)[i].pos).closestPointToPoint(
      onTrack,
      true,
      new Vector3(),
    );

    expect(nearest.distanceTo(onTrack)).toBeLessThan(35);
  });

  it.each(['RPC', 'CSC'])('should keep the centre and length of %s', (name) => {
    Object.values(HITS[name]).forEach(({ hit: [x, y, z, length] }, i) => {
      const line = toLine(loadHits(name)[i].pos);
      const centre = line.getCenter(new Vector3());

      expect(
        centre.distanceTo(new Vector3(x, y, z).multiplyScalar(10)),
      ).toBeCloseTo(0);
      expect(line.distance()).toBeCloseTo(length * 10);
    });
  });

  it.each([
    ['MDT', '7/BIL/-6/1/MDT/1/1/23'],
    ['STGC', '7/STL/1/1/STG/1/1/1/23'],
  ])('should draw %s along phi whatever its identifier is', (name, id) => {
    const [{ pos }] = load(name, {
      identifier: [id],
      x: [500],
      y: [0],
      z: [100],
      length: [20],
    });

    expect(pos).toEqual([5000, 100, 1000, 5000, -100, 1000]);
  });

  it.each(['RPC', 'TGC', 'CSCD'])(
    'should draw %s along phi with its own length without identifiers',
    (name) => {
      const [{ pos }] = load(name, {
        x: [500],
        y: [0],
        z: [100],
        length: [20],
      });

      expect(pos).toEqual([5000, 100, 1000, 5000, -100, 1000]);
    },
  );
});
