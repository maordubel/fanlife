import {memo} from '@/lib/perf/memo'
import {clubGates} from '@/lib/home/club-gates'
import {SHARED_GATES} from '@/lib/clubs/gates'
import {gateAccess,type AccessControl} from '@/lib/clubs/access'
import {evaluationMode} from '@/lib/master/mode'
/** Small display model for the hub chooser: club, name, per-gate href or null. No answers, no archive, no state. */
export type HubGate={key:string;href:string|null;state:string}
export type HubClub={id:string;name:string;city:string;gates:Record<string,HubGate>}
/** Both readings the hub needs — as visitors see it now (`model`) and as the real product would (`strict`) — from ONE pass over
 *  the clubs (performance audit, 11.10.2026: the hub used to build the whole model twice). Outside evaluation the two are the same. */
export async function hubModels(clubs:readonly ({id:string;name:string;city:string}&AccessControl)[],locale:string):Promise<{model:HubClub[];strict:HubClub[]}>{
 const preview=evaluationMode()
 // the front page's heaviest step, shared by every visitor on a warm instance for five minutes (lib/perf/memo.ts)
 // the key holds only what the model reads: a club's whole record carries its findings, 1.4 MB for all of them (25.12.2026)
 return memo(`hub:${locale}:${preview}:${JSON.stringify(clubs.map(c=>[c.id,c.name,c.city,c.status,c.gates]))}`,300_000,()=>hubModelsNow(clubs,locale,preview))
}
async function hubModelsNow(clubs:readonly ({id:string;name:string;city:string}&AccessControl)[],locale:string,preview:boolean):Promise<{model:HubClub[];strict:HubClub[]}>{
 const known=await clubGates(clubs.map(c=>c.id))
 if(!preview){const m=await hubModel(clubs,locale,false,known);return {model:m,strict:m}}
 const pairs=await Promise.all(clubs.map(async c=>{const one=[c];const [a,b]=await Promise.all([hubModel(one,locale,true,known),hubModel(one,locale,false,known)]);return [a[0]!,b[0]!] as const}))
 return {model:pairs.map(p=>p[0]),strict:pairs.map(p=>p[1])}
}
export async function hubModel(clubs:readonly ({id:string;name:string;city:string}&AccessControl)[],locale:string,preview=evaluationMode(),known?:Awaited<ReturnType<typeof clubGates>>):Promise<HubClub[]>{
 const all=known??await clubGates(clubs.map(c=>c.id))
 return Promise.all(clubs.map(async c=>{
  const club=all[c.id],gates:Record<string,HubGate>={}
  for(const g of SHARED_GATES){
   // same policy as the game request — the hub can no longer link to a gate the request would refuse
   const r=club&&gateAccess(c,g.number,preview).allowed?club[g.key]??null:null
   const ok=!!r?.playable
   const base=`/clubs/${c.id}`
   gates[g.key]={key:g.key,state:r?.state||'LOCKED',href:ok?(g.key==='timeline'?`${base}/timeline?lang=${locale}`:`${base}/${g.key}?lang=${locale}`):null}
  }
  return {id:c.id,name:c.name,city:c.city,gates}
 }))
}
