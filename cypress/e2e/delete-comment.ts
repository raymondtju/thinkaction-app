import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'

const userNraini = {
  _id: 'user-nraini',
  username: 'nraini',
  fullname: 'Nraini'
}

const userTigerMom = {
  _id: 'user-tigermom',
  username: 'tigermom',
  fullname: 'Tigermom'
}

const userHelmi = {
  _id: 'user-helmi',
  username: 'helmi.cest',
  fullname: 'Helmi Cest'
}

const mockPost = {
  _id: 'post-53',
  userId: userTigerMom._id,
  userInfo: userTigerMom,
  categoryName: 'Fitness',
  name: 'Fitness',
  caption: 'My weekly running goal',
  photo: [],
  progress: [],
  likedByCurrent: false,
  likeCount: 1,
  commentCount: 2,
  type: 'weeklyGoals',
  createdDate: new Date().toISOString()
}

const helmiComment = {
  _id: 'comment-helmi',
  postId: 'post-53',
  userId: userHelmi._id,
  userInfo: [userHelmi],
  message: 'Comment from @helmi.cest',
  replyCount: 0,
  createdDate: new Date().toISOString()
}

const ownComment = {
  _id: 'comment-own',
  postId: 'post-53',
  userId: userNraini._id,
  userInfo: [userNraini],
  message: 'My own comment on @tigermom goal',
  replyCount: 0,
  createdDate: new Date().toISOString()
}

let deleteApiCalled = false

const setupDeleteCommentIntercepts = (comments: any[]) => {
  deleteApiCalled = false
  cy.intercept('GET', '**/users/history*', { statusCode: 200, body: { status: 'success', data: [] } })
  cy.intercept('GET', '**/posts?*', {
    statusCode: 200,
    body: { status: 'success', data: [mockPost], total: 1 }
  }).as('getPosts')
  cy.intercept('GET', '**/posts/post-53', {
    statusCode: 200,
    body: { status: 'success', data: mockPost }
  })
  cy.intercept('GET', '**/comments/post-53', {
    statusCode: 200,
    body: { status: 'success', data: comments }
  }).as('getComments')
  cy.intercept('DELETE', '**/comments/comment-own', (req) => {
    deleteApiCalled = true
    req.reply({ statusCode: 200, body: { status: 'success' } })
  }).as('deleteComment')
  cy.intercept('DELETE', '**/comments/comment-helmi', (req) => {
    deleteApiCalled = true
    req.reply({ statusCode: 403, body: { status: 'fail' } })
  }).as('deleteOtherComment')
}

Given('user @nraini is logged in to the Thinkaction app', () => {
  setupDeleteCommentIntercepts([helmiComment])
  cy.visit('/', {
    onBeforeLoad(win) {
      win.localStorage.setItem('token', 'test-token')
      win.localStorage.setItem('auth.user', JSON.stringify(userNraini))
    }
  })
  cy.wait('@getPosts')
})

Given('user @helmi.cest has commented on the goal of @tigermom', () => {
  setupDeleteCommentIntercepts([helmiComment])
})

When('user @nraini clicks the comment button on the goal @tigermom', () => {
  cy.get(`a[href="/post/${mockPost._id}"]`).first().click()
  cy.wait('@getComments')
})

Then('the comment list is displayed', () => {
  cy.location('pathname').should('eq', `/post/${mockPost._id}`)
  cy.get('[data-cy="comment-item"]').should('have.length.greaterThan', 0)
})

Then('the comment of @helmi.cest is displayed without the trash button', () => {
  cy.contains('[data-cy="comment-item"]', helmiComment.message)
    .should('be.visible')
    .find('[data-cy="delete-comment-btn"]')
    .should('not.exist')
})

Then('the system does not allow user @nraini to delete the comment of @helmi.cest', () => {
  cy.contains('[data-cy="comment-item"]', helmiComment.message)
    .find('[data-cy="delete-comment-btn"]')
    .should('not.exist')
  cy.wrap(null).then(() => {
    expect(deleteApiCalled).to.equal(false)
  })
})

Given('The user @nrainii is logged in to ThinkAction App.', () => {
  setupDeleteCommentIntercepts([helmiComment, ownComment])
  cy.visit('/', {
    onBeforeLoad(win) {
      win.localStorage.setItem('token', 'test-token')
      win.localStorage.setItem('auth.user', JSON.stringify(userNraini))
    }
  })
  cy.wait('@getPosts')
})

When('The user opens the comment section of @tigermom goal.', () => {
  cy.get(`a[href="/post/${mockPost._id}"]`).first().click()
  cy.wait('@getComments')
  cy.location('pathname').should('eq', `/post/${mockPost._id}`)
})

When('The user clicks the trash can icon on their comment.', () => {
  cy.contains('[data-cy="comment-item"]', ownComment.message)
    .find('[data-cy="delete-comment-btn"]')
    .as('deleteBtn')
  cy.get('@deleteBtn')
    .find('svg')
    .should('be.visible')
    .and(($svg) => {
      const rect = $svg[0].getBoundingClientRect()
      expect(rect.width).to.be.greaterThan(0)
      expect(rect.height).to.be.greaterThan(0)
    })
  cy.get('@deleteBtn').click()
  cy.get('[data-cy="delete-comment-modal"]').should('be.visible')
  cy.get('[data-cy="confirm-delete-comment-btn"]').click()
})

Then('The system removes the selected comment from the comment list.', () => {
  cy.wait('@deleteComment').its('response.statusCode').should('eq', 200)
  cy.contains('[data-cy="comment-item"]', ownComment.message).should('not.exist')
  cy.contains('[data-cy="comment-item"]', helmiComment.message).should('be.visible')
})
