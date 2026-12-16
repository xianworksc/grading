import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorized } from "@/lib/api";

export async function GET(request: NextRequest) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const rows = q
    ? getDb().prepare(`SELECT * FROM students WHERE student_number LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR course LIKE ? ORDER BY last_name, first_name`).all(...Array(4).fill(`%${q}%`))
    : getDb().prepare("SELECT * FROM students ORDER BY last_name, first_name").all();
  return NextResponse.json({ students: rows });
}

export async function POST(request: NextRequest) {
  const auth = await authorized(); if ("response" in auth) return auth.response;
  const d = await request.json().catch(() => ({}));
  const number = String(d.student_number ?? "").trim(), first = String(d.first_name ?? "").trim(), last = String(d.last_name ?? "").trim();
  if (!number || !first || !last) return NextResponse.json({ error: "Student number, first name, and last name are required." }, { status: 400 });
  try {
    const result = getDb().prepare(`INSERT INTO students (student_number,first_name,last_name,middle_name,course,year_level,email,status) VALUES (?,?,?,?,?,?,?,?)`).run(number, first, last, d.middle_name ?? "", d.course ?? "", d.year_level ?? "", d.email ?? "", d.status ?? "Active");
    return NextResponse.json({ student: getDb().prepare("SELECT * FROM students WHERE id=?").get(result.lastInsertRowid) }, { status: 201 });
  } catch { return NextResponse.json({ error: "A student with that student number already exists." }, { status: 409 }); }
}
