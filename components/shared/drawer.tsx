"use client";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  width?: string;
  side?: "right" | "bottom";
}

export function Drawer({
  open, onClose, title, subtitle, children, width = "w-[480px]", side = "right"
}: DrawerProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 animate-fadeIn"
        onClick={onClose}
      />
      {/* Drawer Panel */}
      <div className={cn(
        "fixed z-50 bg-[#0d1626] border-l border-[#1e2d45] shadow-2xl",
        "flex flex-col overflow-hidden",
        side === "right" && cn("right-0 top-0 h-full", width),
        side === "bottom" && "bottom-0 left-0 right-0 max-h-[80vh] rounded-t-2xl border-t border-l-0",
        "animate-slideIn"
      )}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e2d45] flex-shrink-0">
          <div>
            <h2 className="text-sm font-bold text-[#e2e8f0]">{title}</h2>
            {subtitle && <p className="text-xs text-[#64748b] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-xl bg-[#1a2235] border border-[#1e2d45] flex items-center justify-center text-[#64748b] hover:text-[#e2e8f0] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {children}
        </div>
      </div>
    </>
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export function Modal({ open, onClose, title, children, maxWidth = "max-w-lg" }: ModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 flex items-center justify-center p-4 animate-fadeIn">
        <div
          className={cn(
            "w-full rounded-2xl bg-[#0d1626] border border-[#1e2d45] shadow-2xl",
            "flex flex-col overflow-hidden animate-fadeIn",
            maxWidth
          )}
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e2d45]">
            <h2 className="text-sm font-bold text-[#e2e8f0]">{title}</h2>
            <button onClick={onClose} className="w-7 h-7 rounded-xl bg-[#1a2235] border border-[#1e2d45] flex items-center justify-center text-[#64748b] hover:text-[#e2e8f0] transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-5">{children}</div>
        </div>
      </div>
    </>
  );
}
