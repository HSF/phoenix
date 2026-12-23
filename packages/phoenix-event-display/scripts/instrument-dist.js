/* eslint-disable @typescript-eslint/no-require-imports, no-undef */

/**
 * Instrument the built library so that an app which uses it records the code
 * coverage in `window.__coverage__`. It changes `dist`, so run
 * `yarn tsc:build` to get back to the normal build.
 */
const { readdirSync, readFileSync, writeFileSync } = require('fs');
const { join, resolve } = require('path');
const { createInstrumenter } = require('istanbul-lib-instrument');

const dist = resolve(__dirname, '../dist');
const instrumenter = createInstrumenter({ esModules: true, compact: false });

const files = readdirSync(dist, { recursive: true })
  .filter((file) => file.endsWith('.js'))
  .map((file) => join(dist, file));

for (const file of files) {
  const code = readFileSync(file, 'utf8');
  if (code.includes('__coverage__')) {
    throw new Error(`${file} is already instrumented, run "yarn tsc:build"`);
  }
  // The source map makes the report show the TypeScript files.
  const sourceMap = JSON.parse(readFileSync(`${file}.map`, 'utf8'));
  writeFileSync(file, instrumenter.instrumentSync(code, file, sourceMap));
}

console.log(`Instrumented ${files.length} files in ${dist}`);
