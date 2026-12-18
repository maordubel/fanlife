import {guard,json} from '../../players/_http'
import {addReport,listReports,shapeReport} from '@/lib/life/admin/reports'
export const dynamic='force-dynamic'
/** The owner's LIFE reports (rule life-admin-desk): the list for the admin desk. */
export async function GET(r:Request){
 const g=guard(r);if(g.error)return g.error
 try{return json({reports:await listReports()})}catch{return json({error:'The reports are unavailable right now.'},503)}
}
/** A report from the game: picture, marked spot, note, where and when in the story. Owner session and this site only. */
export async function POST(r:Request){
 const g=guard(r,true);if(g.error)return g.error
 const text=await r.text();if(text.length>760_000)return json({error:'Report too large.'},413)
 let b:Record<string,unknown>;try{b=JSON.parse(text||'{}')}catch{return json({error:'Invalid JSON.'},400)}
 const rep=shapeReport(b);if(!rep.club)return json({error:'Which club?'},400)
 try{return json({report:await addReport(rep)})}catch{return json({error:'Not saved. Try again.'},503)}
}
