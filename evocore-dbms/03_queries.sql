-- EVOCORE - Phase 3: JOIN queries and verification
USE evocore;

-- 1. Students with university, branch and specialization
SELECT s.Student_ID, s.Name, u.University_Name, b.Branch_Name, sp.Specialization_Name
FROM STUDENT s
JOIN UNIVERSITY u ON s.University_ID = u.University_ID
JOIN BRANCH b ON s.Branch_ID = b.Branch_ID
JOIN SPECIALIZATION sp ON s.Specialization_ID = sp.Specialization_ID;

-- 2. Each quest with its roadmap
SELECT q.Quest_ID, q.Title AS Quest_Title, r.Title AS Roadmap_Title, q.Quest_Type
FROM QUEST q
JOIN ROADMAP r ON q.Roadmap_ID = r.Roadmap_ID;

-- 3. Questions and their answer options
SELECT qu.Quiz_ID, q.Question_ID, q.Question_Text, qo.Option_No, qo.Option_Text, qo.Is_Correct
FROM QUIZ qu
JOIN QUESTION q ON qu.Quiz_ID = q.Quiz_ID
JOIN QUESTION_OPTION qo ON q.Question_ID = qo.Question_ID
ORDER BY q.Question_ID, qo.Option_No;

-- 4. Student quest-completion details
SELECT s.Name, q.Title AS Quest_Title, qc.Completion_Status, qc.Score, qc.XP_Earned, qc.Coins_Earned
FROM QUEST_COMPLETION qc
JOIN STUDENT s ON qc.Student_ID = s.Student_ID
JOIN QUEST q ON qc.Quest_ID = q.Quest_ID;

-- 5. Leaderboard with student names
SELECT s.Name, l.`Rank`, l.Total_XP, l.Last_Updated
FROM LEADERBOARD l
JOIN STUDENT s ON l.Student_ID = s.Student_ID
ORDER BY l.`Rank`;

-- 6. Students following each roadmap
SELECT s.Name, r.Title AS Roadmap_Title
FROM STUDENT_ROADMAP sr
JOIN STUDENT s ON sr.Student_ID = s.Student_ID
JOIN ROADMAP r ON sr.Roadmap_ID = r.Roadmap_ID;

-- 7. Coding challenges with their parent quests
SELECT q.Title AS Quest_Title, c.Problem_Statement, c.Difficulty, c.XP_Value
FROM CODING_CHALLENGE c
JOIN QUEST q ON c.Quest_ID = q.Quest_ID;

-- 8. PK/FK-linked completion records
SELECT qc.Completion_ID, s.Student_ID, q.Quest_ID, qc.Completion_Status
FROM QUEST_COMPLETION qc
JOIN STUDENT s ON qc.Student_ID = s.Student_ID
JOIN QUEST q ON qc.Quest_ID = q.Quest_ID;

-- Verification
SHOW TABLES;
DESCRIBE STUDENT;
DESCRIBE QUEST_COMPLETION;
DESCRIBE QUESTION_OPTION;
SELECT * FROM STUDENT;
SELECT * FROM QUEST;
SELECT * FROM QUEST_COMPLETION;
SELECT * FROM LEADERBOARD;

-- Expected to FAIL (run one at a time for screenshots):
-- INSERT INTO UNIVERSITY VALUES (1, 'Duplicate University', 'Test');                              -- duplicate PK
-- INSERT INTO QUEST_COMPLETION VALUES (6999, 9999, 2001, 'Completed', '2026-11-13', 80, 50, 10); -- missing parent
-- INSERT INTO QUEST_COMPLETION VALUES (6003, 1001, 2001, 'Completed', '2026-11-13', 95, 50, 10); -- duplicate pair

-- Orphan completion rows (expected: 0)
SELECT COUNT(*) AS Invalid_Completion_References
FROM QUEST_COMPLETION qc
LEFT JOIN STUDENT s ON qc.Student_ID = s.Student_ID
LEFT JOIN QUEST q ON qc.Quest_ID = q.Quest_ID
WHERE s.Student_ID IS NULL OR q.Quest_ID IS NULL;
