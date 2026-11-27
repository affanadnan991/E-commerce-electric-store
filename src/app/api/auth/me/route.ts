import { NextResponse } from "next/server";
import { getCurrentSession } from "@/modules/auth/session";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  return NextResponse.json({ user: session });
}
