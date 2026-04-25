"use client";
import { useState, useEffect, useCallback, useRef } from "react";

// ── Generic fetcher ────────────────────────────────────────────────────────────
async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json.data ?? json;
}

// ── useFetch - generic hook with auto-refresh ─────────────────────────────────
export function useFetch<T>(
  url: string,
  options?: { refreshInterval?: number; enabled?: boolean; deps?: unknown[] }
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetch_ = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    try {
      const result = await apiFetch<T>(url, { signal: abortRef.current.signal });
      setData(result);
    } catch (e: unknown) {
      if ((e as Error).name !== "AbortError") {
        setError((e as Error).message ?? "Fetch failed");
      }
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    if (options?.enabled === false) return;
    fetch_();
    let timer: ReturnType<typeof setInterval>;
    if (options?.refreshInterval) {
      timer = setInterval(() => fetch_(true), options.refreshInterval);
    }
    return () => {
      clearInterval(timer);
      abortRef.current?.abort();
    };
  }, [fetch_, options?.enabled, options?.refreshInterval, ...(options?.deps ?? [])]);

  return { data, loading, error, refetch: () => fetch_() };
}

// ── Dashboard data ────────────────────────────────────────────────────────────
export interface DashboardData {
  kpi: {
    totalTransactions: number;
    totalAlerts: number;
    criticalAlerts: number;
    highAlerts: number;
    totalAmount: number;
    activeUsers: number;
    fraudRate: number;
    openCases: number;
  };
  trends: Array<{ date: string; transactions: number; alerts: number; amount: number }>;
  riskDistribution: Array<{ level: string; count: number; color: string }>;
  topLocations: Array<{ location: string; count: number; amount: number; alerts: number }>;
  recentActivity: Array<{ id: string; time: string; message: string; type: string; severity?: string }>;
  source?: string;
}

export function useDashboard(refreshInterval = 30_000) {
  return useFetch<DashboardData>("/api/dashboard", { refreshInterval });
}

// ── Transactions ──────────────────────────────────────────────────────────────
export interface TxRow {
  id: string;
  senderId: string; senderName: string;
  receiverId: string; receiverName: string;
  amount: number;
  timestamp: string;
  location: string;
  riskScore: number;
  riskLevel: string;
  status: string;
  zScore: number | null;
  method: string;
  isCircular: boolean;
}

export interface PaginatedResponse<T> {
  data?: T[];
  meta?: { total: number; page: number; limit: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export function useTransactions(params: Record<string, string | number> = {}) {
  const sp = new URLSearchParams(
    Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]))
  ).toString();
  const { data, loading, error, refetch } = useFetch<TxRow[]>(
    `/api/transactions?${sp}`,
    { deps: [sp] }
  );
  return { transactions: data ?? [], loading, error, refetch };
}

// ── Alerts ────────────────────────────────────────────────────────────────────
export interface AlertRow {
  id: string;
  txId: string;
  userId: string;
  userName: string;
  reason: string;
  riskLevel: string;
  score: number;
  status: string;
  timestamp: string;
  location: string;
  detection?: string;
}

export function useAlerts(params: Record<string, string> = {}) {
  const sp = new URLSearchParams(params).toString();
  const { data, loading, error, refetch } = useFetch<AlertRow[]>(
    `/api/alerts?${sp}`,
    { deps: [sp] }
  );
  return { alerts: data ?? [], loading, error, refetch };
}

// ── Cases ─────────────────────────────────────────────────────────────────────
export interface CaseRow {
  id: string; dbId?: string;
  userId: string; userName: string; location: string;
  riskScore: number; riskLevel: string;
  status: string; assignedTo: string;
  totalTx: number; totalAmount: number;
  createdAt: string; updatedAt: string;
  notes?: number; evidences?: number;
}

export function useCases(params: Record<string, string> = {}) {
  const sp = new URLSearchParams(params).toString();
  const { data, loading, error, refetch } = useFetch<CaseRow[]>(
    `/api/cases?${sp}`,
    { deps: [sp] }
  );
  return { cases: data ?? [], loading, error, refetch };
}

// ── Graph ─────────────────────────────────────────────────────────────────────
export interface GraphData {
  nodes: Array<{ id: string; label: string; risk: string; amount: number; connections: number }>;
  edges: Array<{ source: string; target: string; amount: number; timestamp: string; isCircular: boolean }>;
  metrics: { totalNodes: number; totalEdges: number; suspiciousNodes: number; circularFlows: number };
  circularPaths: Array<{ path: string; amount: number; timestamp: string }>;
  source?: string;
}

export function useGraphData() {
  return useFetch<GraphData>("/api/graph");
}

// ── Settings ──────────────────────────────────────────────────────────────────
export function useSettings() {
  return useFetch<Record<string, unknown>>("/api/settings");
}

// ── Analysis Engine ───────────────────────────────────────────────────────────
export function useAnalysis() {
  const [running, setRunning]   = useState(false);
  const [result, setResult]    = useState<Record<string, unknown> | null>(null);
  const [error,   setError]     = useState<string | null>(null);

  const runAnalysis = useCallback(async (payload?: Record<string, unknown>) => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload ?? {}),
      });
      const json = await res.json();
      setResult(json.data ?? json);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  }, []);

  return { runAnalysis, running, result, error };
}

// ── Upload ────────────────────────────────────────────────────────────────────
export interface UploadResult {
  uploadId: string | null;
  fileName: string;
  totalRows: number;
  validRows: number;
  insertedCount: number;
  rejectedCount: number;
  warningCount: number;
  errors: Array<{ row: number; field: string; message: string; severity: string }>;
  columnMapping: Record<string, string>;
  autoDetected: boolean;
  analysisResult: Record<string, unknown> | null;
  dbMode: boolean;
  message: string;
}

export function useUpload() {
  const [uploading, setUploading] = useState(false);
  const [result, setResult]       = useState<UploadResult | null>(null);
  const [progress, setProgress]   = useState(0);
  const [error, setError]         = useState<string | null>(null);

  const upload = useCallback(async (
    file: File,
    options?: { runAnalysis?: boolean; mapping?: Record<string, string> }
  ) => {
    setUploading(true);
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (options?.runAnalysis) formData.append("runAnalysis", "true");
      if (options?.mapping) formData.append("mapping", JSON.stringify(options.mapping));

      // Simulate progress
      const progressTimer = setInterval(() => {
        setProgress(p => Math.min(p + 15, 85));
      }, 400);

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      clearInterval(progressTimer);
      setProgress(100);

      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed");
      setResult(json.data ?? json);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }, []);

  return { upload, uploading, progress, result, error };
}
