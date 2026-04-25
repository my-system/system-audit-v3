/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { apiSuccess, apiError, UpdateSettingSchema } from "@/lib/validations";
const DEFAULTS:Record<string,unknown>={zscore_threshold:2.5,auto_threshold:true,lookback_days:30,risk_sensitivity:75,velocity_window_min:10,velocity_max_count:5,dormant_days:90,critical_amount:500_000_000,notify_email:true,notify_telegram:true,notify_slack:false,detection_methods:["Z_SCORE","IQR","CIRCULAR_TRANSFER","VELOCITY_FRAUD","HYBRID_AI"]};
export async function GET(){
  try{const prisma=await import("@/lib/prisma").then(m=>m.prisma);await prisma.$queryRaw`SELECT 1`;const rows:any[]=await prisma.setting.findMany();return apiSuccess({...DEFAULTS,...Object.fromEntries(rows.map((s:any)=>[s.key,s.value])),source:"database"});}
  catch{return apiSuccess({...DEFAULTS,source:"mock"});}
}
export async function PATCH(req:NextRequest){
  try{const body=await req.json();const updates=Array.isArray(body)?body:[body];const validated=updates.map((u:unknown)=>UpdateSettingSchema.parse(u));
    try{const prisma=await import("@/lib/prisma").then(m=>m.prisma);await Promise.all(validated.map(({key,value})=>prisma.setting.upsert({where:{key},update:{value},create:{key,value}})));return apiSuccess({updated:validated.length});}
    catch{return apiSuccess({updated:validated.length,source:"mock"});}
  }catch(err){return apiError("Validation failed",400,err);}
}
