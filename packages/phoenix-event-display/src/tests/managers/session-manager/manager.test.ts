import * as codec from '../../../managers/session-manager/session-codec';
import {
  SessionManager,
  SessionManagerHost,
} from '../../../managers/session-manager/session-manager';
import {
  MAX_RECORDING_DURATION_MS,
  SessionV1,
} from '../../../managers/session-manager/session-format';

function makeHost() {
  const emits: Array<{ n: string; d: any }> = [];
  const host: SessionManagerHost = {
    onAny: () => () => {},
    getStateSnapshot: () => ({}),
    getCameraSample: () => null,
    emit: (n, d) => emits.push({ n, d }),
    applyStateSnapshot: () => {},
    applyCamera: () => {},
  };
  return { host, emits };
}

function sessionJson(): string {
  const s: SessionV1 = {
    version: 1,
    createdAt: '2026-06-06T00:00:00.000Z',
    duration: 500,
    source: { experiment: 'atlas' },
    initialState: {},
    events: [{ t: 100, name: 'particle-tagged', payload: { uuid: 'a' } }],
    cameraSamples: [],
  };
  return JSON.stringify(s);
}

describe('SessionManager pending (click-to-play) flow', () => {
  it('keeps the latest share link when an older recording encodes last', async () => {
    const sm = new SessionManager(makeHost().host);
    let finishFirst: (value: string) => void;
    const first = new Promise<string>((resolve) => {
      finishFirst = resolve;
    });
    const encode = jest
      .spyOn(codec, 'encodeSessionToBase64')
      .mockReturnValueOnce(first)
      .mockResolvedValueOnce('new');
    try {
      sm.startRecording();
      sm.stopRecording();
      sm.startRecording();
      sm.stopRecording();
      await Promise.resolve();
      expect(sm.getCachedSharableBase64()).toBe('new');
      finishFirst!('old');
      await first;
      expect(sm.getCachedSharableBase64()).toBe('new');
    } finally {
      encode.mockRestore();
      sm.cleanup();
    }
  });

  it('prepareFromJsonText stages a pending session WITHOUT emitting events', () => {
    const { host, emits } = makeHost();
    const sm = new SessionManager(host);
    sm.prepareFromJsonText(sessionJson(), 'example.com');

    const state = sm.state.value;
    expect(state?.kind).toBe('pending');
    if (state?.kind === 'pending') {
      expect(state.sourceLabel).toBe('example.com');
      expect(state.session.events.length).toBe(1);
    }
    // Critical: nothing replayed on the bus until the user confirms.
    expect(emits.length).toBe(0);
  });

  it('keeps the published state in sync when seeking while paused or to the end', () => {
    const sm = new SessionManager(makeHost().host);
    sm.loadFromJsonText(sessionJson());
    sm.seek(250);
    expect(sm.state.value).toMatchObject({ kind: 'paused', currentTime: 250 });
    sm.play();
    sm.seek(500);
    expect(sm.state.value?.kind).toBe('finished');
    sm.seek(100);
    expect(sm.state.value).toMatchObject({ kind: 'paused', currentTime: 100 });
    sm.cleanup();
  });

  it('playPending starts playback and re-emits the recorded event', () => {
    const { host, emits } = makeHost();
    const sm = new SessionManager(host);
    sm.prepareFromJsonText(sessionJson(), 'example.com');
    sm.playPending();

    expect(['playing', 'finished']).toContain(sm.state.value?.kind);
    // Drive past the event timestamp via a seek to flush the emission.
    sm.seek(500);
    expect(emits.map((e) => e.n)).toContain('particle-tagged');
  });

  it('playPending is a no-op when there is no pending session', () => {
    const { host, emits } = makeHost();
    const sm = new SessionManager(host);
    sm.playPending();
    expect(sm.state.value?.kind).toBe('idle');
    expect(emits.length).toBe(0);
  });

  it('stopPlayback discards a pending session back to idle without playing', () => {
    const { host, emits } = makeHost();
    const sm = new SessionManager(host);
    sm.prepareFromJsonText(sessionJson(), 'example.com');
    sm.stopPlayback();
    expect(sm.state.value?.kind).toBe('idle');
    sm.playPending(); // must not resurrect the dismissed session
    expect(emits.length).toBe(0);
    expect(sm.state.value?.kind).toBe('idle');
  });

  it('rejects malformed JSON and surfaces an error state', () => {
    const { host } = makeHost();
    const sm = new SessionManager(host);
    expect(() => sm.prepareFromJsonText('{not json', 'example.com')).toThrow();
    expect(sm.state.value?.kind).toBe('error');
  });

  it('loadFromJsonText sets state to paused when playback is not started', () => {
    const { host } = makeHost();
    const sm = new SessionManager(host);
    sm.loadFromJsonText(sessionJson());

    expect(sm.state.value?.kind).toBe('paused');
    expect(sm.isPlaying).toBe(false);
  });
});

describe('SessionManager recording cap', () => {
  let sm: SessionManager;
  let emitOnBus: (name: string, data: any) => void;

  beforeEach(() => {
    jest.useFakeTimers();
    const { host } = makeHost();
    host.onAny = (callback) => {
      emitOnBus = callback;
      return () => {};
    };
    // The camera never rests, so every sample is kept
    host.getCameraSample = () => ({
      pos: [performance.now(), 0, 0],
      target: [0, 0, 0],
    });
    sm = new SessionManager(host);
    sm.startRecording();
    emitOnBus('particle-tagged', { uuid: 'a' });
  });

  afterEach(() => {
    sm.cleanup();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('offers the recorded session when an event arrives after the cap', () => {
    jest
      .spyOn(performance, 'now')
      .mockReturnValue(MAX_RECORDING_DURATION_MS + 1);
    emitOnBus('late', {});

    const state = sm.state.value;
    expect(state?.kind).toBe('recorded');
    if (state?.kind === 'recorded') {
      expect(state.session.events.map((e) => e.name)).toEqual([
        'particle-tagged',
      ]);
    }
  });

  it('stops at the duration cap without any further event', () => {
    jest.advanceTimersByTime(MAX_RECORDING_DURATION_MS + 1000);

    expect(sm.isRecording).toBe(false);
    expect(sm.state.value?.kind).toBe('recorded');
  });

  it('records a session that can be loaded again when stopped after the cap', () => {
    jest
      .spyOn(performance, 'now')
      .mockReturnValue(MAX_RECORDING_DURATION_MS + 1);
    const session = sm.stopRecording();

    expect(() =>
      sm.prepareFromJsonText(JSON.stringify(session), 'test'),
    ).not.toThrow();
  });
});
