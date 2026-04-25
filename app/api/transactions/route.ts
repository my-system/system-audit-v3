/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess, apiError, PaginationSchema, FilterSchema, paginateMeta } from "@/lib/validations";
import { transactions as mockTxs } from "@/data/dummy";
export async function GET(req:NextRequest){
  try{
    const sp=Object.fromEntries(req.nextUrl.searchParams);
    const{page,limit}=PaginationSchema.parse(sp);const filters=FilterSchema.parse(sp);
    try{
      const prisma=await import("@/lib/prisma").then(m=>m.prisma);
      await prisma.$queryRaw`SELECT 1`;
      const where:any={};
      if(filters.riskLevel&&filters.riskLevel!=="all")where.riskLevel=filters.riskLevel;
      if(filters.location)where.location={contains:filters.location,mode:"insensitive"};
      if(filters.search)where.externalId={contains:filters.search,mode:"insensitive"};
      if(filters.amountMin||filters.amountMax){where.amount={};if(filters.amountMin)where.amount.gte=filters.amountMin;if(filters.amountMax)where.amount.lte=filters.amountMax;}
      if(filters.dateFrom||filters.dateTo){where.timestamp={};if(filters.dateFrom)where.timestamp.gte=new Date(filters.dateFrom);if(filters.dateTo)where.timestamp.lte=new Date(filters.dateTo);}
      const[total,data]=await Promise.all([prisma.transaction.count({where}),prisma.transaction.findMany({where,orderBy:{timestamp:"desc"},skip:(page-1)*limit,take:limit,include:{sender:{select:{externalId:true,name:true}},receiver:{select:{externalId:true,name:true}},alert:{select:{id:true,score:true,status:true}}}})]);
      return apiSuccess((data as any[]).map((t:any)=>({id:t.externalId,senderId:t.sender.externalId,senderName:t.sender.name??t.sender.externalId,receiverId:t.receiver.externalId,receiverName:t.receiver.name??t.receiver.externalId,amount:Number(t.amount),timestamp:t.timestamp.toISOString().replace("T"," ").slice(0,19),location:t.location??"—",riskScore:t.riskScore,riskLevel:t.riskLevel.toLowerCase(),status:t.status.toLowerCase(),zScore:t.zScore,method:t.detectionMethod?.toLowerCase().replace(/_/g,"-")??"z-score",isCircular:t.isCircular,alertId:t.alert?.id??null})),paginateMeta(total,page,limit));
    }catch{
      const filtered=mockTxs.filter(t=>{if(filters.riskLevel&&filters.riskLevel!=="all"&&t.riskLevel!==filters.riskLevel.toLowerCase())return false;if(filters.search&&!t.id.includes(filters.search)&&!t.senderName.toLowerCase().includes(filters.search.toLowerCase()))return false;return true;});
      return apiSuccess(filtered.slice((page-1)*limit,page*limit),paginateMeta(filtered.length,page,limit));
    }
  }catch(err){return apiError("Invalid request parameters",400,err);}
}
