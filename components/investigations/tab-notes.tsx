"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { useDashboardStore } from "@/lib/store";
import type { InvestigationCase } from "@/types";
import { Send, User, Clock } from "lucide-react";

interface Props { selectedCase: InvestigationCase | null; }

export function TabNotes({ selectedCase }: Props) {
  const { addCaseNote } = useDashboardStore();
  const [draft, setDraft] = useState("");

  if (!selectedCase) return (
    <EmptyState variant="no-results" title="Pilih Case" description="Pilih case untuk melihat dan menambah catatan investigasi." />
  );

  // Ensure notes is always an array
  const notes = Array.isArray(selectedCase.notes) ? selectedCase.notes : [];

  const addNote = () => {
    if (!draft.trim()) return;
    addCaseNote(selectedCase.id, {
      author: "Admin",
      content: draft,
      isPrivate: false,
    });
    setDraft("");
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#e2e8f0]">Catatan Investigasi — {selectedCase.id}</h3>
        <span className="text-xs text-[#64748b]">{notes.length} catatan</span>
      </div>

      {/* Notes list */}
      <div className="space-y-3">
        {notes.length === 0 ? (
          <div className="text-center py-8 text-xs text-[#64748b]">Belum ada catatan</div>
        ) : (
          notes.map((note, i) => (
            <div key={note.id} className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-4 animate-fadeIn" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
                  <User className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#e2e8f0]">{note.author}</span>
                    {note.isPrivate && <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400">Private</span>}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#475569] mt-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {new Date(note.timestamp).toLocaleString("id-ID")}
                  </div>
                </div>
              </div>
              <p className="text-xs text-[#94a3b8] leading-relaxed pl-11">{note.content}</p>
            </div>
          ))
        )}
      </div>

      {/* Add note */}
      <div className="rounded-2xl border border-cyan-500/20 bg-[#111827] p-4">
        <p className="text-xs font-semibold text-[#e2e8f0] mb-3">Tambah Catatan</p>
        <textarea value={draft} onChange={e => setDraft(e.target.value)}
          placeholder="Tulis catatan investigasi..."
          rows={4}
          className="w-full bg-[#0d1626] border border-[#1e2d45] rounded-xl p-3 text-xs text-[#94a3b8] placeholder-[#475569] focus:outline-none focus:border-cyan-500/50 transition-all resize-none"
        />
        <div className="flex justify-end mt-3">
          <button onClick={addNote} disabled={!draft.trim()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500 text-white hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
            <Send className="w-3.5 h-3.5" />Simpan Catatan
          </button>
        </div>
      </div>
    </div>
  );
}
