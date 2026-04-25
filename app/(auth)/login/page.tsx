"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Shield, Eye, EyeOff, Loader2, AlertCircle, Zap, Lock, ArrowRight } from "lucide-react";

const DEMO_USERS = [
  { email: "admin@sentinel.id",  password: "admin123",   label: "Admin",   color: "text-red-400",     bg: "bg-red-500/10 border-red-500/20"     },
  { email: "rudi@sentinel.id",   password: "auditor123", label: "Auditor", color: "text-orange-400",  bg: "bg-orange-500/10 border-orange-500/20"},
  { email: "maya@sentinel.id",   password: "analyst123", label: "Analyst", color: "text-cyan-400",    bg: "bg-cyan-500/10 border-cyan-500/20"   },
  { email: "viewer@sentinel.id", password: "viewer123",  label: "Viewer",  color: "text-slate-400",   bg: "bg-slate-500/10 border-slate-500/20" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const doLogin = async (e?: string, p?: string) => {
    const em = e ?? email;
    const pw = p ?? password;
    if (!em || !pw) { setError("Email dan password wajib diisi"); return; }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: em, password: pw }),
      });
      const json = await res.json();

      if (json.success) {
        // Store user in sessionStorage for shell to read
        sessionStorage.setItem("sentinel_user", JSON.stringify(json.data.user));
        router.push("/dashboard");
        router.refresh();
      } else {
        setError(json.error ?? "Email atau password salah");
      }
    } catch {
      setError("Koneksi gagal. Pastikan server berjalan.");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (u: typeof DEMO_USERS[0]) => {
    setEmail(u.email);
    setPassword(u.password);
    doLogin(u.email, u.password);
  };

  return (
    <div className="min-h-screen bg-[#0B1220] flex">
      {/* Left panel - branding */}
      <div className="hidden lg:flex flex-col flex-1 p-12 relative overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 bg-grid-pattern bg-grid-size opacity-100" />
        <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl" />

        {/* Logo */}
        <div className="relative flex items-center gap-3 mb-auto">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.4)]">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-base font-bold text-[#e2e8f0] leading-none">Sentinel</p>
            <p className="text-[10px] text-[#64748b]">Audit Platform v3.0</p>
          </div>
        </div>

        {/* Hero text */}
        <div className="relative flex-1 flex flex-col justify-center max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-[10px] font-semibold text-cyan-400 mb-6 w-fit">
            <Zap className="w-3 h-3" />
            AI-Powered Financial Crime Detection
          </div>
          <h1 className="text-4xl font-black text-[#e2e8f0] leading-tight mb-4">
            Deteksi Fraud<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
              Sebelum Terjadi
            </span>
          </h1>
          <p className="text-[#64748b] text-sm leading-relaxed mb-10">
            Platform audit keuangan enterprise dengan 7 algoritma deteksi fraud, network graph analysis,
            dan AI insights real-time.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2">
            {["Z-Score Detection","Circular Transfer","Velocity Fraud","Network Graph","AI Insights","Real-time Alerts"].map(f => (
              <span key={f} className="px-3 py-1.5 rounded-xl bg-[#111827] border border-[#1e2d45] text-[10px] text-[#64748b] font-medium">
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="relative grid grid-cols-3 gap-4 mt-auto pt-8 border-t border-[#1e2d45]">
          {[
            { label:"Transaksi Dianalisis", value:"25,000+" },
            { label:"Fraud Terdeteksi",     value:"342"      },
            { label:"Akurasi Deteksi",      value:"96.8%"    },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xl font-black text-[#e2e8f0]">{value}</p>
              <p className="text-[10px] text-[#64748b] mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Divider */}
      <div className="hidden lg:block w-px bg-[#1e2d45]" />

      {/* Right panel - login form */}
      <div className="w-full lg:w-[480px] flex flex-col justify-center p-8 lg:p-12">
        {/* Mobile logo */}
        <div className="flex items-center gap-3 mb-10 lg:hidden">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <p className="text-sm font-bold text-[#e2e8f0]">Sentinel Audit Platform</p>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[#e2e8f0] mb-1">Masuk ke Sentinel</h2>
          <p className="text-sm text-[#64748b]">Gunakan akun investigator Anda</p>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs mb-5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Form */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-xs font-semibold text-[#94a3b8] mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === "Enter" && doLogin()}
              placeholder="admin@sentinel.id"
              className={cn(
                "w-full px-4 py-3 rounded-xl text-sm",
                "bg-[#111827] border border-[#1e2d45]",
                "text-[#e2e8f0] placeholder-[#475569]",
                "focus:outline-none focus:border-cyan-500/60 focus:bg-[#1a2235]",
                "transition-all duration-200"
              )}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#94a3b8] mb-2">Password</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && doLogin()}
                placeholder="••••••••"
                className={cn(
                  "w-full px-4 py-3 pr-12 rounded-xl text-sm",
                  "bg-[#111827] border border-[#1e2d45]",
                  "text-[#e2e8f0] placeholder-[#475569]",
                  "focus:outline-none focus:border-cyan-500/60 focus:bg-[#1a2235]",
                  "transition-all duration-200"
                )}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#94a3b8] transition-colors"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Login button */}
        <button
          onClick={() => doLogin()}
          disabled={loading}
          className={cn(
            "w-full flex items-center justify-center gap-2 py-3 rounded-xl",
            "text-sm font-bold text-white transition-all duration-200",
            "bg-gradient-to-r from-cyan-500 to-cyan-600",
            "hover:from-cyan-400 hover:to-cyan-500",
            "shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.4)]",
            loading && "opacity-70 cursor-wait",
            "mb-6"
          )}
        >
          {loading
            ? <><Loader2 className="w-4 h-4 animate-spin" />Masuk...</>
            : <><Lock className="w-4 h-4" />Masuk ke Dashboard<ArrowRight className="w-4 h-4 ml-1" /></>
          }
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 h-px bg-[#1e2d45]" />
          <span className="text-[10px] text-[#475569] font-medium">QUICK ACCESS DEMO</span>
          <div className="flex-1 h-px bg-[#1e2d45]" />
        </div>

        {/* Quick login buttons */}
        <div className="grid grid-cols-2 gap-2 mb-8">
          {DEMO_USERS.map(u => (
            <button
              key={u.label}
              onClick={() => quickLogin(u)}
              disabled={loading}
              className={cn(
                "flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold",
                "border transition-all hover:scale-[1.02]",
                u.bg, u.color,
                loading && "opacity-50 cursor-wait"
              )}
            >
              <div className={cn("w-5 h-5 rounded-lg flex items-center justify-center text-[8px] font-black", u.bg, u.color)}>
                {u.label[0]}
              </div>
              <div className="text-left">
                <p className="leading-none">{u.label}</p>
                <p className="text-[9px] opacity-60 mt-0.5 font-normal">{u.email}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Security note */}
        <div className="flex items-start gap-2 p-3 rounded-xl bg-[#111827] border border-[#1e2d45]">
          <Shield className="w-3.5 h-3.5 text-[#475569] flex-shrink-0 mt-0.5" />
          <p className="text-[10px] text-[#475569] leading-relaxed">
            Akses dibatasi berdasarkan role. Semua aktivitas login dicatat dalam audit trail.
            Session berlaku 8 jam.
          </p>
        </div>

        {/* Footer */}
        <p className="text-[10px] text-[#334155] text-center mt-8">
          Sentinel Audit Platform v3.0 © 2026 Yusuf Technologies
        </p>
      </div>
    </div>
  );
}
