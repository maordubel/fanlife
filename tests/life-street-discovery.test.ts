import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {behindFront, crossesLot, prepareFronts} from '@/lib/life/hood/district/footprints'
import {beside,BUS,cumOf,lineStops,rideFrom} from '@/lib/life/hood/district/bus'
import {rides, fare, deadline} from '@/lib/life/hood/journey'
import {routeTo} from '@/lib/life/hood/district'
import type {Level} from '@/lib/life/rush/level'
import type {District} from '@/lib/life/hood/district/build'

describe('Street exploration',()=>{
  it('keeps transport in its era',()=>{
    expect(rides(2019)).not.toContain('scooter')
    expect(rides(2020)).toContain('scooter')
    expect(fare(500)).toBe(4)
    expect(deadline(60)).toBe(18)
  })
  it('detects an intersecting wall even with all vertices outside the room',()=>{
    const wall=[{x:-7,z:0},{x:7,z:0},{x:7,z:3},{x:-7,z:3}]
    expect(crossesLot(wall,{x0:-1,x1:1,z0:-1,z1:1})).toBe(true)
    expect(crossesLot(wall,{x0:-1,x1:1,z0:4,z1:6})).toBe(false)
  })
  for(const club of ['hapoel-tel-aviv','panathinaikos']) it(club+' keeps doors open and buses reversible',()=>{
    const d=JSON.parse(readFileSync('public/life/city/'+club+'.json','utf8')) as District
    prepareFronts(d,[])
    for(const {door} of d.rooms) expect(behindFront(d,door.x,door.z)).toBe(false)
    const level={hood:{city:{district:d}},crossings:[],blocks:[]} as unknown as Level
    const home=d.rooms.find(r=>r.id==='home')!.door
    for(const room of d.rooms){
      const path=routeTo(level,home,room.door)
      let blocked=false
      for(let i=1;i<path.length;i++){
        const a=path[i-1]!,b=path[i]!,len=Math.hypot(b.x-a.x,b.z-a.z)
        for(let t=0;t<1;t+=.25/len) if(behindFront(d,a.x+t*(b.x-a.x),a.z+t*(b.z-a.z))) blocked=true
      }
      expect(blocked,room.id).toBe(false)
    }
    const bus=d.bus!, cum=cumOf(bus.line),last=lineStops(bus).length-1
    for(const stop of lineStops(bus)){
      const p=beside(bus.line,cum,stop.d,BUS.shelter)
      expect(behindFront(d,p.x,p.z)).toBe(false)
    }
    expect(rideFrom(bus,0,bus.stops[last]!.at,cum).to).toBe(last)
    expect(rideFrom(bus,last,bus.stops[0]!.at,cum).to).toBe(0)
  })
})
