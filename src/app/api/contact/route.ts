import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { ContactCategory } from "@prisma/client";
import { getServerSession } from "@/lib/auth/session";
import { repository, type StoredContactReport } from "@/lib/store/repository";

const SPAM_KEYWORDS = ["crypto", "casino", "viagra", "free money", "lottery winner", "click here fast"];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, category, reasonCode, message, checkId, website_trap } = body;

    // Honeypot bot protection: automated crawlers filling hidden fields are silently neutralized
    if (website_trap) {
      return NextResponse.json({
        success: true,
        ticketReference: `TTH-BOT-${Date.now().toString(36).toUpperCase()}`,
        message: "Your submission has been queued for verification.",
      });
    }

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: { code: "MISSING_FIELDS", message: "Name, email, and message are required." } },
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

    const validCategories: ContactCategory[] = [
      "general",
      "incorrect_verdict",
      "bug",
      "feature",
      "other",
    ];

    const cleanCategory: ContactCategory = validCategories.includes(category)
      ? category
      : "general";

    // If report is an incorrect verdict, check if checkId exists (EC-21)
    let resolvedCheckId = checkId?.trim() || null;
    if (resolvedCheckId) {
      const existingCheck = await repository.getCheck(resolvedCheckId);
      if (!existingCheck) {
        // Stale or invalid checkId: accepted per EC-21 without blocking
        resolvedCheckId = `unresolved:${resolvedCheckId}`;
      }
    }

    // Basic spam filtering (EC-22)
    const lowerMessage = message.toLowerCase();
    const spamFlagged = SPAM_KEYWORDS.some((kw) => lowerMessage.includes(kw));

    const reportId = `rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const session = await getServerSession(request);
    const userId = session.isAuthenticated ? session.userId : null;

    const report: StoredContactReport = {
      id: reportId,
      userId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      category: cleanCategory,
      reasonCode: reasonCode || null,
      message: message.trim(),
      checkId: resolvedCheckId,
      status: "open",
      spamFlagged,
      createdAt: new Date(),
    };

    await repository.createContactReport(report);

    return NextResponse.json({
      success: true,
      message:
        cleanCategory === "incorrect_verdict"
          ? "Thank you. Your report has been submitted to the audit queue for review."
          : "Thank you for reaching out. The Tathya team will review your message.",
      reportId: report.id,
      ticketReference: `TTH-${report.id.substring(4, 10).toUpperCase()}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "CONTACT_SUBMIT_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(request);
    if (!session.isAuthenticated || session.role !== "admin") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Admin privileges required." } },
        { status: 403 },
      );
    }

    const reports = await repository.listContactReports();
    return NextResponse.json({ data: reports });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "FETCH_FAILED", message: (err as Error).message } },
      { status: 500 },
    );
  }
}
