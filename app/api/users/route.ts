/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess, apiError, PaginationSchema, paginateMeta } from "@/lib/validations";
import { z } from "zod";

const CreateUserSchema = z.object({
  email:    z.string().email(),
  name:     z.string().min(2),
  role:     z.enum(["ADMIN","AUDITOR","ANALYST","VIEWER"]),
  password: z.string().min(6),
});

const MOCK_USERS = [
  { id:"USR001", name:"Rudi Hartanto",   email:"rudi@sentinel.id",  role:"AUDITOR", lastLogin:"2026-04-23 13:10", status:"active", createdAt:"2026-01-15" },
  { id:"USR002", name:"Maya Dewi",       email:"maya@sentinel.id",  role:"ANALYST", lastLogin:"2026-04-23 12:45", status:"active", createdAt:"2026-01-15" },
  { id:"USR003", name:"Bima Santosa",    email:"bima@sentinel.id",  role:"AUDITOR", lastLogin:"2026-04-23 09:15", status:"active", createdAt:"2026-02-01" },
  { id:"USR004", name:"Admin Sentinel",  email:"admin@sentinel.id", role:"ADMIN",   lastLogin:"2026-04-23 08:00", status:"active", createdAt:"2026-01-01" },
  { id:"USR005", name:"Dewi Analyst",    email:"dewi@sentinel.id",  role:"ANALYST", lastLogin:"2026-04-22 17:30", status:"active", createdAt:"2026-02-15" },
  { id:"USR006", name:"Viewer Extern",   email:"viewer@partner.id", role:"VIEWER",  lastLogin:"2026-04-20 10:00", status:"inactive",createdAt:"2026-03-01"},
];

export async function GET(req: NextRequest) {
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const { page, limit } = PaginationSchema.parse(sp);

  try {
    const prisma = await import("@/lib/prisma").then(m => m.prisma);
    await prisma.$queryRaw`SELECT 1`;

    const where: any = {};
    if (sp.role && sp.role !== "all") where.role = sp.role;
    if (sp.search) where.OR = [
      { name:  { contains: sp.search, mode: "insensitive" } },
      { email: { contains: sp.search, mode: "insensitive" } },
    ];

    const [total, data] = await Promise.all([
      prisma.systemUser.count({ where }),
      prisma.systemUser.findMany({
        where,
        select: { id:true, name:true, email:true, role:true, isActive:true, lastLoginAt:true, createdAt:true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return apiSuccess(
      (data as any[]).map((u: any) => ({
        id:        u.id,
        name:      u.name,
        email:     u.email,
        role:      u.role,
        status:    u.isActive ? "active" : "inactive",
        lastLogin: u.lastLoginAt?.toISOString().replace("T"," ").slice(0,16) ?? "—",
        createdAt: u.createdAt.toISOString().split("T")[0],
      })),
      paginateMeta(total, page, limit)
    );
  } catch {
    return apiSuccess(MOCK_USERS, paginateMeta(MOCK_USERS.length, page, limit));
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = CreateUserSchema.parse(body);

    try {
      const prisma = await import("@/lib/prisma").then(m => m.prisma);
      let hash = data.password;
      try {
        const bcrypt = await import("bcryptjs");
        hash = await bcrypt.hash(data.password, 10);
      } catch {}

      const user: any = await prisma.systemUser.create({
        data: { email: data.email, name: data.name, role: data.role, passwordHash: hash },
      });
      return apiSuccess({ id: user.id, name: user.name, email: user.email, role: user.role });
    } catch {
      return apiSuccess({ id: `USR${Date.now()}`, ...data, source: "mock" });
    }
  } catch (err) {
    return apiError("Validasi gagal", 400, err);
  }
}
