-- Prepend manual cleanup to ensure foreign key constraint succeeds
UPDATE "AccountSettings" 
SET "trackingDomainId" = NULL 
WHERE "trackingDomainId" IS NOT NULL 
AND "trackingDomainId" NOT IN (SELECT "id" FROM "DomainVerification");

-- AddForeignKey
ALTER TABLE "AccountSettings" ADD CONSTRAINT "AccountSettings_trackingDomainId_fkey" FOREIGN KEY ("trackingDomainId") REFERENCES "DomainVerification"("id") ON DELETE SET NULL ON UPDATE CASCADE;
