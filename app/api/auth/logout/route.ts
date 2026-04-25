import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getSessionFromRequest } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ success: true, message: "Logout berhasil" });
  return clearSessionCookie(res);
}

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
  }
  return NextResponse.json({ success: true, data: { user: session } });
}
