"use client";
import { KPICard } from "@/components/ui/kpi-card";
import { RiskBadge } from "@/components/ui/risk-badge";
import { activityFeed } from "@/data/dummy";
import { formatCurrency, cn } from "@/lib/utils";
import { Play, Upload, FileText, SlidersHorizontal, AlertTriangle, CheckCircle2, Info, Loader2, Download } from "lucide-react";
import { useDashboardStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useState } from "react";

const quickActions = [
  { icon: Play, label: "Run Audit", color: "bg-cyan-500 hover:bg-cyan-400", textColor: "text-white" },
  { icon: Upload, label: "Upload CSV", color: "bg-[#1a2235] hover:bg-[#243450] border border-[#1e2d45]", textColor: "text-[#94a3b8]" },
  { icon: FileText, label: "Export Report", color: "bg-[#1a2235] hover:bg-[#243450] border border-[#1e2d45]", textColor: "text-[#94a3b8]" },
  { icon: SlidersHorizontal, label: "Adjust Threshold", color: "bg-[#1a2235] hover:bg-[#243450] border border-[#1e2d45]", textColor: "text-[#94a3b8]" },
];

const feedIcons: Record<string, { icon: typeof AlertTriangle; color: string }> = {
  alert: { icon: AlertTriangle, color: "text-red-400" },
  cluster: { icon: AlertTriangle, color: "text-orange-400" },
  upload: { icon: Upload, color: "text-cyan-400" },
  case: { icon: FileText, color: "text-purple-400" },
  export: { icon: FileText, color: "text-slate-400" },
  login: { icon: CheckCircle2, color: "text-emerald-400" },
};

export function TabOverview() {
  const { kpis, loading, dataSource, riskDistribution, transactions } = useDashboardStore();
  const router = useRouter();
  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  if (loading && !kpis) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const kpiCards = kpis ? [
    { label: "Total Transaksi", value: kpis.totalTransactions.toLocaleString(), change: 0, changeType: "increase" as const, icon: "activity", color: "cyan" as const, subtitle: "Total" },
    { label: "Alerts Hari Ini", value: kpis.totalAlerts.toLocaleString(), change: 0, changeType: "increase" as const, icon: "alert", color: "red" as const, subtitle: `${kpis.criticalCount} critical` },
    { label: "Amount Monitored", value: formatCurrency(kpis.totalAmount), change: 0, changeType: "increase" as const, icon: "dollar", color: "green" as const, subtitle: "Total" },
    { label: "Unique Users", value: kpis.uniqueUsers.toLocaleString(), change: 0, changeType: "decrease" as const, icon: "users", color: "purple" as const, subtitle: "Aktif" },
    { label: "Fraud Rate", value: `${kpis.fraudRate.toFixed(2)}%`, icon: "shield", color: "green" as const, subtitle: "Dari total tx" },
    { label: "System Health", value: `${kpis.systemHealth}%`, icon: "cpu", color: "cyan" as const, subtitle: "Operational" },
  ] : [];

  const alertSummary = riskDistribution.map((r: any) => ({
    level: r.level.toLowerCase(),
    count: r.count,
    label: `${r.level} Alerts`,
    desc: r.level === "CRITICAL" ? "Butuh tindakan segera" : r.level === "HIGH" ? "Perlu investigasi" : r.level === "MEDIUM" ? "Dalam pemantauan" : "Sudah ditinjau",
    color: r.level === "CRITICAL" ? "border-red-500/30 bg-red-500/5" : r.level === "HIGH" ? "border-orange-500/30 bg-orange-500/5" : r.level === "MEDIUM" ? "border-yellow-500/30 bg-yellow-500/5" : "border-emerald-500/30 bg-emerald-500/5",
  }));

  const handleRunAudit = async () => {
    setIsRunningAudit(true);
    try {
      const res = await fetch("/api/analyze", { method: "POST" });
      if (res.ok) {
        alert("Audit berhasil dijalankan!");
      } else {
        alert("Gagal menjalankan audit");
      }
    } catch (error) {
      console.error("Audit error:", error);
      alert("Gagal menjalankan audit");
    } finally {
      setIsRunningAudit(false);
    }
  };

  const handleExportReport = () => {
    setIsExporting(true);
    try {
      // Generate CSV
      const headers = ["ID", "Sender", "Receiver", "Amount", "Timestamp", "Location", "Risk Score", "Risk Level", "Status"];
      const rows = transactions.map(t => [
        t.id,
        t.senderName,
        t.receiverName,
        t.amount,
        t.timestamp,
        t.location,
        t.riskScore,
        t.riskLevel,
        t.status
      ]);
      const csvContent = [headers, ...rows].map(row => row.join(",")).join("\n");
      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sentinel-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export error:", error);
      alert("Gagal export report");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Demo Mode Badge */}
      {dataSource === "mock" && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-medium">
          <Info className="w-3.5 h-3.5" />
          Demo Mode - Using mock data
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((k: any) => (
          <KPICard key={k.label} {...k} />
        ))}
      </div>

      {/* Quick Actions + Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quick Actions */}
        <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-[#475569] mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map(({ icon: Icon, label, color, textColor }) => {
              const handleClick = () => {
                if (label === "Run Audit") handleRunAudit();
                else if (label === "Upload CSV") router.push("/upload");
                else if (label === "Export Report") handleExportReport();
                else if (label === "Adjust Threshold") router.push("/settings");
              };
              
              const isLoading = (label === "Run Audit" && isRunningAudit) || (label === "Export Report" && isExporting);
              const ButtonIcon = isLoading ? Loader2 : Icon;
              
              return (
                <button
                  key={label}
                  onClick={handleClick}
                  disabled={isLoading}
                  className={cn("flex items-center gap-2 px-3 py-3 rounded-xl text-xs font-medium transition-all", color, textColor, isLoading && "opacity-50 cursor-not-allowed")}
                >
                  <ButtonIcon className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} />
                  {label}
                </button>
              );
            })}
          </div>

          {/* System Status Panel */}
          <div className="mt-4 pt-4 border-t border-[#1e2d45] space-y-2">
            {[
              { label: "PostgreSQL", status: dataSource === "database" ? "online" : "offline" },
              { label: "AI Engine", status: "online" },
              { label: "Data Source", status: dataSource },
            ].map(({ label, status }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-xs text-[#64748b]">{label}</span>
                <div className="flex items-center gap-1.5">
                  <span className="relative flex w-1.5 h-1.5">
                    <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full", status === "online" ? "bg-emerald-400" : "bg-red-400 opacity-75")}></span>
                    <span className={cn("relative inline-flex rounded-full h-1.5 w-1.5", status === "online" ? "bg-emerald-500" : "bg-red-500")}></span>
                  </span>
                  <span className={cn("text-[10px] font-medium capitalize", status === "online" ? "text-emerald-400" : "text-red-400")}>{status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Activity Feed */}
        <div className="lg:col-span-2 rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1e2d45]">
            <div className="flex items-center gap-2">
              <span className="relative flex w-2 h-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              <h3 className="text-xs font-semibold text-[#e2e8f0]">Live Activity Feed</h3>
            </div>
            <span className="text-[10px] text-[#475569]">Auto-refresh 30s</span>
          </div>
          <div className="overflow-y-auto max-h-[320px]">
            {activityFeed.map((item, i) => {
              const conf = feedIcons[item.type] ?? feedIcons.login;
              const FIcon = conf.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 px-5 py-3 border-b border-[#1e2d45]/50 hover:bg-[#1a2235] transition-colors"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className={cn("w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5",
                    item.severity === "critical" ? "bg-red-500/10" :
                    item.severity === "high" ? "bg-orange-500/10" : "bg-[#1a2235]"
                  )}>
                    <FIcon className={cn("w-3 h-3", conf.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#94a3b8] leading-relaxed">{item.message}</p>
                  </div>
                  <span className="text-[10px] text-[#475569] font-mono flex-shrink-0 mt-0.5">{item.time}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alert Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {alertSummary.map(({ level, count, label, desc, color }: any) => (
          <div key={level} className={cn("rounded-2xl border p-4 flex items-center gap-4", color)}>
            <div className="text-2xl font-bold text-[#e2e8f0]">{count}</div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <RiskBadge value={level} />
              </div>
              <p className="text-[10px] text-[#64748b]">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
