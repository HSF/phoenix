/**
 * @jest-environment jsdom
 */
import { LoadingManager } from '../../managers/loading-manager';
import { ScriptLoader } from '../../loaders/script-loader';

describe('ScriptLoader', () => {
  let scriptLoader: ScriptLoader;

  beforeEach(() => {
    scriptLoader = new ScriptLoader();
  });

  afterEach(() => {
    scriptLoader = undefined;
    document.head.innerHTML = '';
    jest.restoreAllMocks();
  });

  it('should create an instance', () => {
    expect(scriptLoader).toBeTruthy();
  });

  it('should load a script dynamically from a URL', () => {
    const scriptURL = 'abc';
    const scriptFor = 'test';
    const parentElement = document.getElementsByTagName('head')[0];

    jest.spyOn(parentElement, 'appendChild');

    const promise = ScriptLoader.loadScript(
      scriptURL,
      scriptFor,
      parentElement,
    );

    expect(parentElement.appendChild).toHaveBeenCalled();

    expect(document.scripts.length).toBe(1);
    expect(document.scripts[0].src).toBe('http://localhost/' + scriptURL);
  });

  it('should resolve and mark data-loaded when script loads', async () => {
    const scriptURL = 'load-ok.js';
    const promise = ScriptLoader.loadScript(scriptURL);

    const script = document.querySelector<HTMLScriptElement>(
      `script[src="${scriptURL}"]`,
    );
    script.dispatchEvent(new Event('load'));

    await expect(promise).resolves.toBeUndefined();
    expect(script.getAttribute('data-loaded')).toBe('true');
  });

  it('should resolve immediately when script is already loaded', async () => {
    const scriptURL = 'already-loaded.js';
    const existing = document.createElement('script');
    existing.src = scriptURL;
    existing.dataset.loaded = 'true';
    document.head.appendChild(existing);

    await expect(ScriptLoader.loadScript(scriptURL)).resolves.toBeUndefined();
    expect(document.querySelectorAll(`script[src="${scriptURL}"]`).length).toBe(
      1,
    );
  });

  it('should wait for existing pending script load event', async () => {
    const scriptURL = 'pending.js';
    const first = ScriptLoader.loadScript(scriptURL);
    const second = ScriptLoader.loadScript(scriptURL);

    const script = document.querySelector<HTMLScriptElement>(
      `script[src="${scriptURL}"]`,
    );
    script.dispatchEvent(new Event('load'));

    await expect(Promise.all([first, second])).resolves.toEqual([
      undefined,
      undefined,
    ]);
    expect(document.querySelectorAll(`script[src="${scriptURL}"]`).length).toBe(
      1,
    );
  });

  it('should reject and log error when script fails to load', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const scriptURL = 'fail.js';
    const promise = ScriptLoader.loadScript(scriptURL);

    const script = document.querySelector<HTMLScriptElement>(
      `script[src="${scriptURL}"]`,
    );
    script.onerror(new Event('error'));

    await expect(promise).rejects.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
  });

  it('creates a fresh script when retrying after an error', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const first = ScriptLoader.loadScript('retry.js');
    const failed = document.querySelector('script[src="retry.js"]')!;
    failed.dispatchEvent(new Event('error'));
    await expect(first).rejects.toBeUndefined();

    const retry = ScriptLoader.loadScript('retry.js');
    const replacement = document.querySelector('script[src="retry.js"]')!;
    expect(replacement).not.toBe(failed);
    replacement.dispatchEvent(new Event('load'));
    await expect(retry).resolves.toBeUndefined();
  });

  it('should reject duplicate pending caller when script fails to load', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const scriptURL = 'pending-fail.js';
    const first = ScriptLoader.loadScript(scriptURL);
    const second = ScriptLoader.loadScript(scriptURL);

    const script = document.querySelector<HTMLScriptElement>(
      `script[src="${scriptURL}"]`,
    );
    script.dispatchEvent(new Event('error'));

    await expect(first).rejects.toBeUndefined();
    await expect(second).rejects.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
  });
});
