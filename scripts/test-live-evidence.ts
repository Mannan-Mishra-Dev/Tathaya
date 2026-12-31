import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
// Explicitly opt in to sending this public example to Crossref.
process.env.CROSSREF_EVIDENCE_ENABLED = "true";
async function main() {
  const { runVerificationPipeline } = await import("../src/lib/pipeline");
  const { repository } = await import("../src/lib/store/repository");
  const { prisma } = await import("../src/lib/db/prisma");
  try {
    const result = await runVerificationPipeline({
      rawInput: "The DNA double helix structure was described in 1953.",
      forceRefresh: true,
    });
    const stored = await repository.getCheck(result.check.id);
    if (!stored) throw new Error("Check was not retrieved from PostgreSQL");
    console.log(JSON.stringify({
      id: stored.id, status: stored.status, band: stored.band,
      providers: stored.retrievalDetails?.providers,
      persistedEvidence: stored.evidenceItems.map(e => ({ provider: e.providerName, url: e.url, stance: e.stance })),
    }, null, 2));
    if (!stored.evidenceItems.length) process.exitCode = 1;
  } finally { await prisma?.$disconnect(); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Integration test failed"); process.exitCode = 1; });
