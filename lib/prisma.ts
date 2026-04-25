/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Sentinel Prisma Client
 * Safe singleton — works with or without `prisma generate` having run.
 * When DATABASE_URL is set and prisma generate has run, uses real Prisma.
 * Otherwise falls through to error (caught in API routes → mock fallback).
 */
declare global {
  // eslint-disable-next-line no-var
  var _sentinel_prisma: any;
}

function createPrismaClient(): any {
  try {
    const { PrismaClient } = require("@prisma/client");
    return new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["error"] : ["error"] });
  } catch {
    // Prisma not generated yet — API routes will catch errors and use mock data
    const stub = new Proxy({}, {
      get(_t, prop) {
        if (prop === "$queryRaw") return async () => { throw new Error("Prisma not generated"); };
        if (prop === "$disconnect") return async () => {};
        return new Proxy({}, {
          get() {
            return async () => { throw new Error("Prisma not generated"); };
          }
        });
      }
    });
    return stub;
  }
}

export const prisma: any =
  global._sentinel_prisma ?? (global._sentinel_prisma = createPrismaClient());

export default prisma;
