-- EVOCORE - Phase 3: Sample records
USE evocore;

INSERT INTO UNIVERSITY VALUES
(1, 'Chitkara University', 'Rajpura, Punjab');

INSERT INTO BRANCH VALUES
(10, 'Computer Science and Engineering');

INSERT INTO SPECIALIZATION VALUES
(20, 'Artificial Intelligence and Machine Learning');

INSERT INTO ROADMAP VALUES
(100, 'Programming Foundations', 'A roadmap for building programming fundamentals.');

INSERT INTO STUDENT VALUES
(1001, 'Aarav Sharma', 'aarav@example.com', 2, 1, 10, 20),
(1002, 'Meera Kapoor', 'meera@example.com', 2, 1, 10, 20);

INSERT INTO QUEST VALUES
(2001, 100, 'Java Basics Quiz', 'Test basic Java concepts.', 'Quiz', 50, 10, 'Active'),
(2002, 100, 'Array Coding Challenge', 'Solve an array-based problem.', 'Coding', 80, 15, 'Active');

INSERT INTO QUIZ VALUES
(3001, 2001, 'Java Basics', 'Questions about Java fundamentals.');

INSERT INTO QUESTION VALUES
(4001, 3001, 'Which keyword creates a class in Java?', 'class');

INSERT INTO QUESTION_OPTION VALUES
(4001, 1, 'define', FALSE),
(4001, 2, 'class', TRUE),
(4001, 3, 'struct', FALSE),
(4001, 4, 'new', FALSE);

INSERT INTO CODING_CHALLENGE VALUES
(5001, 2002, 'Find the maximum element in an integer array.', 'Easy', 80);

INSERT INTO QUEST_COMPLETION VALUES
(6001, 1001, 2001, 'Completed', '2026-11-10', 90.00, 50, 10),
(6002, 1002, 2002, 'In Progress', NULL, NULL, 0, 0);

INSERT INTO LEADERBOARD VALUES
(7001, 1001, 1, 250, '2026-11-13'),
(7002, 1002, 2, 120, '2026-11-13');

INSERT INTO STUDENT_ROADMAP VALUES
(1001, 100),
(1002, 100);

INSERT INTO REWARD VALUES
(8001, 'Certificate Badge', 'A digital achievement badge.', 100, 'Available'),
(8002, 'Profile Theme', 'A theme customization reward.', 150, 'Available');
