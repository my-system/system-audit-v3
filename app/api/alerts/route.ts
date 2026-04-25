/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess, apiError, PaginationSchema, FilterSchema, ResolveAlertSchema, paginateMeta } from "@/lib/validations";
import { alerts as mockAlerts } from "@/data/dummy";
export async function GET(req:NextRequest){
  try{
    const sp=Object.fromEntries(req.nextUrl.searchParams);
    const{page,limit}=PaginationSchema.parse(sp);const filters=FilterSchema.parse(sp);
    try{
      const prisma=await import("@/lib/prisma").then(m=>m.prisma);
      await prisma.$queryRaw`SELECT 1`;
      const where:any={};
      if(filters.riskLevel&&filters.riskLevel!=="all")where.riskLevel=filters.riskLevel;
      if(filters.status&&filters.status!=="all")where.status=filters.status;
      const[total,data]=await Promise.all([prisma.alert.count({where}),prisma.alert.findMany({where,orderBy:{createdAt:"desc"},skip:(page-1)*limit,take:limit,include:{bankUser:{select:{externalId:true,name:true}},transaction:{select:{externalId:true,location:true}}}})]);
      return apiSuccess((data as any[]).map((a:any)=>({id:a.id,txId:a.transaction.externalId,userId:a.bankUser.externalId,userName:a.bankUser.name??a.bankUser.externalId,reason:a.reason,riskLevel:a.riskLevel.toLowerCase(),score:a.score,status:a.status.toLowerCase(),timestamp:a.createdAt.toISOString().replace("T"," ").slice(0,19),location:a.transaction.location??"—",detection:a.detectionType})),paginateMeta(total,page,limit));
    }catch{
      const filtered=mockAlerts.filter(a=>{if(filters.riskLevel&&filters.riskLevel!=="all"&&a.riskLevel!==filters.riskLevel.toLowerCase())return false;if(filters.status&&filters.status!=="all"&&a.status!==filters.status)return false;return true;});
      return apiSuccess(filtered.slice((page-1)*limit,page*limit),paginateMeta(filtered.length,page,limit));
    }
  }catch(err){return apiError("Invalid request",400,err);}
}
export async function PATCH(req:NextRequest){
  try{
    const body=await req.json();const{alertIds,resolvedBy}=ResolveAlertSchema.parse(body);
    try{const prisma=await import("@/lib/prisma").then(m=>m.prisma);const updated=await prisma.alert.updateMany({where:{id:{in:alertIds}},data:{status:"RESOLVED",resolvedAt:new Date(),resolvedBy}});return apiSuccess({updated:updated.count});}
    catch{return apiSuccess({updated:alertIds.length,source:"mock"});}
  }catch(err){return apiError("Validation failed",400,err);}
}
