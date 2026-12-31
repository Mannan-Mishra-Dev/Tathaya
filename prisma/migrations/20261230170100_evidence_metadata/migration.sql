ALTER TABLE "EvidenceItem" ADD COLUMN "providerName" TEXT, ADD COLUMN "retrievedAt" TIMESTAMP(3);
-- Existing project fact-checker registry, without overwriting local entries.
INSERT INTO "SourceDomain" ("domain", "trustTier", "isSatire", "isBlocked", "notes", "updatedAt", "createdAt") VALUES
  ('altnews.in', 'T1', false, false, 'Indian fact-checker', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('boomlive.in', 'T1', false, false, 'Indian fact-checker', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('politifact.com', 'T1', false, false, 'US fact-checker', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('snopes.com', 'T1', false, false, 'US fact-checker', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('factcheck.org', 'T1', false, false, 'US fact-checker', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("domain") DO NOTHING;
