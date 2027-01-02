import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { keywordFallback } from 'phoenix-event-display';
import { CommandPaletteComponent } from './command-palette.component';
import { CommandPaletteService } from '../../services/command-palette.service';
import { EventDisplayService } from '../../services/event-display.service';
import { NotificationService } from '../../services/notification.service';
import { NaturalLanguageService } from '../../services/natural-language.service';

/**
 * The palette's real template, rendered. The other palette tests drive the
 * component class directly; these check what a student actually sees.
 */

function command(name: string, title: string, mutates = true) {
  return {
    name,
    title,
    description: title,
    category: 'View',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    mutates,
    run: () => undefined,
  };
}

async function render(nlOver: Record<string, any> = {}) {
  const registry = {
    list: jest.fn(() => [
      command('describe-event', 'Describe event', false),
      command('set-theme', 'Set theme'),
      command('toggle-auto-rotate', 'Auto-rotate'),
    ]),
    execute: jest.fn(async () => ({ ok: true })),
  };
  const nl = {
    ask: jest.fn(),
    isModelAvailable: jest.fn(() => false),
    enableModel: jest.fn(async () => undefined),
    status: 'idle',
    progress: { progress: 0, text: '' },
    ...nlOver,
  };
  await TestBed.configureTestingModule({
    declarations: [CommandPaletteComponent],
    imports: [FormsModule],
    providers: [
      {
        provide: EventDisplayService,
        useValue: {
          getCommandRegistry: () => registry,
          getCollections: () => ({}),
          getUIManager: () => ({ getPresetViews: () => [] }),
          getEventsData: () => ({}),
          getGeometryPartNames: () => ['Beam', 'LAr Barrel'],
        },
      },
      { provide: NotificationService, useValue: { error: jest.fn() } },
      { provide: NaturalLanguageService, useValue: nl },
      CommandPaletteService,
    ],
    // cdkTrapFocus is not under test here.
    schemas: [NO_ERRORS_SCHEMA],
  }).compileComponents();
  const fixture = TestBed.createComponent(CommandPaletteComponent);
  fixture.detectChanges();
  const c = fixture.componentInstance;
  c.openPalette();
  c.setMode('ask');
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, c, nl, registry, el };
}

/** Ask a request whose outcome is given, and render the result. */
async function askWith(outcome: any, nlOver: Record<string, any> = {}) {
  const r = await render(nlOver);
  r.nl.ask.mockResolvedValueOnce(outcome);
  r.c.askText = 'anything';
  await r.c.runAsk();
  r.fixture.detectChanges();
  return r;
}

const NOTE_OFF =
  'Turning on local AI downloads a large model that then runs on this computer. It can pick the wrong action.';
const NOTE_ON =
  "Requests the keywords don't catch go to an AI model on this computer. It can pick the wrong action. Answers to questions come from checked text.";

/** The text of the AI note, or undefined when there is none. */
const note = (el: HTMLElement) =>
  el.querySelector('.cmdp-ai-note')?.textContent?.replace(/\s+/g, ' ').trim();

describe('AI disclosure (EU AI Act Art. 50(1))', () => {
  it('says what turning the model on does, until it is on', async () => {
    for (const status of ['idle', 'loading']) {
      TestBed.resetTestingModule();
      const { el } = await render({ isModelAvailable: () => true, status });
      expect({ status, note: note(el) }).toEqual({ status, note: NOTE_OFF });
    }
  });

  it('says the model is in use while it is on', async () => {
    for (const status of ['ready', 'thinking']) {
      TestBed.resetTestingModule();
      const { el } = await render({ isModelAvailable: () => true, status });
      expect({ status, note: note(el) }).toEqual({ status, note: NOTE_ON });
    }
  });

  it('the button says the model downloads once per browser', async () => {
    const { el } = await render({ isModelAvailable: () => true });
    expect(el.textContent).toContain(
      'Enable local AI (downloads once per browser',
    );
    expect(el.textContent).not.toContain('one-time');
  });

  it('is not shown in keyword-only mode', async () => {
    const { el } = await render({ isModelAvailable: () => false });
    expect(el.textContent).toContain('Keyword mode');
    expect(note(el)).toBeUndefined();
  });

  it('is not shown once the model failed and keywords are used', async () => {
    const { el } = await render({
      isModelAvailable: () => true,
      status: 'error',
    });
    expect(note(el)).toBeUndefined();
  });
});

describe('what ran, and its result', () => {
  it('shows "Done:" with what was done and a query result as text', async () => {
    const { el } = await askWith({
      ok: true,
      command: 'describe-event',
      result: { eventKey: 'Event 2', metadata: [] },
      usedFallback: true,
    });
    expect(el.textContent).toContain('Done: describe this event');
    expect(el.querySelector('.cmdp-done-result')?.textContent).toContain(
      'Event: Event 2',
    );
  });

  it('shows metadata for describe-event even when eventKey is null', async () => {
    const { el } = await askWith({
      ok: true,
      command: 'describe-event',
      result: {
        eventKey: null,
        metadata: [{ label: 'Run / Event', value: '336567 / 2327102923' }],
      },
      usedFallback: true,
    });
    expect(el.textContent).toContain('Done: describe this event');
    expect(el.querySelector('.cmdp-done-result')?.textContent).toContain(
      'Run / Event: 336567 / 2327102923',
    );
    expect(el.querySelector('.cmdp-done-result')?.textContent).not.toContain(
      'No event is loaded.',
    );
  });

  it('shows no result block for a command that changes the view', async () => {
    const { el } = await askWith({
      ok: true,
      command: 'set-theme',
      args: { dark: true },
      result: true,
      usedFallback: true,
    });
    expect(el.textContent).toContain('Done: dark theme');
    expect(el.querySelector('.cmdp-done-result')).toBeNull();
  });

  it('shows a result from a loaded file as text, never as markup', async () => {
    const { el } = await askWith({
      ok: true,
      command: 'describe-event',
      result: { eventKey: '<img src=x onerror="window.pwned=1">' },
    });
    expect(el.querySelector('.cmdp-done-result img')).toBeNull();
    expect(el.querySelector('.cmdp-done-result')?.textContent).toContain(
      '<img',
    );
  });
});

describe('a read-only command from the Commands tab', () => {
  it('shows its result above the list', async () => {
    const { c, el, registry, fixture } = await render();
    registry.execute.mockResolvedValueOnce({
      ok: true,
      result: { eventKey: 'Event 3' },
    } as any);
    c.setMode('commands');
    await c.choose(c.filtered.find((x) => x.name === 'describe-event')!);
    fixture.detectChanges();
    expect(el.textContent).toContain('Done: describe this event');
    expect(el.querySelector('.cmdp-done-result')?.textContent).toContain(
      'Event: Event 3',
    );
    expect(el.querySelector('.cmdp-list')).not.toBeNull();
  });
});

describe('offered commands', () => {
  it('offers both readings when a request asked for both directions', async () => {
    const { el, registry, c, fixture } = await askWith({
      ok: false,
      none: true,
      suggestion: {
        command: 'toggle-auto-rotate',
        args: { on: true },
        label: 'start auto-rotate',
        alternatives: [
          {
            command: 'toggle-auto-rotate',
            args: { on: false },
            label: 'stop auto-rotate',
          },
        ],
      },
    });
    const box = el.querySelector('.cmdp-suggestion')!;
    expect(box.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Did you mean start auto-rotate or stop auto-rotate ?',
    );
    // Nothing ran until a chip is clicked.
    expect(registry.execute).not.toHaveBeenCalled();
    const chips = box.querySelectorAll('button');
    (chips[1] as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable(); // ngModel writes the box asynchronously
    expect(registry.execute).toHaveBeenCalledWith('toggle-auto-rotate', {
      on: false,
    });
    expect(el.textContent).toContain('Done: stop auto-rotate');
    // The request was dealt with, so the box is empty for the next one.
    expect(c.askText).toBe('');
    expect(el.querySelector<HTMLInputElement>('input.cmdp-input')!.value).toBe(
      '',
    );
  });

  it('a question that names a command offers "Run" next to the answer', async () => {
    const { el } = await askWith({
      ok: true,
      answer: { title: 'Axes', body: 'The axis helper.', related: [] },
      suggestion: {
        command: 'show-axis',
        args: { show: false },
        label: 'hide the axes',
        lead: 'Run',
      },
    });
    expect(el.textContent).toContain('The axis helper.');
    expect(
      el
        .querySelector('.cmdp-suggestion')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim(),
    ).toBe('Run hide the axes ?');
  });
});

describe('general-explanation note on the tutor answer card', () => {
  const NOTE = 'Showing the general explanation for this topic.';
  const noteEl = (el: HTMLElement) => el.querySelector('.cmdp-answer-note');

  const answer = (approximate?: boolean) => ({
    ok: true,
    answer: {
      title: 'Jets',
      body: 'A jet is a spray of particles.',
      related: [],
      ...(approximate === undefined ? {} : { approximate }),
    },
    usedFallback: true,
  });

  it('shows the note above the answer card when approximate is true', async () => {
    const { el } = await askWith(answer(true));
    expect(noteEl(el)?.textContent?.replace(/\s+/g, ' ').trim()).toBe(NOTE);
    // The answer itself still renders, below the note.
    expect(el.querySelector('.cmdp-answer-title')?.textContent).toContain(
      'Jets',
    );
    expect(el.querySelector('.cmdp-answer-body')?.textContent).toContain(
      'A jet is a spray of particles.',
    );
    const note = noteEl(el)!;
    const card = el.querySelector('.cmdp-answer')!;
    expect(
      note.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('does not show the note when approximate is false or absent', async () => {
    for (const approximate of [false, undefined] as const) {
      TestBed.resetTestingModule();
      const { el } = await askWith(answer(approximate));
      expect(noteEl(el)).toBeNull();
      expect(el.querySelector('.cmdp-answer')).not.toBeNull();
    }
  });

  it('hides the note when a later answer is not approximate', async () => {
    const r = await render();
    r.nl.ask.mockResolvedValueOnce(answer(true));
    r.c.askText = 'how do i use a jet';
    await r.c.runAsk();
    r.fixture.detectChanges();
    expect(noteEl(r.el)).not.toBeNull();

    r.nl.ask.mockResolvedValueOnce(answer());
    r.c.askText = 'what is a jet';
    await r.c.runAsk();
    r.fixture.detectChanges();
    expect(noteEl(r.el)).toBeNull();
    expect(r.el.querySelector('.cmdp-answer')).not.toBeNull();

    // A command outcome after an approximate answer has no note either.
    r.nl.ask.mockResolvedValueOnce({ ok: true, command: 'set-theme' });
    r.c.askText = 'dark theme';
    await r.c.runAsk();
    r.fixture.detectChanges();
    expect(noteEl(r.el)).toBeNull();
  });
});

describe('example requests shown in the app really work', () => {
  /** Quoted phrases inside an element's text. */
  const quoted = (text: string | null | undefined) =>
    [...(text ?? '').matchAll(/"([^"]+)"/g)].map((m) => m[1]);

  it('the keyword-mode hint', async () => {
    const { el } = await render();
    const examples = quoted(el.querySelector('.cmdp-hint')?.textContent);
    expect(examples.length).toBeGreaterThan(0);
    for (const e of examples) {
      // No live names, so these work on every experiment's page.
      expect({ e, ok: !!keywordFallback(e) }).toEqual({ e, ok: true });
    }
  });

  it('the empty-request hint', async () => {
    const { el, c, fixture } = await render();
    c.askText = '';
    await c.runAsk();
    fixture.detectChanges();
    const hint = Array.from(el.querySelectorAll('.cmdp-ask-status')).find((n) =>
      n.textContent?.includes('Type a request'),
    );
    const examples = quoted(hint?.textContent);
    expect(examples.length).toBeGreaterThan(0);
    for (const e of examples) {
      expect({ e, ok: !!keywordFallback(e) }).toEqual({ e, ok: true });
    }
  });
});

describe('geometry parts parameter dropdown', () => {
  it('renders a select listing the loaded geometry parts for Show/hide geometry', async () => {
    const { c, el, fixture } = await render();
    const setGeometry = {
      name: 'set-geometry-visibility',
      title: 'Show/hide geometry',
      description: 'Show or hide a named detector geometry part.',
      category: 'Geometry',
      inputSchema: {
        type: 'object',
        properties: {
          part: {
            type: 'string',
            description: 'Geometry part name',
            enumSource: 'geometryParts',
          },
          visible: { type: 'boolean' },
        },
        required: ['part', 'visible'],
        additionalProperties: false,
      },
      mutates: true,
      run: () => undefined,
    };
    c.setMode('commands');
    await c.choose(setGeometry as any);
    fixture.detectChanges();

    const select = el.querySelector<HTMLSelectElement>('select.cmdp-select');
    expect(select).not.toBeNull();
    expect(el.querySelector('input.cmdp-text')).toBeNull();
    const options = Array.from(select!.options).map((o) => o.value);
    expect(options).toEqual(['', 'Beam', 'LAr Barrel']);
  });
});

describe('parameter form Enter submission', () => {
  it('runs the command when Enter is pressed on a boolean switch', async () => {
    const { c, el, registry, fixture } = await render();
    const showAxis = {
      name: 'show-axis',
      title: 'Show axis',
      description: 'Show or hide the XYZ axis helper.',
      category: 'View',
      inputSchema: {
        type: 'object',
        properties: { show: { type: 'boolean' } },
        required: ['show'],
        additionalProperties: false,
      },
      mutates: true,
      run: () => undefined,
    };
    c.setMode('commands');
    await c.choose(showAxis as any);
    fixture.detectChanges();

    const checkbox = el.querySelector<HTMLInputElement>(
      'input.cmdp-switch-input',
    )!;
    expect(checkbox).not.toBeNull();
    checkbox.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await fixture.whenStable();

    expect(registry.execute).toHaveBeenCalledTimes(1);
    expect(registry.execute).toHaveBeenCalledWith('show-axis', { show: false });
  });

  it('runs the command when Enter is pressed on a select or text field', async () => {
    const { c, el, registry, fixture } = await render();
    const zoom = {
      name: 'zoom',
      title: 'Zoom',
      description: 'Zoom the camera in or out.',
      category: 'View',
      inputSchema: {
        type: 'object',
        properties: {
          direction: { type: 'string', enum: ['in', 'out'] },
        },
        required: ['direction'],
        additionalProperties: false,
      },
      mutates: true,
      run: () => undefined,
    };
    c.setMode('commands');
    await c.choose(zoom as any);
    c.paramValues['direction'] = 'in';
    fixture.detectChanges();

    const select = el.querySelector<HTMLSelectElement>('select.cmdp-select')!;
    select.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await fixture.whenStable();

    expect(registry.execute).toHaveBeenCalledTimes(1);
    expect(registry.execute).toHaveBeenCalledWith('zoom', { direction: 'in' });

    const setGeometry = {
      name: 'set-geometry-visibility',
      title: 'Show/hide geometry',
      description: 'Show or hide a named detector geometry part.',
      category: 'Geometry',
      inputSchema: {
        type: 'object',
        properties: {
          part: { type: 'string' },
        },
        required: ['part'],
        additionalProperties: false,
      },
      mutates: true,
      run: () => undefined,
    };
    c.openPalette();
    await c.choose(setGeometry as any);
    c.paramValues['part'] = 'Beam';
    fixture.detectChanges();

    const textInput = el.querySelector<HTMLInputElement>('input.cmdp-text')!;
    textInput.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await fixture.whenStable();

    expect(registry.execute).toHaveBeenCalledTimes(2);
    expect(registry.execute).toHaveBeenLastCalledWith(
      'set-geometry-visibility',
      { part: 'Beam' },
    );
  });

  it('submits once when the Run submit button is clicked', async () => {
    const { c, el, registry, fixture } = await render();
    const showAxis = {
      name: 'show-axis',
      title: 'Show axis',
      description: 'Show or hide the XYZ axis helper.',
      category: 'View',
      inputSchema: {
        type: 'object',
        properties: { show: { type: 'boolean' } },
        required: ['show'],
        additionalProperties: false,
      },
      mutates: true,
      run: () => undefined,
    };
    c.setMode('commands');
    await c.choose(showAxis as any);
    fixture.detectChanges();

    const runButton = el.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;
    runButton.click();
    await fixture.whenStable();

    expect(registry.execute).toHaveBeenCalledTimes(1);
    expect(registry.execute).toHaveBeenCalledWith('show-axis', { show: false });
  });

  it('does not submit the command when Enter is pressed on the Back button', async () => {
    const { c, el, registry, fixture } = await render();
    const showAxis = {
      name: 'show-axis',
      title: 'Show axis',
      description: 'Show or hide the XYZ axis helper.',
      category: 'View',
      inputSchema: {
        type: 'object',
        properties: { show: { type: 'boolean' } },
        required: ['show'],
        additionalProperties: false,
      },
      mutates: true,
      run: () => undefined,
    };
    c.setMode('commands');
    await c.choose(showAxis as any);
    fixture.detectChanges();

    const backButton = el.querySelector<HTMLButtonElement>(
      'button.cmdp-btn-ghost',
    )!;
    backButton.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await fixture.whenStable();

    expect(registry.execute).not.toHaveBeenCalled();
  });
});
