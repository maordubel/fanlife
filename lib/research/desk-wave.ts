import {createHash} from 'node:crypto'
import {fold} from '@/lib/players/match'

/**
 * APPROVED ON THE DESK → IN THE CLUB'S ARCHIVE (30.11.2026). A fact the owner approved in the evidence view (one by one or
 * "Approve everything waiting") reached a game only for clubs whose archive is built from the desk; a club with a
 * repository pack (AEK, St. Pauli, Celtic …) never saw it. This builds, from the approved player facts, one wave per club
 * that the compiler merges by the usual wave rules (lib/clubs/waves.ts):
 *
 *   · a fact naming a man the pack already holds (same folded name or alias, one man only) brings his YEARS at the club
 *     when the pack states none — nothing else about him changes;
 *   · a fact naming a man the pack does not hold, WITH years, adds him (an archive record, `archiveOnly`, not a card);
 *   · a fact with no years and no match adds nothing: a man the archive cannot place in a season adds no season, and a
 *     second record for one man written in another alphabet would be worse than none (ambiguous names stay out too).
 * Every record cites the page the fact was approved from; approval = the owner's decision on the desk, with its date.
 */
export type DeskFact={id:string;name:string;fromYear:number|null;toYear:number|null;positions:string[];decidedAt:string;sources:{id:string;url:string;title:string;retrievedAt:string}[]}
export type PackMan={id:string;name:string;aliases:string[];fromYear:number|null}
export type DeskWave={schemaVersion:1;clubId:string;sources:unknown[];players:unknown[]}
export type DeskWaveReport={club:string;years:number;added:number;skippedNoYears:number;skippedAmbiguous:number;alreadyHadYears:number}

const POS=new Set(['GK','DF','MF','FW'])
const okYear=(y:number|null)=>y!==null&&Number.isInteger(y)&&y>=1850&&y<=2100
const day=(s:string)=>/^\d{4}-\d{2}-\d{2}/.test(s)?s.slice(0,10):null
const host=(u:string)=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return ''}}
const sid=(url:string)=>`desk-${createHash('sha1').update(url).digest('hex').slice(0,16)}`

export type WaveLabel={approvedBy:(day:string)=>string;note:(f:DeskFact)=>string}
const DESK:WaveLabel={approvedBy:d=>`editorial:desk-${d}`,note:f=>`Years at the club as the cited page lists them; approved on the research desk (fact ${f.id}).`}
export function buildDeskWave(clubId:string,facts:readonly DeskFact[],pack:readonly PackMan[],label:WaveLabel=DESK):{wave:DeskWave|null;report:DeskWaveReport}{
 const by=new Map<string,PackMan[]>()
 for(const m of pack)for(const n of [m.name,...m.aliases]){const k=fold(n);if(k.length<3)continue;const l=by.get(k)??by.set(k,[]).get(k)!;if(!l.includes(m))l.push(m)}
 const report:DeskWaveReport={club:clubId,years:0,added:0,skippedNoYears:0,skippedAmbiguous:0,alreadyHadYears:0}
 const sources=new Map<string,unknown>(),players=new Map<string,unknown>()
 for(const f of facts){
  const from=okYear(f.fromYear)?f.fromYear!:null,to=okYear(f.toYear)?f.toYear!:from
  const cites=f.sources.filter(s=>/^https:\/\//.test(s.url))
  if(!cites.length)continue
  const hits=by.get(fold(f.name))??[]
  if(hits.length>1){report.skippedAmbiguous++;continue}
  if(from===null){report.skippedNoYears++;continue}
  if(to!==null&&to<from){report.skippedAmbiguous++;continue}
  const man=hits[0]
  if(man&&man.fromYear!==null){report.alreadyHadYears++;continue}
  const decided=day(f.decidedAt)!,refs:string[]=[]
  for(const s of cites){const id=sid(s.url);refs.push(id);if(!sources.has(id))sources.set(id,{id,title:s.title||host(s.url),url:s.url,publisher:host(s.url),access:'available',checkedAt:day(s.retrievedAt)??decided})}
  const id=man?man.id.replace(/^[^:]+:/,''):`desk-${f.id.replace(/^f-/,'').replace(/[^a-z0-9_-]/gi,'-').toLowerCase()}`
  if(players.has(id))continue
  players.set(id,{id,value:{id,name:man?.name??f.name,sport:'football',positions:man?[]:f.positions.filter(p=>POS.has(p)),fromYear:from,toYear:to,aliases:[],...(man?{}:{archiveOnly:true})},
   sources:refs,confidence:2,status:'approved',researchedAt:day(cites[0]!.retrievedAt)??decided,approvedAt:decided,approvedBy:label.approvedBy(decided),
   notes:label.note(f)})
  if(man)report.years++;else report.added++
 }
 return {wave:players.size?{schemaVersion:1,clubId,sources:[...sources.values()],players:[...players.values()]}:null,report}
}
