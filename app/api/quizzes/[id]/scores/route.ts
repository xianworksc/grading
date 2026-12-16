import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorized } from "@/lib/api";
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: NextRequest, context: Context) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const { id } = await context.params; const db = getDb();
  const quiz = db.prepare("SELECT * FROM quizzes WHERE id=?").get(Number(id)) as {id:number;course_id:number;title:string;quiz_date:string;quantity:number}|undefined;
  if (!quiz) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  const students = db.prepare(`SELECT s.id,s.student_number,s.first_name,s.last_name,s.middle_name,qs.score,qs.updated_at FROM course_students cs JOIN students s ON s.id=cs.student_id LEFT JOIN quiz_scores qs ON qs.student_id=s.id AND qs.quiz_id=? WHERE cs.course_id=? ORDER BY s.student_number`).all(quiz.id,quiz.course_id);
  return NextResponse.json({ quiz, students });
}
export async function POST(request: NextRequest, context: Context) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const { id } = await context.params; const quizId = Number(id); const data = await request.json().catch(() => ({}));
  const studentId=Number(data.student_id); const score=Number(data.score); const db=getDb();
  const quiz=db.prepare("SELECT id,course_id,quantity FROM quizzes WHERE id=?").get(quizId) as {id:number;course_id:number;quantity:number}|undefined;
  if(!quiz)return NextResponse.json({error:"Quiz not found."},{status:404});
  if(!studentId||!Number.isFinite(score)||score<0||score>quiz.quantity)return NextResponse.json({error:`Enter a score from 0 to ${quiz.quantity}.`},{status:400});
  if(!db.prepare("SELECT 1 FROM course_students WHERE course_id=? AND student_id=?").get(quiz.course_id,studentId))return NextResponse.json({error:"That student is not enrolled in this course."},{status:400});
  db.prepare("INSERT INTO quiz_scores(quiz_id,student_id,score,updated_at) VALUES(?,?,?,datetime('now')) ON CONFLICT(quiz_id,student_id) DO UPDATE SET score=excluded.score,updated_at=datetime('now')").run(quizId,studentId,score);
  return NextResponse.json({ok:true,score});
}
