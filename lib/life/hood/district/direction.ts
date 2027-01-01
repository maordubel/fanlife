import type {Level} from '../../rush/level'
import {inArea} from '../../rush/level'
import {behindFront} from './footprints'
import {hasStreet} from '../pilots'

export const roomOf = (place:string) => ({
  kitchen:'home', yard:'school', court:'pitch', barrier:'ground',
  concourse:'ground', terrace:'ground'
} as Record<string,string>)[place] ?? place

export function cityStory(club?:string) {
  return hasStreet(club)
}

// Keep story objects on the same piece of pavement. A distant indoor floor cannot
// win simply because the city stores streets as capsules instead of rectangles.
export function streetObject(level:Level,x:number,z:number){
  const hood=level.hood,d=hood?.city?.district
  if(!hood || !d || !cityStory(d.club)) return null
  const clear=(a:number,b:number)=>inArea(level,a,b) && !behindFront(d,a,b)
    && !hood.people.some(p=>Math.hypot(p.x-a,p.z-b)<1.2)
    && !hood.cast?.some(p=>Math.hypot(p.x-a,p.z-b)<.8)
  if(clear(x,z))return {x,z}
  for(let n=1;n<=10;n++) for(let i=0;i<12;i++){
    const t=i*Math.PI/6,a=x+n*.45*Math.cos(t),b=z+n*.45*Math.sin(t)
    if(clear(a,b)) return {x:a,z:b}
  }
  return null
}

// Relationship values come from the existing cast book. Read only.
export function attention(id:string,flags:Readonly<Record<string,unknown>>,motion?:string){
  const trust=Number(flags['trust:'+id])||0, aff=Number(flags['aff:'+id])||0
  const pause=id==='keren'?2:motion==='write'?1.35:motion==='peel'?1.1:motion==='drum' ? .42:.8
  return Math.max(.25,Math.min(3,pause-trust*.16-aff*.08))
}
