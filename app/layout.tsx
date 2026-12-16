import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "GradeFlow — Student & Faculty Portal", description: "A simple grading portal for students and faculty." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
