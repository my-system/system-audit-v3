import { NextRequest, NextResponse } from "next/server";
import { apiSuccess } from "@/lib/validations";

export async function GET() {
  try {
    const prisma = await import("@/lib/prisma").then(m => m.prisma);
    await prisma.$queryRaw`SELECT 1`;
    
    // Simulate health checks for different services
    const integrations = [
      { name: "PostgreSQL", status: "online", version: "16.2", latency: "2ms" },
      { name: "FastAPI Engine", status: "online", version: "0.110", latency: "8ms" },
      { name: "AI / Ollama", status: "online", version: "llama3.1", latency: "120ms" },
      { name: "Redis Cache", status: "online", version: "7.2", latency: "0.4ms" },
      { name: "SMTP Server", status: "warning", version: "—", latency: "450ms" },
    ];
    
    return apiSuccess(integrations);
  } catch {
    // Fallback to mock data if database is not available
    const integrations = [
      { name: "PostgreSQL", status: "offline", version: "16.2", latency: "—" },
      { name: "FastAPI Engine", status: "offline", version: "0.110", latency: "—" },
      { name: "AI / Ollama", status: "offline", version: "llama3.1", latency: "—" },
      { name: "Redis Cache", status: "offline", version: "7.2", latency: "—" },
      { name: "SMTP Server", status: "offline", version: "—", latency: "—" },
    ];
    return apiSuccess(integrations);
  }
}
