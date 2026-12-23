describe('Share link', () => {
  beforeEach(() => {
    cy.visitDisplay('/lhcb');
    cy.get('app-share-link button').click();
    // The dialog focuses this button once it is open, which would interrupt typing.
    cy.contains('mat-dialog-container button', 'Close').should('be.focused');
  });

  [
    { type: 'JiveXML', value: 'jivexml' },
    { type: 'JSON', value: 'json' },
  ].forEach(({ type, value }) => {
    it(`should generate a link and an embed code for ${type}`, () => {
      const link = `${Cypress.config().baseUrl}lhcb`;
      const query = `file=test_path&type=${value}&config=test_config`;

      cy.get('#eventDataFile').type('test_path');
      cy.get('#eventDataType').select(type).should('have.value', value);
      cy.get('#configuration').type('test_config');

      cy.get('.share-box').eq(0).should('contain', `${link}?${query}`);
      cy.get('.share-box')
        .eq(1)
        .should(
          'contain',
          `<iframe src="${link}?${query}&embed=true"></iframe>`.replace(
            /&/g,
            '&amp;',
          ),
        );
    });
  });
});
