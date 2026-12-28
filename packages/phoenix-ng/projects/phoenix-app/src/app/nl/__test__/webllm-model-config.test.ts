import { modelVersion, prebuiltAppConfig } from '@mlc-ai/web-llm';
import {
  DEFAULT_NL_MODEL,
  HIGH_ACCURACY_MODEL,
  NL_MODEL_LADDER,
} from '../webllm-engine';
import { WEBLLM_APP_CONFIG, buildEngineConfig } from '../webllm-model-config';

const SHA = '[0-9a-f]{40}';
const SRI_SHA384 = /^sha384-[A-Za-z0-9+/]{64}$/;

const requestable = [
  ...new Set([DEFAULT_NL_MODEL, HIGH_ACCURACY_MODEL, ...NL_MODEL_LADDER]),
];

function recordFor(id: string) {
  return WEBLLM_APP_CONFIG.model_list.find((m) => m.model_id === id);
}

function upstreamRecordFor(id: string) {
  const record = prebuiltAppConfig.model_list.find((m) => m.model_id === id);
  if (!record) throw new Error(`${id} is gone from the web-llm prebuilt list`);
  return record;
}

describe('pinned WebLLM app config', () => {
  it('has exactly one record for every model the app can request', () => {
    const ids = WEBLLM_APP_CONFIG.model_list.map((m) => m.model_id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of requestable) expect(ids).toContain(id);
  });

  it.each(requestable)(
    '%s weights come from a Hugging Face commit, never a moving branch',
    (id) => {
      const model = recordFor(id)!.model;
      expect(model).toMatch(
        new RegExp(`^https://huggingface\\.co/mlc-ai/${id}/resolve/${SHA}/$`),
      );
    },
  );

  it.each(requestable)(
    '%s wasm library comes from a GitHub commit, never a moving branch',
    (id) => {
      const lib = recordFor(id)!.model_lib;
      expect(lib).toMatch(
        new RegExp(
          '^https://raw\\.githubusercontent\\.com/mlc-ai/binary-mlc-llm-libs/' +
            `${SHA}/web-llm-models/[^/]+/base/[A-Za-z0-9._-]+\\.wasm$`,
        ),
      );
    },
  );

  it.each(requestable)(
    '%s verifies the config, the wasm and the tokenizer, and fails closed',
    (id) => {
      const integrity = recordFor(id)!.integrity;
      expect(integrity?.config).toMatch(SRI_SHA384);
      expect(integrity?.model_lib).toMatch(SRI_SHA384);
      expect(integrity?.tokenizer?.['tokenizer.json']).toMatch(SRI_SHA384);
      // 'warn' would log and carry on running an unverified wasm
      expect(integrity?.onFailure).toBe('error');
    },
  );

  it('uses a different hash for each different file', () => {
    const hashes = WEBLLM_APP_CONFIG.model_list.flatMap((m) => [
      m.integrity?.config,
      m.integrity?.model_lib,
    ]);
    expect(new Set(hashes).size).toBe(hashes.length);
  });

  describe('still matches the web-llm release it was pinned against', () => {
    it.each(requestable)('%s keeps the upstream settings', (id) => {
      const ours = recordFor(id)!;
      const upstream = upstreamRecordFor(id);
      expect(ours.vram_required_MB).toBe(upstream.vram_required_MB);
      expect(ours.low_resource_required).toBe(upstream.low_resource_required);
      expect(ours.required_features).toEqual(upstream.required_features);
      expect(ours.overrides).toEqual(upstream.overrides);
      expect(ours.model_type).toEqual(upstream.model_type);
    });

    it.each(requestable)(
      '%s points at the same repo and wasm file as upstream',
      (id) => {
        const ours = recordFor(id)!;
        const upstream = upstreamRecordFor(id);
        const repo = (url: string) =>
          url.replace(/\/resolve\/[^/]+\/?$/, '').replace(/\/$/, '');
        expect(repo(ours.model)).toBe(repo(upstream.model));
        const file = (url: string) => url.slice(url.lastIndexOf('/') + 1);
        expect(file(ours.model_lib)).toBe(file(upstream.model_lib));
        // wasm built for another web-llm release will not run on this runtime
        expect(ours.model_lib).toContain(`/web-llm-models/${modelVersion}/`);
      },
    );
  });
});

describe('buildEngineConfig', () => {
  it('hands the pinned app config to the engine', () => {
    const config = buildEngineConfig(jest.fn());
    expect(config.appConfig).toBe(WEBLLM_APP_CONFIG);
  });

  it('forwards progress reports to the app callback', () => {
    const onProgress = jest.fn();
    buildEngineConfig(onProgress).initProgressCallback?.({
      progress: 0.4,
      text: 'Fetching param cache[3/30]',
      timeElapsed: 2,
    });
    expect(onProgress).toHaveBeenCalledWith({
      progress: 0.4,
      text: 'Fetching param cache[3/30]',
    });
  });

  it('fills in zero and empty text when a report omits them', () => {
    const onProgress = jest.fn();
    buildEngineConfig(onProgress).initProgressCallback?.({} as any);
    expect(onProgress).toHaveBeenCalledWith({ progress: 0, text: '' });
  });
});
