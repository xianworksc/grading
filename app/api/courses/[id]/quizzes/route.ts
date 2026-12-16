import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorized } from "@/lib/api";
type Context = { params: Promise<{ id: string }> };
export async function POST(request: NextRequest, context: Context) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const { id } = await context.params; const courseId = Number(id); const data = await request.json().catch(() => ({}));
  const title = String(data.title ?? "").trim(); const quizDate = String(data.date ?? "").trim(); const quantity = Number(data.quantity);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(quizDate) && !Number.isNaN(Date.parse(`${quizDate}T00:00:00`));
  if (!title || !validDate || !Number.isFinite(quantity) || quantity <= 0) return NextResponse.json({ error: "Enter a title, valid date, and positive score quantity." }, { status: 400 });
  const db = getDb(); if (!db.prepare("SELECT id FROM courses WHERE id=?").get(courseId)) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  const result = db.prepare("INSERT INTO quizzes(course_id,title,quiz_date,quantity) VALUES(?,?,?,?)").run(courseId,title,quizDate,quantity);
  return NextResponse.json({ quiz: db.prepare("SELECT * FROM quizzes WHERE id=?").get(Number(result.lastInsertRowid)) }, { status: 201 });
}
