# GradeFlow — Grading Portal System

A student grade lookup and faculty grade encoding portal built with **Next.js**, **React**, **TypeScript**, and **SQLite** (`better-sqlite3`). The SQLite database is created automatically as `grading.db` in the project directory and seeded with sample records on first run.

## Run locally

Requires **Node.js 22.13+** (the app uses the built-in `node:sqlite` module).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- **Student portal:** students enter their student number to see their profile, subject grades, remarks, per-semester GWA and overall GWA. Print/save as PDF is supported.
- **Faculty workspace:** authenticated faculty can encode/update grades, manage students and subjects, browse/search grade records, and set up semesters.
- **SQLite persistence:** records persist locally in `grading.db`; foreign-key cascades keep related records consistent.
- **Demo data:** five sample students, subjects, semesters and grade records are seeded at startup.

## Demo accounts

| Role | Username | Password |
|---|---|---|
| Administrator | `admin` | `admin123` |
| Faculty | `faculty` | `faculty123` |

Sample student IDs: `2021-00001`, `2021-00002`, `2022-00001`, `2022-00002`, `2023-00001`.

> Change demo credentials and configure a strong deployment secret before deploying to production. This project is a starter system; public student-number-only lookup is intentionally implemented as requested, so use appropriate institutional controls if exposing real student data.

## Commands

- `npm run dev` — development server
- `npm run build` — production build
- `npm start` — production server
