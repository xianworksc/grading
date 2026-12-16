import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorized } from "@/lib/api";
export async function GET(){const a=await authorized();if("response" in a)return a.response;const db=getDb();const scalar=(sql:string)=>(db.prepare(sql).get() as {c:number}).c;return NextResponse.json({total_students:scalar("SELECT COUNT(*) c FROM students"),total_subjects:scalar("SELECT COUNT(*) c FROM subjects"),total_grades:scalar("SELECT COUNT(*) c FROM grades"),failed_count:scalar("SELECT COUNT(*) c FROM grades WHERE remarks='Failed'"),passed_count:scalar("SELECT COUNT(*) c FROM grades WHERE remarks='Passed'"),active_semester:db.prepare("SELECT * FROM semesters WHERE is_active=1").get()??null});}
