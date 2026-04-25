import { NextRequest, NextResponse } from "next/server";
import { apiSuccess } from "@/lib/validations";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const service = searchParams.get("service");
  
  if (!service) {
    return NextResponse.json({ error: "Service parameter required" }, { status: 400 });
  }
  
  try {
    const prisma = await import("@/lib/prisma").then(m => m.prisma);
    await prisma.$queryRaw`SELECT 1`;
    
    // Simulate test results based on service
    const results: Record<string, { status: string; latency: string }> = {
      "PostgreSQL": { status: "online", latency: "2ms" },
      "FastAPI Engine": { status: "online", latency: "8ms" },
      "AI / Ollama": { status: "online", latency: "120ms" },
      "Redis Cache": { status: "online", latency: "0.4ms" },
      "SMTP Server": { status: "warning", latency: "450ms" },
    };
    
    return apiSuccess(results[service] || { status: "unknown", latency: "—" });
  } catch {
    return apiSuccess({ status: "offline", latency: "—" });
  }
}
