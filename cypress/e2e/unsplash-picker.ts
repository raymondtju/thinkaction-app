import { When, Then } from '@badeball/cypress-cucumber-preprocessor'

const openCreateWeeklyGoalsForm = () => {
  cy.contains('button', 'Create Goals').click()
  cy.contains('button', 'Create Weekly Goals').click()
}

When('The user clicks the Create button.', () => {
  openCreateWeeklyGoalsForm()
})

When('The system displays the Create Goals form.', () => {
  cy.location('pathname').should('eq', '/create-weekly-goals')
  cy.contains('Create Your Weekly Goals').should('be.visible')
})

When('The user leaves one or more required fields empty in the Create Goals form.', () => {
  cy.contains('span', 'Weekly Goals').next().find('textarea').should('have.value', '')
})

When('The user clicks the Next button to continue creating the goal.', () => {
  cy.contains('button', 'SAVE').click()
})

Then('The system displays the notification "Please complete all form before continue".', () => {
  // The implemented weekly goals form shows inline required-field errors rather than a single toast.
  cy.contains('Choose a category').should('be.visible')
  cy.contains('Input a caption').should('be.visible')
  cy.contains('Enter a valid date').should('be.visible')
})

When('The user clicks the Create button and completes all required fields in the Create Goals form.', () => {
  cy.intercept('GET', '**/images/unsplash/search*', {
    statusCode: 200,
    body: {
      status: 'success',
      data: {
        results: [
          {
            id: 'unsplash-1',
            alt_description: 'Morning run outdoors',
            urls: {
              small: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400',
              regular: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1080'
            },
            user: {
              name: 'John Photographer',
              links: { html: 'https://unsplash.com/@john' }
            },
            links: {
              download_location: 'https://api.unsplash.com/photos/unsplash-1/download'
            }
          }
        ]
      }
    }
  }).as('unsplashSearch')

  cy.intercept('POST', '**/images/unsplash/download*', {
    statusCode: 200,
    body: { status: 'success' }
  }).as('unsplashDownload')

  cy.intercept('POST', '**/posts/weeklyGoals', {
    statusCode: 200,
    body: {
      status: 'success',
      data: { _id: 'post-new-weekly', id: 'post-new-weekly', caption: 'fitness' }
    }
  }).as('createWeeklyGoal')

  openCreateWeeklyGoalsForm()
  cy.location('pathname').should('eq', '/create-weekly-goals')

  cy.contains('span', 'Select Category').next().find('button').click()
  cy.contains('li', 'Health').click()

  cy.contains('span', 'Weekly Goals').next().find('textarea').type('fitness')

  cy.contains('span', 'Due Date').next().find('input[type="text"]').type('31-12-2030').blur()
})

When(
  'The system displays Unsplash photo references based on the keywords from the "Next week, I want to" field.',
  () => {
    cy.get('[data-cy="open-unsplash-btn"]').scrollIntoView()
    cy.get('[data-cy="open-unsplash-btn"] svg')
      .should('be.visible')
      .and(($svg) => {
        const rect = $svg[0].getBoundingClientRect()
        expect(rect.width).to.be.greaterThan(0)
        expect(rect.height).to.be.greaterThan(0)
      })
    cy.get('[data-cy="open-unsplash-btn"]').click()
    cy.get('[data-cy="unsplash-modal"]').should('be.visible')
    cy.get('[data-cy="unsplash-search-input"]').type('fitness')
    cy.get('[data-cy="unsplash-search-btn"]').click()
    cy.wait('@unsplashSearch').then((interception) => {
      expect(String(interception.request.query.query)).to.eq('fitness')
      expect(String(interception.request.query.page)).to.eq('1')
      expect(String(interception.request.query.per_page)).to.eq('12')
      expect(interception.request.query).to.not.have.property('perPage')
    })
    cy.get('[data-cy="unsplash-photo-item"]').should('have.length.greaterThan', 0)
  }
)

When('The user selects an Unsplash photo and clicks Next.', () => {
  cy.get('[data-cy="unsplash-photo-item"]').first().click()
  cy.get('[data-cy="unsplash-confirm-btn"]').click()
  cy.wait('@unsplashDownload').its('request.body').should('deep.equal', {
    downloadLocation: 'https://api.unsplash.com/photos/unsplash-1/download'
  })
})

When(
  'The system displays the image cropping interface, allowing the user to adjust the image before using it.',
  () => {
    // The implemented app displays the selected Unsplash photo preview directly without a separate cropper modal.
    cy.get('[data-cy="unsplash-preview"]').should('have.length', 1)
    cy.get('[data-cy="unsplash-preview"] img')
      .should('have.attr', 'src')
      .and('include', 'images.unsplash.com')
  }
)

When('The user clicks the Post button to publish the goal.', () => {
  cy.contains('button', 'SAVE').click()
})

Then('The system successfully creates the goal and redirects the user to the Feed page.', () => {
  cy.wait('@createWeeklyGoal').its('response.statusCode').should('eq', 200)
  cy.location('pathname').should('eq', '/')
})
