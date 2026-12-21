# EVOCORE – DBMS Project (MySQL 8)

Gamified learning platform for college students: roadmaps, quests (quiz / coding), XP, coins, leaderboard and rewards.

**Student:** Shaurya Kanwar · **Roll No.** 2510993332 · **Section** G15

## Files

| File | Contents |
|---|---|
| `01_schema.sql` | Normalized (BCNF) tables – Phase 3 |
| `02_sample_data.sql` | Sample records |
| `03_queries.sql` | JOIN queries and constraint checks |
| `04_stored_programs.sql` | 2 cursors, 2 procedures, 2 functions, 2 triggers – Phase 4 |
| `05_demo.sql` | Calls and verification for Phase 4 |

## How to run

Run the files in order (01 → 05) in MySQL Workbench or:

```bash
mysql -u root -p < 01_schema.sql
mysql -u root -p < 02_sample_data.sql
mysql -u root -p < 04_stored_programs.sql
```

Note: `Rank` is a reserved word in MySQL 8, so the `LEADERBOARD.Rank` column is written as `` `Rank` ``.
