import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { submitVerification, VerificationPendingError } from "@/lib/pipeline/submission";
import { randomUUID } from "node:crypto";
import { repository } from "@/lib/store/repository";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const existing = await repository.getCheck(id);

    if (!existing) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: `Check ${id} was not found.` } },
        { status: 404 },
      );
    }

    const session = await getServerSession(request);
    const userId = session.isAuthenticated ? session.userId : existing.userId;
    const sessionId = request.cookies.get("tathya_sessionId")?.value || existing.sessionId;

    // Force refresh bypassing cache (EC-14, FR-10)
    const result = await submitVerification({
      rawInput: existing.rawInput,
      inputType: existing.inputType,
      userId,
      sessionId: sessionId || "sess_" + randomUUID(),
      forceRefresh: true,
    });

    return NextResponse.json({
      data: result.check,
      recheckedFrom: id,
      isCached: false,
    });
  } catch (err) {
    if (err instanceof VerificationPendingError) {
      return NextResponse.json({ error: { code: "VERIFICATION_IN_PROGRESS", message: err.message } }, { status: 409 });
    }
    return NextResponse.json(
      { error: { code: "RECHECK_ERROR", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
