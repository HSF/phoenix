import { defineConfig } from 'cypress';
import { collectCoverage } from './projects/phoenix-app/cypress/support/coverage';

export default defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      if (config.env['coverage']) {
        collectCoverage(on);
      }
    },
    baseUrl: 'http://localhost:4200/',
    fixturesFolder: false,
    defaultCommandTimeout: 10000,
    supportFile: './projects/phoenix-app/cypress/support/e2e.ts',
    screenshotsFolder: './projects/phoenix-app/cypress/screenshots',
    videosFolder: './projects/phoenix-app/cypress/videos',
    downloadsFolder: './projects/phoenix-app/cypress/downloads',
    specPattern: './projects/phoenix-app/cypress/e2e/**/*.test.{js,ts}',
  },
});
