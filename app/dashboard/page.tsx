"use client";
import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/shell";
import { TabOverview } from "@/components/dashboard/tab-overview";
import { TabAnalytics } from "@/components/dashboard/tab-analytics";
import { TabTransactions } from "@/components/dashboard/tab-transactions";
import { TabGraph } from "@/components/dashboard/tab-graph";
import { TabAIInsights } from "@/components/dashboard/tab-ai-insights";
import { cn } from "@/lib/utils";
import { useDashboardStore } from "@/lib/store";
import { generateDeterministicData } from "@/lib/seed";
import type { DateRange, RiskLevel, DetectionMethod } from "@/types";

const tabs = [
  { id: "overview",      label: "Overview",      desc: "Kondisi sistem" },
  { id: "analytics",    label: "Analytics",     desc: "Charts & trends" },
  { id: "transactions", label: "Transactions",  desc: "Tabel data" },
  { id: "graph",        label: "Graph",         desc: "Network viz" },
  { id: "ai-insights",  label: "AI Insights",   desc: "AI analysis" },
];

const dateOptions: Record<string, DateRange> = {
  "Hari Ini": "today",
  "7 Hari": "7d",
  "30 Hari": "30d",
  "90 Hari": "90d",
};

const riskOptions: Record<string, RiskLevel | "all"> = {
  "Semua": "all",
  "Critical": "critical",
  "High": "high",
  "Medium": "medium",
  "Low": "low",
};

const locationOptions: Record<string, string> = {
  "Semua Kota": "all",
  "Jakarta Selatan": "Jakarta Selatan",
  "Jakarta Utara": "Jakarta Utara",
  "Jakarta Barat": "Jakarta Barat",
  "Jakarta Timur": "Jakarta Timur",
  "Bandung": "Bandung",
  "Surabaya": "Surabaya",
  "Medan": "Medan",
};

const methodOptions: Record<string, DetectionMethod | "all"> = {
  "Semua": "all",
  "Z-Score": "z-score",
  "IQR": "iqr",
  "Isolation Forest": "isolation-forest",
  "Circular": "circular",
  "Hybrid": "hybrid",
};

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const { 
    setTransactions, 
    setAlerts, 
    setCases, 
    filters, 
    setFilter, 
    kpis, 
    loading, 
    setLoading, 
    setError, 
    setDataSource,
    dataSource 
  } = useDashboardStore();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Try to fetch from API - get all 25k for accurate KPIs
        const res = await fetch("/api/transactions?page=1&limit=25000");
        if (!res.ok) {
          const errorText = await res.text();
          console.error("API error:", res.status, errorText);
          throw new Error(`API request failed: ${res.status} ${errorText}`);
        }
        const data = await res.json();
        const transactions = data.data || data;
        const meta = data.meta || {};
        setTransactions(transactions, meta);
        setDataSource("database");

        // Also fetch alerts and cases
        try {
          const alertsRes = await fetch("/api/alerts?limit=100");
          if (alertsRes.ok) {
            const alertsData = await alertsRes.json();
            setAlerts(alertsData.data || alertsData);
          }
        } catch (e) {
          console.error("Failed to fetch alerts:", e);
        }

        try {
          const casesRes = await fetch("/api/cases?limit=50");
          if (casesRes.ok) {
            const casesData = await casesRes.json();
            setCases(casesData.data || casesData);
          }
        } catch (e) {
          console.error("Failed to fetch cases:", e);
        }
      } catch (e) {
        console.error("Failed to fetch from API, using mock data:", e);
        // Fallback to mock data
        const { transactions, alerts, cases } = generateDeterministicData(500);
        setTransactions(transactions);
        setAlerts(alerts);
        setCases(cases);
        setDataSource("mock");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [setTransactions, setAlerts, setCases, setLoading, setError, setDataSource]);

  return (
    <Shell title="Dashboard" subtitle="Sentinel Audit Platform — Real-time Financial Crime Detection">
      {/* Global Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 mb-5 p-3 rounded-2xl bg-[#111827] border border-[#1e2d45]">
        <div className="flex items-center gap-2 text-xs text-[#64748b]">
          <span className="font-semibold text-[#e2e8f0]">Filter:</span>
        </div>
        {[
          { label: "Date", options: Object.keys(dateOptions), map: dateOptions, key: "dateRange" as const },
          { label: "Risk", options: Object.keys(riskOptions), map: riskOptions, key: "riskLevel" as const },
          { label: "Lokasi", options: Object.keys(locationOptions), map: locationOptions, key: "location" as const },
          { label: "Metode", options: Object.keys(methodOptions), map: methodOptions, key: "detectionMethod" as const },
        ].map(({ label, options, map, key }) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className="text-[10px] text-[#475569] font-semibold uppercase">{label}:</span>
            <select 
              className="text-xs bg-[#0d1626] border border-[#1e2d45] text-[#94a3b8] rounded-lg px-2 py-1 focus:outline-none focus:border-cyan-500/50"
              value={Object.entries(map).find(([k, v]) => v === filters[key])?.[0] || options[0]}
              onChange={(e) => setFilter(key, map[e.target.value])}
            >
              {options.map(o => <option key={o}>{o}</option>)}
            </select>
          </div>
        ))}
        <div className="ml-auto flex items-center gap-2">
          {dataSource === "mock" && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
              Demo Mode
            </span>
          )}
          <span className="relative flex w-2 h-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-[10px] text-emerald-400 font-medium">Live — {kpis?.totalTransactions || 0} tx, {kpis?.totalAlerts || 0} alerts</span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 mb-5 bg-[#111827] border border-[#1e2d45] rounded-2xl p-1">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-1 flex flex-col items-center gap-0.5 py-2.5 px-3 rounded-xl text-xs font-medium transition-all duration-200",
              activeTab === tab.id
                ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25 shadow-[0_0_12px_rgba(6,182,212,0.1)]"
                : "text-[#64748b] hover:text-[#94a3b8] hover:bg-[#1a2235]"
            )}
          >
            <span className="font-semibold">{tab.label}</span>
            <span className={cn("text-[9px] hidden md:block", activeTab === tab.id ? "text-cyan-500/70" : "text-[#334155]")}>
              {tab.desc}
            </span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div key={activeTab}>
        {activeTab === "overview"      && <TabOverview />}
        {activeTab === "analytics"     && <TabAnalytics />}
        {activeTab === "transactions"  && <TabTransactions />}
        {activeTab === "graph"         && <TabGraph />}
        {activeTab === "ai-insights"   && <TabAIInsights />}
      </div>
    </Shell>
  );
}
