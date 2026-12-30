import {atSea} from './sea'
import {BUS,busAt,cumOf,shelterOf,wayAt} from './bus'
import {inPoly, standsIn, type DBuilding, type District} from './build'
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
type Index = Map<number,DBuilding[]>
const indices=new WeakMap<District,Index>()
const cell=(v:number)=>Math.floor(v/20)
/** the year of the story the street is dressed for: a house not built yet, or already gone, is no wall either (the picture hides it) */
const years=new WeakMap<District,number>()
export function setGroundYear(d:District,year:number|null|undefined){ if(year==null) years.delete(d); else years.set(d,year) }
export function prepareFronts(d:District,lots:Rect[]) {
  const index:Index=new Map()
  const clear=lots.concat(d.rooms.map(({door:p})=>({x0:p.x-1.6,x1:p.x+1.6,z0:p.z-1.6,z1:p.z+1.6})))
  // Protect the rendered kerb, not just the OSM stop. The last Bloomfield
  // shelter otherwise sits in the corner of procedural infill -482.
  if(d.bus){
    const bus=d.bus,cum=cumOf(bus.line)
    for(const stop of bus.stops){
      const p=shelterOf(bus,cum,bus.stops.indexOf(stop))
      clear.push({x0:p.x-1.6,x1:p.x+1.6,z0:p.z-1.6,z1:p.z+1.6})
    }
  }
  d.buildings=d.buildings.filter(bl=>{
    const {p}=bl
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
      if(bucket) bucket.push(bl)
      else index.set(key,[bl])
    }
    return true
  })
  indices.set(d,index)
}
export function behindFront(d:District,x:number,z:number){
  const bucket=indices.get(d)?.get(cell(x)*65536+cell(z))
  if(!bucket) return false
  const year=years.get(d)
  for(const bl of bucket){
    if(year!==undefined && !standsIn(bl,year)) continue
    const p=bl.p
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

/* ───────────── the carriageway: nothing that stands (a trunk, a pole, a lamp, a bin) stands on it (owner, 19.12.2026:
   "trees in the middle of the road?") ───────────── */
type Seg = {ax: number; az: number; bx: number; bz: number; half: number}
const roads = new WeakMap<District, Map<number, Seg[]>>()
function roadCells(d: District) {
  let m = roads.get(d); if (m) return m
  m = new Map()
  for (const s of d.streets ?? []) {
    if (!(s.road > 0)) continue
    for (let i = 0; i + 1 < s.p.length; i++) {
      const a = s.p[i]!, b = s.p[i + 1]!, g = {ax: a.x, az: a.z, bx: b.x, bz: b.z, half: s.road / 2}, pad = g.half + 2
      for (let x = cell(Math.min(a.x, b.x) - pad); x <= cell(Math.max(a.x, b.x) + pad); x++) for (let z = cell(Math.min(a.z, b.z) - pad); z <= cell(Math.max(a.z, b.z) + pad); z++) {
        const k = x * 65536 + z, row = m.get(k); if (row) row.push(g); else m.set(k, [g])
      }
    }
  }
  roads.set(d, m); return m
}
/** the asphalt this point stands on (with `pad` metres of kerb added), or null: its nearest point and the way out to the kerb */
export function onRoad(d: District, x: number, z: number, pad = 0.4): {over: number; ox: number; oz: number} | null {
  let best: {over: number; ox: number; oz: number} | null = null
  for (const g of roadCells(d).get(cell(x) * 65536 + cell(z)) ?? []) {
    const dx = g.bx - g.ax, dz = g.bz - g.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / L2))
    const px = g.ax + dx * t, pz = g.az + dz * t, ex = x - px, ez = z - pz, dist = Math.hypot(ex, ez), over = g.half + pad - dist
    if (over > 0 && (!best || over > best.over)) { const l = dist || 1; best = {over, ox: dist ? ex / l : -dz / Math.sqrt(L2), oz: dist ? ez / l : dx / Math.sqrt(L2)} }
  }
  return best
}
/** the longest piece of a pavement line somebody can walk up and down: it starts and ends on the pavement, and what lies
 *  on the road between is only a crossing (up to `cross` metres). Null when no `least` metres of it are pavement. */
export function pavementRun(d: District, pts: readonly [number, number][], cross = 13, least = 20): [number, number][] | null {
  const dots: {x: number; z: number; at: number; on: boolean}[] = []; let gone = 0
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l))
    for (let k = i ? 1 : 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; dots.push({x, z, at: gone + l * k / n, on: !!onRoad(d, x, z, 0.1)}) }
    gone += l
  }
  let best: [number, number] | null = null, from = -1, last = -1, dry = 0, most = least
  dots.forEach((q, i) => {
    if (q.on) return
    if (from < 0 || q.at - dots[last]!.at > cross) { from = i; dry = 0 } else if (last === i - 1) dry += q.at - dots[last]!.at
    last = i; if (dry >= most) { most = dry; best = [from, i] }
  })
  if (!best) return null
  // its two ends and the line's own corners between them: a walk is read every frame
  const a = dots[best[0]]!, b = dots[best[1]]!, out: [number, number][] = [[a.x, a.z]]; gone = 0
  for (let i = 1; i + 1 < pts.length; i++) { gone += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]); if (gone > a.at + 0.01 && gone < b.at - 0.01) out.push([pts[i]![0], pts[i]![1]]) }
  return [...out, [b.x, b.z]]
}
/** the longest piece of a kerb stone (from -half to half along it) that lies on no road: no stone ends in a street's mouth */
export function kerbFit(free: (t: number) => boolean, half: number, step = 0.125): {at: number; half: number} | null {
  let a = NaN, best: [number, number] | null = null
  for (let t = -half; t <= half + 1e-6; t += step) { if (!free(t)) { a = NaN; continue } if (Number.isNaN(a)) a = t; if (!best || t - a > best[1] - best[0]) best = [a, t] }
  return best && best[1] - best[0] >= 0.35 ? {at: (best[0] + best[1]) / 2, half: (best[1] - best[0]) / 2} : null
}
/** a thing that would stand on the road, put on the kerb beside it (up to `reach` metres away), or null if it cannot be */
export function kerbside(d: District, x: number, z: number, reach = 3, pad = 0.4): {x: number; z: number} | null {
  let q = {x, z}
  for (let k = 0; k < 3; k++) {
    const r = onRoad(d, q.x, q.z, pad); if (!r) return Math.hypot(q.x - x, q.z - z) <= reach ? q : null
    q = {x: q.x + r.ox * (r.over + 0.05), z: q.z + r.oz * (r.over + 0.05)}
  }
  return null
}

/* ───────────── nature: a garden is walked across, a tree is walked round (owner, 18.12.2026) ───────────── */
type Nature = {trees: Map<number, Solid[]>; green: Map<number, V[][]>}
const natures = new WeakMap<District, Nature>()
const WALKED_GREEN = new Set(['park', 'playground', 'beach'])
export function prepareNature(d: District) {
  const trees = new Map<number, {x: number; z: number; r: number}[]>(), green = new Map<number, V[][]>()
  // the trunks themselves are streetTrees.ts' (the list the picture draws), made solid by level.ts through addSolids
  for (const g of (d.green ?? []) as {kind?: string; p: V[]}[]) {
    if (!WALKED_GREEN.has(g.kind ?? '') || g.p.length < 3) continue
    const xs = g.p.map(q => q.x), zs = g.p.map(q => q.z)
    for (let i = cell(Math.min(...xs)); i <= cell(Math.max(...xs)); i++) for (let j = cell(Math.min(...zs)); j <= cell(Math.max(...zs)); j++) {
      const k = i * 65536 + j, b = green.get(k); if (b) b.push(g.p); else green.set(k, [g.p])
    }
  }
  natures.set(d, {trees, green})
}
export type Solid = {x: number; z: number; r: number; /** what comes to the street later in his life is solid only once it is there */ live?: () => boolean}
/** the street's furniture, solid as a trunk is (owner, 19.12.2026: "no walking through things"): what look/district.ts
 *  draws at body height (palms, lamps, benches, bins, kiosks, parked cars) as circles, a body's width already added. A
 *  door stays free: nothing within 2.5 m of a room's door is solid, so every way in stays open. */
export function addSolids(d: District, list: readonly Solid[]) {
  let n = natures.get(d); if (!n) { n = {trees: new Map(), green: new Map()}; natures.set(d, n) }
  const doors = (d.rooms ?? []).map(r => r.door).filter(Boolean) as V[]
  for (const t of list) {
    if (doors.some(q => Math.hypot(q.x - t.x, q.z - t.z) < 2.5 + t.r)) continue
    const k = cell(t.x) * 65536 + cell(t.z), b = n.trees.get(k), row: Solid = t.live ? {x: t.x, z: t.z, r: t.r, live: t.live} : {x: t.x, z: t.z, r: t.r}
    if (b) b.push(row); else n.trees.set(k, [row])
  }
}
/** the solid round thing at this point (a trunk, a pole, a bin), or null: a step into it slides round it (sim.moveIn) */
export function solidAt(d: District, x: number, z: number): {x: number; z: number; r: number} | null {
  const n = natures.get(d); if (!n) return null
  for (let i = cell(x - 1); i <= cell(x + 1); i++) for (let j = cell(z - 1); j <= cell(z + 1); j++) {
    for (const t of n.trees.get(i * 65536 + j) ?? []) { const dx = x - t.x, dz = z - t.z; if (dx * dx + dz * dz < t.r * t.r && (!t.live || t.live())) return t }
  }
  return null
}
/** a trunk stands here (checked in its cell and the cells around it: a trunk on a cell edge still blocks) */
export function treeAt(d: District, x: number, z: number): boolean {
  const n = natures.get(d); if (!n) return false
  for (let i = cell(x - 1); i <= cell(x + 1); i++) for (let j = cell(z - 1); j <= cell(z + 1); j++) {
    for (const t of n.trees.get(i * 65536 + j) ?? []) { const dx = x - t.x, dz = z - t.z; if (dx * dx + dz * dz < t.r * t.r && (!t.live || t.live())) return true }
  }
  return false
}
/** inside a park, a playground or the beach: walkable ground beyond the street */
export function inGreen(d: District, x: number, z: number): boolean {
  const b = natures.get(d)?.green.get(cell(x) * 65536 + cell(z)); if (!b) return false
  for (const p of b) { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j]!, c = p[i]!; if ((a.z > z) !== (c.z > z) && x < a.x + (z - a.z) * (c.x - a.x) / (c.z - a.z)) inside = !inside } if (inside) return true }
  return false
}

/**
 * Each street's pavement fitted to the real gap before its buildings (owner, 19.12.2026: "a pavement is a pavement"):
 * OSM gives a street's pavement a default width, and in Athens' narrow streets that width ran into the houses, so a
 * fifth of the people walked through walls. Along the street, every 3 m and on both sides, the clear width from the
 * kerb to the first wall is measured; the pavement becomes the width most of the street has (its 15th percentile),
 * never under a metre and never wider than the map said. Pure: the picture, the walkers and the player read the same.
 */
export function fitWalks<D extends District>(d: D): D {
  const B = new Map<number, V[][]>()
  for (const b of d.buildings ?? []) {
    const xs = b.p.map(q => q.x), zs = b.p.map(q => q.z)
    for (let i = cell(Math.min(...xs)); i <= cell(Math.max(...xs)); i++) for (let j = cell(Math.min(...zs)); j <= cell(Math.max(...zs)); j++) { const k = i * 65536 + j, r = B.get(k); if (r) r.push(b.p); else B.set(k, [b.p]) }
  }
  const inB = (x: number, z: number) => { for (const p of B.get(cell(x) * 65536 + cell(z)) ?? []) { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, c = p[j]!; if ((a.z > z) !== (c.z > z) && x < (c.x - a.x) * (z - a.z) / (c.z - a.z) + a.x) o = !o } if (o) return true } return false }
  const streets = (d.streets ?? []).map(s => {
    if (!(s.walk > 1)) return s
    const clear: number[] = []
    for (let i = 0; i + 1 < s.p.length; i++) {
      const a = s.p[i]!, b = s.p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.5) continue
      const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L
      for (let t = 1.5; t < L - 1.5; t += 3) for (const sd of [1, -1]) {
        let w = 0
        for (let u = 0.25; u <= s.walk + 0.01; u += 0.25) { const o = (s.road / 2 + u) * sd; if (inB(a.x + dx * t - dz * o, a.z + dz * t + dx * o)) break; w = u }
        clear.push(w)
      }
    }
    if (clear.length < 4) return s
    clear.sort((x, y) => x - y)
    const fit = Math.max(1, Math.min(s.walk, clear[Math.floor(clear.length * 0.15)]!))
    return fit < s.walk - 0.1 ? {...s, walk: Math.round(fit * 100) / 100} : s
  })
  // a footprint whose middle lies on the carriageway (the two maps disagreeing by a street's width) is not built
  const fitted = {...d, streets}
  const buildings = (d.buildings ?? []).filter(b => { const n = b.p.length || 1, c = b.p.reduce((a, q) => ({x: a.x + q.x / n, z: a.z + q.z / n}), {x: 0, z: 0}); return !onRoad(fitted, c.x, c.z, -0.5) })
  return {...fitted, buildings: kerbBuildings(fitted, buildings)}
}

/**
 * No wall stands on a carriageway (owner's reports, 19.12.2026: "a wall in the middle of the city", the Panathinaikos
 * opening "a wall people walk through"): where the map's footprint and the street's simplified line disagree, a corner
 * of the building stands out on the asphalt. Each such corner is drawn back to the kerb; a footprint whose wall still
 * crosses the carriageway after that (an edge across the road) is not built. Pure.
 */
export function kerbBuildings<B extends {p: V[]}>(d: District, list: readonly B[]): B[] {
  const out: B[] = []
  for (const b of list) {
    let moved = false
    const p = b.p.map(q => { let r = q
      for (let k = 0; k < 3; k++) { const o = onRoad(d, r.x, r.z, 0.3); if (!o) break; moved = true; r = {x: r.x + o.ox * (o.over + 0.05), z: r.z + o.oz * (o.over + 0.05)} }
      return r })
    const crosses = p.some((a, i) => { const c = p[(i + 1) % p.length]!, L = Math.hypot(c.x - a.x, c.z - a.z), n = Math.ceil(L)
      for (let k = 1; k < n; k++) if (onRoad(d, a.x + (c.x - a.x) * k / n, a.z + (c.z - a.z) * k / n, -0.2)) return true
      return false })
    if (!crosses) out.push(moved ? {...b, p} : b)
  }
  return out
}

/* ───────────── open ground: grass, gardens and unbuilt land are walked across (owner's reports, 19.12.2026: "allow
   walking on grass, gardens and open ground that is not built") ───────────── */
type Open = {bounds: {x0: number; x1: number; z0: number; z1: number}; lots: Map<number, Rect[]>; coast: Map<number, [V, V][]>; land: number; near: Map<number, {a: V; b: V; r: number}[]>; side: Map<number, number>}
/** how far from a street's pavement open land is still the city (front gardens, a lawn between blocks, a yard): past it is
 *  the void beyond the fetched district, where he is brought back to a street (QA playtest: "is brought back from the void") */
const OPEN_REACH = 30
const opens = new WeakMap<District, Open>()
const OC = 100, ok2 = (i: number, j: number) => i * 100_003 + j
function coastSide(o: Open, x: number, z: number): number {
  // asked on every step off a street: a 2 m cell well clear of the shore keeps its answer (only the last metres by the
  // water are measured each time)
  const key = Math.floor(x / 2) * 1_000_003 + Math.floor(z / 2), memo = o.side.get(key); if (memo !== undefined) return memo
  let bd = Infinity, sg = 0; const i0 = Math.floor(x / OC), j0 = Math.floor(z / OC)
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const [a, b] of o.coast.get(ok2(i, j)) ?? []) {
    const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)), dd = Math.hypot(a.x + dx * t - x, a.z + dz * t - z)
    if (dd < bd) { bd = dd; sg = Math.sign(dx * (z - a.z) - dz * (x - a.x)) }
  }
  const out = bd < 100 ? sg : 0
  if (bd > 4) o.side.set(key, out)
  return out
}
/** the land a body may cross off the street: inside the district, outside every room's lot (a room is entered by its
 *  door and walked on its own floors) and on the land side of the coast */
export function prepareOpen(d: District, lots: readonly Rect[]) {
  const o: Open = {bounds: d.bounds, lots: new Map(), coast: new Map(), land: 0, near: new Map(), side: new Map()}
  for (const st of d.streets ?? []) for (let i = 0; i + 1 < st.p.length; i++) { const a = st.p[i]!, b = st.p[i + 1]!, r = st.road / 2 + st.walk + OPEN_REACH, sg = {a, b, r}
    for (let x = cell(Math.min(a.x, b.x) - r); x <= cell(Math.max(a.x, b.x) + r); x++) for (let z = cell(Math.min(a.z, b.z) - r); z <= cell(Math.max(a.z, b.z) + r); z++) { const k = x * 65536 + z, c = o.near.get(k); if (c) c.push(sg); else o.near.set(k, [sg]) } }
  for (const l of lots) for (let i = cell(l.x0 - 0.3); i <= cell(l.x1 + 0.3); i++) for (let j = cell(l.z0 - 0.3); j <= cell(l.z1 + 0.3); j++) { const k = i * 65536 + j, b = o.lots.get(k); if (b) b.push(l); else o.lots.set(k, [l]) }
  for (const c of d.coast ?? []) for (let i = 0; i + 1 < c.length; i++) { const a = c[i]!, b = c[i + 1]!
    for (let x = Math.floor(Math.min(a.x, b.x) / OC); x <= Math.floor(Math.max(a.x, b.x) / OC); x++) for (let z = Math.floor(Math.min(a.z, b.z) / OC); z <= Math.floor(Math.max(a.z, b.z) / OC); z++) { const r = o.coast.get(ok2(x, z)); if (r) r.push([a, b]); else o.coast.set(ok2(x, z), [[a, b]]) } }
  // which side of the coast is land: the side most of the rooms' doors stand on
  o.land = Math.sign((d.rooms ?? []).reduce((s, r) => s + coastSide(o, r.door.x, r.door.z), 0))
  opens.set(d, o)
}
/** the harbour's water here; a metre of the land is kept off it, and a square metre asked once keeps its answer */
function wet(o: Open, d: District, x: number, z: number): boolean {
  const i = Math.floor(x), j = Math.floor(z), k = i * 1_000_003 + j, had = o.side.get(k); if (had !== undefined) return had > 0
  const at = {x: i + 0.5, z: j + 0.5}, w = [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].some(([a, b]) => atSea(d.sea, {x: at.x + a!, z: at.z + b!})); o.side.set(k, w ? 1 : 0); return w
}
/** open, unbuilt land here (not a street: the sim asks those first) */
export function openLand(d: District, x: number, z: number): boolean {
  const o = opens.get(d); if (!o) return false
  if (x < o.bounds.x0 || x > o.bounds.x1 || z < o.bounds.z0 || z > o.bounds.z1) return false
  let city = false
  for (const {a, b, r} of o.near.get(cell(x) * 65536 + cell(z)) ?? []) { const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)); if ((a.x + dx * t - x) ** 2 + (a.z + dz * t - z) ** 2 < r * r) { city = true; break } }
  if (!city) return false
  for (const l of o.lots.get(cell(x) * 65536 + cell(z)) ?? []) if (x > l.x0 - 0.3 && x < l.x1 + 0.3 && z > l.z0 - 0.3 && z < l.z1 + 0.3) return false
  // (a harbour knows its own water: sea.ts)
  if (d.sea) { if (wet(o, d, x, z)) return false }
  else if (o.land) { const s = coastSide(o, x, z); if (s && s !== o.land) return false }
  return true
}

/**
 * How far from the middle of the road the bus keeps, every eight metres of a ride: its own side where the road is wide, nearer
 * the middle on a street with cars parked along both kerbs (it drove through them), eased from one to the next.
 */
const LANE = {every: 8, half: 1.3, parked: 2.1, from: 3.25} as const
export function busLanes(d: District, line: V[], cum: number[]): number[] {
  const n = Math.max(1, Math.ceil(cum[cum.length - 1]! / LANE.every)), raw: number[] = []
  for (let i = 0; i <= n; i++) { const p = busAt(line, cum, i * LANE.every), half = onRoad(d, p.x, p.z, 0)?.over ?? 0; raw.push(Math.max(0, Math.min(BUS.lane, half - LANE.half - (half >= LANE.from ? LANE.parked : 0)))) }
  return raw.map((_, i) => { const w = raw.slice(Math.max(0, i - 1), i + 2); return (Math.min(...w) + raw[i]!) / 2 })
}
export const laneAt = (lanes: readonly number[], u: number): number => { const q = Math.max(0, Math.min(lanes.length - 1, u / LANE.every)), i = Math.min(lanes.length - 2, Math.floor(q)); return lanes.length < 2 ? lanes[0] ?? BUS.lane : lanes[i]! + (lanes[i + 1]! - lanes[i]!) * (q - i) }

/**
 * Where each bus stop's shelter stands (GIS audit, 20.12.2026: shelters on the far side of the road from the real stop,
 * on the asphalt, or where he cannot stand). The side is the real pole's (a stop a metre or more off the line); the
 * shelter stands on the first ground of that side that is off the carriageway and out of every building, nearest the
 * kerb, so the waiting side of the road is the one the map, the bus and the stop's own pole all show.
 */
export function placeShelters(d: District, stand?: (x: number, z: number) => boolean, only?: readonly number[]): void {
  const bus = d.bus; if (!bus?.stops.length) return
  // a copy for the road test: the road cells are cached per district, and the city cuts its streets after this
  const probe = {...d} as District, cum = cumOf(bus.line), near = (x: number, z: number) => d.buildings.some(b => {
    const q = b.p[0]; return !!q && Math.abs(q.x - x) < 60 && Math.abs(q.z - z) < 60 && inPoly(b.p, {x, z}) })
  const shelters = bus.stops.map((st, i) => {
    if (only && !only.includes(i) && bus.shelters?.[i]) return bus.shelters[i]!
    const p = wayAt(bus, cum, i), nx = Math.cos(p.ry), nz = -Math.sin(p.ry)
    const lean = (st.at.x - p.x) * nx + (st.at.z - p.z) * nz, sides = Math.abs(lean) >= 1 ? [Math.sign(lean), -Math.sign(lean)] : [1, -1]
    const inside = (x: number, z: number) => x > d.bounds.x0 + 1 && x < d.bounds.x1 - 1 && z > d.bounds.z0 + 1 && z < d.bounds.z1 - 1
    // (a stop off the home line may slide further along its road before it crosses to the other side)
    for (const s of sides) for (const du of st.d === undefined ? [0, 3, -3, 6, -6, 10, -10, 14, -14, 18, -18, 23, -23, 28, -28] : [0, 3, -3, 6, -6, 10, -10]) {
      const q = wayAt(bus, cum, i, du), mx = Math.cos(q.ry), mz = -Math.sin(q.ry)
      // out to the far kerb of a wide road (a stop on a median: Prof Koifman/Shenkar) on the pole's own side
      for (let off = 1.5; off <= 26; off += 0.5) { const x = q.x + mx * s * off, z = q.z + mz * s * off
        if (onRoad(probe, x, z, 1.2)) continue
        if (!inside(x, z) || near(x, z)) break
        // once the city is built: only where he can stand (not a room's lot, the ground's bowl or a trunk)
        if (stand && !stand(x, z)) continue
        return {x, z, ry: q.ry} }
    }
    return {x: p.x + nx * BUS.shelter, z: p.z + nz * BUS.shelter, ry: p.ry}
  })
  d.bus = {...bus, shelters}
}
