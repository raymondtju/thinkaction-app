import { When, Then } from '@badeball/cypress-cucumber-preprocessor'
import { mockProgressItem, mockTigerMomPost, testState } from './common/shared-steps'

Then('The system displays the Feed page without the field for writing comments.', () => {
  cy.location('pathname').should('eq', '/login')
  cy.get('[data-cy="mention-textarea"]').should('not.exist')
})

When('The user views the progress update posted by @Tigermom on the Home page.', () => {
  testState.commentSubmitMode = 'progress'
  // On the feed page, progress stories are accessed via the post detail page.
  cy.get(`a[href="/post/${mockTigerMomPost._id}"]`).first().click()
  cy.wait('@getComments')
  cy.location('pathname').should('eq', `/post/${mockTigerMomPost._id}`)
  cy.get('[data-cy="open-progress-story-btn"]').should('be.visible')
  cy.get('[data-cy="open-progress-story-btn"] svg')
    .first()
    .should('be.visible')
    .and(($svg) => {
      const rect = $svg[0].getBoundingClientRect()
      expect(rect.width).to.be.greaterThan(0)
      expect(rect.height).to.be.greaterThan(0)
    })
})

When('The user clicks the comment button at the bottom corner of the progress update.', () => {
  cy.get('[data-cy="open-progress-story-btn"]').first().click()
  cy.get('[data-cy="progress-story-viewer"]').should('be.visible')
  cy.get('[data-cy="progress-caption"]').should('contain', mockProgressItem.caption)
})

When('The user enters "keep it up" in the comment field.', () => {
  cy.get('[data-cy="progress-story-viewer"] [data-cy="mention-textarea"]').type('keep it up')
})

Then(
  'The system publishes the comment and displays the associated progress update on the comment list page.',
  () => {
    cy.wait('@postComment').then((interception) => {
      expect(interception.request.body.progressId).to.eq(mockProgressItem._id)
      expect(interception.request.body.message).to.eq('keep it up')
    })

    cy.get('[data-cy="close-progress-viewer-btn"]').click()

    cy.contains('[data-cy="comment-item"]', 'keep it up')
      .find('[data-cy="comment-progress-badge"]')
      .should('be.visible')
      .and('contain', mockProgressItem.caption)
  }
)
