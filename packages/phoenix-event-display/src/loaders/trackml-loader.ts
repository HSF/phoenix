import { PhoenixLoader } from './phoenix-loader';

/**
 * PhoenixLoader for processing and loading an event from TrackML.
 */
export class TrackmlLoader extends PhoenixLoader {
  /** Data containing Hits. */
  private hitData: any;
  /** Data containing Particles. */
  private particleData: any;
  /** Data containing truthy Particles. */
  private truthData: any;

  /**
   * Instiantiate the TrackML loader.
   */
  constructor() {
    super();
    this.hitData = [];
    this.particleData = [];
    this.truthData = {};
  }

  /**
   * Process Hits to format and store them.
   * @param hits Hits to be processed.
   */
  public processHits(hits: any) {
    const data = hits.split('\n');
    console.log('Event has this many hits:', data.length);

    let values;
    // format is: hit_id,x,y,z,volume_id,layer_id,module_id
    for (let line = 1; line < data.length; line++) {
      if (!data[line].trim()) continue;
      values = data[line].split(',');
      const position = [
        parseFloat(values[1]),
        parseFloat(values[2]),
        parseFloat(values[3]),
      ];
      if (position.every(Number.isFinite)) {
        this.hitData[values[0]] = position;
      }
    }
  }

  /** Keep numeric IDs where possible without rounding distinct 64-bit IDs together. */
  private parseParticleId(value: string): number | string {
    const id = parseInt(value, 10);
    return Number.isSafeInteger(id) ? id : value?.trim();
  }

  /**
   * Process Particles to format and store them.
   * @param particles Particles to be processed.
   */
  public processParticles(particles: any) {
    const data = particles.split('\n');
    console.log('Event has this many particles:', data.length);

    let values;
    // format is: particle_id,vx,vy,vz,px,py,pz,q,nhits
    for (let line = 1; line < data.length; line++) {
      if (!data[line].trim()) continue;
      values = data[line].split(',');
      const vertex = [
        parseFloat(values[1]),
        parseFloat(values[2]),
        parseFloat(values[3]),
      ];
      if (!vertex.every(Number.isFinite)) continue;
      const momentum = Math.hypot(
        parseFloat(values[4]),
        parseFloat(values[5]),
        parseFloat(values[6]),
      );
      const charge = parseFloat(values[7]);

      this.particleData.push({
        particle_id: this.parseParticleId(values[0]),
        vertex_pos: vertex,
        // TrackML gives momenta in GeV, the event display works in MeV.
        ...(Number.isFinite(momentum) && { mom: momentum * 1000 }),
        ...(Number.isFinite(charge) && { charge }),
      });
    }
  }

  /**
   * Process Truth data to format and store it.
   * @param truth Truth data to be processed.
   */
  public processTruth(truth: any) {
    const data = truth.split('\n');
    console.log('Event has this many truth: ', data.length);

    let values;
    // format is: hit_id,particle_id,tx,ty,tz,tpx,tpy,tpz,weight
    for (let line = 1; line < data.length; line++) {
      if (!data[line].trim()) continue;
      values = data[line].split(',');
      this.truthData[values[0]] = [
        values[1],
        values[2],
        values[3],
        values[4],
        values[5],
        values[6],
        values[7],
        values[8],
      ];
    }
  }

  /**
   * Order track points along the particle's path. Truth hits are listed by
   * hit_id, which follows the detector volumes rather than the trajectory.
   * Starting at the vertex, repeatedly take the nearest remaining point, which
   * also follows low momentum tracks that curl back towards the vertex.
   * @param points Track points, with the vertex first.
   * @returns The points in order along the path.
   */
  private orderAlongPath(points: number[][]): number[][] {
    const [vertex, ...remaining] = points;
    const ordered = [vertex];
    const distanceSq = (a: number[], b: number[]) =>
      (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

    while (remaining.length) {
      const last = ordered[ordered.length - 1];
      let nearest = 0;
      for (let i = 1; i < remaining.length; i++) {
        if (
          distanceSq(last, remaining[i]) < distanceSq(last, remaining[nearest])
        ) {
          nearest = i;
        }
      }
      ordered.push(...remaining.splice(nearest, 1));
    }

    return ordered;
  }

  /**
   * Get structured event data from the processed Hits, Truth data and Particles.
   * @param eventNum Event number.
   */
  public getEventData(eventNum: string): any {
    const eventData = {
      eventNumber: eventNum,
      runNumber: 0,
      Hits: { Reconstructed: [] as any[] },
      Tracks: { Particles: [] as any[] },
    };

    if (this.hitData) {
      eventData.Hits.Reconstructed = [] as any[];
      // Use Object.values to skip sparse/undefined slots when hit_id values are non-contiguous.
      const hitsList = Object.values(this.hitData) as number[][];
      let mod = Math.round(hitsList.length / 5000);
      if (mod < 1) {
        mod = 1;
      }
      for (let i = 0; i < hitsList.length; i++) {
        if (i % mod) {
          continue;
        }
        const hit = hitsList[i];
        eventData.Hits.Reconstructed.push([hit[0], hit[1], hit[2]]);
      }
    }
    console.log(
      'Will show this many hits',
      eventData.Hits.Reconstructed.length,
    );

    if (this.truthData) {
      const particleById = new Map<number | string, any>();
      if (this.particleData) {
        for (let i = 0; i < this.particleData.length; i++) {
          // Add the relevant data from particle, such as first hit position - we'll add the particle_id because we need it later.
          const { vertex_pos, ...particleParams } = this.particleData[i];
          const particleEntry = { ...particleParams, pos: [vertex_pos] };
          eventData.Tracks.Particles[i] = particleEntry;
          particleById.set(particleEntry.particle_id, particleEntry);
        }
      }

      // truthData is keyed by hit_id, so iterate over Object.values instead of .length (undefined on plain objects).
      const truthEntries = Object.values(this.truthData) as string[][];
      const stepSize = Math.max(1, Math.floor(truthEntries.length / 10));
      const infoEl =
        typeof document !== 'undefined'
          ? document.getElementById('info')
          : null;

      for (let i = 0; i < truthEntries.length; i++) {
        const entry = truthEntries[i];
        const particleId = this.parseParticleId(entry[0]);
        const particle = particleById.get(particleId);
        if (particle) {
          // Found matching particle - add the truth hit position to the particle's positions
          const position = [
            parseFloat(entry[1]),
            parseFloat(entry[2]),
            parseFloat(entry[3]),
          ];
          if (position.every(Number.isFinite)) {
            particle.pos.push(position);
          }
        }
        if (infoEl && i % stepSize === 0) {
          infoEl.innerHTML =
            'Processed ' + (100 * i) / truthEntries.length + '% of event data.';
        }
      }
    }

    for (const particle of eventData.Tracks.Particles) {
      particle.pos = this.orderAlongPath(particle.pos);
    }

    let numParticleStubs = 0;
    for (let j = 0; j < eventData.Tracks.Particles.length; j++) {
      if (eventData.Tracks.Particles[j].pos.length < 3) {
        // console.log ('Track has less than 3 positions');
        // console.log(event_data.Tracks.Particles[j]);
        numParticleStubs++;
      }
    }
    const events: { [key: string]: any } = {};
    events[eventNum] = eventData;
    return eventData;
  }
}
