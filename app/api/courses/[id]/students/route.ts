import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorized } from "@/lib/api";
type Context = { params: Promise<{ id: string }> };
export async function POST(request: NextRequest, context: Context) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const { id } = await context.params; const courseId = Number(id); const data = await request.json().catch(() => ({})); const studentId = Number(data.student_id);
  if (!studentId) return NextResponse.json({ error: "Choose a student to add." }, { status: 400 });
  const db = getDb();
  if (!db.prepare("SELECT id FROM courses WHERE id=?").get(courseId)) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  if (!db.prepare("SELECT id FROM students WHERE id=?").get(studentId)) return NextResponse.json({ error: "Student not found." }, { status: 404 });
  try { db.prepare("INSERT INTO course_students(course_id,student_id) VALUES(?,?)").run(courseId,studentId); }
  catch { return NextResponse.json({ error: "That student is already in this course." }, { status: 409 }); }
  return NextResponse.json({ ok: true }, { status: 201 });
}
export async function DELETE(request: NextRequest, context: Context) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const { id } = await context.params; const studentId = Number(new URL(request.url).searchParams.get("student_id"));
  const result = getDb().prepare("DELETE FROM course_students WHERE course_id=? AND student_id=?").run(Number(id),studentId);
  if (!result.changes) return NextResponse.json({ error: "Enrollment not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
