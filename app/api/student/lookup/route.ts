import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(request: NextRequest) {
  const studentNumber = request.nextUrl.searchParams.get("student_number")?.trim();
  if (!studentNumber) return NextResponse.json({ error: "Please enter your student number." }, { status: 400 });
  const db = getDb();
  const student = db.prepare("SELECT * FROM students WHERE student_number = ? COLLATE NOCASE").get(studentNumber) as
    | Record<string, unknown> & { id: number }
    | undefined;
  if (!student) return NextResponse.json({ error: "No student found with that student number. Please check and try again." }, { status: 404 });

  const semesters = db.prepare(`
    SELECT DISTINCT s.id, s.name, s.is_active
    FROM semesters s JOIN grades g ON g.semester_id = s.id
    WHERE g.student_id = ?
    ORDER BY s.is_active DESC, s.id ASC
  `).all(student.id) as { id: number; name: string; is_active: number }[];
  const resultSemesters = semesters.map((semester) => {
    const grades = db.prepare(`
      SELECT g.id, g.grade, g.remarks, sub.code, sub.title, sub.units
      FROM grades g JOIN subjects sub ON sub.id = g.subject_id
      WHERE g.student_id = ? AND g.semester_id = ? ORDER BY sub.code ASC
    `).all(student.id, semester.id) as { id: number; grade: string; remarks: string; code: string; title: string; units: number }[];
    const numeric = grades.map((g) => Number(g.grade)).filter(Number.isFinite);
    return { id: semester.id, name: semester.name, is_active: Boolean(semester.is_active), gwa: numeric.length ? Number((numeric.reduce((a, b) => a + b, 0) / numeric.length).toFixed(2)) : null, grades };
  });
  const allNumeric = resultSemesters.flatMap((s) => s.grades.map((g) => Number(g.grade)).filter(Number.isFinite));
  const overallGwa = allNumeric.length ? Number((allNumeric.reduce((a, b) => a + b, 0) / allNumeric.length).toFixed(2)) : null;
  const courses = db.prepare(`
    SELECT c.id,c.name,c.code FROM course_students cs JOIN courses c ON c.id=cs.course_id
    WHERE cs.student_id=? ORDER BY c.name
  `).all(student.id) as {id:number;name:string;code:string}[];
  const courseResults = courses.map((course) => ({
    ...course,
    quizzes: db.prepare(`SELECT q.id,q.title,q.quiz_date date,q.quantity,qs.score FROM quizzes q LEFT JOIN quiz_scores qs ON qs.quiz_id=q.id AND qs.student_id=? WHERE q.course_id=? ORDER BY q.quiz_date DESC,q.id DESC`).all(student.id,course.id),
  }));
  const { id: _id, created_at: _created, ...publicStudent } = student;
  return NextResponse.json({ student: publicStudent, semesters: resultSemesters, overall_gwa: overallGwa, courses: courseResults });
}
