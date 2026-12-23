/// <reference types="cypress" />
import type { Scene } from 'three';
import { cameraPosition } from './scene';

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

/**
 * Draw one frame per second until the loader is gone. Without a GPU, as on CI,
 * drawing the geometry behind the loader takes most of the loading time.
 */
const slowDownDrawing = (win: Window) => {
  const requestFrame = win.requestAnimationFrame.bind(win);
  win.requestAnimationFrame = (callback) =>
    win.document.querySelector('.loader-wrapper.load-complete')
      ? requestFrame(callback)
      : win.setTimeout(() => requestFrame(callback), 1000);
};

Cypress.Commands.add('visitDisplay', (route: string) => {
  cy.visit(route, { onBeforeLoad: slowDownDrawing });
  cy.get('#eventDisplay canvas').should('be.visible');
  cy.get('.loader-wrapper', { timeout: 180000 }).should(
    'have.class',
    'load-complete',
  );
  // The light follows the camera from the first frame on, and the tests read
  // the camera position from it. Until then it is at its initial position.
  cy.window({ timeout: 180000 }).should((win: any) =>
    expect(cameraPosition(win.EventDisplay.scene)).not.to.deep.equal([
      0, 0, 10,
    ]),
  );
});

Cypress.Commands.addQuery('scene', () => {
  const getWindow = cy.now('window') as () => any;
  return () => getWindow()?.EventDisplay?.scene;
});
