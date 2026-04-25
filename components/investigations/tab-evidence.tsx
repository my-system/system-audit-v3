"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { useDashboardStore } from "@/lib/store";
import type { InvestigationCase } from "@/types";
import { Upload, FileText, Image, File, Trash2, Eye, Download, CheckCircle2 } from "lucide-react";

interface Props { selectedCase: InvestigationCase | null; }

export function TabEvidence({ selectedCase }: Props) {
  const { addEvidence } = useDashboardStore();
  const [dragOver, setDragOver] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  if (!selectedCase) return (
    <EmptyState variant="no-results" title="Pilih Case" description="Pilih case untuk mengelola bukti dan dokumen terkait." />
  );

  // Ensure evidence is always an array
  const evidence = Array.isArray(selectedCase.evidence) ? selectedCase.evidence : [];

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    setUploaded(true);
    setTimeout(() => setUploaded(false), 2000);
    
    // Add mock evidence to store
    addEvidence(selectedCase.id, {
      fileName: "new_evidence.pdf",
      fileType: "pdf",
      fileSize: 1024000,
      uploadedBy: "Admin",
      url: "#",
    });
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#e2e8f0]">Bukti & Dokumen — {selectedCase.id}</h3>
        <span className="text-xs text-[#64748b]">{evidence.length} file</span>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer",
          dragOver ? "border-cyan-500 bg-cyan-500/5" : "border-[#1e2d45] hover:border-[#243450]",
          uploaded && "border-emerald-500 bg-emerald-500/5"
        )}
      >
        {uploaded ? (
          <div className="flex flex-col items-center gap-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            <p className="text-sm font-semibold text-emerald-400">File berhasil diupload!</p>
          </div>
        ) : (
          <>
            <Upload className={cn("w-8 h-8 mx-auto mb-3", dragOver ? "text-cyan-400" : "text-[#475569]")} />
            <p className="text-sm font-semibold text-[#94a3b8] mb-1">Drag & drop file bukti di sini</p>
            <p className="text-xs text-[#475569]">PDF, PNG, JPG, XLSX, DOCX • Maks 50MB per file</p>
            <div className="flex justify-center gap-2 mt-4">
              {["PDF", "Screenshot", "Excel", "Memo"].map(t => (
                <span key={t} className="px-2 py-1 rounded-lg bg-[#1a2235] border border-[#1e2d45] text-[10px] text-[#64748b]">{t}</span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Files List */}
      <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1e2d45] text-xs font-semibold uppercase tracking-widest text-[#475569]">
          File Terupload
        </div>
        <div className="divide-y divide-[#1e2d45]">
          {evidence.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#64748b]">Belum ada bukti diupload</div>
          ) : (
            evidence.map((ev) => {
              const Icon = ev.fileType === "pdf" ? FileText : ev.fileType === "image" ? Image : File;
              const color = ev.fileType === "pdf" ? "text-red-400 bg-red-500/10" : ev.fileType === "image" ? "text-blue-400 bg-blue-500/10" : "text-emerald-400 bg-emerald-500/10";
              return (
                <div key={ev.id} className="flex items-center gap-4 px-4 py-3.5 hover:bg-[#1a2235] transition-colors">
                  <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0", color)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#e2e8f0] truncate">{ev.fileName}</p>
                    <p className="text-[10px] text-[#475569] mt-0.5">{(ev.fileSize / 1024).toFixed(0)} KB • {ev.uploadedBy} • {new Date(ev.uploadedAt).toLocaleString("id-ID")}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button className="p-1.5 rounded-lg hover:bg-cyan-500/10 text-[#64748b] hover:text-cyan-400 transition-all"><Eye className="w-3.5 h-3.5" /></button>
                    <button className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-[#64748b] hover:text-emerald-400 transition-all"><Download className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
