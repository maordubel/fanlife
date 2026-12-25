import 'server-only'
import {durable} from '@/lib/master/durable'
import {hasStaticPack,loadClub} from '@/lib/clubs/resolver'
import {SHARED_GATES,gateAvailability} from '@/lib/clubs/gates'
import {refreshSnapshot,lastError} from '@/lib/players/snapshot'
import {readWake,writeWake} from '@/lib/perf/wake'

/**
 * Which gates each club's data can play — all the hub needs from the clubs. Working it out loads and judges every club (9 s of one CPU
 * for 21 clubs on 25.12.2026, on every wake of the server), and the answer is a few KB that changes only with a deployment, the owner's
 * player overrides, or his approvals for a club with no repository pack. Those are the key; the same key reads the kept answer.
 */
export type GateState={state:string;playable:boolean}
export type ClubGates=Record<string,Record<string,GateState>|null>
type Kept={key:string;gates:ClubGates}
const mem=globalThis as typeof globalThis&{fanClubGates?:Kept}

/** Null = the key cannot be told (no store, not a deployment, a read refused): nothing is kept and nothing kept is used. */
async function gatesKey(ids:readonly string[]):Promise<string|null>{
 const d=durable(),build=process.env.APP_SHA
 if(!d||!build)return null
 try{
  const snap=await refreshSnapshot();if(lastError())return null
  const desk=await Promise.all(ids.filter(id=>!hasStaticPack(id)).map(async id=>{
   const [pack,decisions]=await Promise.all([`desk-packs/${id}.json`,`research-desk/${id}.json`].map(n=>d.read(n,{shared:true,soft:false})))
   return [id,pack?.etag??'',decisions?.etag??'']}))
  return JSON.stringify([build,snap.revision,[...ids].sort(),desk.sort()])
 }catch{return null}
}
export async function clubGates(ids:readonly string[]):Promise<ClubGates>{
 const key=await gatesKey(ids)
 if(key){
  if(mem.fanClubGates?.key===key)return mem.fanClubGates.gates
  const kept=await readWake<Kept>('club-gates')
  if(kept?.key===key&&kept.gates){mem.fanClubGates=kept;return kept.gates}
 }
 let whole=true
 const gates:ClubGates=Object.fromEntries(await Promise.all(ids.map(async id=>{
  const club=await loadClub(id).catch(()=>{whole=false;return null})
  return [id,club&&Object.fromEntries(SHARED_GATES.map(g=>{const r=gateAvailability(club.data,g.key);return [g.key,{state:r.state,playable:r.playable}]}))] as const})))
 // kept only when every club answered and nothing the key names changed while it was worked out
 if(key&&whole&&await gatesKey(ids)===key){mem.fanClubGates={key,gates};await writeWake('club-gates',{key,gates})}
 return gates
}
