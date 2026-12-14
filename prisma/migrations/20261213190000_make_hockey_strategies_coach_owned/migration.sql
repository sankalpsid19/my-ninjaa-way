ALTER TABLE "HockeyTactic" ADD COLUMN "coachId" TEXT;

UPDATE "HockeyTactic" AS tactic
SET "coachId" = player."coachId"
FROM "HockeyPlayer" AS player
WHERE tactic."playerId" = player."id";

ALTER TABLE "HockeyTactic" ALTER COLUMN "coachId" SET NOT NULL;

DROP INDEX "HockeyTactic_playerId_updatedAt_idx";

ALTER TABLE "HockeyTactic"
    DROP CONSTRAINT "HockeyTactic_playerId_fkey",
    DROP COLUMN "playerId";

CREATE INDEX "HockeyTactic_coachId_updatedAt_idx" ON "HockeyTactic"("coachId", "updatedAt");

ALTER TABLE "HockeyTactic"
    ADD CONSTRAINT "HockeyTactic_coachId_fkey"
    FOREIGN KEY ("coachId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
