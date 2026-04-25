"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Brain, Sparkles, TrendingUp, AlertTriangle, Users, MapPin, RefreshCw, ChevronRight, Shield, Zap, Loader2, Info } from "lucide-react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { useDashboardStore } from "@/lib/store";

const iconMap: Record<string, any> = {
  critical: AlertTriangle,
  high: TrendingUp,
  medium: Users,
  low: MapPin,
};

const colorMap: Record<string, { border: string; icon: string; badge: string; bg: string }> = {
  critical: { border: "border-red-500/30", icon: "text-red-400", badge: "bg-red-500/10 text-red-400", bg: "bg-red-500/5" },
  high: { border: "border-orange-500/30", icon: "text-orange-400", badge: "bg-orange-500/10 text-orange-400", bg: "bg-orange-500/5" },
  medium: { border: "border-yellow-500/30", icon: "text-yellow-400", badge: "bg-yellow-500/10 text-yellow-400", bg: "bg-yellow-500/5" },
};

export function TabAIInsights() {
  const { insights, kpis, loading, dataSource } = useDashboardStore();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };

  if (loading && !insights.length) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const recommendations = kpis ? [
    { icon: Shield, label: "Review Critical Alerts", desc: `${kpis.criticalCount} critical alerts memerlukan perhatian`, severity: "critical", count: kpis.criticalCount },
    { icon: AlertTriangle, label: "Investigate High Risk", desc: `${kpis.highCount} high alerts perlu investigasi`, severity: "high", count: kpis.highCount },
    { icon: Zap, label: "Monitor Fraud Rate", desc: `Fraud rate saat ini ${kpis.fraudRate.toFixed(2)}%`, severity: "high", count: null },
    { icon: Brain, label: "Analyze Patterns", desc: `${kpis.totalTransactions} transaksi untuk dianalisis`, severity: "medium", count: null },
  ] : [];

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Demo Mode Badge */}
      {dataSource === "mock" && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-medium">
          <Info className="w-3.5 h-3.5" />
          Demo Mode - Using mock data
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 to-transparent p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 flex items-center justify-center">
              <Brain className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-sm font-bold text-[#e2e8f0]">AI Analysis Summary</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">HYBRID MODE</span>
              </div>
              <p className="text-xs text-[#64748b]">Generated: Hari ini, 13:30 WIB • Model: Sentinel AI v3.0 + Z-Score + Isolation Forest</p>
            </div>
          </div>
          <button onClick={handleRefresh} className={cn("flex items-center gap-2 px-3 py-2 rounded-xl text-xs bg-[#111827] border border-[#1e2d45] text-[#64748b] hover:text-cyan-400 transition-all", loading && "opacity-50")}>
            <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
            Regenerate
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
          {[
            { label: "Pattern Terdeteksi", value: "7", color: "text-red-400" },
            { label: "Confidence Rata-rata", value: "89%", color: "text-cyan-400" },
            { label: "Akun Berisiko", value: "12", color: "text-orange-400" },
            { label: "Nilai Termonitor", value: "Rp 4.8M", color: "text-emerald-400" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-[#0d1626]/60 rounded-xl p-3">
              <p className="text-xs text-[#64748b] mb-1">{label}</p>
              <p className={cn("text-lg font-bold", color)}>{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Detected Insights */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-[#475569]">Detected Insights</h3>
        {insights.map((insight: any) => {
          const Icon = iconMap[insight.type] || AlertTriangle;
          const colors = colorMap[insight.type] || colorMap.medium;
          return (
            <div key={insight.id} className={cn("rounded-2xl border p-4", colors.border, colors.bg)}>
              <div className="flex items-start gap-3">
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0", colors.badge)}>
                  <Icon className={cn("w-4 h-4", colors.icon)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-sm font-semibold text-[#e2e8f0]">{insight.title}</h4>
                    <RiskBadge value={insight.type} />
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed mb-2">{insight.summary}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {insight.tags.map((tag: string) => (
                      <span key={tag} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#1a2235] text-[#64748b] border border-[#1e2d45]">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className="text-[10px] text-[#475569]">Confidence</span>
                  <span className="text-sm font-bold text-[#e2e8f0]">{insight.confidence}%</span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[#1e2d45] flex items-center justify-between">
                <span className="text-xs text-[#64748b]">Action: {insight.action}</span>
                <button className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors">
                  Details <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recommendations */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-[#475569] mb-3">Rekomendasi Tindakan</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendations.map((rec: any) => (
            <div key={rec.label} className={cn("rounded-2xl border p-4 flex items-center gap-3", rec.severity === "critical" ? "border-red-500/30 bg-red-500/5" : rec.severity === "high" ? "border-orange-500/30 bg-orange-500/5" : "border-yellow-500/30 bg-yellow-500/5")}>
              <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0", rec.severity === "critical" ? "bg-red-500/10" : rec.severity === "high" ? "bg-orange-500/10" : "bg-yellow-500/10")}>
                <rec.icon className={cn("w-4 h-4", rec.severity === "critical" ? "text-red-400" : rec.severity === "high" ? "text-orange-400" : "text-yellow-400")} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#e2e8f0] mb-0.5">{rec.label}</p>
                <p className="text-xs text-[#64748b]">{rec.desc}</p>
              </div>
              {rec.count !== null && (
                <div className="px-2 py-1 rounded-lg bg-[#0d1626] text-xs font-bold text-[#e2e8f0]">
                  {rec.count}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Explainability */}
      <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-[#e2e8f0]">Explainable AI — Top Risk Case</h3>
        </div>
        <div className="bg-[#0d1626] rounded-xl p-4 border border-[#1e2d45]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-cyan-400">U001 — Andi Prasetyo</span>
            <span className="text-2xl font-bold text-red-400">9.5/10</span>
          </div>
          <p className="text-xs text-[#64748b] mb-3">Risk score 9.5 karena kombinasi faktor berikut:</p>
          <div className="space-y-2">
            {[
              { factor: "Z-Score 8.4 (ambang: 5.0)", weight: 85, color: "#ef4444" },
              { factor: "Circular Transfer (U001→U099→U001)", weight: 95, color: "#ef4444" },
              { factor: "Akun dormant 127 hari lalu aktif", weight: 70, color: "#f59e0b" },
              { factor: "Transfer tengah malam (02:14)", weight: 60, color: "#f59e0b" },
              { factor: "Nominal di atas Q3 + 3×IQR", weight: 78, color: "#ef4444" },
            ].map(({ factor, weight, color }) => (
              <div key={factor}>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-[#64748b]">{factor}</span>
                  <span className="text-[#94a3b8] font-semibold">{weight}%</span>
                </div>
                <div className="h-1.5 bg-[#1a2235] rounded-full">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${weight}%`, background: color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
