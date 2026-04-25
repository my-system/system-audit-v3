import { create } from "zustand";
import type { Transaction, Alert, Case, InvestigationCase, AlertCenterAlert, GlobalFilters, RiskLevel, DateRange, DetectionMethod } from "@/types";

interface KPIStats {
  totalTransactions: number;
  totalAlerts: number;
  totalAmount: number;
  uniqueUsers: number;
  avgAmount: number;
  fraudRate: number;
  systemHealth: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  openCases: number;
}

interface GraphNode {
  id: string;
  label: string;
  risk: string;
  amount: number;
  connections: number;
}

interface GraphEdge {
  source: string;
  target: string;
  amount: number;
  timestamp: string;
  isCircular: boolean;
}

interface Insight {
  id: number;
  type: string;
  title: string;
  summary: string;
  confidence: number;
  action: string;
  tags: string[];
}

interface DashboardState {
  // Raw data (single source of truth)
  transactions: Transaction[];
  alerts: AlertCenterAlert[];
  cases: InvestigationCase[];
  
  // System state
  loading: boolean;
  error: string | null;
  dataSource: "database" | "mock";
  lastUpdated: string | null;
  
  // Computed data (derived from transactions)
  kpis: KPIStats | null;
  filteredTransactions: Transaction[];
  
  // Graph data (derived from transactions)
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  graphMetrics: { totalNodes: number; totalEdges: number; suspiciousNodes: number; circularFlows: number };
  circularPaths: Array<{ path: string; amount: number; timestamp: string }>;
  
  // Chart data (derived from transactions)
  dailyTrends: Array<{ date: string; transactions: number; alerts: number; amount: number }>;
  hourlyData: Array<{ hour: string; transactions: number; alerts: number }>;
  riskDistribution: Array<{ level: string; count: number; color: string }>;
  locationData: Array<{ location: string; transactions: number; amount: number; alerts: number }>;
  
  // Insights (derived from transactions)
  insights: Insight[];
  
  // Filters
  filters: GlobalFilters;
  selectedUserId: string | null;
  selectedTransactionId: string | null;
  
  // Pagination
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    loadingMore: boolean;
  };
  
  // Actions
  setTransactions: (tx: Transaction[], meta?: { total?: number; totalPages?: number; hasNext?: boolean }) => void;
  setAlerts: (alerts: AlertCenterAlert[]) => void;
  setCases: (cases: InvestigationCase[]) => void;
  setFilter: (key: keyof GlobalFilters, value: any) => void;
  resetFilters: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setDataSource: (source: "database" | "mock") => void;
  setSelectedUser: (userId: string | null) => void;
  setSelectedTransaction: (txId: string | null) => void;
  
  // Pagination actions
  loadMoreTransactions: () => Promise<void>;
  resetPagination: () => void;
  
  // Cross-sync actions
  filterByRiskLevel: (riskLevel: RiskLevel | "all") => void;
  filterByLocation: (location: string) => void;
  filterByDateRange: (range: DateRange) => void;
  filterByDetectionMethod: (method: DetectionMethod | "all") => void;
  setAmountRange: (min: number, max: number) => void;
  setSearchQuery: (query: string) => void;
  
  // Computation actions
  computeDerivedData: () => void;
  
  // Alert actions
  updateAlertStatus: (alertId: string, status: "new" | "reviewed" | "resolved", resolvedBy?: string) => void;
  assignAlert: (alertId: string, assignedTo: string) => void;
  escalateAlert: (alertId: string, escalatedTo: string) => void;
  linkAlertToCase: (alertId: string, caseId: string) => void;
  
  // Case actions
  updateCaseStatus: (caseId: string, status: "open" | "investigating" | "escalated" | "closed") => void;
  assignCase: (caseId: string, assignedTo: string) => void;
  addCaseNote: (caseId: string, note: Omit<import("@/types").CaseNote, "id" | "caseId" | "timestamp">) => void;
  addEvidence: (caseId: string, evidence: Omit<import("@/types").Evidence, "id" | "caseId" | "uploadedAt">) => void;
}

const defaultFilters: GlobalFilters = {
  dateRange: "30d",
  riskLevel: "all",
  location: "",
  amountMin: 0,
  amountMax: 0,
  detectionMethod: "all",
  search: "",
};

const COLORS: Record<string, string> = {
  CRITICAL: "#ef4444",
  HIGH: "#f59e0b",
  MEDIUM: "#eab308",
  LOW: "#10b981",
};

// Helper: compute derived data from transactions
function computeDerivedData(transactions: Transaction[], filters: GlobalFilters) {
  // Filter transactions based on filters
  let filtered = [...transactions];
  
  if (filters.riskLevel !== "all") {
    filtered = filtered.filter(t => t.riskLevel === filters.riskLevel);
  }
  
  if (filters.location && filters.location !== "all") {
    filtered = filtered.filter(t => t.location === filters.location);
  }
  
  if (filters.amountMin > 0) {
    filtered = filtered.filter(t => t.amount >= filters.amountMin);
  }
  
  if (filters.amountMax > 0) {
    filtered = filtered.filter(t => t.amount <= filters.amountMax);
  }
  
  if (filters.detectionMethod !== "all") {
    filtered = filtered.filter(t => t.method === filters.detectionMethod);
  }
  
  // Compute KPIs
  const totalTransactions = filtered.length;
  const totalAmount = filtered.reduce((sum, t) => sum + t.amount, 0);
  const uniqueUsers = new Set(filtered.map(t => t.senderId)).size;
  const avgAmount = totalTransactions > 0 ? totalAmount / totalTransactions : 0;
  const flaggedCount = filtered.filter(t => t.status === "flagged").length;
  const fraudRate = totalTransactions > 0 ? (flaggedCount / totalTransactions) * 100 : 0;
  
  const criticalCount = filtered.filter(t => t.riskLevel === "critical").length;
  const highCount = filtered.filter(t => t.riskLevel === "high").length;
  const mediumCount = filtered.filter(t => t.riskLevel === "medium").length;
  const lowCount = filtered.filter(t => t.riskLevel === "low").length;
  
  const kpis: KPIStats = {
    totalTransactions,
    totalAlerts: flaggedCount,
    totalAmount,
    uniqueUsers,
    avgAmount,
    fraudRate,
    systemHealth: 99.8,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    openCases: 0,
  };
  
  // Compute graph data
  const userMap = new Map<string, { amount: number; connections: number; risk: string }>();
  
  filtered.forEach(t => {
    const sender = userMap.get(t.senderId) || { amount: 0, connections: 0, risk: "low" };
    sender.amount += t.amount;
    sender.connections++;
    if (t.riskLevel === "critical" || t.riskLevel === "high") sender.risk = t.riskLevel;
    userMap.set(t.senderId, sender);
    
    const receiver = userMap.get(t.receiverId) || { amount: 0, connections: 0, risk: "low" };
    receiver.amount += t.amount;
    receiver.connections++;
    if (t.riskLevel === "critical" || t.riskLevel === "high") receiver.risk = t.riskLevel;
    userMap.set(t.receiverId, receiver);
  });
  
  const graphNodes: GraphNode[] = Array.from(userMap.entries()).map(([id, data]) => ({
    id,
    label: id,
    risk: data.risk,
    amount: data.amount,
    connections: data.connections,
  }));
  
  const graphEdges: GraphEdge[] = filtered.map(t => ({
    source: t.senderId,
    target: t.receiverId,
    amount: t.amount,
    timestamp: t.timestamp,
    isCircular: false,
  }));
  
  // Detect circular flows
  const circularFlows: Array<{ path: string; amount: number; timestamp: string }> = [];
  const edgeMap = new Map<string, Set<string>>();
  graphEdges.forEach(e => {
    if (!edgeMap.has(e.source)) edgeMap.set(e.source, new Set());
    edgeMap.get(e.source)!.add(e.target);
  });
  
  graphNodes.forEach(node => {
    const targets = edgeMap.get(node.id) || new Set();
    targets.forEach(target => {
      if (edgeMap.has(target) && edgeMap.get(target)!.has(node.id)) {
        const path = `${node.id} → ${target} → ${node.id}`;
        const amount = graphEdges.filter(e => e.source === node.id && e.target === target).reduce((sum, e) => sum + e.amount, 0);
        circularFlows.push({ path, amount, timestamp: new Date().toISOString() });
      }
    });
  });
  
  const graphMetrics = {
    totalNodes: graphNodes.length,
    totalEdges: graphEdges.length,
    suspiciousNodes: graphNodes.filter(n => n.risk === "critical" || n.risk === "high").length,
    circularFlows: circularFlows.length,
  };
  
  // Compute daily trends (last 30 days)
  const dailyTrends: Array<{ date: string; transactions: number; alerts: number; amount: number }> = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const dayTx = filtered.filter(t => t.timestamp.startsWith(dateStr));
    dailyTrends.push({
      date: dateStr,
      transactions: dayTx.length,
      alerts: dayTx.filter(t => t.status === "flagged").length,
      amount: dayTx.reduce((sum, t) => sum + t.amount, 0),
    });
  }
  
  // Compute hourly data
  const hourlyData: Array<{ hour: string; transactions: number; alerts: number }> = [];
  for (let h = 0; h < 24; h++) {
    const hourStr = `${String(h).padStart(2, "0")}:00`;
    const hourTx = filtered.filter(t => t.timestamp.includes(hourStr));
    hourlyData.push({
      hour: hourStr,
      transactions: hourTx.length,
      alerts: hourTx.filter(t => t.status === "flagged").length,
    });
  }
  
  // Compute risk distribution
  const riskDistribution = [
    { level: "CRITICAL", count: criticalCount, color: COLORS.CRITICAL },
    { level: "HIGH", count: highCount, color: COLORS.HIGH },
    { level: "MEDIUM", count: mediumCount, color: COLORS.MEDIUM },
    { level: "LOW", count: lowCount, color: COLORS.LOW },
  ];
  
  // Compute location data
  const locationMap = new Map<string, { transactions: number; amount: number; alerts: number }>();
  filtered.forEach(t => {
    const loc = locationMap.get(t.location) || { transactions: 0, amount: 0, alerts: 0 };
    loc.transactions++;
    loc.amount += t.amount;
    if (t.status === "flagged") loc.alerts++;
    locationMap.set(t.location, loc);
  });
  
  const locationData = Array.from(locationMap.entries())
    .map(([location, data]) => ({ location, ...data }))
    .sort((a, b) => b.transactions - a.transactions)
    .slice(0, 8);
  
  // Generate insights
  const insights: Insight[] = [];
  if (criticalCount > 0) {
    insights.push({
      id: 1,
      type: "critical",
      title: `${criticalCount} Critical Alerts Active`,
      summary: `Terdapat ${criticalCount} transaksi dengan risiko kritis yang memerlukan perhatian segera.`,
      confidence: 95,
      action: "Review Critical Alerts",
      tags: ["critical", "high-priority"],
    });
  }
  
  if (fraudRate > 1) {
    insights.push({
      id: 2,
      type: "high",
      title: `Fraud Rate: ${fraudRate.toFixed(2)}%`,
      summary: `Tingkat fraud saat ini ${fraudRate.toFixed(2)}% dari total ${totalTransactions} transaksi.`,
      confidence: 90,
      action: "Analyze Patterns",
      tags: ["fraud", "rate"],
    });
  }
  
  if (circularFlows.length > 0) {
    insights.push({
      id: 3,
      type: "high",
      title: `${circularFlows.length} Circular Flows Detected`,
      summary: `Terdeteksi ${circularFlows.length} pola transfer melingkar yang mencurigakan.`,
      confidence: 88,
      action: "Investigate Cycles",
      tags: ["circular", "suspicious"],
    });
  }
  
  if (locationData.length > 0) {
    const topLoc = locationData[0];
    insights.push({
      id: 4,
      type: "medium",
      title: `Top Location: ${topLoc.location}`,
      summary: `${topLoc.location} memiliki aktivitas transaksi tertinggi dengan ${topLoc.transactions} transaksi.`,
      confidence: 85,
      action: "Monitor Location",
      tags: ["location", "activity"],
    });
  }
  
  return {
    kpis,
    filteredTransactions: filtered,
    graphNodes,
    graphEdges,
    graphMetrics,
    circularPaths: circularFlows,
    dailyTrends,
    hourlyData,
    riskDistribution,
    locationData,
    insights,
  };
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  transactions: [],
  alerts: [],
  cases: [],
  loading: false,
  error: null,
  dataSource: "mock",
  lastUpdated: null,
  kpis: null,
  filteredTransactions: [],
  graphNodes: [],
  graphEdges: [],
  graphMetrics: { totalNodes: 0, totalEdges: 0, suspiciousNodes: 0, circularFlows: 0 },
  circularPaths: [],
  dailyTrends: [],
  hourlyData: [],
  riskDistribution: [],
  locationData: [],
  insights: [],
  filters: defaultFilters,
  selectedUserId: null,
  selectedTransactionId: null,
  pagination: {
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    loadingMore: false,
  },
  
  setTransactions: (tx, meta?: { total?: number; totalPages?: number; hasNext?: boolean }) => {
    set((state) => ({
      transactions: tx,
      lastUpdated: new Date().toISOString(),
      pagination: meta ? {
        ...state.pagination,
        total: meta.total || state.pagination.total,
        totalPages: meta.totalPages || state.pagination.totalPages,
        hasNextPage: meta.hasNext !== false && (meta.total || 0) > state.pagination.limit,
      } : state.pagination,
    }));
    get().computeDerivedData();
  },
  
  setAlerts: (alerts) => set({ alerts }),
  setCases: (cases) => set({ cases }),
  
  setFilter: (key, value) => {
    set((state) => ({ filters: { ...state.filters, [key]: value } }));
    get().computeDerivedData();
  },
  
  resetFilters: () => {
    set({ filters: defaultFilters });
    get().computeDerivedData();
  },
  
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setDataSource: (source) => set({ dataSource: source }),
  setSelectedUser: (userId) => set({ selectedUserId: userId }),
  setSelectedTransaction: (txId) => set({ selectedTransactionId: txId }),
  
  filterByRiskLevel: (riskLevel) => {
    set((state) => ({ filters: { ...state.filters, riskLevel } }));
    get().computeDerivedData();
  },
  filterByLocation: (location) => {
    set((state) => ({ filters: { ...state.filters, location } }));
    get().computeDerivedData();
  },
  filterByDateRange: (dateRange) => {
    set((state) => ({ filters: { ...state.filters, dateRange } }));
    get().computeDerivedData();
  },
  filterByDetectionMethod: (detectionMethod) => {
    set((state) => ({ filters: { ...state.filters, detectionMethod } }));
    get().computeDerivedData();
  },
  setAmountRange: (amountMin, amountMax) => {
    set((state) => ({ filters: { ...state.filters, amountMin, amountMax } }));
    get().computeDerivedData();
  },
  setSearchQuery: (search) => {
    set((state) => ({ filters: { ...state.filters, search } }));
    get().computeDerivedData();
  },
  
  loadMoreTransactions: async () => {
    const { pagination, filters } = get();
    if (!pagination.hasNextPage || pagination.loadingMore) return;
    
    set((state) => ({ pagination: { ...state.pagination, loadingMore: true } }));
    
    try {
      const nextPage = pagination.page + 1;
      const params = new URLSearchParams({
        page: nextPage.toString(),
        limit: pagination.limit.toString(),
      });
      
      if (filters.riskLevel && filters.riskLevel !== "all") params.set("riskLevel", filters.riskLevel);
      if (filters.search) params.set("search", filters.search);
      if (filters.location) params.set("location", filters.location);
      
      const res = await fetch(`/api/transactions?${params}`);
      if (!res.ok) throw new Error("Failed to load more transactions");
      
      const data = await res.json();
      const newTransactions = data.data || data;
      const meta = data.meta || {};
      
      set((state) => ({
        transactions: [...state.transactions, ...newTransactions],
        pagination: {
          ...state.pagination,
          page: nextPage,
          total: meta.total || state.pagination.total,
          totalPages: meta.totalPages || state.pagination.totalPages,
          hasNextPage: meta.hasNext !== false && (meta.total || 0) > nextPage * pagination.limit,
          loadingMore: false,
        },
      }));
      
      get().computeDerivedData();
    } catch (error) {
      console.error("Failed to load more transactions:", error);
      set((state) => ({ pagination: { ...state.pagination, loadingMore: false } }));
    }
  },
  
  resetPagination: () => {
    set((state) => ({
      pagination: {
        page: 1,
        limit: 100,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        loadingMore: false,
      },
    }));
  },
  
  computeDerivedData: () => {
    const { transactions, filters } = get();
    const derived = computeDerivedData(transactions, filters);
    set(derived);
  },
  
  updateAlertStatus: (alertId, status, resolvedBy) => set((state) => ({
    alerts: state.alerts.map((a) =>
      a.id === alertId
        ? { 
            ...a, 
            status, 
            resolvedBy, 
            resolvedAt: status === "resolved" ? new Date().toISOString() : undefined 
          }
        : a
    ),
  })),
  
  assignAlert: (alertId, assignedTo) => set((state) => ({
    alerts: state.alerts.map((a) =>
      a.id === alertId ? { ...a, assignedTo, status: "reviewed" } : a
    ),
  })),
  
  escalateAlert: (alertId, escalatedTo) => set((state) => ({
    alerts: state.alerts.map((a) =>
      a.id === alertId ? { ...a, escalatedTo, escalatedAt: new Date().toISOString() } : a
    ),
  })),
  
  linkAlertToCase: (alertId, caseId) => set((state) => ({
    alerts: state.alerts.map((a) =>
      a.id === alertId ? { ...a, linkedCaseId: caseId } : a
    ),
  })),
  
  updateCaseStatus: (caseId, status) => set((state) => ({
    cases: state.cases.map((c) =>
      c.id === caseId ? { ...c, status, updatedAt: new Date().toISOString() } : c
    ),
  })),
  
  assignCase: (caseId, assignedTo) => set((state) => ({
    cases: state.cases.map((c) =>
      c.id === caseId ? { ...c, assignedTo, updatedAt: new Date().toISOString() } : c
    ),
  })),
  
  addCaseNote: (caseId, note) => set((state) => ({
    cases: state.cases.map((c) =>
      c.id === caseId
        ? {
            ...c,
            notes: [
              ...c.notes,
              {
                ...note,
                id: `note-${Date.now()}`,
                caseId,
                timestamp: new Date().toISOString(),
              },
            ],
            updatedAt: new Date().toISOString(),
          }
        : c
    ),
  })),
  
  addEvidence: (caseId, evidence) => set((state) => ({
    cases: state.cases.map((c) =>
      c.id === caseId
        ? {
            ...c,
            evidence: [
              ...c.evidence,
              {
                ...evidence,
                id: `ev-${Date.now()}`,
                caseId,
                uploadedAt: new Date().toISOString(),
              },
            ],
            updatedAt: new Date().toISOString(),
          }
        : c
    ),
  })),
}));
