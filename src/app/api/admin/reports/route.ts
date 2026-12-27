import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { ContactReportStatus } from "@prisma/client";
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

    const reports = await repository.listContactReports();
    return NextResponse.json({ data: reports });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "REPORTS_FETCH_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(request);
    if (!session.isAuthenticated || session.role !== "admin") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Administrator privileges required." } },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: "Report ID and status are required." } },
        { status: 400 },
      );
    }

    const validStatuses: ContactReportStatus[] = ["open", "in_review", "resolved", "dismissed"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: { code: "INVALID_STATUS", message: "Invalid status value." } },
        { status: 400 },
      );
    }

    const updated = await repository.updateContactReportStatus(id, status);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "REPORT_UPDATE_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
