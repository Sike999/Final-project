-- AlterTable
ALTER TABLE "users" ADD COLUMN "last_played_track_id" INTEGER;
ALTER TABLE "users" ADD COLUMN "last_played_progress" INTEGER NOT NULL DEFAULT 0;
