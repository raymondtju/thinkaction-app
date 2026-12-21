Feature: 5.3 Delete comment

  Scenario: 5.3F1: User cannot see the "Create Goals" button.
    Given The user is not logged in to ThinkAction App.
    When The user opens the ThinkAction Feed page.
    Then The system displays the Feed page without the "Create Goals" button.

  Scenario: 5.3F2: The User can't see "Trash Button"
    Given user @nraini is logged in to the Thinkaction app
    And user @helmi.cest has commented on the goal of @tigermom
    When user @nraini clicks the comment button on the goal @tigermom
    Then the comment list is displayed
    And the comment of @helmi.cest is displayed without the trash button
    And the system does not allow user @nraini to delete the comment of @helmi.cest

  Scenario: 5.3S1: Then the comment will be removed from the comment list
    Given The user @nrainii is logged in to ThinkAction App.
    When The user opens the comment section of @tigermom goal.
    And The user clicks the trash can icon on their comment.
    Then The system removes the selected comment from the comment list.
