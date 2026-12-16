import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorized } from "@/lib/api";

export async function GET() {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const courses = getDb().prepare(`
    SELECT c.*, COUNT(DISTINCT cs.student_id) student_count, COUNT(DISTINCT q.id) quiz_count
    FROM courses c LEFT JOIN course_students cs ON cs.course_id=c.id
    LEFT JOIN quizzes q ON q.course_id=c.id GROUP BY c.id ORDER BY c.name
  `).all();
  return NextResponse.json({ courses });
}
export async function POST(request: NextRequest) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const data = await request.json().catch(() => ({}));
  const name = String(data.name ?? "").trim(); const code = String(data.code ?? "").trim().toUpperCase();
  if (!name || !code) return NextResponse.json({ error: "Course name and course code are required." }, { status: 400 });
  try {
    const result = getDb().prepare("INSERT INTO courses(name,code,description) VALUES(?,?,?)").run(name, code, String(data.description ?? "").trim());
    return NextResponse.json({ course: getDb().prepare("SELECT * FROM courses WHERE id=?").get(Number(result.lastInsertRowid)) }, { status: 201 });
  } catch { return NextResponse.json({ error: "That course code already exists." }, { status: 409 }); }
}
