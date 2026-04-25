"use client";
import { useState } from "react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { formatCurrency, cn } from "@/lib/utils";
import { Search, Plus, ChevronRight, User, Clock, TrendingUp, Filter } from "lucide-react";
import { useDashboardStore } from "@/lib/store";
import type { InvestigationCase } from "@/types";

interface Props { onSelectCase: (c: InvestigationCase) => void; selectedId?: string; }

const ASSIGNEES = ["Rudi Hartanto", "Maya Dewi", "Bima Santosa", "Admin Sentinel"];

export function TabCases({ onSelectCase, selectedId }: Props) {
  const { cases } = useDashboardStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");

  const filtered = cases.filter(c =>
    (statusFilter === "all" || c.status === statusFilter) &&
    (riskFilter === "all" || c.riskLevel === riskFilter) &&
    (search === "" ||
      c.userName.toLowerCase().includes(search.toLowerCase()) ||
      c.id.toLowerCase().includes(search.toLowerCase()) ||
      c.userId.toLowerCase().includes(search.toLowerCase()))
  );

  const counts = {
    all: cases.length,
    open: cases.filter(c => c.status === "open").length,
    investigating: cases.filter(c => c.status === "investigating").length,
    escalated: cases.filter(c => c.status === "escalated").length,
    closed: cases.filter(c => c.status === "closed").length,
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Total Cases",   value: cases.length,                                             color: "text-[#e2e8f0]", bg: "bg-[#1a2235]"       },
          { label: "Open",          value: counts.open,                                              color: "text-red-400",   bg: "bg-red-500/10"      },
          { label: "Investigating", value: counts.investigating,                                     color: "text-orange-400",bg: "bg-orange-500/10"   },
          { label: "Escalated",     value: counts.escalated,                                         color: "text-purple-400",bg: "bg-purple-500/10"   },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className={cn("rounded-2xl border border-[#1e2d45] p-4 text-center", bg)}>
            <p className={cn("text-3xl font-black", color)}>{value}</p>
            <p className="text-[10px] text-[#64748b] mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#475569]" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Cari Case ID, User ID, nama..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-[#0d1626] border border-[#1e2d45] text-[#94a3b8] placeholder-[#475569] focus:outline-none focus:border-cyan-500/50 transition-all" />
        </div>
        <div className="flex items-center gap-1.5">
          <Filter className="w-3 h-3 text-[#475569]" />
          {["all","open","investigating","escalated","closed"].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={cn("px-2.5 py-1.5 rounded-xl text-[10px] font-semibold transition-all capitalize",
                statusFilter === s ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                  : "bg-[#0d1626] border border-[#1e2d45] text-[#64748b] hover:text-[#94a3b8]")}>
              {s === "all" ? "Semua" : s}
            </button>
          ))}
        </div>
        <button className="ml-auto flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-cyan-500 text-white hover:bg-cyan-400 transition-all">
          <Plus className="w-3.5 h-3.5" />New Case
        </button>
      </div>

      {/* Cases List */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <div className="text-center py-12 text-[#475569] text-sm">Tidak ada case yang cocok dengan filter.</div>
        )}
        {filtered.map((c, i) => (
          <div key={c.id} onClick={() => onSelectCase(c)}
            className={cn(
              "rounded-2xl border bg-[#111827] p-4 cursor-pointer transition-all duration-200",
              "hover:scale-[1.005] hover:shadow-lg animate-fadeIn",
              selectedId === c.id
                ? "border-cyan-500/40 bg-cyan-500/5 shadow-[0_0_20px_rgba(6,182,212,0.1)]"
                : "border-[#1e2d45] hover:border-[#243450]",
              c.riskLevel === "critical" && "border-l-2 border-l-red-500"
            )}
            style={{ animationDelay: `${i * 40}ms` }}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold",
                  c.riskLevel === "critical" ? "bg-red-500/15 text-red-400 border border-red-500/20"
                    : c.riskLevel === "high" ? "bg-orange-500/15 text-orange-400 border border-orange-500/20"
                      : "bg-[#1a2235] text-[#64748b] border border-[#1e2d45]"
                )}>
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-xs font-mono text-cyan-400 font-semibold">{c.id}</span>
                    <RiskBadge value={c.riskLevel} />
                    <RiskBadge value={c.status} />
                  </div>
                  <p className="text-sm font-bold text-[#e2e8f0]">{c.userName}</p>
                  <p className="text-[10px] text-[#475569] mt-0.5">{c.userId} • {c.location}</p>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-bold text-[#e2e8f0]">{formatCurrency(c.totalAmount)}</p>
                <p className="text-[10px] text-[#64748b]">{c.totalTx} transaksi</p>
                <p className={cn("text-xl font-black mt-1",
                  c.riskScore >= 9 ? "text-red-400" : c.riskScore >= 7 ? "text-orange-400" : "text-yellow-400"
                )}>{c.riskScore}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 mt-3 pt-3 border-t border-[#1e2d45]/50">
              <div className="flex items-center gap-1.5 text-[10px] text-[#64748b]">
                <Clock className="w-3 h-3" />{c.createdAt.split(" ")[0]}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-[#64748b]">
                <User className="w-3 h-3" />{c.assignedTo}
              </div>
              <div className="ml-auto flex items-center gap-2">
                <div className="h-1.5 w-24 bg-[#1a2235] rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${c.riskScore * 10}%`, background: c.riskScore >= 8 ? "#ef4444" : c.riskScore >= 6 ? "#f59e0b" : "#10b981" }} />
                </div>
                <span className="text-xs font-bold text-[#e2e8f0]">{c.riskScore}/10</span>
                <ChevronRight className={cn("w-4 h-4 transition-colors", selectedId === c.id ? "text-cyan-400" : "text-[#475569]")} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
