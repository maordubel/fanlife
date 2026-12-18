import type {Level} from '../../rush/level'
import {castEntry} from '../castBook'
import {BUS,beside,cumOf} from './bus'
import {roomOf,streetObject} from './direction'

type Point={x:number;z:number}
const cell=(x:number)=>Math.floor(x/8)
const key=(x:number,z:number)=>x+'/'+z
// Insert into every cell touched by the interaction circle. Preserve source order
// for overlapping prompts and leave exact distance + age checks with the caller.
export function proximity<T extends Point>(items:readonly T[],radius:(t:T)=>number){
  const grid=new Map<string,T[]>(),empty:readonly T[]=[]
  for(const item of items){
    const r=radius(item)
    if(!Number.isFinite(item.x)||!Number.isFinite(item.z)||!Number.isFinite(r)||r<0||r>64)return ()=>items
    for(let i=cell(item.x-r);i<=cell(item.x+r);i++)
      for(let j=cell(item.z-r);j<=cell(item.z+r);j++){
        const k=key(i,j),bucket=grid.get(k)
        if(bucket)bucket.push(item)
        else grid.set(k,[item])
      }
  }
  return (x:number,z:number):readonly T[]=>grid.get(key(cell(x),cell(z)))??empty
}

export function streetIndex(level:Level){
  const h=level.hood!
  const props=h.fixtures??[],people=h.cast??[]
  const fixtures=proximity(props,f=>Math.max(1.65,f.r))
  const cast=proximity(people,()=>1.8)
  // Only materialise the heavier placement report on explicit QA export.
  function audit(){
    const bus=h.city?.district.bus,cum=bus?cumOf(bus.line):[]
    const stops=bus?.stops.map((s,i)=>({number:i+1,...beside(bus.line,cum,s.d,BUS.shelter)}))??[]
    const issues:string[]=[],seen=new Set<string>()
    function check(id:string,p:Point){
      if(seen.has(id))issues.push('duplicate '+id)
      seen.add(id)
      if(!Number.isFinite(p.x)||!Number.isFinite(p.z))issues.push('invalid '+id)
    }
    const spots=props.map(f=>{
      check('prop/'+f.id,f)
      const approach=streetObject(level,f.x,f.z)
      const usable=approach&&Math.hypot(approach.x-f.x,approach.z-f.z)<f.r
      if(!usable&&f.shape!=='door')issues.push('review reach '+f.id)
      return {id:f.id,room:roomOf(f.place),x:f.x,z:f.z,approach:usable?approach:null}
    })
    const actors=people.map(p=>{
      check('cast/'+p.id,p)
      const at=castEntry(p.id)?.at
      if(!at)issues.push('missing room '+p.id)
      return {id:p.id,x:p.x,z:p.z,room:at?roomOf(at):null}
    })
    const places=h.places.map(p=>{
      check('place/'+p.id,p)
      const room=roomOf(p.id)
      const distance=(s:Point)=>Math.hypot(s.x-p.x,s.z-p.z)
      const stop=stops.slice().sort((a,b)=>distance(a)-distance(b))[0]
      return {id:p.id,x:p.x,z:p.z,room,nearestByAir:stop?.number??null,
        actors:actors.filter(a=>a.room===room).map(a=>a.id),props:spots.filter(a=>a.room===room).map(a=>a.id)}
    })
    return {places,actors,spots,stops,issues}
  }
  return {fixtures,cast,audit}
}
