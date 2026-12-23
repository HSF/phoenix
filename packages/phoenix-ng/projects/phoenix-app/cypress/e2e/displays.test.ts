import { countVisible } from '../support/scene';

describe('Event displays', () => {
  ['/atlas', '/lhcb', '/cms', '/trackml'].forEach((route) => {
    it(`should show the detector and an event on ${route}`, () => {
      cy.visitDisplay(route);

      cy.get('#eventDisplay canvas').should('be.visible');
      cy.scene().should((scene) => {
        expect(countVisible(scene, 'Geometries')).to.be.greaterThan(0);
        expect(countVisible(scene, 'EventData')).to.be.greaterThan(0);
      });
    });
  });

  it('should show the generated geometry on /geometry', () => {
    cy.visitDisplay('/geometry');

    // The boxes are added directly to the scene, not to a group.
    cy.scene().should((scene) => {
      const meshes = scene.children.filter((child) => child.type === 'Mesh');
      expect(meshes).to.have.length.greaterThan(100);
    });
  });

  it('should open an empty playground', () => {
    cy.visit('/playground');

    cy.get('#eventDisplay canvas').should('be.visible');
    cy.get('app-ui-menu').should('be.visible');
    cy.scene().should((scene) => {
      expect(countVisible(scene, 'Geometries')).to.equal(0);
      expect(countVisible(scene, 'EventData')).to.equal(0);
    });
  });
});
