import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {it,expect} from 'vitest'
import type {District} from '../../hood/district/build'
import {leoforosPlace,leoforosWall} from '../../hood/leoforos/street'
import {frontage,atEntrance} from './frontage'

for(const club of ['hapoel-tel-aviv','panathinaikos']){
  it(club+' keeps the mapped perimeter but opens the entire tunnel',()=>{
    const district=JSON.parse(readFileSync(join(process.cwd(),'public/life/city',club+'.json'),'utf8')) as District
    const door=district.rooms.find(r=>r.id==='ground')!.door
    const ring=district.groundShape!
    const shell=club==='panathinaikos'?leoforosWall(leoforosPlace(ring.slice(0,-1))!):ring.slice(0,-1)
    const outline=[...shell,shell[0]!]
    for(const points of [ring,[...ring].reverse(),outline]){
      const bays=frontage(points,door,0)
      const width=bays.filter(b=>b.bottom===5.4).reduce((w,b)=>w+Math.abs(b.b.x-b.a.x),0)
      expect(width).toBeCloseTo(6.5)
      const perimeter=points.slice(1).reduce((s,b,i)=>s+Math.hypot(b.x-points[i]!.x,b.z-points[i]!.z),0)
      expect(bays.reduce((s,b)=>s+b.length,0)).toBeCloseTo(perimeter)
      for(const b of bays){
        if(b.bottom===0 && Math.min(b.a.z,b.b.z)>door.z-52){
          expect(Math.max(b.a.x,b.b.x)<=door.x-3.24 || Math.min(b.a.x,b.b.x)>=door.x+3.24).toBe(true)
        }
      }
    }
    expect(atEntrance({x:door.x+5,z:door.z},door,3)).toBe(true)
    expect(atEntrance({x:door.x,z:door.z-70},door,3)).toBe(false)
  })
}