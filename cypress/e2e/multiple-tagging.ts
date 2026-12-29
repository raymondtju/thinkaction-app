import { When, Then } from '@badeball/cypress-cucumber-preprocessor'
import {
  mockCurrentUser,
  mockDiianok,
  mockHelmiCest,
  mockTigerMomPost,
  testState
} from './common/shared-steps'

When('The user opens the comment section of a goal @tigermom', () => {
  testState.commentSubmitMode = 'comment'
  cy.get(`a[href="/post/${mockTigerMomPost._id}"]`).first().click()
  cy.wait('@getComments')
  cy.location('pathname').should('eq', `/post/${mockTigerMomPost._id}`)
})

When('The user @tigermom receives a comment from @helmi.cest', () => {
  cy.contains('[data-cy="comment-item"]', 'Awesome goal!').should('be.visible')
})

When('The user writes a reply mentioning @helmi.cest @nrainii @diianok', () => {
  cy.get('[data-cy="mention-textarea"]').type('Great job @hel')
  cy.wait('@searchUsers')
  cy.get('[data-cy="mention-dropdown"]').should('be.visible')
  cy.contains('[data-cy="mention-option"]', '@helmi.cest').click()

  cy.get('[data-cy="mention-textarea"]').type('@nra')
  cy.wait('@searchUsers')
  cy.get('[data-cy="mention-dropdown"]').should('be.visible')
  cy.contains('[data-cy="mention-option"]', '@nrainii').click()

  cy.get('[data-cy="mention-textarea"]').type('@dii')
  cy.wait('@searchUsers')
  cy.get('[data-cy="mention-dropdown"]').should('be.visible')
  cy.contains('[data-cy="mention-option"]', '@diianok').click()
})

Then(
  'The system successfully publishes the comment, and both mentioned users receive a notification and the link active',
  () => {
    cy.wait('@postComment').then((interception) => {
      expect(interception.request.body.mentions).to.deep.equal([
        'helmi.cest',
        'nrainii',
        'diianok'
      ])
      expect(interception.response?.body.data.mentions).to.deep.equal([
        mockHelmiCest._id,
        mockCurrentUser._id,
        mockDiianok._id
      ])
      expect(
        interception.response?.body.data.mentionedUsers.map((u: { _id: string; username: string }) => ({
          _id: u._id,
          username: u.username
        }))
      ).to.deep.equal([
        { _id: mockHelmiCest._id, username: 'helmi.cest' },
        { _id: mockCurrentUser._id, username: 'nrainii' },
        { _id: mockDiianok._id, username: 'diianok' }
      ])
    })

    cy.get('[data-cy="comment-item"]')
      .last()
      .within(() => {
        cy.contains('[data-cy="mention-link"]', '@helmi.cest').should(
          'have.attr',
          'href',
          `/user/${mockHelmiCest._id}`
        )
        cy.contains('[data-cy="mention-link"]', '@nrainii').should(
          'have.attr',
          'href',
          `/user/${mockCurrentUser._id}`
        )
        cy.contains('[data-cy="mention-link"]', '@diianok').should(
          'have.attr',
          'href',
          `/user/${mockDiianok._id}`
        )
      })
  }
)
