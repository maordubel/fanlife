import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel,type HoodClub} from '@/lib/life/hood/level'
import {openGround} from '@/lib/life/rush/sim'
import {behindFront} from '@/lib/life/hood/district/footprints'
import {actionFor} from '@/lib/life/hood/district/actions'
import {attention,cityStory} from '@/lib/life/hood/district/direction'
import type {District} from '@/lib/life/hood/district/build'

describe('LIFE city scene direction',()=>{
  it('only presents existing eligible actions and preserves their indices',()=>{
    expect(actionFor([{key:'later',to:null},{key:'a',to:null,effect:'story:accept:open-wall:pass'},
      {key:'b',to:null,effect:'story:accept:open-wall:watch'}])).toEqual({object:'Ball',indices:[1,2]})
    expect(actionFor([{key:'ask',to:null}])).toBeNull()
    // every club whose street stands plays its story on it; a club without one does not
    for(const id of ['hapoel-tel-aviv','panathinaikos','aek-athens','olympiacos']) expect(cityStory(id),id).toBe(true)
    expect(cityStory('aris')).toBe(false)
    expect(cityStory(undefined)).toBe(false)
    expect(attention('rachel',{'trust:rachel':1},'peel')).toBeLessThan(attention('rachel',{},'peel'))
  })
  for(const id of ['hapoel-tel-aviv','panathinaikos']) it(id+' binds each cast member and object to the correct plan',()=>{
    const raw=JSON.parse(readFileSync('public/life/city/'+id+'.json','utf8')) as District
    const base=hoodLevel({id,cast:{},skin:{}} as unknown as HoodClub,1)
    const l=cityLevel(base,raw,1),h=l.hood!
    expect(h.cast?.map(c=>c.id)).toEqual(base.hood!.cast?.map(c=>c.id))
    expect(h.fixtures?.map(p=>p.id)).toEqual(base.hood!.fixtures?.map(p=>p.id))
    for(const c of h.cast??[]){
      const body=l.standers.find(s=>s.cast?.id===c.id)
      expect(body,c.id).toMatchObject({x:c.x,z:c.z})
      if(c.work) expect(body?.work).toMatchObject({x:c.work.x,z:c.work.z})
    }
    for(const p of [...h.places,...(h.cast??[])]){
      // (the sim's own rule: the kiosk of Athens has an open square at its back)
      expect(openGround(l,p.x,p.z),p.id).toBe(true)
      expect(behindFront(h.city!.district,p.x,p.z),p.id).toBe(false)
    }
  })
})
