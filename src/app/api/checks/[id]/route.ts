import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { repository } from "@/lib/store/repository";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const check = await repository.getCheck(id);

    if (!check) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: `Check ${id} was not found.` } },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: check });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "CHECK_FETCH_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(request);
    if (!session.isAuthenticated) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Authentication required to delete records." } },
        { status: 401 },
      );
    }

    const { id } = await params;
    const check = await repository.getCheck(id);
    if (!check) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: `Check ${id} was not found.` } },
        { status: 404 },
      );
    }

    // Role-based authorization & ownership check (prevents IDOR)
    const isAdmin = session.role === "admin";
    const isOwner = check.userId && check.userId === session.userId;

    if (!isAdmin && !isOwner) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You are not authorized to delete this check." } },
        { status: 403 },
      );
    }

    await repository.deleteCheck(id);
    return NextResponse.json({ success: true, message: "Check deleted successfully." });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "DELETE_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
