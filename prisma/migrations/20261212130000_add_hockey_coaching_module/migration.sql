CREATE TABLE "HockeyPlayer" (
    "id" TEXT NOT NULL,
    "coachId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "jerseyNumber" TEXT,
    "position" TEXT,
    "team" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HockeyPlayer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HockeyTactic" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "board" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HockeyTactic_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HockeyPlayer_coachId_updatedAt_idx" ON "HockeyPlayer"("coachId", "updatedAt");
CREATE INDEX "HockeyTactic_playerId_updatedAt_idx" ON "HockeyTactic"("playerId", "updatedAt");

ALTER TABLE "HockeyPlayer"
    ADD CONSTRAINT "HockeyPlayer_coachId_fkey"
    FOREIGN KEY ("coachId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "HockeyTactic"
    ADD CONSTRAINT "HockeyTactic_playerId_fkey"
    FOREIGN KEY ("playerId") REFERENCES "HockeyPlayer"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
