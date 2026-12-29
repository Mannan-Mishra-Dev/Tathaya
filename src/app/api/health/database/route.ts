import { NextResponse } from "next/server";
import { checkDatabase } from "@/lib/db/health";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const result = await checkDatabase();
  return NextResponse.json(
    result.connected
      ? { status: "connected", database: "available" }
      : { status: "disconnected", database: "unavailable", reason: result.reason },
    { status: result.connected ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
