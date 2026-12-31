/**
 * @jest-environment jsdom
 */
import { Group, Scene } from 'three';
import { JiveXMLLoader } from '../../loaders/jivexml-loader';
import { Cut } from '../../lib/models/cut.model';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';
import { ColorManager } from '../../managers/three-manager/color-manager';
import { type SceneManager } from '../../managers/three-manager/scene-manager';

describe('JiveXMLLoader', () => {
  describe('getTracks', () => {
    const getTracks = () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Track count="2" storeGateKey="SomeTracks">
          <chi2>1.0 1.0</chi2>
          <numDoF>3 3</numDoF>
          <pt>10.0 10.0</pt>
          <d0>0.1 0.1</d0>
          <z0>1.0 1.0</z0>
          <phi0>0.5 0.5</phi0>
          <cotTheta>1.0 -1.0</cotTheta>
        </Track>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      return loader.getEventData().Tracks.SomeTracks;
    };

    it('should give forward and backward tracks a theta in (0, PI)', () => {
      const [forward, backward] = getTracks();

      expect(forward.dparams[3]).toBeCloseTo(Math.PI / 4);
      expect(backward.dparams[3]).toBeCloseTo((3 * Math.PI) / 4);
    });

    it('should keep the charge of backward tracks', () => {
      const [forward, backward] = getTracks();
      const momentum = 10000 / Math.sin(Math.PI / 4);

      expect(forward.dparams[4]).toBeCloseTo(1 / momentum, 10);
      expect(backward.dparams[4]).toBeCloseTo(1 / momentum, 10);
    });

    it('should give backward tracks a negative eta', () => {
      const [forward, backward] = getTracks();

      expect(forward.eta).toBeCloseTo(0.8814, 4);
      expect(backward.eta).toBeCloseTo(-0.8814, 4);
    });

    it('should convert d0 and z0 from cm to mm', () => {
      const [forward] = getTracks();

      // JiveXML writes d0 = 0.1 cm and z0 = 1.0 cm
      expect(forward.dparams[0]).toBeCloseTo(1.0);
      expect(forward.dparams[1]).toBeCloseTo(10.0);
    });

    it('should normalize phi0 and keep it consistent with dparams', () => {
      const phiValues = [
        4 * Math.PI,
        -4 * Math.PI,
        3.5 * Math.PI,
        -3.5 * Math.PI,
        4.5,
        -4.0,
      ];
      const count = phiValues.length;
      const ones = Array(count).fill('1.0').join(' ');
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Track count="${count}" storeGateKey="WrappedPhiTracks">
          <chi2>${ones}</chi2>
          <numDoF>${Array(count).fill('3').join(' ')}</numDoF>
          <pt>${Array(count).fill('10.0').join(' ')}</pt>
          <d0>${Array(count).fill('0.1').join(' ')}</d0>
          <z0>${ones}</z0>
          <phi0>${phiValues.join(' ')}</phi0>
          <cotTheta>${ones}</cotTheta>
        </Track>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      const tracks = loader.getEventData().Tracks.WrappedPhiTracks;

      expect(tracks).toHaveLength(6);
      expect(tracks[0].phi).toBeCloseTo(0);
      expect(tracks[1].phi).toBeCloseTo(0);
      expect(tracks[2].phi).toBeCloseTo(-Math.PI / 2);
      expect(tracks[3].phi).toBeCloseTo(Math.PI / 2);
      expect(tracks[4].phi).toBeCloseTo(4.5 - 2 * Math.PI);
      expect(tracks[5].phi).toBeCloseTo(-4.0 + 2 * Math.PI);
      expect(
        tracks.every(
          (track: { phi: number; dparams: number[] }) =>
            track.phi >= -Math.PI &&
            track.phi <= Math.PI &&
            track.dparams[2] === track.phi,
        ),
      ).toBe(true);
    });
  });

  describe('getMuons and getElectrons', () => {
    const getLeptons = () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Muon count="2" storeGateKey="SomeMuons">
          <chi2>1.0 1.0</chi2>
          <energy>20.0 20.0</energy>
          <eta>0.5 0.5</eta>
          <phi>1.0 1.0</phi>
          <pt>10.0 10.0</pt>
          <pdgId>13 -13</pdgId>
        </Muon>
        <Electron count="2" storeGateKey="SomeElectrons">
          <author>1 1</author>
          <energy>20.0 20.0</energy>
          <eta>0.5 0.5</eta>
          <phi>1.0 1.0</phi>
          <pt>10.0 10.0</pt>
          <pdgId>11 -11</pdgId>
        </Electron>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      const eventData = loader.getEventData();
      return {
        muons: eventData.Muons.SomeMuons,
        electrons: eventData.Electrons.SomeElectrons,
      };
    };

    it('should give negative muons and electrons a negative charge sign', () => {
      const { muons, electrons } = getLeptons();

      // mu- is +13 and e- is +11 in the PDG convention used by JiveXML
      expect(Math.sign(muons[0].pdgId)).toBe(-1);
      expect(Math.sign(electrons[0].pdgId)).toBe(-1);
    });

    it('should give positive muons and electrons a positive charge sign', () => {
      const { muons, electrons } = getLeptons();

      expect(Math.sign(muons[1].pdgId)).toBe(1);
      expect(Math.sign(electrons[1].pdgId)).toBe(1);
    });

    it('should keep the magnitude of the PDG code', () => {
      const { muons, electrons } = getLeptons();

      expect(Math.abs(muons[0].pdgId)).toBe(13);
      expect(Math.abs(electrons[0].pdgId)).toBe(11);
    });
  });

  describe('getTracks without chi2 and numDoF', () => {
    it('should keep the default chi2 and dof of every track', () => {
      // Some JiveXML collections carry no chi2 or numDoF arrays at all.
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Track count="2" storeGateKey="SomeTracks">
          <pt>10.0 10.0</pt>
          <d0>0.1 0.1</d0>
          <z0>1.0 1.0</z0>
          <phi0>0.5 0.5</phi0>
          <cotTheta>1.0 -1.0</cotTheta>
        </Track>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      const tracks = loader.getEventData().Tracks.SomeTracks;

      expect(tracks.map((track: any) => track.chi2)).toEqual([0, 0]);
      expect(tracks.map((track: any) => track.dof)).toEqual([0, 0]);

      // A cut drops an object whose field is undefined, so a track left with
      // an undefined chi2 or dof disappears from the display.
      const chi2Cut = new Cut('chi2', 0, 100);
      const dofCut = new Cut('dof', 0, 100);
      tracks.forEach((track: any) => {
        expect(chi2Cut.cutPassed(track.chi2)).toBe(true);
        expect(dofCut.cutPassed(track.dof)).toBe(true);
      });
    });

    it('should count and log bad tracks without producing NaN', () => {
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Track count="1" storeGateKey="SomeTracks">
          <pt>10.0</pt>
          <d0>0.1</d0>
          <z0>1.0</z0>
          <phi0>NaN</phi0>
          <cotTheta>1.0</cotTheta>
          <numPolyline>2</numPolyline>
          <polylineX>5.0 1.0</polylineX>
          <polylineY>0.0 0.0</polylineY>
          <polylineZ>0.0 0.0</polylineZ>
        </Track>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      loader.getEventData();

      expect(logSpy).toHaveBeenCalledWith(
        '1 tracks had "Improper angles" and were marked as bad.',
      );
      expect(logSpy).toHaveBeenCalledWith(
        '1 tracks had "Hits not sorted" and were marked as bad.',
      );
      logSpy.mockRestore();
    });
  });

  describe('getCaloClusters', () => {
    it('should keep the transverse energy of clusters as et', () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Cluster count="2" storeGateKey="SomeClusters">
          <et>25.0 40.0</et>
          <eta>0.5 -1.5</eta>
          <phi>0.1 2.0</phi>
        </Cluster>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      const clusters = loader.getEventData().CaloClusters.SomeClusters;

      expect(clusters.map((c) => c.et)).toEqual([25000, 40000]);
      expect(clusters.map((c) => c.energy)).toEqual([25000, 40000]);
    });
  });

  describe('getVertices', () => {
    const getEventData = () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Track count="1" storeGateKey="SomeTracks">
          <chi2>1.0</chi2>
          <numDoF>3</numDoF>
          <pt>10.0</pt>
          <d0>0.0</d0>
          <z0>-4.5</z0>
          <phi0>0.5</phi0>
          <cotTheta>1.0</cotTheta>
          <numPolyline>3</numPolyline>
          <polylineX>0.1 3.0 6.0</polylineX>
          <polylineY>-0.2 2.0 4.0</polylineY>
          <polylineZ>-4.5 -1.0 2.5</polylineZ>
        </Track>
        <RVx count="1" storeGateKey="SomeVertices">
          <chi2>1.0</chi2>
          <numTracks>1</numTracks>
          <primVxCand>1</primVxCand>
          <sgkey>SomeTracks</sgkey>
          <tracks>0</tracks>
          <vertexType>1</vertexType>
          <x>0.1</x>
          <y>-0.2</y>
          <z>-4.5</z>
        </RVx>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      return loader.getEventData();
    };

    it('keeps complete vertices when a coordinate array is too short', () => {
      const loader = new JiveXMLLoader();
      loader.process(`<Event eventNumber="1" runNumber="1">
        <RVx count="2" storeGateKey="V">
          <x>1 2</x><y>3 4</y><z>5</z>
        </RVx>
      </Event>`);

      expect(loader.getEventData().Vertices.V).toEqual([
        expect.objectContaining({ x: 10, y: 30, z: 50 }),
      ]);
    });

    it('preserves track links after skipping a non-finite vertex', () => {
      const loader = new JiveXMLLoader();
      loader.process(`<Event eventNumber="1" runNumber="1">
        <RVx count="2" storeGateKey="V">
          <x>NaN 2</x><y>3 4</y><z>5 6</z>
          <numTracks>1 1</numTracks><tracks>7 8</tracks>
        </RVx>
      </Event>`);

      expect(loader.getEventData().Vertices.V).toEqual([
        expect.objectContaining({ x: 20, y: 40, z: 60, linkedTracks: [8] }),
      ]);
    });

    it('should convert vertex positions from cm to mm', () => {
      const [vertex] = getEventData().Vertices.SomeVertices;

      expect(vertex.x).toBeCloseTo(1);
      expect(vertex.y).toBeCloseTo(-2);
      expect(vertex.z).toBeCloseTo(-45);
    });

    it('should put a vertex at the start of its linked track', () => {
      const eventData = getEventData();
      const [vertex] = eventData.Vertices.SomeVertices;
      const [track] = eventData.Tracks.SomeTracks;

      expect(vertex.linkedTracks).toEqual([0]);
      expect(vertex.x).toBeCloseTo(track.pos[0][0]);
      expect(vertex.y).toBeCloseTo(track.pos[0][1]);
      expect(vertex.z).toBeCloseTo(track.pos[0][2]);
    });

    it('should color tracks by vertex for JiveXML data', () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Track count="3" storeGateKey="InDetTrackParticles_xAOD">
          <chi2>1.0 1.5 2.0</chi2>
          <numDoF>3 4 5</numDoF>
          <pt>10.0 -15.0 20.0</pt>
          <d0>0.0 0.1 -0.1</d0>
          <z0>0.0 1.0 -1.0</z0>
          <phi0>0.5 1.0 1.5</phi0>
          <cotTheta>1.0 0.5 -0.5</cotTheta>
          <numPolyline>3 3 3</numPolyline>
          <polylineX>0.0 3.0 6.0 0.0 2.0 4.0 0.0 1.0 2.0</polylineX>
          <polylineY>0.0 2.0 4.0 0.0 3.0 6.0 0.0 -2.0 -4.0</polylineY>
          <polylineZ>0.0 1.0 2.0 1.0 2.0 3.0 -1.0 -2.0 -3.0</polylineZ>
        </Track>
        <RVx count="2" storeGateKey="Vertices_xAOD">
          <chi2>1.0 2.0</chi2>
          <numTracks>2 1</numTracks>
          <primVxCand>1 0</primVxCand>
          <sgkey>InDetTrackParticles_xAOD InDetTrackParticles_xAOD</sgkey>
          <tracks>0 2 1</tracks>
          <vertexType>1 3</vertexType>
          <x>0.0 0.0</x>
          <y>0.0 0.0</y>
          <z>0.0 0.1</z>
        </RVx>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      const eventData = loader.getEventData();

      const scene = new Scene();
      const tracks = new Group();
      tracks.name = 'InDetTrackParticles_xAOD';
      eventData.Tracks.InDetTrackParticles_xAOD.forEach(
        (p: any, index: number) =>
          tracks.add(PhoenixObjects.getTrack({ ...p, index })),
      );

      const vertices = new Group();
      vertices.name = 'Vertices';
      eventData.Vertices.Vertices_xAOD.forEach((p: any) =>
        vertices.add(PhoenixObjects.getVertex(p)),
      );
      scene.add(tracks, vertices);

      const colorManager = new ColorManager({
        getScene: () => scene,
      } as unknown as SceneManager);

      expect(colorManager.colorTracksByVertex('InDetTrackParticles_xAOD')).toBe(
        3,
      );
    });
  });

  describe('getCaloCells', () => {
    const getCaloCells = () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <LAr count="1">
          <eta>-0.5</eta>
          <phi>1.0</phi>
          <energy>3.5</energy>
          <id>3</id>
        </LAr>
        <TILE count="2">
          <eta>0.1 0.2</eta>
          <phi>0.3 0.4</phi>
          <energy>1.5 2.5</energy>
          <id>1 2</id>
        </TILE>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      return loader.getEventData().CaloCells;
    };

    it('should read the Tile calorimeter cells from the TILE element', () => {
      const cells = getCaloCells();

      expect(cells['TILE']).toHaveLength(2);
      expect(cells['TILE'][0].eta).toBeCloseTo(0.1);
      expect(cells['TILE'][1].energy).toBeCloseTo(2500);
    });

    it('should still read the LAr cells', () => {
      expect(getCaloCells()['LAr']).toHaveLength(1);
    });
  });

  describe('compound object energies', () => {
    const getEventData = () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Electron count="1" storeGateKey="Electrons">
          <author>egamma</author>
          <energy>50.0</energy>
          <eta>1.5</eta>
          <phi>0.8</phi>
          <pt>5.0</pt>
          <pdgId>11</pdgId>
        </Electron>
        <Muon count="1" storeGateKey="Muons">
          <chi2>1.0</chi2>
          <energy>60.0</energy>
          <eta>2.5</eta>
          <phi>-2.4</phi>
          <pt>15.0</pt>
          <pdgId>13</pdgId>
        </Muon>
        <Photon count="1" storeGateKey="Photons">
          <author>author4</author>
          <energy>80.0</energy>
          <eta>-0.46</eta>
          <phi>-0.75</phi>
          <pt>22.0</pt>
        </Photon>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      return loader.getEventData();
    };

    it('should convert electron, muon and photon energies from GeV to MeV', () => {
      const eventData = getEventData();

      // JiveXML writes these energies in GeV, like pt and the jet and cluster
      // energies, which the loader already converts.
      expect(eventData.Electrons.Electrons[0].energy).toBeCloseTo(50000);
      expect(eventData.Muons.Muons[0].energy).toBeCloseTo(60000);
      expect(eventData.Photons.Photons[0].energy).toBeCloseTo(80000);
    });

    it('should keep the energy and the pt of a compound object in the same units', () => {
      const photon = getEventData().Photons.Photons[0];

      // The fixture stores energy 80 and pt 22; both are converted to MeV,
      // so their ratio is unchanged.
      expect(photon.pt).toBeCloseTo(22000);
      expect(photon.energy / photon.pt).toBeCloseTo(80000 / 22000);
    });

    it('should draw a photon cluster whose depth scales with its energy', () => {
      const photon = getEventData().Photons.Photons[0];
      const cluster: any = PhoenixObjects.getCluster({
        energy: photon.energy,
        phi: photon.phi,
        eta: photon.eta,
      });

      // The cluster depth is energy * 0.03, so 80 GeV gives 2400 mm. In GeV
      // the depth would be 2.4 mm and the 40 mm minimum width would win.
      expect(cluster.geometry.parameters.depth).toBeCloseTo(
        photon.energy * 0.03,
      );
      expect(cluster.geometry.parameters.depth).toBeGreaterThan(40);
    });
  });

  describe('whitespace and boundary handling', () => {
    it('should parse arrays with multiple spaces, tabs, and newlines without inserting zeros', () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <Track count="2" storeGateKey="SomeTracks">
          <chi2></chi2>
          <numDoF></numDoF>
          <pt>  10.0   \t  20.0
          </pt>
          <d0>0.1   0.2</d0>
          <z0>1.0\t\t2.0</z0>
          <phi0>0.5   1.0</phi0>
          <cotTheta>1.0   -1.0</cotTheta>
        </Track>
      </Event>`;

      const loader = new JiveXMLLoader();
      loader.process(xml);
      const tracks = loader.getEventData().Tracks.SomeTracks;

      expect(tracks).toHaveLength(2);
      expect(tracks[0].pT).toBeCloseTo(10000);
      expect(tracks[1].pT).toBeCloseTo(20000);
      expect(tracks[0].chi2).toBe(0);
      expect(tracks[0].dof).toBe(0);
    });

    it('should return undefined when Event element is missing or data is empty', () => {
      const loader = new JiveXMLLoader();
      loader.process('<InvalidXml></InvalidXml>');
      expect(loader.getEventData()).toBeUndefined();

      loader.process('');
      expect(loader.getEventData()).toBeUndefined();
    });
  });

  describe('XML parse errors', () => {
    const tracks = `<Track count="2" storeGateKey="SomeTracks">
        <chi2>1.0 1.0</chi2>
        <numDoF>3 3</numDoF>
        <pt>10.0 20.0</pt>
        <d0>0.1 0.1</d0>
        <z0>1.0 1.0</z0>
        <phi0>0.5 0.5</phi0>
        <cotTheta>1.0 -1.0</cotTheta>
      </Track>`;
    const event = (content: string) =>
      `<Event eventNumber="1" runNumber="2" lumiBlock="3" dateTime="2026-01-01">${content}</Event>`;
    // The file is cut off in the middle of the jet collection
    const truncated = event(tracks).replace(
      '</Event>',
      '<Jet count="1" storeGateKey="Jets"><et>',
    );

    const getEventData = (xml: string) => {
      const loader = new JiveXMLLoader();
      loader.process(xml);
      return loader.getEventData();
    };

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should return undefined for a truncated file', () => {
      expect(getEventData(truncated)).toBeUndefined();
    });

    it('should return undefined when the parser keeps the part read before the error', () => {
      // Chrome keeps the elements read before the error and adds a parsererror
      // element from the XHTML namespace to the root element.
      const partial = new DOMParser().parseFromString(
        event(tracks),
        'text/xml',
      );
      const parserError = partial.createElementNS(
        'http://www.w3.org/1999/xhtml',
        'parsererror',
      );
      parserError.textContent = 'Premature end of data in tag et';
      partial.documentElement.prepend(parserError);
      const parse = jest
        .spyOn(DOMParser.prototype, 'parseFromString')
        .mockReturnValue(partial);

      expect(getEventData(truncated)).toBeUndefined();
      expect(parse).toHaveBeenCalledWith(truncated, 'text/xml');
    });

    it('should still load a complete file', () => {
      const eventData = getEventData(event(tracks));

      expect(eventData.eventNumber).toBe('1');
      expect(eventData.Tracks.SomeTracks).toHaveLength(2);
    });

    it('should load an event without tracks', () => {
      const eventData = getEventData(
        event(
          tracks.replace('count="2"', 'count="0"').replace(/>[^<]+</g, '><'),
        ),
      );

      expect(eventData.eventNumber).toBe('1');
      expect(eventData.Tracks.SomeTracks).toEqual([]);
    });
  });

  describe('getFCALCaloCells', () => {
    it('should convert cell energy to MeV, skip negative cells, and emit a 4-element plane [nx, ny, nz, d]', () => {
      const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
        <FCAL count="2">
          <x>1.0 2.0</x>
          <y>2.0 3.0</y>
          <z>470.0 470.0</z>
          <dx>0.5 0.5</dx>
          <dy>0.5 0.5</dy>
          <dz>1.0 1.0</dz>
          <energy>0.25 -0.1</energy>
          <id>123 124</id>
          <slot>1 1</slot>
          <channel>2 3</channel>
        </FCAL>
      </Event>`;

      const doc = new DOMParser().parseFromString(xml, 'text/xml');
      const loader = new JiveXMLLoader();
      const eventData: { PlanarCaloCells: any } = { PlanarCaloCells: {} };

      loader.getFCALCaloCells(doc.documentElement, 'FCAL', eventData);

      const fcal = eventData.PlanarCaloCells.FCAL;
      expect(fcal.plane).toEqual([0, 0, 1, 4700]);
      expect(fcal.cells).toHaveLength(1);
      expect(fcal.cells[0].energy).toBe(250);

      const obj = PhoenixObjects.getPlanarCaloCell({
        ...fcal.cells[0],
        plane: fcal.plane,
      });
      const box = obj.children[0];
      expect(Number.isFinite(box.position.z)).toBe(true);
      expect(box.position.z).toBeCloseTo(4700 + (250 * 0.22) / 2);
    });
  });
});
