"use client";
import { ChartCard } from "@/components/ui/chart-card";
import { formatCurrency } from "@/lib/utils";
import { Loader2, Info } from "lucide-react";
import { useDashboardStore } from "@/lib/store";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";

const COLORS = ["#ef4444", "#f59e0b", "#eab308", "#10b981"];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#111827] border border-[#1e2d45] rounded-lg p-2 text-xs">
        <p className="text-[#94a3b8] mb-1">{label}</p>
        {payload.map((entry: any, i: number) => (
          <p key={i} style={{ color: entry.color }}>
            {entry.name}: {entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export function TabAnalytics() {
  const { dailyTrends, hourlyData, riskDistribution, locationData, loading, dataSource } = useDashboardStore();

  if (loading && !dailyTrends.length) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const last14 = dailyTrends.slice(-14).map((d: any) => ({ ...d, date: d.date.slice(5) }));
  const last7hourly = hourlyData.filter((_: any, i: number) => i % 2 === 0);
  const riskDistForPie = riskDistribution.map((r: any) => ({ name: r.level, value: r.count, color: r.color }));

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Demo Mode Badge */}
      {dataSource === "mock" && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-medium">
          <Info className="w-3.5 h-3.5" />
          Demo Mode - Using mock data
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Daily Transaction Trend */}
        <ChartCard title="Tren Transaksi Harian" subtitle="14 hari terakhir" height="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={last14}>
              <defs>
                <linearGradient id="txGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
              <XAxis dataKey="date" stroke="#64748b" tick={{ fill: "#64748b", fontSize: 10 }} />
              <YAxis stroke="#64748b" tick={{ fill: "#64748b", fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="transactions" stroke="#06b6d4" strokeWidth={2} fill="url(#txGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Risk Distribution Pie */}
        <ChartCard title="Distribusi Risiko" subtitle="Alerts by risk level" height="h-[260px]">
          <div className="flex h-full items-center gap-4">
            <ResponsiveContainer width="55%" height="100%">
              <PieChart>
                <Pie data={riskDistForPie} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value">
                  {riskDistForPie.map((entry: any, index: number) => (
                    <Cell key={index} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-3">
              {riskDistForPie.map((d: any) => (
                <div key={d.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="text-xs text-[#94a3b8]">{d.name}</span>
                  </div>
                  <span className="text-xs font-bold text-[#e2e8f0]">{d.value}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#1e2d45]">
                <div className="flex justify-between">
                  <span className="text-xs text-[#64748b]">Total</span>
                  <span className="text-xs font-bold text-[#e2e8f0]">{riskDistForPie.reduce((a: number, b: any) => a + b.value, 0)}</span>
                </div>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Hourly Activity */}
        <ChartCard title="Aktivitas Per Jam" subtitle="Hari ini" height="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={last7hourly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
              <XAxis dataKey="hour" stroke="#64748b" tick={{ fill: "#64748b", fontSize: 10 }} />
              <YAxis stroke="#64748b" tick={{ fill: "#64748b", fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="transactions" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Location Heatmap */}
        <ChartCard title="Top Lokasi Transaksi" subtitle="Volume tertinggi" height="h-[240px]">
          <div className="space-y-2.5 h-full overflow-y-auto pr-1">
            {locationData.map((loc: any, i: number) => {
              const maxTx = locationData[0].transactions;
              const pct = Math.round((loc.transactions / maxTx) * 100);
              return (
                <div key={loc.location}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-[#94a3b8]">{loc.location}</span>
                    <span className="text-xs font-bold text-[#e2e8f0]">{loc.transactions}</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#1a2235] rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-700" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      {/* Amount Trend */}
      <ChartCard title="Nominal Transaksi Harian" subtitle="30 hari terakhir (Rp)" height="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={dailyTrends.map((d: any) => ({ ...d, date: d.date.slice(5), amountM: Math.round(d.amount / 1_000_000) }))}>
            <defs>
              <linearGradient id="amountGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
            <XAxis dataKey="date" stroke="#64748b" tick={{ fill: "#64748b", fontSize: 10 }} />
            <YAxis stroke="#64748b" tick={{ fill: "#64748b", fontSize: 10 }} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="amountM" stroke="#10b981" strokeWidth={2} fill="url(#amountGrad)" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
