import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { repository } from "@/lib/store/repository";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(request);

    if (!session.isAuthenticated || !session.userId) {
      return NextResponse.json({
        user: null,
        role: "anonymous",
      });
    }

    const user = await repository.findUserById(session.userId);
    if (user) {
      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
        },
        role: user.role,
      });
    }

    // Fallback if user ID is present in valid token
    return NextResponse.json({
      user: {
        id: session.userId,
        email: session.user?.email || "",
        displayName: session.user?.displayName || null,
        role: session.role,
      },
      role: session.role,
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "AUTH_CHECK_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
