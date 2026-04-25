/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "AUDITOR" | "ANALYST" | "VIEWER";
};

const SESSION_COOKIE = "sentinel_session";
const SECRET = process.env.NEXTAUTH_SECRET ?? "sentinel-super-secret-key-2026-change-me";

// Simple base64 JWT-like token (no crypto dep needed for demo)
function encodeSession(payload: SessionUser): string {
  const data = JSON.stringify({ ...payload, exp: Date.now() + 8 * 60 * 60 * 1000 });
  return Buffer.from(data).toString("base64url") + "." + Buffer.from(SECRET).toString("base64url").slice(0, 16);
}

function decodeSession(token: string): SessionUser | null {
  try {
    const [data] = token.split(".");
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString());
    if (parsed.exp < Date.now()) return null;
    return parsed as SessionUser;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: NextResponse, user: SessionUser): NextResponse {
  const token = encodeSession(user);
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 8 * 60 * 60, // 8 hours
    path: "/",
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.delete(SESSION_COOKIE);
  return res;
}

export function getSessionFromRequest(req: NextRequest): SessionUser | null {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return decodeSession(token);
}

// Demo users (used when DB is unavailable)
export const DEMO_USERS: (SessionUser & { password: string })[] = [
  { id: "sys-001", email: "admin@sentinel.id",  name: "Admin Sentinel",  role: "ADMIN",   password: "admin123"   },
  { id: "sys-002", email: "rudi@sentinel.id",   name: "Rudi Hartanto",   role: "AUDITOR", password: "auditor123" },
  { id: "sys-003", email: "maya@sentinel.id",   name: "Maya Dewi",       role: "ANALYST", password: "analyst123" },
  { id: "sys-004", email: "bima@sentinel.id",   name: "Bima Santosa",    role: "AUDITOR", password: "auditor123" },
  { id: "sys-005", email: "viewer@sentinel.id", name: "Viewer Demo",     role: "VIEWER",  password: "viewer123"  },
];

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  ADMIN:   ["*"],
  AUDITOR: ["dashboard","investigations","alerts","reports:view","upload","settings:view"],
  ANALYST: ["dashboard","analytics","transactions","reports:view","upload"],
  VIEWER:  ["dashboard","alerts:view","transactions:view"],
};

export function hasPermission(role: string, resource: string): boolean {
  const perms = ROLE_PERMISSIONS[role] ?? [];
  return perms.includes("*") || perms.includes(resource) || perms.some(p => resource.startsWith(p.split(":")[0]));
}
