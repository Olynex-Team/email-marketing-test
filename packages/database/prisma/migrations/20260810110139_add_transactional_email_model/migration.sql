-- CreateTable
CREATE TABLE "TransactionalEmail" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "senderIdentityId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "from" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "providerMessageId" TEXT,
    "error" TEXT,
    "trackOpens" BOOLEAN NOT NULL DEFAULT false,
    "trackClicks" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransactionalEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TransactionalEmail_messageId_key" ON "TransactionalEmail"("messageId");

-- CreateIndex
CREATE INDEX "TransactionalEmail_accountId_idx" ON "TransactionalEmail"("accountId");

-- CreateIndex
CREATE INDEX "TransactionalEmail_messageId_idx" ON "TransactionalEmail"("messageId");

-- CreateIndex
CREATE INDEX "TransactionalEmail_status_idx" ON "TransactionalEmail"("status");
