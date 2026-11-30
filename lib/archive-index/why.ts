import 'server-only'
import {loadClub} from '@/lib/clubs/resolver'
import {archiveProjection} from '@/lib/clubs/archive-door'
import {kitViews} from '@/lib/clubs/gate-content'
import {kitTypeKey} from '@/lib/clubs/kit-model'
import {kitArt} from '@/lib/clubs/kit-sources'
import {gateAccess} from '@/lib/clubs/access'
import {readState} from '@/lib/master/store'
import {evaluationMode} from '@/lib/master/mode'
import {archiveIndex,seasonSquad} from './index'
import {levelOf,seasonLabel,seasonYear,canOffer,whyText,type Level} from './model'

/**
 * "Why am I looking at this?" for one archive entry (owner, 29.11.2026): beside every man and object of a match file, the
 * reason it is there, and the doors that are worth taking now. Read by `/api/archive/why`, built from the connected archive
 * index (lib/archive-index) — the archive page itself stays as it is.
 *
 *   · a MATCH: the men of its season, each with the reason (started, from the bench, scored, the club's years), linked to
 *     their archive entry when one exists; the home shirt of that season (said as "shirt of that season" — the archive has
 *     no record of which shirt was worn on the night); the documentation level, and the doors it earns: the goal to rebuild
 *     when a move of that day is recorded, the shirt collection, the head-to-head.
 *   · a PLAYER: every season the archive documents for him, each with its reason.
 * A door appears only when its gate is open to fans (or for the owner's preview) and the level is enough (rule archive-index).
 */
export type WhyMan={entry:string|null;name:string;why:string;starts:number;bench:number;goals:number;yearsOnly:boolean}
export type WhyDoor={kind:'goal'|'kits';href:string}
export type WhyMatch={kind:'match';season:string;level:Level;squad:WhyMan[];squadTotal:number;kit:{src:string;season:string}|null;doors:WhyDoor[]}
export type WhyPlayer={kind:'player';seasons:{season:string;why:string;starts:number;bench:number;goals:number;yearsOnly:boolean}[]}
export type Why=WhyMatch|WhyPlayer|{kind:'none'}

const SQUAD=22
type MV={on?:string;season?:string;score?:string;homeGoals?:number;lineup?:unknown[];bench?:unknown[];scorers?:{name?:string;minute?:number|null}[];events?:unknown[]}

export async function whyFor(clubId:string,entryId:string,owner=false):Promise<Why>{
 const loaded=await loadClub(clubId).catch(()=>null);if(!loaded)return {kind:'none'}
 const club=loaded.data,proj=archiveProjection(club),entry=proj.entries.find(e=>e.id===entryId);if(!entry)return {kind:'none'}
 const idx=archiveIndex(clubId)
 if(entry.kind==='player'){
  const man=idx?.byEid.get(entryId);if(!man||!idx)return {kind:'none'}
  const rows=idx.seasons.filter(s=>man.seasons.includes(s.year)).map(s=>{const m=s.men.find(x=>x.eid===entryId)!;return {season:s.label,starts:m.l,bench:m.b,goals:m.g,yearsOnly:m.y,why:whyText(m)}})
  return {kind:'player',seasons:rows}
 }
 const rec=entry.match?(club.matches??[]).find(m=>m.id===entry.match!.matchId):null,v=(rec?.value??{}) as MV
 const year=seasonYear(entry.on??v.on??null,typeof v.season==='string'?v.season:null)
 if(year===null)return {kind:'none'}
 const scorers=(v.scorers??[]).filter(s=>typeof s?.name==='string').map(s=>({name:s.name!,minute:typeof s.minute==='number'?s.minute:null}))
 const goalOfDay=(club.goals??[]).find(g=>{const gv=g.value as unknown as {on?:string;sequence?:unknown[]};return gv.on&&gv.on===(entry.on??v.on)&&Array.isArray(gv.sequence)&&gv.sequence.length>=2})
 const level=levelOf({id:rec?.id??entry.id,on:entry.on,year:null,season:null,homeGoals:typeof v.homeGoals==='number'?v.homeGoals:null,score:typeof v.score==='string'?v.score:entry.match?.score??null,
  lineup:Array.isArray(v.lineup)?v.lineup.map(String):[],bench:Array.isArray(v.bench)?v.bench.map(String):[],scorers,hasEvents:Array.isArray(v.events)&&v.events.length>0,rebuildable:!!goalOfDay})
 const all=seasonSquad(clubId,year)
 const squad=all.slice(0,SQUAD).map(m=>({entry:m.eid&&proj.ids.has(m.eid)?m.eid:null,name:m.name,why:m.why,starts:m.starts,bench:m.bench,goals:m.goals,yearsOnly:m.yearsOnly}))
 // the home shirt of the season the match belongs to (the season label as the kit archive writes it)
 let kit:{src:string;season:string}|null=null
 for(const k of kitViews(club)){if(kitTypeKey(k.type)!=='home'||Number(/^(\d{4})/.exec(k.season)?.[1])!==year)continue;const src=kitArt(clubId,k.id,k.season,k.type,k.also)?.svg;if(src){kit={src,season:k.season};break}}
 const state=await readState().catch(()=>null),control=state?.clubs.find(c=>c.id===clubId)
 const open=(n:number)=>gateAccess(control?{status:control.status,gates:control.gates}:null,n,owner||evaluationMode()).allowed
 const doors:WhyDoor[]=[]
 if(goalOfDay&&canOffer('rebuild',level)&&open(8))doors.push({kind:'goal',href:`/clubs/${clubId}/goal?g=${encodeURIComponent(goalOfDay.id)}`})
 if(kit&&open(5))doors.push({kind:'kits',href:`/clubs/${clubId}/kit-archive?type=home`})
 return {kind:'match',season:seasonLabel(year),level,squad,squadTotal:all.length,kit,doors}
}
