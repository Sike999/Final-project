-- AlterTable
ALTER TABLE "sync_rooms" ADD COLUMN "invite_code" TEXT;
UPDATE "sync_rooms" SET "invite_code" = md5(random()::text || clock_timestamp()::text) WHERE "invite_code" IS NULL;
ALTER TABLE "sync_rooms" ALTER COLUMN "invite_code" SET NOT NULL;
CREATE UNIQUE INDEX "sync_rooms_invite_code_key" ON "sync_rooms"("invite_code");
