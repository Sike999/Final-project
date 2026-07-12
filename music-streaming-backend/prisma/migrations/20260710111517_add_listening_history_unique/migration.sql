-- AlterTable
ALTER TABLE "listening_history" ADD CONSTRAINT "listening_history_user_id_track_id_key" UNIQUE ("user_id", "track_id");
