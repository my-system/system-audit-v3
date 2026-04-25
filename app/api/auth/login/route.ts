/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie, DEMO_USERS, type SessionUser } from "@/lib/auth";
import { apiError } from "@/lib/validations";

const LoginSchema = z.object({
  email:    z.string().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = LoginSchema.parse(body);

    let sessionUser: SessionUser | null = null;

    // Try DB first
    try {
      const prisma = await import("@/lib/prisma").then(m => m.prisma);
      await prisma.$queryRaw`SELECT 1`;

      const user: any = await prisma.systemUser.findUnique({ where: { email } });
      if (!user || !user.isActive) {
        return apiError("Email atau password salah", 401);
      }

      // Compare password (bcrypt if available, else plain for demo)
      let passwordMatch = false;
      try {
        const bcrypt = await import("bcryptjs");
        passwordMatch = await bcrypt.compare(password, user.passwordHash);
      } catch {
        // Fallback: plain comparison for demo
        passwordMatch = password === user.passwordHash || DEMO_USERS.find(u => u.email === email)?.password === password;
      }

      if (!passwordMatch) return apiError("Email atau password salah", 401);

      // Update last login
      await prisma.systemUser.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      sessionUser = {
        id:    user.id,
        email: user.email,
        name:  user.name,
        role:  user.role,
      };
    } catch {
      // Fallback to demo users
      const demo = DEMO_USERS.find(u => u.email === email && u.password === password);
      if (!demo) return apiError("Email atau password salah", 401);
      const { password: _pw, ...rest } = demo;
      sessionUser = rest;
    }

    const res = NextResponse.json({
      success: true,
      data: {
        user: sessionUser,
        message: `Selamat datang, ${sessionUser.name}!`,
      },
    });

    return setSessionCookie(res, sessionUser);
  } catch (err: any) {
    if (err?.errors) return apiError("Validasi gagal", 400, err.errors);
    return apiError("Login gagal", 500);
  }
}
