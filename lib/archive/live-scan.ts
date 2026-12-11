import 'server-only'
import {FIXTURE_TEAMS} from '@/lib/fixtures/teams'
import {parseFinals, providerUrl, type ProviderFinal} from '@/lib/fixtures/provider'
import {readState} from '@/lib/master/store'
import {readDoc,updateDoc} from '@/lib/final-whistle/store'
import {s365TeamIdFor,teamIdFor,type Deps} from '@/lib/final-whistle/service'
import {parseS365Finals,s365ResultsUrl} from '@/lib/final-whistle/s365'
import {savedMatches,sameFixture,storeMatches,type RecentMatch,type Scorer} from './live-matches'

const object=(value:unknown):Record<string,unknown> =>
  value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{}
const list=(value:unknown)=>Array.isArray(value)?value.map(object):[]
const team=(game:Record<string,unknown>,side:'home'|'away')=>object(game[side+'Competitor'])
const detailUrl=(id:string)=>`https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=Europe%2FAthens&gameId=${encodeURIComponent(id)}`
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Athens',year:'numeric',month:'2-digit',day:'2-digit'})

/** Only return a full goal list, and only from the same fixture and final score. */
export function verifiedScorers(payload:unknown, match:ProviderFinal):Scorer[]|null {
  const id=match.id.replace(/^s365:/,'')
  const root=object(payload)
  const game=[object(root.game),...list(root.games)].find(g=>String(g.id)===id)
  if(!game)return null
  const home=team(game,'home'),away=team(game,'away')
  if(String(home.id)!==match.homeId||String(away.id)!==match.awayId||home.score!==match.homeScore||away.score!==match.awayScore)return null
  const names=new Map(list(game.members).map(member=>[String(member.id),member.name]))
  const goals:Scorer[]=[]
  for(const event of list(game.events)){
    const type=object(event.eventType)
    if(type.name!=='Goal')continue
    const sub=String(type.subTypeName??'')
    if(/shoot.?out/i.test(sub))continue
    const player=names.get(String(event.playerId)), minute=event.gameTime
    const side=String(event.competitorId)===match.homeId?'home':String(event.competitorId)===match.awayId?'away':null
    if(!side||typeof player!=='string'||!player.trim()||typeof minute!=='number'||!Number.isInteger(minute)||minute<0||minute>150)return null
    const added=event.extraTime
    goals.push({player:player.trim(),minute,side,...(Number.isInteger(added)&&Number(added)>0?{added:Number(added)}:{}),
      ...(/own/i.test(sub)?{kind:'own-goal' as const}:/penalt/i.test(sub)?{kind:'penalty' as const}:{})})
  }
  const aligned=(rows:Scorer[])=>rows.length===match.homeScore+match.awayScore&&rows.filter(g=>g.side==='home').length===match.homeScore
  if(aligned(goals))return goals
  const flipped:Scorer[]=goals.map(g=>g.kind==='own-goal'?{...g,side:g.side==='home'?'away':'home'}:g)
  return aligned(flipped)?flipped:null
}

const rowOf=(p:ProviderFinal,now:Date):RecentMatch=>({
  on:p.dateOnly?p.kickoff.slice(0,10):day.format(new Date(p.kickoff)),home:p.home,away:p.away,
  homeGoals:p.homeScore,awayGoals:p.awayScore,competition:p.competition,
  providerId:p.id.startsWith('s365:')?p.id:`tsdb:${p.id}`,
  source:{url:p.id.startsWith('s365:')?detailUrl(p.id.slice(5)):`https://www.thesportsdb.com/event/${p.id}`,
    publisher:p.id.startsWith('s365:')?'365Scores':'TheSportsDB',checkedAt:now.toISOString()},
  scorers:p.homeScore+p.awayScore===0?[]:null,
})

export async function scanMatchArchive(deps:Deps) {
  const state=await readState()
  const supported=new Set(FIXTURE_TEAMS.map(team=>team.clubId))
  const clubs=state.clubs.filter(c=>c.status==='live'&&supported.has(c.id)).map(c=>c.id)
  const cursor=(await readDoc<Record<string,string>>('archive-cursor.json',{})).value
  const ordered=clubs.sort((a,b)=>(cursor[a]??'').localeCompare(cursor[b]??'')||a.localeCompare(b))
  const clock=deps.clock??Date.now, start=clock(), now=deps.now, checked:Record<string,string>={}
  const result={clubs:clubs.length,checked:0,added:0,enriched:0,conflicting:0,awaitingScorers:0,errors:[] as string[]}
  for(const club of ordered){
    if(clock()-start>(deps.budgetMs??35_000))break
    checked[club]=now.toISOString()
    try{
      let teamId:string|null=null, finals:ProviderFinal[]=[]
      try{
        teamId=await s365TeamIdFor(club,deps)
        if(teamId)finals=parseS365Finals(await deps.get(s365ResultsUrl(teamId)))
      }catch{teamId=null}
      if(!teamId||!finals.length){
        teamId=await teamIdFor(club,deps)
        if(!teamId)throw Error('No verified provider team ID')
        finals=parseFinals(await deps.get(providerUrl(deps.key,`eventslast.php?id=${teamId}`)))
      }
      result.checked++
      const existing=await savedMatches(club), incoming:RecentMatch[]=[]
      for(const final of finals.filter(p=>p.homeId===teamId||p.awayId===teamId)){
        const kickoff=Date.parse(final.kickoff), age=now.getTime()-kickoff
        if(!Number.isFinite(kickoff)||age<0||age>14*86400_000||final.finalStatus==='PEN')continue
        const row=rowOf(final,now), old=existing.find(m=>sameFixture(m,row))
        if(old&&old.homeGoals===row.homeGoals&&old.awayGoals===row.awayGoals&&old.scorers!==null)continue
        if(row.scorers===null&&final.id.startsWith('s365:')&&clock()-start<(deps.budgetMs??35_000)){
          try{row.scorers=verifiedScorers(await deps.get(detailUrl(final.id.slice(5))),final)}catch{/* a later scan will retry */}
        }
        if(row.scorers===null)result.awaitingScorers++
        incoming.push(row)
      }
      if(incoming.length){
        const saved=await storeMatches(club,incoming)
        result.added+=saved.added
        result.enriched+=saved.enriched
        result.conflicting+=saved.conflicting
      }
    }catch(error){result.errors.push(`${club}: ${String((error as Error).message).slice(0,120)}`)}
  }
  if(Object.keys(checked).length)await updateDoc<Record<string,string>>('archive-cursor.json',{},old=>({...old,...checked}))
  return result
}
