/**
 * @jest-environment jsdom
 */
import { Points } from 'three';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';
import { TrackmlLoader } from '../../loaders/trackml-loader';

describe('TrackmlLoader', () => {
  let trackmlLoader: TrackmlLoader;

  beforeEach(() => {
    trackmlLoader = new TrackmlLoader();
  });

  afterEach(() => {
    trackmlLoader = undefined;
  });

  it('should create an instance', () => {
    expect(trackmlLoader).toBeDefined();
  });

  it('should process hits to format and store them', () => {
    const hits = `1,0,0,0,0,0,0
    2,0,0,0,0,0,0`;
    jest.spyOn(console, 'log');
    trackmlLoader.processHits(hits);
    expect(console.log).toHaveBeenCalledWith('Event has this many hits:', 2);
  });

  it('should process particles to format and store them', () => {
    const particles = `1,0,0,0,0,0,0,0,0
    2,0,0,0,0,0,0,0,0`;
    jest.spyOn(console, 'log');
    trackmlLoader.processParticles(particles);
    expect(console.log).toHaveBeenCalledWith(
      'Event has this many particles:',
      2,
    );
  });

  it('should process truth data to format and store it', () => {
    const truth = `1,0,0,0,0,0,0,0,0
    2,0,0,0,0,0,0,0,0`;
    jest.spyOn(console, 'log');
    trackmlLoader.processTruth(truth);
    expect(console.log).toHaveBeenCalledWith('Event has this many truth: ', 2);
  });

  it('should get structured event data from the processed Hits, Truth data and Particles', () => {
    const eventData = trackmlLoader.getEventData('eventNum');
    expect(eventData).toEqual({
      eventNumber: 'eventNum',
      runNumber: 0,
      Hits: { Reconstructed: [] },
      Tracks: { Particles: [] },
    });
  });

  it('skips hits with incomplete or non-finite coordinates before rendering', () => {
    trackmlLoader.processHits(
      [
        'hit_id,x,y,z,volume_id,layer_id,module_id',
        '1,0,1,2,8,2,1',
        '2,3,,5,8,2,2',
        '3,6,7',
        '4,Infinity,8,9,8,2,3',
        '5,10,11,12,8,2,4',
      ].join('\n'),
    );

    const hits = trackmlLoader.getEventData('1000').Hits.Reconstructed;
    expect(hits).toEqual([
      [0, 1, 2],
      [10, 11, 12],
    ]);
  });

  it('should handle sparse hit_ids without crashing', () => {
    const hits = [
      'hit_id,x,y,z,volume_id,layer_id,module_id',
      '10,1,2,3,8,2,1',
      '25,4,5,6,8,2,2',
      '',
    ].join('\n');

    trackmlLoader.processHits(hits);
    const eventData = trackmlLoader.getEventData('1000');

    expect(eventData.Hits.Reconstructed).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);

    const points = PhoenixObjects.getHits(
      eventData.Hits.Reconstructed,
    ) as Points;
    expect(Array.from(points.geometry.attributes['position'].array)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it('keeps invalid vertices and truth hits out of track paths', () => {
    trackmlLoader.processParticles(
      'particle_id,vx,vy,vz,px,py,pz\n1,0,,0,1,0,0\n2,0,0,0,1,0,0',
    );
    trackmlLoader.processTruth(
      'hit_id,particle_id,tx,ty,tz\n1,2,1,0,0\n2,2,Infinity,0,0\n3,2,2,0,0',
    );
    const tracks = trackmlLoader.getEventData('1').Tracks.Particles;
    expect(tracks).toHaveLength(1);
    expect(tracks[0].pos).toEqual([
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
    ]);
  });

  it('should attach truth hit positions to matching particles', () => {
    const particles = [
      'particle_id,vx,vy,vz,px,py,pz,q,nhits',
      '101,0,0,0,1,2,3,1,2',
      '202,0,0,1,4,5,6,-1,1',
    ].join('\n');
    const truth = [
      'hit_id,particle_id,tx,ty,tz,tpx,tpy,tpz,weight',
      '10,101,10,20,30,1,2,3,1',
      '25,101,11,21,31,1,2,3,1',
      '30,202,40,50,60,4,5,6,1',
    ].join('\n');

    trackmlLoader.processParticles(particles);
    trackmlLoader.processTruth(truth);
    const eventData = trackmlLoader.getEventData('1000');

    expect(eventData.Tracks.Particles).toEqual([
      {
        particle_id: 101,
        pos: [
          [0, 0, 0],
          [10, 20, 30],
          [11, 21, 31],
        ],
        mom: expect.closeTo(3741.657, 2),
        charge: 1,
      },
      {
        particle_id: 202,
        pos: [
          [0, 0, 1],
          [40, 50, 60],
        ],
        mom: expect.closeTo(8774.964, 2),
        charge: -1,
      },
    ]);
  });

  it('preserves large particle IDs and matches their truth hits separately', () => {
    // These IDs round to the same JavaScript number.
    const first = '450359962737049600';
    const second = '450359962737049601';
    trackmlLoader.processParticles(
      [
        'particle_id,vx,vy,vz,px,py,pz,q,nhits',
        `${first},0,0,0,1,0,0,1,1`,
        `${second},0,0,0,0,1,0,-1,1`,
      ].join('\n'),
    );
    trackmlLoader.processTruth(
      [
        'hit_id,particle_id,tx,ty,tz,tpx,tpy,tpz,weight',
        `1,${second},0,10,0,0,1,0,0.5`,
        `2,${first},10,0,0,1,0,0,0.5`,
      ].join('\n'),
    );

    const tracks = trackmlLoader.getEventData('1000').Tracks.Particles;
    expect(tracks).toMatchObject([
      {
        particle_id: first,
        pos: [
          [0, 0, 0],
          [10, 0, 0],
        ],
      },
      {
        particle_id: second,
        pos: [
          [0, 0, 0],
          [0, 10, 0],
        ],
      },
    ]);
  });

  it('should order track points along the path, not by hit_id', () => {
    const particles = [
      'particle_id,vx,vy,vz,px,py,pz,q,nhits',
      '101,0,0,0,0,0,-1,1,3',
    ].join('\n');
    const truth = [
      'hit_id,particle_id,tx,ty,tz,tpx,tpy,tpz,weight',
      '10,101,0,0,-300,0,0,-1,1',
      '25,101,0,0,-100,0,0,-1,1',
      '30,101,0,0,-200,0,0,-1,1',
    ].join('\n');

    trackmlLoader.processParticles(particles);
    trackmlLoader.processTruth(truth);
    const eventData = trackmlLoader.getEventData('1000');

    expect(eventData.Tracks.Particles[0].pos).toEqual([
      [0, 0, 0],
      [0, 0, -100],
      [0, 0, -200],
      [0, 0, -300],
    ]);
  });

  it('leaves out a momentum or charge which is missing from the file', () => {
    trackmlLoader.processParticles(
      ['particle_id,vx,vy,vz,px,py,pz', '101,0,0,0,1,,3'].join('\n'),
    );

    const [particle] = trackmlLoader.getEventData('1000').Tracks.Particles;
    expect(particle).not.toHaveProperty('mom');
    expect(particle).not.toHaveProperty('charge');
  });
});
