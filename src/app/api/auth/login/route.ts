import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { signAccessToken, signRefreshToken } from "@/lib/auth/jwt";
import { verifyPassword } from "@/lib/auth/passwords";
import { repository } from "@/lib/store/repository";

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Email and password are required." } },
        { status: 400 },
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check account lockout (EC-16: 5 failed attempts in 15 min)
    const isLocked = await repository.isAccountLocked(normalizedEmail);
    if (isLocked) {
      return NextResponse.json(
        {
          error: {
            code: "ACCOUNT_LOCKED",
            message: "Account temporarily locked due to multiple failed attempts. Please try again after 15 minutes.",
          },
        },
        { status: 429 },
      );
    }

    const user = await repository.findUserByEmail(normalizedEmail);
    if (!user || !user.passwordHash) {
      await repository.recordLoginAttempt(normalizedEmail, ip, false);
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Incorrect email or password." } },
        { status: 401 },
      );
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      await repository.recordLoginAttempt(normalizedEmail, ip, false);
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Incorrect email or password." } },
        { status: 401 },
      );
    }

    // Success
    await repository.recordLoginAttempt(normalizedEmail, ip, true);

    const accessToken = await signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
    });

    const refreshToken = await signRefreshToken({ userId: user.id });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        emailVerified: Boolean(user.emailVerifiedAt),
      },
      token: accessToken,
    });

    // Set secure authentication token cookie
    response.cookies.set("tathya_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 3600 * 24,
    });

    // Client display hints (server always authenticates against tathya_token)
    response.cookies.set("tathya_role", user.role, { path: "/", maxAge: 3600 * 24 });
    response.cookies.set("tathya_userId", user.id, { path: "/", maxAge: 3600 * 24 });
    response.cookies.set("tathya_email", user.email, { path: "/", maxAge: 3600 * 24 });

    response.cookies.set("tathya_refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 3600 * 24 * 14,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: { code: "LOGIN_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
