describe('Index page', () => {
  const routes = [
    'playground',
    'geometry',
    'atlas',
    'atlas-masterclass',
    'lhcb',
    'cms',
    'trackml',
  ];

  beforeEach(() => {
    cy.visit('/');
  });

  it('should show a card for each demo', () => {
    cy.get('.card').should('have.length', routes.length);
    cy.get('.card a').each((link, index) => {
      expect(link.attr('href')).to.equal(`/${routes[index]}`);
    });
  });

  routes.forEach((route) => {
    it(`should navigate to ${route}`, () => {
      cy.get(`.card a[href="/${route}"]`).click();
      cy.url().should('eq', `${Cypress.config().baseUrl}${route}`);
      cy.get('#eventDisplay canvas').should('exist');
    });
  });

  it('should fit a phone screen', () => {
    cy.viewport(320, 480);
    cy.get('.card').first().should('be.visible');
    cy.document().should((document) => {
      const page = document.documentElement;
      expect(page.scrollWidth).to.be.at.most(page.clientWidth);
    });
  });
});
