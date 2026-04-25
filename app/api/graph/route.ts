/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/validations";
import { graphNodes, graphEdges } from "@/data/dummy";
export async function GET(_req:NextRequest){
  try{
    const prisma=await import("@/lib/prisma").then(m=>m.prisma);
    await prisma.$queryRaw`SELECT 1`;
    const edges:any[]=await prisma.graphEdge.findMany({take:200,include:{source:{select:{externalId:true,name:true,riskLevel:true,riskScore:true,totalTxAmount:true}},target:{select:{externalId:true,name:true,riskLevel:true,riskScore:true,totalTxAmount:true}}},orderBy:{weight:"desc"}});
    const nodeMap=new Map<string,any>();
    for(const e of edges){const add=(u:any)=>{const ex=nodeMap.get(u.externalId);nodeMap.set(u.externalId,{id:u.externalId,label:u.name??u.externalId,risk:u.riskLevel.toLowerCase(),amount:Number(u.totalTxAmount),connections:(ex?.connections??0)+1});};add(e.source);add(e.target);}
    const[totalNodes,totalEdges,suspiciousNodes,circularFlows]=await Promise.all([prisma.bankUser.count(),prisma.graphEdge.count(),prisma.bankUser.count({where:{riskLevel:{in:["CRITICAL","HIGH"]}}}),prisma.graphEdge.count({where:{isCircular:true}})]);
    return apiSuccess({nodes:Array.from(nodeMap.values()),edges:edges.map((e:any)=>({source:e.source.externalId,target:e.target.externalId,amount:Number(e.amount),timestamp:e.timestamp.toISOString(),isCircular:e.isCircular,weight:e.weight})),metrics:{totalNodes,totalEdges,suspiciousNodes,circularFlows},circularPaths:edges.filter((e:any)=>e.isCircular).slice(0,10).map((e:any)=>({path:`${e.source.externalId} → ${e.target.externalId}`,amount:Number(e.amount)})),source:"database"});
  }catch{return apiSuccess({nodes:graphNodes,edges:graphEdges,metrics:{totalNodes:2142,totalEdges:8933,suspiciousNodes:34,circularFlows:12},circularPaths:[{path:"U001 → U099 → U001",amount:898_000_000},{path:"U045 → U009 → U034 → U045",amount:585_000_000}],source:"mock"});}
}
