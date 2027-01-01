import { PhoenixLoader } from './phoenix-loader';
import {
  PhoenixEventData,
  VertexParams,
  TrackParams,
  HitParams,
  CaloCellParams,
  CaloClusterParams,
  JetParams,
  MissingEnergyParams,
} from '../lib/types/event-data';
import * as edm4hep from '../lib/types/edm4hep';
import { ObjectID } from '../lib/types/edm4hep-schemas/utils';

/**
 * Edm4hepJsonLoader for loading EDM4hep json dumps
 */
export class Edm4hepJsonLoader extends PhoenixLoader {
  /** PDG ID to particle type name */
  private static readonly pidNames: Record<number, edm4hep.ParticleType> = {
    11: edm4hep.ParticleType.Electron,
    13: edm4hep.ParticleType.Muon,
    22: edm4hep.ParticleType.Photon,
    111: edm4hep.ParticleType.Pion,
    211: edm4hep.ParticleType.Pion,
    2212: edm4hep.ParticleType.Proton,
    321: edm4hep.ParticleType.Kaon,
  };

  /** Colors per particle type, shared between tracks and hits
   *  Tracks receive hex color without '#' */
  private static readonly pidColors: Record<edm4hep.ParticleType, string> = {
    [edm4hep.ParticleType.Electron]: '00ff00',
    [edm4hep.ParticleType.Muon]: 'ff00ff',
    [edm4hep.ParticleType.Photon]: 'ff0000',
    [edm4hep.ParticleType.Pion]: 'a52a2a',
    [edm4hep.ParticleType.Proton]: '778899',
    [edm4hep.ParticleType.Kaon]: '5f9ea0',
    [edm4hep.ParticleType.Other]: '0000cd',
  };

  /**  Event data loaded from EDM4hep JSON file */
  private rawEventData: any;

  /** Create Edm4hepJsonLoader */
  constructor() {
    super();
    this.eventData = {};
  }

  /** Put raw EDM4hep JSON event data into the loader */
  setRawEventData(rawEventData: any) {
    this.rawEventData = rawEventData;
  }

  /** Process raw EDM4hep JSON event data into the Phoenix format */
  processEventData(): boolean {
    // Iterate over events
    Object.entries(this.rawEventData).forEach(
      ([eventName, rawEvent]: [string, edm4hep.Event]) => {
        const newEvent: PhoenixEventData = {
          'event number': 0,
          'run number': 0,
          Vertices: {},
          Tracks: {},
          Hits: {},
          CaloClusters: {},
          CaloCells: {},
          Jets: {},
          MissingEnergy: {},
        };

        this.assignPID(rawEvent);

        // Iterate over event collections
        Object.entries(rawEvent).forEach(
          ([collName, { collType, collection }]: [string, edm4hep.Item]) => {
            switch (collType) {
              case 'edm4hep::EventHeaderCollection':
                if (collection?.length > 0) {
                  newEvent['event number'] = Number(
                    collection[0].eventNumber ?? 0,
                  );
                  newEvent['run number'] = Number(collection[0].runNumber ?? 0);
                }
                break;
              case 'edm4hep::VertexCollection':
                newEvent.Vertices[collName] = this.getVertices(collection);
                break;
              case 'edm4hep::TrackCollection':
                this.getTracks(rawEvent, collection as edm4hep.Track[]).forEach(
                  ([label, arr]) => {
                    newEvent.Tracks[`${collName} | ${label}`] = arr;
                  },
                );
                break;
              case 'edm4hep::TrackerHitCollection':
              case 'edm4hep::TrackerHit3DCollection':
              case 'edm4hep::SimTrackerHitCollection':
                // case 'edm4hep::TrackerHitPlaneCollection':
                // case 'edm4hep::SenseWireHitCollection':

                this.getHits(rawEvent, collection).forEach(([label, arr]) => {
                  newEvent.Hits[`${collName} | ${label}`] = arr;
                });
                break;
              case 'edm4hep::CalorimeterHitCollection':
              case 'edm4hep::SimCalorimeterHitCollection':
                newEvent.CaloCells[collName] = this.getCaloCells(collection);
                break;
              case 'edm4hep::ClusterCollection':
                newEvent.CaloClusters[collName] =
                  this.getCaloClusters(collection);
                break;
              case 'edm4hep::ReconstructedParticleCollection':
                // This excludes collections such as VertexJets, RefinedVertexJets, JetNoIso, PFOsFromJets, or RefinedVertexJets_vtx_RP
                if (collName === 'Jet')
                  newEvent.Jets[collName] = this.getJets(collection);
                else if (collName.toLowerCase().includes('missing'))
                  newEvent.MissingEnergy[collName] =
                    this.getMissingEnergy(collection);
                break;
            }
          },
        );

        this.eventData[eventName] = newEvent;

        console.log(eventName, newEvent);
      },
    );
    return true;
  }

  /** Output event data in Phoenix compatible format */
  getEventData(): any {
    return this.eventData;
  }

  /** Return number of events */
  private getNumEvents(): number {
    return Object.keys(this.rawEventData).length;
  }

  /** Define particle PID based on link */
  private assignPID(rawEvent: any) {
    let linkCollection: edm4hep.Link[] | edm4hep.Association[] | null = null;

    if ('MCRecoAssociations' in rawEvent)
      // Schema 1 and 2
      linkCollection = rawEvent.MCRecoAssociations.collection;
    else if ('RecoMCLink' in rawEvent)
      // Schema 2 and 3
      linkCollection = rawEvent.RecoMCLink.collection;

    const reconstructedParticleCollection = rawEvent.ReconstructedParticles
      ?.collection as edm4hep.ReconstructedParticle[];

    const mcParticleCollection = rawEvent.Particle
      ?.collection as edm4hep.MCParticle[];

    const eFlowTrackCollection = rawEvent.EFlowTrack
      ?.collection as edm4hep.Track[];

    if (
      !linkCollection ||
      !reconstructedParticleCollection ||
      !mcParticleCollection ||
      !eFlowTrackCollection
    )
      return;

    // 'from' and 'to' are single-element arrays in Schema 2
    const first = (ref: ObjectID | ObjectID[]): ObjectID =>
      Array.isArray(ref) ? ref[0] : ref;

    linkCollection.forEach((link: edm4hep.Association | edm4hep.Link) => {
      const recIndex =
        'rec' in link ? link.rec?.index : first(link.from)?.index;
      const simIndex = 'sim' in link ? link.sim?.index : first(link.to)?.index;
      if (recIndex === undefined || simIndex === undefined) {
        return;
      }

      const mcParticle = mcParticleCollection[simIndex];
      const recParticle = reconstructedParticleCollection[recIndex];
      if (!mcParticle || !recParticle?.tracks) {
        return;
      }

      const pdgid = Math.abs(mcParticle.PDG);
      recParticle.tracks.forEach(({ index }) => {
        if (eFlowTrackCollection[index]) {
          eFlowTrackCollection[index].pid =
            Edm4hepJsonLoader.pidNames[pdgid] ?? edm4hep.ParticleType.Other;
        }
      });
    });
  }

  /** Return vertices */
  private getVertices(vertexCollection: edm4hep.Vertex[]): VertexParams[] {
    const color = this.randomColor();

    return vertexCollection.map((rawVertex: edm4hep.Vertex) => ({
      pos: [
        rawVertex.position.x * 0.1,
        rawVertex.position.y * 0.1,
        rawVertex.position.z * 0.1,
      ],
      size: 1,
      vertexType: 'type' in rawVertex ? rawVertex.type : null,
      color,
    }));
  }

  /** Return tracks */
  private getTracks(
    rawEvent: any,
    trackCollection: edm4hep.Track[],
  ): [string, TrackParams[]][] {
    const categories = Object.fromEntries(
      Object.keys(Edm4hepJsonLoader.pidColors).map((type) => [
        type,
        [] as TrackParams[],
      ]),
    ) as Record<string, TrackParams[]>;

    trackCollection.forEach((rawTrack: edm4hep.Track) => {
      const pos: number[][] = []; // An array of positions is needed to render the tracks as bars

      if (
        Array.isArray(rawTrack.trackerHits) &&
        rawTrack.trackerHits.length > 0
      ) {
        rawTrack.trackerHits.forEach((trackerHitRef: ObjectID) => {
          const trackerHits: edm4hep.Hit[] = this.getCollByID(
            rawEvent,
            trackerHitRef.collectionID,
          );

          const position = trackerHits?.[trackerHitRef.index]?.position;
          if (
            position &&
            Number.isFinite(position.x) &&
            Number.isFinite(position.y) &&
            Number.isFinite(position.z)
          ) {
            pos.push([position.x * 0.1, position.y * 0.1, position.z * 0.1]);
          }
        });
      }

      if (
        pos.length === 0 &&
        Array.isArray(rawTrack.trackStates) &&
        rawTrack.trackStates.length > 0
      ) {
        rawTrack.trackStates.forEach((trackState: edm4hep.TrackState) => {
          if (trackState?.referencePoint) {
            const d0 = trackState.D0 ?? 0;
            const z0 = trackState.Z0 ?? 0;
            const phi = trackState.phi ?? 0;
            pos.push([
              (trackState.referencePoint.x - d0 * Math.sin(phi)) * 0.1,
              (trackState.referencePoint.y + d0 * Math.cos(phi)) * 0.1,
              (trackState.referencePoint.z + z0) * 0.1,
            ]);
          }
        });
      }

      const category = rawTrack.pid ?? 'other';

      // EDM4hep TrackState::AtIP has location value 1.
      const ipTrackState = Array.isArray(rawTrack.trackStates)
        ? rawTrack.trackStates.find(
            (state: edm4hep.TrackState) => state?.location === 1,
          )
        : undefined;

      const trackParams: TrackParams = {
        pos,
        chi2: rawTrack.chi2,
        dof: rawTrack.ndf,
        color: Edm4hepJsonLoader.pidColors[rawTrack.pid ?? 'other'],
        linewidth: 1,
      };

      // Extract metadata only when the corresponding values are valid.
      if (
        typeof ipTrackState?.phi === 'number' &&
        Number.isFinite(ipTrackState.phi)
      ) {
        trackParams.phi = ipTrackState.phi;
      }

      if (
        typeof ipTrackState?.tanLambda === 'number' &&
        Number.isFinite(ipTrackState.tanLambda)
      ) {
        const eta = Math.asinh(ipTrackState.tanLambda);

        if (Number.isFinite(eta)) {
          trackParams.eta = eta;
        }
      }

      if (
        typeof ipTrackState?.D0 === 'number' &&
        Number.isFinite(ipTrackState.D0)
      ) {
        // D0 is in mm like the reference point, so scale it to the same
        // units as the track positions above.
        trackParams.d0 = ipTrackState.D0 * 0.1;
      }

      if (
        typeof ipTrackState?.Z0 === 'number' &&
        Number.isFinite(ipTrackState.Z0)
      ) {
        // Z0 is in mm, so scale it like D0.
        trackParams.z0 = ipTrackState.Z0 * 0.1;
      }

      categories[category].push(trackParams);
    });

    return Object.entries(categories).filter(([, arr]) => arr.length !== 0) as [
      string,
      TrackParams[],
    ][];
  }

  /** Return tracker hits */
  private getHits(
    rawEvent: any,
    hitCollection: edm4hep.Hit[],
  ): [string, HitParams[]][] {
    const categories = Object.fromEntries([
      ...Object.keys(Edm4hepJsonLoader.pidColors).map((type) => [
        type,
        [] as HitParams[],
      ]),
      ['overlay', [] as HitParams[]],
      ['secondary', [] as HitParams[]],
    ]) as Record<string, HitParams[]>;

    const colorOverlay = this.randomColor();
    const colorSecondary = this.randomColor();

    hitCollection.forEach((rawHit) => {
      const pos: [number, number, number] = [
        rawHit.position.x * 0.1,
        rawHit.position.y * 0.1,
        rawHit.position.z * 0.1,
      ];

      if ((rawHit.quality & (1 << 31)) !== 0) {
        /* BITOverlay = 31
         * https://github.com/key4hep/EDM4hep/blob/fe5a54046a91a7e648d0b588960db7841aebc670/edm4hep.yaml#L349
         */
        categories.overlay.push({
          type: 'CircularPoint',
          pos,
          color: colorOverlay,
          size: 2,
        });
      } else if ((rawHit.quality & (1 << 30)) !== 0) {
        /* BITProducedBySecondary = 30
         * https://github.com/key4hep/EDM4hep/blob/fe5a54046a91a7e648d0b588960db7841aebc670/edm4hep.yaml#L350
         */
        categories.secondary.push({
          type: 'CircularPoint',
          pos,
          color: colorSecondary,
          size: 2,
        });
      } else {
        let ref: ObjectID | null = null;

        if ('particle' in rawHit && rawHit.particle.length > 0) {
          // 'particle' exists in type SimTrackerHit from Schema2 onwards
          ref = rawHit.particle[0];
        } else if ('MCParticle' in rawHit) {
          // 'MCParticle' only exists in type SimTrackerHit within Schema1
          ref = rawHit.MCParticle;
        }

        // Hits without an associated particle are of an unknown type (i.e. reconstructed tracker hits)
        const particle =
          ref && this.getCollByID(rawEvent, ref.collectionID)?.[ref.index];

        const particleType =
          Edm4hepJsonLoader.pidNames[Math.abs(particle?.PDG)] ?? // SimTrackerHit
          edm4hep.ParticleType.Other; // TrackerHit and TrackerHit3D

        categories[particleType].push({
          type: 'CircularPoint',
          pos,
          color: `#${Edm4hepJsonLoader.pidColors[particleType]}`,
          size: 2,
        });
      }
    });

    return Object.entries(categories).filter(([, arr]) => arr.length !== 0);
  }

  /** Returns Calo cells */
  private getCaloCells(
    caloCellCollection: edm4hep.CaloCell[],
  ): CaloCellParams[] {
    const cells: Omit<CaloCellParams, 'uuid'>[] = [];
    const hue = Math.floor(Math.random() * 358);

    // Find smallest distance between cell centers and use it as cell size
    let drmin = Infinity;
    for (let i = 0; i < 1e4; ++i) {
      const j = Math.floor(Math.random() * caloCellCollection.length);
      const k = Math.floor(Math.random() * caloCellCollection.length);
      if (j === k) {
        continue;
      }

      const dx2 = Math.pow(
        caloCellCollection[j].position.x - caloCellCollection[k].position.x,
        2,
      );
      const dy2 = Math.pow(
        caloCellCollection[j].position.y - caloCellCollection[k].position.y,
        2,
      );
      const dz2 = Math.pow(
        caloCellCollection[j].position.z - caloCellCollection[k].position.z,
        2,
      );
      const dr = Math.sqrt(dx2 + dy2 + dz2);

      if (dr < drmin) {
        drmin = dr;
      }
    }

    const side =
      Number.isFinite(drmin) && Math.floor(drmin) * 0.1 > 1
        ? Math.floor(drmin) * 0.1
        : 1;

    caloCellCollection.forEach((rawCell) => {
      const x = rawCell.position.x * 0.1;
      const y = rawCell.position.y * 0.1;
      const z = rawCell.position.z * 0.1;
      const rho = Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2));
      // edm4hep writes cell energies in GeV, the event display works in MeV.
      const energyMeV = rawCell.energy * 1000;

      cells.push({
        eta: rho === 0 ? 0 : Math.asinh(z / rho), // Check because '0 / 0 = NaN'
        phi: Math.atan2(y, x), // Safer equivalent to 'Math.acos(x / rho) * Math.sign(y)'
        energy: energyMeV,
        radius: Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2) + Math.pow(z, 2)),
        // z,
        color: this.convHSLtoHEX(hue, energyMeV),
        opacity: this.valToOpacity(energyMeV, 1, 1000),
        side: side,
        length: side, // expecting cells in multiple layers
      });
    });

    return cells as CaloCellParams[];
  }

  /** Return Calo clusters */
  private getCaloClusters(
    caloClusterCollection: edm4hep.CaloCluster[],
  ): CaloClusterParams[] {
    const clusters: CaloClusterParams[] = [];

    caloClusterCollection.forEach((rawCluster) => {
      const x = rawCluster.position.x * 0.1;
      const y = rawCluster.position.y * 0.1;
      const z = rawCluster.position.z * 0.1;
      const rho = Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2));

      clusters.push({
        eta: rho === 0 ? 0 : Math.asinh(z / rho), // Check because '0 / 0 = NaN'
        phi: Math.atan2(y, x),
        energy: rawCluster.energy * 1000,
        displayScale: 0.1,
        radius: Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2) + Math.pow(z, 2)),
        // z: (overrides z position)
        side: 4,
        // length (overrides length (depth) of the cluster box)
        // color (overrides color for rendering)
        theta: Math.atan2(rho, z),
        // opacity (overrides opacity value)
      });
    });

    return clusters;
  }

  /** Return jets */
  private getJets(jetCollection: edm4hep.ReconstructedParticle[]): JetParams[] {
    const jets: JetParams[] = [];

    jetCollection.forEach((rawJet) => {
      const px: number = rawJet.momentum.x;
      const py: number = rawJet.momentum.y;
      const pz: number = rawJet.momentum.z;
      const p = Math.sqrt(px * px + py * py + pz * pz);
      const pt = Math.sqrt(Math.pow(px, 2) + Math.pow(py, 2));
      const eta = pt === 0 ? 0 : Math.asinh(pz / pt);
      // edm4hep writes energies in GeV, the event display works in MeV.
      const energyMeV = rawJet.energy * 1000;

      jets.push({
        eta,
        phi: Math.atan2(py, px),
        theta: 2 * Math.atan(Math.exp(-eta)),
        energy: energyMeV,
        et: p === 0 ? 0 : (energyMeV * pt) / p,
        // Keeps the drawn cone the size it had when the energy was in GeV.
        displayScale: 0.1,
        // coneR: (overrides cone radius for visualization width)
        origin_X: rawJet.referencePoint.x * 0.1,
        origin_Y: rawJet.referencePoint.y * 0.1,
        origin_Z: rawJet.referencePoint.z * 0.1,
        // color: (overrides color for rendering)
      });
    });

    return jets;
  }

  /** Return missing energy */
  private getMissingEnergy(
    missingEnergyCollection: edm4hep.ReconstructedParticle[],
  ): MissingEnergyParams[] {
    const missingEnergies: MissingEnergyParams[] = [];

    missingEnergyCollection.forEach((rawMissingEnergy) => {
      const px: number = rawMissingEnergy.momentum.x;
      const py: number = rawMissingEnergy.momentum.y;
      const pz: number = rawMissingEnergy.momentum.z;
      const p = Math.sqrt(Math.pow(px, 2) + Math.pow(py, 2) + Math.pow(pz, 2));
      const energyMeV = rawMissingEnergy.energy * 1000;

      missingEnergies.push({
        etx: p === 0 ? 0 : (energyMeV * px) / p,
        ety: p === 0 ? 0 : (energyMeV * py) / p,
        displayScale: 0.01, // Preserve the size of the line in EDM4hep scenes.
        color: '#ff69b4',
      });
    });

    return missingEnergies;
  }

  /** Return a random colour */
  private randomColor() {
    return `#${Math.floor(Math.random() * 16777215)
      .toString(16)
      .padStart(6, '0')
      .toUpperCase()}`;
  }

  /** Get the required collection */
  private getCollByID(event: any, id: number) {
    const coll = Object.values(event).find((c: any) => c?.collID === id) as any;
    return coll?.collection;
  }

  /** Return a lightness value from the passed number and range */
  private valToLightness(v: number, min: number, max: number): number {
    let lightness = 80 - ((v - min) * 65) / (max - min);
    if (lightness < 20) {
      lightness = 20;
    }
    if (lightness > 85) {
      lightness = 85;
    }

    return lightness;
  }

  /** Return a opacity value from the passed number and range */
  private valToOpacity(v: number, min: number, max: number): number {
    let opacity = 0.2 + ((v - min) * 0.65) / (max - min);
    if (opacity < 0.2) {
      opacity = 0.2;
    }
    if (opacity > 0.8) {
      opacity = 0.8;
    }

    return opacity;
  }

  /** Helper conversion of HSL to hexadecimal */
  private convHSLtoHEX(h: number, energy: number): string {
    const s = Math.floor(Math.random() * 101);
    // Energy is in MeV, so the lightness scale is the GeV one times 1000.
    const l = this.valToLightness(energy, 1, 1000) / 100;

    const a = (s * Math.min(l, 1 - l)) / 100;

    const f = (n: number) => {
      const k = (n + h / 30) % 12;
      const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color)
        .toString(16)
        .padStart(2, '0');
    };

    return `#${f(0)}${f(8)}${f(4)}`;
  }
}
