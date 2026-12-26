import {
  keywordFallback,
  suggestCommand,
  type Intent,
} from '../../../managers/command-registry/nl-intent';

/**
 * Plain, ordinary on/off requests for every on/off command. Each one must RUN
 * with exactly these arguments. The rules that stop unclear requests from
 * running are easy to make too eager ("enable dark mode" once only offered a
 * choice), and this table is what catches that.
 */
const LIVE = { geometryParts: ['Pixel', 'Beam', 'SCT'] };

const run = (text: string) => keywordFallback(text, LIVE);
const offers = (text: string) => {
  const s = suggestCommand(text, LIVE);
  return s ? [s.intent, ...(s.alternatives ?? []).map((a) => a.intent)] : [];
};

const AXES = (show: boolean): Intent => ({
  command: 'show-axis',
  args: { show },
});
const SPIN = (on: boolean): Intent => ({
  command: 'toggle-auto-rotate',
  args: { on },
});
const CLIP = (on: boolean): Intent => ({
  command: 'set-clipping',
  args: { on },
});
const DARK = (dark: boolean): Intent => ({
  command: 'set-theme',
  args: { dark },
});
const ORTHO = (orthographic: boolean): Intent => ({
  command: 'toggle-camera-projection',
  args: { orthographic },
});
const PIXEL = (visible: boolean): Intent => ({
  command: 'set-geometry-visibility',
  args: { part: 'Pixel', visible },
});

const on = (x: string, the = x) => [
  `add ${the}`,
  `enable ${x}`,
  `enable ${the}`,
  `activate ${the}`,
  `turn on ${x}`,
  `turn on ${the}`,
  `switch on ${the}`,
  `turn ${the} on`,
  `switch ${the} on please`,
  `${x} on`,
  `pls turn ${the} on`,
  `ok so kindly turn on ${the} plz`,
  `hey trun ${the} on pls`,
  `swich on ${the}`,
];
const off = (x: string, the = x) => [
  `hide ${x}`,
  `hide ${the}`,
  `get rid of ${the}`,
  `disable ${x}`,
  `disable ${the}`,
  `deactivate ${the}`,
  `turn off ${x}`,
  `turn off ${the}`,
  `switch off ${the}`,
  `turn ${the} off`,
  `switch ${the} off please`,
  `${x} off`,
  `pls turn ${the} off`,
  `ok so kindly turn off ${the} plz`,
  `hey trun ${the} off pls`,
  `swich off ${the}`,
];

const TABLE: [string, Intent, string[]][] = [
  [
    'axes on',
    AXES(true),
    [
      ...on('axes', 'the axes'),
      'show the axes',
      'display the axes',
      'axes pls',
      'plz axes',
    ],
  ],
  [
    'axes off',
    AXES(false),
    [...off('axes', 'the axes'), 'hide the axes', 'remove the axes'],
  ],
  [
    'rotation on',
    SPIN(true),
    [
      ...on('auto rotate', 'the rotation'),
      'start rotating',
      'start the rotation',
      'rotate the detector',
      'hey pls spin',
    ],
  ],
  [
    'rotation off',
    SPIN(false),
    [
      ...off('auto rotate', 'the rotation'),
      'stop rotating',
      'stop the rotation',
    ],
  ],
  [
    'clipping on',
    CLIP(true),
    [...on('clipping', 'the clipping'), 'start clipping', 'apply clipping'],
  ],
  [
    'clipping off',
    CLIP(false),
    [...off('clipping', 'the clipping'), 'stop clipping', 'remove clipping'],
  ],
  [
    'dark theme',
    DARK(true),
    [
      ...on('dark mode', 'the dark theme'),
      ...off('light mode', 'the light theme'),
      'apply dark mode',
      'show dark mode',
      'enter dark mode',
      'start dark mode',
      'use the dark theme',
      'dark theme pls',
      'swicth to dark mode plz',
      'chnage it to the dark theme',
      'gimme the dark theme',
    ],
  ],
  [
    'light theme',
    DARK(false),
    [
      ...on('light mode', 'the light theme'),
      ...off('dark mode', 'the dark theme'),
      'apply the light theme',
      'show light mode',
      'exit dark mode',
      'pls light theme',
      'swtich the theme to light',
      'mek the light theme happen',
    ],
  ],
  [
    'orthographic',
    ORTHO(true),
    [
      ...on('orthographic', 'the orthographic camera'),
      ...off('perspective', 'the perspective view'),
      'show the orthographic view',
      'orthographic camera plz',
      'swicth to the orthographic camera',
    ],
  ],
  [
    'perspective',
    ORTHO(false),
    [
      ...on('perspective', 'the perspective camera'),
      ...off('orthographic', 'the orthographic view'),
      'show the perspective view',
      'pls perspective',
      'chnage to the perspective camera',
    ],
  ],
  [
    'part shown',
    PIXEL(true),
    [...on('pixel', 'the pixel'), 'show pixel', 'show the pixel'],
  ],
  [
    'part hidden',
    PIXEL(false),
    [...off('pixel', 'the pixel'), 'hide pixel', 'hide the pixel'],
  ],
];

describe('ordinary on/off requests run', () => {
  for (const [name, intent, texts] of TABLE) {
    it(`${name} (${texts.length} phrasings)`, () => {
      const wrong = texts
        .map((text) => ({ text, got: run(text) }))
        .filter(({ got }) => JSON.stringify(got) !== JSON.stringify(intent));
      expect(wrong).toEqual([]);
    });
  }

  it('a negated "turn it on" or "turn it off" reads the other way', () => {
    expect(run("don't turn the axes on")).toEqual(AXES(false));
    expect(run("don't turn the pixel on")).toEqual(PIXEL(false));
    expect(run("don't turn dark mode off")).toEqual(DARK(true));
    // Before a verb, "no" is an interjection.
    expect(run('no turn the axes on')).toEqual(AXES(true));
  });

  it('two named states in one clause each keep their own "off"', () => {
    expect(run('dark mode off light mode on')).toEqual(DARK(false));
  });
});

describe('an unknown word only matters where a verb belongs', () => {
  it('an adjective or filler does not stop a request', () => {
    for (const [text, intent] of [
      ['beautiful dark theme', DARK(true)],
      ['the gorgeous dark theme please', DARK(true)],
      ['give me that lovely light theme', DARK(false)],
      ['show me those colourful axes', AXES(true)],
      ['make the background of the scene dark', DARK(true)],
      ['professor wants dark mode', DARK(true)],
      ['illuminate the dark theme', DARK(true)],
      ['leave the clipping on', CLIP(true)],
    ] as [string, Intent][]) {
      expect({ text, got: run(text) }).toEqual({ text, got: intent });
    }
  });

  it('an unknown verb still offers both directions', () => {
    for (const [text, t, f] of [
      ['hidee the axes', AXES(true), AXES(false)],
      ['scrap the axes', AXES(true), AXES(false)],
      ['scrap axes', AXES(true), AXES(false)],
      ['vaporise the main axes', AXES(true), AXES(false)],
      ['vaporise axes', AXES(true), AXES(false)],
      ['pls obliterate the rotation', SPIN(true), SPIN(false)],
      ['shwo the clipping', CLIP(true), CLIP(false)],
      ['vaporise the pixel', PIXEL(true), PIXEL(false)],
      ['turn of the clipping', CLIP(true), CLIP(false)],
    ] as [string, Intent, Intent][]) {
      expect({ text, got: run(text) }).toEqual({ text, got: null });
      expect({ text, offers: offers(text) }).toEqual({ text, offers: [t, f] });
    }
  });
});

describe('a misspelt off word or negation never runs the ON action', () => {
  it('offers both directions for every command', () => {
    for (const [text, t, f] of [
      ['pls hdie the axes', AXES(true), AXES(false)],
      ['sotp the rotation', SPIN(true), SPIN(false)],
      ['turn of the dark theme', DARK(true), DARK(false)],
      ['dibsle the clipping pls', CLIP(true), CLIP(false)],
      ['disble dark mode', DARK(true), DARK(false)],
      ['nver dark mode', DARK(true), DARK(false)],
      ['reomve the orthographic view', ORTHO(true), ORTHO(false)],
      ['hiide the pixel', PIXEL(true), PIXEL(false)],
    ] as [string, Intent, Intent][]) {
      expect({ text, got: run(text) }).toEqual({ text, got: null });
      expect({ text, offers: offers(text) }).toEqual({ text, offers: [t, f] });
    }
  });
});

describe('a part named in passing is not a request', () => {
  it('offers nothing', () => {
    for (const text of ['what about the pixel', 'tracks near the beam']) {
      expect({ text, got: run(text), offers: offers(text) }).toEqual({
        text,
        got: null,
        offers: [],
      });
    }
  });
});

describe('describing the state is not a request', () => {
  it('offers both directions instead of repeating the state', () => {
    for (const [text, t, f] of [
      ['the axes are hidden', AXES(true), AXES(false)],
      ['the pixel is hidden', PIXEL(true), PIXEL(false)],
      ['the pixel is not visible', PIXEL(true), PIXEL(false)],
      ['my axes are still off', AXES(true), AXES(false)],
    ] as [string, Intent, Intent][]) {
      expect({ text, got: run(text) }).toEqual({ text, got: null });
      expect({ text, offers: offers(text) }).toEqual({ text, offers: [t, f] });
    }
  });

  it('a request after the description still runs', () => {
    expect(run('the pixel is hidden, show it')).toEqual(PIXEL(true));
    expect(run('make sure the axes are hidden')).toEqual(AXES(false));
  });
});

describe('physics topics do not swallow commands', () => {
  it('runs a request whose words only look like a topic', () => {
    for (const [text, intent] of [
      ['spin up the detector', SPIN(true)],
      ['spin 2 times', SPIN(true)],
      ['spin one time', SPIN(true)],
      ['hide the z axis beam', AXES(false)],
      ['make it dark, energy labels on', DARK(true)],
    ] as [string, Intent][]) {
      expect({ text, got: run(text) }).toEqual({ text, got: intent });
    }
  });

  it('still leaves particle spin to the tutor', () => {
    for (const text of ['spin half particles', 'spin up electron', 'spin 2?']) {
      expect({ text, got: run(text) }).toEqual({ text, got: null });
    }
  });
});
