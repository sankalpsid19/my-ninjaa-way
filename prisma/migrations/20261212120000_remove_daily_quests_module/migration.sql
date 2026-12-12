-- Remove Daily Quests module data and schema.
DELETE FROM "Module" WHERE "slug" = 'daily-quests';

DROP TABLE "UserAchievement";
DROP TABLE "QuestLog";
DROP TABLE "PlayerStats";
DROP TABLE "UserQuestProfile";
DROP TABLE "Achievement";

DROP TYPE "QuestStatus";
DROP TYPE "QuestType";
