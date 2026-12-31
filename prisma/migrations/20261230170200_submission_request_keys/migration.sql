CREATE TABLE "SubmissionRequestKey" (
    "key" TEXT NOT NULL,
    "submissionKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SubmissionRequestKey_pkey" PRIMARY KEY ("key")
);
