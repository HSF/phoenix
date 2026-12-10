/**
 * @jest-environment jsdom
 */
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

  it('should update progress info textContent when DOM element info exists', () => {
    const infoElement = document.createElement('div');
    infoElement.id = 'info';
    document.body.appendChild(infoElement);

    try {
      let truth = 'hit_id,particle_id,tx,ty,tz,tpx,tpy,tpz,weight\n';
      for (let i = 1; i <= 10; i++) {
        truth += `${i},1,0,0,0,0,0,0,0\n`;
      }
      trackmlLoader.processTruth(truth);
      trackmlLoader.getEventData('eventNum');

      expect(infoElement.textContent).toBe(
        `Processed ${(100 * 10) / 11}% of event data.`,
      );
    } finally {
      document.body.removeChild(infoElement);
    }
  });

  it('should handle truth data safely when info element is absent and hit_ids are sparse', () => {
    const particles = `particle_id,vx,vy,vz,px,py,pz,q,nhits
1,0,0,0,1,1,1,1,1`;
    const truth = `hit_id,particle_id,tx,ty,tz,tpx,tpy,tpz,weight
1,1,1,2,3,0,0,0,0
5,1,4,5,6,0,0,0,0`;

    trackmlLoader.processParticles(particles);
    trackmlLoader.processTruth(truth);

    const eventData = trackmlLoader.getEventData('eventNum');
    expect(eventData.Tracks.Particles[0].pos).toEqual([
      [0, 0, 0],
      [1, 2, 3],
      [4, 5, 6],
    ]);
  });
});
