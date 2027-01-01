import 'server-only'
import {durable} from '@/lib/master/durable'
import {hasStaticPack,loadClub} from '@/lib/clubs/resolver'
import {SHARED_GATES,gateAvailability} from '@/lib/clubs/gates'
import {refreshSnapshot,lastError} from '@/lib/players/snapshot'
import {readWake,writeWake} from '@/lib/perf/wake'
import {readBuiltGates,type BuiltGates} from '@/lib/clubs/precompiled'

/**
 * Which gates each club's data can play — all the hub needs from the clubs. Working it out loads and judges every club (9 s of one CPU
 * for 21 clubs on 25.12.2026, on every wake of the server), and the answer is a few KB that changes only with a deployment, the owner's
 * player overrides, or his approvals for a club with no repository pack. Those are the key; the same key reads the kept answer.
 * The build works it out first (31.12.2026: 23 s of the free month's processor per server after every deployment), and that answer
 * stands until one of the two others changes.
 */
export type GateState={state:string;playable:boolean}
export type ClubGates=Record<string,Record<string,GateState>|null>
type Kept={key:string;gates:ClubGates}
const mem=globalThis as typeof globalThis&{fanClubGates?:Kept}

/** What the answer depends on besides the build. Null = it cannot be told (no store, a read refused): nothing kept is used. */
async function source(ids:readonly string[]):Promise<{revision:number;desk:Record<string,string>}|null>{
 const d=durable()
 if(!d)return null
 try{
  const snap=await refreshSnapshot();if(lastError())return null
  const desk=await Promise.all(ids.filter(id=>!hasStaticPack(id)).map(async id=>{
   const [pack,decisions]=await Promise.all([`desk-packs/${id}.json`,`research-desk/${id}.json`].map(n=>d.read(n,{shared:true,soft:false})))
   return [id,`${pack?.etag??''} ${decisions?.etag??''}`]}))
  return {revision:snap.revision,desk:Object.fromEntries(desk)}
 }catch{return null}
}
type Source=NonNullable<Awaited<ReturnType<typeof source>>>
const keyOf=(ids:readonly string[],s:Source)=>JSON.stringify([process.env.APP_SHA,s.revision,[...ids].sort(),Object.entries(s.desk).sort()])
export const builtFor=(b:BuiltGates|null,ids:readonly string[],s:Source):b is BuiltGates=>!!b&&b.revision===s.revision&&ids.every(id=>id in b.gates&&(b.desk[id]??'')===(s.desk[id]??''))
async function workOut(ids:readonly string[]):Promise<{gates:ClubGates;whole:boolean}>{
 let whole=true
 const gates:ClubGates=Object.fromEntries(await Promise.all(ids.map(async id=>{
  const club=await loadClub(id).catch(()=>{whole=false;return null})
  return [id,club&&Object.fromEntries(SHARED_GATES.map(g=>{const r=gateAvailability(club.data,g.key);return [g.key,{state:r.state,playable:r.playable}]}))] as const})))
 return {gates,whole}
}
/** For the build (scripts/clubs/precompile.ts): the answer with what it depends on, or null when it is not certain. */
export async function gatesForBuild(ids:readonly string[]):Promise<BuiltGates|null>{
 const before=await source(ids);if(!before)return null
 const {gates,whole}=await workOut(ids),after=await source(ids)
 return whole&&after&&keyOf(ids,after)===keyOf(ids,before)?{...before,gates}:null
}
export async function clubGates(ids:readonly string[]):Promise<ClubGates>{
 const from=process.env.APP_SHA?await source(ids):null,key=from&&keyOf(ids,from)
 if(key){
  if(mem.fanClubGates?.key===key)return mem.fanClubGates.gates
  const built=await readBuiltGates()
  if(builtFor(built,ids,from)){const gates=Object.fromEntries(ids.map(id=>[id,built.gates[id]??null]));mem.fanClubGates={key,gates};return gates}
  const kept=await readWake<Kept>('club-gates')
  if(kept?.key===key&&kept.gates){mem.fanClubGates=kept;return kept.gates}
 }
 const {gates,whole}=await workOut(ids)
 // kept only when every club answered and nothing the key names changed while it was worked out
 if(key&&whole){const now=await source(ids);if(now&&keyOf(ids,now)===key){mem.fanClubGates={key,gates};await writeWake('club-gates',{key,gates})}}
 return gates
}
