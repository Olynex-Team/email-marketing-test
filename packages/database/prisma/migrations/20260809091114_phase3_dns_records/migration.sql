-- AlterTable
ALTER TABLE "DomainVerification" ADD COLUMN     "dnsRecords" JSONB NOT NULL DEFAULT '[]';
