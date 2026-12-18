import {BUS,beside,cumOf} from './bus'
import type {District} from './build'
import type {Rect} from '@/lib/life/rush/level'
type V={x:number;z:number}
// A building edge can cut through a yard even if every vertex is outside it.
export function crossesLot(poly:V[], lot:Rect) {
  const x=(lot.x0+lot.x1)/2,z=(lot.z0+lot.z1)/2
  const rx=(lot.x1-lot.x0)/2,rz=(lot.z1-lot.z0)/2
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j]!,b=poly[i]!,dx=b.x-a.x,dz=b.z-a.z
    if((a.z>z)!==(b.z>z) && x<a.x+(z-a.z)*dx/dz) inside=!inside
    if(Math.max(a.x,b.x)<=lot.x0 || Math.min(a.x,b.x)>=lot.x1 ||
       Math.max(a.z,b.z)<=lot.z0 || Math.min(a.z,b.z)>=lot.z1) continue
    if(Math.abs((x-a.x)*dz-(z-a.z)*dx)<=rx*Math.abs(dz)+rz*Math.abs(dx)) return true
  }
  return inside
}

// No triangles, meshes or scene traversal in the movement loop.
type Index = Map<number,V[][]>
const indices=new WeakMap<District,Index>()
const cell=(v:number)=>Math.floor(v/20)
export function prepareFronts(d:District,lots:Rect[]) {
  const index:Index=new Map()
  const clear=lots.concat(d.rooms.map(({door:p})=>({x0:p.x-1.6,x1:p.x+1.6,z0:p.z-1.6,z1:p.z+1.6})))
  // Protect the rendered kerb, not just the OSM stop. The last Bloomfield
  // shelter otherwise sits in the corner of procedural infill -482.
  if(d.bus){
    const bus=d.bus,cum=cumOf(bus.line)
    for(const stop of bus.stops){
      const p=beside(bus.line,cum,stop.d,BUS.shelter)
      clear.push({x0:p.x-1.6,x1:p.x+1.6,z0:p.z-1.6,z1:p.z+1.6})
    }
  }
  d.buildings=d.buildings.filter(({p})=>{
    if(p.length<3) return false
    const xs=p.map(q=>q.x),zs=p.map(q=>q.z)
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
    for(const a of clear){
      if(r<a.x0-1||l>a.x1+1||b<a.z0-1||t>a.z1+1) continue
      if(crossesLot(p,a)||p.some(q=>q.x>a.x0-1&&q.x<a.x1+1&&q.z>a.z0-1&&q.z<a.z1+1)) return false
    }
    for(let i=cell(l-.22);i<=cell(r+.22);i++) for(let j=cell(t-.22);j<=cell(b+.22);j++){
      const key=i*65536+j
      const bucket=index.get(key)
      if(bucket) bucket.push(p)
      else index.set(key,[p])
    }
    return true
  })
  indices.set(d,index)
}
export function behindFront(d:District,x:number,z:number){
  const bucket=indices.get(d)?.get(cell(x)*65536+cell(z))
  if(!bucket) return false
  for(const p of bucket){
    let inside=false
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[j]!,b=p[i]!,dx=b.x-a.x,dz=b.z-a.z
      if((a.z>z)!==(b.z>z)&&x<a.x+(z-a.z)*dx/dz) inside=!inside
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)))
      const ex=x-a.x-t*dx,ez=z-a.z-t*dz
      if(ex*ex+ez*ez<.04) return true
    }
    if(inside) return true
  }
  return false
}
