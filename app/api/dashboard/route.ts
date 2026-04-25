/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/validations";
function sr(s:number){const x=Math.sin(s)*10000;return x-Math.floor(x);}
function mock(){
  const days=Array.from({length:30},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(29-i));return{date:d.toISOString().split("T")[0],transactions:Math.round(160+Math.sin(i*0.4)*40+sr(i*7+1)*30),alerts:Math.round(10+Math.sin(i*0.6)*5+sr(i*13+3)*8),amount:Math.round((160+Math.sin(i*0.4)*40)*45_000_000)};});
  return{kpi:{totalTransactions:24_891,totalAlerts:342,criticalAlerts:28,highAlerts:89,totalAmount:4_872_450_000_000,activeUsers:387,fraudRate:1.37,openCases:4},trends:days,riskDistribution:[{level:"CRITICAL",count:28,color:"#ef4444"},{level:"HIGH",count:89,color:"#f59e0b"},{level:"MEDIUM",count:225,color:"#eab308"},{level:"LOW",count:3892,color:"#10b981"}],recentActivity:[{id:"1",time:"13:05",message:"Alert CRITICAL: TX013 – Velocity fraud terdeteksi",type:"alert",severity:"critical"},{id:"2",time:"12:47",message:"Case CASE-004 diperbarui oleh Rudi Hartanto",type:"case",severity:"high"},{id:"3",time:"12:30",message:"CSV upload berhasil — 4,991 baris diimport",type:"upload"},{id:"4",time:"11:58",message:"Circular transfer cluster terdeteksi: Jakarta Utara",type:"cluster",severity:"critical"},{id:"5",time:"11:30",message:"AI Alert: TX009 Isolation Forest score 7.9",type:"alert",severity:"high"},{id:"6",time:"09:35",message:"Case CASE-001 dibuka – Investigasi dimulai",type:"case",severity:"critical"},{id:"7",time:"08:00",message:"Sistem Sentinel online — AI Engine aktif",type:"login"}],source:"mock"};
}
export async function GET(_req:NextRequest){
  try{
    const prisma=await import("@/lib/prisma").then(m=>m.prisma);
    await prisma.$queryRaw`SELECT 1`;
    const[totalTx,totalAlerts,criticalAlerts,highAlerts,openCases,amtAgg]=await Promise.all([prisma.transaction.count(),prisma.alert.count({where:{status:{not:"RESOLVED"}}}),prisma.alert.count({where:{riskLevel:"CRITICAL",status:{not:"RESOLVED"}}}),prisma.alert.count({where:{riskLevel:"HIGH",status:{not:"RESOLVED"}}}),prisma.case.count({where:{status:{in:["OPEN","INVESTIGATING","ESCALATED"]}}}),prisma.transaction.aggregate({_sum:{amount:true}})]);
    const riskDist:any[]=await prisma.alert.groupBy({by:["riskLevel"],_count:{id:true},where:{status:{not:"RESOLVED"}}});
    const COLORS:Record<string,string>={CRITICAL:"#ef4444",HIGH:"#f59e0b",MEDIUM:"#eab308",LOW:"#10b981"};
    const trends=[];
    for(let i=29;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);d.setHours(0,0,0,0);const next=new Date(d);next.setDate(next.getDate()+1);const[txCnt,alCnt,amtDay]=await Promise.all([prisma.transaction.count({where:{timestamp:{gte:d,lt:next}}}),prisma.alert.count({where:{createdAt:{gte:d,lt:next}}}),prisma.transaction.aggregate({where:{timestamp:{gte:d,lt:next}},_sum:{amount:true}})]);trends.push({date:d.toISOString().split("T")[0],transactions:txCnt,alerts:alCnt,amount:Number(amtDay._sum.amount??0)});}
    return apiSuccess({kpi:{totalTransactions:totalTx,totalAlerts,criticalAlerts,highAlerts,totalAmount:Number(amtAgg._sum.amount??0),activeUsers:0,fraudRate:totalTx>0?+((totalAlerts/totalTx)*100).toFixed(2):0,openCases},trends,riskDistribution:riskDist.map((r:any)=>({level:r.riskLevel,count:r._count.id,color:COLORS[r.riskLevel]??"#64748b"})),source:"database"});
  }catch{return apiSuccess(mock());}
}
