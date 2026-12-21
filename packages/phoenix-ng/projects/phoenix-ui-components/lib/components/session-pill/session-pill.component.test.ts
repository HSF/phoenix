/**
 * @jest-environment jsdom
 */
import { SessionPillComponent } from './session-pill.component';

/**
 * The anchor click starts the download asynchronously, so revoking the object
 * URL in the same task can cancel it before the browser has taken its own
 * reference to the blob. `saveFile` defers the revoke for exactly this reason
 * (see helpers/file.ts); this component must do the same.
 */
describe('SessionPillComponent download', () => {
  const OBJECT_URL = 'blob:phoenix/session';

  const originalCreate = (URL as any).createObjectURL;
  const originalRevoke = (URL as any).revokeObjectURL;

  let createObjectURL: jest.Mock;
  let revokeObjectURL: jest.Mock;

  beforeEach(() => {
    jest.useFakeTimers();
    createObjectURL = jest.fn().mockReturnValue(OBJECT_URL);
    revokeObjectURL = jest.fn();
    // jsdom does not implement the object URL APIs.
    (URL as any).createObjectURL = createObjectURL;
    (URL as any).revokeObjectURL = revokeObjectURL;
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    (URL as any).createObjectURL = originalCreate;
    (URL as any).revokeObjectURL = originalRevoke;
  });

  /**
   * Build a bare instance. `onDownload` only reaches the session manager for
   * the blob, so constructing through Angular DI is unnecessary.
   */
  function makeComponent(blob: Blob | null): SessionPillComponent {
    const component: SessionPillComponent = Object.create(
      SessionPillComponent.prototype,
    );
    (component as any).sessionManager = {
      getDownloadBlob: jest.fn(() => blob),
    };
    return component;
  }

  it('does not revoke the object URL synchronously', () => {
    const component = makeComponent(new Blob(['{}']));

    component.onDownload();

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    // Revoking here would cancel the download the click just started.
    expect(revokeObjectURL).not.toHaveBeenCalled();

    jest.runAllTimers();

    expect(revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);
  });

  it('does not create an object URL when there is nothing recorded', () => {
    const component = makeComponent(null);

    component.onDownload();
    jest.runAllTimers();

    expect(createObjectURL).not.toHaveBeenCalled();
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  it('does not leave the temporary anchor in the document', () => {
    const component = makeComponent(new Blob(['{}']));

    component.onDownload();
    jest.runAllTimers();

    expect(document.querySelectorAll('a[download]')).toHaveLength(0);
  });
});

describe('SessionPillComponent copy link', () => {
  const originalUrl = window.location.href;
  const originalClipboard = Object.getOwnPropertyDescriptor(
    navigator,
    'clipboard',
  );
  let writeText: jest.Mock;

  beforeEach(() => {
    jest.useFakeTimers();
    writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  afterEach(() => {
    window.history.replaceState(window.history.state, '', originalUrl);
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard);
    } else {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
    jest.useRealTimers();
  });

  function copyRecording(cached: string | null, encoded = cached) {
    const component: SessionPillComponent = Object.assign(
      Object.create(SessionPillComponent.prototype),
      {
        sessionManager: {
          getCachedSharableBase64: () => cached,
          getSharableBase64: () => Promise.resolve(encoded),
        },
        cdr: { detectChanges: jest.fn() },
      },
    );
    component.onCopyLink();
  }

  it('keeps the event options and puts a large cached replay entirely in the fragment', () => {
    const options = new URLSearchParams({
      file: 'events.json?run=42&tag=A+B',
      type: 'json',
      config: 'detector.json',
      state: '+/8=',
      hideWidgets: 'true',
      embed: 'true',
    });
    const source = `/atlas?${options}&replay=old-query#replay=old-fragment`;
    window.history.replaceState(null, '', source);
    const payload = 'AAAA'.repeat(12000) + '+/8=';

    copyRecording(payload);

    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = new URL(writeText.mock.calls[0][0]);
    expect(copied.searchParams.has('replay')).toBe(false);
    expect(copied.pathname + copied.search).toBe(`/atlas?${options}`);
    expect(new URLSearchParams(copied.hash.slice(1)).getAll('replay')).toEqual([
      payload,
    ]);
    expect(window.location.href).toBe(window.location.origin + source);
  });

  it('keeps a hash route and its event options when replacing an old replay', () => {
    window.history.replaceState(
      null,
      '',
      '/phoenix/?embed=true&replay=old#/atlas?file=events.json&type=json&replay=old#tracks',
    );

    copyRecording('+/8=');

    expect(writeText).toHaveBeenCalledWith(
      window.location.origin +
        '/phoenix/?embed=true#/atlas?file=events.json&type=json&replay=%2B%2F8%3D#tracks',
    );
  });

  it('copies a fragment link when encoding finishes after the click', async () => {
    const source = '/atlas?file=data/run%201.json&type=json';
    window.history.replaceState(null, '', source);
    copyRecording(null, '+/8=');
    expect(writeText).not.toHaveBeenCalled();

    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith(
      window.location.origin + source + '#replay=%2B%2F8%3D',
    );
  });
});
