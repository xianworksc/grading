import { NextRequest, NextResponse } from "next/server";
import { getDb, normalizeGrade } from "@/lib/db";
import { authorized } from "@/lib/api";
type Context={params:Promise<{id:string}>};
export async function PUT(r:NextRequest,c:Context){const a=await authorized();if("response" in a)return a.response;const {id}=await c.params;const d=await r.json().catch(()=>({}));const n=normalizeGrade(d.grade);if("error" in n)return NextResponse.json({error:n.error},{status:400});const db=getDb();const result=db.prepare("UPDATE grades SET grade=?,remarks=?,encoded_by=?,updated_at=datetime('now') WHERE id=?").run(n.grade,n.remarks,a.user.full_name,Number(id));if(!result.changes)return NextResponse.json({error:"Grade record not found."},{status:404});return NextResponse.json({grade:db.prepare("SELECT * FROM grades WHERE id=?").get(Number(id))});}
export async function DELETE(_r:NextRequest,c:Context){const a=await authorized();if("response" in a)return a.response;const {id}=await c.params;const result=getDb().prepare("DELETE FROM grades WHERE id=?").run(Number(id));if(!result.changes)return NextResponse.json({error:"Grade record not found."},{status:404});return NextResponse.json({ok:true});}
