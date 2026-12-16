import { DatabaseSync } from "node:sqlite";
import path from "path";
import crypto from "crypto";

// ---------------------------------------------------------------------------
// SQLite connection (singleton so dev hot-reload doesn't open many handles)
// ---------------------------------------------------------------------------

const DB_PATH = path.join(process.cwd(), "grading.db");

declare global {
  // eslint-disable-next-line no-var
  var __gradingDb: DatabaseSync | undefined;
}

function createDb(): DatabaseSync {
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  initSchema(db);
  seed(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (!global.__gradingDb) {
    global.__gradingDb = createDb();
  }
  return global.__gradingDb;
}

// ---------------------------------------------------------------------------
// Password hashing (scrypt — built into Node, no extra dependency)
// ---------------------------------------------------------------------------

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(stored: string, password: string): boolean {
  try {
    const [salt, hash] = stored.split(":");
    if (!salt || !hash) return false;
    const candidate = crypto.scryptSync(password, salt, 64).toString("hex");
    return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(candidate));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Grading helpers (Philippine scale: 1.00–3.00 Passed, 5.00 Failed)
// ---------------------------------------------------------------------------

export function gradeRemarks(grade: string): string {
  const g = String(grade).trim().toUpperCase();
  if (["INC", "DRP", "W", "D"].includes(g)) return g;
  const value = parseFloat(g);
  if (Number.isNaN(value)) return "Passed";
  return value <= 3.0 ? "Passed" : "Failed";
}

export function normalizeGrade(raw: unknown): { grade: string; remarks: string } | { error: string } {
  const grade = String(raw ?? "").trim().toUpperCase();
  if (!grade) return { error: "Grade is required." };
  if (["INC", "DRP", "W", "D"].includes(grade)) {
    return { grade, remarks: gradeRemarks(grade) };
  }
  const value = parseFloat(grade);
  if (Number.isNaN(value)) {
    return { error: "Grade must be a number (1.00–5.00) or INC / DRP / W." };
  }
  if (value < 1.0 || value > 5.0) {
    return { error: "Numeric grade must be between 1.00 and 5.00." };
  }
  const formatted = value.toFixed(2);
  return { grade: formatted, remarks: gradeRemarks(formatted) };
}

// ---------------------------------------------------------------------------
// Schema + seed data
// ---------------------------------------------------------------------------

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'faculty',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_number TEXT UNIQUE NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      middle_name TEXT DEFAULT '',
      course TEXT DEFAULT '',
      year_level TEXT DEFAULT '',
      email TEXT DEFAULT '',
      status TEXT DEFAULT 'Active',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      units REAL DEFAULT 3.0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS semesters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      is_active INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS grades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      semester_id INTEGER NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
      grade TEXT NOT NULL,
      remarks TEXT NOT NULL DEFAULT 'Passed',
      encoded_by TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(student_id, subject_id, semester_id)
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS course_students (
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      enrolled_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY(course_id, student_id)
    );
    CREATE TABLE IF NOT EXISTS quizzes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      quiz_date TEXT NOT NULL,
      quantity REAL NOT NULL CHECK(quantity > 0),
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS quiz_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      score REAL NOT NULL CHECK(score >= 0),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(quiz_id, student_id)
    );
  `);
}

function seed(db: DatabaseSync) {
  const count = (table: string) =>
    (db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as { c: number }).c;

  if (count("users") === 0) {
    const insert = db.prepare(
      "INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)"
    );
    insert.run("admin", hashPassword("admin123"), "System Administrator", "admin");
    insert.run("faculty", hashPassword("faculty123"), "Prof. Maria Santos", "faculty");
  }

  if (count("semesters") === 0) {
    const insert = db.prepare("INSERT INTO semesters (name, is_active) VALUES (?, ?)");
    insert.run("1st Semester, AY 2025-2026", 1);
    insert.run("2nd Semester, AY 2025-2026", 0);
    insert.run("Summer, AY 2025-2026", 0);
  }

  if (count("subjects") === 0) {
    const insert = db.prepare("INSERT INTO subjects (code, title, units) VALUES (?, ?, ?)");
    insert.run("IT 101", "Introduction to Computing", 3.0);
    insert.run("IT 102", "Computer Programming 1", 3.0);
    insert.run("MATH 101", "College Algebra", 3.0);
    insert.run("ENG 101", "Purposive Communication", 3.0);
    insert.run("NSTP 1", "National Service Training Program 1", 3.0);
    insert.run("PE 1", "Physical Fitness and Wellness", 2.0);
    insert.run("IT 103", "Computer Programming 2", 3.0);
    insert.run("DBMS 101", "Database Management Systems", 3.0);
  }

  if (count("students") === 0) {
    const insert = db.prepare(
      `INSERT INTO students (student_number, first_name, last_name, middle_name, course, year_level, email)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    insert.run("2021-00001", "Juan", "Dela Cruz", "Santos", "BS Information Technology", "3rd Year", "juan.delacruz@school.edu");
    insert.run("2021-00002", "Maria", "Clara", "Reyes", "BS Information Technology", "3rd Year", "maria.clara@school.edu");
    insert.run("2022-00001", "Jose", "Rizal", "Mercado", "BS Computer Science", "2nd Year", "jose.rizal@school.edu");
    insert.run("2022-00002", "Ana", "Bautista", "Garcia", "BS Information Technology", "2nd Year", "ana.bautista@school.edu");
    insert.run("2023-00001", "Mark", "Villanueva", "Torres", "BS Computer Science", "1st Year", "mark.villanueva@school.edu");
  }

  if (count("grades") === 0) {
    const sem = db.prepare("SELECT id FROM semesters WHERE is_active = 1").get() as { id: number } | undefined;
    const semId = sem ? sem.id : 1;

    const subjectIds = new Map<string, number>();
    for (const row of db.prepare("SELECT id, code FROM subjects").all() as { id: number; code: string }[]) {
      subjectIds.set(row.code, row.id);
    }
    const studentIds = new Map<string, number>();
    for (const row of db.prepare("SELECT id, student_number FROM students").all() as { id: number; student_number: string }[]) {
      studentIds.set(row.student_number, row.id);
    }

    const sample: Record<string, Record<string, string>> = {
      "2021-00001": { "IT 101": "1.25", "IT 102": "1.50", "MATH 101": "1.75", "ENG 101": "1.00", "NSTP 1": "1.00", "PE 1": "1.25" },
      "2021-00002": { "IT 101": "1.50", "IT 102": "1.25", "MATH 101": "2.00", "ENG 101": "1.50", "NSTP 1": "1.00", "PE 1": "1.50" },
      "2022-00001": { "IT 101": "2.25", "IT 102": "2.50", "MATH 101": "2.00", "ENG 101": "1.75", "NSTP 1": "1.00", "PE 1": "1.75" },
      "2022-00002": { "IT 101": "1.00", "IT 102": "1.25", "MATH 101": "1.50", "ENG 101": "1.25", "NSTP 1": "1.00", "PE 1": "1.00" },
      "2023-00001": { "IT 101": "2.75", "IT 102": "3.00", "MATH 101": "5.00", "ENG 101": "2.25", "NSTP 1": "1.00", "PE 1": "2.00" },
    };

    const insert = db.prepare(
      "INSERT OR IGNORE INTO grades (student_id, subject_id, semester_id, grade, remarks, encoded_by) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const [studentNumber, gradeMap] of Object.entries(sample)) {
      const studentId = studentIds.get(studentNumber);
      if (!studentId) continue;
      for (const [code, grade] of Object.entries(gradeMap)) {
        const subjectId = subjectIds.get(code);
        if (!subjectId) continue;
        insert.run(studentId, subjectId, semId, grade, gradeRemarks(grade), "Prof. Maria Santos");
      }
    }
  }

  if (count("courses") === 0 && count("students") > 0) {
    const result = db.prepare("INSERT INTO courses(name,code,description) VALUES(?,?,?)").run("Media and Broadcast Communication", "MBC", "Demo course — edit or remove as needed.");
    const courseId = Number(result.lastInsertRowid);
    db.prepare("INSERT INTO course_students(course_id,student_id) SELECT ?,id FROM students").run(courseId);
  }
}
