import { CommandRegistry } from '../../../managers/command-registry/command-registry';
import { registerDefaultCommands } from '../../../managers/command-registry/default-commands';
import type { CommandHost } from '../../../managers/command-registry/command-host';
import {
  buildIntentSchema,
  buildSystemPrompt,
  validateIntent,
  keywordFallback,
  isNegatedOneShotRequest,
  suggestCommand,
  parseIntentJson,
} from '../../../managers/command-registry/nl-intent';

function reg(): CommandRegistry {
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
}

describe('nl-intent: buildIntentSchema', () => {
  it('produces a JSON string that parses to a oneOf with one branch per command plus a "none" escape', () => {
    const r = reg();
    const tools = r.toToolSchemas();
    const parsed = JSON.parse(buildIntentSchema(tools));
    expect(Array.isArray(parsed.oneOf)).toBe(true);
    // one branch per command + the 'none' branch
    expect(parsed.oneOf.length).toBe(tools.length + 1);
    const consts = parsed.oneOf.map((b: any) => b.properties.command.const);
    for (const t of tools) expect(consts).toContain(t.name);
    expect(consts).toContain('none');
  });

  it('constrains each branch to a fixed command + that command args schema', () => {
    const r = reg();
    const parsed = JSON.parse(buildIntentSchema(r.toToolSchemas()));
    const themeBranch = parsed.oneOf.find(
      (b: any) => b.properties.command.const === 'set-theme',
    );
    expect(themeBranch.required).toEqual(['command', 'args']);
    expect(themeBranch.properties.args.properties.dark.type).toBe('boolean');
  });

  it('resolves enumSource to a concrete enum when live values are supplied', () => {
    const r = reg();
    const parsed = JSON.parse(
      buildIntentSchema(r.toToolSchemas(), {
        collections: ['Tracks', 'Hits'],
      }),
    );
    const hi = parsed.oneOf.find(
      (b: any) => b.properties.command.const === 'highlight-object',
    );
    expect(hi.properties.args.properties.collection.enum).toEqual([
      'Tracks',
      'Hits',
    ]);
    // enumSource is not a JSON-schema keyword and must never leak into the grammar
    expect(hi.properties.args.properties.collection.enumSource).toBeUndefined();
  });

  it('strips enumSource (leaving a plain string) when no live values are supplied', () => {
    const r = reg();
    const parsed = JSON.parse(buildIntentSchema(r.toToolSchemas()));
    const hi = parsed.oneOf.find(
      (b: any) => b.properties.command.const === 'highlight-object',
    );
    expect(hi.properties.args.properties.collection.type).toBe('string');
    expect(hi.properties.args.properties.collection.enumSource).toBeUndefined();
    expect(hi.properties.args.properties.collection.enum).toBeUndefined();
  });
});

describe('nl-intent: buildSystemPrompt', () => {
  it('lists every command name and description and demands JSON with a none escape', () => {
    const r = reg();
    const tools = r.toToolSchemas();
    const prompt = buildSystemPrompt(tools);
    for (const t of tools) {
      expect(prompt).toContain(t.name);
      expect(prompt).toContain(t.description);
    }
    expect(prompt.toLowerCase()).toContain('json');
    expect(prompt).toContain('none');
  });

  it('includes worked few-shot examples for registered commands', () => {
    const prompt = buildSystemPrompt(reg().toToolSchemas());
    expect(prompt).toContain('Examples:');
    expect(prompt).toContain('user: go to the next event');
    expect(prompt).toContain('"command":"next-event"');
  });

  it('teaches "hide a part" with a part that is really in the scene', () => {
    // The intent the model got wrong in the wild, now shown with a live name.
    const prompt = buildSystemPrompt(reg().toToolSchemas(), {
      geometryParts: ['LAr Barrel', 'Pixel'],
    });
    expect(prompt).toContain('user: hide the LAr Barrel');
    expect(prompt).toContain(
      '{"command":"set-geometry-visibility","args":{"part":"LAr Barrel","visible":false}}',
    );
  });

  describe('few-shot examples only use values that exist when the prompt is built', () => {
    // An example with a value no live list contains ("calorimeter", "Tracks")
    // teaches the model to send it, and the command then rejects it.
    const LIVE = {
      geometryParts: ['Beam', 'Pixel'],
      collections: ['InDetTrackParticles', 'AntiKt4EMTopoJets'],
      presetViews: ['Left View'],
      eventKeys: ['run/1'],
    };
    const QUERIES = [
      undefined,
      'show the muon spectrometer',
      'turn the pixel detector back on',
      'highlight the first track',
      'point the camera at the second jet',
      'hide the calorimeter',
    ];

    function examplesOf(prompt: string) {
      return [...prompt.matchAll(/^user: (.*)\n(\{.*\})$/gm)].map((m) =>
        JSON.parse(m[2]),
      );
    }

    for (const enums of [undefined, {}, LIVE]) {
      for (const query of QUERIES) {
        it(`enums ${enums ? Object.keys(enums).length : 'none'}, query "${query ?? ''}"`, () => {
          const tools = reg().toToolSchemas();
          const examples = examplesOf(buildSystemPrompt(tools, enums, query));
          expect(examples.length).toBeGreaterThan(0);
          for (const ex of examples) {
            if (ex.command === 'none') continue;
            const tool = tools.find((t) => t.name === ex.command)!;
            for (const [name, value] of Object.entries(ex.args)) {
              const prop = tool.inputSchema.properties[name];
              if (prop.enum) expect(prop.enum).toContain(value);
              if (prop.enumSource) {
                const live = (enums as any)?.[prop.enumSource] ?? [];
                expect({ [name]: value, live }).toEqual({
                  [name]: expect.anything(),
                  live: expect.arrayContaining([value]),
                });
              }
            }
          }
        });
      }
    }
  });

  it('shows allowed argument values (static enums and resolved enumSources)', () => {
    const tools = reg().toToolSchemas();
    expect(buildSystemPrompt(tools)).toContain('in|out'); // zoom direction enum
    // resolved enumSource values appear when supplied
    expect(
      buildSystemPrompt(tools, { collections: ['Tracks', 'Hits'] }),
    ).toContain('Tracks|Hits');
  });

  it('tells the model that "rotate to a view" is preset-view, not auto-rotate', () => {
    const prompt = buildSystemPrompt(reg().toToolSchemas());
    // an explicit disambiguation rule for the word that mis-fired in the wild
    expect(prompt).toMatch(/preset-view/);
    expect(prompt.toLowerCase()).toContain('auto-rotate');
    // the rule names both intents in one place so the model can contrast them
    const ruleLine = prompt
      .split('\n')
      .find((l) => /rotate to/i.test(l) && /preset-view/.test(l));
    expect(ruleLine).toBeTruthy();
  });

  it('adds a live "rotate to <a real view>" example when preset views are supplied', () => {
    const prompt = buildSystemPrompt(reg().toToolSchemas(), {
      presetViews: ['Left View', 'Center View', 'Right View'],
    });
    // uses a REAL preset value (constrained-decoding will only allow real ones)
    expect(prompt).toContain('"command":"preset-view"');
    expect(prompt).toContain('Left View');
  });

  describe('dynamic (retrieval) few-shot', () => {
    it('adds the extended example most similar to the live query', () => {
      const tools = reg().toToolSchemas();
      const offExample = 'user: stop rotating';
      // not present in the fixed base prompt...
      expect(buildSystemPrompt(tools)).not.toContain(offExample);
      // ...but pulled in when the request is about stopping rotation
      expect(
        buildSystemPrompt(tools, undefined, 'stop rotating the detector'),
      ).toContain(offExample);
    });

    it('selects by relevance: a zoom query pulls the zoom example, not muons', () => {
      const tools = reg().toToolSchemas();
      const prompt = buildSystemPrompt(tools, undefined, 'zoom in closer');
      expect(prompt).toContain('user: zoom in closer');
      expect(prompt).not.toContain('muon spectrometer');
    });

    it('keeps the base prompt fixed (no extended examples) without a query', () => {
      const tools = reg().toToolSchemas();
      const base = buildSystemPrompt(tools);
      expect(base).not.toContain('user: stop rotating');
      expect(base).not.toContain('user: zoom in closer');
    });

    it('never throws on an empty or unmatched query', () => {
      const tools = reg().toToolSchemas();
      expect(() => buildSystemPrompt(tools, undefined, '')).not.toThrow();
      expect(() => buildSystemPrompt(tools, undefined, 'qwzx')).not.toThrow();
    });
  });
});

describe('nl-intent: validateIntent', () => {
  it('accepts a well-formed intent for a real command', () => {
    const res = validateIntent(
      { command: 'set-theme', args: { dark: true } },
      reg(),
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.command).toBe('set-theme');
      expect(res.args).toEqual({ dark: true });
    }
  });

  it('accepts a no-arg command with empty args', () => {
    expect(validateIntent({ command: 'next-event', args: {} }, reg()).ok).toBe(
      true,
    );
  });

  it('treats {command:"none"} as an explicit no-match (not an error to fire)', () => {
    const res = validateIntent({ command: 'none', args: {} }, reg());
    expect(res.ok).toBe(false);
    expect((res as { none?: boolean }).none).toBe(true);
  });

  it('rejects an unknown command', () => {
    expect(
      validateIntent({ command: 'launch-rockets', args: {} }, reg()).ok,
    ).toBe(false);
  });

  it('rejects invalid args (wrong type) so a wrong word cannot fire a bad action', () => {
    const res = validateIntent(
      { command: 'set-theme', args: { dark: 'yes' } },
      reg(),
    );
    expect(res.ok).toBe(false);
  });

  it('rejects malformed input (missing command / not an object)', () => {
    expect(validateIntent(null, reg()).ok).toBe(false);
    expect(validateIntent({ args: {} }, reg()).ok).toBe(false);
    expect(validateIntent('next-event', reg()).ok).toBe(false);
  });

  it('defaults missing args to an empty object', () => {
    expect(validateIntent({ command: 'next-event' }, reg()).ok).toBe(true);
  });
});

describe('nl-intent: keywordFallback (deterministic, no model)', () => {
  const cases: [string, string, Record<string, any>][] = [
    ['next event', 'next-event', {}],
    ['go to the next event please', 'next-event', {}],
    ['previous event', 'previous-event', {}],
    ['dark theme', 'set-theme', { dark: true }],
    ['switch to light mode', 'set-theme', { dark: false }],
    ['auto rotate', 'toggle-auto-rotate', { on: true }],
    ['stop rotating', 'toggle-auto-rotate', { on: false }],
    ['show axis', 'show-axis', { show: true }],
    ['hide the axes', 'show-axis', { show: false }],
    ['zoom in', 'zoom', { direction: 'in' }],
    ['zoom out a bit', 'zoom', { direction: 'out' }],
    ['toggle camera projection', 'toggle-camera-projection', {}],
  ];
  for (const [text, command, args] of cases) {
    it(`maps "${text}" -> ${command}`, () => {
      const intent = keywordFallback(text);
      expect(intent).not.toBeNull();
      expect(intent!.command).toBe(command);
      expect(intent!.args).toEqual(args);
    });
  }

  it('returns null (never guesses) for an unmappable request', () => {
    expect(keywordFallback('make me a sandwich')).toBeNull();
    expect(keywordFallback('')).toBeNull();
  });

  // #1488: a negated one-shot action must neither run nor be suggested.
  describe('explicitly negated zoom and event navigation', () => {
    for (const text of [
      'do not zoom in',
      "don't zoom out",
      'never zoom in',
      "don't get closer",
      "don't move back",
      'do not go to the next event',
      'please don’t go to the previous event',
      'do not go to the previuos event',
      'never go forward one event',
      'do not go back to the previous event',
    ]) {
      it(`declines "${text}" without suggesting the action`, () => {
        expect(keywordFallback(text)).toBeNull();
        expect(isNegatedOneShotRequest(text)).toBe(true);
        expect(suggestCommand(text)).toBeNull();
      });
    }

    it('does not treat a general no-match as an explicit prohibition', () => {
      expect(isNegatedOneShotRequest('make me a sandwich')).toBe(false);
    });

    it('leaves positive navigation and zoom requests unchanged', () => {
      expect(keywordFallback('next event')).toEqual({
        command: 'next-event',
        args: {},
      });
      expect(keywordFallback('previous event')).toEqual({
        command: 'previous-event',
        args: {},
      });
      expect(keywordFallback('zoom in')).toEqual({
        command: 'zoom',
        args: { direction: 'in' },
      });
      expect(keywordFallback('zoom out')).toEqual({
        command: 'zoom',
        args: { direction: 'out' },
      });
      expect(keywordFallback('no, zoom in')).toEqual({
        command: 'zoom',
        args: { direction: 'in' },
      });
      expect(keywordFallback('zoom in, not out')).toEqual({
        command: 'zoom',
        args: { direction: 'in' },
      });
    });

    for (const [text, intent] of [
      [
        "don't zoom out, zoom in",
        { command: 'zoom', args: { direction: 'in' } },
      ],
      [
        "zoom in but don't zoom out",
        { command: 'zoom', args: { direction: 'in' } },
      ],
      [
        "don't go to the next event, go to the previous event",
        { command: 'previous-event', args: {} },
      ],
      [
        "don't zoom in, zoom out",
        { command: 'zoom', args: { direction: 'out' } },
      ],
      [
        "don't go to the previous event, go to the next event",
        { command: 'next-event', args: {} },
      ],
    ] as const) {
      it(`runs the affirmative clause in "${text}"`, () => {
        expect(keywordFallback(text)).toEqual(intent);
        expect(isNegatedOneShotRequest(text)).toBe(false);
        expect(suggestCommand(text)).toBeNull();
      });
    }

    it('still declines requests with only prohibited actions', () => {
      const text = "don't go to the next event, don't zoom in";
      expect(keywordFallback(text)).toBeNull();
      expect(isNegatedOneShotRequest(text)).toBe(true);
      expect(suggestCommand(text)).toBeNull();
    });

    it('still interprets negated toggles as state changes', () => {
      expect(keywordFallback("don't spin the detector")).toEqual({
        command: 'toggle-auto-rotate',
        args: { on: false },
      });
      expect(isNegatedOneShotRequest("don't spin the detector")).toBe(false);
    });
  });

  // Regression: the word "rotate" collided between auto-rotate (spin the scene)
  // and "rotate to a view" (a one-off camera move). A weak model AND this
  // fallback both mis-fired auto-rotate for "rotate to the transverse view".
  describe('does not confuse "rotate to a view" with auto-rotate (spin)', () => {
    const spins: string[] = [
      'spin the detector',
      'auto rotate',
      'auto-rotate the view',
      'start spinning',
      'keep rotating the scene',
      'rotate the detector',
    ];
    for (const text of spins) {
      it(`"${text}" -> toggle-auto-rotate`, () => {
        expect(keywordFallback(text)?.command).toBe('toggle-auto-rotate');
      });
    }

    const notSpins: string[] = [
      'rotate to the transverse view',
      'rotate to the front view',
      'show the two muons and rotate to the transverse view',
      'rotate towards the side view',
    ];
    for (const text of notSpins) {
      it(`"${text}" is NOT auto-rotate (pure fallback returns none)`, () => {
        expect(keywordFallback(text)?.command).not.toBe('toggle-auto-rotate');
      });
    }
  });

  it('every fallback intent it produces validates against the registry', () => {
    const r = reg();
    for (const [text] of cases) {
      const intent = keywordFallback(text)!;
      expect(validateIntent(intent, r).ok).toBe(true);
    }
  });
});

describe('nl-intent: parseIntentJson', () => {
  it('parses pure JSON (the constrained-decoding happy path)', () => {
    expect(parseIntentJson('{"command":"next-event","args":{}}')).toEqual({
      command: 'next-event',
      args: {},
    });
  });

  it('extracts the JSON object from markdown fences / surrounding prose', () => {
    const fenced = '```json\n{"command":"set-theme","args":{"dark":true}}\n```';
    expect(parseIntentJson(fenced)).toEqual({
      command: 'set-theme',
      args: { dark: true },
    });
    const prose = 'Sure! {"command":"next-event","args":{}} hope that helps';
    expect(parseIntentJson(prose)).toEqual({ command: 'next-event', args: {} });
  });

  it('returns null for empty or non-JSON text (never throws)', () => {
    expect(parseIntentJson('')).toBeNull();
    expect(parseIntentJson('no json here')).toBeNull();
    expect(parseIntentJson('{ broken')).toBeNull();
  });
});

describe('nl-intent: a preset view named on its own', () => {
  const live = { presetViews: ['Left View', 'Center View', 'Right View'] };

  it.each([
    ['left view', 'Left View'],
    ['right view', 'Right View'],
    ['center view', 'Center View'],
    ['Centre view!', 'Center View'],
  ])('moves the camera for "%s"', (request, view) => {
    expect(keywordFallback(request, live)).toEqual({
      command: 'preset-view',
      args: { view },
    });
  });

  it.each(['what is the left view', 'center the view', 'top view'])(
    'does not move the camera for "%s"',
    (request) => {
      expect(keywordFallback(request, live)).toBeNull();
    },
  );
});
