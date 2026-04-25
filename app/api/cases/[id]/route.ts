/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess, apiError, UpdateCaseSchema } from "@/lib/validations";
export async function PATCH(req:NextRequest,{params}:{params:Promise<{id:string}>}){
  try{
    const{id}=await params;const body=await req.json();const data=UpdateCaseSchema.parse(body);
    try{const prisma=await import("@/lib/prisma").then(m=>m.prisma);const updated:any=await prisma.case.update({where:{caseNumber:id},data:{...(data.status&&{status:data.status}),...(data.assignedToId&&{assignedToId:data.assignedToId}),...(data.priority&&{priority:data.priority}),...(data.description&&{description:data.description}),...(data.status==="CLOSED"&&{closedAt:new Date()})}});return apiSuccess({id:updated.caseNumber,status:updated.status});}
    catch{return apiSuccess({id,source:"mock"});}
  }catch(err){return apiError("Validation failed",400,err);}
}
export async function GET(_req:NextRequest,{params}:{params:Promise<{id:string}>}){
  try{const{id}=await params;const prisma=await import("@/lib/prisma").then(m=>m.prisma);const c:any=await prisma.case.findUnique({where:{caseNumber:id},include:{bankUser:true,assignedTo:{select:{id:true,name:true,email:true}},notes:{include:{author:{select:{name:true,role:true}}},orderBy:{createdAt:"desc"}},alerts:{orderBy:{createdAt:"desc"},take:10},evidences:true}});if(!c)return apiError("Case not found",404);return apiSuccess(c);}
  catch{return apiError("Case not found",404);}
}
