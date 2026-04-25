"use client";
import { useState, useEffect, useRef } from "react";
import { Shell } from "@/components/layout/shell";
import { cn } from "@/lib/utils";
import { User, Plus, Shield, Eye, Edit2, Trash2, Clock, CheckCircle2, Loader2 } from "lucide-react";

const tabs = ["All Users", "Roles", "Permissions", "Activity Logs"];

const roleColors: Record<string, string> = {
  admin: "text-red-400 bg-red-500/10 border border-red-500/20",
  auditor: "text-orange-400 bg-orange-500/10 border border-orange-500/20",
  analyst: "text-cyan-400 bg-cyan-500/10 border border-cyan-500/20",
  viewer: "text-slate-400 bg-slate-500/10 border border-slate-500/20",
};

const roleAvatarColors: Record<string, string> = {
  admin: "from-red-500/30 to-red-600/30",
  auditor: "from-orange-500/30 to-orange-600/30",
  analyst: "from-cyan-500/30 to-cyan-600/30",
  viewer: "from-slate-500/30 to-slate-600/30",
};

const activityLogs = [
  { user: "Rudi Hartanto", action: "Login berhasil", time: "2026-04-23 13:10", ip: "103.28.44.12" },
  { user: "Maya Dewi", action: "Export laporan PDF", time: "2026-04-23 12:45", ip: "180.244.12.88" },
  { user: "Admin Sentinel", action: "Ubah threshold Z-Score", time: "2026-04-23 09:10", ip: "10.0.0.1" },
  { user: "Bima Santosa", action: "Escalate CASE-003", time: "2026-04-23 08:30", ip: "103.28.44.15" },
  { user: "Rudi Hartanto", action: "Buka case CASE-001", time: "2026-04-23 09:35", ip: "103.28.44.12" },
];

export default function UsersPage() {
  const [activeTab, setActiveTab] = useState("All Users");
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const hasFetched = useRef(false);

  // Fetch users on mount
  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetch("/api/users?limit=50")
        .then(res => res.json())
        .then(data => {
          setUsers(data.data || []);
        })
        .catch(err => console.error("Failed to fetch users:", err))
        .finally(() => setLoading(false));
    }
  }, []);

  // Generate avatar from name
  const getAvatar = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loading) {
    return (
      <Shell title="Users & Roles" subtitle="Access control, permissions & audit trail">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        </div>
      </Shell>
    );
  }

  return (
    <Shell title="Users & Roles" subtitle="Access control, permissions & audit trail">
      <div className="flex gap-1 mb-5 bg-[#111827] border border-[#1e2d45] rounded-2xl p-1">
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={cn("flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all",
              activeTab === tab ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25"
                : "text-[#64748b] hover:text-[#94a3b8] hover:bg-[#1a2235]")}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "All Users" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex gap-3 text-xs text-[#64748b]">
              <span>Total: <span className="text-[#e2e8f0] font-semibold">{users.length}</span></span>
              <span>Active: <span className="text-emerald-400 font-semibold">{users.filter(u => u.status === "active").length}</span></span>
              <span>Inactive: <span className="text-slate-400 font-semibold">{users.filter(u => u.status === "inactive").length}</span></span>
            </div>
            <button className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-cyan-500 text-white hover:bg-cyan-400 transition-all">
              <Plus className="w-3.5 h-3.5" />Add User
            </button>
          </div>

          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
            <table className="w-full data-table">
              <thead>
                <tr className="bg-[#0d1626]">
                  <th>User</th><th>Role</th><th>Email</th><th>Last Login</th><th>Status</th><th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u: any) => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className={cn("w-8 h-8 rounded-xl bg-gradient-to-br flex items-center justify-center text-xs font-bold text-white", roleAvatarColors[u.role.toLowerCase()])}>
                          {getAvatar(u.name)}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#e2e8f0]">{u.name}</p>
                          <p className="text-[10px] text-[#475569]">{u.id}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-lg capitalize", roleColors[u.role.toLowerCase()])}>{u.role}</span></td>
                    <td className="font-mono text-[11px]">{u.email}</td>
                    <td><span className="font-mono text-[10px]">{u.lastLogin}</span></td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <span className={cn("w-1.5 h-1.5 rounded-full", u.status === "active" ? "bg-emerald-400" : "bg-slate-500")} />
                        <span className={cn("text-xs capitalize", u.status === "active" ? "text-emerald-400" : "text-slate-400")}>{u.status}</span>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button className="p-1.5 rounded-lg hover:bg-cyan-500/10 text-[#64748b] hover:text-cyan-400 transition-all"><Eye className="w-3 h-3" /></button>
                        <button className="p-1.5 rounded-lg hover:bg-orange-500/10 text-[#64748b] hover:text-orange-400 transition-all"><Edit2 className="w-3 h-3" /></button>
                        <button className="p-1.5 rounded-lg hover:bg-red-500/10 text-[#64748b] hover:text-red-400 transition-all"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "Roles" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
          {[
            { role: "Admin", desc: "Full system access — semua fitur tersedia", count: 1, color: "border-red-500/20", perms: ["Settings edit", "User management", "Delete data", "Generate SAR", "View all reports"] },
            { role: "Auditor", desc: "Dapat membuka dan menginvestigasi kasus", count: 2, color: "border-orange-500/20", perms: ["View cases", "Add notes", "Upload evidence", "Resolve alerts", "Export reports"] },
            { role: "Analyst", desc: "Akses analitik dan ekspor data", count: 2, color: "border-cyan-500/20", perms: ["View dashboard", "View analytics", "Export CSV/Excel", "Upload data", "View transactions"] },
            { role: "Viewer", desc: "Read-only access ke dashboard", count: 1, color: "border-slate-500/20", perms: ["View dashboard", "View transactions", "View alerts (read only)"] },
          ].map(({ role, desc, count, color, perms }) => (
            <div key={role} className={cn("rounded-2xl border bg-[#111827] p-5", color)}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#64748b]" />
                    <h4 className="text-sm font-bold text-[#e2e8f0]">{role}</h4>
                  </div>
                  <p className="text-[10px] text-[#64748b] mt-0.5">{count} user</p>
                </div>
                <button className="px-2.5 py-1 rounded-lg text-xs bg-[#0d1626] border border-[#1e2d45] text-[#64748b] hover:text-cyan-400 transition-all">Edit</button>
              </div>
              <p className="text-xs text-[#64748b] mb-3">{desc}</p>
              <div className="space-y-1.5">
                {perms.map(p => (
                  <div key={p} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                    <span className="text-[10px] text-[#94a3b8]">{p}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "Permissions" && (
        <div className="animate-fadeIn rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full data-table">
              <thead>
                <tr className="bg-[#0d1626]">
                  <th>Feature</th><th>Admin</th><th>Auditor</th><th>Analyst</th><th>Viewer</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Dashboard", true, true, true, true],
                  ["Investigations", true, true, false, false],
                  ["Alert Center", true, true, true, true],
                  ["Reports — View", true, true, true, true],
                  ["Reports — Generate", true, true, false, false],
                  ["Upload Data", true, false, true, false],
                  ["Settings Edit", true, false, false, false],
                  ["User Management", true, false, false, false],
                  ["Delete Records", true, false, false, false],
                  ["SAR Generate", true, true, false, false],
                ].map(([feature, ...perms]) => (
                  <tr key={feature as string}>
                    <td className="text-[#94a3b8] font-medium">{feature}</td>
                    {perms.map((has, i) => (
                      <td key={i} className="text-center">
                        {has
                          ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" />
                          : <span className="text-[#334155] text-lg">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "Activity Logs" && (
        <div className="animate-fadeIn rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#1e2d45]">
            <h3 className="text-sm font-semibold text-[#e2e8f0]">User Activity Log</h3>
          </div>
          <div className="divide-y divide-[#1e2d45]">
            {activityLogs.map((log, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-3.5 hover:bg-[#1a2235] transition-colors">
                <div className="w-8 h-8 rounded-xl bg-[#1a2235] border border-[#1e2d45] flex items-center justify-center">
                  <User className="w-3.5 h-3.5 text-[#64748b]" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-[#e2e8f0]">{log.user}</p>
                  <p className="text-[10px] text-[#64748b]">{log.action}</p>
                </div>
                <div className="text-right text-[10px] text-[#475569]">
                  <p className="font-mono">{log.time}</p>
                  <p>IP: {log.ip}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Shell>
  );
}
