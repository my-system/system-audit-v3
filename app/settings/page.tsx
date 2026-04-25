"use client";
import { useState, useEffect, useRef } from "react";
import { Shell } from "@/components/layout/shell";
import { cn } from "@/lib/utils";
import { Zap, Link2, Shield, Bell, Palette, CheckCircle2, RefreshCw, Save, Loader2 } from "lucide-react";

const tabs = ["Detection Engine", "Integrations", "Security", "Notifications", "Theme"];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("Detection Engine");
  const [zscore, setZscore] = useState(2.5);
  const [autoThreshold, setAutoThreshold] = useState(true);
  const [window, setWindow] = useState(30);
  const [sensitivity, setSensitivity] = useState(75);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const hasFetched = useRef(false);

  // Notification channels state
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyTelegram, setNotifyTelegram] = useState(true);
  const [notifySlack, setNotifySlack] = useState(false);
  const [notifySMS, setNotifySMS] = useState(false);

  // Trigger conditions state
  const [triggerCritical, setTriggerCritical] = useState(true);
  const [triggerHigh, setTriggerHigh] = useState(true);
  const [triggerCircular, setTriggerCircular] = useState(true);
  const [triggerNewCase, setTriggerNewCase] = useState(false);
  const [triggerEscalated, setTriggerEscalated] = useState(true);
  const [triggerImport, setTriggerImport] = useState(false);

  // Integrations state
  const [integrations, setIntegrations] = useState([
    { name: "PostgreSQL", status: "online", version: "16.2", latency: "2ms" },
    { name: "FastAPI Engine", status: "online", version: "0.110", latency: "8ms" },
    { name: "AI / Ollama", status: "online", version: "llama3.1", latency: "120ms" },
    { name: "Redis Cache", status: "online", version: "7.2", latency: "0.4ms" },
    { name: "SMTP Server", status: "warning", version: "—", latency: "450ms" },
  ]);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // Security state
  const [apiKey, setApiKey] = useState("sk-sentinel-xxxxxxxxxxxxxxxxxxxx");
  const [jwtExpiry, setJwtExpiry] = useState("30 menit");
  const [rotatingKey, setRotatingKey] = useState(false);

  // Theme state
  const [theme, setTheme] = useState("Dark (Default)");
  const [accentColor, setAccentColor] = useState("#06b6d4");
  const [compactLayout, setCompactLayout] = useState(false);

  // Rotate API key
  const rotateApiKey = async () => {
    setRotatingKey(true);
    try {
      // Generate new API key
      const newKey = `sk-sentinel-${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
      setApiKey(newKey);
    } finally {
      setTimeout(() => setRotatingKey(false), 1000);
    }
  };

  // Health check function
  const checkHealth = async () => {
    setCheckingHealth(true);
    try {
      const response = await fetch("/api/settings/integrations/health");
      if (response.ok) {
        const data = await response.json();
        if (data.data) {
          setIntegrations(data.data);
        }
      }
    } catch (err) {
      console.error("Health check failed:", err);
    } finally {
      setCheckingHealth(false);
    }
  };

  // Test single integration
  const testIntegration = async (name: string) => {
    try {
      const response = await fetch(`/api/settings/integrations/test?service=${name}`);
      if (response.ok) {
        const data = await response.json();
        // Update status based on test result
        setIntegrations(prev => prev.map(i => 
          i.name === name ? { ...i, status: data.data?.status || i.status, latency: data.data?.latency || i.latency } : i
        ));
      }
    } catch (err) {
      console.error(`Test ${name} failed:`, err);
    }
  };

  // Fetch settings on mount
  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetch("/api/settings")
        .then(res => res.json())
        .then(data => {
          if (data.data) {
            setZscore(data.data.zscore_threshold || 2.5);
            setAutoThreshold(data.data.auto_threshold !== false);
            setWindow(data.data.lookback_days || 30);
            setSensitivity(data.data.risk_sensitivity || 75);
            // Notification channels
            setNotifyEmail(data.data.notify_email !== false);
            setNotifyTelegram(data.data.notify_telegram !== false);
            setNotifySlack(data.data.notify_slack === true);
            setNotifySMS(data.data.notify_sms === true);
            // Trigger conditions
            setTriggerCritical(data.data.trigger_critical !== false);
            setTriggerHigh(data.data.trigger_high !== false);
            setTriggerCircular(data.data.trigger_circular !== false);
            setTriggerNewCase(data.data.trigger_new_case === true);
            setTriggerEscalated(data.data.trigger_escalated !== false);
            setTriggerImport(data.data.trigger_import === true);
            // Security settings
            setApiKey(data.data.api_key || "sk-sentinel-xxxxxxxxxxxxxxxxxxxx");
            setJwtExpiry(data.data.jwt_expiry || "30 menit");
            // Theme settings
            setTheme(data.data.theme || "Dark (Default)");
            setAccentColor(data.data.accent_color || "#06b6d4");
            setCompactLayout(data.data.compact_layout === true);
          }
        })
        .catch(err => console.error("Failed to fetch settings:", err))
        .finally(() => setLoading(false));
    }
  }, []);

  const handleSave = async () => {
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify([
          { key: "zscore_threshold", value: zscore },
          { key: "auto_threshold", value: autoThreshold },
          { key: "lookback_days", value: window },
          { key: "risk_sensitivity", value: sensitivity },
          // Notification channels
          { key: "notify_email", value: notifyEmail },
          { key: "notify_telegram", value: notifyTelegram },
          { key: "notify_slack", value: notifySlack },
          { key: "notify_sms", value: notifySMS },
          // Trigger conditions
          { key: "trigger_critical", value: triggerCritical },
          { key: "trigger_high", value: triggerHigh },
          { key: "trigger_circular", value: triggerCircular },
          { key: "trigger_new_case", value: triggerNewCase },
          { key: "trigger_escalated", value: triggerEscalated },
          { key: "trigger_import", value: triggerImport },
          // Security settings
          { key: "api_key", value: apiKey },
          { key: "jwt_expiry", value: jwtExpiry },
          // Theme settings
          { key: "theme", value: theme },
          { key: "accent_color", value: accentColor },
          { key: "compact_layout", value: compactLayout },
        ]),
      });
      if (response.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
    }
  };

  if (loading) {
    return (
      <Shell title="Settings" subtitle="Detection engine configuration & system preferences">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        </div>
      </Shell>
    );
  }

  const tabIcons = [Zap, Link2, Shield, Bell, Palette];

  return (
    <Shell title="Settings" subtitle="Detection engine configuration & system preferences">
      <div className="flex gap-1 mb-5 bg-[#111827] border border-[#1e2d45] rounded-2xl p-1">
        {tabs.map((tab, i) => {
          const Icon = tabIcons[i];
          return (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={cn("flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all",
                activeTab === tab ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25"
                  : "text-[#64748b] hover:text-[#94a3b8] hover:bg-[#1a2235]")}>
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{tab}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "Detection Engine" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-[#e2e8f0] mb-4">Metode Deteksi Aktif</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { label: "Z-Score", desc: "Statistical outlier detection", active: true },
                { label: "IQR Method", desc: "Interquartile range analysis", active: true },
                { label: "Isolation Forest", desc: "ML-based anomaly detection", active: true },
                { label: "Circular Transfer", desc: "Money loop pattern detection", active: true },
                { label: "Cluster Risk", desc: "Group behavior scoring", active: true },
                { label: "Hybrid AI Score", desc: "Combined score engine", active: true },
              ].map(({ label, desc, active }) => (
                <div key={label} className={cn("rounded-xl border p-3 flex items-start gap-3 cursor-pointer transition-all",
                  active ? "border-cyan-500/30 bg-cyan-500/5" : "border-[#1e2d45] hover:border-[#243450]")}>
                  <div className={cn("w-4 h-4 rounded mt-0.5 flex items-center justify-center flex-shrink-0",
                    active ? "bg-cyan-500" : "border border-[#334155]")}>
                    {active && <CheckCircle2 className="w-3 h-3 text-white" />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#e2e8f0]">{label}</p>
                    <p className="text-[10px] text-[#475569]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5 space-y-5">
            <h3 className="text-sm font-semibold text-[#e2e8f0]">Parameter Deteksi</h3>

            <div>
              <div className="flex justify-between mb-2">
                <label className="text-xs font-semibold text-[#94a3b8]">Z-Score Threshold Default</label>
                <span className="text-xs font-bold text-cyan-400">{zscore.toFixed(1)}</span>
              </div>
              <input type="range" min={1} max={5} step={0.1} value={zscore} onChange={e => setZscore(+e.target.value)}
                className="w-full accent-cyan-500" />
              <div className="flex justify-between text-[10px] text-[#475569] mt-1">
                <span>1.0 (sensitive)</span><span>5.0 (strict)</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <label className="text-xs font-semibold text-[#94a3b8]">Risk Sensitivity</label>
                <span className="text-xs font-bold text-cyan-400">{sensitivity}%</span>
              </div>
              <input type="range" min={0} max={100} value={sensitivity} onChange={e => setSensitivity(+e.target.value)}
                className="w-full accent-cyan-500" />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <label className="text-xs font-semibold text-[#94a3b8]">Lookback Window (hari)</label>
                <span className="text-xs font-bold text-cyan-400">{window}</span>
              </div>
              <input type="range" min={7} max={90} step={7} value={window} onChange={e => setWindow(+e.target.value)}
                className="w-full accent-cyan-500" />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#0d1626] border border-[#1e2d45]">
              <div>
                <p className="text-xs font-semibold text-[#e2e8f0]">Auto Threshold Adjustment</p>
                <p className="text-[10px] text-[#64748b]">Threshold menyesuaikan otomatis berdasarkan dataset</p>
              </div>
              <button onClick={() => setAutoThreshold(!autoThreshold)}
                className={cn("w-11 h-6 rounded-full transition-all relative flex-shrink-0",
                  autoThreshold ? "bg-cyan-500" : "bg-[#1a2235] border border-[#1e2d45]")}>
                <span className={cn("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all",
                  autoThreshold ? "left-5" : "left-0.5")} />
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={handleSave}
              className={cn("flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all",
                saved ? "bg-emerald-500 text-white" : "bg-cyan-500 text-white hover:bg-cyan-400")}>
              {saved ? <><CheckCircle2 className="w-4 h-4" />Tersimpan!</> : <><Save className="w-4 h-4" />Simpan Pengaturan</>}
            </button>
          </div>
        </div>
      )}

      {activeTab === "Integrations" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
            <div className="px-5 py-3 border-b border-[#1e2d45] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#e2e8f0]">Status Koneksi</h3>
              <button onClick={checkHealth} disabled={checkingHealth} className="flex items-center gap-1.5 text-xs text-[#64748b] hover:text-cyan-400 transition-all disabled:opacity-50">
                {checkingHealth ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}Refresh
              </button>
            </div>
            <div className="divide-y divide-[#1e2d45]">
              {integrations.map(({ name, status, version, latency }) => (
                <div key={name} className="flex items-center gap-4 px-5 py-4 hover:bg-[#1a2235] transition-colors">
                  <div className={cn("w-2.5 h-2.5 rounded-full flex-shrink-0",
                    status === "online" ? "bg-emerald-400" : status === "warning" ? "bg-yellow-400" : "bg-red-400")} />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-[#e2e8f0]">{name}</p>
                    <p className="text-[10px] text-[#475569]">v{version}</p>
                  </div>
                  <div className="text-right">
                    <p className={cn("text-xs font-semibold capitalize",
                      status === "online" ? "text-emerald-400" : status === "warning" ? "text-yellow-400" : "text-red-400")}>
                      {status}
                    </p>
                    <p className="text-[10px] text-[#475569]">Latency: {latency}</p>
                  </div>
                  <button onClick={() => testIntegration(name)} className="px-3 py-1.5 rounded-lg text-xs bg-[#0d1626] border border-[#1e2d45] text-[#64748b] hover:text-cyan-400 transition-all">
                    Test
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "Security" && (
        <div className="space-y-4 animate-fadeIn">
          {[
            {
              title: "API Key", content: (
                <div className="flex items-center gap-3">
                  <input type="password" value={apiKey} readOnly
                    className="flex-1 px-3 py-2 rounded-xl text-xs bg-[#0d1626] border border-[#1e2d45] text-[#64748b] font-mono" />
                  <button onClick={rotateApiKey} disabled={rotatingKey} className="px-3 py-2 rounded-xl text-xs bg-orange-500/20 border border-orange-500/30 text-orange-400 hover:bg-orange-500/30 transition-all disabled:opacity-50">
                    {rotatingKey ? "Rotating..." : "Rotate Key"}
                  </button>
                </div>
              )
            },
            {
              title: "JWT Expiry", content: (
                <div className="flex items-center gap-3">
                  <select value={jwtExpiry} onChange={e => setJwtExpiry(e.target.value)} className="px-3 py-2 rounded-xl text-xs bg-[#0d1626] border border-[#1e2d45] text-[#94a3b8]">
                    {["15 menit", "30 menit", "1 jam", "8 jam", "24 jam"].map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              )
            },
            {
              title: "Role Based Access Control", content: (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { role: "Admin", perms: "Full access" },
                    { role: "Auditor", perms: "Read + investigate" },
                    { role: "Analyst", perms: "Read + export" },
                    { role: "Viewer", perms: "Read only" },
                  ].map(({ role, perms }) => (
                    <div key={role} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#0d1626] border border-[#1e2d45]">
                      <span className="text-xs font-semibold text-[#94a3b8]">{role}</span>
                      <span className="text-[10px] text-[#475569]">{perms}</span>
                    </div>
                  ))}
                </div>
              )
            },
          ].map(({ title, content }) => (
            <div key={title} className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
              <h4 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-3">{title}</h4>
              {content}
            </div>
          ))}
        </div>
      )}

      {activeTab === "Notifications" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-[#e2e8f0] mb-4">Notification Channels</h3>
            <div className="space-y-3">
              {[
                { ch: "Email Alerts", desc: "admin@yusuftech.id", icon: "📧", active: notifyEmail, setter: setNotifyEmail },
                { ch: "Telegram Bot", desc: "@sentinel_alert_bot", icon: "✈️", active: notifyTelegram, setter: setNotifyTelegram },
                { ch: "Slack", desc: "#fraud-alerts channel", icon: "💬", active: notifySlack, setter: setNotifySlack },
                { ch: "SMS", desc: "+62 812-xxxx-xxxx", icon: "📱", active: notifySMS, setter: setNotifySMS },
              ].map(({ ch, desc, icon, active: isActive, setter }) => (
                <div key={ch} className="flex items-center gap-4 p-4 rounded-xl bg-[#0d1626] border border-[#1e2d45]">
                  <span className="text-xl">{icon}</span>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-[#e2e8f0]">{ch}</p>
                    <p className="text-[10px] text-[#475569]">{desc}</p>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-[10px] text-[#64748b]">{isActive ? "Aktif" : "Nonaktif"}</span>
                    <div onClick={() => setter(!isActive)} className={cn("w-10 h-5 rounded-full relative transition-all cursor-pointer", isActive ? "bg-cyan-500" : "bg-[#1a2235] border border-[#334155]")}>
                      <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all", isActive ? "left-5" : "left-0.5")} />
                    </div>
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-[#e2e8f0] mb-4">Trigger Conditions</h3>
            <div className="space-y-2">
              {[
                { label: "Alert Critical", active: triggerCritical, setter: setTriggerCritical },
                { label: "Alert High", active: triggerHigh, setter: setTriggerHigh },
                { label: "Circular Flow Detected", active: triggerCircular, setter: setTriggerCircular },
                { label: "New Case Opened", active: triggerNewCase, setter: setTriggerNewCase },
                { label: "Case Escalated", active: triggerEscalated, setter: setTriggerEscalated },
                { label: "Import CSV Success", active: triggerImport, setter: setTriggerImport },
              ].map(({ label, active: isActive, setter }) => (
                <div key={label} className="flex items-center justify-between py-2.5 border-b border-[#1e2d45]/50">
                  <span className="text-xs text-[#94a3b8]">{label}</span>
                  <div onClick={() => setter(!isActive)} className={cn("w-10 h-5 rounded-full relative cursor-pointer transition-all", isActive ? "bg-cyan-500" : "bg-[#1a2235] border border-[#334155]")}>
                    <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all", isActive ? "left-5" : "left-0.5")} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "Theme" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-[#e2e8f0] mb-4">Appearance</h3>
            <div className="grid grid-cols-3 gap-3 mb-5">
              {[
                { label: "Dark (Default)", preview: "bg-[#0B1220]", active: theme === "Dark (Default)" },
                { label: "Deep Dark", preview: "bg-[#050a14]", active: theme === "Deep Dark" },
                { label: "Slate Dark", preview: "bg-slate-900", active: theme === "Slate Dark" },
              ].map(({ label, preview, active: isActive }) => (
                <div key={label} onClick={() => setTheme(label)} className={cn("rounded-xl border-2 overflow-hidden cursor-pointer transition-all",
                  isActive ? "border-cyan-500" : "border-[#1e2d45] hover:border-[#243450]")}>
                  <div className={cn("h-16 flex items-end p-2", preview)}>
                    <div className="flex gap-1 w-full">
                      <div className="flex-1 h-2 rounded bg-[#111827]" />
                      <div className="w-8 h-2 rounded bg-cyan-500/40" />
                    </div>
                  </div>
                  <div className="px-2 py-1.5 border-t border-[#1e2d45]">
                    <p className="text-[10px] text-[#94a3b8] text-center">{label}</p>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <p className="text-xs font-semibold text-[#94a3b8] mb-2">Accent Color</p>
              <div className="flex gap-2">
                {[
                  { color: "#06b6d4", label: "Cyan" },
                  { color: "#3b82f6", label: "Blue" },
                  { color: "#8b5cf6", label: "Purple" },
                  { color: "#10b981", label: "Emerald" },
                  { color: "#f59e0b", label: "Amber" },
                ].map(({ color, label }) => (
                  <button key={label} title={label} onClick={() => setAccentColor(color)}
                    className={cn("w-8 h-8 rounded-xl transition-all hover:scale-110",
                      accentColor === color ? "ring-2 ring-white/30 ring-offset-1 ring-offset-[#111827]" : "")}
                    style={{ background: color }} />
                ))}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#1e2d45] flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#e2e8f0]">Compact Layout</p>
                <p className="text-[10px] text-[#64748b]">Kurangi padding dan spacing untuk tampilan lebih padat</p>
              </div>
              <div onClick={() => setCompactLayout(!compactLayout)} className={cn("w-10 h-5 rounded-full relative cursor-pointer transition-all", compactLayout ? "bg-cyan-500" : "bg-[#1a2235] border border-[#334155]")}>
                <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all", compactLayout ? "left-5" : "left-0.5")} />
              </div>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
