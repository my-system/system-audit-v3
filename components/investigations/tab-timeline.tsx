"use client";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import type { InvestigationCase } from "@/types";
import { ArrowUpRight, ArrowDownLeft, LogIn, LogOut, AlertTriangle, Smartphone } from "lucide-react";

interface Props { selectedCase: InvestigationCase | null; }

const timelineEvents = [
  { time: "02:14", date: "2026-04-23", type: "login", icon: LogIn, label: "Login dari perangkat baru", desc: "IP: 103.28.44.12 • Jakarta Barat • Chrome/Win11", color: "text-cyan-400", bg: "bg-cyan-500/10" },
  { time: "02:17", date: "2026-04-23", type: "tx-out", icon: ArrowUpRight, label: "Transfer Rp 565jt ke U043 (Wahyu Setiawan)", desc: "TX011 • Risk Score: 9.8 • Z-Score: 9.7 • FLAGGED", color: "text-red-400", bg: "bg-red-500/10", flagged: true },
  { time: "02:44", date: "2026-04-23", type: "alert", icon: AlertTriangle, label: "Alert CRITICAL dibuat otomatis", desc: "AI Engine mendeteksi anomali — alerted ke auditor", color: "text-orange-400", bg: "bg-orange-500/10" },
  { time: "09:00", date: "2026-04-23", type: "tx-out", icon: ArrowUpRight, label: "Transfer Rp 450jt ke U099 (Budi Santoso)", desc: "TX001 • Risk Score: 9.2 • Z-Score: 8.4 • FLAGGED", color: "text-red-400", bg: "bg-red-500/10", flagged: true },
  { time: "09:10", date: "2026-04-23", type: "tx-out", icon: ArrowUpRight, label: "Transfer Rp 249jt ke U045 (Citra Dewi)", desc: "TX002 • Risk Score: 8.7 • Circular pattern detected", color: "text-red-400", bg: "bg-red-500/10", flagged: true },
  { time: "09:30", date: "2026-04-23", type: "tx-in", icon: ArrowDownLeft, label: "Terima Rp 448jt dari U099 (Budi Santoso)", desc: "TX003 • CIRCULAR FLOW CONFIRMED • Z-Score: 9.1", color: "text-red-400", bg: "bg-red-500/10", flagged: true },
  { time: "09:35", date: "2026-04-23", type: "alert", icon: AlertTriangle, label: "Case CASE-001 dibuat — Investigasi dimulai", desc: "Assigned to: Rudi Hartanto • Status: Investigating", color: "text-orange-400", bg: "bg-orange-500/10" },
  { time: "10:12", date: "2026-04-23", type: "device", icon: Smartphone, label: "Login dari perangkat ke-3 dalam 2 jam", desc: "IP: 180.244.12.88 • Surabaya • iOS Safari", color: "text-yellow-400", bg: "bg-yellow-500/10" },
  { time: "13:15", date: "2026-04-23", type: "logout", icon: LogOut, label: "Logout dari semua sesi", desc: "Sesi diakhiri dari 3 perangkat sekaligus", color: "text-slate-400", bg: "bg-slate-500/10" },
];

export function TabTimeline({ selectedCase }: Props) {
  if (!selectedCase) return (
    <EmptyState variant="no-results" title="Pilih Case" description="Pilih case terlebih dahulu untuk melihat timeline aktivitas." />
  );

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#e2e8f0]">Timeline Aktivitas — {selectedCase.userName}</h3>
          <p className="text-xs text-[#64748b]">{timelineEvents.length} events • 23 April 2026</p>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-[#64748b]">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500"></span>Flagged</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-500"></span>Normal</span>
        </div>
      </div>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-[22px] top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[#1e2d45] to-transparent" />

        <div className="space-y-3">
          {timelineEvents.map((evt, i) => {
            const Icon = evt.icon;
            return (
              <div key={i} className="flex items-start gap-4 pl-2 animate-fadeIn" style={{ animationDelay: `${i * 60}ms` }}>
                {/* Icon dot */}
                <div className={cn("relative z-10 w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border border-[#1e2d45]", evt.bg)}>
                  <Icon className={cn("w-4 h-4", evt.color)} />
                  {evt.flagged && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-[#0B1220]" />
                  )}
                </div>

                {/* Content */}
                <div className={cn(
                  "flex-1 rounded-xl border p-3.5 transition-all hover:border-[#243450]",
                  evt.flagged ? "border-red-500/20 bg-red-500/5" : "border-[#1e2d45] bg-[#111827]"
                )}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={cn("text-xs font-semibold", evt.flagged ? "text-red-300" : "text-[#e2e8f0]")}>
                        {evt.label}
                      </p>
                      <p className="text-[10px] text-[#64748b] mt-0.5">{evt.desc}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-mono text-[#475569]">{evt.time}</p>
                      <p className="text-[10px] text-[#334155]">{evt.date}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
