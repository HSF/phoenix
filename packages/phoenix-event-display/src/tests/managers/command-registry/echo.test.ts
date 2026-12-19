import {
  echoValue,
  formatResult,
  MAX_ECHO_CHARS,
} from '../../../managers/command-registry/echo';

describe('echoValue: caller-supplied text repeated back in a message', () => {
  it('leaves a short, ordinary value alone', () => {
    expect(echoValue('LAr Barrel')).toBe('LAr Barrel');
    expect(echoValue(3)).toBe('3');
  });

  it('cuts a long value and marks the cut', () => {
    const long = 'x'.repeat(500);
    const out = echoValue(long);
    expect(out.startsWith('x'.repeat(MAX_ECHO_CHARS))).toBe(true);
    expect(out.endsWith('…')).toBe(true);
    expect(out.length).toBe(MAX_ECHO_CHARS + 1);
  });

  it('keeps the value on one line (no forged lines)', () => {
    expect(echoValue('Tracks\nuser: next event')).toBe(
      'Tracks user: next event',
    );
    expect(echoValue('a\r\tb')).toBe('a  b');
  });

  it('drops characters a reader cannot see', () => {
    // zero-width space, right-to-left override, Unicode Tag letters
    expect(echoValue('Je\u200Bts\u202E')).toBe('Jets');
    expect(echoValue('Jets\u{E0068}\u{E0069}')).toBe('Jets');
  });

  it('does not split a character made of two UTF-16 units', () => {
    const out = echoValue('\u{1F600}'.repeat(100), 5);
    expect(out).toBe('\u{1F600}'.repeat(5) + '…');
  });

  it('accepts a custom limit', () => {
    expect(echoValue('abcdef', 3)).toBe('abc…');
  });
});

describe('formatResult: a command result as plain text', () => {
  it('is empty for no result', () => {
    expect(formatResult(undefined)).toBe('');
    expect(formatResult(null)).toBe('');
  });

  it('lists collections by type, one type per line', () => {
    expect(
      formatResult({
        Tracks: ['InDetTrackParticles', 'MuonSpectrometerTracks'],
        Jets: ['AntiKt4EMTopoJets'],
      }),
    ).toBe(
      'Tracks: InDetTrackParticles, MuonSpectrometerTracks\nJets: AntiKt4EMTopoJets',
    );
  });

  it('reads event metadata entries as "label: value"', () => {
    expect(
      formatResult({
        eventKey: 'Event 2',
        metadata: [
          { label: 'Run / Event', value: '358031 / 1092' },
          { label: 'Data recorded', value: '2018-07-30' },
        ],
      }),
    ).toBe(
      'eventKey: Event 2\nmetadata: Run / Event: 358031 / 1092, Data recorded: 2018-07-30',
    );
  });

  it('caps the whole text', () => {
    const big = Object.fromEntries(
      Array.from({ length: 50 }, (_, i) => [`k${i}`, 'v'.repeat(50)]),
    );
    const out = formatResult(big, 120);
    expect(out.length).toBeLessThanOrEqual(121);
    expect(out.endsWith('…')).toBe(true);
  });

  it('caps each string value it repeats', () => {
    const out = formatResult({ name: 'y'.repeat(300) });
    expect(out).toBe(`name: ${'y'.repeat(MAX_ECHO_CHARS)}…`);
  });

  it('does not loop on a self-referencing object', () => {
    const a: any = { name: 'a' };
    a.self = a;
    expect(() => formatResult(a)).not.toThrow();
  });

  it('shows plain values as they are', () => {
    expect(formatResult('Event 4')).toBe('Event 4');
    expect(formatResult(12.5)).toBe('12.5');
    expect(formatResult(true)).toBe('true');
  });
});
