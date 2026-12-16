import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function authorized() {
  const user = await getCurrentUser();
  return user ? { user } : { response: NextResponse.json({ error: "Unauthorized. Please log in as faculty." }, { status: 401 }) };
}
