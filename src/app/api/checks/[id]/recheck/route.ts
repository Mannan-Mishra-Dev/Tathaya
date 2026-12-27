import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { runVerificationPipeline } from "@/lib/pipeline";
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
    const result = await runVerificationPipeline({
      rawInput: existing.rawInput,
      inputType: existing.inputType,
      userId,
      sessionId,
      forceRefresh: true,
    });

    return NextResponse.json({
      data: result.check,
      recheckedFrom: id,
      isCached: false,
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "RECHECK_ERROR", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
