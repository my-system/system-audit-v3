/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess, apiError, CreateCaseSchema, PaginationSchema, paginateMeta } from "@/lib/validations";
import { cases as mockCases } from "@/data/dummy";
export async function GET(req:NextRequest){
  const sp=Object.fromEntries(req.nextUrl.searchParams);const{page,limit}=PaginationSchema.parse(sp);
  try{
    const prisma=await import("@/lib/prisma").then(m=>m.prisma);
    await prisma.$queryRaw`SELECT 1`;
    const where:any={};if(sp.status&&sp.status!=="all")where.status=sp.status.toUpperCase();if(sp.riskLevel&&sp.riskLevel!=="all")where.riskLevel=sp.riskLevel.toUpperCase();
    const[total,data]=await Promise.all([prisma.case.count({where}),prisma.case.findMany({where,orderBy:{createdAt:"desc"},skip:(page-1)*limit,take:limit,include:{bankUser:{select:{externalId:true,name:true,location:true}},assignedTo:{select:{name:true}},notes:{include:{author:{select:{name:true}}}},_count:{select:{alerts:true,evidences:true}}}})]);
    return apiSuccess((data as any[]).map((c:any)=>({id:c.caseNumber,dbId:c.id,userId:c.bankUser.externalId,userName:c.bankUser.name??c.bankUser.externalId,location:c.bankUser.location??"—",title:c.title,riskScore:c.riskScore,riskLevel:c.riskLevel.toLowerCase(),status:c.status.toLowerCase(),assignedTo:c.assignedTo?.name??"Unassigned",totalTx:c.totalTxCount,totalAmount:Number(c.totalAmount),notes:c.notes.map((n:any)=>({id:n.id,author:n.author.name,content:n.content,timestamp:n.createdAt.toISOString(),isPrivate:false})),evidences:c._count.evidences,createdAt:c.createdAt.toISOString().replace("T"," ").slice(0,19),updatedAt:c.updatedAt.toISOString().replace("T"," ").slice(0,19)})),paginateMeta(total,page,limit));
  }catch{return apiSuccess(mockCases.slice((page-1)*limit,page*limit),paginateMeta(mockCases.length,page,limit));}
}
export async function POST(req:NextRequest){
  try{const body=await req.json();const data=CreateCaseSchema.parse(body);
    try{const prisma=await import("@/lib/prisma").then(m=>m.prisma);const count=await prisma.case.count();const c:any=await prisma.case.create({data:{caseNumber:`CASE-${String(count+1).padStart(3,"0")}`,bankUserId:data.bankUserId,title:data.title,description:data.description,riskScore:data.riskScore,riskLevel:data.riskLevel,priority:data.priority??5}});return apiSuccess({id:c.caseNumber,dbId:c.id});}
    catch{return apiSuccess({id:"CASE-NEW",source:"mock"});}
  }catch(err){return apiError("Validation failed",400,err);}
}
