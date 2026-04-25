"use client";
import { useState, useMemo, useEffect, useRef } from "react";
import { Shell } from "@/components/layout/shell";
import { RiskBadge } from "@/components/ui/risk-badge";
import { cn, formatCurrency } from "@/lib/utils";
import { Bell, CheckCheck, Eye, FolderOpen, Filter, Search, X, Zap, RefreshCw } from "lucide-react";
import { Drawer } from "@/components/shared/drawer";
import { useToast } from "@/components/shared/toast";
import { useDashboardStore } from "@/lib/store";
import type { AlertCenterAlert } from "@/types";

type TabLevel = "critical" | "high" | "medium" | "low" | "resolved";

const RULE_LABELS: Record<string, string> = {
  critical: "Z-Score > 5 | Amount > 500jt | Circular Transfer",
  high:     "Z-Score 3–5 | Velocity Fraud | Location Jump",
  medium:   "Z-Score 2–3 | IQR Outlier | Cluster Anomaly",
  low:      "Z-Score < 2 | Informational Only",
  resolved: "Sudah ditangani & ditutup",
};

const TAB_STYLE: Record<TabLevel, string> = {
  critical: "text-red-400 border-red-500/30 bg-red-500/10",
  high:     "text-orange-400 border-orange-500/30 bg-orange-500/10",
  medium:   "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  low:      "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  resolved: "text-slate-400 border-slate-500/30 bg-slate-500/10",
};

const SCORE_EMOJI: Record<string, string> = { critical:"🔴", high:"🟠", medium:"🟡", low:"🟢", resolved:"✅" };

const DETECTION_BADGES: Record<string, string> = {
  "Z_SCORE":    "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
  "CIRCULAR":   "bg-red-500/10 text-red-400 border border-red-500/20",
  "VELOCITY":   "bg-orange-500/10 text-orange-400 border border-orange-500/20",
  "IQR":        "bg-purple-500/10 text-purple-400 border border-purple-500/20",
  "ISOLATION":  "bg-blue-500/10 text-blue-400 border border-blue-500/20",
  "HYBRID":     "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
};

function getDetectionType(reason: string, method?: string): string {
  if (reason.includes("Circular") || method === "circular") return "CIRCULAR";
  if (reason.includes("Velocity")) return "VELOCITY";
  if (reason.includes("IQR") || method === "iqr") return "IQR";
  if (reason.includes("Isolation") || method === "isolation-forest") return "ISOLATION";
  if (reason.includes("Hybrid") || method === "hybrid") return "HYBRID";
  return "Z_SCORE";
}

export default function AlertsPage() {
  const { success, warning, info } = useToast();
  const { alerts, updateAlertStatus, escalateAlert, assignAlert, setAlerts } = useDashboardStore();
  const [activeTab, setActiveTab] = useState<TabLevel>("critical");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [drawerAlert, setDrawerAlert] = useState<AlertCenterAlert | null>(null);
  const hasFetched = useRef(false);

  // Fetch alerts on mount if store is empty
  useEffect(() => {
    if (!hasFetched.current && alerts.length === 0) {
      hasFetched.current = true;
      fetch("/api/alerts?limit=100")
        .then(res => res.json())
        .then(data => {
          setAlerts(data.data || []);
        })
        .catch(err => console.error("Failed to fetch alerts:", err));
    }
  }, [alerts.length, setAlerts]);

  const counts = useMemo(() => ({
    critical: alerts.filter(a => a.riskLevel === "critical" && a.status !== "resolved").length,
    high:     alerts.filter(a => a.riskLevel === "high"     && a.status !== "resolved").length,
    medium:   alerts.filter(a => a.riskLevel === "medium"   && a.status !== "resolved").length,
    low:      alerts.filter(a => a.riskLevel === "low"      && a.status !== "resolved").length,
    resolved: alerts.filter(a => a.status === "resolved").length,
  }), [alerts]);

  const locations = useMemo(() =>
    ["all", ...Array.from(new Set(alerts.map(a => a.location)))],
    [alerts]
  );

  const filtered = useMemo(() =>
    alerts.filter(a => {
      const tabMatch = activeTab === "resolved" ? a.status === "resolved" : a.riskLevel === activeTab && a.status !== "resolved";
      const searchMatch = !search || a.userName.toLowerCase().includes(search.toLowerCase()) || a.id.toLowerCase().includes(search.toLowerCase()) || a.txId.toLowerCase().includes(search.toLowerCase());
      const locMatch = locationFilter === "all" || a.location === locationFilter;
      return tabMatch && searchMatch && locMatch;
    }), [alerts, activeTab, search, locationFilter]
  );

  const toggleSelect = (id: string) => setSelected(p => {
    const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n;
  });
  const selectAll = () => setSelected(new Set(filtered.map(a => a.id)));
  const clearAll = () => setSelected(new Set());

  const resolveSelected = () => {
    selected.forEach(id => updateAlertStatus(id, "resolved", "Current User"));
    success(`${selected.size} Alert Diselesaikan`, "Alert dipindahkan ke tab Resolved");
    setSelected(new Set());
  };

  const escalateSelected = () => {
    selected.forEach(id => escalateAlert(id, "Compliance Team"));
    warning("Alert Dieskalasi", `${selected.size} alert diteruskan ke Compliance Team`);
    setSelected(new Set());
  };

  const assignSelected = () => {
    selected.forEach(id => assignAlert(id, "Audit Team A"));
    info("Team Assigned", `${selected.size} alert diteruskan ke tim`);
    setSelected(new Set());
  };

  const openCase = (alert: AlertCenterAlert) => {
    info("Case Dibuat", `Case baru dibuka untuk ${alert.userName}`);
    setDrawerAlert(null);
  };

  return (
    <Shell title="Alert Center" subtitle="Real-time anomaly detection & triage system">

      {/* Live Banner */}
      <div className="flex items-center gap-4 mb-5 p-4 rounded-2xl border border-red-500/20 bg-gradient-to-r from-red-500/5 to-transparent">
        <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center flex-shrink-0">
          <Bell className="w-5 h-5 text-red-400"/>
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-[#e2e8f0]">
            {counts.critical} Critical Alert memerlukan tindakan segera
          </p>
          <p className="text-xs text-[#64748b]">
            {counts.critical + counts.high + counts.medium + counts.low} alert aktif •  Auto-refresh 30s
          </p>
        </div>
        <div className="hidden md:flex items-center gap-4 text-xs text-[#64748b]">
          {(["critical","high","medium","low"] as TabLevel[]).map(l => (
            <div key={l} className="flex items-center gap-1.5">
              <span className="text-base">{SCORE_EMOJI[l]}</span>
              <span className="font-bold text-[#e2e8f0]">{counts[l]}</span>
              <span className="capitalize">{l}</span>
            </div>
          ))}
        </div>
        <button className="p-2 rounded-xl bg-[#111827] border border-[#1e2d45] text-[#64748b] hover:text-cyan-400 transition-all">
          <RefreshCw className="w-3.5 h-3.5"/>
        </button>
      </div>

      {/* Rule Info */}
      <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#111827] border border-[#1e2d45] flex items-center gap-2">
        <Zap className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0"/>
        <span className="text-[10px] text-[#475569]">Rule <span className="capitalize font-semibold text-[#64748b]">{activeTab}</span>:</span>
        <span className="text-[10px] text-[#94a3b8]">{RULE_LABELS[activeTab]}</span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-[#111827] border border-[#1e2d45] rounded-2xl p-1">
        {(["critical","high","medium","low","resolved"] as TabLevel[]).map(level => (
          <button key={level} onClick={() => { setActiveTab(level); setSelected(new Set()); }}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold transition-all capitalize",
              activeTab === level ? cn("border", TAB_STYLE[level]) : "text-[#64748b] hover:text-[#94a3b8] hover:bg-[#1a2235]"
            )}>
            <span>{SCORE_EMOJI[level]}</span>
            <span>{level}</span>
            <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center",
              activeTab === level ? "" : "bg-[#1a2235] text-[#64748b]")}>
              {counts[level]}
            </span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#475569]"/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari alert ID, user, TX ID..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-[#0d1626] border border-[#1e2d45] text-[#94a3b8] placeholder-[#475569] focus:outline-none focus:border-cyan-500/50 transition-all"/>
          {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569]"><X className="w-3 h-3"/></button>}
        </div>
        <div className="flex items-center gap-1.5">
          <Filter className="w-3 h-3 text-[#475569]"/>
          <select value={locationFilter} onChange={e => setLocationFilter(e.target.value)}
            className="text-xs bg-[#0d1626] border border-[#1e2d45] rounded-xl px-3 py-2 text-[#94a3b8] focus:outline-none focus:border-cyan-500/50">
            {locations.map(l => <option key={l} value={l}>{l === "all" ? "Semua Lokasi" : l}</option>)}
          </select>
        </div>
        <span className="text-xs text-[#64748b]">
          <span className="font-semibold text-[#e2e8f0]">{filtered.length}</span> alert
        </span>
      </div>

      {/* Bulk Actions */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/20 animate-fadeIn">
          <span className="text-xs text-cyan-400 font-semibold">{selected.size} dipilih</span>
          <div className="flex gap-2 flex-wrap">
            {[
              { label:"Assign Team",    fn: assignSelected, cls:"bg-[#1a2235] border border-[#1e2d45] text-[#94a3b8] hover:text-[#e2e8f0]" },
              { label:"Mark Reviewed",  fn: assignSelected, cls:"bg-[#1a2235] border border-[#1e2d45] text-[#94a3b8] hover:text-[#e2e8f0]" },
              { label:"Escalate",       fn: escalateSelected, cls:"bg-orange-500/20 border border-orange-500/30 text-orange-400 hover:bg-orange-500/30" },
              { label:"Resolve All",    fn: resolveSelected,  cls:"bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/30" },
            ].map(({ label, fn, cls }) => (
              <button key={label} onClick={fn} className={cn("px-3 py-1.5 rounded-xl text-xs font-medium transition-all", cls)}>{label}</button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={selectAll} className="text-[10px] text-cyan-400 hover:text-cyan-300">Pilih semua</button>
            <button onClick={clearAll} className="text-[10px] text-[#64748b] hover:text-[#94a3b8]">Batal</button>
          </div>
        </div>
      )}

      {/* Alert List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <span className="text-4xl mb-3">✅</span>
          <p className="text-base font-semibold text-[#e2e8f0]">Tidak Ada Alert {activeTab.charAt(0).toUpperCase()+activeTab.slice(1)}</p>
          <p className="text-xs text-[#64748b] mt-1">Sistem berjalan normal pada level ini.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((alert, i) => {
            const detType = getDetectionType(alert.reason, alert.detectionMethod);
            const detStyle = DETECTION_BADGES[detType] ?? DETECTION_BADGES.Z_SCORE;
            return (
              <div key={alert.id}
                className={cn(
                  "rounded-2xl border bg-[#111827] p-4 transition-all duration-200 animate-fadeIn",
                  "hover:scale-[1.002] cursor-pointer",
                  selected.has(alert.id) ? "border-cyan-500/40 bg-cyan-500/5" : "border-[#1e2d45] hover:border-[#243450]",
                  alert.riskLevel === "critical" && "border-l-2 border-l-red-500"
                )}
                style={{ animationDelay: `${i * 35}ms` }}
                onClick={() => setDrawerAlert(alert)}
              >
                <div className="flex items-start gap-3">
                  {/* Checkbox */}
                  <div onClick={e => { e.stopPropagation(); toggleSelect(alert.id); }}
                    className={cn("w-4 h-4 rounded mt-1 flex-shrink-0 border-2 flex items-center justify-center cursor-pointer transition-all",
                      selected.has(alert.id) ? "bg-cyan-500 border-cyan-500" : "border-[#334155] hover:border-cyan-500/50")}>
                    {selected.has(alert.id) && <span className="text-white text-[8px]">✓</span>}
                  </div>

                  {/* Score emoji */}
                  <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-xl",
                    alert.riskLevel === "critical" ? "bg-red-500/10"
                      : alert.riskLevel === "high" ? "bg-orange-500/10"
                        : alert.riskLevel === "medium" ? "bg-yellow-500/10"
                          : "bg-emerald-500/10")}>
                    {SCORE_EMOJI[alert.riskLevel]}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-mono text-xs text-cyan-400 font-semibold">{alert.id}</span>
                      <span className="font-mono text-xs text-[#475569]">→ {alert.txId}</span>
                      <RiskBadge value={alert.riskLevel}/>
                      <RiskBadge value={alert.status}/>
                      <span className={cn("text-[9px] font-semibold px-1.5 py-0.5 rounded-lg", detStyle)}>{detType}</span>
                    </div>
                    <p className="text-sm font-bold text-[#e2e8f0] mb-0.5">{alert.userName}</p>
                    <p className="text-xs text-[#64748b] leading-relaxed">{alert.reason}</p>
                    <div className="flex items-center gap-4 mt-2 text-[10px] text-[#475569]">
                      <span>{alert.location}</span>
                      <span className="font-mono">{alert.timestamp}</span>
                    </div>
                  </div>

                  {/* Score + actions */}
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <div className={cn("text-3xl font-black leading-none",
                      alert.score >= 9 ? "text-red-400" : alert.score >= 7 ? "text-orange-400" : alert.score >= 5 ? "text-yellow-400" : "text-emerald-400"
                    )}>
                      {alert.score}
                    </div>
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                      <button onClick={() => setDrawerAlert(alert)} className="p-1.5 rounded-lg hover:bg-cyan-500/10 text-[#64748b] hover:text-cyan-400 transition-all" title="View Detail">
                        <Eye className="w-3.5 h-3.5"/>
                      </button>
                      <button onClick={() => { openCase(alert); }} className="p-1.5 rounded-lg hover:bg-purple-500/10 text-[#64748b] hover:text-purple-400 transition-all" title="Open Case">
                        <FolderOpen className="w-3.5 h-3.5"/>
                      </button>
                      <button onClick={() => {
                        updateAlertStatus(alert.id, "resolved", "Current User");
                        success("Alert Diselesaikan", `${alert.id} dipindahkan ke Resolved`);
                      }} className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-[#64748b] hover:text-emerald-400 transition-all" title="Resolve">
                        <CheckCheck className="w-3.5 h-3.5"/>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Drawer */}
      <Drawer
        open={!!drawerAlert}
        onClose={() => setDrawerAlert(null)}
        title={drawerAlert?.id ?? ""}
        subtitle={`Alert Detail — ${drawerAlert?.userName}`}
        width="w-[480px]"
      >
        {drawerAlert && (
          <div className="space-y-5">
            {/* Score */}
            <div className={cn("rounded-2xl border p-5 text-center",
              drawerAlert.riskLevel === "critical" ? "border-red-500/30 bg-red-500/5"
                : drawerAlert.riskLevel === "high" ? "border-orange-500/30 bg-orange-500/5"
                  : "border-yellow-500/30 bg-yellow-500/5"
            )}>
              <div className={cn("text-6xl font-black mb-1",
                drawerAlert.score >= 9 ? "text-red-400" : drawerAlert.score >= 7 ? "text-orange-400" : "text-yellow-400"
              )}>{drawerAlert.score}</div>
              <RiskBadge value={drawerAlert.riskLevel} size="md"/>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label:"Alert ID",    value:drawerAlert.id },
                { label:"Transaction", value:drawerAlert.txId },
                { label:"User",        value:drawerAlert.userName },
                { label:"User ID",     value:drawerAlert.userId },
                { label:"Location",    value:drawerAlert.location },
                { label:"Timestamp",   value:drawerAlert.timestamp },
                { label:"Status",      value:drawerAlert.status },
                { label:"Detection",   value:getDetectionType(drawerAlert.reason, drawerAlert.detectionMethod) },
              ].map(({ label, value }) => (
                <div key={label} className="bg-[#111827] border border-[#1e2d45] rounded-xl p-3">
                  <p className="text-[10px] text-[#475569] uppercase tracking-wider mb-1">{label}</p>
                  <p className="text-xs font-semibold text-[#e2e8f0]">{value}</p>
                </div>
              ))}
            </div>

            {/* Reason */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-xl p-4">
              <p className="text-[10px] text-[#475569] uppercase tracking-wider mb-2">Alasan Deteksi</p>
              <p className="text-xs text-[#94a3b8] leading-relaxed">{drawerAlert.reason}</p>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <button onClick={() => { openCase(drawerAlert); }}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-cyan-500 text-white hover:bg-cyan-400 transition-all flex items-center justify-center gap-2">
                <FolderOpen className="w-3.5 h-3.5"/> Buka Investigasi Case
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => { escalateSelected(); setDrawerAlert(null); }}
                  className="py-2.5 rounded-xl text-xs font-semibold bg-orange-500/20 text-orange-400 border border-orange-500/30 hover:bg-orange-500/30 transition-all">
                  Escalate
                </button>
                <button onClick={() => {
                  updateAlertStatus(drawerAlert.id, "resolved", "Current User");
                  success("Alert Diselesaikan", `${drawerAlert.id} dipindahkan ke Resolved`);
                  setDrawerAlert(null);
                }} className="py-2.5 rounded-xl text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30 transition-all">
                  Resolve
                </button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </Shell>
  );
}
