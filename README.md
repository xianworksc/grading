# GradeFlow — Grading Portal System

A course scorebook and student score lookup portal built with **Next.js**, **React**, **TypeScript**, **Tailwind CSS 4**, and Node.js's built-in **SQLite** API (`node:sqlite`). No native SQLite addon or C++ build tools are required. Use Node.js 22.13 or newer. The SQLite database is created automatically as `grading.db` in the project directory and seeded with demo records on first run.

## Run locally

Requires **Node.js 22.13+** (the app uses the built-in `node:sqlite` module).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- **Course setup:** faculty create courses and enroll existing students, or add a new student directly from the course roster.
- **Quiz setup:** create a quiz inside a course using its title, date (today by default or a custom date), and total points. Quiz questions are not part of this workflow.
- **Score-entry wizard:** enter scores one student at a time, with a visible student number, progress, maximum points, Back, and Save & Next controls. Scores save as faculty advances and can be revised later.
- **Student portal:** students look up recorded course quiz scores with their student number.
- **SQLite persistence:** records persist locally in `grading.db`; foreign-key cascades keep related records consistent.
- **Demo data:** five sample students and an MBC demo course are seeded at startup.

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
