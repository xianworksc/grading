import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorized } from "@/lib/api";
export async function GET(){const a=await authorized();if("response" in a)return a.response;return NextResponse.json({semesters:getDb().prepare("SELECT * FROM semesters ORDER BY is_active DESC,id ASC").all()});}
export async function POST(r:NextRequest){const a=await authorized();if("response" in a)return a.response;const d=await r.json().catch(()=>({}));const name=String(d.name??"").trim();if(!name)return NextResponse.json({error:"Semester name is required."},{status:400});try{const x=getDb().prepare("INSERT INTO semesters(name,is_active) VALUES(?,0)").run(name);return NextResponse.json({semester:getDb().prepare("SELECT * FROM semesters WHERE id=?").get(x.lastInsertRowid)},{status:201});}catch{return NextResponse.json({error:"A semester with that name already exists."},{status:409});}}
