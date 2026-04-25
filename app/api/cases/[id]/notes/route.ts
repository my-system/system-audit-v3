/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess, apiError, CreateNoteSchema } from "@/lib/validations";
export async function POST(req:NextRequest,{params}:{params:Promise<{id:string}>}){
  try{
    const{id}=await params;const body=await req.json();const{content,isPrivate}=CreateNoteSchema.parse(body);
    try{
      const prisma=await import("@/lib/prisma").then(m=>m.prisma);
      const caseRec:any=await prisma.case.findUnique({where:{caseNumber:id}});if(!caseRec)return apiError("Case not found",404);
      const sysUser:any=await prisma.systemUser.findFirst();
      const note:any=await prisma.caseNote.create({data:{caseId:caseRec.id,authorId:sysUser?.id??"system",content,isPrivate:isPrivate??false},include:{author:{select:{name:true,role:true}}}});
      return apiSuccess(note);
    }catch{return apiSuccess({id:`note-${Date.now()}`,content,isPrivate,createdAt:new Date().toISOString(),author:{name:"Admin",role:"ADMIN"},source:"mock"});}
  }catch(err){return apiError("Validation failed",400,err);}
}
export async function GET(_req:NextRequest,{params}:{params:Promise<{id:string}>}){
  try{const{id}=await params;const prisma=await import("@/lib/prisma").then(m=>m.prisma);const caseRec:any=await prisma.case.findUnique({where:{caseNumber:id}});if(!caseRec)return apiError("Case not found",404);const notes:any[]=await prisma.caseNote.findMany({where:{caseId:caseRec.id},include:{author:{select:{name:true,role:true}}},orderBy:{createdAt:"desc"}});return apiSuccess(notes);}
  catch{return apiSuccess([]);}
}
