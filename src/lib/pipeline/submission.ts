import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { runVerificationPipeline, type RunCheckInput, type RunCheckResponse } from "@/lib/pipeline";
import { checkCreateData, PersistenceUnavailableError, repository, type StoredCheck } from "@/lib/store/repository";

export class IdempotencyConflictError extends Error {
  constructor() {
    super("This idempotency key was already used for a different claim.");
    this.name = "IdempotencyConflictError";
  }
}

export class VerificationPendingError extends Error {
  constructor() {
    super("This claim is already being processed. Please retry shortly.");
    this.name = "VerificationPendingError";
  }
}

// Preserve punctuation and numbers. URLs retain case because paths can be case-sensitive.
export function submissionIdentity(input: RunCheckInput): string {
  const raw = input.rawInput.normalize("NFKC").trim().replace(/\s+/g, " ");
  const type = input.inputType === "url" || /^https?:\/\//i.test(raw) ? "url" : "text";
  const normalized = type === "url" ? raw : raw.toLocaleLowerCase("en-US");
  const scope = input.userId ? "user:" + input.userId : "session:" + (input.sessionId ?? "");
  if (!input.userId && !input.sessionId) throw new Error("A submission scope is required.");
  return createHash("sha256")
    .update(JSON.stringify([scope, type, normalized, Boolean(input.forceRefresh)]))
    .digest("hex");
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const isUniqueConflict = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "P2002";

export async function submitVerification(input: RunCheckInput & { idempotencyKey?: string }): Promise<RunCheckResponse> {
  // The existing test-only memory repository has no PostgreSQL constraints.
  if (!prisma) return runVerificationPipeline(input);
  const db = prisma;
  const key = submissionIdentity(input);
  const token = randomUUID();
  const lease = () => new Date(Date.now() + 120_000);
  const dbError = (error: unknown) => new PersistenceUnavailableError("coordinate verification", error);
  if (input.idempotencyKey) {
    const scope = input.userId ? "user:" + input.userId : "session:" + input.sessionId;
    const requestKey = createHash("sha256").update(JSON.stringify([scope, input.idempotencyKey])).digest("hex");
    try {
      await db.submissionRequestKey.create({ data: { key: requestKey, submissionKey: key } });
    } catch (error) {
      if (!isUniqueConflict(error)) throw dbError(error);
      let existing;
      try { existing = await db.submissionRequestKey.findUnique({ where: { key: requestKey } }); }
      catch (error) { throw dbError(error); }
      if (!existing || existing.submissionKey !== key) throw new IdempotencyConflictError();
    }
  }
  let owned = false;
  try {
    await db.verificationSubmission.create({
      data: { key, token, state: "processing", expiresAt: lease() },
    });
    owned = true;
  } catch (error) {
    if (!isUniqueConflict(error)) throw dbError(error);
  }

  const deadline = Date.now() + 18_000;
  while (!owned) {
    let job;
    try {
      job = await db.verificationSubmission.findUnique({ where: { key } });
    } catch (error) { throw dbError(error); }
    if (!job) throw new VerificationPendingError();
    const now = new Date();
    if (job.state === "complete" && job.checkId && job.expiresAt > now) {
      const check = await repository.getCheck(job.checkId);
      if (check) return { check, isCached: true };
    }
    if (job.state === "failed" || job.expiresAt <= now || (job.state === "complete" && !job.checkId)) {
      try {
        const acquired = await db.verificationSubmission.updateMany({
          where: { key, token: job.token, state: job.state },
          data: { token, state: "processing", expiresAt: lease(), checkId: null },
        });
        owned = acquired.count === 1;
      } catch (error) { throw dbError(error); }
      if (owned) break;
    }
    if (Date.now() >= deadline) throw new VerificationPendingError();
    await sleep(200);
  }

  const persistCheck = async (check: StoredCheck): Promise<StoredCheck> => {
    try {
      await db.$transaction(async (tx) => {
        await tx.check.create({ data: checkCreateData(check) });
        const updated = await tx.verificationSubmission.updateMany({
          where: { key, token, state: "processing" },
          data: {
            state: "complete", checkId: check.id,
            expiresAt: new Date(Date.now() + (check.status === "complete" ? 3_600_000 : 60_000)),
          },
        });
        if (updated.count !== 1) throw new VerificationPendingError();
      });
      return check;
    } catch (error) {
      if (error instanceof VerificationPendingError) throw error;
      throw dbError(error);
    }
  };
  try {
    return await runVerificationPipeline({ ...input, persistCheck });
  } catch (error) {
    // A stale worker cannot change a newer owner's state.
    try {
      await db.verificationSubmission.updateMany({
        where: { key, token, state: "processing" },
        data: { state: "failed", expiresAt: new Date() },
      });
    } catch { /* Preserve the original error. The lease permits later recovery. */ }
    throw error;
  }
}
