"use client";
import { useState, useEffect, useRef } from "react";
import { Shell } from "@/components/layout/shell";
import { TabCases } from "@/components/investigations/tab-cases";
import { TabDetail } from "@/components/investigations/tab-detail";
import { TabTimeline } from "@/components/investigations/tab-timeline";
import { TabNetwork } from "@/components/investigations/tab-network";
import { TabNotes } from "@/components/investigations/tab-notes";
import { TabEvidence } from "@/components/investigations/tab-evidence";
import { cn } from "@/lib/utils";
import type { InvestigationCase } from "@/types";
import { FolderOpen } from "lucide-react";
import { useDashboardStore } from "@/lib/store";

const tabs = [
  { id: "cases",    label: "Cases",    desc: "Case list" },
  { id: "detail",   label: "Detail",   desc: "User profile" },
  { id: "timeline", label: "Timeline", desc: "Activity log" },
  { id: "network",  label: "Network",  desc: "Graph viz" },
  { id: "notes",    label: "Notes",    desc: "Auditor notes" },
  { id: "evidence", label: "Evidence", desc: "File uploads" },
];

export default function InvestigationsPage() {
  const { cases, setCases } = useDashboardStore();
  const [activeTab, setActiveTab] = useState("cases");
  const [selectedCase, setSelectedCase] = useState<InvestigationCase | null>(null);
  const hasFetched = useRef(false);

  // Fetch cases only once on mount
  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetch("/api/cases?limit=50")
        .then(res => res.json())
        .then(data => {
          const casesData = data.data || data;
          setCases(casesData);
        })
        .catch(err => console.error("Failed to fetch cases:", err));
    }
  }, []);

  const handleSelect = (c: InvestigationCase) => { setSelectedCase(c); setActiveTab("detail"); };

  return (
    <Shell title="Investigations" subtitle="Case management & fraud investigation workspace">
      {/* Selected case banner */}
      {selectedCase && (
        <div className="flex items-center gap-3 mb-4 px-4 py-3 rounded-2xl bg-cyan-500/5 border border-cyan-500/20 animate-fadeIn">
          <FolderOpen className="w-4 h-4 text-cyan-400 flex-shrink-0"/>
          <span className="text-xs text-cyan-400 font-semibold">{selectedCase.id}</span>
          <span className="text-xs text-[#64748b]">—</span>
          <span className="text-xs text-[#94a3b8]">{selectedCase.userName}</span>
          <span className="text-xs text-[#475569]">Risk: <span className="font-bold text-[#e2e8f0]">{selectedCase.riskScore}</span></span>
          <button onClick={() => { setSelectedCase(null); setActiveTab("cases"); }}
            className="ml-auto text-[10px] text-[#475569] hover:text-[#94a3b8] transition-colors">
            × Tutup case
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-[#111827] border border-[#1e2d45] rounded-2xl p-1">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-1 flex flex-col items-center gap-0.5 py-2.5 px-2 rounded-xl text-xs font-semibold transition-all",
              activeTab === tab.id
                ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25"
                : "text-[#64748b] hover:text-[#94a3b8] hover:bg-[#1a2235]"
            )}>
            <span>{tab.label}</span>
            <span className={cn("text-[9px] hidden md:block", activeTab === tab.id ? "text-cyan-500/60" : "text-[#334155]")}>
              {tab.desc}
            </span>
          </button>
        ))}
      </div>

      <div key={activeTab + (selectedCase?.id ?? "")}>
        {activeTab === "cases"    && <TabCases onSelectCase={handleSelect} selectedId={selectedCase?.id} />}
        {activeTab === "detail"   && <TabDetail selectedCase={selectedCase} />}
        {activeTab === "timeline" && <TabTimeline selectedCase={selectedCase} />}
        {activeTab === "network"  && <TabNetwork selectedCase={selectedCase} />}
        {activeTab === "notes"    && <TabNotes selectedCase={selectedCase} />}
        {activeTab === "evidence" && <TabEvidence selectedCase={selectedCase} />}
      </div>
    </Shell>
  );
}
