import 'server-only'
import edition from '@/content/generated/album-edition-1.json'
import acesFile from '@/content/manual/album-aces.json'
import {archiveIndex,findRecord} from '@/lib/archive-index'
import {lifeBorn} from '@/lib/clubs/life/great'
import {ALBUM_FROM_AGE,seasonLabel} from '@/lib/life/hood/album'
import {isPilot} from '@/lib/life/lock/pilots'
import {LATER} from './server'
import {stickerCode} from './view'
import albumClubs from '@/content/generated/album-clubs.json'

/**
 * What the back of a sticker says (24.12.2026): only what the archive holds. His position and years are the sticker's own
 * row; the seasons, starts and goals are counted from the connected archive index (`lib/archive-index`) — starts and goals
 * in RECORDED matches, and the back says so. A man the index cannot place for certain gets no numbers. `mates` are men of
 * the same album whose years at the club overlap his the longest; `life` is the first season of LIFE a young supporter
 * could find him in, only at a club whose life is open.
 */
export type StickerFacts={pos:'GK'|'DF'|'MF'|'FW'|null;from:number|null;to:number|null;seasons:number;starts:number;goals:number;best:{label:string;goals:number;starts:number}|null;mates:{code:string;name:string}[];life:{year:number;label:string}|null}
type Row={slot:number;name:string;record_id?:string;from?:number|null;to?:number|null;pos?:string[]}
const WINGS=(edition as unknown as {wings:Record<string,Row[]>}).wings
const CODES=albumClubs as unknown as Record<string,{code:string}>
const ACES=(acesFile as unknown as {aces:Record<string,{slot:number;base:string}[]>}).aces
const wing=(club:string):Row[]=>[...(WINGS[club]??[]),...LATER.flatMap(p=>(p.clubs[club]??[]) as unknown as Row[])]

export function stickerFacts(id:string):StickerFacts|null{
 const [club='',no='']=id.split(':'),rows=wing(club)
 const base=Number(no)>=900?ACES[club]?.find(a=>a.slot===Number(no))?.base.split(':')[1]:no
 const r=rows.find(x=>x.slot===Number(base));if(!r)return null
 const ix=archiveIndex(club),named=ix&&r.record_id&&ix.byEid.has(r.record_id)?[r.record_id]:ix?findRecord(club,r.name,r.from??null):[]
 const eid=named.length===1?named[0]!:null
 let seasons=0,starts=0,goals=0,best:StickerFacts['best']=null
 if(eid)for(const s of ix!.seasons){
  const m=s.men.find(x=>x.eid===eid);if(!m||m.y&&!m.l&&!m.b&&!m.g&&!m.q)continue
  seasons++;starts+=m.l;goals+=m.g
  if(m.g+m.l>0&&(!best||m.g>best.goals||(m.g===best.goals&&m.l>best.starts)))best={label:s.label,goals:m.g,starts:m.l}
 }
 const span=(x:Row)=>typeof x.from==='number'&&typeof x.to==='number'?[x.from,x.to] as const:null,mine=span(r)
 const mates=mine?rows.filter(x=>x!==r).flatMap(x=>{const y=span(x);if(!y)return [];const n=Math.min(mine[1],y[1])-Math.max(mine[0],y[0])+1;return n>0?[{x,n}]:[]}).sort((a,b)=>b.n-a.n||a.x.slot-b.x.slot).slice(0,4).map(({x})=>({code:stickerCode(CODES[club]?.code??'',x.slot),name:x.name})):[]
 const born=isPilot(club)?lifeBorn(club):null,first=born===null?null:born+ALBUM_FROM_AGE
 const met=first!==null&&mine&&mine[1]>=first?Math.max(first,mine[0]):null
 return {pos:(r.pos?.[0] as StickerFacts['pos'])??null,from:r.from??null,to:r.to??null,seasons,starts,goals,best,mates,life:met===null?null:{year:met,label:seasonLabel(met)}}
}
