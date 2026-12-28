import { InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { KNOWLEDGE_BASE } from '../../../managers/command-registry/knowledge-base';
import type { KnowledgeEntry } from '../../../managers/command-registry/knowledge-base';
import { PhoenixObjects } from '../../../loaders/objects/phoenix-objects';
import { ATLAS_MASS_HISTOGRAM } from '../../../helpers/histogram-config';
import { CommandRegistry } from '../../../managers/command-registry/command-registry';
import { registerDefaultCommands } from '../../../managers/command-registry/default-commands';
import type { CommandHost } from '../../../managers/command-registry/command-host';
import {
  keywordFallback,
  validateIntent,
} from '../../../managers/command-registry/nl-intent';

/**
 * Physics corrections to the vetted tutor text (#942).
 *
 * A physics review checked the knowledge base against primary sources (PDG
 * 2025 summary tables, the ATLAS masterclass pages, CERN's detector pages and
 * the Phoenix code itself) and found statements that were wrong. Each block
 * pins one correction: the wrong claim must stay gone and the key correct fact
 * must stay present.
 *
 * Where a card describes what Phoenix draws or does, the test also checks the
 * code it describes, so a change that makes the card false fails here instead
 * of reaching a student.
 */

function entry(id: string): KnowledgeEntry {
  const found = KNOWLEDGE_BASE.find((e) => e.id === id);
  expect(found).toBeDefined();
  return found!;
}

function allText(e: KnowledgeEntry): string {
  return [e.body, e.howto, e.why, e.where].filter(Boolean).join(' ');
}

describe('W boson: most W decays give jets, not a lepton and a neutrino', () => {
  // PDG 2025, W+ decay modes: "hadrons (67.41 ± 0.27) %", "ℓ+ ν (10.86 ± 0.09) %"
  // per lepton flavour. ATLAS W-path page: "In two-thirds of its decays, a
  // quark-antiquark pair is produced" / "In one third of the W-decays, a lepton
  // and a neutrino are produced."
  const w = () => entry('w-boson');

  it('no longer says the W typically decays into a lepton and a neutrino', () => {
    expect(allText(w())).not.toMatch(/typically decays into a charged lepton/i);
  });

  it('says about two thirds of W decays give a quark and an antiquark (jets)', () => {
    expect(w().body).toMatch(/two thirds/i);
    expect(w().body).toMatch(/quark and an antiquark/i);
    expect(w().body).toMatch(/jets/i);
  });

  it('says about one W in three decays into a lepton and a neutrino', () => {
    expect(w().body).toMatch(/one time in three/i);
    expect(w().body).toMatch(/lepton and a neutrino/i);
  });

  it('explains the lepton decay is used because it is clean, not because it is common', () => {
    expect(w().body).toMatch(/electron or a muon/i);
    expect(w().body).toMatch(/missing transverse energy/i);
  });
});

describe('dilepton: the Higgs gives a Z and a lighter virtual Z, not two Z bosons', () => {
  // PDG 2025: Higgs "m = 125.20 ± 0.11 GeV", Z "m = 91.1880 ± 0.0020 GeV",
  // H decay mode "Z Z∗ (2.80 ± 0.30) %". Two real Z bosons need about 182 GeV.
  const d = () => entry('dilepton');

  it('no longer says the Higgs decays to two Z bosons', () => {
    expect(allText(d())).not.toMatch(/two Z bosons first/i);
    expect(allText(d())).not.toMatch(/decays to two Z bosons/i);
  });

  it('says one of the two Z bosons is a lighter virtual one (Z*)', () => {
    expect(d().body).toMatch(/virtual/i);
    expect(d().body).toContain('Z*');
  });

  it('warns that only one lepton pair sits near the Z mass', () => {
    expect(d().body).toMatch(/only one .*91 GeV/i);
  });

  it('frames Z plus Z* as this decay, not as the only way the Higgs decays', () => {
    // PDG 2025 lists Z Z* at 2.80 % of Higgs decays; b b-bar (53 %) and W W*
    // (25.7 %) are far more common.
    expect(d().body).not.toMatch(/so it decays to one Z/i);
    expect(d().body).toMatch(/in this decay it makes one Z and a lighter/i);
  });
});

describe('calorimeter cards describe what the renderer really draws', () => {
  /** Length along the box's long axis for each instance of an InstancedMesh. */
  function instanceLengths(mesh: InstancedMesh): number[] {
    const m = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scale = new Vector3();
    const lengths: number[] = [];
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      m.decompose(pos, quat, scale);
      lengths.push(scale.z);
    }
    return lengths;
  }

  it('RENDERER: ATLAS-style cells (no length in the data) are all the same size whatever their energy', () => {
    // The ATLAS JiveXML loader gives each cell only eta, phi, id, energy and
    // channel, so the drawn length falls back to the default.
    const mesh = PhoenixObjects.getCaloCellsInstanced([
      { eta: 0.5, phi: 0.3, energy: 1 },
      { eta: 0.5, phi: 0.3, energy: 5000 },
    ]) as InstancedMesh;
    const [low, high] = instanceLengths(mesh);
    expect(low).toBe(high);
  });

  it('RENDERER: LHCb planar cells grow longer with their energy', () => {
    const lengthFor = (energy: number) => {
      const outer = PhoenixObjects.getPlanarCaloCell({
        pos: [0, 0],
        energy,
        cellSize: 10,
        plane: [0, 0, 1, 100],
      });
      const box = outer.children[0] as Mesh;
      return (box.geometry as any).parameters.depth as number;
    };
    expect(lengthFor(400)).toBeCloseTo(4 * lengthFor(100));
  });

  it('RENDERER: clusters grow longer with their energy', () => {
    const lengthFor = (energy: number) => {
      const cube = PhoenixObjects.getCluster({
        energy,
        eta: 0.5,
        phi: 0.3,
      }) as Mesh;
      return (cube.geometry as any).parameters.depth as number;
    };
    expect(lengthFor(8000)).toBeGreaterThan(lengthFor(2000));
  });

  it('RENDERER: clusters below the minimum size are all drawn the same', () => {
    // getCluster: length = energy * 0.03, but getCaloCube never draws a box
    // shorter than it is wide (40), so everything under about 1333 MeV is the
    // same cube. In the shipped ATLAS events that is 97 of 174 and 202 of 381
    // topoclusters.
    const lengthFor = (energy: number) => {
      const cube = PhoenixObjects.getCluster({
        energy,
        eta: 0.5,
        phi: 0.3,
      }) as Mesh;
      return (cube.geometry as any).parameters.depth as number;
    };
    expect(lengthFor(300)).toBe(lengthFor(1200));
  });

  it('calo-cluster says the size grows only above a minimum, and follows ET for ATLAS', () => {
    // jivexml-loader.ts fills a cluster's "energy" from the JiveXML <et> tag.
    const body = entry('calo-cluster').body;
    expect(body).toMatch(/minimum size/i);
    expect(body).toMatch(/ATLAS[^.]*transverse energy/);
    expect(body).toMatch(/at right angles to the beam/);
  });

  it('calo-cluster explains transverse energy and links to the pT card', () => {
    // "Transverse energy" now appears in calorimeter, calo-cluster and energy,
    // and no entry defines it, so the cluster card glosses it in place and
    // points at the transverse-momentum card for more.
    const e = entry('calo-cluster');
    expect(e.body).toContain(
      "the cluster's transverse energy (the part of its energy at right angles to the beam) rather than its total energy",
    );
    expect(e.related).toContain('pt');
  });

  it('calorimeter and energy no longer say a longer cluster box simply means more energy', () => {
    for (const id of ['calorimeter', 'energy']) {
      const text = allText(entry(id));
      expect(text).not.toMatch(/longer cone or cluster box means more energy/i);
      expect(text).not.toMatch(
        /clusters are drawn as boxes whose length grows with their energy\./i,
      );
      expect(text).toMatch(/minimum size/i);
    }
  });

  it('calo-cell sends students to the real Cut button, not a gear', () => {
    // phoenix-menu-ui.ts addCutOptions adds a 'Cut Options' node with an icon
    // and only configs; phoenix-menu-item.component.ts shows such a node as a
    // compact button labelled "Cut" in the collection's options row. A
    // collection row has no gear.
    const text = allText(entry('calo-cell'));
    expect(text).not.toMatch(/gear/i);
    expect(text).toMatch(
      /open that collection in the Phoenix menu and press its Cut button/,
    );
  });

  it('calo-cell no longer says a cell box length is set by its energy', () => {
    expect(allText(entry('calo-cell'))).not.toMatch(
      /length set by the energy/i,
    );
  });

  it('calo-cell says ATLAS cells are drawn the same size and LHCb cells grow with energy', () => {
    const body = entry('calo-cell').body;
    expect(body).toMatch(/ATLAS[^.]*same size/);
    expect(body).toMatch(/LHCb[^.]*grows? longer with its energy/);
  });

  it('calorimeter no longer says every deposit box grows with the energy', () => {
    expect(allText(entry('calorimeter'))).not.toMatch(
      /deposits are drawn as boxes whose length grows/i,
    );
  });

  it('energy no longer says every calorimeter deposit grows with its energy', () => {
    expect(allText(entry('energy'))).not.toMatch(
      /calorimeter deposits are drawn with a length that grows/i,
    );
  });

  it('calo-cluster no longer says a cluster is drawn like a cell', () => {
    expect(allText(entry('calo-cluster'))).not.toMatch(/drawn like a cell/i);
  });
});

describe('open-data: the LHCb demo is simulated, not released collision data', () => {
  // The /lhcb page loads assets/files/lhcb/LHCbEventData.json, whose events
  // all carry "time": "Simulation data".
  const o = () => entry('open-data');

  it('no longer says the LHCb demo events come from released data', () => {
    expect(allText(o())).not.toMatch(/LHCb events in the Phoenix demos/i);
    expect(allText(o())).not.toMatch(/come from such released data/i);
  });

  it('says the LHCb demo events are simulated', () => {
    expect(o().body).toMatch(/LHCb demo events are simulated/i);
  });

  it('still says the TrackML demo is simulated', () => {
    expect(o().body).toMatch(/TrackML[^.]*simulated/i);
  });
});

describe('tracker: not the only part that measures a particle without stopping it', () => {
  // CERN, "How a detector works": muon chambers are "tracking devices
  // specialised in detecting muons", and muons "pass easily through the inner
  // layers of a detector".
  it('no longer says the tracker is the only part that does not destroy the particle', () => {
    expect(allText(entry('tracker'))).not.toMatch(
      /only part of the detector that measures a particle without destroying it/i,
    );
  });

  it('still explains why the tracker matters (paths and vertices)', () => {
    expect(entry('tracker').why).toMatch(/without stopping/i);
    expect(entry('tracker').why).toMatch(/vertices/i);
  });
});

describe('histogram: the card matches the panel as it is on this branch', () => {
  // histogram-panel-overlay.component.ts isInRange(): a value outside
  // [xmin, xmax) is not filled and not counted in entries or mean.
  const h = () => entry('histogram');
  const range = `${ATLAS_MASS_HISTOGRAM.xmin} to ${ATLAS_MASS_HISTOGRAM.xmax} GeV`;

  it('no longer promises one entry for every result recorded', () => {
    expect(allText(h())).not.toMatch(/one entry per result you record/i);
  });

  it('no longer says the panel builds the histogram as a class works', () => {
    expect(allText(h())).not.toMatch(/as a class works/i);
  });

  it('states the default range from the real config', () => {
    expect(h().body).toContain(range);
    expect(h().body).toContain(`${ATLAS_MASS_HISTOGRAM.nbins} bins`);
    expect(h().howto).toContain(range);
  });

  it('says results outside the range are not added', () => {
    expect(h().body).toMatch(/outside that range are not added/i);
    expect(h().howto).toMatch(/is not added/i);
  });

  it('its out-of-range examples really are outside the default range', () => {
    // The how-to names the J/psi (about 3.1 GeV) and a Higgs candidate (about
    // 125 GeV), the masterclass panel's own hints. If the default range ever
    // grows to include them, this card has to change.
    expect(h().howto).toMatch(/J\/psi near 3 GeV/);
    expect(h().howto).toMatch(/Higgs candidate near 125 GeV/);
    expect(3.1).toBeLessThan(ATLAS_MASS_HISTOGRAM.xmin);
    expect(125).toBeGreaterThanOrEqual(ATLAS_MASS_HISTOGRAM.xmax);
  });
});

describe('help: every "ask me to DO" example works on every page', () => {
  // The help card is the first thing a student reads about the Ask box. Each
  // example it offers must run without page-specific names (no live geometry
  // parts or preset views), or a student on some page tries it and it fails.
  const registry = () => {
    const r = new CommandRegistry({
      eventDisplay: {},
      ui: {},
      three: {},
      state: {},
      emit: () => undefined,
      resolveObject: () => undefined,
      listGeometryParts: () => [],
    } as unknown as CommandHost);
    registerDefaultCommands(r);
    return r;
  };

  const doExamples = (): string[] => {
    const match = entry('help').body.match(/DO things \(([^)]*)\)/);
    expect(match).not.toBeNull();
    return [...match![1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  };

  it('offers at least three examples', () => {
    expect(doExamples().length).toBeGreaterThanOrEqual(3);
  });

  it('no longer offers "hide the calorimeter", which needs a part literally named that', () => {
    expect(doExamples()).not.toContain('hide the calorimeter');
  });

  it('each example maps to a registered command with valid arguments', () => {
    const r = registry();
    const failures: string[] = [];
    for (const example of doExamples()) {
      const intent = keywordFallback(example);
      if (!intent || !validateIntent(intent, r).ok) failures.push(example);
    }
    expect(failures).toEqual([]);
  });
});

describe('Phoenix menu: collection options are Draw, Cut and Color buttons, not a gear', () => {
  // Since "show collection options as a compact icon toolbar" (3e937cbc), a
  // collection's 'Draw Options', 'Cut Options' and 'Color Options' nodes
  // (phoenix-menu-ui.ts addDrawOptions / addCutOptions, color-options.ts) are
  // leaves with an icon and only configs, so phoenix-menu-item.component.ts
  // shows them as compact buttons labelled Draw, Cut and Color in a row that
  // appears when the collection is expanded. A collection row has no gear.
  // Gears remain on items that carry their own configs: detector parts
  // (colour, opacity) and the top of the menu (Save state / Load state).
  const sentences = (text: string) => text.split(/(?<=[.!?])\s+/);

  it('no vetted text puts cuts or a collection behind a gear', () => {
    const wrong: string[] = [];
    for (const e of KNOWLEDGE_BASE) {
      for (const [facet, text] of Object.entries({
        body: e.body,
        howto: e.howto,
        why: e.why,
        where: e.where,
      })) {
        if (!text) continue;
        for (const s of sentences(text)) {
          if (/gear/i.test(s) && /\bcuts?\b|collection/i.test(s)) {
            wrong.push(`${e.id}.${facet}: ${s}`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('NEGATIVE CONTROL: the gear check fires on the old wording', () => {
    const old =
      "Click its gear icon to open that collection's options, which include cuts.";
    expect(
      sentences(old).some(
        (s) => /gear/i.test(s) && /\bcuts?\b|collection/i.test(s),
      ),
    ).toBe(true);
  });

  it('the cut how-tos send students to the Cut button', () => {
    expect(entry('cuts').howto).toMatch(/press Cut/);
    expect(entry('cuts').where).toMatch(/Cut button/);
    expect(entry('task-filter-tracks').howto).toMatch(/press the Cut button/);
    expect(entry('task-filter-tracks').where).toMatch(/Cut button/);
    expect(entry('empty-event').howto).toMatch(/Cut button/);
  });

  it('the colour card sends students to the Color button', () => {
    expect(entry('colors').body).toMatch(/Color button/);
  });

  it('the Phoenix menu card names the Draw, Cut and Color buttons', () => {
    expect(entry('phoenix-menu').body).toMatch(/Draw, Cut and Color buttons/);
    expect(entry('phoenix-menu').howto).toMatch(/Draw, Cut and Color buttons/);
  });
});
