import {
  RecorderHost,
  SessionRecorder,
} from '../../../managers/session-manager/session-recorder';
import {
  MAX_EVENTS_PER_SESSION,
  MAX_RECORDING_DURATION_MS,
  REPLAY_PAYLOAD_MARKER,
} from '../../../managers/session-manager/session-format';

function makeHost(): {
  host: RecorderHost;
  emit: (n: string, d: any) => void;
  setSample: (s: any) => void;
} {
  const wildcardSubs = new Set<(n: string, d: any) => void>();
  let sample: any = { pos: [0, 0, 0], target: [0, 0, 0] };
  const host: RecorderHost = {
    onAny: (cb) => {
      wildcardSubs.add(cb);
      return () => wildcardSubs.delete(cb);
    },
    getStateSnapshot: () => ({ snapshot: true }),
    getCameraSample: () => sample,
  };
  return {
    host,
    emit: (name, data) => wildcardSubs.forEach((cb) => cb(name, data)),
    setSample: (s) => (sample = s),
  };
}

describe('SessionRecorder', () => {
  it('keeps the initial state as it was when the recording started', () => {
    const { host } = makeHost();
    const config = { color: '#ff0000' };
    host.getStateSnapshot = () => ({ configs: [config] });
    const rec = new SessionRecorder(host);
    rec.start();
    // The menu changes its config objects in place
    config.color = '#00ff00';

    expect(rec.stop().initialState).toEqual({
      configs: [{ color: '#ff0000' }],
    });
  });

  it('records events and returns a v1 session on stop', () => {
    const { host, emit } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start({ source: { experiment: 'test' } });
    emit('a', { x: 1 });
    emit('b', { y: 2 });
    const session = rec.stop();
    expect(session.version).toBe(1);
    expect(session.events.length).toBe(2);
    expect(session.events[0].name).toBe('a');
    expect(session.source.experiment).toBe('test');
    expect(session.initialState).toEqual({ snapshot: true });
  });

  it('throws when start is called while already recording', () => {
    const { host } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start();
    expect(() => rec.start()).toThrow();
    rec.stop();
  });

  it('returns an empty session when stop is called twice', () => {
    const { host, emit } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start();
    emit('a', {});
    rec.stop();
    const s2 = rec.stop();
    expect(s2.events.length).toBe(1);
  });

  it('ignores replay-marked payloads to prevent feedback loops', () => {
    const { host, emit } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start();
    emit('a', { [REPLAY_PAYLOAD_MARKER]: true });
    emit('b', { x: 1 });
    const session = rec.stop();
    expect(session.events.map((e) => e.name)).toEqual(['b']);
  });

  it('skips payloads that are not JSON-serializable', () => {
    const { host, emit } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start();
    const circular: any = { name: 'x' };
    circular.self = circular;
    emit('a', circular);
    emit('b', { y: 2 });
    const session = rec.stop();
    expect(session.events.map((e) => e.name)).toEqual(['b']);
  });

  it('captures camera samples and deduplicates identical positions', () => {
    jest.useFakeTimers();
    const { host } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start({ cameraSampleIntervalMs: 10 });
    jest.advanceTimersByTime(50);
    const session = rec.stop();
    expect(session.cameraSamples.length).toBe(1);
    jest.useRealTimers();
  });

  it('keeps the camera still until it moves again', () => {
    jest.useFakeTimers();
    const { host, setSample } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start({ cameraSampleIntervalMs: 100 });
    jest.advanceTimersByTime(1000);
    setSample({ pos: [10, 0, 0], target: [0, 0, 0] });
    jest.advanceTimersByTime(100);
    const session = rec.stop();
    expect(session.cameraSamples.map(({ t, pos }) => [t, pos[0]])).toEqual([
      [0, 0],
      [1000, 0],
      [1100, 10],
    ]);
    jest.useRealTimers();
  });

  it('updates duration as events arrive', () => {
    jest.useFakeTimers();
    const { host, emit } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start();
    jest.advanceTimersByTime(120);
    emit('a', { x: 1 });
    const session = rec.stop();
    expect(session.events[0].t).toBeGreaterThanOrEqual(120);
    jest.useRealTimers();
  });

  it('keeps elapsed recording time when the system clock moves backward', () => {
    const created = new Date('2026-01-01T12:00:00Z');
    jest.useFakeTimers({ now: created });
    const { host, emit, setSample } = makeHost();
    const rec = new SessionRecorder(host);
    try {
      rec.start({ cameraSampleIntervalMs: 100 });
      jest.advanceTimersByTime(100);
      emit('first', {});
      jest.setSystemTime(new Date('2026-01-01T11:59:00Z'));
      setSample({ pos: [10, 0, 0], target: [0, 0, 0] });
      jest.advanceTimersByTime(100);
      emit('second', {});

      expect(rec.duration).toBe(200);
      const session = rec.stop();
      expect(session.createdAt).toBe(created.toISOString());
      expect(session.events.map((event) => event.t)).toEqual([100, 200]);
      expect(session.cameraSamples.map((sample) => sample.t)).toEqual([
        0, 100, 200,
      ]);
    } finally {
      rec.stop();
      jest.useRealTimers();
    }
  });

  it('auto-stops when the event cap is exceeded', () => {
    const { host, emit } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start();
    for (let i = 0; i < MAX_EVENTS_PER_SESSION + 5; i++) {
      emit('e', { i });
    }
    expect(rec.isRecording).toBe(false);
    expect(rec.autoStopReason).toBe('cap-events');
    expect(rec.eventCount).toBe(MAX_EVENTS_PER_SESSION);
  });

  it('auto-stops when the duration cap is exceeded', () => {
    jest.useFakeTimers();
    const { host, emit } = makeHost();
    const rec = new SessionRecorder(host);
    rec.start();
    jest.advanceTimersByTime(MAX_RECORDING_DURATION_MS + 1000);
    emit('late', { x: 1 });
    expect(rec.isRecording).toBe(false);
    expect(rec.autoStopReason).toBe('cap-duration');
    jest.useRealTimers();
  });
});
