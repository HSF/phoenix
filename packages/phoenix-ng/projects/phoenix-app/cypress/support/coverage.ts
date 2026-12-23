import { resolve } from 'path';
import { createCoverageMap } from 'istanbul-lib-coverage';
import { createContext } from 'istanbul-lib-report';
import { createSourceMapStore } from 'istanbul-lib-source-maps';
import { create } from 'istanbul-reports';

/** The library whose coverage is measured. */
const LIBRARY = resolve('../phoenix-event-display');

/**
 * Merge the coverage of all tests, and write the report after the last one.
 * @param on Function to register a Cypress event.
 */
export function collectCoverage(on: Cypress.PluginEvents) {
  const coverageMap = createCoverageMap();

  on('task', {
    // A string, because Cypress is slow to pass such a large object.
    mergeCoverage(coverage: string) {
      coverageMap.merge(JSON.parse(coverage));
      return null;
    },
  });

  on('after:run', async () => {
    const context = createContext({
      dir: resolve(LIBRARY, 'coverage-e2e'),
      coverageMap: await createSourceMapStore().transformCoverage(coverageMap),
    });
    create('lcovonly', { projectRoot: LIBRARY }).execute(context);
    create('html').execute(context);
    create('text-summary').execute(context);
  });
}
