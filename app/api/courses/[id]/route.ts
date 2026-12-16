import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorized } from "@/lib/api";
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: NextRequest, context: Context) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const { id } = await context.params; const courseId = Number(id); const db = getDb();
  const course = db.prepare("SELECT * FROM courses WHERE id=?").get(courseId);
  if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  const students = db.prepare(`SELECT s.*, cs.enrolled_at FROM course_students cs JOIN students s ON s.id=cs.student_id WHERE cs.course_id=? ORDER BY s.last_name,s.first_name`).all(courseId);
  const quizzes = db.prepare(`SELECT q.*, (SELECT COUNT(*) FROM quiz_scores qs WHERE qs.quiz_id=q.id) score_count, (SELECT COUNT(*) FROM course_students cs WHERE cs.course_id=q.course_id) student_count FROM quizzes q WHERE q.course_id=? ORDER BY q.quiz_date DESC,q.id DESC`).all(courseId);
  return NextResponse.json({ course, students, quizzes });
}
export async function DELETE(_request: NextRequest, context: Context) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const { id } = await context.params; const result = getDb().prepare("DELETE FROM courses WHERE id=?").run(Number(id));
  if (!result.changes) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
