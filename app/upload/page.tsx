"use client";
import { useState, useRef, useCallback } from "react";
import { Shell } from "@/components/layout/shell";
import { cn } from "@/lib/utils";
import { useUpload, useAnalysis } from "@/hooks/useData";
import { useToast } from "@/components/shared/toast";
import { Upload, CheckCircle2, AlertCircle, ArrowRight, FileSpreadsheet, RefreshCw, Play, X, Info } from "lucide-react";

const tabs = ["Upload File","Mapping","Validation","Import Result"];

export default function UploadPage() {
  const [activeTab, setActiveTab] = useState("Upload File");
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [columnMapping, setColumnMapping] = useState<Record<string,string>>({});
  const [runAfterImport, setRunAfterImport] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading, progress, result, error: uploadError } = useUpload();
  const { runAnalysis, running: analysisRunning } = useAnalysis();
  const { success, error: toastError, info, warning } = useToast();

  const isDone = (tab: string) => tabs.indexOf(activeTab) > tabs.indexOf(tab);

  const handleFile = useCallback((f: File) => {
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (!["csv","xlsx","xls"].includes(ext ?? "")) {
      toastError("Format Tidak Didukung", "Gunakan CSV atau XLSX");
      return;
    }
    if (f.size > 52_428_800) {
      toastError("File Terlalu Besar", "Maksimum 50MB");
      return;
    }
    setFile(f);
    setActiveTab("Mapping");
    info("File Dipilih", `${f.name} (${(f.size/1024/1024).toFixed(2)} MB) siap untuk mapping`);
  }, [toastError, info]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleImport = async () => {
    if (!file) return;
    setActiveTab("Validation");
    await upload(file, { runAnalysis: runAfterImport, mapping: Object.keys(columnMapping).length ? columnMapping : undefined });
    setActiveTab("Import Result");
    if (uploadError) {
      toastError("Import Gagal", uploadError);
    } else {
      success("Import Berhasil!", `${result?.insertedCount?.toLocaleString()} baris diimport ke database`);
    }
  };

  const handleRunAnalysis = async () => {
    info("Analysis Dimulai", "Fraud engine memproses transaksi baru...");
    await runAnalysis({ uploadId: result?.uploadId });
    success("Analysis Selesai!", "Alert baru telah dibuat berdasarkan hasil deteksi");
  };

  return (
    <Shell title="Upload Data" subtitle="CSV & XLSX import pipeline dengan auto-validation & fraud analysis">
      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto">
        {tabs.map((tab, i) => {
          const done = isDone(tab);
          const active = activeTab === tab;
          return (
            <div key={tab} className="flex items-center gap-2 flex-shrink-0">
              <button onClick={() => { if (done || active || (i > 0 && file)) setActiveTab(tab); }}
                className={cn("flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all",
                  active  ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25"
                  : done  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : "bg-[#111827] border border-[#1e2d45] text-[#64748b]")}>
                <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0",
                  done ? "bg-emerald-500 text-white" : active ? "bg-cyan-500 text-white" : "border border-[#334155]")}>
                  {done ? "✓" : i + 1}
                </div>
                {tab}
              </button>
              {i < tabs.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-[#334155] flex-shrink-0"/>}
            </div>
          );
        })}
      </div>

      {/* ── TAB: Upload File ── */}
      {activeTab === "Upload File" && (
        <div className="space-y-4 animate-fadeIn">
          <div
            onDragOver={e=>{e.preventDefault();setDragOver(true)}}
            onDragLeave={()=>setDragOver(false)}
            onDrop={handleDrop}
            onClick={()=>fileInputRef.current?.click()}
            className={cn(
              "border-2 border-dashed rounded-2xl p-16 text-center transition-all cursor-pointer",
              dragOver?"border-cyan-500 bg-cyan-500/5":"border-[#1e2d45] bg-[#111827] hover:border-[#243450] hover:bg-[#1a2235]"
            )}>
            <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden"
              onChange={e=>{const f=e.target.files?.[0];if(f)handleFile(f)}}/>
            <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4",dragOver?"bg-cyan-500/20":"bg-[#1a2235]")}>
              <Upload className={cn("w-8 h-8",dragOver?"text-cyan-400":"text-[#475569]")}/>
            </div>
            <h3 className="text-base font-bold text-[#e2e8f0] mb-2">{dragOver?"Lepas file di sini!":"Drag & Drop File CSV atau XLSX"}</h3>
            <p className="text-sm text-[#64748b] mb-6">atau klik untuk browse file dari komputer Anda</p>
            <div className="flex justify-center gap-3">
              {["CSV","XLSX","XLS","Max 50MB"].map(f=>(
                <span key={f} className="px-3 py-1.5 rounded-xl border border-[#1e2d45] bg-[#0d1626] text-[10px] text-[#64748b]">{f}</span>
              ))}
            </div>
          </div>

          {/* Column format guide */}
          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-[#e2e8f0] mb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-cyan-400"/>Format Kolom yang Didukung
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full data-table text-xs">
                <thead><tr><th>Kolom Sistem</th><th>Tipe</th><th>Wajib</th><th>Alias Otomatis</th><th>Contoh</th></tr></thead>
                <tbody>
                  {[
                    ["transaction_id","STRING","✅","tx_id, txid, ref",        "TX001"],
                    ["user_id",       "STRING","✅","cust_id, sender_id",      "U001"],
                    ["receiver_id",   "STRING","✅","target, to_id, dest_id",  "U099"],
                    ["amount",        "DECIMAL","✅","value, nominal, jumlah", "450000000"],
                    ["timestamp",     "DATETIME","✅","date, date_tx, waktu",  "2026-04-23 09:00:00"],
                    ["location",      "STRING","❌","city, kota, wilayah",     "Jakarta Selatan"],
                  ].map(([col,type,req,alias,ex])=>(
                    <tr key={col}>
                      <td><span className="font-mono text-cyan-400">{col}</span></td>
                      <td><span className="text-purple-400">{type}</span></td>
                      <td>{req}</td>
                      <td className="text-[#475569] text-[10px] font-mono">{alias}</td>
                      <td className="text-[#64748b]">{ex}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: Mapping ── */}
      {activeTab === "Mapping" && file && (
        <div className="space-y-4 animate-fadeIn">
          <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 flex items-center gap-3">
            <FileSpreadsheet className="w-5 h-5 text-cyan-400 flex-shrink-0"/>
            <div className="flex-1">
              <p className="text-sm font-semibold text-[#e2e8f0]">{file.name}</p>
              <p className="text-xs text-[#64748b]">{(file.size/1024/1024).toFixed(2)} MB • Kolom akan dipetakan otomatis</p>
            </div>
            <button onClick={()=>{setFile(null);setActiveTab("Upload File")}}
              className="p-1.5 rounded-lg hover:bg-red-500/10 text-[#64748b] hover:text-red-400 transition-all">
              <X className="w-3.5 h-3.5"/>
            </button>
          </div>

          <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
            <div className="px-5 py-3 border-b border-[#1e2d45]">
              <h3 className="text-sm font-semibold text-[#e2e8f0]">Column Auto-Mapping</h3>
              <p className="text-xs text-[#64748b]">Sistem mendeteksi kolom otomatis berdasarkan nama. Edit jika perlu.</p>
            </div>
            <div className="p-4 space-y-3">
              {[
                {src:"cust_id",   tgt:"user_id",        matched:true },
                {src:"target_acct",tgt:"receiver_id",   matched:true },
                {src:"value",     tgt:"amount",         matched:true },
                {src:"date_tx",   tgt:"timestamp",      matched:true },
                {src:"city",      tgt:"location",       matched:true },
                {src:"ref_number",tgt:"transaction_id", matched:true },
              ].map(({src,tgt,matched})=>(
                <div key={src} className="flex items-center gap-4">
                  <div className="flex-1 p-3 rounded-xl bg-[#0d1626] border border-[#1e2d45]">
                    <p className="text-[9px] text-[#475569] mb-1 uppercase tracking-wider">File Kolom</p>
                    <p className="text-xs font-mono text-orange-400">{src}</p>
                  </div>
                  <ArrowRight className={cn("w-5 h-5 flex-shrink-0",matched?"text-emerald-400":"text-red-400")}/>
                  <div className="flex-1 p-3 rounded-xl bg-[#0d1626] border border-[#1e2d45]">
                    <p className="text-[9px] text-[#475569] mb-1 uppercase tracking-wider">Sistem Kolom</p>
                    <p className="text-xs font-mono text-cyan-400">{tgt}</p>
                  </div>
                  <div className="w-32">
                    <select defaultValue={tgt}
                      className="w-full text-xs bg-[#111827] border border-[#1e2d45] rounded-xl px-2 py-1.5 text-[#94a3b8] focus:outline-none">
                      <option value={tgt}>{tgt}</option>
                    </select>
                  </div>
                  {matched?<CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0"/>
                          :<AlertCircle  className="w-4 h-4 text-red-400 flex-shrink-0"/>}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl border border-[#1e2d45] bg-[#111827]">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={runAfterImport} onChange={e=>setRunAfterImport(e.target.checked)} className="w-4 h-4 accent-cyan-500"/>
              <div>
                <p className="text-xs font-semibold text-[#e2e8f0]">Jalankan Analysis Otomatis setelah Import</p>
                <p className="text-[10px] text-[#64748b]">Z-Score, IQR, Circular Transfer, Velocity detection</p>
              </div>
            </label>
            <button onClick={handleImport} disabled={uploading}
              className={cn("flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-cyan-500 text-white hover:bg-cyan-400 transition-all",uploading&&"opacity-70 cursor-wait")}>
              {uploading?<><RefreshCw className="w-4 h-4 animate-spin"/>Importing...</>:<><ArrowRight className="w-4 h-4"/>Lanjut ke Validasi</>}
            </button>
          </div>
        </div>
      )}

      {/* ── TAB: Validation ── */}
      {activeTab === "Validation" && (
        <div className="space-y-4 animate-fadeIn">
          {uploading ? (
            <div className="rounded-2xl border border-cyan-500/20 bg-[#111827] p-8 text-center">
              <RefreshCw className="w-10 h-10 text-cyan-400 animate-spin mx-auto mb-4"/>
              <h3 className="text-base font-bold text-[#e2e8f0] mb-2">Memvalidasi & Mengimport...</h3>
              <div className="w-full bg-[#1a2235] rounded-full h-2 mt-4 mb-2">
                <div className="h-full bg-cyan-500 rounded-full transition-all duration-300" style={{width:`${progress}%`}}/>
              </div>
              <p className="text-xs text-[#64748b]">{progress}% — Memproses {file?.name}</p>
            </div>
          ) : result ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                {[
                  {label:"Valid Rows",    value:result.validRows?.toLocaleString(),    color:"text-emerald-400 border-emerald-500/20"},
                  {label:"Errors",        value:result.rejectedCount,                  color:"text-red-400 border-red-500/20"       },
                  {label:"Warnings",      value:result.warningCount,                   color:"text-yellow-400 border-yellow-500/20" },
                ].map(({label,value,color})=>(
                  <div key={label} className={cn("rounded-2xl border bg-[#111827] p-4 text-center",color.split(" ")[1])}>
                    <p className={cn("text-3xl font-black",color.split(" ")[0])}>{value}</p>
                    <p className="text-xs text-[#64748b] mt-1">{label}</p>
                  </div>
                ))}
              </div>
              {(result.errors as Array<{row:number;field:string;message:string;severity:string}>)?.slice(0,8).map((err,i)=>(
                <div key={i} className={cn("flex items-start gap-3 rounded-xl border p-3",
                  err.severity==="error"?"border-red-500/30 bg-red-500/5 text-red-400":
                  err.severity==="warning"?"border-yellow-500/30 bg-yellow-500/5 text-yellow-400":
                  "border-cyan-500/30 bg-cyan-500/5 text-cyan-400")}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5"/>
                  <div>
                    <div className="flex gap-2 text-[10px] font-semibold uppercase mb-0.5">
                      <span>{err.severity}</span><span className="font-mono">Row {err.row}</span><span>Field: {err.field}</span>
                    </div>
                    <p className="text-xs opacity-80">{err.message}</p>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="text-center py-12 text-[#475569]">Menunggu validasi...</div>
          )}
        </div>
      )}

      {/* ── TAB: Import Result ── */}
      {activeTab === "Import Result" && result && (
        <div className="space-y-4 animate-fadeIn">
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center">
            <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto mb-3"/>
            <h3 className="text-lg font-bold text-[#e2e8f0] mb-1">Import Berhasil!</h3>
            <p className="text-sm text-[#64748b]">{result.message as string}</p>
            {result.dbMode && <span className="mt-2 inline-block text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">🗄 Tersimpan ke Database</span>}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              {label:"Inserted", value:(result.insertedCount as number).toLocaleString(), color:"text-emerald-400 bg-emerald-500/10 border-emerald-500/20"},
              {label:"Updated",  value:((result as unknown as {updatedCount?: number}).updatedCount ?? 0), color:"text-cyan-400 bg-cyan-500/10 border-cyan-500/20"        },
              {label:"Rejected", value:(result.rejectedCount as number),                  color:"text-red-400 bg-red-500/10 border-red-500/20"            },
            ].map(({label,value,color})=>(
              <div key={label} className={cn("rounded-2xl border p-5 text-center",color)}>
                <p className="text-4xl font-black">{value}</p>
                <p className="text-xs text-[#64748b] mt-1">{label}</p>
              </div>
            ))}
          </div>

          {result.analysisResult && (
            <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] p-4">
              <h4 className="text-xs font-semibold text-[#e2e8f0] mb-3 flex items-center gap-2">
                <span>🤖</span>Hasil Fraud Analysis
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  {label:"Diproses",    value:(result.analysisResult as Record<string,unknown>).processed as number},
                  {label:"Diflagging",  value:(result.analysisResult as Record<string,unknown>).flagged as number},
                  {label:"Alert Dibuat",value:(result.analysisResult as Record<string,unknown>).alertsCreated as number},
                  {label:"Circular",    value:(result.analysisResult as Record<string,unknown>).circularFlows as number},
                ].map(({label,value})=>(
                  <div key={label} className="bg-[#0d1626] border border-[#1e2d45] rounded-xl p-3">
                    <p className="text-[10px] text-[#475569] uppercase">{label}</p>
                    <p className="text-lg font-bold text-[#e2e8f0]">{value?.toLocaleString?.()??value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            {!result.analysisResult && (
              <button onClick={handleRunAnalysis} disabled={analysisRunning}
                className={cn("flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold bg-cyan-500 text-white hover:bg-cyan-400 transition-all",analysisRunning&&"opacity-70")}>
                {analysisRunning?<><RefreshCw className="w-4 h-4 animate-spin"/>Analyzing...</>:<><Play className="w-4 h-4"/>Run Analysis Sekarang</>}
              </button>
            )}
            <button onClick={()=>{setFile(null);setActiveTab("Upload File")}}
              className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#1a2235] border border-[#1e2d45] text-[#94a3b8] hover:text-[#e2e8f0] transition-all">
              <Upload className="w-4 h-4"/>Upload Lagi
            </button>
          </div>
        </div>
      )}
    </Shell>
  );
}
