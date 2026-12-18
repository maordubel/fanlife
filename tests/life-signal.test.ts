import {proximity} from '../lib/life/hood/district/streetIndex'
import {describe,it,expect} from 'vitest'
import {nearby,secret,sites} from '../lib/life/hood/district/secrets'
import {startAt} from '../lib/life/hood/story/play'
import {nextMissions} from '../lib/life/hood/story/director'

describe('city rehearsal and signals',()=>{
  for(const club of ['hapoel-tel-aviv','panathinaikos']){
    it('replays the starting checkpoint deterministically for '+club,()=>{
      const initial=startAt(club)
      const id=nextMissions(initial)[0]!.mission.id
      expect(startAt(club,id)).toEqual(initial)
      expect(secret(sites[0],club==='panathinaikos'?'GATE5':'GATE13',club)).toBeNull()
      expect(secret(sites[0],' ultras ',club)?.seconds).toBe(4)
      expect(secret(sites[0],club==='panathinaikos'?'GATE13':'GATE5',club)?.line).toBe('hood.signal.ultras')
      expect(secret(sites[1],'ULTRAS',club)).toBeNull()
    })
  }
  it('refuses remote inputs and foreign clubs',()=>{
    const props=[{id:sites[2],x:20,z:1}]
    expect(nearby(props,0,1)).toBeNull()
    expect(nearby(props,20,1)).toBe(sites[2])
    expect(secret(sites[2],'OLDSCHOOL','elsewhere')).toBeNull()
    // the video recorder stands only 1980–2006
    expect(secret(sites[2],'OLDSCHOOL','hapoel-tel-aviv',1975)).toBeNull()
    expect(secret(sites[2],'OLDSCHOOL','hapoel-tel-aviv',1995)?.seconds).toBe(25)
    expect(nearby(props,20,1,2015)).toBeNull()
  })
})

it('keeps stable order on negative cell boundaries and omits distant props',()=>{
  const points=[{x:-8.1,z:-.2},{x:0,z:30},{x:-7.9,z:0}]
  const near=proximity(points,()=>1.8)
  expect(near(-8,0)).toEqual([points[0],points[2]])
  expect(near(-9,-1)).toEqual([points[0],points[2]])
  expect(near(10,80)).toEqual([])
})

it('every secret line is a copy key with English words',async()=>{
  const {SECRET_CATALOGUE}=await import('../lib/life/hood/district/secrets')
  const {hoodWord}=await import('../lib/life/hood/words')
  for(const r of SECRET_CATALOGUE){expect(r.fx.line.startsWith('hood.signal.')).toBe(true);expect(hoodWord(r.fx.line)).not.toBe(r.fx.line)}
  for(const k of ['radio','phone','video'])expect(hoodWord('hood.signal.open.'+k)).not.toBe('hood.signal.open.'+k)
})
