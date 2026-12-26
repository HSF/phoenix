import type { AppConfig, MLCEngineConfig } from '@mlc-ai/web-llm';
import type { NlProgress } from 'phoenix-ui-components';

/**
 * Pinned model files for the in-browser natural-language model (#942).
 *
 * web-llm's own list points at the moving `main` branch of each Hugging Face
 * repo and of the wasm repo. These records use fixed commits instead, so the
 * files cannot change under a deployed page, and add SRI hashes (checked by
 * web-llm before the file is used) for the files that web-llm can verify:
 * mlc-chat-config.json, the wasm library (the only code that runs), and the
 * tokenizer.
 *
 * web-llm 0.2.84 has no integrity option for the weight shards or for
 * tensor-cache.json, so those are pinned to the commit but not hashed.
 *
 * To update: pick new commits, download the three small files per model and
 * recompute each hash with `openssl dgst -sha384 -binary FILE | openssl
 * base64 -A`. The wasm directory must match web-llm's `modelVersion`.
 */
const WASM_BASE =
  'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/' +
  '025bcaf3780fa8254f5e5efd3bfea0a5397248f4/web-llm-models/v0_2_84/base/';

/** Settings shared by the three models, copied from web-llm's own list. */
const SHARED = {
  low_resource_required: true,
  overrides: { context_window_size: 4096 },
};

export const WEBLLM_APP_CONFIG: AppConfig = {
  model_list: [
    {
      model:
        'https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC/' +
        'resolve/9bd564b064631febf14deadcac492efb761d60c3/',
      model_id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
      model_lib: WASM_BASE + 'Qwen2-1.5B-Instruct-q4f16_1_cs1k-webgpu.wasm',
      vram_required_MB: 1629.75,
      ...SHARED,
      integrity: {
        config:
          'sha384-edTpAfxnd5O5jvlUbExraVs/Bmqwpni3s8wpFZMcNPSG+5O9sr1ltJJG9zQaM/Vb',
        model_lib:
          'sha384-FBvWNtRNIYDNCzQgX2mqvP9zNj49hM0VsGivHw5Jl+LESLn5cnajYCei4ahrC3PI',
        tokenizer: {
          'tokenizer.json':
            'sha384-l5K5CpBtbywB5lTHysuesWqCadOP0PqIM5CaLYNPn2xpBA30Q5pAgRo4L1K2EjDM',
        },
        onFailure: 'error',
      },
    },
    {
      model:
        'https://huggingface.co/mlc-ai/Llama-3.2-1B-Instruct-q4f16_1-MLC/' +
        'resolve/2a37b0a5ecb622d51ddc2fac74de0b95872affd7/',
      model_id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',
      model_lib: WASM_BASE + 'Llama-3.2-1B-Instruct-q4f16_1_cs1k-webgpu.wasm',
      vram_required_MB: 879.04,
      ...SHARED,
      integrity: {
        config:
          'sha384-RN2V8k67JIRDdrH9vtCtkvN/JiHCMMuBJtBI4N9ticMlgKut1GTcwr1gTss2CwAq',
        model_lib:
          'sha384-FE6OHNOa5UQUu6yX424k+GnvFPJO/1zJDsaMcCP9hrWmaTrEXqnmq3hPfbUl+EoA',
        tokenizer: {
          'tokenizer.json':
            'sha384-sxzCFhkPOhbSR/sAOzWzL3771LPW0nWbKJM29ceyLk4XhoD9ThF5KzdsD0E+eN5N',
        },
        onFailure: 'error',
      },
    },
    {
      model:
        'https://huggingface.co/mlc-ai/Qwen2.5-3B-Instruct-q4f16_1-MLC/' +
        'resolve/7690aaaa46df36b1be0fe93b9c9abac0497eff6c/',
      model_id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC',
      model_lib: WASM_BASE + 'Qwen2.5-3B-Instruct-q4f16_1_cs1k-webgpu.wasm',
      vram_required_MB: 2504.76,
      ...SHARED,
      integrity: {
        config:
          'sha384-I4+GSG1j5gwJBwOrkgGafimu+DA22OUWTLcCEg6Yx35ofY27su4rkYpUgl/tR0It',
        model_lib:
          'sha384-y8Wm27dNHemQp1TCUevpWYJvpZ9nQREi6HTFAAfMxIyNWPNmsXcQMqSYo5NAEeOD',
        tokenizer: {
          'tokenizer.json':
            'sha384-l5K5CpBtbywB5lTHysuesWqCadOP0PqIM5CaLYNPn2xpBA30Q5pAgRo4L1K2EjDM',
        },
        onFailure: 'error',
      },
    },
  ],
};

/**
 * Engine options for web-llm: the pinned model list and a progress callback
 * that reports to the palette. The list reaches the worker through web-llm's
 * own setAppConfig message, so it is used for the actual downloads.
 * @param onProgress Receives download and load progress.
 * @returns The options to pass as the third argument of CreateWebWorkerMLCEngine.
 */
export function buildEngineConfig(
  onProgress: (p: NlProgress) => void,
): MLCEngineConfig {
  return {
    appConfig: WEBLLM_APP_CONFIG,
    initProgressCallback: (report: { progress?: number; text?: string }) =>
      onProgress({
        progress: report?.progress ?? 0,
        text: report?.text ?? '',
      }),
  };
}
