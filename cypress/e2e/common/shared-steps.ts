import { Given, When, Then, Before } from '@badeball/cypress-cucumber-preprocessor'

export const mockCurrentUser = {
  _id: 'user-nrainii',
  username: 'nrainii',
  fullname: 'Nrainii',
  categoryResolution: [
    { _id: 'cat-1', name: 'Health', resolution: 'Run 5k every week' }
  ]
}

export const mockTigerMom = {
  _id: 'user-tigermom',
  username: 'tigermom',
  fullname: 'Tigermom'
}

export const mockHelmiCest = {
  _id: 'user-helmi',
  username: 'helmi.cest',
  fullname: 'Helmi Cest'
}

export const mockDiianok = {
  _id: 'user-diianok',
  username: 'diianok',
  fullname: 'Diianok'
}

export const mockProgressItem = {
  _id: 'prog-101',
  caption: 'Completed week 1 running 5km',
  photo: ['https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400'],
  createdDate: new Date().toISOString()
}

export const mockTigerMomPost = {
  _id: 'post-tigermom',
  userId: mockTigerMom._id,
  userInfo: mockTigerMom,
  categoryName: 'Fitness',
  name: 'Fitness',
  caption: 'Run 5km every week',
  photo: [],
  progress: [mockProgressItem],
  likedByCurrent: false,
  likeCount: 1,
  commentCount: 1,
  type: 'weeklyGoals',
  createdDate: new Date().toISOString()
}

export const testState: {
  comments: any[]
  commentSubmitMode: 'comment' | 'progress'
} = {
  comments: [],
  commentSubmitMode: 'comment'
}

Before(() => {
  testState.comments = []
  testState.commentSubmitMode = 'comment'
})

Given('The user is not logged in to ThinkAction App.', () => {
  cy.intercept('GET', '**/users/history*', {
    statusCode: 401,
    body: { status: 'fail', message: 'Unauthorized' }
  }).as('authCheckUnauthenticated')
  cy.clearLocalStorage()
})

When('The user opens the ThinkAction Feed page.', () => {
  cy.visit('/')
  cy.wait('@authCheckUnauthenticated')
})

Then('The system displays the Feed page without the "Create Goals" button.', () => {
  cy.location('pathname').should('eq', '/login')
  cy.contains('Create Goals').should('not.exist')
})

Given('The user is logged in to ThinkAction App and is on the Feed page.', () => {
  testState.comments = [
    {
      _id: 'comment-helmi-1',
      postId: mockTigerMomPost._id,
      userId: mockHelmiCest._id,
      userInfo: [mockHelmiCest],
      message: 'Awesome goal!',
      mentions: [],
      mentionedUsers: [],
      replyCount: 0,
      createdDate: new Date().toISOString()
    }
  ]

  cy.intercept('GET', '**/users/history*', {
    statusCode: 200,
    body: { status: 'success', data: [] }
  })

  cy.intercept('GET', `**/users/${mockCurrentUser._id}`, {
    statusCode: 200,
    body: { status: 'success', data: mockCurrentUser }
  })

  cy.intercept('GET', '**/posts?*', {
    statusCode: 200,
    body: { status: 'success', data: [mockTigerMomPost], total: 1 }
  }).as('getFeedPosts')

  cy.intercept('GET', `**/posts/${mockTigerMomPost._id}`, {
    statusCode: 200,
    body: { status: 'success', data: mockTigerMomPost }
  }).as('getPost')

  cy.intercept('GET', `**/comments/${mockTigerMomPost._id}`, (req) => {
    req.reply({
      statusCode: 200,
      body: { status: 'success', data: testState.comments }
    })
  }).as('getComments')

  cy.intercept('GET', '**/users/search*', (req) => {
    const q = String(req.query.username ?? '').toLowerCase()
    const allUsers = [mockHelmiCest, mockCurrentUser, mockDiianok]
    const matched = allUsers.filter((u) => u.username.toLowerCase().includes(q))
    req.reply({
      statusCode: 200,
      body: { status: 'success', data: matched }
    })
  }).as('searchUsers')

  cy.intercept('POST', '**/comments', (req) => {
    const isProgress = Boolean(req.body.progressId)
    const mentionLookup = [mockHelmiCest, mockCurrentUser, mockDiianok]
    const mentionedUsers = Array.isArray(req.body.mentions)
      ? req.body.mentions
          .map((username: string) =>
            mentionLookup.find(
              (u) => u.username.toLowerCase() === String(username).toLowerCase()
            )
          )
          .filter((u): u is (typeof mentionLookup)[number] => Boolean(u))
          .map((u) => ({
            _id: u._id,
            username: u.username,
            fullname: u.fullname
          }))
      : []
    const mentions = mentionedUsers.map((u) => u._id)

    const newComment = {
      _id: isProgress ? 'comment-prog-1' : 'comment-tagged-1',
      postId: req.body.postId ?? mockTigerMomPost._id,
      userId: mockCurrentUser._id,
      userInfo: [mockCurrentUser],
      message: req.body.message,
      mentions,
      mentionedUsers,
      ...(isProgress
        ? { progressId: req.body.progressId, progressInfo: mockProgressItem }
        : {}),
      replyCount: 0,
      createdDate: new Date().toISOString()
    }
    testState.comments = [...testState.comments, newComment]
    req.reply({
      statusCode: 200,
      body: { status: 'success', data: newComment }
    })
  }).as('postComment')

  cy.visit('/', {
    onBeforeLoad(win) {
      win.localStorage.setItem('token', 'test-token')
      win.localStorage.setItem('auth.user', JSON.stringify(mockCurrentUser))
    }
  })

  cy.wait('@getFeedPosts')
  cy.location('pathname').should('eq', '/')
})

When('The user clicks the Post button to publish the comment.', () => {
  if (testState.commentSubmitMode === 'progress') {
    cy.get('[data-cy="progress-comment-submit-btn"]').click()
  } else {
    cy.get('[data-cy="submit-comment-btn"]').click()
  }
})
