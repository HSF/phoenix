import type {
  CommandParamSchema,
  CommandProperty,
  McpToolShape,
} from './command.model';
import { validateArgs } from './schema-validator';
import { echoValue } from './echo';
import { KNOWLEDGE_BASE } from './knowledge-base';

/**
 * Natural-language intent layer for the command registry (#942, Phase 3).
 *
 * Pure, framework-agnostic, dependency-free helpers that turn the registry
 * into (a) a CONSTRAINED JSON schema and system prompt a small in-browser LLM
 * decodes against, and (b) a deterministic keyword fallback for when no model
 * is available. The model can only ever pick a REGISTERED command and fill its
 * typed arguments; everything is re-validated here and again by the registry
 * before running, so an unregistered command or an invalid argument never
 * runs. Either path can still pick the wrong registered command for an
 * unusual phrasing. The heavy WebLLM engine and the UI live in the app layer;
 * this file stays pure so it is unit-testable without a browser or a model.
 */

/** A model- or rule-produced command choice. */
export interface Intent {
  /** The chosen command name (must be a registered command). */
  command: string;
  /** The command arguments. */
  args: Record<string, any>;
}

/** Result of validating a proposed intent against the registry. */
export type IntentResult =
  | { ok: true; command: string; args: Record<string, any> }
  | { ok: false; error: string; none?: boolean };

/** Live values that fill an `enumSource` parameter, keyed by source name. */
export type EnumSources = Partial<
  Record<NonNullable<CommandProperty['enumSource']>, string[]>
>;

/** Minimal registry surface needed to validate an intent. */
interface CommandLookup {
  /**
   * Look up a registered command by name.
   * @param name The command name.
   * @returns The command's input schema holder, or undefined when unregistered.
   */
  get(name: string): { inputSchema: CommandParamSchema } | undefined;
}

/**
 * Convert a command's input schema into a plain JSON-Schema args object,
 * resolving (or stripping) `enumSource`, which is not a JSON-Schema keyword and
 * must never reach the grammar. When live values are supplied for a source the
 * parameter is pinned to that concrete `enum`; otherwise it is left a plain
 * typed field the registry validates after the fact.
 * @param input The command's input schema.
 * @param enums Live enum values keyed by source name.
 * @returns A JSON-Schema object describing the command's arguments.
 */
function toArgsSchema(input: CommandParamSchema, enums?: EnumSources): any {
  const properties: Record<string, any> = {};
  for (const [name, prop] of Object.entries(input.properties ?? {})) {
    const p: any = { type: prop.type };
    if (prop.description) p.description = prop.description;
    if (prop.enum) {
      p.enum = [...prop.enum];
    } else if (prop.enumSource && enums?.[prop.enumSource]?.length) {
      p.enum = [...(enums[prop.enumSource] as string[])];
    }
    if (prop.minimum !== undefined) p.minimum = prop.minimum;
    if (prop.maximum !== undefined) p.maximum = prop.maximum;
    properties[name] = p;
  }
  const schema: any = {
    type: 'object',
    properties,
    additionalProperties: false,
  };
  if (input.required?.length) schema.required = [...input.required];
  return schema;
}

/** One `oneOf` branch pinning `command` to a name and `args` to its schema. */
function branch(name: string, args: any): any {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['command', 'args'],
    properties: { command: { const: name }, args },
  };
}

/**
 * Build the stringified JSON schema a constrained decoder (WebLLM/XGrammar)
 * uses so the model can ONLY emit `{command, args}` for a registered command,
 * or `{command:'none', args:{}}` when nothing matches. This is the physics-
 * safety core: the grammar makes an unregistered or malformed action
 * structurally impossible.
 * @param tools The registry's MCP tool shapes.
 * @param enums Optional live enum values to pin `enumSource` parameters.
 * @returns The schema as a JSON string (WebLLM's `response_format.schema`).
 */
export function buildIntentSchema(
  tools: McpToolShape[],
  enums?: EnumSources,
): string {
  const oneOf = tools.map((t) =>
    branch(t.name, toArgsSchema(t.inputSchema, enums)),
  );
  oneOf.push(
    branch('none', {
      type: 'object',
      properties: {},
      additionalProperties: false,
    }),
  );
  return JSON.stringify({ oneOf });
}

/** One worked few-shot example: a phrasing and the intent it should map to. */
interface FewShot {
  /** The phrasing a user might type. */
  q: string;
  /** The command it should map to, or 'none' when nothing applies. */
  command: string;
  /** The arguments that command should receive. */
  args: Record<string, any>;
}

/**
 * Canonical few-shot examples spanning command categories. Only examples whose
 * command is actually registered (or the `none` escape) are shown, so the
 * prompt stays correct if the command set changes. Small instruct models map
 * intent far more reliably with a few concrete examples than from a bare list.
 * These are ALWAYS included; the extended bank below is added by relevance.
 */
const FEWSHOT_EXAMPLES: FewShot[] = [
  { q: 'go to the next event', command: 'next-event', args: {} },
  { q: 'make the background dark', command: 'set-theme', args: { dark: true } },
  { q: 'spin the detector', command: 'toggle-auto-rotate', args: { on: true } },
  {
    q: 'what collections are in this event',
    command: 'list-collections',
    args: {},
  },
  { q: 'order me a pizza', command: 'none', args: {} },
];

/**
 * A larger bank of paraphrases the prompt draws from BY RELEVANCE to the live
 * request (dynamic / retrieval few-shot). Research on small models shows that
 * showing the few examples closest to the actual query lifts intent accuracy
 * well beyond a fixed set, without bloating the prompt (which slows a browser
 * model). Kept separate from the always-on core so the base prompt stays
 * deterministic. None of these carries a value from a live list (a part,
 * collection or view name): those differ per experiment, so the examples that
 * need one are built from the live names by {@link liveExamples}.
 */
const EXTENDED_EXAMPLES: FewShot[] = [
  { q: 'go back to the previous event', command: 'previous-event', args: {} },
  { q: 'switch to light mode', command: 'set-theme', args: { dark: false } },
  { q: 'stop rotating', command: 'toggle-auto-rotate', args: { on: false } },
  {
    q: 'keep the detector spinning',
    command: 'toggle-auto-rotate',
    args: { on: true },
  },
  { q: 'zoom in closer', command: 'zoom', args: { direction: 'in' } },
  { q: 'zoom out a bit', command: 'zoom', args: { direction: 'out' } },
  { q: 'show the axes', command: 'show-axis', args: { show: true } },
  { q: 'hide the axis helper', command: 'show-axis', args: { show: false } },
  { q: 'enable clipping', command: 'set-clipping', args: { on: true } },
  {
    q: 'switch to an orthographic camera',
    command: 'toggle-camera-projection',
    args: { orthographic: true },
  },
  { q: 'describe this event', command: 'describe-event', args: {} },
  // Honest no-match teaching: a plausible-but-unsupported physics request.
  { q: 'filter tracks above 20 GeV', command: 'none', args: {} },
  { q: 'delete all the events', command: 'none', args: {} },
];

/**
 * The first live value an example can show unchanged: short, and free of
 * hidden or line-breaking characters. An example must teach a real value, so a
 * value that would need cutting is skipped rather than cut.
 * @param values Live values, in scene order.
 * @param skip A value already used, to pick a different one.
 * @returns A usable value, or undefined when there is none.
 */
function exampleValue(
  values?: readonly string[],
  skip?: string,
): string | undefined {
  return values?.find(
    (v) =>
      typeof v === 'string' && v !== skip && !!v.trim() && echoValue(v) === v,
  );
}

/**
 * Few-shot examples built from the live names, so every part or collection
 * they show exists in this scene. A fixed example such as "hide the
 * calorimeter" taught a part no experiment has under that name.
 * @param enums Live enum values.
 * @returns Examples always shown (`core`) and ones picked by relevance.
 */
function liveExamples(enums?: EnumSources): {
  core: FewShot[];
  extended: FewShot[];
} {
  const core: FewShot[] = [];
  const extended: FewShot[] = [];
  const part = exampleValue(enums?.geometryParts);
  if (part) {
    core.push({
      q: `hide the ${part}`,
      command: 'set-geometry-visibility',
      args: { part, visible: false },
    });
    const other = exampleValue(enums?.geometryParts, part) ?? part;
    extended.push({
      q: `show the ${other} again`,
      command: 'set-geometry-visibility',
      args: { part: other, visible: true },
    });
  }
  const collection = exampleValue(enums?.collections);
  if (collection) {
    extended.push(
      {
        q: `highlight the first object in ${collection}`,
        command: 'highlight-object',
        args: { collection, index: 0 },
      },
      {
        q: `point the camera at the second object in ${collection}`,
        command: 'look-at-object',
        args: { collection, index: 1 },
      },
    );
  }
  return { core, extended };
}

/** Lowercase content tokens of a phrase (drops short/stopword-ish tokens). */
function tokenize(text: string): string[] {
  const STOP = new Set([
    'the',
    'a',
    'an',
    'to',
    'of',
    'and',
    'me',
    'my',
    'in',
    'on',
    'is',
    'it',
    'this',
    'that',
    'please',
    'can',
    'you',
  ]);
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (w) => w.length > 1 && !STOP.has(w),
  );
}

/**
 * Rank a pool of examples by word-overlap with the query and return the top
 * `k`. A zero-dependency stand-in for embedding retrieval: it keeps the library
 * light (no model/tokenizer download) while still surfacing the examples most
 * like the request. Examples sharing no content word are dropped, not padded.
 * @param query The user's request.
 * @param pool Candidate examples.
 * @param k Maximum examples to return.
 * @returns The most relevant examples, most-similar first.
 */
function rankExamples(query: string, pool: FewShot[], k: number): FewShot[] {
  // The query is user text: bound it before tokenising, or a pasted
  // megabyte is scanned word by word while rendering is paused.
  const q = new Set(tokenize(sanitizeRequest(query)));
  if (!q.size) return [];
  return pool
    .map((ex) => {
      const toks = tokenize(ex.q);
      const overlap = toks.filter((t) => q.has(t)).length;
      // Normalize by example length so a short, on-point example wins ties.
      const score = overlap === 0 ? 0 : overlap + overlap / (toks.length + 1);
      return { ex, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((s) => s.ex);
}

/** Render a parameter with its type and, when known, its allowed values. */
function describeParam(
  name: string,
  prop: CommandProperty,
  enums?: EnumSources,
): string {
  let allowed = '';
  if (prop.enum) {
    allowed = `: ${prop.enum.join('|')}`;
  } else if (prop.enumSource && enums?.[prop.enumSource]?.length) {
    const values = enums[prop.enumSource] as string[];
    allowed = `: ${values
      .slice(0, 20)
      .map((v) => echoValue(v))
      .join('|')}${values.length > 20 ? '|...' : ''}`;
  }
  return `${name} (${prop.type}${allowed})`;
}

/**
 * Build the system prompt describing the available commands to the model,
 * with allowed argument values and a few worked examples. Passing the same
 * live `enums` used for the schema lets the model see real collection/part
 * names so it can map "the calorimeter" to an actual geometry part.
 * @param tools The registry's MCP tool shapes.
 * @param enums Optional live enum values to show valid argument choices.
 * @param query Optional live request; when given, the most relevant examples
 *   from the extended bank are added (dynamic / retrieval few-shot).
 * @returns A prompt listing every command, its arguments and examples.
 */
export function buildSystemPrompt(
  tools: McpToolShape[],
  enums?: EnumSources,
  query?: string,
): string {
  const names = new Set(tools.map((t) => t.name));
  const registered = (e: FewShot) =>
    e.command === 'none' || names.has(e.command);
  const render = (e: FewShot) =>
    `user: ${e.q}\n${JSON.stringify({ command: e.command, args: e.args })}`;
  const lines = tools.map((t) => {
    const params = Object.entries(t.inputSchema.properties ?? {})
      .map(([n, p]) => describeParam(n, p, enums))
      .join(', ');
    return `- ${t.name}: ${t.description}${params ? ` [args: ${params}]` : ''}`;
  });
  const live = liveExamples(enums);
  // The live "hide <part>" example sits where the fixed one used to, second.
  const core = [
    FEWSHOT_EXAMPLES[0],
    ...live.core,
    ...FEWSHOT_EXAMPLES.slice(1),
  ].filter(registered);
  const examples = core.map(render);
  // Dynamic (retrieval) few-shot: add the extended examples most similar to the
  // live request, skipping any command already shown in the core set. Only when
  // a query is supplied (the base prompt stays fixed for tests/caching).
  if (query) {
    // Dedup by exact phrasing (not command): directional variants like
    // "stop rotating" vs the core "spin the detector" are DIFFERENT lessons
    // (on vs off) and both worth showing when relevant.
    const shown = new Set(core.map((e) => e.q));
    const relevant = rankExamples(
      query,
      [...EXTENDED_EXAMPLES, ...live.extended]
        .filter(registered)
        .filter((e) => !shown.has(e.q)),
      4,
    );
    examples.push(...relevant.map(render));
  }
  // A live "rotate to <a real preset>" example, using an actual view name so
  // constrained decoding (which only allows real values) never contradicts it.
  // This is the single example the wild model needed: it teaches that
  // "rotate to a view" is a camera move, contrasting the "spin the detector"
  // example just above it. Only added when both intents actually exist.
  const view = exampleValue(enums?.presetViews);
  if (names.has('preset-view') && view) {
    examples.push(
      `user: rotate to the ${view}\n${JSON.stringify({
        command: 'preset-view',
        args: { view },
      })}`,
    );
  }

  // Name the one word that mis-fired in the wild (rotate) so the model contrasts
  // a one-off camera move against continuous spinning. Only when both exist.
  const rules: string[] = [];
  if (names.has('preset-view') && names.has('toggle-auto-rotate')) {
    rules.push(
      'Disambiguation: "rotate to / snap to / go to the <name> view" is a one-off camera move -> preset-view. "spin", "auto-rotate" or "keep rotating" is continuous spinning -> toggle-auto-rotate. Never map "rotate to a view" to toggle-auto-rotate.',
    );
  }

  return [
    "You control a 3D particle-physics event display. Choose the ONE command whose purpose best matches the user's intent, and fill its arguments from the request.",
    'Reply with ONLY a compact JSON object {"command": "<name>", "args": {...}} and nothing else: no prose, no markdown.',
    'If no command matches, reply {"command": "none", "args": {}}. Never invent a command or an argument value.',
    ...rules,
    '',
    'Commands:',
    ...lines,
    '',
    'Examples:',
    ...examples,
  ].join('\n');
}

/**
 * Validate a proposed intent against the registry: the command must be
 * registered and its arguments must satisfy the command's schema. The sentinel
 * `none` is reported as an explicit no-match rather than an error.
 * @param parsed The parsed model/rule output.
 * @param registry The command registry (or any command lookup).
 * @returns A normalized ok result, or a reason it was rejected.
 */
export function validateIntent(
  parsed: unknown,
  registry: CommandLookup,
): IntentResult {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: 'intent must be an object' };
  }
  const obj = parsed as Record<string, unknown>;
  const command = obj['command'];
  if (typeof command !== 'string' || command.length === 0) {
    return { ok: false, error: 'intent is missing a command' };
  }
  if (command === 'none') {
    return { ok: false, error: 'no matching command', none: true };
  }
  const cmd = registry.get(command);
  if (!cmd) {
    return { ok: false, error: `unknown command '${echoValue(command)}'` };
  }
  const args =
    obj['args'] !== undefined && obj['args'] !== null
      ? (obj['args'] as Record<string, any>)
      : {};
  const v = validateArgs(cmd.inputSchema, args);
  if (!v.valid) {
    return { ok: false, error: v.error ?? 'invalid arguments' };
  }
  return { ok: true, command, args };
}

/**
 * Defensively parse a model's text reply into an intent object. Constrained
 * decoding returns pure JSON, but this also tolerates markdown code fences and
 * surrounding prose by extracting the first balanced `{...}` block. Returns
 * null when no JSON object is present (never throws).
 * @param text The model's raw text output.
 * @returns The parsed object, or null.
 */
export function parseIntentJson(text: string): unknown {
  const raw = (text ?? '').trim();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    /* fall through to extraction */
  }
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      return JSON.parse(raw.slice(start, end + 1));
    } catch {
      /* not valid JSON */
    }
  }
  return null;
}

/**
 * Deterministic keyword fallback used when no model is available (e.g. no
 * WebGPU). Maps a handful of common phrasings to safe, no-/simple-argument
 * commands, and returns `null` rather than ever guessing a command. Any intent
 * it returns is a registered command and passes `validateIntent`.
 * @param text The user's request.
 * @returns A mapped intent, or null when nothing clearly matches.
 */
/**
 * Command keywords that are safe to match with one typo. A command MUTATES the
 * display, so fuzziness is opt-in per word rather than global: only words that
 * are distinctive enough that a near-miss is far more likely to be a typo than
 * a different English word. Deliberately EXCLUDES short, collision-prone stems
 * (light/spin/axes/clip/next), where fuzzing would resurrect the very
 * confusions this fallback was rewritten to eliminate ("flight" -> theme,
 * "spine" -> auto-rotate, "taxes" -> axes, "eclipse" -> clipping).
 */
const TYPO_SAFE = new Set([
  'spinning',
  'detector',
  'rotate',
  'autorotate',
  'clipping',
  'orthographic',
  'perspective',
  'projection',
  'previous',
  'theme',
  'collections',
  'describe',
]);

/**
 * Whether `typed` is `target` with at most one typo: a single insertion,
 * deletion, substitution, or a swap of two adjacent letters ("axies"/"axes",
 * "drak"/"dark", "spinn"/"spin"). Deliberately strict, since a command
 * MUTATES the display: one edit only, and never for short words, so unrelated
 * words cannot become commands.
 * @param typed A word the user typed.
 * @param target A command keyword.
 * @returns True when they differ by at most one edit.
 */
function nearMiss(typed: string, target: string, minLength = 4): boolean {
  if (typed === target) return true;
  if (Math.abs(typed.length - target.length) > 1) return false;
  if (Math.min(typed.length, target.length) < minLength) return false;
  // Adjacent transposition (the most common human typo).
  if (typed.length === target.length) {
    let diffs = 0;
    let firstDiff = -1;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] !== target[i]) {
        diffs++;
        if (firstDiff === -1) firstDiff = i;
        if (diffs > 2) return false;
      }
    }
    if (diffs === 1) return true; // one substitution
    if (diffs === 2) {
      const i = firstDiff;
      return (
        typed[i] === target[i + 1] &&
        typed[i + 1] === target[i] &&
        typed.slice(i + 2) === target.slice(i + 2)
      );
    }
    return diffs === 0;
  }
  // One insertion or deletion: the shorter must be a subsequence of the longer
  // with exactly one skipped character.
  const [shortW, longW] =
    typed.length < target.length ? [typed, target] : [target, typed];
  let i = 0;
  let skipped = 0;
  for (let j = 0; j < longW.length; j++) {
    if (i < shortW.length && shortW[i] === longW[j]) i++;
    else if (++skipped > 1) return false;
  }
  return i === shortW.length;
}

/**
 * Every word that can trigger a command, including the short ones that are too
 * collision-prone to fuzzy-match automatically. Used only to build a
 * SUGGESTION, never to fire a command.
 */
const TRIGGER_WORDS = [
  'dark',
  'light',
  'night',
  'next',
  'previous',
  'spin',
  'spinning',
  'rotate',
  'autorotate',
  'axis',
  'axes',
  'zoom',
  'clip',
  'clipping',
  'orthographic',
  'perspective',
  'projection',
  'describe',
  'collections',
];

/**
 * Words that show the request is about driving the display. A near-miss only
 * becomes a suggestion when one of these is also present, so a bare "taxes" or
 * "darn it" stays silent rather than proposing an action out of nowhere.
 */
const CONTEXT_WORDS = new Set([
  'mode',
  'theme',
  'event',
  'events',
  'collision',
  'detector',
  'scene',
  'view',
  'camera',
  'geometry',
  'in',
  'out',
  'on',
  'off',
  'show',
  'hide',
  'turn',
  'switch',
  'make',
  'display',
  'background',
]);

/** A proposed correction the UI can offer as "did you mean ...?". */
export interface CommandSuggestion {
  /** The command that the corrected request maps to. */
  intent: Intent;
  /** The word as the user typed it. */
  typed: string;
  /** The word it was corrected to. */
  corrected: string;
  /** The full corrected request, for display. */
  text: string;
  /**
   * Other readings offered alongside `intent`, when the request had words
   * for both directions of one command ("start spinning then stop it").
   */
  alternatives?: { intent: Intent; text: string }[];
  /**
   * True when the request was understood but must not run on its own: it asks
   * for both directions, its direction is unclear, or it only asks about the
   * current state ("is it spinning?"). Unset for a spelling suggestion.
   */
  proposal?: boolean;
}

/**
 * A short request that names an intent, for a chip or a "Ran" line.
 * @param intent The intent to name.
 * @returns A short, readable request.
 */
export function intentLabel(intent: Intent): string {
  const a = intent.args ?? {};
  switch (intent.command) {
    case 'next-event':
      return 'next event';
    case 'previous-event':
      return 'previous event';
    case 'set-theme':
      return a.dark ? 'dark theme' : 'light theme';
    case 'toggle-auto-rotate':
      return a.on ? 'start auto-rotate' : 'stop auto-rotate';
    case 'show-axis':
      return a.show ? 'show the axes' : 'hide the axes';
    case 'set-clipping':
      return a.on ? 'clipping on' : 'clipping off';
    case 'toggle-camera-projection':
      if (a.orthographic === true) return 'orthographic camera';
      if (a.orthographic === false) return 'perspective camera';
      return 'switch camera projection';
    case 'zoom':
      return a.direction === 'out' ? 'zoom out' : 'zoom in';
    case 'set-geometry-visibility':
      return `${a.visible ? 'show' : 'hide'} the ${echoValue(a.part)}`;
    case 'preset-view': {
      // The matcher reads a view request only when it says "view".
      const view = echoValue(a.view);
      return /\bviews?\b/i.test(view)
        ? `go to the ${view}`
        : `go to the ${view} view`;
    }
    case 'list-collections':
      return 'list collections';
    case 'describe-event':
      return 'describe this event';
    default:
      return intent.command;
  }
}

/** Longest part name used in the example requests, to keep them short. */
const MAX_SAMPLE_NAME = 24;

/**
 * Sample requests for {@link capabilityMessage}: one moves between events, one
 * changes the view, and one names a part of this page's detector. Each group
 * lists fallbacks for pages that lack the first choice.
 * @param live Per-experiment names, as for {@link keywordFallback}.
 * @returns The groups, each in order of preference.
 */
function sampleIntents(live?: LiveNames): Intent[][] {
  const part = exampleValue(
    live?.geometryParts?.filter((p) => p.length <= MAX_SAMPLE_NAME),
  );
  return [
    [
      { command: 'next-event', args: {} },
      { command: 'previous-event', args: {} },
    ],
    [
      { command: 'set-theme', args: { dark: true } },
      { command: 'zoom', args: { direction: 'in' } },
    ],
    [
      ...(part
        ? [
            {
              command: 'set-geometry-visibility',
              args: { part, visible: false },
            },
          ]
        : []),
      { command: 'show-axis', args: { show: true } },
      { command: 'toggle-auto-rotate', args: { on: true } },
    ],
  ];
}

/**
 * The reply to a request nothing understood: up to three requests to try and
 * one question. A request is quoted only when that exact text maps back to a
 * registered command on this page, so the student is never told to type
 * something that fails again.
 * @param commands The registered commands.
 * @param live Per-experiment names, as for {@link keywordFallback}.
 * @returns A short plain-text message.
 */
export function capabilityMessage(
  commands: readonly { name: string }[],
  live?: LiveNames,
): string {
  const names = new Set(commands.map((c) => c.name));
  const examples = sampleIntents(live)
    .map((group) =>
      group.find(
        (intent) =>
          names.has(intent.command) &&
          keywordFallback(intentLabel(intent), live)?.command ===
            intent.command,
      ),
    )
    .filter((intent): intent is Intent => !!intent)
    .map((intent) => `"${intentLabel(intent)}"`);
  const last = examples.pop();
  const requests = examples.length ? `${examples.join(', ')} or ${last}` : last;
  return [
    'Sorry, I did not understand that.',
    ...(requests ? [`Try ${requests}.`] : []),
    'You can ask a question, like "what is a jet?"',
    'Everything else is in the Commands tab.',
  ].join(' ');
}

/**
 * Propose (never run) the command a near-miss request probably meant.
 *
 * Typos of short command words cannot be auto-corrected safely, because one
 * edit reaches ordinary English: "darn" is one edit from "dark", "spine" from
 * "spin", "taxes" from "axes". Firing on those would mutate the display on a
 * coincidence. Git solves the same problem the same way: a mistyped subcommand
 * is not executed, it is suggested ("the most similar command is status").
 *
 * So this corrects one word, re-runs the STRICT matcher on the corrected text,
 * and returns what that would have done, for the UI to offer as a confirmable
 * suggestion. Returns null when the request already maps, when no correction
 * helps, or when nothing else in the request suggests the display at all.
 *
 * A request that asks for both directions of one command ("start spinning
 * then stop it"), whose direction is unclear ("scrap the axes"), or that only
 * asks about the state ("is it spinning?") is not run either: its readings are
 * returned with `proposal` set, the first as `intent` and any other in
 * `alternatives`.
 * @param text The user's request.
 * @param live Per-experiment names, as for {@link keywordFallback}.
 * @returns A suggestion, or null.
 */
export function suggestCommand(
  text: string,
  live?: LiveNames,
): CommandSuggestion | null {
  const raw = sanitizeRequest(text).toLowerCase();
  if (!raw) return null;
  const match = matchRequest(raw, live);
  // Not clear enough to run: offer each reading.
  if (match && 'readings' in match) {
    const [first, ...rest] = match.readings;
    return {
      intent: first,
      typed: '',
      corrected: '',
      text: intentLabel(first),
      alternatives: rest.map((intent) => ({
        intent,
        text: intentLabel(intent),
      })),
      proposal: true,
    };
  }
  // Already understood or explicitly negated: there is nothing to suggest.
  if (match) return null;

  const words = raw.split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return null;

  for (let i = 0; i < words.length; i++) {
    const typed = words[i];
    if (TRIGGER_WORDS.includes(typed)) continue; // spelled correctly already
    for (const target of TRIGGER_WORDS) {
      // Relaxed bound (3): a suggestion is offered for confirmation, never
      // executed, so a shorter near-miss like "nex" -> "next" is safe here.
      if (!nearMiss(typed, target, 3)) continue;
      // Require some other word to indicate this is about the display, so an
      // unrelated sentence never produces an out-of-nowhere proposal.
      const hasContext = words.some(
        (w, j) =>
          j !== i && (CONTEXT_WORDS.has(w) || TRIGGER_WORDS.includes(w)),
      );
      if (!hasContext) continue;
      const corrected = [...words.slice(0, i), target, ...words.slice(i + 1)];
      const intent = keywordFallback(corrected.join(' '), live);
      if (intent) {
        return { intent, typed, corrected: target, text: corrected.join(' ') };
      }
    }
  }
  return null;
}

/** Longest request any natural-language path will read. */
export const MAX_REQUEST_CHARS = 400;

/**
 * Bound a request and strip characters a reader cannot see, preserving case.
 *
 * Every path that reads user text should go through this first. The length
 * bound keeps a huge paste from being tokenised word by word on the main
 * thread; stripping zero-width and Unicode Tag characters stops hidden text
 * from carrying a request the person never saw. Case is preserved because the
 * model reads this text and scene names such as "LAr HEC" are case-sensitive.
 * @param text The raw request.
 * @returns The bounded, cleaned request.
 */
export function sanitizeRequest(text: string): string {
  // Pre-bound before the regexes so their cost is bounded too; a Unicode Tag
  // character is two UTF-16 units, hence the headroom before the real cap.
  return (text ?? '')
    .slice(0, MAX_REQUEST_CHARS * 4)
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, '')
    .replace(/[\u{E0000}-\u{E007F}]/gu, '')
    .slice(0, MAX_REQUEST_CHARS)
    .trim();
}

/**
 * Live values the matcher cannot know in advance, because they differ per
 * experiment: ATLAS, LHCb and CMS have different preset views and different
 * geometry part names. Supplying them lets the deterministic path handle
 * "go to the left view" and "hide the beam" WITHOUT a model, which is the only
 * path available to a student whose browser has no WebGPU.
 */
export interface LiveNames {
  /** Names of the preset camera views currently configured. */
  presetViews?: readonly string[];
  /** Names of the geometry parts currently in the scene. */
  geometryParts?: readonly string[];
}

/**
 * Words and phrases that set the direction of one on/off command. Phrases are
 * lowercase words joined by single spaces, with apostrophes split ("can't" is
 * "can t"), which is how a request is normalised before they are matched.
 */
interface PolarityCues {
  /** Ask for the true state (on, show, dark, orthographic). */
  on: readonly string[];
  /** Ask for the false state (off, hide, light, perspective). */
  off: readonly string[];
  /** Flip the cue or command word they govern ("not", "don t"). */
  negators: readonly string[];
  /** Set phrases for the true state that a negator does not flip. */
  fixedOn?: readonly string[];
  /** Set phrases for the false state that a negator does not flip. */
  fixedOff?: readonly string[];
  /** The state asked for when no other cue appears, if there is one. */
  byDefault?: boolean;
  /** True when the cues name the state ("dark") instead of being verbs. */
  named?: boolean;
  /**
   * True when naming the thing is not a request by itself, so only a cue, a
   * misspelt off word or a state question counts (geometry parts).
   */
  needsVerb?: boolean;
  /** What a question about the current state offers, when only one fits. */
  whenAsked?: false;
}

/** Plain negation, shared by every command. */
const NEGATORS = [
  'not',
  'no',
  'never',
  'without',
  'no more',
  'don t',
  'dont',
  'do not',
];

/**
 * Words for not being able to do something. They state no direction: "I can't
 * spin it" wants it on, "I can't click while it spins" wants it off.
 */
const INABILITY = ['can t', 'cant', 'cannot'];

/** Verbs that switch something off, shared by the toggles. */
const OFF_VERBS = [
  'off',
  'turn off',
  'switch off',
  'disable',
  'stop',
  'remove',
  'get rid of',
  'enough',
  'enough of',
  'enough with',
  'kill',
  'hide',
  'hides',
  'hiding',
  'deactivate',
  'cancel',
  'exit',
  'quit',
];

/** Verbs that switch something on, shared by the toggles. */
const ON_VERBS = ['turn on', 'switch on', 'enable', 'activate'];

/** Auto-rotate. Complaints such as "it keeps spinning" ask for it off. */
const ROTATE_CUES: PolarityCues = {
  on: [...ON_VERBS, 'start', 'starts', 'begin', 'resume', 'keep', 'continue'],
  off: [...OFF_VERBS, 'halt', 'pause', 'freeze'],
  negators: NEGATORS,
  fixedOn: ['don t stop', 'dont stop', 'do not stop', 'never stop'],
  fixedOff: [
    'keeps',
    'too fast',
    'dizzy',
    'can t stop',
    'cant stop',
    'cannot stop',
    'won t stop',
    'wont stop',
    'will not stop',
    'is spinning',
    'is rotating',
    'keep it still',
    'hold still',
    'stay still',
    's spinning',
    's rotating',
  ],
  byDefault: true,
  whenAsked: false,
};

/** The axis helper. "I can't see the axes" asks for them on. */
const AXIS_CUES: PolarityCues = {
  on: [
    ...ON_VERBS,
    'show',
    'shows',
    'showing',
    'display',
    'bring back',
    'put back',
    'add',
    'draw',
    'unhide',
    'reveal',
  ],
  // "stop showing" and "stop hiding" ask for the opposite, so "stop" flips.
  off: [
    ...OFF_VERBS.filter((v) => v !== 'stop'),
    'hidden',
    'take away',
    'delete',
    'clear',
    'lose',
    'ditch',
  ],
  negators: [...NEGATORS, 'stop'],
  fixedOn: [
    'can t see',
    'cant see',
    'cannot see',
    'don t see',
    'dont see',
    'do not see',
    'where are',
    'where is',
    'missing',
  ],
  fixedOff: ['in the way'],
  byDefault: true,
};

/** Clipping. "Look inside" asks for it on. */
const CLIP_CUES: PolarityCues = {
  on: [...ON_VERBS, 'start', 'add', 'apply', 'use'],
  off: [...OFF_VERBS, 'undo'],
  negators: NEGATORS,
  fixedOn: ['look inside', 'see inside', 'cut away', 'cut open'],
  byDefault: true,
};

/**
 * The theme, where the target is named rather than switched: `on` names the
 * dark theme and `off` the light one. Switching a named theme off asks for the
 * other one, so the off verbs act as negators here.
 */
const THEME_CUES: PolarityCues = {
  on: ['dark', 'darker', 'darkmode', 'night', 'dim', 'dimmer', 'black'],
  off: [
    'light',
    'lighter',
    'lightmode',
    'lights',
    'day',
    'daytime',
    'bright',
    'brighter',
    'white',
  ],
  negators: [...NEGATORS, ...OFF_VERBS, 'hate'],
  fixedOn: [
    'lights off',
    'lights out',
    'too bright',
    'too light',
    'too white',
    'from light',
    'from the light',
    'not dark enough',
  ],
  fixedOff: [
    'lights on',
    'too dark',
    'from dark',
    'from the dark',
    'not light enough',
    'not bright enough',
  ],
  named: true,
};

/** Camera projection, named like the theme: `on` is orthographic. */
const PROJECTION_CUES: PolarityCues = {
  on: ['orthographic', 'ortho', 'flat', 'flatten', 'flattened', '2d'],
  off: ['perspective', 'depth', '3d'],
  negators: [...NEGATORS, ...OFF_VERBS],
  fixedOn: ['from perspective', 'from the perspective'],
  fixedOff: ['from orthographic', 'from the orthographic', 'from ortho'],
  named: true,
};

/** Showing or hiding a named geometry part. */
const GEOMETRY_CUES: PolarityCues = {
  on: [
    ...ON_VERBS,
    'show',
    'shows',
    'showing',
    'display',
    'displays',
    'add',
    'reveal',
    'unhide',
    'bring back',
    'put back',
    'back on',
    'visible',
  ],
  off: [
    ...OFF_VERBS.filter((v) => v !== 'stop' && v !== 'enough'),
    'hidden',
    'take away',
    'invisible',
  ],
  negators: [...NEGATORS, 'stop'],
  needsVerb: true,
};

/** Off words and negations checked for a misspelling, never read as "on". */
const OFF_SPELLINGS = [
  'off',
  'stop',
  'hide',
  'hidden',
  'remove',
  'disable',
  'delete',
  'halt',
  'pause',
  'freeze',
  'deactivate',
  'never',
  'without',
];

/** Words that point at the thing that follows them. */
const DETERMINERS = 'a an the any some my our your this that these those its';

/** Words that do not count as distance between a negator and its cue. */
const FILLER = new Set(
  `${DETERMINERS} it them to me us i we you please pls plz just ok okay so hey kindly`.split(
    ' ',
  ),
);

/** {@link DETERMINERS} as a set. */
const DETERMINER = new Set(DETERMINERS.split(' '));

/** Words that may follow a request without being part of it. */
const CLOSING = new Set(
  'please pls plz now thanks thank thx you again for me ok okay'.split(' '),
);

/**
 * Ordinary words that may stand where a verb belongs without changing what is
 * asked ("give me the axes", "open the dark theme").
 */
const ORDINARY = new Set(
  (
    'make makes let lets go do can could would will should must want wants need needs like love prefer ' +
    'get give have see look use try set change switch turn toggle swap flip put move say choose pick select ' +
    'enable activate apply add start show display open enter bring load keep begin ' +
    'camera detector scene view screen background mode theme phoenix event geometry object whole main full ' +
    'coordinate xyz x y z 2d 3d auto automatic automatically ' +
    'near about around through inside behind under over after before during beside between towards ' +
    'explain describe tell find ever every done ' +
    'and or with in on for into at as by from of back again now then so also too more bit little much ' +
    'slightly very really slowly quickly slow fast nice cool new old normal default other same both all ' +
    'ok okay hey hi hello yes yeah no well maybe help sure thanks ahead right left top side wide half step ' +
    'be is are was am does did doesn isn won didn s t m re ll ve d ' +
    'how what where when why who which if there here something everything wanna gonna still always'
  ).split(' '),
);

/**
 * Verbs that take something away but are not cues for every command. They
 * need no "the" after them to be read as a verb ("scrap axes").
 */
const DISCARDING = new Set(
  'scrap nuke zap dump toss trash erase wipe end leave lose ditch drop skip delete clear undo'.split(
    ' ',
  ),
);

/** Kinds of cue {@link readPolarity} looks for. */
type CueKind = 'on' | 'off' | 'negator' | 'unable' | 'fixedOn' | 'fixedOff';

/** Each command's cues as word lists, longest phrase first, built once. */
const CUE_PHRASES = new Map<
  PolarityCues,
  { kind: CueKind; phrase: string[] }[]
>();

/**
 * List a command's cues longest phrase first, so that "don t stop" is read as
 * one cue before "don t" and "stop" are tried alone.
 * @param cues The command's cues.
 * @returns Every phrase, split into words, with the kind of cue it is.
 */
function cuePhrases(cues: PolarityCues) {
  let list = CUE_PHRASES.get(cues);
  if (!list) {
    const of = (kind: CueKind, phrases: readonly string[] = []) =>
      phrases.map((phrase) => ({ kind, phrase: phrase.split(' ') }));
    list = [
      ...of('on', cues.on),
      ...of('off', cues.off),
      ...of('negator', cues.negators),
      ...of('unable', INABILITY),
      ...of('fixedOn', cues.fixedOn),
      ...of('fixedOff', cues.fixedOff),
    ].sort((a, b) => b.phrase.length - a.phrase.length);
    CUE_PHRASES.set(cues, list);
  }
  return list;
}

/**
 * Whether a clause asks about the current state ("is it spinning", "are the
 * axes on") instead of asking for a change.
 * @param clause The clause's words.
 * @returns True for a state question.
 */
function asksAboutState(clause: readonly string[]): boolean {
  const text = clause.join(' ');
  if (/\b(what|whats|where|how|which|who)\b/.test(text)) return false;
  return (
    /\b(is|are|was|does|did) (it|this|that|they|the (detector|scene|view|camera|display|screen|picture|model|axis|axes|clipping|rotation))\b/.test(
      text,
    ) ||
    /^(is|are|was) .+ (on|off|hidden|visible|shown|showing|enabled|disabled)$/.test(
      text,
    )
  );
}

/**
 * Where a clause starts describing the current state ("the axes are hidden",
 * "the pixel is not visible"). Such a clause is usually a complaint, so it
 * does not say which state is wanted.
 * @param clause The clause's words.
 * @returns The index of the verb, or -1 when the clause describes no state.
 */
function describesStateAt(clause: readonly string[]): number {
  const text = clause.join(' ');
  if (/\b(make sure|ensure)\b/.test(text)) return -1;
  const at = text.search(
    /\b(is|are|was|were|isn t|aren t|looks?|stays?) ((not|still|currently|now|all|always|no longer) )*(hidden|invisible|visible|gone|shown|on|off|enabled|disabled)$/,
  );
  return at < 0 ? -1 : text.slice(0, at).split(' ').filter(Boolean).length;
}

/**
 * The state a request asks one command for: true, false, 'both' when it asks
 * for both or the direction is unclear, 'ask' when it only asks whether the
 * thing is on, or undefined when it does not say.
 */
type Polarity = boolean | 'both' | 'ask' | undefined;

/** One cue, or one word naming the command, found in a clause. */
interface FoundCue {
  /** The kind of cue, or 'target' for a word that names the command. */
  kind: CueKind | 'target';
  /** Index of its first word in the clause. */
  start: number;
  /** Index just after its last word. */
  end: number;
  /** True when a negator governs it. */
  negated?: boolean;
}

/**
 * Read which state a request asks one command for.
 *
 * Each clause is read on its own. A negator flips only the next cue, and only
 * when at most one real word stands between them, so "stop spinning, I can't
 * see the tracks" stays off. A set phrase in a clause that does not name the
 * command never overrides a cue elsewhere. The command's default applies only
 * when nothing suggests another direction: a negation that governs nothing, a
 * misspelt off word, or an unknown verb ("scrap the axes") makes the direction
 * unclear, and unclear is never run. A named target ("dark theme") states its
 * own direction, so an unknown word next to it does not matter.
 * @param clauses The request's clauses, as lowercase words.
 * @param cues The command's cues.
 * @param isTarget Whether a word names the command ("axes", "spin").
 * @returns The state asked for.
 */
function readPolarity(
  clauses: readonly (readonly string[])[],
  cues: PolarityCues,
  isTarget: (word: string) => boolean,
): Polarity {
  const asked = new Set<boolean>();
  const fixed: { state: boolean; named: boolean }[] = [];
  const implied = new Set<Polarity>();

  for (const words of clauses) {
    const namesIt = words.some(isTarget);
    const used: boolean[] = words.map(() => false);
    const found: FoundCue[] = [];
    for (const { kind, phrase } of cuePhrases(cues)) {
      for (let i = 0; i + phrase.length <= words.length; i++) {
        if (!phrase.every((w, k) => words[i + k] === w && !used[i + k]))
          continue;
        phrase.forEach((_w, k) => (used[i + k] = true));
        found.push({ kind, start: i, end: i + phrase.length });
      }
    }
    let last = words.length - 1;
    while (last > 0 && CLOSING.has(words[last])) last--;
    const misspeltOff =
      words.some(
        (w, i) =>
          !used[i] &&
          !ORDINARY.has(w) &&
          !isTarget(w) &&
          OFF_SPELLINGS.some((off) => nearMiss(w, off, 3)),
      ) ||
      words[last] === 'of' ||
      words.some((w, i) => w === 'of' && nearMiss(words[i - 1] ?? '', 'turn'));

    if (namesIt && asksAboutState(words)) {
      const negated = found.some((f) => f.kind === 'negator');
      implied.add(cues.whenAsked === false && !negated ? 'ask' : 'both');
      continue;
    }
    const stateAt = describesStateAt(words);
    if (
      namesIt &&
      stateAt >= 0 &&
      // "Show the axes that are hidden" does ask for something.
      !found.some(
        (f) =>
          (f.kind === 'on' || f.kind === 'off') &&
          f.start < stateAt &&
          !cues.named,
      )
    ) {
      implied.add('both');
      continue;
    }

    let explicitOn: FoundCue | undefined;
    // An explicit "on" decides, whatever verb comes with it: "swich on the
    // axes", "trun the axes on". Named targets state the direction themselves.
    if (
      !cues.named &&
      !found.some((f) => f.kind === 'on' || f.kind === 'off')
    ) {
      const i = words.findIndex((w, k) => {
        if (w !== 'on' || used[k]) return false;
        let next = k + 1;
        while (DETERMINER.has(words[next])) next++;
        return k === last || (next < words.length && isTarget(words[next]));
      });
      if (i >= 0 && !misspeltOff) {
        used[i] = true;
        explicitOn = { kind: 'on', start: i, end: i + 1 };
        found.push(explicitOn);
      }
    }

    words.forEach((w, i) => {
      if (!used[i] && isTarget(w))
        found.push({ kind: 'target', start: i, end: i + 1 });
    });
    found.sort((a, b) => a.start - b.start);

    // Attach each negator to the cue it governs. One left over governs
    // something else in the clause, which leaves the direction unclear.
    const isBareNo = (f: FoundCue) =>
      f.end - f.start === 1 && words[f.start] === 'no';
    let loose = found.some((f) => f.kind === 'unable');
    found.forEach((negator, n) => {
      if (negator.kind !== 'negator' || negator.negated) return;
      /** Real words between two cues; Infinity when either is missing. */
      const between = (a?: FoundCue, b?: FoundCue) =>
        a && b
          ? words.slice(a.end, b.start).filter((w) => !FILLER.has(w)).length
          : Infinity;
      // A lone "off" comes after what it switches: "turn dark mode off".
      const before = found[n - 1];
      if (
        negator.end - negator.start === 1 &&
        words[negator.start] === 'off' &&
        before?.kind !== 'negator' &&
        between(before, negator) <= 1
      ) {
        before.negated = !before.negated;
        return;
      }
      const next = found[n + 1];
      const gap = between(negator, next);
      if (gap > 1) {
        loose = true;
        return;
      }
      // "No stop rotating": before a verb, "no" is an interjection.
      const governsName = next.kind === 'target' && gap === 0;
      if (isBareNo(negator) && !governsName && !cues.named) return;
      next.negated = true;
    });

    // "Don't turn the axes on": the negation covers the closing "on" too.
    if (explicitOn) {
      const { start } = explicitOn;
      explicitOn.negated = found.some(
        (f) => f.kind === 'negator' && !isBareNo(f) && f.start < start,
      );
    }

    const known = (k: number) =>
      used[k] ||
      FILLER.has(words[k]) ||
      ORDINARY.has(words[k]) ||
      isTarget(words[k]) ||
      /^\d+$/.test(words[k]);
    /** Whether a word before position `i` takes something away. */
    const discardedBefore = (i: number) =>
      words.slice(0, i).some((w, k) => !used[k] && DISCARDING.has(w));
    /**
     * Whether an unknown word before position `i` stands where a verb
     * belongs: right before a determiner ("vaporise the main axes"), or first
     * in the clause and right before the command word ("vaporise axes"). The
     * verb carries the direction of an on/off command, so it has to be known.
     */
    const unknownVerbBefore = (i: number) => {
      const first = words.findIndex((w) => !FILLER.has(w) && !ORDINARY.has(w));
      return words
        .slice(0, i)
        .some(
          (_w, k) =>
            !known(k) &&
            !DETERMINER.has(words[k - 1]) &&
            ((DETERMINER.has(words[k + 1]) && !cues.needsVerb) ||
              (k === first && (k + 1 === i || DETERMINER.has(words[k + 1])))),
        );
    };
    // A named target states its own direction, so only a negation, a word
    // that takes away, or a misspelt off word can put it in doubt.
    const unclear = (f: FoundCue) =>
      loose ||
      misspeltOff ||
      discardedBefore(f.start) ||
      (!cues.named && unknownVerbBefore(f.start));

    for (const f of found) {
      if (f.kind === 'on' || f.kind === 'off') {
        asked.add((f.kind === 'on') !== !!f.negated);
        if (cues.named && !f.negated && unclear(f)) implied.add('both');
      } else if (f.kind === 'fixedOn' || f.kind === 'fixedOff') {
        fixed.push({ state: f.kind === 'fixedOn', named: namesIt });
      } else if (
        f.kind === 'target' &&
        f.negated &&
        cues.byDefault !== undefined
      ) {
        asked.add(!cues.byDefault);
      }
    }

    const decided = found.some(
      (f) =>
        ['on', 'off', 'fixedOn', 'fixedOff'].includes(f.kind) ||
        (f.kind === 'target' && f.negated),
    );
    const target = found.find((f) => f.kind === 'target');
    if (decided || !target) continue;
    // "Parallel projection" names a kind without saying which of the two.
    const otherKind =
      !!cues.named && target.start > 0 && !known(target.start - 1);
    const inDoubt = cues.needsVerb
      ? misspeltOff ||
        discardedBefore(target.start) ||
        unknownVerbBefore(target.start)
      : unclear(target) || otherKind;
    if (inDoubt) implied.add('both');
    else if (cues.byDefault !== undefined) implied.add(cues.byDefault);
  }

  const states = new Set(asked);
  for (const f of fixed) {
    if (f.named || !asked.size) states.add(f.state);
  }
  if (states.size === 2 || (cues.named && implied.has('both'))) return 'both';
  if (states.size) return [...states][0];
  if (implied.has('both')) return 'both';
  if (implied.has('ask')) return 'ask';
  return implied.size ? [...implied][0] : undefined;
}

/**
 * Physics phrases that contain a command word but are never a request for the
 * command: "light jet", "speed of light", "electron spin". The tutor's own
 * topic names are added by {@link withoutTopics}.
 */
const PHYSICS_PHRASES = [
  'dark (?:photons?|sector|current)',
  'light (?:jets?|quarks?|flavou?rs?|mesons?|hadrons?|higgs|years?)',
  '(?:speed|velocity|wavelength) of light',
  '(?:electron|proton|neutron|quark|photon|muon|gluon|boson|nuclear|higgs) spin',
  'spin of (?:an? |the )?(?:electron|proton|neutron|quark|photon|muon|gluon|boson|higgs|w|z)\\w*',
];

/**
 * "Spin up" or "spin 2" names a particle state only in a question or next to
 * a particle word. Elsewhere it is a request ("spin up the detector").
 */
const SPIN_STATE = /\bspin[ -](?:0|1\/2|1|2|zero|one|two|half|up|down)\b/g;

/** What makes {@link SPIN_STATE} about physics. */
const ABOUT_PARTICLES =
  /\?\s*$|\b(?:what|why|particles?|states?|electrons?|protons?|neutrons?|quarks?|photons?|muons?|gluons?|bosons?|fermions?|higgs|quantum)\b/;

/** Words that mean one thing in a command and another in a physics topic. */
const DOUBLE_MEANING = new Set(
  'dark light lights night day spin spins spinning rotating rotation'.split(
    ' ',
  ),
);

/** Matches every topic phrase, built on first use. */
let topicPattern: RegExp | null = null;

/**
 * Drop tutor topics from a request before matching commands, so a command
 * word inside a topic name ("dark matter", "particle spin") does not run the
 * command and the request reaches the tutor. Topics about Phoenix itself
 * ("dark mode", "zoom in") name real commands and are kept.
 * @param text The lowercase request.
 * @returns The request without topic phrases.
 */
function withoutTopics(text: string): string {
  if (!topicPattern) {
    const named = KNOWLEDGE_BASE.filter(
      (e) => !e.action && !e.tags?.includes('phoenix'),
    )
      .flatMap((e) => [e.title, ...e.aliases])
      .map((a) => a.toLowerCase().match(/[a-z0-9]+/g) ?? [])
      .filter((ws) => ws.length > 1 && ws.some((w) => DOUBLE_MEANING.has(w)))
      .map((ws) => ws.join('[ -]+'));
    topicPattern = new RegExp(
      `\\b(?:${[...named, ...PHYSICS_PHRASES].join('|')})\\b`,
      'g',
    );
  }
  const kept = text.replace(topicPattern, ' ');
  return ABOUT_PARTICLES.test(text) ? kept.replace(SPIN_STATE, ' ') : kept;
}

/**
 * Whether a request names a physics topic that contains a command word ("dark
 * matter"). A caller can then ask the tutor before anything that might act.
 * @param text The user's request.
 * @returns True when such a topic is named.
 */
export function namesPhysicsTopic(text: string): boolean {
  const t = sanitizeRequest(text).toLowerCase();
  return withoutTopics(t) !== t;
}

/** Readings of a request that must be confirmed before anything runs. */
interface Ambiguous {
  /** One reading, or both with the true one first. */
  readings: Intent[];
}

/** An explicitly prohibited one-shot action, not an unmatched request. */
interface NegatedAction {
  /** Indicates that the requested action must not be executed. */
  negated: true;
}

/**
 * Whether a negator precedes the action in the same clause. Unlike a toggle,
 * negating a one-shot action does not request the opposite action.
 * @param words The normalized words of a single request clause.
 * @param matchesAction Whether the text following a negator names the action.
 * @returns True when the action is explicitly negated.
 */
function negatesAction(
  words: readonly string[],
  matchesAction: (text: string) => boolean,
): boolean {
  const clause = ` ${words.join(' ')} `;
  return NEGATORS.some((negator) => {
    const phrase = ` ${negator} `;
    const at = clause.indexOf(phrase);
    return at >= 0 && matchesAction(clause.slice(at + phrase.length));
  });
}

/**
 * Map a request to a command using deterministic keyword matching, with no
 * model involved.
 *
 * This is the path a browser without WebGPU always takes, and the fast path
 * even when a model is loaded, so it must never guess: it either recognises
 * the request or returns null and lets the caller decide what to do. A
 * request whose direction is not clear ("start spinning then stop it", "scrap
 * the axes") also returns null; {@link suggestCommand} offers its readings.
 * @param text The user's request.
 * @param live Per-experiment names (preset views, geometry parts) the matcher
 * cannot know in advance, so requests naming them can be handled without a model.
 * @returns The matched command and arguments, or null when no action should run.
 */
export function keywordFallback(text: string, live?: LiveNames): Intent | null {
  const match = matchRequest(text, live);
  return match && 'command' in match ? match : null;
}

/**
 * Distinguish a prohibited one-shot action from a request that simply did not
 * match. The caller must not send the former to the model for another guess.
 * @param text The user's request.
 * @param live Per-experiment names, as for {@link keywordFallback}.
 * @returns True when a recognized one-shot action is explicitly negated.
 */
export function isNegatedOneShotRequest(
  text: string,
  live?: LiveNames,
): boolean {
  const match = matchRequest(text, live);
  return !!match && 'negated' in match;
}

/**
 * The matcher behind {@link keywordFallback} and {@link suggestCommand}. A
 * request whose direction is not clear returns its readings instead of one;
 * a prohibited one-shot action returns a distinct no-action marker.
 * @param text The user's request.
 * @param live Per-experiment names, as for {@link keywordFallback}.
 * @returns The intent, readings to offer, a negated action, or null.
 */
function matchRequest(
  text: string,
  live?: LiveNames,
): Intent | Ambiguous | NegatedAction | null {
  // Bound the input and strip invisible characters before matching. A command
  // request is a short sentence; a huge paste would otherwise be tokenised and
  // scanned word by word, and hidden characters (zero-width, Unicode Tags)
  // must never carry text a reader cannot see.
  const t = withoutTopics(sanitizeRequest(text).toLowerCase());
  if (!t.trim()) return null;

  // Tokenize into words and match on WHOLE words / word-stems, not raw
  // substrings. Naive `includes` caused command confusion: "highlight" contains
  // "light" (would flip the theme), "context" contains "next", "spine" contains
  // "spin", "taxes" contains "axes", "eclipse" contains "clip", "offset"
  // contains "off". Whole-word matching removes that entire class of bug.
  const words = t.split(/[^a-z0-9]+/).filter(Boolean);
  const wordSet = new Set(words);
  /**
   * True if any of `ws` appears as a whole word, allowing ONE typo in longer
   * words (students mistype constantly: "drak mode", "spinn the detector",
   * "show the axies"). The edit budget is deliberately tiny and only applies
   * from 5 characters up, so short command words stay exact and unrelated
   * words ("taxes", "spine", "next door") can never become commands.
   */
  const hasWord = (...ws: string[]) =>
    ws.some(
      (w) =>
        wordSet.has(w) ||
        (TYPO_SAFE.has(w) && words.some((q) => nearMiss(q, w))),
    );
  /** True if any word starts with one of `stems` (e.g. "clip" -> clipping). */
  const hasStem = (...stems: string[]) =>
    stems.some(
      (s) =>
        words.some((w) => w.startsWith(s)) ||
        (TYPO_SAFE.has(s) && words.some((q) => nearMiss(q, s))),
    );
  /** True if any multi-word phrase appears verbatim. */
  const hasPhrase = (...ps: string[]) => ps.some((p) => t.includes(p));

  // Space-padded words, for matching part names as whole phrases.
  const norm = ` ${words.join(' ')} `;
  // Clauses, for reading on/off cues. A mistyped projection name is spelled
  // out here so that its own cues ("turn off orthograpic") still apply to it.
  const clauses = t
    .split(/[,;:.!?\n]+|\b(?:but|then)\b/)
    .map((c) =>
      c
        .split(/[^a-z0-9]+/)
        .filter(Boolean)
        .map((w) =>
          w.startsWith('ortho') || nearMiss(w, 'orthographic')
            ? 'orthographic'
            : w.startsWith('perspectiv') || nearMiss(w, 'perspective')
              ? 'perspective'
              : w,
        ),
    )
    .filter((c) => c.length);
  /** The intent for a state, or the readings to offer when it is not clear. */
  const pick = (
    command: string,
    arg: string,
    state: boolean | 'both' | 'ask',
    extra: Record<string, any> = {},
  ): Intent | Ambiguous =>
    typeof state === 'boolean'
      ? { command, args: { ...extra, [arg]: state } }
      : {
          readings: (state === 'both' ? [true, false] : [false]).map((v) => ({
            command,
            args: { ...extra, [arg]: v },
          })),
        };

  // Discard only clauses that prohibit this action, then match the remaining
  // request again so a separate affirmative request can still run.
  const oneShot = (
    intent: Intent,
    matchesAction: (text: string) => boolean,
  ): Intent | Ambiguous | NegatedAction => {
    const remaining = clauses.filter(
      (clause) => !negatesAction(clause, matchesAction),
    );
    if (remaining.length === clauses.length) return intent;

    // Each retry removes at least one clause.
    const rest = remaining.map((clause) => clause.join(' ')).join(', ');
    return matchRequest(rest, live) ?? { negated: true };
  };

  const aboutEvents = hasWord('event', 'events');
  if (
    (hasWord('next') && (aboutEvents || !hasStem('view', 'perspective'))) ||
    (aboutEvents && hasPhrase('go forward', 'forward one', 'after this'))
  )
    return oneShot({ command: 'next-event', args: {} }, (tail) =>
      /\b(next|go forward|forward one|after this)\b/.test(tail),
    );
  if (
    hasWord('previous', 'prev') ||
    hasPhrase('last event', 'event before') ||
    // "go back" is only event navigation when events are the subject:
    // "go back to perspective" is a camera request.
    (aboutEvents && hasPhrase('go back'))
  )
    return oneShot(
      { command: 'previous-event', args: {} },
      (tail) =>
        /\b(previous|prev|last event|event before|go back)\b/.test(tail) ||
        tail.split(' ').some((word) => nearMiss(word, 'previous')),
    );

  // Theme words are matched as whole words (plus the few real inflections),
  // never as prefixes: "lightning" and "darkness" start with the trigger but
  // are not theme requests, and a command must not fire on a coincidence.
  // Negation flips the target: "turn off dark mode" asks for the LIGHT theme.
  const isTheme = (w: string) =>
    /^(dark|darker|darkmode|night|light|lighter|lightmode|lights|day)$/.test(w);
  if (words.some(isTheme)) {
    const dark = readPolarity(clauses, THEME_CUES, isTheme);
    if (dark !== undefined) return pick('set-theme', 'dark', dark);
  }

  // A named preset view is a one-off camera move. This has to be settled
  // BEFORE auto-rotate, because "rotate to the transverse view" contains a
  // rotate stem but is not a request to spin.
  //
  // The matcher cannot invent preset names (they differ per experiment), so it
  // only does this when the caller passes the live ones. Without them it
  // honestly declines rather than guessing a view that may not exist. Before
  // this, a student without WebGPU had no way to reach a preset view by
  // asking, since only the model path knew the names.
  const presetViews = live?.presetViews;
  if (presetViews?.length && /\b(view|views)\b/.test(t)) {
    // "left view" on its own is a request too, when the whole request is the
    // name of a preset view.
    const plain = (s: string) =>
      (s.toLowerCase().match(/[a-z0-9]+/g) ?? [])
        .join(' ')
        .replace(/\bcentre\b/g, 'center');
    const isViewName = presetViews.some((name) => plain(name) === plain(t));
    const wantsMove =
      isViewName ||
      /\b(go|goto|snap|jump|switch|move|rotate|rotates|rotating|show|take|look|set)\b/.test(
        t,
      ) ||
      /\bto\s+the\b/.test(t);
    if (wantsMove) {
      // In "switch from left view to right view", only the destination
      // should score, regardless of the order of the presets.
      const destination = t.replace(/^.*?\bfrom\b.*?\bto\b/, '');
      const words = new Set(destination.match(/[a-z0-9]+/g) ?? []);
      // Match on the distinctive words of the preset name ("Left"/"Transverse"),
      // ignoring the shared word "view" which every preset carries.
      let best: string | null = null;
      let bestScore = 0;
      for (const name of presetViews) {
        const parts = (name.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
          (w) => w !== 'view' && w !== 'views',
        );
        if (!parts.length) continue;
        const hits = parts.filter(
          (part) =>
            words.has(part) ||
            // "centre" and "center" are the same view.
            (part === 'center' && words.has('centre')) ||
            (part === 'centre' && words.has('center')),
        ).length;
        if (hits === parts.length && hits > bestScore) {
          bestScore = hits;
          best = name;
        }
      }
      if (best) return { command: 'preset-view', args: { view: best } };
      // A view was clearly asked for but named something we do not have.
      // Guessing a different one would move the camera somewhere the student
      // did not ask for, so say nothing.
      if (/\b(to|towards|into)\b/.test(t)) return null;
    }
  }

  // Auto-rotate = continuous spin. An explicit "spin"/"auto-rotate" always wins.
  // The BARE stem "rotate", though, collided with "rotate to the <X> view",
  // which is a one-off camera move (preset-view) and mis-fired auto-rotate in
  // the wild. So for bare "rotate" only, exclude the "...to a view" phrasing;
  // the model path maps that to preset-view. A pure fallback cannot know the
  // live preset names, so it honestly returns no-match rather than guess one.
  const explicitSpin =
    hasWord('spin', 'spins', 'spinning', 'autorotate') ||
    (hasWord('auto') && hasStem('rotat'));
  const rotateToView =
    /\brotat\w*\s+(to|towards|into)\b/.test(t) ||
    (hasStem('rotat') && hasWord('view', 'views'));
  if (explicitSpin || (hasStem('rotat') && !rotateToView))
    return pick(
      'toggle-auto-rotate',
      'on',
      readPolarity(
        clauses,
        ROTATE_CUES,
        (w) =>
          /^(spins?|spinning|auto|rotat.*)$/.test(w) ||
          ['spinning', 'rotate', 'autorotate'].some((r) => nearMiss(w, r)),
      ) ?? true,
    );

  if (hasWord('axis', 'axes'))
    return pick(
      'show-axis',
      'show',
      readPolarity(clauses, AXIS_CUES, (w) => /^ax[ei]s$/.test(w)) ?? true,
    );

  const zoom = (direction: 'in' | 'out') =>
    oneShot({ command: 'zoom', args: { direction } }, (tail) =>
      /\b(zoom|zooming|closer|nearer|further away|move back|back off)\b/.test(
        tail,
      ),
    );
  if (hasWord('zoom', 'zooming')) {
    if (hasWord('in', 'closer', 'nearer')) return zoom('in');
    if (hasWord('out', 'away', 'further')) return zoom('out');
  }
  // Students say "get closer" and "move back" far more often than "zoom".
  // Only the unambiguous distance words, so this cannot swallow other requests.
  if (hasWord('closer', 'nearer')) return zoom('in');
  if (hasPhrase('further away', 'move back', 'back off', 'zoom back'))
    return zoom('out');

  if (hasStem('projection', 'orthographic', 'perspective')) {
    // A stated target is idempotent: asking for orthographic twice leaves you
    // orthographic. Only a bare "toggle the projection" flips.
    const orthographic = readPolarity(
      clauses,
      PROJECTION_CUES,
      (w) =>
        /^(projection.*|orthographic|perspective)$/.test(w) ||
        nearMiss(w, 'projection'),
    );
    if (orthographic === undefined)
      return { command: 'toggle-camera-projection', args: {} };
    return pick('toggle-camera-projection', 'orthographic', orthographic);
  }

  if (hasStem('clip') || hasPhrase('look inside', 'see inside', 'cut away'))
    return pick(
      'set-clipping',
      'on',
      readPolarity(
        clauses,
        CLIP_CUES,
        (w) => w.startsWith('clip') || nearMiss(w, 'clipping'),
      ) ?? true,
    );

  // A named geometry part. Placed after the specific toggles above so that
  // "hide the axes" stays the axis command, and only matched against the parts
  // actually present, since inventing one would silently do nothing.
  const geometryParts = live?.geometryParts;
  const partWords = new Set(
    (geometryParts ?? []).flatMap(
      (p) => p.toLowerCase().match(/[a-z0-9]+/g) ?? [],
    ),
  );
  const visible = geometryParts?.length
    ? readPolarity(clauses, GEOMETRY_CUES, (w) => partWords.has(w))
    : undefined;
  if (geometryParts?.length && visible !== undefined) {
    // The command acts on ONE part. "Hide everything except the pixel" cannot
    // be honoured by it, and acting on the one part named does the opposite of
    // what was asked, so decline instead.
    const excludes =
      /\b(except|apart from|other than|all but|everything but|but not)\b/.test(
        t,
      );
    if (excludes) return null;
    let best: string | null = null;
    let bestPhrase = '';
    const named: string[] = [];
    for (const part of geometryParts) {
      const phrase = (part.toLowerCase().match(/[a-z0-9]+/g) ?? []).join(' ');
      // Whole-word phrase match, so "beam" does not match "beampipe" and a
      // longer, more specific name wins over a shorter one it contains.
      if (!phrase || !norm.includes(` ${phrase} `)) continue;
      named.push(phrase);
      if (phrase.split(' ').length >= bestPhrase.split(' ').length) {
        bestPhrase = phrase;
        best = part;
      }
    }
    if (best) {
      if (typeof visible === 'boolean') {
        return pick('set-geometry-visibility', 'visible', visible, {
          part: best,
        });
      }
      // "Show the pixel and hide the beam" names two parts with opposite
      // actions; offering show/hide for one of them would be a guess.
      const otherPart = named.some(
        (p) => !` ${bestPhrase} `.includes(` ${p} `),
      );
      if (otherPart) return null;
      return pick('set-geometry-visibility', 'visible', 'both', {
        part: best,
      });
    }
  }

  // Data queries (safe, read-only): describe the event, list its collections.
  if (hasStem('describe') || hasPhrase('about this event', 'about the event'))
    return { command: 'describe-event', args: {} };
  if (hasWord('collections') || hasPhrase('list collections'))
    return { command: 'list-collections', args: {} };

  return null;
}
