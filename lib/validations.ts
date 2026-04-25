import { z } from "zod";

// ── Pagination ────────────────────────────────────────────────────────────────
export const PaginationSchema = z.object({
  page:  z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(25000).default(25000),
});

// ── Global Filter ─────────────────────────────────────────────────────────────
export const FilterSchema = z.object({
  dateFrom:  z.string().optional(),
  dateTo:    z.string().optional(),
  riskLevel: z.enum(["CRITICAL","HIGH","MEDIUM","LOW","all"]).optional(),
  location:  z.string().optional(),
  amountMin: z.coerce.number().optional(),
  amountMax: z.coerce.number().optional(),
  method:    z.string().optional(),
  search:    z.string().optional(),
  status:    z.string().optional(),
});

// ── Transaction ───────────────────────────────────────────────────────────────
export const TransactionRowSchema = z.object({
  transaction_id: z.string().min(1, "transaction_id wajib ada"),
  user_id:        z.string().min(1, "user_id wajib ada"),
  receiver_id:    z.string().min(1, "receiver_id wajib ada"),
  amount:         z.coerce.number().positive("amount harus positif"),
  timestamp:      z.string().refine(v => !isNaN(Date.parse(v)), "timestamp tidak valid"),
  location:       z.string().optional(),
});

export type TransactionRow = z.infer<typeof TransactionRowSchema>;

// ── Case ─────────────────────────────────────────────────────────────────────
export const CreateCaseSchema = z.object({
  bankUserId:  z.string().min(1),
  title:       z.string().min(3).max(200),
  description: z.string().optional(),
  riskScore:   z.number().min(0).max(10),
  riskLevel:   z.enum(["CRITICAL","HIGH","MEDIUM","LOW"]),
  priority:    z.number().int().min(1).max(10).optional(),
});

export const UpdateCaseSchema = z.object({
  status:      z.enum(["OPEN","INVESTIGATING","ESCALATED","CLOSED"]).optional(),
  assignedToId:z.string().optional(),
  priority:    z.number().int().min(1).max(10).optional(),
  description: z.string().optional(),
});

// ── Case Note ─────────────────────────────────────────────────────────────────
export const CreateNoteSchema = z.object({
  content:   z.string().min(1).max(5000),
  isPrivate: z.boolean().optional().default(false),
});

// ── Settings ──────────────────────────────────────────────────────────────────
export const UpdateSettingSchema = z.object({
  key:   z.string().min(1),
  value: z.unknown(),
});

// ── Alert Resolve ─────────────────────────────────────────────────────────────
export const ResolveAlertSchema = z.object({
  alertIds:  z.array(z.string()).min(1),
  resolvedBy:z.string().optional(),
});

// ── API Response helpers ──────────────────────────────────────────────────────
export function apiSuccess<T>(data: T, meta?: Record<string, unknown>) {
  return Response.json({ success: true, data, meta });
}

export function apiError(message: string, status = 400, details?: unknown) {
  return Response.json({ success: false, error: message, details }, { status });
}

export function paginateMeta(total: number, page: number, limit: number) {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}
