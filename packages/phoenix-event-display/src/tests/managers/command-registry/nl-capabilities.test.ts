import * as registryApi from '../../../managers/command-registry';
import { CommandRegistry } from '../../../managers/command-registry/command-registry';
import { registerDefaultCommands } from '../../../managers/command-registry/default-commands';
import type { CommandHost } from '../../../managers/command-registry/command-host';
import { findKnowledge } from '../../../managers/command-registry/knowledge-base';
import {
  capabilityMessage,
  keywordFallback,
  type LiveNames,
} from '../../../managers/command-registry/nl-intent';

function commands() {
  const r = new CommandRegistry({} as unknown as CommandHost);
  registerDefaultCommands(r);
  return r.list();
}

const ATLAS_LIKE: LiveNames = {
  presetViews: ['Left View', 'Center View'],
  geometryParts: ['Pixel', 'LAr Barrel'],
};
const QUESTION = 'what is a jet?';

/** The quoted commands a message tells the student to type. */
const requests = (text: string) =>
  [...text.matchAll(/"([^"]+)"/g)]
    .map((m) => m[1])
    .filter((q) => q !== QUESTION);

describe('capabilityMessage: what to try when nothing matched', () => {
  for (const [label, live] of [
    ['no live names', undefined],
    ['live names', ATLAS_LIKE],
    [
      'only a very long part name',
      { geometryParts: ['Muon Spectrometer Endcap Toroid Support Structure'] },
    ],
  ] as [string, LiveNames | undefined][]) {
    it(`${label}: short, at most 3 requests, and each one works`, () => {
      const list = commands();
      const names = new Set(list.map((c) => c.name));
      const text = capabilityMessage(list, live);
      expect(text.length).toBeLessThan(200);
      const asked = requests(text);
      expect(asked).toHaveLength(3);
      for (const q of asked) {
        expect({
          q,
          known: names.has(keywordFallback(q, live)?.command ?? ''),
        }).toEqual({ q, known: true });
      }
    });
  }

  it('offers one navigation, one view and one page-specific part request', () => {
    expect(requests(capabilityMessage(commands(), ATLAS_LIKE))).toEqual([
      'next event',
      'dark theme',
      'hide the Pixel',
    ]);
  });

  it('gives a question the tutor can answer', () => {
    expect(capabilityMessage(commands())).toContain(`"${QUESTION}"`);
    expect(findKnowledge(QUESTION)?.id).toBe('jet');
  });

  it('points at the Commands tab instead of listing command names', () => {
    const text = capabilityMessage(commands(), ATLAS_LIKE);
    expect(text).toContain('Everything else is in the Commands tab.');
    for (const c of commands()) {
      const title = (c.title ?? c.name).toLowerCase();
      if (requests(text).some((q) => q.toLowerCase().includes(title))) continue;
      expect(text.toLowerCase()).not.toContain(title);
    }
  });

  it('only offers requests for commands this page registered', () => {
    const only = commands().filter((c) => c.name === 'next-event');
    expect(requests(capabilityMessage(only))).toEqual(['next event']);
    expect(requests(capabilityMessage([]))).toEqual([]);
  });
});

describe('public API', () => {
  it('exposes formatResult but not the internal echo helpers', () => {
    expect(registryApi).toHaveProperty('formatResult');
    for (const name of ['echoValue', 'MAX_ECHO_CHARS', 'MAX_RESULT_CHARS']) {
      expect(registryApi).not.toHaveProperty(name);
    }
  });
});
