import 'server-only'
import {randomBytes} from 'node:crypto'
import {fileArea} from '@/lib/master/files'

/**
 * The owner's LIFE reports (rule life-admin-desk): a marked spot in the game he does not like, with the picture, where
 * he stood, the story's moment and the device, so Claude can read it and fix the cause. Durable store
 * `worker_fanlife_files` under `life-reports/` (index.json + r/<id>.json). The newest 120 kept; older ones become
 * tombstones (rule 26). Read by Claude with SQL: `select name, body from worker_fanlife_files where name like 'life-reports/%'`.
 */
export type ReportStatus='open'|'done'
export type LifeReportMeta={id:string;at:string;club:string;take:string|null;year:number|null;screen:string;mission:string|null
 place:string|null;x:number|null;z:number|null;note:string;mark:{u:number;v:number}|null;viewport:[number,number];status:ReportStatus;shot:boolean}
export type LifeReport=LifeReportMeta&{ua:string;dpr:number;stats:unknown;state:unknown;shotData:string|null}

const area=()=>fileArea('life-reports')
const KEEP=120,SHOT_MAX=700_000,NOTE_MAX=2000
const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?Math.round(v*100)/100:null
const str=(v:unknown,max:number)=>typeof v==='string'?v.slice(0,max):''

/** validate and shape a report from the game (never trusts sizes or types) */
export function shapeReport(b:Record<string,unknown>,now=new Date()):LifeReport{
 const shot=typeof b.shot==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.shot)&&b.shot.length<=SHOT_MAX?b.shot:null
 const m=b.mark as {u?:unknown;v?:unknown}|null|undefined, u=num(m?.u), v=num(m?.v)
 const vp=Array.isArray(b.viewport)?b.viewport:[]
 const stats=JSON.stringify(b.stats??null).length<=8000?b.stats??null:null, state=JSON.stringify(b.state??null).length<=8000?b.state??null:null
 return {id:now.toISOString().replace(/[-:.TZ]/g,'').slice(0,14)+'-'+randomBytes(3).toString('hex'),at:now.toISOString(),
  club:str(b.club,40).replace(/[^a-z0-9-]/g,''),take:str(b.take,150)||null,year:num(b.year),screen:str(b.screen,24),mission:str(b.mission,150)||null,
  place:str(b.place,60)||null,x:num(b.x),z:num(b.z),note:str(b.note,NOTE_MAX).trim(),
  mark:u!==null&&v!==null&&u>=0&&u<=1&&v>=0&&v<=1?{u,v}:null,viewport:[num(vp[0])??0,num(vp[1])??0],status:'open',shot:!!shot,
  ua:str(b.ua,300),dpr:num(b.dpr)??1,stats,state,shotData:shot}
}

const metaOf=({ua:_u,dpr:_d,stats:_s,state:_t,shotData:_x,...m}:LifeReport):LifeReportMeta=>m

export async function addReport(r:LifeReport):Promise<LifeReportMeta>{
 const a=area()
 if(!await a.write(`r/${r.id}.json`,JSON.stringify(r),null))throw new Error('conflict: report id taken')
 let gone:string[]=[]
 await a.update<LifeReportMeta[]>('index.json',[],cur=>{const next=[metaOf(r),...cur];gone=next.slice(KEEP).map(x=>x.id);return next.slice(0,KEEP)})
 for(const id of gone){const old=await a.read(`r/${id}.json`,true);if(old)await a.write(`r/${id}.json`,JSON.stringify({id,gone:true}),old.etag)}
 return metaOf(r)
}
export const listReports=()=>area().readJson<LifeReportMeta[]>('index.json',[])
export const readReport=(id:string)=>/^[0-9]{14}-[0-9a-f]{6}$/.test(id)?area().readJson<LifeReport|null>(`r/${id}.json`,null):Promise.resolve(null)
export async function setReportStatus(id:string,status:ReportStatus){
 return area().update<LifeReportMeta[]>('index.json',[],cur=>cur.map(x=>x.id===id?{...x,status}:x))
}
