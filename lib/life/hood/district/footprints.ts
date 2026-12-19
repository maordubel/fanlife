import {carriageway, approach} from './carriageway'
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

/* ───────────── nature: a garden is walked across, a tree is walked round (owner, 18.12.2026) ───────────── */
type Nature = {trees: Map<number, {x: number; z: number; r: number}[]>; green: Map<number, V[][]>}
const natures = new WeakMap<District, Nature>()
/** a trunk is solid: this much of its crown radius, never less than a body's width */
const TRUNK = (r: number) => Math.max(0.32, Math.min(0.55, r * 0.22))
const WALKED_GREEN = new Set(['park', 'playground', 'beach'])
export function prepareNature(d: District) {
  const pilot=d.club==='hapoel-tel-aviv'||d.club==='panathinaikos'
  const drive=pilot?carriageway(d.streets??[]):undefined
  const gate=pilot?d.rooms?.find(r=>r.id==='ground')?.door:undefined
  const trees = new Map<number, {x: number; z: number; r: number}[]>(), green = new Map<number, V[][]>()
  for (const t of (d as District & {trees?: {x: number; z: number; r: number}[]}).trees ?? []) {
    if(drive?.(t) || approach(gate,t,t.r))continue
    const k = cell(t.x) * 65536 + cell(t.z), row = {x: t.x, z: t.z, r: TRUNK(t.r)}
    const b = trees.get(k); if (b) b.push(row); else trees.set(k, [row])
  }
  for (const g of (d.green ?? []) as {kind?: string; p: V[]}[]) {
    if (!WALKED_GREEN.has(g.kind ?? '') || g.p.length < 3) continue
    const xs = g.p.map(q => q.x), zs = g.p.map(q => q.z)
    for (let i = cell(Math.min(...xs)); i <= cell(Math.max(...xs)); i++) for (let j = cell(Math.min(...zs)); j <= cell(Math.max(...zs)); j++) {
      const k = i * 65536 + j, b = green.get(k); if (b) b.push(g.p); else green.set(k, [g.p])
    }
  }
  natures.set(d, {trees, green})
}
/** a trunk stands here (checked in its cell and the cells around it: a trunk on a cell edge still blocks) */
export function treeAt(d: District, x: number, z: number): boolean {
  const n = natures.get(d); if (!n) return false
  for (let i = cell(x - 1); i <= cell(x + 1); i++) for (let j = cell(z - 1); j <= cell(z + 1); j++) {
    for (const t of n.trees.get(i * 65536 + j) ?? []) { const dx = x - t.x, dz = z - t.z; if (dx * dx + dz * dz < t.r * t.r) return true }
  }
  return false
}
/** inside a park, a playground or the beach: walkable ground beyond the street */
export function inGreen(d: District, x: number, z: number): boolean {
  const b = natures.get(d)?.green.get(cell(x) * 65536 + cell(z)); if (!b) return false
  for (const p of b) { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j]!, c = p[i]!; if ((a.z > z) !== (c.z > z) && x < a.x + (z - a.z) * (c.x - a.x) / (c.z - a.z)) inside = !inside } if (inside) return true }
  return false
}
