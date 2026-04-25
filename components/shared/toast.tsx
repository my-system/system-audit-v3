"use client";
import { useState, useCallback, useEffect, createContext, useContext } from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "warning" | "info";

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextValue {
  toast: (opts: Omit<Toast, "id">) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toastConfig: Record<ToastType, { icon: typeof CheckCircle2; cls: string; iconCls: string }> = {
  success: { icon: CheckCircle2, cls: "border-emerald-500/30 bg-emerald-500/10", iconCls: "text-emerald-400" },
  error:   { icon: AlertCircle,  cls: "border-red-500/30 bg-red-500/10",         iconCls: "text-red-400" },
  warning: { icon: AlertTriangle,cls: "border-orange-500/30 bg-orange-500/10",   iconCls: "text-orange-400" },
  info:    { icon: Info,         cls: "border-cyan-500/30 bg-cyan-500/10",        iconCls: "text-cyan-400" },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: string) => {
    setToasts(p => p.filter(t => t.id !== id));
  }, []);

  const toast = useCallback((opts: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(p => [...p.slice(-4), { ...opts, id }]);
    setTimeout(() => remove(id), opts.duration ?? 4000);
  }, [remove]);

  const success = useCallback((title: string, message?: string) => toast({ type: "success", title, message }), [toast]);
  const error   = useCallback((title: string, message?: string) => toast({ type: "error",   title, message }), [toast]);
  const warning = useCallback((title: string, message?: string) => toast({ type: "warning", title, message }), [toast]);
  const info    = useCallback((title: string, message?: string) => toast({ type: "info",    title, message }), [toast]);

  return (
    <ToastContext.Provider value={{ toast, success, error, warning, info }}>
      {children}
      {/* Toast Container */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t, i) => {
          const { icon: Icon, cls, iconCls } = toastConfig[t.type];
          return (
            <div
              key={t.id}
              className={cn(
                "flex items-start gap-3 w-80 rounded-2xl border p-4 shadow-2xl",
                "pointer-events-auto backdrop-blur-sm",
                "animate-slideIn",
                cls
              )}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <Icon className={cn("w-4 h-4 flex-shrink-0 mt-0.5", iconCls)} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#e2e8f0]">{t.title}</p>
                {t.message && <p className="text-[10px] text-[#64748b] mt-0.5 leading-relaxed">{t.message}</p>}
              </div>
              <button
                onClick={() => remove(t.id)}
                className="text-[#475569] hover:text-[#94a3b8] transition-colors flex-shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be inside ToastProvider");
  return ctx;
}
