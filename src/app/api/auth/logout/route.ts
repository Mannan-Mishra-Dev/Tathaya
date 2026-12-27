import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ success: true, message: "Logged out successfully." });

  response.cookies.delete("tathya_token");
  response.cookies.delete("tathya_role");
  response.cookies.delete("tathya_userId");
  response.cookies.delete("tathya_email");
  response.cookies.delete("tathya_refresh_token");

  return response;
}
