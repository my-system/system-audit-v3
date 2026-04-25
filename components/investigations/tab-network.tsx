"use client";
import { useEffect, useRef, useState } from "react";
import { graphNodes, graphEdges } from "@/data/dummy";
import { formatCurrency, cn } from "@/lib/utils";
import { RiskBadge } from "@/components/ui/risk-badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { InvestigationCase } from "@/types";
import { Network, RefreshCw, ZoomIn, ZoomOut, Maximize2, AlertTriangle } from "lucide-react";

interface Props { selectedCase: InvestigationCase | null; }

const RISK_COLOR: Record<string, string> = { critical:"#ef4444", high:"#f59e0b", medium:"#eab308", low:"#10b981" };
const RISK_GLOW:  Record<string, string> = { critical:"rgba(239,68,68,0.4)", high:"rgba(245,158,11,0.35)", medium:"rgba(234,179,8,0.3)", low:"rgba(16,185,129,0.3)" };

export function TabNetwork({ selectedCase }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sel, setSel] = useState<typeof graphNodes[0] | null>(null);
  const animRef = useRef<number>(0);
  const posRef = useRef<Map<string, {x:number;y:number;vx:number;vy:number}>>(new Map());
  const frameRef = useRef(0);

  if (!selectedCase) return (
    <EmptyState variant="no-results" title="Pilih Case" description="Pilih case untuk melihat network graph akun terkait." />
  );

  // Filter relevant nodes: selectedCase userId + connected accounts
  const relatedIds = new Set([selectedCase.userId]);
  graphEdges.forEach(e => {
    if (relatedIds.has(e.source)) relatedIds.add(e.target);
    if (relatedIds.has(e.target)) relatedIds.add(e.source);
  });
  const visNodes = graphNodes.filter(n => relatedIds.has(n.id));
  const visEdges = graphEdges.filter(e => relatedIds.has(e.source) && relatedIds.has(e.target));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;

    // Init positions in a circle
    visNodes.forEach((node, i) => {
      if (!posRef.current.has(node.id)) {
        const angle = (i / visNodes.length) * Math.PI * 2;
        const r = Math.min(W, H) * 0.28;
        posRef.current.set(node.id, {
          x: W/2 + Math.cos(angle)*r,
          y: H/2 + Math.sin(angle)*r,
          vx: 0, vy: 0,
        });
      }
    });

    const draw = () => {
      frameRef.current++;
      ctx.clearRect(0,0,W,H);

      // Background grid
      ctx.strokeStyle="rgba(30,45,69,0.25)"; ctx.lineWidth=0.5;
      for(let x=0;x<W;x+=36){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for(let y=0;y<H;y+=36){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}

      // Force simulation
      visNodes.forEach(n1 => {
        const p1 = posRef.current.get(n1.id)!;
        visNodes.forEach(n2 => {
          if(n1.id===n2.id) return;
          const p2 = posRef.current.get(n2.id)!;
          const dx=p1.x-p2.x, dy=p1.y-p2.y;
          const dist=Math.sqrt(dx*dx+dy*dy)||1;
          const repel=4000/(dist*dist);
          p1.vx+=(dx/dist)*repel*0.01; p1.vy+=(dy/dist)*repel*0.01;
        });
        p1.vx+=(W/2-p1.x)*0.002; p1.vy+=(H/2-p1.y)*0.002;
        p1.vx*=0.82; p1.vy*=0.82;
        p1.x=Math.max(50,Math.min(W-50,p1.x+p1.vx));
        p1.y=Math.max(50,Math.min(H-50,p1.y+p1.vy));
      });

      // Spring edges
      visEdges.forEach(e => {
        const p1=posRef.current.get(e.source); const p2=posRef.current.get(e.target);
        if(!p1||!p2) return;
        const dx=p2.x-p1.x, dy=p2.y-p1.y;
        const dist=Math.sqrt(dx*dx+dy*dy)||1;
        const spring=(dist-130)*0.004;
        p1.vx+=(dx/dist)*spring; p1.vy+=(dy/dist)*spring;
        p2.vx-=(dx/dist)*spring; p2.vy-=(dy/dist)*spring;
      });

      // Draw edges
      visEdges.forEach(e => {
        const p1=posRef.current.get(e.source); const p2=posRef.current.get(e.target);
        if(!p1||!p2) return;
        const src=visNodes.find(n=>n.id===e.source)!;
        const isCircular=visEdges.some(r=>r.source===e.target&&r.target===e.source);
        const color=RISK_COLOR[src?.risk??"medium"];

        const grad=ctx.createLinearGradient(p1.x,p1.y,p2.x,p2.y);
        grad.addColorStop(0,color+"99"); grad.addColorStop(1,color+"22");
        ctx.beginPath(); ctx.moveTo(p1.x,p1.y); ctx.lineTo(p2.x,p2.y);
        ctx.strokeStyle=grad; ctx.lineWidth=isCircular?2.5:1.5;
        if(isCircular) ctx.setLineDash([6,4]); else ctx.setLineDash([]);
        ctx.stroke(); ctx.setLineDash([]);

        // Arrow
        const angle=Math.atan2(p2.y-p1.y,p2.x-p1.x);
        const mx=(p1.x+p2.x)/2, my=(p1.y+p2.y)/2;
        ctx.save(); ctx.translate(mx,my); ctx.rotate(angle);
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(-9,-4); ctx.lineTo(-9,4);
        ctx.fillStyle=color+"99"; ctx.fill(); ctx.restore();
      });

      // Draw nodes
      visNodes.forEach(node => {
        const pos=posRef.current.get(node.id)!;
        const r=16+node.connections*1.2;
        const color=RISK_COLOR[node.risk];
        const glow=RISK_GLOW[node.risk];
        const isSelected=sel?.id===node.id;
        const isMain=node.id===selectedCase.userId;

        // Pulse
        if(node.risk==="critical"||isMain){
          const pulse=Math.sin(frameRef.current*0.06)*0.5+0.5;
          ctx.beginPath(); ctx.arc(pos.x,pos.y,r+10+pulse*8,0,Math.PI*2);
          ctx.fillStyle=color+(isMain?"30":"18"); ctx.fill();
        }

        // Glow
        const rg=ctx.createRadialGradient(pos.x,pos.y,0,pos.x,pos.y,r*2.2);
        rg.addColorStop(0,glow); rg.addColorStop(1,"transparent");
        ctx.beginPath(); ctx.arc(pos.x,pos.y,r*2.2,0,Math.PI*2);
        ctx.fillStyle=rg; ctx.fill();

        // Node
        ctx.beginPath(); ctx.arc(pos.x,pos.y,r,0,Math.PI*2);
        const ng=ctx.createRadialGradient(pos.x-r*0.3,pos.y-r*0.3,0,pos.x,pos.y,r);
        ng.addColorStop(0,color+"cc"); ng.addColorStop(1,color+"44");
        ctx.fillStyle=ng; ctx.fill();
        ctx.strokeStyle=isSelected||isMain?color:"transparent";
        ctx.lineWidth=isSelected?3:isMain?2.5:0; ctx.stroke();

        // Ring for main node
        if(isMain){
          ctx.beginPath(); ctx.arc(pos.x,pos.y,r+5,0,Math.PI*2);
          ctx.strokeStyle=color+"60"; ctx.lineWidth=2; ctx.setLineDash([4,4]); ctx.stroke(); ctx.setLineDash([]);
        }

        // Label
        ctx.fillStyle="#e2e8f0"; ctx.font="bold 9px monospace"; ctx.textAlign="center";
        ctx.fillText(node.id,pos.x,pos.y+3);
        ctx.fillStyle="#94a3b8"; ctx.font="8px sans-serif";
        ctx.fillText(node.label.split(" ")[0],pos.x,pos.y+r+13);
      });

      animRef.current=requestAnimationFrame(draw);
    };

    animRef.current=requestAnimationFrame(draw);

    const onClick=(e: MouseEvent)=>{
      const rect=canvas.getBoundingClientRect();
      const mx=(e.clientX-rect.left)*(canvas.width/rect.width);
      const my=(e.clientY-rect.top)*(canvas.height/rect.height);
      for(const node of visNodes){
        const pos=posRef.current.get(node.id)!;
        const r=16+node.connections*1.2;
        if((mx-pos.x)**2+(my-pos.y)**2<r*r){setSel(p=>p?.id===node.id?null:node);return;}
      }
      setSel(null);
    };
    canvas.addEventListener("click",onClick);
    return ()=>{ cancelAnimationFrame(animRef.current); canvas.removeEventListener("click",onClick); };
  }, [selectedCase.userId, visNodes.length, visEdges.length]);

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Metrics */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label:"Nodes Terkait", value:visNodes.length, color:"text-cyan-400"   },
          { label:"Edges",         value:visEdges.length, color:"text-blue-400"   },
          { label:"Circular Flows",value:visEdges.filter(e=>visEdges.some(r=>r.source===e.target&&r.target===e.source)).length/2|0, color:"text-orange-400" },
          { label:"Critical Nodes",value:visNodes.filter(n=>n.risk==="critical").length, color:"text-red-400" },
        ].map(({label,value,color})=>(
          <div key={label} className="rounded-xl border border-[#1e2d45] bg-[#111827] p-3 text-center">
            <p className={cn("text-2xl font-black",color)}>{value}</p>
            <p className="text-[10px] text-[#64748b] mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Canvas */}
      <div className="rounded-2xl border border-[#1e2d45] bg-[#111827] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#1e2d45]">
          <div>
            <h3 className="text-sm font-semibold text-[#e2e8f0]">Network Relasi — {selectedCase.id}</h3>
            <p className="text-xs text-[#64748b]">Klik node untuk detail • Garis putus = circular flow</p>
          </div>
          <div className="flex items-center gap-2">
            {Object.entries(RISK_COLOR).map(([r,c])=>(
              <div key={r} className="flex items-center gap-1 text-[9px] text-[#64748b]">
                <span className="w-2 h-2 rounded-full" style={{background:c}}/>{r}
              </div>
            ))}
            <button className="p-1.5 rounded-lg bg-[#1a2235] text-[#64748b] hover:text-cyan-400 transition-all ml-2">
              <RefreshCw className="w-3.5 h-3.5"/>
            </button>
          </div>
        </div>
        <div className="relative">
          <canvas ref={canvasRef} width={860} height={420} className="w-full" style={{display:"block"}}/>
          {sel && (
            <div className="absolute top-4 right-4 w-52 rounded-xl bg-[#0d1626]/95 border border-[#1e2d45] p-4 backdrop-blur-sm animate-fadeIn">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#e2e8f0]">{sel.label}</span>
                <RiskBadge value={sel.risk}/>
              </div>
              <div className="space-y-2 text-xs">
                {[["ID", sel.id],["Amount",formatCurrency(sel.amount)],["Koneksi",`${sel.connections} edges`]].map(([k,v])=>(
                  <div key={k} className="flex justify-between">
                    <span className="text-[#64748b]">{k}</span>
                    <span className="text-[#e2e8f0] font-medium">{v}</span>
                  </div>
                ))}
              </div>
              {sel.id===selectedCase.userId && (
                <div className="mt-3 text-[10px] text-center text-cyan-400 bg-cyan-500/10 rounded-lg py-1">⭐ Main suspect</div>
              )}
              <button className="mt-3 w-full py-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 text-xs hover:bg-cyan-500/20 transition-all">
                Buka Detail →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Circular paths table */}
      {visEdges.filter(e=>visEdges.some(r=>r.source===e.target&&r.target===e.source)).length > 0 && (
        <div className="rounded-2xl border border-orange-500/20 bg-[#111827] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#1e2d45] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-400"/>
            <h3 className="text-sm font-semibold text-[#e2e8f0]">Circular Flows Terdeteksi</h3>
          </div>
          <div className="p-4 space-y-2">
            {[
              { path:"U001 → U099 → U001", amount:"Rp 898jt", duration:"30 mnt", risk:"critical" },
              { path:"U045 → U009 → U034 → U045", amount:"Rp 585jt", duration:"35 mnt", risk:"critical" },
            ].map((f,i)=>(
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-[#0d1626] border border-orange-500/10 hover:border-orange-500/30 transition-all">
                <span className="font-mono text-sm text-orange-400">{f.path}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-[#e2e8f0]">{f.amount}</span>
                  <span className="text-[10px] text-[#64748b]">{f.duration}</span>
                  <RiskBadge value={f.risk}/>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
