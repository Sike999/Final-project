-- AlterTable
ALTER TABLE "sync_rooms" ALTER COLUMN "current_track_id" DROP NOT NULL;
ALTER TABLE "sync_rooms" ALTER COLUMN "current_time" SET DEFAULT 0;
