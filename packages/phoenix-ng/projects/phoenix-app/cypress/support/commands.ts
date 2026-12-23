/// <reference types="cypress" />
import type { Scene } from 'three';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /**
       * Open an event display and wait until its loader is gone.
       * @param route Route of the event display, for example `/cms`.
       */
      visitDisplay(route: string): Chainable<void>;
      /**
       * Get the three.js scene of the current event display. It is a query, so
       * the assertions chained to it are retried until they pass.
       */
      scene(): Chainable<Scene>;
    }
  }
}

Cypress.Commands.add('visitDisplay', (route: string) => {
  cy.visit(route);
  cy.get('#eventDisplay canvas').should('be.visible');
  // Without a GPU, as on CI, the ATLAS geometry takes more than a minute.
  cy.get('.loader-wrapper', { timeout: 180000 }).should(
    'have.class',
    'load-complete',
  );
});

Cypress.Commands.addQuery('scene', () => {
  const getWindow = cy.now('window') as () => any;
  return () => getWindow()?.EventDisplay?.scene;
});
