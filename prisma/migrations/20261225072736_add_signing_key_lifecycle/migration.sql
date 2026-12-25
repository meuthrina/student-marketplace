-- CreateEnum
CREATE TYPE "SigningKeyStatus" AS ENUM ('ACTIVE', 'DEACTIVATED', 'REVOKED');

-- AlterTable
ALTER TABLE "signing_key_records" ADD COLUMN     "deactivated_at" TIMESTAMP(3),
ADD COLUMN     "fingerprint_sha256" VARCHAR(64) NOT NULL DEFAULT '',
ADD COLUMN     "revocation_reason" VARCHAR(500),
ADD COLUMN     "revoked_since" TIMESTAMP(3),
ADD COLUMN     "status" "SigningKeyStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateIndex
CREATE INDEX "signing_key_records_status_idx" ON "signing_key_records"("status");
