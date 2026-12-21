Feature: 5.5 Comment on progress

  Scenario: 5.5F1: User cannot see the field for writing comments.
    Given The user is not logged in to ThinkAction App.
    When The user opens the ThinkAction Feed page.
    Then The system displays the Feed page without the field for writing comments.

  Scenario: 5.5S1: Then comment will be published, and the progress associated with it will be displayed on the comment list page.
    Given The user is logged in to ThinkAction App and is on the Feed page.
    When The user views the progress update posted by @Tigermom on the Home page.
    And The user clicks the comment button at the bottom corner of the progress update.
    And The user enters "keep it up" in the comment field.
    And The user clicks the Post button to publish the comment.
    Then The system publishes the comment and displays the associated progress update on the comment list page.
