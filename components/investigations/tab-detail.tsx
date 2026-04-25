"use client";
import { formatCurrency, cn } from "@/lib/utils";
import { RiskBadge } from "@/components/ui/risk-badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { InvestigationCase } from "@/types";
import { User, MapPin, TrendingUp, Clock, Shield, AlertTriangle, Smartphone, Globe } from "lucide-react";

interface Props { selectedCase: InvestigationCase | null; }

const suspiciousEvents = [
  { icon: TrendingUp, label: "Z-Score Tinggi", desc: "Nilai transaksi 8.4× standar deviasi di atas rata-rata", severity: "critical" },
  { icon: AlertTriangle, label: "Circular Transfer", desc: "Pola A→B→A terdeteksi dalam 30 menit", severity: "critical" },
  { icon: Clock, label: "Aktivitas Tengah Malam", desc: "Transaksi besar pukul 02:14 WIB di luar jam normal", severity: "high" },
  { icon: Globe, label: "Cross-Region Jump", desc: "Aktivitas dari Jakarta dan Surabaya dalam 5 menit", severity: "high" },
  { icon: Smartphone, label: "Multiple Devices", desc: "3 perangkat berbeda digunakan dalam 2 jam", severity: "medium" },
  { icon: User, label: "Akun Dormant Reaktivasi", desc: "Tidak aktif 127 hari, lalu transaksi Rp 450jt", severity: "high" },
];

const sColors: Record<string, string> = {
  critical: "border-red-500/30 bg-red-500/5 text-red-400",
  high: "border-orange-500/30 bg-orange-500/5 text-orange-400",
  medium: "border-yellow-500/30 bg-yellow-500/5 text-yellow-400",
};

export function TabDetail({ selectedCase }: Props) {
  if (!selectedCase) return (
    <EmptyState variant="no-results" title="Pilih Case" description="Klik salah satu case dari tab Cases untuk melihat detail investigasi." />
  );

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Profile Header */}
      <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500/20 to-orange-500/20 border border-red-500/30 flex items-center justify-center">
              <User className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#e2e8f0]">{selectedCase.userName}</h3>
              <p className="text-xs text-[#64748b]">{selectedCase.userId} • {selectedCase.location}</p>
              <div className="flex items-center gap-2 mt-1">
                <RiskBadge value={selectedCase.riskLevel} size="md" />
                <RiskBadge value={selectedCase.status} size="md" />
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#64748b] mb-1">Risk Score</p>
            <p className="text-4xl font-black text-red-400">{selectedCase.riskScore}</p>
            <p className="text-[10px] text-[#475569]">out of 10</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Total Transaksi", value: selectedCase.totalTx, icon: TrendingUp, color: "text-cyan-400" },
            { label: "Total Amount", value: formatCurrency(selectedCase.totalAmount), icon: Shield, color: "text-emerald-400" },
            { label: "Dibuat", value: selectedCase.createdAt.split(" ")[0], icon: Clock, color: "text-[#94a3b8]" },
            { label: "Assigned To", value: selectedCase.assignedTo, icon: User, color: "text-purple-400" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-[#0d1626] rounded-xl p-3 border border-[#1e2d45]">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Icon className={cn("w-3 h-3", color)} />
                <p className="text-[10px] text-[#475569] uppercase tracking-wider">{label}</p>
              </div>
              <p className="text-sm font-semibold text-[#e2e8f0]">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Suspicious Events */}
      <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
        <div className="px-5 py-3 border-b border-[#1e2d45]">
          <h3 className="text-sm font-semibold text-[#e2e8f0]">Suspicious Events Terdeteksi</h3>
          <p className="text-xs text-[#64748b]">{suspiciousEvents.length} indikator fraud ditemukan</p>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {suspiciousEvents.map(({ icon: Icon, label, desc, severity }) => (
            <div key={label} className={cn("flex items-start gap-3 rounded-xl border p-3", sColors[severity])}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-current/10">
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-xs font-semibold">{label}</p>
                <p className="text-[10px] opacity-70 mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 flex-wrap">
        {[
          { label: "Freeze Account", color: "bg-red-500 hover:bg-red-400 text-white" },
          { label: "Escalate Case", color: "bg-orange-500 hover:bg-orange-400 text-white" },
          { label: "Generate SAR", color: "bg-[#1a2235] border border-[#1e2d45] text-[#94a3b8] hover:text-[#e2e8f0]" },
          { label: "Close Case", color: "bg-[#1a2235] border border-[#1e2d45] text-emerald-400 hover:bg-emerald-500/10" },
        ].map(({ label, color }) => (
          <button key={label} className={cn("px-4 py-2 rounded-xl text-xs font-semibold transition-all", color)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
