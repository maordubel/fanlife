import {describe,expect,it} from 'vitest'
import {withRecentMatches,type RecentMatch} from '@/lib/archive/live-matches'
import {verifiedScorers} from '@/lib/archive/live-scan'
import {REGISTRY} from '@/lib/master/registry'
import {FIXTURE_TEAMS} from '@/lib/fixtures/teams'
import backfill from '@/content/manual/recent-match-backfill.json'
import type {ClubData} from '@/lib/clubs/contract'
import type {ProviderFinal} from '@/lib/fixtures/provider'

const entry:RecentMatch={on:'2026-12-10',home:'Celje',away:'Olympiacos',homeGoals:1,awayGoals:1,
 competition:'UEFA Europa League',source:{url:'https://example.com/result',publisher:'Club',checkedAt:'2026-12-11'},
 scorers:[{player:'Benjamin Verbič',minute:25,side:'home'},{player:'Jota Silva',minute:48,side:'away'}]}
const blank={matches:[],archive:[],sources:[]} as unknown as ClubData

describe('live match archive',()=>{
 it('has a provider mapping for every registered club and reconciles each backfilled score',()=>{
  const registered=REGISTRY.map(({id})=>id).sort()
  expect(FIXTURE_TEAMS.map(({clubId})=>clubId).sort()).toEqual(registered)
  expect([...new Set(backfill.map(({clubId})=>clubId))].sort()).toEqual(registered)
  for(const entry of backfill){
   expect(entry.scorers.filter(goal=>goal.side==='home')).toHaveLength(entry.homeGoals)
   expect(entry.scorers.filter(goal=>goal.side==='away')).toHaveLength(entry.awayGoals)
  }
 })
 it('preserves one canonical record, enriches the scorer list and exposes an archive report',()=>{
  const first=withRecentMatches(blank,[{...entry,scorers:null}])
  const next=withRecentMatches(first,[entry])
  expect(next.matches).toHaveLength(1)
  expect(next.matches?.[0]?.id).toBe(first.matches?.[0]?.id)
  expect(next.matches?.[0]?.value).toMatchObject({scorers:entry.scorers})
  expect(next.archive).toHaveLength(1)
  expect(withRecentMatches(next,[{...entry,awayGoals:2}]).matches).toEqual(next.matches)
 })
 it('requires scorer events to reconcile with both team scores',()=>{
  const match={id:'s365:19',homeId:'1',awayId:'2',homeScore:1,awayScore:1} as ProviderFinal
  const g=(playerId:number,competitorId:number,gameTime:number)=>({playerId,competitorId,gameTime,eventType:{name:'Goal'}})
  const game={id:19,homeCompetitor:{id:1,score:1},awayCompetitor:{id:2,score:1},
    members:[{id:10,name:'Benjamin Verbič'},{id:11,name:'Jota Silva'}],events:[g(10,1,25),g(11,2,48)]}
  expect(verifiedScorers({game},match)).toEqual(entry.scorers)
  expect(verifiedScorers({game:{...game,events:[g(10,1,25)]}},match)).toBeNull()
  expect(verifiedScorers({game:{...game,id:20}},match)).toBeNull()
 })
})
