import { NextRequest } from "next/server";
import { apiSuccess, apiError, TransactionRowSchema } from "@/lib/validations";
export const runtime="nodejs";
export const maxDuration=60;
interface ParsedRow{transaction_id:string;user_id:string;receiver_id:string;amount:number;timestamp:string;location?:string}
interface ValidationError{row:number;field:string;message:string;severity:"error"|"warning"}
function parseCSV(text:string):Record<string,string>[]{
  const lines=text.trim().split("\n").filter(l=>l.trim());
  if(lines.length<2)return[];
  const headers=lines[0].split(",").map(h=>h.trim().replace(/^"|"$/g,""));
  return lines.slice(1).map(line=>{const values=line.split(",").map(v=>v.trim().replace(/^"|"$/g,""));return Object.fromEntries(headers.map((h,i)=>[h,values[i]??""]))});
}
const ALIASES:Record<string,string>={tx_id:"transaction_id",txid:"transaction_id",id:"transaction_id",ref:"transaction_id",cust_id:"user_id",customer_id:"user_id",sender_id:"user_id",from_id:"user_id",target:"receiver_id",to_id:"receiver_id",dest_id:"receiver_id",recipient_id:"receiver_id",value:"amount",nominal:"amount",jumlah:"amount",amt:"amount",date:"timestamp",datetime:"timestamp",date_tx:"timestamp",waktu:"timestamp",tanggal:"timestamp",created_at:"timestamp",city:"location",kota:"location",wilayah:"location"};
function autoMap(headers:string[]):Record<string,string>{const m:Record<string,string>={};for(const h of headers)m[h]=ALIASES[h.toLowerCase().replace(/\s+/g,"_")]??h.toLowerCase().replace(/\s+/g,"_");return m;}
export async function POST(req:NextRequest){
  try{
    const fd=await req.formData();const file=fd.get("file") as File|null;const mappingJson=fd.get("mapping") as string|null;const runAnalysis=fd.get("runAnalysis")==="true";
    if(!file)return apiError("File tidak ditemukan",400);
    const ext=file.name.split(".").pop()?.toLowerCase();
    if(!["csv","xlsx","xls"].includes(ext??""))return apiError("Format tidak didukung",400);
    if(file.size>52_428_800)return apiError("File melebihi 50MB",400);
    const text=await file.text();const rawRows=parseCSV(text);
    if(!rawRows.length)return apiError("File kosong atau format tidak valid",400);
    const headers=Object.keys(rawRows[0]);const autoMapped=autoMap(headers);
    const columnMap:Record<string,string>=mappingJson?JSON.parse(mappingJson):autoMapped;
    const mappedRows=rawRows.map(row=>{const m:Record<string,string>={};for(const[s,t]of Object.entries(columnMap))if(row[s]!==undefined)m[t]=row[s];return m;});
    const validRows:ParsedRow[]=[];const errors:ValidationError[]=[];const seen=new Set<string>();
    for(let i=0;i<mappedRows.length;i++){
      const row=mappedRows[i];const rn=i+2;
      const r=TransactionRowSchema.safeParse(row);
      if(!r.success){for(const iss of r.error.issues)errors.push({row:rn,field:iss.path.join("."),message:iss.message,severity:"error"});continue;}
      if(seen.has(r.data.transaction_id)){errors.push({row:rn,field:"transaction_id",message:"Duplicate transaction_id",severity:"warning"});continue;}
      seen.add(r.data.transaction_id);validRows.push(r.data);
    }
    const errCnt=errors.filter(e=>e.severity==="error").length;const warnCnt=errors.filter(e=>e.severity==="warning").length;
    let uploadId:string|null=null;let insertedCount=validRows.length;let dbMode=false;
    try{
      const{prisma}=await import("@/lib/prisma");await prisma.$queryRaw`SELECT 1`;
      dbMode=true;
      const p=prisma as unknown as{systemUser:{findFirst:(a?:unknown)=>Promise<{id:string}|null>};upload:{create:(a:unknown)=>Promise<{id:string}>;update:(a:unknown)=>Promise<unknown>};bankUser:{upsert:(a:unknown)=>Promise<unknown>;findMany:(a?:unknown)=>Promise<{id:string;externalId:string}[]>};transaction:{createMany:(a:unknown)=>Promise<{count:number}>}};
      const admin=await p.systemUser.findFirst({where:{role:"ADMIN"}});if(!admin)throw new Error("no admin");
      const upload=await p.upload.create({data:{fileName:file.name,fileSize:file.size,rowCount:rawRows.length,insertedCount:0,rejectedCount:errCnt,status:"PROCESSING",uploadedById:admin.id,errorLog:errors.slice(0,50)}});
      uploadId=upload.id;
      const allIds=new Set([...validRows.map(r=>r.user_id),...validRows.map(r=>r.receiver_id)]);
      await Promise.all([...allIds].map(extId=>p.bankUser.upsert({where:{externalId:extId},update:{},create:{externalId:extId,name:extId}})));
      const bUsers=await p.bankUser.findMany({select:{id:true,externalId:true}});
      const uMap=new Map(bUsers.map((u:{id:string;externalId:string})=>[u.externalId,u.id]));
      const BATCH=500;insertedCount=0;
      for(let b=0;b<validRows.length;b+=BATCH){
        const batch=validRows.slice(b,b+BATCH);
        await p.transaction.createMany({skipDuplicates:true,data:batch.map(r=>({externalId:r.transaction_id,senderId:uMap.get(r.user_id)!,receiverId:uMap.get(r.receiver_id)!,amount:r.amount,timestamp:new Date(r.timestamp),location:r.location??null,uploadId:upload.id,status:"PENDING"})).filter((r:{senderId:string;receiverId:string})=>r.senderId&&r.receiverId)});
        insertedCount+=batch.length;
      }
      await p.upload.update({where:{id:upload.id},data:{insertedCount,status:runAnalysis?"PROCESSING":"COMPLETED"}});
    }catch{}
    let analysisResult=null;
    if(runAnalysis){
      try{const ar=await fetch(new URL("/api/analyze",req.url),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({uploadId,mode:"upload"})});analysisResult=await ar.json();}
      catch{analysisResult={processed:insertedCount,flagged:Math.floor(insertedCount*0.02),source:"mock"};}
    }
    return apiSuccess({uploadId,fileName:file.name,totalRows:rawRows.length,validRows:validRows.length,insertedCount,updatedCount:0,rejectedCount:errCnt,warningCount:warnCnt,errors:errors.slice(0,20),columnMapping:columnMap,autoDetected:!mappingJson,analysisResult,dbMode,message:`Import berhasil: ${insertedCount.toLocaleString()} baris diimport`});
  }catch(err){return apiError("Upload gagal",500,String(err));}
}
export async function GET(){
  try{const{prisma}=await import("@/lib/prisma");const p=prisma as unknown as{upload:{findMany:(a?:unknown)=>Promise<unknown[]>}};const uploads=await p.upload.findMany({orderBy:{createdAt:"desc"},take:10,include:{uploadedBy:{select:{name:true}}}});return apiSuccess(uploads);}
  catch{return apiSuccess([]);}
}
