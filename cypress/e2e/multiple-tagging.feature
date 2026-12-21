Feature: 5.4 Multiple tagging

  Scenario: 5.4F1: User cannot see the "Create Goals" button.
    Given The user is not logged in to ThinkAction App.
    When The user opens the ThinkAction Feed page.
    Then The system displays the Feed page without the "Create Goals" button.

  Scenario: 5.4S1: The comment is successfully posted, and the mentioned user receives a notification.
    Given The user is logged in to ThinkAction App and is on the Feed page.
    When The user opens the comment section of a goal @tigermom
    And The user @tigermom receives a comment from @helmi.cest
    And The user writes a reply mentioning @helmi.cest @nrainii @diianok
    And The user clicks the Post button to publish the comment.
    Then The system successfully publishes the comment, and both mentioned users receive a notification and the link active
