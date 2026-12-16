import { NextRequest, NextResponse } from "next/server";
import { getDb, verifyPassword } from "@/lib/db";
import { createSession, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const data = await request.json().catch(() => ({}));
  const username = String(data.username ?? "").trim();
  const password = String(data.password ?? "");
  const user = getDb().prepare("SELECT * FROM users WHERE username = ?").get(username) as
    | { id: number; username: string; password_hash: string; full_name: string; role: string }
    | undefined;
  if (!user || !verifyPassword(user.password_hash, password)) {
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }
  const response = NextResponse.json({ user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role } });
  response.cookies.set(SESSION_COOKIE, createSession(user.id), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE,
  });
  return response;
}
