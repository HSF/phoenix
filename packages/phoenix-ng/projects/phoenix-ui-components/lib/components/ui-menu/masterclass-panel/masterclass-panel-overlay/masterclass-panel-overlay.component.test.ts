import { MasterclassPanelOverlayComponent } from './masterclass-panel-overlay.component';

/**
 * Regression tests for #923: the "Select tracks" dropdown must list only
 * track-type collections (default), not detector-level collections such as
 * Hits (CSCs) or calo cells.
 */
describe('MasterclassPanelOverlayComponent collection filtering (#923)', () => {
  function makeComponent(
    grouped: { [type: string]: string[] },
    config?: any,
  ): MasterclassPanelOverlayComponent {
    const eventDisplay: any = {
      getCollections: jest.fn(() => grouped),
      getCollection: jest.fn(() => []),
      listenToDisplayedEventChange: jest.fn(() => jest.fn()),
      highlightObject: jest.fn(),
      emit: jest.fn(),
    };
    const component = new MasterclassPanelOverlayComponent(eventDisplay);
    if (config) component.config = config;
    return component;
  }

  it('shows only Tracks-type collections by default (drops CSCs / calo)', () => {
    const c = makeComponent({
      Hits: ['CSCs'],
      Tracks: ['Tracks_', 'CombinedMuonTracks'],
      CaloClusters: ['Clusters'],
    });
    (c as any).loadCollections();
    expect(c.collectionNames).toEqual(['Tracks_', 'CombinedMuonTracks']);
  });

  it('honors a custom collectionTypes config', () => {
    const c = makeComponent(
      { Tracks: ['Tracks_'], CaloClusters: ['Clusters'], Hits: ['CSCs'] },
      { collectionTypes: ['Tracks', 'CaloClusters'] },
    );
    (c as any).loadCollections();
    expect(c.collectionNames).toEqual(['Tracks_', 'Clusters']);
  });

  it('clears selection + items when no track collections exist', () => {
    const c = makeComponent({ Hits: ['CSCs'], CaloClusters: ['Clusters'] });
    c.selectedCollection = 'stale';
    (c as any).loadCollections();
    expect(c.collectionNames).toEqual([]);
    expect(c.selectedCollection).toBe('');
    expect(c.collectionItems).toEqual([]);
  });

  it('reselects the first collection when the prior selection disappears', () => {
    const c = makeComponent({ Tracks: ['Tracks_'] });
    c.selectedCollection = 'GoneCollection';
    (c as any).loadCollections();
    expect(c.selectedCollection).toBe('Tracks_');
  });
});

describe('MasterclassPanelOverlayComponent recordResult (#1042)', () => {
  it('emits result-recorded payload with mass converted to GeV', () => {
    const eventDisplay: any = {
      emit: jest.fn(),
    };
    const component = new MasterclassPanelOverlayComponent(eventDisplay);
    component.taggedParticles = [
      {
        uuid: '1',
        tag: 'muon',
        fourMomentum: { E: 50000, px: 0, py: 0, pz: 0 },
        pT: 0,
        eta: 0,
        phi: 0,
      },
      {
        uuid: '2',
        tag: 'muon',
        fourMomentum: { E: 41187, px: 0, py: 0, pz: 0 },
        pT: 0,
        eta: 0,
        phi: 0,
      },
    ];
    // Total E = 91187 MeV
    component.recordResult();

    expect(eventDisplay.emit).toHaveBeenCalledWith('result-recorded', {
      eventType: 'm',
      mass: 91.187,
      particleCount: 2,
    });
  });
});

/**
 * The anchor click starts the download asynchronously, so revoking the object
 * URL in the same task can cancel it before the browser has taken its own
 * reference to the blob. `saveFile` defers the revoke for exactly this reason
 * (see helpers/file.ts); this panel must do the same.
 */
describe('MasterclassPanelOverlayComponent export', () => {
  const OBJECT_URL = 'blob:phoenix/masterclass';

  const originalCreate = (URL as any).createObjectURL;
  const originalRevoke = (URL as any).revokeObjectURL;

  let createObjectURL: jest.Mock;
  let revokeObjectURL: jest.Mock;

  beforeEach(() => {
    jest.useFakeTimers();
    createObjectURL = jest.fn().mockReturnValue(OBJECT_URL);
    revokeObjectURL = jest.fn();
    // jsdom does not implement the object URL APIs.
    (URL as any).createObjectURL = createObjectURL;
    (URL as any).revokeObjectURL = revokeObjectURL;
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    (URL as any).createObjectURL = originalCreate;
    (URL as any).revokeObjectURL = originalRevoke;
  });

  /**
   * Build a bare instance. `exportResults` only reads `massResults`, so
   * constructing through Angular DI is unnecessary.
   */
  function makeComponent(): MasterclassPanelOverlayComponent {
    const component: MasterclassPanelOverlayComponent = Object.create(
      MasterclassPanelOverlayComponent.prototype,
    );
    component.massResults = [{ eventType: 'Z', mass: 91188 }] as any;
    return component;
  }

  it('does not revoke the object URL synchronously', () => {
    const component = makeComponent();

    component.exportResults();

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    // Revoking here would cancel the download the click just started.
    expect(revokeObjectURL).not.toHaveBeenCalled();

    jest.runAllTimers();

    expect(revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);
  });

  it('does not create an object URL when there are no results', () => {
    const component = makeComponent();
    component.massResults = [];

    component.exportResults();
    jest.runAllTimers();

    expect(createObjectURL).not.toHaveBeenCalled();
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  it('does not leave the temporary anchor in the document', () => {
    const component = makeComponent();

    component.exportResults();
    jest.runAllTimers();

    expect(document.querySelectorAll('a[download]')).toHaveLength(0);
  });
});

/**
 * Electrons and photons are compound objects: they store their transverse
 * momentum as `pt` (tracks use `pT`), and a photon has no track at all.
 */
describe('MasterclassPanelOverlayComponent electrons and photons (#824)', () => {
  const collections: { [name: string]: any[] } = {
    Tracks_: [{ uuid: 't1', pT: 40000, eta: 0.1, phi: 0.2 }],
    ElectronCollection: [
      { uuid: 'e1', pt: 43200, eta: 0.61, phi: 1, pdgId: 11 },
    ],
    // JiveXML keeps the energy in GeV, so it must not be used for the mass.
    PhotonCollection: [
      { uuid: 'g1', pt: 60000, energy: 60, eta: 0, phi: 0 },
      { uuid: 'g2', pt: 60000, energy: 60, eta: 0, phi: Math.PI },
    ],
  };

  function makeComponent(): MasterclassPanelOverlayComponent {
    const eventDisplay: any = {
      getCollections: jest.fn(() => ({
        CaloClusters: ['Clusters'],
        Photons: ['PhotonCollection'],
        Electrons: ['ElectronCollection'],
        Tracks: ['Tracks_'],
      })),
      getCollection: jest.fn((name: string) => collections[name]),
      emit: jest.fn(),
    };
    const component = new MasterclassPanelOverlayComponent(eventDisplay);
    (component as any).loadCollections();
    return component;
  }

  function tagAll(c: MasterclassPanelOverlayComponent, tag: string) {
    c.collectionItems.forEach((item) => c.toggleItem(item));
    c.tagSelectedAs(c.getTagDef(tag));
  }

  it('lists electrons and photons after the tracks', () => {
    expect(makeComponent().collectionNames).toEqual([
      'Tracks_',
      'ElectronCollection',
      'PhotonCollection',
    ]);
  });

  it('shows the pt of an electron in the list and in the table', () => {
    const c = makeComponent();
    c.selectCollection('ElectronCollection');
    expect(c.collectionItems[0].pT).toBe(43200);

    tagAll(c, 'electron');
    expect(c.taggedParticles[0].pT).toBe(43200);
  });

  it('gives the mass of two photons in MeV', () => {
    const c = makeComponent();
    c.selectCollection('PhotonCollection');
    tagAll(c, 'photon');

    expect(c.liveEventType).toBe('g');
    expect(c.liveMass).toBeCloseTo(120000, 3);
  });
});

describe('MasterclassPanelOverlayComponent 3D active object sync (#1616)', () => {
  it('selects matching particle when activeObjectId updates while open', () => {
    jest.useFakeTimers();
    let onActiveChange: ((uuid: string) => void) | undefined;
    const unsubscribe = jest.fn();
    const collections: { [name: string]: any[] } = {
      Tracks_: [{ uuid: 't1', pT: 40000, eta: 0.1, phi: 0.2 }],
      ElectronCollection: [{ uuid: 'e1', pt: 43200, eta: 0.61, phi: 1 }],
    };
    const eventDisplay: any = {
      getCollections: jest.fn(() => ({
        Tracks: ['Tracks_'],
        Electrons: ['ElectronCollection'],
      })),
      getCollection: jest.fn((name: string) => collections[name] ?? []),
      listenToDisplayedEventChange: jest.fn(() => jest.fn()),
      getActiveObjectId: jest.fn(() => ({
        onUpdate: jest.fn((cb: (uuid: string) => void) => {
          onActiveChange = cb;
          return unsubscribe;
        }),
      })),
      emit: jest.fn(),
    };

    const component = new MasterclassPanelOverlayComponent(eventDisplay);
    component.showPanel = true;
    component.ngOnInit();
    jest.runAllTimers();

    onActiveChange?.('t1');
    expect(component.collectionItems[0].selected).toBe(true);

    onActiveChange?.('e1');
    expect(component.selectedCollection).toBe('ElectronCollection');
    expect(component.collectionItems[0].selected).toBe(true);

    component.ngOnDestroy();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
