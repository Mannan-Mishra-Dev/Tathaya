import { createHash, randomUUID } from "node:crypto";
import { submitVerification, VerificationPendingError, IdempotencyConflictError } from "@/lib/pipeline/submission";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { InvalidVerificationInputError } from "@/lib/pipeline";
import { PersistenceUnavailableError, persistenceMessage, persistenceMode, repository } from "@/lib/store/repository";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(request);
    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get("userId");
    const rawLimit = searchParams.get("limit");
    const parsedLimit = rawLimit === null ? 50 : Number(rawLimit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
      return NextResponse.json(
        { error: { code: "INVALID_LIMIT", message: "Limit must be a positive whole number." } },
        { status: 400 },
      );
    }
    const limit = Math.min(parsedLimit, 100);

    let targetUserId: string | undefined;
    let targetSessionId: string | undefined;
    let includeAll = false;

    if (session.isAuthenticated) {
      if (session.role === "admin") {
        targetUserId = requestedUserId || undefined;
        includeAll = !requestedUserId;
      } else {
        // Registered user can only query their own check history (IDOR protection)
        targetUserId = session.userId;
      }
    } else {
      // Anonymous visitor cannot query arbitrary user IDs
      if (requestedUserId) {
        return NextResponse.json(
          { error: { code: "UNAUTHORIZED", message: "Sign in required to view user check history." } },
          { status: 401 },
        );
      }
      targetUserId = undefined;
      targetSessionId = request.cookies.get("tathya_sessionId")?.value;
    }

    const cursor = searchParams.get("cursor") || undefined;
    const checks = await repository.listChecks({
      userId: targetUserId, sessionId: targetSessionId, all: includeAll, limit: limit + 1, cursor,
    });
    const hasMore = checks.length > limit;
    const data = checks.slice(0, limit);
    return NextResponse.json({ data, nextCursor: hasMore ? data[data.length - 1].id : null });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json(
        { error: { code: err.code, reason: err.reason, message: persistenceMessage(err.reason) } },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: { code: "CHECKS_FETCH_FAILED", message: "Check history could not be loaded. Please try again shortly." } },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "The request body must be valid JSON." } },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "Please provide an input claim or URL to verify." } },
      { status: 400 },
    );
  }

  const { input, inputType, forceRefresh } = body as {
    input?: unknown;
    inputType?: unknown;
    forceRefresh?: unknown;
  };

  if (typeof input !== "string" || !input.trim()) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "Please provide an input claim or URL to verify." } },
      { status: 400 },
    );
  }
  if (inputType !== undefined && inputType !== "url" && inputType !== "text") {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT_TYPE", message: "Input type must be either url or text." } },
      { status: 400 },
    );
  }

  try {
    const session = await getServerSession(request);
    const userId = session.isAuthenticated ? session.userId : null;
    const requestKey = request.headers.get("Idempotency-Key");
    if (requestKey && requestKey.length > 128) {
      return NextResponse.json({ error: { code: "INVALID_IDEMPOTENCY_KEY", message: "Idempotency key is too long." } }, { status: 400 });
    }
    const sessionId = request.cookies.get("tathya_sessionId")?.value ||
      (requestKey && requestKey.length <= 128
        ? "sess_" + createHash("sha256").update(requestKey).digest("hex")
        : "sess_" + randomUUID());

    const result = await submitVerification({
      rawInput: input,
      idempotencyKey: requestKey || undefined,
      inputType,
      userId,
      sessionId,
      forceRefresh: Boolean(forceRefresh),
    });

    const response = NextResponse.json({
      data: result.check,
      isCached: result.isCached,
      platform: result.platform,
      userMessage: result.userMessage,
      persistence: {
        mode: persistenceMode,
        durable: persistenceMode === "postgres",
      },
    });

    if (!request.cookies.has("tathya_sessionId")) {
      response.cookies.set("tathya_sessionId", sessionId, {
        httpOnly: true,
        path: "/",
        maxAge: 3600 * 24 * 30,
      });
    }

    return response;
  } catch (err) {
    if (err instanceof IdempotencyConflictError) {
      return NextResponse.json({ error: { code: "IDEMPOTENCY_CONFLICT", message: err.message } }, { status: 409 });
    }
    if (err instanceof VerificationPendingError) {
      return NextResponse.json({ error: { code: "VERIFICATION_IN_PROGRESS", message: err.message } }, { status: 409 });
    }
    if (err instanceof InvalidVerificationInputError) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: err.message } },
        { status: 400 },
      );
    }
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json(
        { error: { code: err.code, reason: err.reason, message: persistenceMessage(err.reason) } },
        { status: 503 },
      );
    }
    const diagnosticCode = typeof err === "object" && err !== null && "code" in err
      ? String((err as { code: unknown }).code)
      : "unknown";
    console.error(`[API /checks] Verification failed; error code: ${diagnosticCode}`);
    return NextResponse.json(
      { error: { code: "VERIFICATION_ERROR", message: "Verification could not be completed. Please try again shortly." } },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(request);
    if (!session.isAuthenticated) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required to perform bulk deletion." } },
        { status: 401 },
      );
    }

    const body = await request.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: { code: "INVALID_REQUEST", message: "An array of check IDs must be provided." } },
        { status: 400 },
      );
    }

    // Role-based authorization & ownership check for each ID (prevents IDOR)
    const validIdsToDelete: string[] = [];
    for (const id of ids) {
      if (typeof id !== "string") continue;
      const check = await repository.getCheck(id);
      if (!check) continue;
      if (session.role === "admin" || (check.userId && check.userId === session.userId)) {
        validIdsToDelete.push(id);
      }
    }

    if (validIdsToDelete.length === 0) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "No authorized records found to delete." } },
        { status: 403 },
      );
    }

    const deletedCount = await repository.deleteChecks(validIdsToDelete);

    return NextResponse.json({
      success: true,
      deletedCount,
      requestedCount: ids.length,
      message: `Successfully deleted ${deletedCount} record(s).`,
    });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json(
        { error: { code: err.code, message: "Checks could not be deleted because persistent storage is unavailable." } },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: { code: "BULK_DELETE_FAILED", message: "Checks could not be deleted. Please try again shortly." } },
      { status: 500 },
    );
  }
}
