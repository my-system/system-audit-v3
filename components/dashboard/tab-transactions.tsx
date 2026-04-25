"use client";
import { useState } from "react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { formatCurrency, cn } from "@/lib/utils";
import { Search, Download, Eye, FolderOpen, ChevronUp, ChevronDown, Filter, ChevronLeft, ChevronRight, Loader2, Info } from "lucide-react";
import { useDashboardStore } from "@/lib/store";
import type { Transaction } from "@/types";

const ROWS_PER_PAGE = 200;

export function TabTransactions() {
  const { filteredTransactions, loading, dataSource, setSelectedTransaction, selectedTransactionId, filters, setFilter } = useDashboardStore();
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<keyof Transaction>("timestamp");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  if (loading && !filteredTransactions.length) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const filtered = filteredTransactions
    .filter(t =>
      (search === "" || t.id.toLowerCase().includes(search.toLowerCase()) ||
        t.senderName.toLowerCase().includes(search.toLowerCase()) ||
        t.receiverName.toLowerCase().includes(search.toLowerCase()) ||
        t.location.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      const av = a[sortField] as any;
      const bv = b[sortField] as any;
      return sortDir === "asc" ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });

  // Pagination logic
  const totalPages = Math.ceil(filtered.length / ROWS_PER_PAGE);
  const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
  const paginatedData = filtered.slice(startIndex, startIndex + ROWS_PER_PAGE);

  // Generate page numbers (show max 5 pages)
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;
    
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const handleSort = (f: keyof Transaction) => {
    if (f === sortField) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(f); setSortDir("desc"); }
  };

  const SortIcon = ({ field }: { field: keyof Transaction }) =>
    sortField === field
      ? sortDir === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
      : <ChevronDown className="w-3 h-3 opacity-30" />;

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Demo Mode Badge */}
      {dataSource === "mock" && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-medium">
          <Info className="w-3.5 h-3.5" />
          Demo Mode - Using mock data
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#475569]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari ID, sender, receiver, lokasi..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-[#111827] border border-[#1e2d45] text-[#94a3b8] placeholder-[#475569] focus:outline-none focus:border-cyan-500/50 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#475569]" />
          {["all", "critical", "high", "medium", "low"].map(r => (
            <button
              key={r}
              onClick={() => setFilter("riskLevel", r as any)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-medium transition-all",
                filters.riskLevel === r
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                  : "bg-[#111827] border border-[#1e2d45] text-[#64748b] hover:text-[#94a3b8]"
              )}
            >
              {r === "all" ? "Semua" : r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>
        <button className="ml-auto flex items-center gap-2 px-3 py-2 rounded-xl text-xs bg-[#111827] border border-[#1e2d45] text-[#64748b] hover:text-cyan-400 transition-all">
          <Download className="w-3.5 h-3.5" />Export CSV
        </button>
      </div>

      {/* Stats Bar */}
      <div className="flex gap-4 text-xs text-[#64748b]">
        <span>Menampilkan <span className="text-[#e2e8f0] font-semibold">{filtered.length}</span> transaksi</span>
        <span>•</span>
        <span className="text-red-400 font-medium">{filtered.filter(t => t.riskLevel === "critical").length} critical</span>
        <span>•</span>
        <span className="text-orange-400 font-medium">{filtered.filter(t => t.riskLevel === "high").length} high</span>
      </div>

      {/* Table with max height and scroll */}
      <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
        <div className="overflow-auto max-h-[600px]">
          <table className="w-full data-table">
            <thead className="sticky top-0 z-10 bg-[#0d1626]">
              <tr>
                {[
                  { label: "TX ID", field: "id" as keyof Transaction, width: "w-24" },
                  { label: "Sender", field: "senderName" as keyof Transaction, width: "w-32" },
                  { label: "Receiver", field: "receiverName" as keyof Transaction, width: "w-32" },
                  { label: "Amount", field: "amount" as keyof Transaction, width: "w-28" },
                  { label: "Waktu", field: "timestamp" as keyof Transaction, width: "w-24" },
                  { label: "Lokasi", field: "location" as keyof Transaction, width: "w-28" },
                  { label: "Risk Score", field: "riskScore" as keyof Transaction, width: "w-28" },
                  { label: "Status", field: "status" as keyof Transaction, width: "w-20" },
                  { label: "Aksi", field: null, width: "w-20" },
                ].map(({ label, field, width }) => (
                  <th 
                    key={label} 
                    onClick={() => field && handleSort(field)} 
                    className={cn("px-3 py-3 text-left text-[10px] uppercase tracking-wider text-[#64748b] font-medium whitespace-nowrap", field && "cursor-pointer hover:text-[#94a3b8] transition-colors", width)}
                  >
                    <div className="flex items-center gap-1">
                      {label}
                      {field && <SortIcon field={field} />}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginatedData.map((tx) => (
                <tr
                  key={tx.id}
                  className="cursor-pointer hover:bg-[#1a2235]/50 transition-colors border-b border-[#1e2d45]/50 last:border-0"
                  onClick={() => setSelectedTx(selectedTx?.id === tx.id ? null : tx)}
                >
                  <td className="px-3 py-3">
                    <span className="font-mono text-xs text-cyan-400">{tx.id}</span>
                  </td>
                  <td className="px-3 py-3">
                    <div>
                      <p className="text-[#e2e8f0] text-xs font-medium truncate">{tx.senderName}</p>
                      <p className="text-[10px] text-[#475569] font-mono">{tx.senderId}</p>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div>
                      <p className="text-[#e2e8f0] text-xs font-medium truncate">{tx.receiverName}</p>
                      <p className="text-[10px] text-[#475569] font-mono">{tx.receiverId}</p>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className="text-[#e2e8f0] font-semibold text-xs whitespace-nowrap">{formatCurrency(tx.amount)}</span>
                  </td>
                  <td className="px-3 py-3">
                    <span className="font-mono text-[10px] text-[#64748b] block">{tx.timestamp.split(" ")[1]}</span>
                    <span className="text-[10px] text-[#475569] block">{tx.timestamp.split(" ")[0]}</span>
                  </td>
                  <td className="px-3 py-3">
                    <span className="text-xs text-[#94a3b8]">{tx.location}</span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-[#1a2235] rounded-full h-1.5 w-12">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${tx.riskScore * 10}%`,
                            background: tx.riskScore >= 8 ? "#ef4444" : tx.riskScore >= 6 ? "#f59e0b" : tx.riskScore >= 4 ? "#eab308" : "#10b981"
                          }}
                        />
                      </div>
                      <span className="text-xs font-bold text-[#e2e8f0] w-6 text-right">{tx.riskScore}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <RiskBadge value={tx.status} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
                      <button className="p-1.5 rounded-lg bg-[#1a2235] hover:bg-cyan-500/10 text-[#64748b] hover:text-cyan-400 transition-all" onClick={e => { e.stopPropagation(); setSelectedTx(tx); }}>
                        <Eye className="w-3 h-3" />
                      </button>
                      <button className="p-1.5 rounded-lg bg-[#1a2235] hover:bg-purple-500/10 text-[#64748b] hover:text-purple-400 transition-all">
                        <FolderOpen className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#111827] border border-[#1e2d45]">
          <div className="text-xs text-[#64748b]">
            Menampilkan <span className="text-[#e2e8f0] font-semibold">{startIndex + 1}-{Math.min(startIndex + ROWS_PER_PAGE, filtered.length)}</span> dari <span className="text-[#e2e8f0] font-semibold">{filtered.length}</span> transaksi
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg bg-[#1a2235] text-[#64748b] hover:text-cyan-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            
            {getPageNumbers().map((page, idx) => (
              page === '...' ? (
                <span key={`ellipsis-${idx}`} className="px-2 text-[#64748b] text-xs">...</span>
              ) : (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page as number)}
                  className={cn(
                    "min-w-[32px] h-8 px-2 rounded-lg text-xs font-medium transition-all",
                    currentPage === page
                      ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                      : "bg-[#1a2235] text-[#64748b] hover:text-[#94a3b8] border border-transparent"
                  )}
                >
                  {page}
                </button>
              )
            ))}
            
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg bg-[#1a2235] text-[#64748b] hover:text-cyan-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          
          <div className="text-xs text-[#64748b]">
            Halaman <span className="text-[#e2e8f0] font-semibold">{currentPage}</span> / {totalPages}
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      {selectedTx && (
        <div className="rounded-2xl border border-cyan-500/20 bg-[#111827] p-5 animate-fadeIn">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-xs text-[#64748b] mb-1">Detail Transaksi</p>
              <h3 className="text-base font-bold text-[#e2e8f0] font-mono">{selectedTx.id}</h3>
            </div>
            <div className="flex items-center gap-2">
              <RiskBadge value={selectedTx.riskLevel} size="md" />
              <button onClick={() => setSelectedTx(null)} className="text-[#475569] hover:text-[#94a3b8] text-lg leading-none">×</button>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Sender", value: `${selectedTx.senderName} (${selectedTx.senderId})` },
              { label: "Receiver", value: `${selectedTx.receiverName} (${selectedTx.receiverId})` },
              { label: "Amount", value: formatCurrency(selectedTx.amount) },
              { label: "Timestamp", value: selectedTx.timestamp },
              { label: "Lokasi", value: selectedTx.location },
              { label: "Risk Score", value: `${selectedTx.riskScore}/10` },
              { label: "Z-Score", value: selectedTx.zScore?.toFixed(2) ?? "N/A" },
              { label: "Metode Deteksi", value: selectedTx.method.toUpperCase() },
            ].map(({ label, value }) => (
              <div key={label} className="bg-[#0d1626] rounded-xl p-3">
                <p className="text-[10px] text-[#475569] uppercase tracking-wider mb-1">{label}</p>
                <p className="text-xs font-semibold text-[#e2e8f0]">{value}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
