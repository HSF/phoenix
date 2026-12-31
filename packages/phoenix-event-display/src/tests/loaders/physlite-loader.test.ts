/**
 * @jest-environment jsdom
 */
import { openFile } from 'jsroot';
import { treeProcess } from 'jsroot/tree';
import { Group, Line } from 'three';
import { InfoLogger } from '../../helpers/info-logger';
import { PHYSLITELoader } from '../../loaders/physlite-loader';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';
import { ThreeManager } from '../../managers/three-manager/index';
import { UIManager } from '../../managers/ui-manager/index';

jest.mock('../../managers/three-manager/index');

/** Values of the branches of one entry, keyed by full branch name. */
type Entry = { [branch: string]: any };

/**
 * Make the mocked jsroot serve a CollectionTree with the given entries.
 * As in jsroot, only branches added to the selector are read into tgtobj.
 */
function mockTree(entries: Entry[], branches = Object.keys(entries[0] ?? {})) {
  const tree = {
    fEntries: entries.length,
    fBranches: { arr: branches.map((fName) => ({ fName })) },
  };
  const readObject = jest.fn().mockResolvedValue(tree);
  (openFile as jest.Mock).mockResolvedValue({ readObject });

  (treeProcess as jest.Mock).mockImplementation(
    async (_tree: any, selector: any, args: { numentries: number }) => {
      for (let i = 0; i < args.numentries && !selector.aborted; i++) {
        selector.tgtobj = {};
        for (const { branch, key } of selector.branches) {
          selector.tgtobj[key] = entries[i][branch];
        }
        selector.Process(i);
      }
    },
  );

  return { readObject };
}

/** Names of the branches the loader asked jsroot to read. */
function readBranches(): string[] {
  const selector = (treeProcess as jest.Mock).mock.calls[0][1];
  return selector.branches.map(({ branch }: { branch: string }) => branch);
}

describe('PHYSLITELoader', () => {
  const eventInfo = {
    'EventInfoAuxDyn.eventNumber': 42,
    'EventInfoAuxDyn.runNumber': 7,
  };

  let loader: PHYSLITELoader;

  beforeEach(() => {
    loader = new PHYSLITELoader();
  });

  describe('opening the file', () => {
    it('should read the CollectionTree of the given file', async () => {
      const { readObject } = mockTree([eventInfo]);

      await loader.getEventData('https://example.com/physlite.root');

      expect(openFile).toHaveBeenCalledWith(
        'https://example.com/physlite.root',
      );
      expect(readObject).toHaveBeenCalledWith('CollectionTree');
    });

    it('should reject a file without a CollectionTree', async () => {
      (openFile as jest.Mock).mockResolvedValue({
        readObject: jest.fn().mockResolvedValue(null),
      });

      await expect(loader.getEventData('other.root')).rejects.toThrow(
        'No CollectionTree found',
      );
    });

    it('should reject a CollectionTree without entries', async () => {
      mockTree([]);

      await expect(loader.getEventData('empty.root')).rejects.toThrow(
        'CollectionTree has no entries',
      );
      expect(treeProcess).not.toHaveBeenCalled();
    });
  });

  describe('events', () => {
    it('should key events by event number and keep the run number', async () => {
      mockTree([
        eventInfo,
        { ...eventInfo, 'EventInfoAuxDyn.eventNumber': 43 },
      ]);

      const events = await loader.getEventData('file.root');

      expect(Object.keys(events)).toEqual(['Event 42', 'Event 43']);
      expect(events['Event 43']).toMatchObject({
        'event number': 43,
        'run number': 7,
      });
    });

    it('should number events by position without EventInfo branches', async () => {
      const met = {
        'MET_Core_AnalysisMETAuxDyn.mpx': [1],
        'MET_Core_AnalysisMETAuxDyn.mpy': [2],
      };
      mockTree([met, met]);

      const events = await loader.getEventData('file.root');

      expect(Object.keys(events)).toEqual(['Event 0', 'Event 1']);
      expect(events['Event 1']['run number']).toBe(0);
      expect(readBranches()).toEqual(Object.keys(met));
    });

    it('should not load more events than maxEvents', async () => {
      const entries = [1, 2, 3].map((eventNumber) => ({
        'EventInfoAuxDyn.eventNumber': eventNumber,
      }));
      mockTree(entries);

      const events = await new PHYSLITELoader(2).getEventData('file.root');

      expect(Object.keys(events)).toEqual(['Event 1', 'Event 2']);
    });
  });

  describe('selecting branches', () => {
    it('should skip a collection if one of its branches is missing', async () => {
      mockTree([
        {
          ...eventInfo,
          // No mass branch, so the jets cannot be read.
          'AnalysisJetsAuxDyn.pt': [1000],
          'AnalysisJetsAuxDyn.eta': [0],
          'AnalysisJetsAuxDyn.phi': [0],
          'AnalysisMuonsAuxDyn.pt': [1000],
          'AnalysisMuonsAuxDyn.eta': [0],
          'AnalysisMuonsAuxDyn.phi': [0],
        },
      ]);

      const event = (await loader.getEventData('file.root'))['Event 42'];

      expect(event.Jets).toBeUndefined();
      expect(event.Muons['AnalysisMuons']).toHaveLength(1);
      expect(
        readBranches().filter((name) => name.startsWith('AnalysisJets')),
      ).toEqual([]);
    });

    it('should keep the object type of a collection that is empty in an event', async () => {
      mockTree([
        {
          ...eventInfo,
          'PrimaryVerticesAuxDyn.x': [],
          'PrimaryVerticesAuxDyn.y': [],
          'PrimaryVerticesAuxDyn.z': [],
        },
      ]);

      const event = (await loader.getEventData('file.root'))['Event 42'];

      expect(event.Vertices).toEqual({});
    });

    it('should group collections of the same object type', async () => {
      const jets = (prefix: string, pt: number) => ({
        [`${prefix}.pt`]: [pt],
        [`${prefix}.eta`]: [0],
        [`${prefix}.phi`]: [0],
        [`${prefix}.m`]: [0],
      });
      mockTree([
        {
          ...eventInfo,
          ...jets('AnalysisJetsAuxDyn', 1000),
          ...jets('AnalysisLargeRJetsAuxDyn', 2000),
        },
      ]);

      const event = (await loader.getEventData('file.root'))['Event 42'];

      expect(event.Jets['AnalysisJets'][0].pt).toBe(1000);
      expect(event.Jets['AnalysisLargeRJets'][0].pt).toBe(2000);
    });
  });

  describe('converting objects', () => {
    /** Load a single event containing the given branches. */
    async function loadEvent(branches: Entry) {
      mockTree([{ ...eventInfo, ...branches }]);
      return (await loader.getEventData('file.root'))['Event 42'];
    }

    it('should compute the energy of electrons from pt, eta and mass', async () => {
      const event = await loadEvent({
        'AnalysisElectronsAuxDyn.pt': new Float32Array([3000, 1000]),
        'AnalysisElectronsAuxDyn.eta': new Float32Array([0, 1]),
        'AnalysisElectronsAuxDyn.phi': new Float32Array([0.5, -0.5]),
        'AnalysisElectronsAuxDyn.m': new Float32Array([4000, 0]),
      });

      const [first, second] = event.Electrons['AnalysisElectrons'] as any[];
      expect(first).toEqual({
        pt: 3000,
        eta: 0,
        phi: 0.5,
        energy: 5000,
        pdgId: -1,
      });
      expect(second.energy).toBeCloseTo(1000 * Math.cosh(1));
    });

    it('should treat muons, which have no mass branch, as massless', async () => {
      const event = await loadEvent({
        'AnalysisMuonsAuxDyn.pt': [1000],
        'AnalysisMuonsAuxDyn.eta': [2],
        'AnalysisMuonsAuxDyn.phi': [0],
      });

      const [muon] = event.Muons['AnalysisMuons'] as any[];
      expect(muon.energy).toBeCloseTo(1000 * Math.cosh(2));
    });

    const leptonTypes = ['Electrons', 'Muons'] as const;

    it.each(leptonTypes)(
      'should bend opposite-charge %s in opposite directions',
      async (type) => {
        const prefix = `Analysis${type}AuxDyn`;
        const event = await loadEvent({
          [`${prefix}.pt`]: [3000, 3000],
          [`${prefix}.eta`]: [0, 0],
          [`${prefix}.phi`]: [0, 0],
          [`${prefix}.m`]: [0, 0],
          [`${prefix}.charge`]: new Float32Array([-1, 1]),
        });

        const group = new Group();
        const logger = new InfoLogger();
        const threeManager = new ThreeManager(logger);
        jest
          .spyOn(threeManager, 'addEventDataTypeGroup')
          .mockReturnValue(group);
        loader.buildEventData(
          event,
          threeManager,
          new UIManager(threeManager),
          logger,
        );

        const lines = group.getObjectsByProperty('type', 'Line') as Line[];
        expect(lines).toHaveLength(2);
        const endY = lines.map(({ geometry }) => {
          const positions = geometry.getAttribute('position');
          return positions.getY(positions.count - 1);
        });
        expect(endY[0]).toBeGreaterThan(0);
        expect(endY[1]).toBeCloseTo(-endY[0]);
      },
    );

    it.each(leptonTypes)(
      'should load %s with the negative fallback when charge is absent',
      async (type) => {
        const prefix = `Analysis${type}AuxDyn`;
        const event = await loadEvent({
          [`${prefix}.pt`]: [3000],
          [`${prefix}.eta`]: [0],
          [`${prefix}.phi`]: [0],
          [`${prefix}.m`]: [0],
        });

        expect(readBranches()).not.toContain(`${prefix}.charge`);
        expect(event[type][`Analysis${type}`]).toMatchObject([{ pdgId: -1 }]);
      },
    );

    it('should not assign a pdgId to photons', async () => {
      const event = await loadEvent({
        'AnalysisPhotonsAuxDyn.pt': [1000],
        'AnalysisPhotonsAuxDyn.eta': [0],
        'AnalysisPhotonsAuxDyn.phi': [0],
        'AnalysisPhotonsAuxDyn.m': [0],
      });

      const [photon] = event.Photons['AnalysisPhotons'] as any[];
      expect(photon).not.toHaveProperty('pdgId');
    });

    it('should convert track parameters', async () => {
      const theta = Math.PI / 6;
      const event = await loadEvent({
        'InDetTrackParticlesAuxDyn.d0': [0.1],
        'InDetTrackParticlesAuxDyn.z0': [-20],
        'InDetTrackParticlesAuxDyn.theta': [theta],
        'InDetTrackParticlesAuxDyn.phi': [1.5],
        'InDetTrackParticlesAuxDyn.qOverP': [-0.001],
      });

      const [track] = event.Tracks['InDetTrackParticles'] as any[];
      expect(track.dparams).toEqual([0.1, -20, 1.5, theta, -0.001]);
      expect(track).toMatchObject({ d0: 0.1, z0: -20, phi: 1.5 });
      // p = 1 / |q/p| = 1000 and pT = p * sin(30 degrees)
      expect(track.pT).toBeCloseTo(500);
      expect(track.eta).toBeCloseTo(-Math.log(Math.tan(theta / 2)));
    });

    it('should drop tracks that cannot be extrapolated', async () => {
      const event = await loadEvent({
        'GSFTrackParticlesAuxDyn.d0': [1, 2, 3, 4, 5],
        'GSFTrackParticlesAuxDyn.z0': [0, 0, 0, 0, 0],
        // Along the beam in either direction, no momentum, NaN, valid
        'GSFTrackParticlesAuxDyn.theta': [0, Math.PI, 1, 1, 1],
        'GSFTrackParticlesAuxDyn.phi': [0, 0, 0, 0, 0],
        'GSFTrackParticlesAuxDyn.qOverP': [0.001, 0.001, 0, NaN, 0.001],
      });

      const tracks = event.Tracks['GSFTrackParticles'] as any[];
      expect(tracks.map(({ d0 }) => d0)).toEqual([5]);
    });

    it.each([
      ['a number', 10, -20],
      ['an array', [10], [-20]],
    ])('should convert MET stored as %s', async (_type, mpx, mpy) => {
      const event = await loadEvent({
        'MET_Core_AnalysisMETAuxDyn.mpx': mpx,
        'MET_Core_AnalysisMETAuxDyn.mpy': mpy,
      });

      expect(event.MissingEnergy['MET']).toEqual([
        { etx: 10, ety: -20, displayScale: 0.001 },
      ]);
    });

    it('should draw the MET line the length the magnitude has in GeV', async () => {
      // 42.6 GeV of missing energy, which xAOD stores as 42596 MeV.
      const event = await loadEvent({
        'MET_Core_AnalysisMETAuxDyn.mpx': -25057.1,
        'MET_Core_AnalysisMETAuxDyn.mpy': -34447,
      });

      const line = PhoenixObjects.getMissingEnergy(
        event.MissingEnergy['MET'][0],
      ) as Line;
      const position = line.geometry.getAttribute('position');

      // 42.6 mm, the same length the JiveXML loader draws for this MET, not
      // the 42.6 m that passing MeV through unchanged gives.
      expect(Math.hypot(position.getX(1), position.getY(1))).toBeCloseTo(
        42.6,
        1,
      );
    });

    it('should convert vertices', async () => {
      const event = await loadEvent({
        'PrimaryVerticesAuxDyn.x': [1, 4],
        'PrimaryVerticesAuxDyn.y': [2, 5],
        'PrimaryVerticesAuxDyn.z': [3, 6],
      });

      expect(event.Vertices['PrimaryVertices']).toEqual([
        { x: 1, y: 2, z: 3 },
        { x: 4, y: 5, z: 6 },
      ]);
    });

    it('should convert calo clusters', async () => {
      const event = await loadEvent({
        'egammaClustersAuxDyn.calE': [5000],
        'egammaClustersAuxDyn.calEta': [1.2],
        'egammaClustersAuxDyn.calPhi': [-0.3],
      });

      expect(event.CaloClusters['egammaClusters']).toEqual([
        { energy: 5000, eta: 1.2, phi: -0.3 },
      ]);
    });

    it('should leave out a collection whose branches hold no data', async () => {
      const event = await loadEvent({
        'egammaClustersAuxDyn.calE': undefined,
        'egammaClustersAuxDyn.calEta': undefined,
        'egammaClustersAuxDyn.calPhi': undefined,
      });

      expect(event.CaloClusters).toEqual({});
    });
  });
});
