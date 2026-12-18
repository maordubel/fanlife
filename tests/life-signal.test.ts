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
      expect(secret(sites[1],'ULTRAS',club)).toBeNull()
    })
  }
  it('refuses remote inputs and foreign clubs',()=>{
    const props=[{id:sites[2],x:20,z:1}]
    expect(nearby(props,0,1)).toBeNull()
    expect(nearby(props,20,1)).toBe(sites[2])
    expect(secret(sites[2],'OLDSCHOOL','elsewhere')).toBeNull()
  })
})
