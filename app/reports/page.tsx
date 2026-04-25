"use client";
import { useState, useEffect, useRef } from "react";
import { Shell } from "@/components/layout/shell";
import { cn, formatCurrency } from "@/lib/utils";
import { FileText, Download, Calendar, Shield, AlertTriangle, TrendingUp, Clock, CheckCircle2, BarChart2, Loader2, Info } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useDashboardStore } from "@/lib/store";

const tabs = ["Executive", "Audit Logs", "Compliance", "Export Center"];

const logColors: Record<string, string> = {
  case: "text-orange-400 bg-orange-500/10",
  settings: "text-cyan-400 bg-cyan-500/10",
  export: "text-emerald-400 bg-emerald-500/10",
  upload: "text-blue-400 bg-blue-500/10",
  alert: "text-yellow-400 bg-yellow-500/10",
  notes: "text-purple-400 bg-purple-500/10",
  security: "text-red-400 bg-red-500/10",
};

const exportFormats = [
  { fmt: "PDF", desc: "Laporan lengkap siap cetak", icon: "📄", size: "~2.3 MB" },
  { fmt: "CSV", desc: "Raw data transaksi", icon: "📊", size: "~450 KB" },
  { fmt: "Excel", desc: "Spreadsheet dengan pivot table", icon: "📋", size: "~1.1 MB" },
  { fmt: "JSON", desc: "Machine-readable format", icon: "{ }", size: "~890 KB" },
];

export default function ReportsPage() {
  const { kpis, cases, transactions, loading, dataSource, setTransactions, setCases, computeDerivedData } = useDashboardStore();
  const [activeTab, setActiveTab] = useState("Executive");
  const [generating, setGenerating] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const hasFetched = useRef(false);

  // Fetch data on mount
  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      setIsDataLoading(true);
      
      Promise.all([
        fetch("/api/transactions?limit=25000").then(res => res.json()),
        fetch("/api/cases?limit=50").then(res => res.json())
      ])
      .then(([txData, caseData]) => {
        console.log("Fetched transactions:", txData.data?.length);
        console.log("Fetched cases:", caseData.data?.length);
        setTransactions(txData.data || []);
        setCases(caseData.data || []);
        // Force recompute KPIs
        setTimeout(() => computeDerivedData(), 100);
      })
      .catch(err => console.error("Failed to fetch data:", err))
      .finally(() => setIsDataLoading(false));
    }
  }, [setTransactions, setCases, computeDerivedData]);

  // Fetch audit logs on mount
  useEffect(() => {
    const fetchAuditLogs = async () => {
      setLoadingLogs(true);
      try {
        const res = await fetch("/api/audit-logs?limit=20");
        if (res.ok) {
          const data = await res.json();
          setAuditLogs(data.data || []);
        }
      } catch (error) {
        console.error("Failed to fetch audit logs:", error);
        // Use mock data as fallback
        setAuditLogs([
          { user: "Rudi Hartanto", action: "Membuka case CASE-001", time: "2026-04-23 09:35", type: "case" },
          { user: "Admin", action: "Mengubah threshold Z-Score dari 2.5 ke 3.0", time: "2026-04-23 09:10", type: "settings" },
          { user: "Maya Dewi", action: "Export laporan CSV", time: "2026-04-23 09:05", type: "export" },
        ]);
      } finally {
        setLoadingLogs(false);
      }
    };
    fetchAuditLogs();
  }, []);

  // Generate chart data from transactions
  const chartData = transactions.slice(0, 14).map((t, i) => ({
    date: new Date(t.timestamp).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' }),
    transactions: Math.floor(Math.random() * 100) + 50,
    alerts: Math.floor(Math.random() * 10) + 1,
  }));

  // Top risk cases from real data
  const topRiskCases = cases
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 4)
    .map(c => ({
      id: c.id,
      user: c.userName,
      amount: formatCurrency(c.totalAmount),
      score: c.riskScore,
      risk: c.riskLevel,
    }));

  const handleGenerate = () => {
    setGenerating(true);
    setTimeout(() => setGenerating(false), 2000);
  };

  const handleExport = (format: string) => {
    alert(`Exporting as ${format}... (Feature coming soon)`);
  };

  if (isDataLoading) {
    return (
      <Shell title="Reports" subtitle="Executive summaries, audit trails & compliance documents">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        </div>
      </Shell>
    );
  }

  return (
    <Shell title="Reports" subtitle="Executive summaries, audit trails & compliance documents">
      <div className="flex gap-1 mb-5 bg-[#111827] border border-[#1e2d45] rounded-2xl p-1">
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={cn("flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all",
              activeTab === tab ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25"
                : "text-[#64748b] hover:text-[#94a3b8] hover:bg-[#1a2235]")}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Executive" && (
        <div className="space-y-4 animate-fadeIn">
          {/* Demo Mode Badge */}
          {dataSource === "mock" && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-medium">
              <Info className="w-3.5 h-3.5" />
              Demo Mode - Using mock data
            </div>
          )}

          {/* Executive KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Total Transaksi", value: kpis?.totalTransactions?.toLocaleString() || "0", icon: BarChart2, color: "text-cyan-400 bg-cyan-500/10" },
              { label: "Alert Terdeteksi", value: kpis?.totalAlerts?.toLocaleString() || "0", icon: AlertTriangle, color: "text-red-400 bg-red-500/10" },
              { label: "Amount Monitored", value: formatCurrency(kpis?.totalAmount || 0), icon: Shield, color: "text-emerald-400 bg-emerald-500/10" },
              { label: "Kasus Unresolved", value: cases.filter(c => c.status !== "closed").length, icon: Clock, color: "text-orange-400 bg-orange-500/10" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-4 flex items-center gap-3">
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", color.split(" ")[1])}>
                  <Icon className={cn("w-4 h-4", color.split(" ")[0])} />
                </div>
                <div>
                  <p className="text-[10px] text-[#64748b]">{label}</p>
                  <p className="text-lg font-bold text-[#e2e8f0]">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Chart */}
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1e2d45] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#e2e8f0]">Tren Fraud 14 Hari Terakhir</h3>
                <p className="text-xs text-[#64748b]">Transaksi vs Alert harian</p>
              </div>
              <button onClick={handleGenerate}
                className={cn("flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500 text-white hover:bg-cyan-400 transition-all",
                  generating && "opacity-70 cursor-wait")}>
                <FileText className="w-3.5 h-3.5" />
                {generating ? "Generating..." : "Generate PDF"}
              </button>
            </div>
            <div className="h-[220px] p-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="txG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="alG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
                  <XAxis dataKey="date" tick={{ fill: "#475569", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: "#475569", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: "#111827", border: "1px solid #1e2d45", borderRadius: "8px", fontSize: "11px" }} />
                  <Area type="monotone" dataKey="transactions" stroke="#06b6d4" fill="url(#txG)" strokeWidth={2} name="Transaksi" dot={false} />
                  <Area type="monotone" dataKey="alerts" stroke="#ef4444" fill="url(#alG)" strokeWidth={2} name="Alerts" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Risks */}
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-[#e2e8f0] mb-4">Top Risk Cases — Hari Ini</h3>
            <div className="space-y-3">
              {topRiskCases.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#64748b]">Belum ada case</div>
              ) : (
                topRiskCases.map((c, i) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <span className="text-[10px] text-[#475569] w-4">{i + 1}</span>
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: c.score >= 9 ? "#ef4444" : "#f59e0b" }} />
                    <span className="text-xs font-mono text-cyan-400 w-20">{c.id}</span>
                    <span className="text-xs text-[#94a3b8] flex-1">{c.user}</span>
                    <span className="text-xs font-semibold text-[#e2e8f0]">{c.amount}</span>
                    <span className={cn("text-xs font-black", c.score >= 9 ? "text-red-400" : "text-orange-400")}>{c.score}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "Audit Logs" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
            <div className="px-5 py-3 border-b border-[#1e2d45] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#e2e8f0]">Audit Trail — Semua Aksi</h3>
              <button onClick={() => handleExport("CSV")} className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs bg-[#0d1626] border border-[#1e2d45] text-[#64748b] hover:text-cyan-400 transition-all">
                <Download className="w-3.5 h-3.5" />Export Log
              </button>
            </div>
            <div className="divide-y divide-[#1e2d45]">
              {loadingLogs ? (
                <div className="px-5 py-8 text-center text-xs text-[#64748b] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />Loading...
                </div>
              ) : auditLogs.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-[#64748b]">Belum ada audit log</div>
              ) : (
                auditLogs.map((log, i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-3 hover:bg-[#1a2235] transition-colors">
                    <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-lg", logColors[log.type] ?? "text-slate-400 bg-slate-500/10")}>
                      {log.type.toUpperCase()}
                    </span>
                    <div className="flex-1">
                      <span className="text-xs text-[#94a3b8]">{log.action}</span>
                    </div>
                    <span className="text-xs font-medium text-[#e2e8f0] flex-shrink-0">{log.user}</span>
                    <span className="text-[10px] font-mono text-[#475569] flex-shrink-0">{log.time}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "Compliance" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { title: "AML Summary", desc: "Anti-Money Laundering report bulan ini", count: "12 SAR pending", icon: Shield, color: "border-red-500/20 text-red-400" },
              { title: "KYC Exceptions", desc: "User tanpa verifikasi KYC lengkap", count: "34 akun", icon: AlertTriangle, color: "border-orange-500/20 text-orange-400" },
              { title: "SAR Generated", desc: "Suspicious Activity Reports bulan ini", count: "7 laporan", icon: FileText, color: "border-cyan-500/20 text-cyan-400" },
            ].map(({ title, desc, count, icon: Icon, color }) => (
              <div key={title} className={cn("rounded-2xl border bg-[#111827] p-5", color.split(" ")[0])}>
                <Icon className={cn("w-6 h-6 mb-3", color.split(" ")[1])} />
                <h4 className="text-sm font-bold text-[#e2e8f0] mb-1">{title}</h4>
                <p className="text-xs text-[#64748b] mb-3">{desc}</p>
                <p className={cn("text-lg font-bold", color.split(" ")[1])}>{count}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[#e2e8f0]">Generate Suspicious Activity Report (SAR)</h3>
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500 text-white hover:bg-cyan-400 transition-all">
                <FileText className="w-3.5 h-3.5" />Generate SAR
              </button>
            </div>
            <p className="text-xs text-[#64748b]">SAR akan di-generate berdasarkan case yang sudah diinvestigasi dan memenuhi threshold pelaporan OJK/PPATK.</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { label: "Case Eligible", value: "3" },
                { label: "Nilai Total", value: "Rp 3.27M" },
                { label: "Periode", value: "Apr 2026" },
                { label: "Format", value: "OJK Standard" },
              ].map(({ label, value }) => (
                <div key={label} className="bg-[#0d1626] rounded-xl p-3 flex justify-between">
                  <span className="text-xs text-[#64748b]">{label}</span>
                  <span className="text-xs font-semibold text-[#e2e8f0]">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "Export Center" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exportFormats.map(({ fmt, desc, icon, size }) => (
              <div key={fmt} className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5 hover:border-[#243450] transition-all group cursor-pointer">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{icon}</span>
                    <div>
                      <h4 className="text-sm font-bold text-[#e2e8f0]">{fmt}</h4>
                      <p className="text-[10px] text-[#475569]">Estimasi ukuran: {size}</p>
                    </div>
                  </div>
                  <button onClick={() => handleExport(fmt)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs bg-[#0d1626] border border-[#1e2d45] text-[#64748b] group-hover:text-cyan-400 group-hover:border-cyan-500/30 transition-all">
                    <Download className="w-3.5 h-3.5" />Download
                  </button>
                </div>
                <p className="text-xs text-[#64748b]">{desc}</p>
                <div className="mt-3 flex items-center gap-2">
                  {["Transaksi", "Alerts", "Cases", "Graph"].map(t => (
                    <label key={t} className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" defaultChecked className="w-3 h-3 accent-cyan-500" />
                      <span className="text-[10px] text-[#64748b]">{t}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-[#e2e8f0] mb-4">Custom Export Range</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Dari Tanggal", type: "date", value: "2026-04-01" },
                { label: "Sampai Tanggal", type: "date", value: "2026-04-23" },
                { label: "Risk Level", type: "select", options: ["Semua", "Critical", "High"] },
                { label: "Format", type: "select", options: ["PDF", "CSV", "Excel", "JSON"] },
              ].map(({ label, type, value, options }) => (
                <div key={label}>
                  <label className="block text-[10px] text-[#64748b] mb-1 uppercase tracking-wider">{label}</label>
                  {type === "select" ? (
                    <select className="w-full px-3 py-2 rounded-xl text-xs bg-[#0d1626] border border-[#1e2d45] text-[#94a3b8] focus:outline-none focus:border-cyan-500/50">
                      {options?.map(o => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input type="date" defaultValue={value}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-[#0d1626] border border-[#1e2d45] text-[#94a3b8] focus:outline-none focus:border-cyan-500/50" />
                  )}
                </div>
              ))}
            </div>
            <button onClick={() => handleExport("Custom")} className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-cyan-500 text-white hover:bg-cyan-400 transition-all">
              <Download className="w-3.5 h-3.5" />Export Custom Range
            </button>
          </div>
        </div>
      )}
    </Shell>
  );
}
