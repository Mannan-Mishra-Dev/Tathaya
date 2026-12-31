// Requires a running Tathya app and its local PostgreSQL database.
// Creates clearly identified test records and leaves them for inspection.
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import assert from "node:assert/strict";

const db = new PrismaClient();
const base = process.env.TATHYA_TEST_URL || "http://127.0.0.1:3198";
const key = randomUUID();
const claim = "Integration test " + key + ": Earth orbits the Sun.";
async function post(input, options = {}) {
  const headers = { "Content-Type": "application/json" };
  if (options.key) headers["Idempotency-Key"] = options.key;
  if (options.cookie) headers.Cookie = options.cookie;
  const response = await fetch(base + "/api/checks", {
    method: "POST", headers,
    body: JSON.stringify({ input, inputType: "text", forceRefresh: !!options.refresh }),
    signal: AbortSignal.timeout(70000),
  });
  return { status: response.status, body: await response.json(), cookie: response.headers.get("set-cookie")?.split(";")[0] };
}
try {
  const parallel = await Promise.all(Array.from({ length: 6 }, () => post(claim, { key })));
  assert(parallel.every(r => r.status === 200), "All parallel requests should succeed");
  const id = parallel[0].body.data.id;
  assert(parallel.every(r => r.body.data.id === id), "Concurrent requests must share a record");
  const cookie = parallel.find(r => r.cookie)?.cookie;
  assert(cookie, "Expected session cookie");
  assert.equal(await db.check.count({ where: { rawInput: claim } }), 1);
  const repeat = await post("  " + claim.toUpperCase().replaceAll(" ", "  ") + "  ", { cookie });
  assert.equal(repeat.body.data.id, id, "Whitespace and case should reuse the result");
  const conflict = await post(claim + " Different assertion.", { key, cookie });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.body.error.code, "IDEMPOTENCY_CONFLICT");
  const other = await post(claim, { key: randomUUID() });
  assert.equal(other.status, 200);
  assert.notEqual(other.body.data.id, id, "Separate anonymous sessions retain separate records");
  const refresh = await Promise.all([post(claim, { cookie, refresh: true }), post(claim, { cookie, refresh: true })]);
  assert(refresh.every(r => r.status === 200));
  assert.equal(refresh[0].body.data.id, refresh[1].body.data.id, "Concurrent refreshes should coalesce");
  const count = await db.check.count({ where: { rawInput: claim } });
  assert.equal(count, 3, "Expected original, separate session and explicit refresh");
  const retrieved = await fetch(base + "/api/checks/" + encodeURIComponent(id));
  assert.equal(retrieved.status, 200);
  assert.equal((await retrieved.json()).data.id, id);
  // Exercise evidence persistence inside a transaction that always rolls back.
  // This fixture is never a published verification result.
  const fixtureId = "fixture_" + randomUUID();
  const rollback = new Error("ROLLBACK_FIXTURE");
  try {
    await db.$transaction(async tx => {
      await tx.check.create({ data: {
        id: fixtureId, inputType: "text", rawInput: "Rolled-back storage fixture",
        status: "partial", providerMode: "mock",
        evidenceItems: { create: {
          sourceName: "Storage fixture", sourceDomain: "example.org",
          url: "https://example.org/fixture", trustTier: "T4",
          contentType: "article", stance: "related", summary: "Storage fixture only",
          providerName: "test-fixture", retrievedAt: new Date(),
        } },
      } });
      const row = await tx.check.findUnique({ where: { id: fixtureId }, include: { evidenceItems: true } });
      assert.equal(row.evidenceItems.length, 1);
      assert.equal(row.evidenceItems[0].providerName, "test-fixture");
      assert(row.evidenceItems[0].retrievedAt);
      throw rollback;
    });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await db.check.count({ where: { id: fixtureId } }), 0);
  // Seed a failed coordination state only, then exercise the real retry path.
  const retryKey = randomUUID();
  const retryClaim = "Integration retry " + retryKey + ": Earth orbits the Sun.";
  const session = "sess_" + createHash("sha256").update(retryKey).digest("hex");
  const normalized = retryClaim.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");
  const submissionKey = createHash("sha256")
    .update(JSON.stringify(["session:" + session, "text", normalized, false])).digest("hex");
  await db.verificationSubmission.create({
    data: { key: submissionKey, token: randomUUID(), state: "failed", expiresAt: new Date(0) },
  });
  const retried = await post(retryClaim, { key: retryKey });
  assert.equal(retried.status, 200);
  assert.equal(await db.check.count({ where: { rawInput: retryClaim } }), 1);
  console.log(JSON.stringify({ parallel: 6, sequentialReuse: true, idempotencyConflict: true, separateSessions: true, refreshCoalesced: true, records: count, retrieved: true, evidenceTransaction: true, failedJobRetried: true }));
} finally {
  await db.$disconnect();
}
