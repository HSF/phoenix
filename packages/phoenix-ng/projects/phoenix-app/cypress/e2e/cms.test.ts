import { cameraPosition, countVisible } from '../support/scene';

// The geometry comes from root.cern, so try again if it could not be reached.
describe('CMS', { retries: { runMode: 1 } }, () => {
  beforeEach(() => {
    cy.visitDisplay('/cms');
  });

  describe('Phoenix menu', () => {
    const menuItem = (name: string) =>
      cy
        .get('app-phoenix-menu')
        .contains('.item-name', new RegExp(`^\\s*${name}\\s*$`))
        .closest('.phoenix-menu-item');

    const expand = (name: string) =>
      menuItem(name).find('[data-testid="dropdown"]').click();

    const toggle = (name: string) =>
      menuItem(name).find('button[role="switch"]').click();

    it('should have options to save and load state', () => {
      menuItem('Phoenix Menu').find('.item-settings').click();

      menuItem('Phoenix Menu')
        .find('.item-config')
        .should('be.visible')
        .and('contain', 'Save state')
        .and('contain', 'Load state');
    });

    it('should list the collections under event data', () => {
      expand('Phoenix Menu');
      expand('Event Data');

      ['Tracks', 'Jets', 'CaloClusters', 'MuonChambers'].forEach((name) =>
        menuItem(name).should('be.visible'),
      );
    });

    [
      { name: 'Event Data', group: 'EventData', other: 'Geometries' },
      { name: 'Detector', group: 'Geometries', other: 'EventData' },
    ].forEach(({ name, group, other }) => {
      it(`should hide and show ${name}`, () => {
        expand('Phoenix Menu');

        cy.scene().then((scene) => {
          const before = countVisible(scene, group);
          const otherBefore = countVisible(scene, other);
          expect(before).to.be.greaterThan(0);

          toggle(name);
          cy.scene().should((scene) => {
            expect(countVisible(scene, group)).to.equal(0);
            expect(countVisible(scene, other)).to.equal(otherBefore);
          });

          toggle(name);
          cy.scene().should((scene) =>
            expect(countVisible(scene, group)).to.equal(before),
          );
        });
      });
    });
  });

  describe('Icon bar', () => {
    const openMenu = (component: string) => {
      cy.get(`${component} .menu-toggle`).last().click();
      return cy.get('.mat-mdc-menu-panel').should('be.visible');
    };

    const distanceFromOrigin = (scene) => Math.hypot(...cameraPosition(scene));

    it('should switch between the light and dark theme', () => {
      cy.get('html')
        .invoke('attr', 'data-theme')
        .then((theme) => {
          const other = theme === 'dark' ? 'light' : 'dark';

          cy.get('app-ui-menu app-dark-theme button').click();
          cy.get('html').should('have.attr', 'data-theme', other);

          cy.get('app-ui-menu app-dark-theme button').click();
          cy.get('html').should('have.attr', 'data-theme', theme);
        });
    });

    [
      { name: 'zoom out', index: 0, closer: false },
      { name: 'zoom in', index: 1, closer: true },
    ].forEach(({ name, index, closer }) => {
      it(`should ${name} while the button is held`, () => {
        cy.scene().then((scene) => {
          const before = distanceFromOrigin(scene);

          cy.get('app-zoom-controls app-menu-toggle')
            .eq(index)
            .trigger('mousedown', { button: 0 });
          cy.scene().should((scene) => {
            const ratio = distanceFromOrigin(scene) / before;
            if (closer) {
              expect(ratio).to.be.lessThan(0.8);
            } else {
              expect(ratio).to.be.greaterThan(1.2);
            }
          });
          cy.get('app-zoom-controls app-menu-toggle')
            .eq(index)
            .trigger('mouseup');
        });
      });
    });

    it('should clip the geometry', () => {
      openMenu('app-object-clipping');
      cy.contains('Clipping Enabled').click();
      cy.get('app-object-clipping .active-icon').should('exist');

      cy.get('.angle-input').eq(1).clear().type('90').blur();
      cy.get('.angle-input').eq(1).should('have.value', '90');
      cy.get('.slider-btn input[type="range"]')
        .eq(1)
        .should('have.value', '90');
    });

    it('should switch between the perspective and orthographic view', () => {
      const icon = (name: string) =>
        cy
          .get('app-ui-menu app-main-view-toggle use')
          .should('have.attr', 'href', `assets/icons/${name}.svg#${name}`);

      icon('orthographic');
      cy.get('app-ui-menu app-main-view-toggle button').click();
      icon('perspective');
      cy.get('app-ui-menu app-main-view-toggle button').click();
      icon('orthographic');
    });

    it('should open and close the overlay view', () => {
      cy.get('app-overlay-view button').click();
      cy.get('#overlay-canvas').should('be.visible');

      cy.get('app-overlay-view button').click();
      cy.get('#overlay-canvas').should('not.be.visible');
    });

    it('should open the object selection panel', () => {
      cy.get('app-object-selection button').click();
      cy.get('app-object-selection .active-icon').should('exist');
      cy.get('app-object-selection-overlay').should('be.visible');
    });

    it('should show what was loaded in the info panel', () => {
      openMenu('app-more-info').contains('Info Panel').click();

      cy.get('app-info-panel-overlay')
        .should('contain', 'Loaded JSON geometry: CMS Detector')
        .and('contain', 'Loaded: Event#');
    });

    it('should list the objects of a collection', () => {
      openMenu('app-more-info').contains('Collections Info').click();
      cy.get('body').type('{esc}');
      cy.get('.mat-mdc-menu-panel').should('not.exist');

      cy.get('#collection').select('Tracks_V3');
      cy.get('#collectionTable tbody tr').should('have.length.greaterThan', 0);
    });

    it('should open the import and export options', () => {
      cy.get('app-io-options button').click();

      cy.get('mat-dialog-container')
        .should('contain', 'Import and export')
        .and('contain', 'Save scene')
        .contains('button', 'Close')
        .click();
      cy.get('mat-dialog-container').should('not.exist');
    });

    ['Show Cartesian Grid', 'Show Eta Phi Grid', 'Show Axis'].forEach(
      (option) => {
        it(`should toggle "${option}"`, () => {
          openMenu('app-view-options').contains('mat-checkbox', option).click();
          cy.scene().should((scene) =>
            expect(countVisible(scene, 'gridline')).to.be.greaterThan(0),
          );

          cy.contains('mat-checkbox', option).click();
          cy.scene().should((scene) =>
            expect(countVisible(scene, 'gridline')).to.equal(0),
          );
        });
      },
    );

    [
      { view: 'Left View', position: [0, 0, -12000] },
      { view: 'Center View', position: [-500, 12000, 0] },
      { view: 'Right View', position: [0, 0, 12000] },
    ].forEach(({ view, position }) => {
      it(`should move the camera to the ${view}`, () => {
        openMenu('app-view-options').contains(view).click();

        cy.scene().should((scene) =>
          cameraPosition(scene).forEach((value, axis) =>
            expect(value).to.be.closeTo(position[axis], 50),
          ),
        );
      });
    });
  });
});
