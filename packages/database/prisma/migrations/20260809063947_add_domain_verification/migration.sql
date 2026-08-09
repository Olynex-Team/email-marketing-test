-- CreateEnum
CREATE TYPE "DomainStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "DomainVerificationStatus" AS ENUM ('PENDING', 'VERIFYING', 'VERIFIED', 'FAILED');

-- CreateEnum
CREATE TYPE "DomainPurpose" AS ENUM ('SENDING', 'TRACKING', 'MAIL_FROM');

-- CreateTable
CREATE TABLE "DomainVerification" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "status" "DomainStatus" NOT NULL DEFAULT 'ACTIVE',
    "verificationStatus" "DomainVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "providerId" TEXT,
    "purposes" "DomainPurpose"[] DEFAULT ARRAY[]::"DomainPurpose"[],
    "verificationToken" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DomainVerification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DomainVerification_accountId_idx" ON "DomainVerification"("accountId");

-- CreateIndex
CREATE INDEX "DomainVerification_accountId_deletedAt_idx" ON "DomainVerification"("accountId", "deletedAt");

-- CreateIndex
CREATE INDEX "DomainVerification_accountId_status_idx" ON "DomainVerification"("accountId", "status");

-- CreateIndex
CREATE INDEX "DomainVerification_deletedAt_idx" ON "DomainVerification"("deletedAt");

-- AddForeignKey
ALTER TABLE "DomainVerification" ADD CONSTRAINT "DomainVerification_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "EmailProvider"("id") ON DELETE SET NULL ON UPDATE CASCADE;
