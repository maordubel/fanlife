import {guard,json} from '../../../players/_http'
import {readReport,setReportStatus} from '@/lib/life/admin/reports'
export const dynamic='force-dynamic'
/** One report, with its picture. */
export async function GET(r:Request,{params}:{params:{id:string}}){
 const g=guard(r);if(g.error)return g.error
 const rep=await readReport(params.id).catch(()=>null);return rep?json({report:rep}):json({error:'Not found.'},404)
}
/** {status:'open'|'done'} */
export async function PATCH(r:Request,{params}:{params:{id:string}}){
 const g=guard(r,true);if(g.error)return g.error
 let b:{status?:unknown};try{b=JSON.parse(await r.text()||'{}')}catch{return json({error:'Invalid JSON.'},400)}
 if(b.status!=='open'&&b.status!=='done')return json({error:'Status is open or done.'},400)
 try{return json({reports:await setReportStatus(params.id,b.status)})}catch{return json({error:'Not saved.'},503)}
}
