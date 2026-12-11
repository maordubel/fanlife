import 'server-only'
import {createHash} from 'node:crypto'
import {durable} from '@/lib/master/durable'
import {inOrder, untilWon} from '@/lib/master/cas'
import {sameClub} from '@/lib/fixtures/names'
import {canonClub} from '@/lib/trivia/club-names'
import type {ClubData, Entity, Fact, HistoricalEvent, Source} from '@/lib/clubs/contract'
import backfill from '@/content/manual/recent-match-backfill.json'

export type Scorer = {player:string;minute:number;side:'home'|'away';added?:number;kind?:'own-goal'|'penalty'}
export type RecentMatch = {
  on:string; home:string; away:string; homeGoals:number; awayGoals:number; competition:string|null
  source:{url:string;publisher:string;checkedAt:string}; scorers:Scorer[]|null
  providerId?:string; penalties?:{home:number;away:number}
}

const key = (club:string) => `match-archive/${club}.json`
const hash = (value:string) => createHash('sha256').update(value).digest('hex').slice(0,24)
const clubName = (name:string) => canonClub(name)
export const sameFixture = (a:RecentMatch,b:RecentMatch) => {
  if (a.providerId && a.providerId === b.providerId) return true
  return a.on===b.on && sameClub(clubName(a.home),clubName(b.home)) && sameClub(clubName(a.away),clubName(b.away))
}

function fold(rows:RecentMatch[], match:RecentMatch):RecentMatch[] {
  const pos = rows.findIndex(old=>sameFixture(old,match))
  if (pos<0) return [...rows,match]
  const old=rows[pos]!
  // A second source can add scorers to the same score. A different result is held for review.
  if (old.homeGoals!==match.homeGoals||old.awayGoals!==match.awayGoals) return rows
  if (old.scorers!==null || match.scorers===null) return rows
  const next=rows.slice()
  next[pos]={...old,scorers:match.scorers,source:match.source}
  return next
}

export async function savedMatches(club:string):Promise<RecentMatch[]> {
  const doc=await durable()?.read(key(club),{maxAgeMs:60_000,soft:true}).catch(()=>null)
  return doc?JSON.parse(doc.text) as RecentMatch[]:[]
}

export function storeMatches(club:string, matches:RecentMatch[]) {
  const db=durable()
  if (!db) throw Error('Match archive requires durable storage')
  return inOrder(key(club),async()=>{
    let added=0, enriched=0, conflicting=0
    await untilWon(key(club),async()=>{
      const doc=await db.read(key(club),{fresh:true})
      const prior=doc?JSON.parse(doc.text) as RecentMatch[]:[]
      let next=prior
      added=0
      enriched=0
      conflicting=0
      for(const match of matches){
        const old=next.find(row=>sameFixture(row,match))
        if(old&&(old.homeGoals!==match.homeGoals||old.awayGoals!==match.awayGoals)) conflicting++
        const updated=fold(next,match)
        if(updated!==next){if(old)enriched++;else added++}
        next=updated
      }
      return next===prior||await db.write(key(club),JSON.stringify(next),doc?.etag??null)
    })
    return {added,enriched,conflicting}
  })
}

/** Official/manual records are the baseline. A feed may fill missing events, but cannot overwrite them. */
export async function recentMatches(club:string):Promise<RecentMatch[]> {
  const known=(backfill as (RecentMatch&{clubId:string})[]).filter(row=>row.clubId===club).map(({clubId,...row})=>row)
  return (await savedMatches(club)).reduce(fold,known).sort((a,b)=>b.on.localeCompare(a.on))
}

export type MatchEntry = Entity & {
  on?:string;home?:string;away?:string;homeGoals?:number;awayGoals?:number;score?:string
  scorers?:Scorer[]|unknown[];competition?:string|null;penalties?:{home:number;away:number}
}

export function withRecentMatches(data:ClubData,rows:readonly RecentMatch[]):ClubData {
  if(!rows.length)return data
  const matches:Fact<MatchEntry>[]=[...(data.matches??[])]
  const sources=data.sources.slice()
  const archive=data.archive.slice()
  for(const m of rows){
    const sameDay=matches.filter(row=>row.value.on===m.on)
    const candidates=sameDay.filter(({value:v})=>{
      const title=/^(.+?)\s+\d{1,2}\s*[-–:]\s*\d{1,2}\s+(.+?)(?:\s*\([^()]+\))?$/.exec(v.name)
      const home=v.home??title?.[1], away=v.away??title?.[2]
      return !!home&&!!away&&sameClub(clubName(home),clubName(m.home))&&sameClub(clubName(away),clubName(m.away))
    })
    if(candidates.length>1||(!candidates.length&&sameDay.length))continue
    const old=candidates[0]
    if(old&&old.status!=='approved')continue
    const score=`${m.homeGoals}-${m.awayGoals}`
    if(old){
      const recorded=old.value.score?.replace(/[–:\s]/g,c=>c.trim()?'-':'')??
        (old.value.homeGoals!=null&&old.value.awayGoals!=null?`${old.value.homeGoals}-${old.value.awayGoals}`:
          /\s(\d{1,2})\s*[-–:]\s*(\d{1,2})\s/.exec(old.value.name)?.slice(1).join('-'))
      if(recorded&&recorded!==score)continue
    }
    const identity=`${m.on}|${clubName(m.home)}|${clubName(m.away)}`
    const id=old?.id??'live-match-'+hash(identity)
    const source:Source={id:'match-source-'+hash(m.source.url),title:`${m.home} ${score} ${m.away}`,access:'available',...m.source}
    if(!sources.some(x=>x.id===source.id))sources.push(source)
    const base={sources:[source.id],status:'approved' as const,confidence:2 as const,researchedAt:source.checkedAt,
      approvedAt:source.checkedAt,approvedBy:'automated:match-archive',notes:''}
    const title=`${m.home} ${m.homeGoals}–${m.awayGoals} ${m.away}`
    const value:MatchEntry={id,name:title,on:m.on,home:m.home,away:m.away,homeGoals:m.homeGoals,awayGoals:m.awayGoals,
      score,competition:m.competition??old?.value.competition,...(m.penalties?{penalties:m.penalties}:{}),
      ...(m.scorers?{scorers:m.scorers}:{})}
    if(old)matches[matches.indexOf(old)]={...old,sources:[...new Set([...old.sources,source.id])],value:{...value,...old.value,scorers:old.value.scorers?.length?old.value.scorers:value.scorers}}
    else matches.push({...base,id,value})
    const text=[m.competition,m.scorers?.map(g=>`${g.player} ${g.minute}${g.added?`+${g.added}`:''}′${g.kind?` (${g.kind})`:''}`).join(', ')].filter(Boolean).join(' · ')
    const event:HistoricalEvent={id:id+'-report',name:title,on:m.on,precision:'day',hint:title,text,sport:'football',sensitive:false}
    const pos=archive.findIndex(x=>x.id===event.id || (x.value.on===m.on&&x.value.name===title))
    if(pos<0)archive.push({...base,id:event.id,value:event})
    else if(archive[pos]!.approvedBy==='automated:match-archive'&&m.scorers){
      const report=archive[pos]!
      archive[pos]={...report,sources:[...new Set([...report.sources,source.id])],value:{...report.value,text}}
    }
  }
  return {...data,matches,archive,sources}
}
