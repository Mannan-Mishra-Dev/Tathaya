import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { signAccessToken, signRefreshToken } from "@/lib/auth/jwt";
import { hashPassword } from "@/lib/auth/passwords";
import { repository, type StoredUser } from "@/lib/store/repository";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, confirmPassword, displayName } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: { code: "MISSING_FIELDS", message: "Email and password are required." } },
        { status: 400 },
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: { code: "INVALID_EMAIL", message: "Please provide a valid email address." } },
        { status: 400 },
      );
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return NextResponse.json(
        { error: { code: "PASSWORD_MISMATCH", message: "Passwords do not match." } },
        { status: 400 },
      );
    }

    // Password rule: minimum 10 characters, at least one letter and one number (TTH-AUTH-01 §3.1)
    if (password.length < 10 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      return NextResponse.json(
        {
          error: {
            code: "WEAK_PASSWORD",
            message: "Password must be at least 10 characters and contain at least one letter and one number.",
          },
        },
        { status: 400 },
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Duplicate check per TTH-AUTH-01 §3.4
    const existing = await repository.findUserByEmail(normalizedEmail);
    if (existing) {
      return NextResponse.json(
        {
          error: {
            code: "ACCOUNT_EXISTS",
            message: "An account with this email already exists — log in instead.",
            action: "/auth?tab=login",
          },
        },
        { status: 409 },
      );
    }

    const passwordHash = await hashPassword(password);
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const newUser: StoredUser = {
      id: userId,
      email: normalizedEmail,
      displayName: displayName?.trim() || normalizedEmail.split("@")[0],
      passwordHash,
      role: "registered",
      emailVerifiedAt: new Date(), // Auto-verified for active usability
      createdAt: new Date(),
    };

    await repository.createUser(newUser);

    const accessToken = await signAccessToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      displayName: newUser.displayName,
    });

    const refreshToken = await signRefreshToken({ userId: newUser.id });

    const response = NextResponse.json(
      {
        success: true,
        message: "Account created successfully.",
        user: {
          id: newUser.id,
          email: newUser.email,
          displayName: newUser.displayName,
          role: newUser.role,
        },
        token: accessToken,
      },
      { status: 201 },
    );

    // Set secure authentication token cookie
    response.cookies.set("tathya_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 3600 * 24,
    });

    // Client display hints
    response.cookies.set("tathya_role", newUser.role, { path: "/", maxAge: 3600 * 24 });
    response.cookies.set("tathya_userId", newUser.id, { path: "/", maxAge: 3600 * 24 });
    response.cookies.set("tathya_email", newUser.email, { path: "/", maxAge: 3600 * 24 });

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
      { error: { code: "REGISTRATION_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
