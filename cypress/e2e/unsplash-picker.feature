Feature: 6.5 Embed Unsplash photo

  Scenario: 6.5F1: User cannot see the "Create Goals" button.
    Given The user is not logged in to ThinkAction App.
    When The user opens the ThinkAction Feed page.
    Then The system displays the Feed page without the "Create Goals" button.

  Scenario: 6.5F2: User can see notification "Please complete all form before continue"
    Given The user is logged in to ThinkAction App and is on the Feed page.
    When The user clicks the Create button.
    And The system displays the Create Goals form.
    And The user leaves one or more required fields empty in the Create Goals form.
    And The user clicks the Next button to continue creating the goal.
    Then The system displays the notification "Please complete all form before continue".

  Scenario: 6.5S1: User successfully created a goal and was redirected to the feed page.
    Given The user is logged in to ThinkAction App and is on the Feed page.
    When The user clicks the Create button and completes all required fields in the Create Goals form.
    And The system displays Unsplash photo references based on the keywords from the "Next week, I want to" field.
    And The user selects an Unsplash photo and clicks Next.
    And The system displays the image cropping interface, allowing the user to adjust the image before using it.
    And The user clicks the Post button to publish the goal.
    Then The system successfully creates the goal and redirects the user to the Feed page.
