/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/validations";
export async function GET(_req:NextRequest){
  try{
    const prisma=await import("@/lib/prisma").then(m=>m.prisma);
    await prisma.$queryRaw`SELECT 1`;
    const[totalTx,totalAlerts,criticalAlerts,openCases,amtAgg,auditLogs]=await Promise.all([prisma.transaction.count(),prisma.alert.count(),prisma.alert.count({where:{riskLevel:"CRITICAL"}}),prisma.case.count({where:{status:{not:"CLOSED"}}}),prisma.transaction.aggregate({_sum:{amount:true}}),prisma.auditLog.findMany({take:20,orderBy:{createdAt:"desc"},include:{user:{select:{name:true,role:true}}}})]);
    return apiSuccess({executive:{period:new Date().toLocaleDateString("id-ID",{month:"long",year:"numeric"}),totalTransactions:totalTx,totalAlerts,criticalAlerts,openCases,totalAmount:Number(amtAgg._sum.amount??0),fraudRate:totalTx>0?+((totalAlerts/totalTx)*100).toFixed(2):0},auditLogs:(auditLogs as any[]).map((l:any)=>({user:l.user.name,role:l.user.role,action:l.action,resource:l.resource,time:l.createdAt.toISOString().replace("T"," ").slice(0,19),ip:l.ipAddress??"—"})),source:"database"});
  }catch{return apiSuccess({executive:{period:"April 2026",totalTransactions:24_891,totalAlerts:342,criticalAlerts:28,openCases:4,totalAmount:4_872_450_000_000,fraudRate:1.37},auditLogs:[{user:"Rudi Hartanto",role:"AUDITOR",action:"Membuka case CASE-001",resource:"cases",time:"2026-04-23 09:35",ip:"103.28.44.12"},{user:"Admin Sentinel",role:"ADMIN",action:"Mengubah threshold Z-Score",resource:"settings",time:"2026-04-23 09:10",ip:"10.0.0.1"},{user:"Maya Dewi",role:"ANALYST",action:"Export laporan CSV",resource:"reports",time:"2026-04-23 09:05",ip:"180.244.12.88"}],source:"mock"});}
}
