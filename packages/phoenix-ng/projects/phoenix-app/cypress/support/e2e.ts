// This file is loaded automatically before the test files.
// See https://on.cypress.io/configuration
import './commands';

if (Cypress.env('coverage')) {
  afterEach(() => {
    cy.window({ log: false }).then((window) => {
      const coverage = (window as any).__coverage__;
      expect(coverage, 'coverage from "yarn build:coverage"').to.be.an(
        'object',
      );
      cy.task('mergeCoverage', JSON.stringify(coverage), { log: false });
    });
  });
}
