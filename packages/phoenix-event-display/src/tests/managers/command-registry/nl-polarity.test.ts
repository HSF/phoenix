import { CommandRegistry } from '../../../managers/command-registry/command-registry';
import { registerDefaultCommands } from '../../../managers/command-registry/default-commands';
import type { CommandHost } from '../../../managers/command-registry/command-host';
import {
  intentLabel,
  keywordFallback,
  suggestCommand,
  validateIntent,
  type Intent,
} from '../../../managers/command-registry/nl-intent';

/**
 * Per-command on/off cues (#942 review).
 *
 * One global list of negation words missed common phrasings ("get rid of",
 * "enough", "can't"), and the projection branch never read polarity at all,
 * so some requests ran the OPPOSITE of what was asked. Each boolean-style
 * command now has its own cues for both directions. When a request has cues
 * for both, nothing runs: both readings are offered for the student to pick.
 */

const LIVE = { geometryParts: ['Beam', 'Pixel', 'SCT'] };

function reg(): CommandRegistry {
  const r = new CommandRegistry({
    eventDisplay: {},
    ui: {},
    three: {},
    state: {},
    emit: () => undefined,
    resolveObject: () => undefined,
    listGeometryParts: () => LIVE.geometryParts,
  } as unknown as CommandHost);
  registerDefaultCommands(r);
  return r;
}

const map = (text: string) => keywordFallback(text, LIVE);

const CASES: [string, string, Record<string, any>][] = [
  // auto-rotate
  ['enough spinning now', 'toggle-auto-rotate', { on: false }],
  ['please get rid of the rotation', 'toggle-auto-rotate', { on: false }],
  ['the scene keeps rotating on its own', 'toggle-auto-rotate', { on: false }],
  ['halt the auto rotation', 'toggle-auto-rotate', { on: false }],
  ["don't stop the spinning", 'toggle-auto-rotate', { on: true }],
  ['stop spinning and keep it still', 'toggle-auto-rotate', { on: false }],
  ['resume spinning', 'toggle-auto-rotate', { on: true }],
  // axes
  ['get rid of the axes please', 'show-axis', { show: false }],
  ['remove the axis lines', 'show-axis', { show: false }],
  ["don't show the axes", 'show-axis', { show: false }],
  ['i cant see any axes', 'show-axis', { show: true }],
  ['do not hide the axis', 'show-axis', { show: true }],
  ['stop showing the axes', 'show-axis', { show: false }],
  ['stop hiding the axis', 'show-axis', { show: true }],
  // theme
  ['turn the lights on', 'set-theme', { dark: false }],
  ['it is way too dark in here', 'set-theme', { dark: false }],
  ['no more light mode', 'set-theme', { dark: true }],
  ['enough of the dark theme', 'set-theme', { dark: false }],
  ['switch off the lights', 'set-theme', { dark: true }],
  ['everything is too bright, use night mode', 'set-theme', { dark: true }],
  // projection
  ['turn off perspective', 'toggle-camera-projection', { orthographic: true }],
  [
    'no more orthographic please',
    'toggle-camera-projection',
    { orthographic: false },
  ],
  [
    'get rid of the orthographic projection',
    'toggle-camera-projection',
    { orthographic: false },
  ],
  [
    'go from perspective to orthographic',
    'toggle-camera-projection',
    { orthographic: true },
  ],
  ['swap the camera projection', 'toggle-camera-projection', {}],
  // clipping
  ['stop clipping the detector', 'set-clipping', { on: false }],
  ['get rid of the clipping', 'set-clipping', { on: false }],
  ["don't clip it", 'set-clipping', { on: false }],
  // geometry visibility (live part names)
  [
    'get rid of the beam',
    'set-geometry-visibility',
    { part: 'Beam', visible: false },
  ],
  [
    'take away the beam',
    'set-geometry-visibility',
    { part: 'Beam', visible: false },
  ],
  [
    'bring back the pixel',
    'set-geometry-visibility',
    { part: 'Pixel', visible: true },
  ],
  [
    "don't show the sct",
    'set-geometry-visibility',
    { part: 'SCT', visible: false },
  ],
  [
    'stop showing the pixel',
    'set-geometry-visibility',
    { part: 'Pixel', visible: false },
  ],
  [
    'turn the sct back on',
    'set-geometry-visibility',
    { part: 'SCT', visible: true },
  ],
];

describe('per-command polarity cues', () => {
  for (const [text, command, args] of CASES) {
    it(`"${text}" -> ${command} ${JSON.stringify(args)}`, () => {
      expect(map(text)).toEqual({ command, args });
    });
  }

  it('every intent it produces validates against the registry', () => {
    const r = reg();
    for (const [text] of CASES) {
      expect(validateIntent(map(text), r).ok).toBe(true);
    }
  });
});

describe('a negation only flips the cue it governs', () => {
  // A negation in another clause used to flip the whole request: "stop
  // spinning, I can't see the tracks" turned rotation ON.
  const TWO_CLAUSES: [string, string, Record<string, any>][] = [
    [
      "stop spinning, I can't see the tracks",
      'toggle-auto-rotate',
      { on: false },
    ],
    ["turn off the axes, I don't need them", 'show-axis', { show: false }],
    [
      "hide the Pixel, I don't need it",
      'set-geometry-visibility',
      { part: 'Pixel', visible: false },
    ],
    ['no, stop rotating', 'toggle-auto-rotate', { on: false }],
    ["show the axes, I can't find my way around", 'show-axis', { show: true }],
    ['enable clipping, it is not working well', 'set-clipping', { on: true }],
    ['spin the detector, no rush', 'toggle-auto-rotate', { on: true }],
    [
      'hide the beam; it does not help',
      'set-geometry-visibility',
      { part: 'Beam', visible: false },
    ],
    // A set phrase in another clause does not override an explicit verb.
    ["turn off the axes, I can't see the tracks", 'show-axis', { show: false }],
    ['start spinning, it keeps freezing', 'toggle-auto-rotate', { on: true }],
  ];
  for (const [text, command, args] of TWO_CLAUSES) {
    it(`"${text}" -> ${command} ${JSON.stringify(args)}`, () => {
      expect(map(text)).toEqual({ command, args });
    });
  }

  it('"no" in front of a verb is an interjection, with or without a comma', () => {
    expect(map('no stop rotating')?.args).toEqual({ on: false });
    expect(map('no hide the axes')?.args).toEqual({ show: false });
    expect(map('no spinning please')?.args).toEqual({ on: false });
  });

  it('two negations in a row cancel', () => {
    expect(map("don't turn off dark mode")?.args).toEqual({ dark: true });
    expect(map("don't stop clipping")?.args).toEqual({ on: true });
  });

  it('an adjacent negation still flips', () => {
    expect(map("don't spin it")).toEqual({
      command: 'toggle-auto-rotate',
      args: { on: false },
    });
    expect(map('i do not want dark mode')).toEqual({
      command: 'set-theme',
      args: { dark: false },
    });
  });
});

describe('describing rotation is not a request to stop it', () => {
  it('"still" alone does not turn rotation off', () => {
    for (const text of ["it still won't spin", "still doesn't rotate"]) {
      expect(map(text)).toEqual({
        command: 'toggle-auto-rotate',
        args: { on: true },
      });
    }
  });

  it('a question about whether it spins is offered as "stop", never run', () => {
    for (const text of [
      'is it spinning?',
      'is it rotating?',
      'does it keep rotating',
    ]) {
      expect(map(text)).toBeNull();
      const s = suggestCommand(text, LIVE);
      expect({ text, intent: s?.intent, proposal: s?.proposal }).toEqual({
        text,
        intent: { command: 'toggle-auto-rotate', args: { on: false } },
        proposal: true,
      });
      expect(s?.alternatives ?? []).toEqual([]);
    }
  });

  it('other state questions are offered both ways, never run', () => {
    for (const [text, command] of [
      ['are the axes on?', 'show-axis'],
      ['is clipping on?', 'set-clipping'],
      ['is the beam hidden?', 'set-geometry-visibility'],
    ]) {
      expect({ text, ran: map(text) }).toEqual({ text, ran: null });
      const s = suggestCommand(text, LIVE);
      expect(s?.intent.command).toBe(command);
      expect(s?.alternatives).toHaveLength(1);
    }
  });

  it('a typo suggestion is not marked as a proposal', () => {
    expect(suggestCommand('drak mode')?.proposal).toBeUndefined();
  });
});

describe('a direction it cannot read is proposed, never guessed', () => {
  // A misspelt or unknown verb used to fall through to the command's ON
  // default, so "hidee the axes" showed them.
  const UNCLEAR: [string, string, string][] = [
    ['hidee the axes', 'show-axis', 'show'],
    ['trun of the axes', 'show-axis', 'show'],
    ['remvoe the axis', 'show-axis', 'show'],
    ['scrap the axes', 'show-axis', 'show'],
    ['stpo spinning', 'toggle-auto-rotate', 'on'],
    ['disbale the clipping', 'set-clipping', 'on'],
    ['switch the clipping offf', 'set-clipping', 'on'],
    ['disabel dark mode', 'set-theme', 'dark'],
    ['remoev the perspective', 'toggle-camera-projection', 'orthographic'],
  ];
  for (const [text, command, arg] of UNCLEAR) {
    it(`"${text}" offers both directions of ${command}`, () => {
      expect(map(text)).toBeNull();
      expect(offered(text)).toEqual([
        { command, args: { [arg]: true } },
        { command, args: { [arg]: false } },
      ]);
    });
  }

  it('a misspelt "hide" with a part name offers both for that part', () => {
    expect(map('hdie the beam')).toBeNull();
    expect(offered('hdie the beam').map((i) => i.args)).toEqual([
      { part: 'Beam', visible: true },
      { part: 'Beam', visible: false },
    ]);
  });

  it('ordinary words next to the target still run', () => {
    for (const [text, args] of [
      ['axes please', { show: true }],
      ['could we have the axes', { show: true }],
      ['make the whole detector spin slowly', { on: true }],
      ['try the dark theme', { dark: true }],
    ] as [string, Record<string, any>][]) {
      expect({ text, args: map(text)?.args }).toEqual({ text, args });
    }
  });

  it('a misspelt target keeps its negation', () => {
    expect(map('turn off orthograpic')?.args).toEqual({ orthographic: false });
  });
});

describe('a trigger word inside a tutor topic is not a command', () => {
  it('leaves physics topics to the tutor', () => {
    for (const text of [
      'dark matter',
      'dark energy',
      'particle spin',
      'light quarks',
      'the speed of light',
      'spin of an electron',
    ]) {
      expect({ text, ran: map(text) }).toEqual({ text, ran: null });
      expect(suggestCommand(text, LIVE)).toBeNull();
    }
  });

  it('still reads a real request that also mentions the topic', () => {
    expect(map('use dark mode for the dark matter slides')).toEqual({
      command: 'set-theme',
      args: { dark: true },
    });
  });
});

/** The intents a suggestion offers, in order. */
function offered(text: string, live = LIVE): Intent[] {
  const s = suggestCommand(text, live);
  if (!s) return [];
  return [s.intent, ...(s.alternatives ?? []).map((a) => a.intent)];
}

describe('cues for both directions: propose both, run neither', () => {
  const CONFLICTS: [string, string, string][] = [
    ['start spinning then stop it', 'toggle-auto-rotate', 'on'],
    ['show the axes, no wait, hide them', 'show-axis', 'show'],
    ['i like the dark theme but make it light', 'set-theme', 'dark'],
    [
      'perspective or orthographic projection',
      'toggle-camera-projection',
      'orthographic',
    ],
    ['enable clipping then disable it', 'set-clipping', 'on'],
    // A negation or "cannot" that governs something else leaves it unclear.
    ['i cannot click anything while it rotates', 'toggle-auto-rotate', 'on'],
    ["i don't really want to see those axes", 'show-axis', 'show'],
    ["i can't read anything in dark mode", 'set-theme', 'dark'],
    ['no axes, show the tracks', 'show-axis', 'show'],
  ];

  for (const [text, command, arg] of CONFLICTS) {
    it(`"${text}" runs nothing and offers both readings`, () => {
      expect(map(text)).toBeNull();
      expect(offered(text)).toEqual([
        { command, args: { [arg]: true } },
        { command, args: { [arg]: false } },
      ]);
    });
  }

  it('a single part with both actions offers show and hide for that part', () => {
    const text = 'hide the beam, no actually show it';
    expect(map(text)).toBeNull();
    expect(offered(text)).toEqual([
      {
        command: 'set-geometry-visibility',
        args: { part: 'Beam', visible: true },
      },
      {
        command: 'set-geometry-visibility',
        args: { part: 'Beam', visible: false },
      },
    ]);
  });

  it('two parts with opposite actions is declined, with no proposal', () => {
    // Offering show/hide for one of the two parts would be a guess.
    expect(map('show the pixel and hide the beam')).toBeNull();
    expect(suggestCommand('show the pixel and hide the beam', LIVE)).toBeNull();
  });

  it('each offered reading has a label the student can read', () => {
    const s = suggestCommand('start spinning then stop it', LIVE)!;
    expect(s.text).toBe(intentLabel(s.intent));
    expect(s.alternatives?.[0].text).toBe(
      intentLabel(s.alternatives![0].intent),
    );
  });
});

describe('intentLabel', () => {
  // Labels are shown as chips, so each one should itself be a request that
  // maps back to the same command if the student types it.
  const INTENTS: Intent[] = [
    { command: 'toggle-auto-rotate', args: { on: true } },
    { command: 'toggle-auto-rotate', args: { on: false } },
    { command: 'show-axis', args: { show: true } },
    { command: 'show-axis', args: { show: false } },
    { command: 'set-theme', args: { dark: true } },
    { command: 'set-theme', args: { dark: false } },
    { command: 'set-clipping', args: { on: true } },
    { command: 'set-clipping', args: { on: false } },
    { command: 'toggle-camera-projection', args: { orthographic: true } },
    { command: 'toggle-camera-projection', args: { orthographic: false } },
    {
      command: 'set-geometry-visibility',
      args: { part: 'Pixel', visible: true },
    },
    {
      command: 'set-geometry-visibility',
      args: { part: 'Pixel', visible: false },
    },
    { command: 'next-event', args: {} },
    { command: 'previous-event', args: {} },
    { command: 'zoom', args: { direction: 'in' } },
    { command: 'zoom', args: { direction: 'out' } },
    { command: 'list-collections', args: {} },
    { command: 'describe-event', args: {} },
  ];
  for (const intent of INTENTS) {
    it(`labels ${JSON.stringify(intent)} with a request that maps back to it`, () => {
      const label = intentLabel(intent);
      expect(label.length).toBeGreaterThan(0);
      expect(keywordFallback(label, LIVE)).toEqual(intent);
    });
  }

  it('labels a preset view so it reads back, even when its name has no "view"', () => {
    for (const view of ['Left View', 'Front']) {
      const intent = { command: 'preset-view', args: { view } };
      expect(
        keywordFallback(intentLabel(intent), { presetViews: [view] }),
      ).toEqual(intent);
    }
  });

  it('caps a long value from a loaded file', () => {
    const label = intentLabel({
      command: 'set-geometry-visibility',
      args: { part: 'P'.repeat(500), visible: true },
    });
    expect(label.length).toBeLessThan(100);
  });

  it('falls back to the command name for a command it has no phrase for', () => {
    expect(intentLabel({ command: 'custom-thing', args: {} })).toBe(
      'custom-thing',
    );
  });
});
