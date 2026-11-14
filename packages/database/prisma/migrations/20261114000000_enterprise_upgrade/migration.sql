-- Enterprise deliverability, tracking, double opt-in, compliance, and warmup migration
-- Fully idempotent using IF NOT EXISTS / safe ALTER COLUMN guards.

-- Add SENT value to TrackingEventType enum
ALTER TYPE "TrackingEventType" ADD VALUE IF NOT EXISTS 'SENT';

-- DomainVerification: persist SPF, DMARC, and Custom MAIL FROM status
ALTER TABLE "DomainVerification"
  ADD COLUMN IF NOT EXISTS "spfStatus" TEXT,
  ADD COLUMN IF NOT EXISTS "dmarcStatus" TEXT,
  ADD COLUMN IF NOT EXISTS "mailFromDomain" TEXT,
  ADD COLUMN IF NOT EXISTS "mailFromStatus" TEXT;

-- TrackingToken: support transactional emails without a Contact record
ALTER TABLE "TrackingToken"
  ADD COLUMN IF NOT EXISTS "transactionalEmailId" TEXT;
ALTER TABLE "TrackingToken"
  ALTER COLUMN "contactId" DROP NOT NULL;
CREATE INDEX IF NOT EXISTS "TrackingToken_transactionalEmailId_idx" ON "TrackingToken"("transactionalEmailId");

-- TrackingEvent: correlate events back to transactional emails
ALTER TABLE "TrackingEvent"
  ADD COLUMN IF NOT EXISTS "transactionalEmailId" TEXT;
CREATE INDEX IF NOT EXISTS "TrackingEvent_transactionalEmailId_idx" ON "TrackingEvent"("transactionalEmailId");

-- Template & CampaignContent & Campaign: plain text parts + A/B & throttling metadata
ALTER TABLE "Template"
  ADD COLUMN IF NOT EXISTS "textContent" TEXT;

ALTER TABLE "Campaign"
  ADD COLUMN IF NOT EXISTS "abTestConfig" JSONB,
  ADD COLUMN IF NOT EXISTS "throttleConfig" JSONB;

ALTER TABLE "CampaignContent"
  ADD COLUMN IF NOT EXISTS "textContent" TEXT;

-- Contact: custom fields, consent metadata, engagement tracking, double opt-in token
ALTER TABLE "Contact"
  ADD COLUMN IF NOT EXISTS "customFields" JSONB,
  ADD COLUMN IF NOT EXISTS "consentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "consentIp" TEXT,
  ADD COLUMN IF NOT EXISTS "consentSource" TEXT,
  ADD COLUMN IF NOT EXISTS "lastEngagedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "confirmationToken" TEXT;

CREATE INDEX IF NOT EXISTS "Contact_confirmationToken_idx" ON "Contact"("confirmationToken");
CREATE INDEX IF NOT EXISTS "Contact_accountId_lastEngagedAt_idx" ON "Contact"("accountId", "lastEngagedAt");

-- Form: double opt-in, branding, and embed settings
ALTER TABLE "Form"
  ADD COLUMN IF NOT EXISTS "branding" JSONB,
  ADD COLUMN IF NOT EXISTS "embedSettings" JSONB,
  ADD COLUMN IF NOT EXISTS "doubleOptIn" BOOLEAN NOT NULL DEFAULT false;

-- AccountSettings: warmup caps and deliverability auto-pause thresholds
ALTER TABLE "AccountSettings"
  ADD COLUMN IF NOT EXISTS "warmupEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "dailySendLimit" INTEGER,
  ADD COLUMN IF NOT EXISTS "bounceRatePauseThreshold" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
  ADD COLUMN IF NOT EXISTS "complaintRatePauseThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0.1;

-- Backfill idempotent tables/indexes previously created outside migrations
CREATE INDEX IF NOT EXISTS "TransactionalEmail_status_createdAt_idx"
  ON "TransactionalEmail"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "TransactionalEmailPayload" (
    "id" TEXT NOT NULL,
    "transactionalEmailId" TEXT NOT NULL,
    "html" TEXT NOT NULL,
    "replyTo" TEXT,
    "previewText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransactionalEmailPayload_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "TransactionalEmailPayload_transactionalEmailId_key"
  ON "TransactionalEmailPayload"("transactionalEmailId");
CREATE INDEX IF NOT EXISTS "TransactionalEmailPayload_transactionalEmailId_idx"
  ON "TransactionalEmailPayload"("transactionalEmailId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = '"TransactionalEmailPayload"'::regclass AND contype = 'f'
  ) THEN
    ALTER TABLE "TransactionalEmailPayload"
      ADD CONSTRAINT "TransactionalEmailPayload_transactionalEmailId_fkey"
      FOREIGN KEY ("transactionalEmailId") REFERENCES "TransactionalEmail"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "TransactionalEmailUsage" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "emailsUsed" INTEGER NOT NULL DEFAULT 0,
    "emailLimit" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransactionalEmailUsage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "TransactionalEmailUsage_accountId_idx"
  ON "TransactionalEmailUsage"("accountId");
CREATE UNIQUE INDEX IF NOT EXISTS "TransactionalEmailUsage_accountId_periodStart_key"
  ON "TransactionalEmailUsage"("accountId", "periodStart");
