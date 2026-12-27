import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { TrustTier } from "@prisma/client";
import { getServerSession } from "@/lib/auth/session";
import { repository } from "@/lib/store/repository";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(request);
    if (!session.isAuthenticated || session.role !== "admin") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Administrator privileges required." } },
        { status: 403 },
      );
    }

    const sources = await repository.listSourceDomains();
    return NextResponse.json({ data: sources });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "SOURCES_FETCH_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(request);
    if (!session.isAuthenticated || session.role !== "admin") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Administrator privileges required." } },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { domain, trustTier, isSatire, isBlocked, notes } = body;

    if (!domain || !trustTier) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: "Domain and trustTier (T1, T2, T3, T4) are required." } },
        { status: 400 },
      );
    }

    const validTiers: TrustTier[] = ["T1", "T2", "T3", "T4"];
    if (!validTiers.includes(trustTier)) {
      return NextResponse.json(
        { error: { code: "INVALID_TIER", message: "Trust tier must be T1, T2, T3, or T4." } },
        { status: 400 },
      );
    }

    const saved = await repository.upsertSourceDomain({
      domain,
      trustTier,
      isSatire: Boolean(isSatire),
      isBlocked: Boolean(isBlocked),
      notes,
    });

    return NextResponse.json({ success: true, data: saved });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "SOURCE_SAVE_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
