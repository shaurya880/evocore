-- EVOCORE - Phase 4: Demo calls and verification
USE evocore;

CALL sp_cursor_student_xp_report();
CALL sp_cursor_refresh_leaderboard();

SET @result = '';
CALL sp_complete_quest(1002, 2002, 85.00, @result);
SELECT @result AS Procedure_Result;
SELECT * FROM QUEST_COMPLETION WHERE Student_ID = 1002 AND Quest_ID = 2002;

SET @result = '';
CALL sp_assign_roadmap(1001, 100, @result);
SELECT @result AS Procedure_Result;
SELECT * FROM STUDENT_ROADMAP WHERE Student_ID = 1001 AND Roadmap_ID = 100;

SELECT fn_student_total_xp(1001) AS Total_XP;
SELECT Student_ID, Name, fn_student_total_xp(Student_ID) AS Total_XP FROM STUDENT;

SELECT fn_quest_completion_percentage(2001) AS Completion_Percentage;
SELECT Quest_ID, Title, fn_quest_completion_percentage(Quest_ID) AS Completion_Percentage FROM QUEST;

-- Trigger 1: invalid insert, expected to FAIL with 'Score must be between 0 and 100.'
-- INSERT INTO QUEST_COMPLETION
-- (Completion_ID, Student_ID, Quest_ID, Completion_Status, Completion_Date, Score, XP_Earned, Coins_Earned)
-- VALUES (6011, 1001, 2002, 'Completed', CURDATE(), 120.00, 80, 15);

-- Trigger 2: update a completion row, then check the leaderboard
UPDATE QUEST_COMPLETION SET Score = 92.00, XP_Earned = 50
WHERE Student_ID = 1001 AND Quest_ID = 2001;
SELECT Student_ID, Total_XP, Last_Updated FROM LEADERBOARD WHERE Student_ID = 1001;

SHOW PROCEDURE STATUS WHERE Db = DATABASE();
SHOW FUNCTION STATUS WHERE Db = DATABASE();
SHOW TRIGGERS;
