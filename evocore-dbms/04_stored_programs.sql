-- EVOCORE - Phase 4: Cursors, procedures, functions and triggers (MySQL 8)
USE evocore;

-- ============ Cursor 1: Student-wise XP report ============
DELIMITER $$
CREATE PROCEDURE sp_cursor_student_xp_report()
BEGIN
  DECLARE v_done INT DEFAULT 0;
  DECLARE v_student_id INT;
  DECLARE v_student_name VARCHAR(100);
  DECLARE v_total_xp INT DEFAULT 0;
  DECLARE cur_students CURSOR FOR
    SELECT Student_ID, Name FROM STUDENT ORDER BY Student_ID;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  DROP TEMPORARY TABLE IF EXISTS tmp_student_xp_report;
  CREATE TEMPORARY TABLE tmp_student_xp_report (
    Student_ID INT,
    Student_Name VARCHAR(100),
    Total_XP INT
  );

  OPEN cur_students;
  student_loop: LOOP
    FETCH cur_students INTO v_student_id, v_student_name;
    IF v_done = 1 THEN
      LEAVE student_loop;
    END IF;
    SELECT COALESCE(SUM(XP_Earned), 0) INTO v_total_xp
    FROM QUEST_COMPLETION WHERE Student_ID = v_student_id;
    INSERT INTO tmp_student_xp_report VALUES (v_student_id, v_student_name, v_total_xp);
  END LOOP;
  CLOSE cur_students;

  SELECT Student_ID, Student_Name, Total_XP
  FROM tmp_student_xp_report
  ORDER BY Total_XP DESC, Student_ID;
END$$
DELIMITER ;

-- ============ Cursor 2: Refresh leaderboard XP ============
DELIMITER $$
CREATE PROCEDURE sp_cursor_refresh_leaderboard()
BEGIN
  DECLARE v_done INT DEFAULT 0;
  DECLARE v_student_id INT;
  DECLARE v_total_xp INT DEFAULT 0;
  DECLARE cur_leaderboard CURSOR FOR
    SELECT Student_ID FROM LEADERBOARD ORDER BY Student_ID;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  OPEN cur_leaderboard;
  leaderboard_loop: LOOP
    FETCH cur_leaderboard INTO v_student_id;
    IF v_done = 1 THEN
      LEAVE leaderboard_loop;
    END IF;
    SELECT COALESCE(SUM(XP_Earned), 0) INTO v_total_xp
    FROM QUEST_COMPLETION
    WHERE Student_ID = v_student_id AND Completion_Status = 'Completed';
    UPDATE LEADERBOARD
    SET Total_XP = v_total_xp, Last_Updated = CURDATE()
    WHERE Student_ID = v_student_id;
  END LOOP;
  CLOSE cur_leaderboard;

  SELECT Student_ID, `Rank`, Total_XP, Last_Updated
  FROM LEADERBOARD ORDER BY `Rank`;
END$$
DELIMITER ;

-- ============ Procedure 1: Complete a student quest ============
DELIMITER $$
CREATE PROCEDURE sp_complete_quest(
  IN p_student_id INT,
  IN p_quest_id INT,
  IN p_score DECIMAL(5,2),
  OUT p_result VARCHAR(200)
)
BEGIN
  DECLARE v_xp INT DEFAULT 0;
  DECLARE v_coins INT DEFAULT 0;
  DECLARE v_student_count INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_result = 'Error: quest completion was not saved.';
  END;

  START TRANSACTION;

  SELECT COUNT(*) INTO v_student_count FROM STUDENT WHERE Student_ID = p_student_id;
  IF v_student_count = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student does not exist.';
  END IF;

  IF p_score IS NULL OR p_score < 0 OR p_score > 100 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Score must be between 0 and 100.';
  END IF;

  SELECT XP_Value, Coin_Value INTO v_xp, v_coins
  FROM QUEST WHERE Quest_ID = p_quest_id;

  INSERT INTO QUEST_COMPLETION
    (Completion_ID, Student_ID, Quest_ID, Completion_Status,
     Completion_Date, Score, XP_Earned, Coins_Earned)
  VALUES
    ((SELECT COALESCE(MAX_ID, 0) + 1
      FROM (SELECT MAX(Completion_ID) AS MAX_ID FROM QUEST_COMPLETION) AS ids),
     p_student_id, p_quest_id, 'Completed', CURDATE(), p_score, v_xp, v_coins)
  ON DUPLICATE KEY UPDATE
    Completion_Status = 'Completed',
    Completion_Date = CURDATE(),
    Score = p_score,
    XP_Earned = v_xp,
    Coins_Earned = v_coins;

  UPDATE LEADERBOARD
  SET Total_XP = (
        SELECT COALESCE(SUM(XP_Earned), 0) FROM QUEST_COMPLETION
        WHERE Student_ID = p_student_id AND Completion_Status = 'Completed'),
      Last_Updated = CURDATE()
  WHERE Student_ID = p_student_id;

  COMMIT;
  SET p_result = 'Success: quest completion saved.';
END$$
DELIMITER ;

-- ============ Procedure 2: Assign roadmap to student ============
DELIMITER $$
CREATE PROCEDURE sp_assign_roadmap(
  IN p_student_id INT,
  IN p_roadmap_id INT,
  OUT p_result VARCHAR(200)
)
BEGIN
  DECLARE v_count INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET p_result = 'Error: roadmap assignment failed.';
  END;

  SELECT COUNT(*) INTO v_count FROM STUDENT WHERE Student_ID = p_student_id;
  IF v_count = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student does not exist.';
  END IF;

  SELECT COUNT(*) INTO v_count FROM ROADMAP WHERE Roadmap_ID = p_roadmap_id;
  IF v_count = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Roadmap does not exist.';
  END IF;

  INSERT IGNORE INTO STUDENT_ROADMAP(Student_ID, Roadmap_ID)
  VALUES (p_student_id, p_roadmap_id);

  IF ROW_COUNT() = 0 THEN
    SET p_result = 'Student is already assigned to this roadmap.';
  ELSE
    SET p_result = 'Roadmap assigned successfully.';
  END IF;
END$$
DELIMITER ;

-- ============ Function 1: Student total XP ============
DELIMITER $$
CREATE FUNCTION fn_student_total_xp(p_student_id INT)
RETURNS INT
READS SQL DATA
BEGIN
  DECLARE v_total_xp INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION RETURN NULL;

  SELECT COALESCE(SUM(XP_Earned), 0) INTO v_total_xp
  FROM QUEST_COMPLETION
  WHERE Student_ID = p_student_id AND Completion_Status = 'Completed';

  RETURN v_total_xp;
END$$
DELIMITER ;

-- ============ Function 2: Quest completion percentage ============
DELIMITER $$
CREATE FUNCTION fn_quest_completion_percentage(p_quest_id INT)
RETURNS DECIMAL(5,2)
READS SQL DATA
BEGIN
  DECLARE v_total_students INT DEFAULT 0;
  DECLARE v_completed_students INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION RETURN NULL;

  SELECT COUNT(*) INTO v_total_students FROM STUDENT;
  SELECT COUNT(*) INTO v_completed_students
  FROM QUEST_COMPLETION
  WHERE Quest_ID = p_quest_id AND Completion_Status = 'Completed';

  IF v_total_students = 0 THEN
    RETURN 0.00;
  END IF;
  RETURN ROUND((v_completed_students / v_total_students) * 100, 2);
END$$
DELIMITER ;

-- ============ Trigger 1: Validate completion before insert ============
DELIMITER $$
CREATE TRIGGER trg_validate_quest_completion
BEFORE INSERT ON QUEST_COMPLETION
FOR EACH ROW
BEGIN
  DECLARE v_quest_xp INT DEFAULT 0;
  DECLARE v_quest_coins INT DEFAULT 0;
  DECLARE v_found INT DEFAULT 1;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_found = 0;

  IF NEW.Score IS NOT NULL AND (NEW.Score < 0 OR NEW.Score > 100) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Score must be between 0 and 100.';
  END IF;

  IF NEW.XP_Earned < 0 OR NEW.Coins_Earned < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'XP and coins cannot be negative.';
  END IF;

  SELECT XP_Value, Coin_Value INTO v_quest_xp, v_quest_coins
  FROM QUEST WHERE Quest_ID = NEW.Quest_ID;

  IF v_found = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Quest does not exist.';
  END IF;

  IF NEW.XP_Earned > v_quest_xp OR NEW.Coins_Earned > v_quest_coins THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Awarded XP or coins cannot exceed quest values.';
  END IF;

  IF NEW.Completion_Status = 'Completed' AND NEW.Completion_Date IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Completed quest must have a completion date.';
  END IF;
END$$
DELIMITER ;

-- ============ Trigger 2: Sync leaderboard after completion update ============
DELIMITER $$
CREATE TRIGGER trg_sync_leaderboard_after_completion_update
AFTER UPDATE ON QUEST_COMPLETION
FOR EACH ROW
BEGIN
  UPDATE LEADERBOARD
  SET Total_XP = (
        SELECT COALESCE(SUM(XP_Earned), 0) FROM QUEST_COMPLETION
        WHERE Student_ID = NEW.Student_ID AND Completion_Status = 'Completed'),
      Last_Updated = CURDATE()
  WHERE Student_ID = NEW.Student_ID;

  IF OLD.Student_ID <> NEW.Student_ID THEN
    UPDATE LEADERBOARD
    SET Total_XP = (
          SELECT COALESCE(SUM(XP_Earned), 0) FROM QUEST_COMPLETION
          WHERE Student_ID = OLD.Student_ID AND Completion_Status = 'Completed'),
        Last_Updated = CURDATE()
    WHERE Student_ID = OLD.Student_ID;
  END IF;
END$$
DELIMITER ;
