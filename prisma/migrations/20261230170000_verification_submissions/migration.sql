CREATE TABLE "VerificationSubmission" (
    "key" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "checkId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VerificationSubmission_pkey" PRIMARY KEY ("key")
);
CREATE UNIQUE INDEX "VerificationSubmission_checkId_key" ON "VerificationSubmission"("checkId");
CREATE INDEX "VerificationSubmission_expiresAt_idx" ON "VerificationSubmission"("expiresAt");
ALTER TABLE "VerificationSubmission" ADD CONSTRAINT "VerificationSubmission_checkId_fkey" FOREIGN KEY ("checkId") REFERENCES "Check"("id") ON DELETE SET NULL ON UPDATE CASCADE;
