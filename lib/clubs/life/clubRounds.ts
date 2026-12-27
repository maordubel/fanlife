import 'server-only'
import {createHash} from 'node:crypto'
import {lineupMatches} from '../gate-content'
import type {ClubData} from '../contract'
import {clubGoals, type ClubGoal} from '../goal'
import {MIN_TOUCHES} from '../goal-model'
import {clubPolls} from '../polls'
import {ratedPool,rumbleFrom} from '../rumble'
import {englishPlayer} from '../rumble-xi/names'
import {enName} from '../english'
import {roadBook} from './roads'
import {dayOK,hash,type Ballot,type Sheet, type Clip, type Move, type Shelf} from '@/lib/life/hood/clubRounds'

const key=(data:ClubData,id:string)=>createHash('sha256').update(data.identity.id+'|'+data.version+'|'+id).digest('hex').slice(0,24)
export function eligible(g:ClubGoal) {
  const end=g.steps[g.steps.length-1]
  return dayOK(g.on)&&!!g.opponent&&g.steps.length>=MIN_TOUCHES&&end?.side==='club'&&(end.action==='shot'||end.action==='header')
}
/** Only the match label reaches the initial page, never the move, scorer or source headline. */
export function shelfFor(data:ClubData,allowed:(n:number)=>boolean,manager=true):Shelf{
  const clips:Clip[]=[]
  if(allowed(8)&&data.gates.goal?.playable){
    for(const g of clubGoals(data)){
      if(!eligible(g)||!g.on)continue
      const min=/(?:^|\s)(\d{1,3}(?:\+\d{1,2})?)['’′]/.exec(g.title+' '+g.subtitle)?.[1]
      clips.push({id:key(data,g.id),day:g.on,vs:enName(g.opponent),minute:min?min+'′':''})
    }
  }
  const lineups:Sheet[]=[]
  if(allowed(3)&&data.gates.lineup?.playable){
    const checked=new Set((data.matches??[]).filter(f=>f.status==='approved'&&f.confidence>=2&&f.sources.length>0).map(f=>f.id))
    const years=new Set<string>()
    for(const match of lineupMatches(data)){
      if(!checked.has(match.id)||!dayOK(match.on)||years.has(match.on.slice(0,4)))continue
      const starters=match.starters.map((n:string)=>enName(n))
      const bench=[...new Set(match.bench.map((n:string)=>enName(n)))].filter(n=>n&&!starters.includes(n))
      const alternatives=[...new Set([...bench,...(match.decoys??[]).map((n:string)=>enName(n))])].filter(n=>n&&!starters.includes(n))
      if(alternatives.length<2)continue
      const player=starters[hash(match.id)%starters.length]!
      const options=[player,...alternatives.slice(0,2)].sort((a,b)=>hash(match.id+a)-hash(match.id+b))
      years.add(match.on.slice(0,4))
      lineups.push({day:match.on,name:enName(match.name),q:{id:match.id,prompt:'Who made the starting XI?',options,right:options.indexOf(player),explain:player+' started.'+(bench.length>=2?' The other two were named on the bench.':'')}})
    }
  }
  const legends=allowed(1)&&data.gates.xi.playable
  const polls=allowed(7)&&data.gates.polls?.playable?clubPolls(data,'en').filter((p:Ballot)=>p.id==='pollCaptain'||p.id==='pollMeet'||p.id==='pollFirstXI').map(({id,prompt}:Ballot)=>({id,prompt})):[]
  // LIFE practice uses Gate 10 subjects. Derive time-safe hints from the record instead of quoting later achievements.
  const subjects=new Set(allowed(10)&&data.gates['blind-cow']?.playable?data.mysteries.filter(m=>m.status==='approved'&&m.confidence>=2&&m.value.clues.filter(c=>c.sources.length).length>=4).map(m=>m.value.targetPlayerId):[])
  const men=!legends&&!polls.length&&!subjects.size?[]:(data.players??[]).flatMap(f=>{
    if(f.status!=='approved'||!f.sources.length||f.confidence<2||f.value.archiveOnly)return []
    const {id,name,fromYear,positions}=englishPlayer(data.identity.id,f.value)
    return fromYear&&positions.length&&name?[{id,name,from:fromYear,roles:positions,mystery:subjects.has(id)}]:[]
  })
  const rumble=allowed(9)&&!!data.gates['royal-rumble']?.playable
  return {roads:roadBook(data.identity.id),men,polls,legends,manager,shirts:allowed(5)&&!!data.gates.kits?.playable,rumble,...(rumble?{rumbleFrom:rumbleFrom(ratedPool(data))}:{}),lineups,club:data.identity.id,version:data.version,clips:clips.sort((a,b)=>b.day.localeCompare(a.day)),kits:allowed(6)&&allowed(5)&&data.gates.memory.playable,quiz:allowed(2)&&data.gates.trivia.playable}
}
export function archiveMove(data:ClubData,id:string):Move|null{
  const goal=clubGoals(data).find(g=>key(data,g.id)===id)
  if(!goal||!eligible(goal))return null
  const src=data.sources.find(s=>goal.sources.includes(s.id))
  return {credit:src?.publisher?enName(src.publisher):'Club archive',steps:goal.steps.map(s=>({
    actor:s.actor?({'משה סיני':'Moshe Sinai','גילי לנדאו':'Gili Landau'} as Record<string,string>)[s.actor]??enName(s.actor):'Unnamed player',rival:s.side==='opponent',action:s.action,zone:s.zone
  }))}
}

