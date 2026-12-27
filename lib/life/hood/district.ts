/**
 * LIFE · the hood — the district map as geometry drawn from the real level (pure), the waypoint and the HUD's targets.
 * Map space is world space with the ground at the top (−z is up), so a drawing needs no flip: x → x, z → y.
 */
import type {Level} from '@/lib/life/rush/level'
import {hoodWay} from './way'
import {stepTarget} from '@/lib/life/rush/sim'
import {openStep, type HoodRun} from './run'
import type {PlaceId, PersonId} from './types'

export type Rect = {x: number; y: number; w: number; h: number}
export type MapPlace = {id: PlaceId; key: string; descKey: string; x: number; y: number; r: number; /** a person here is offering a job, or the job's next step is here */ job: boolean}
export type DistrictModel = {
  bounds: Rect
  /** the roads (the level's walkable union) */
  streets: Rect[]
  /** building blocks between the roads, deterministic from the seed */
  blocks: (Rect & {tone: 0 | 1 | 2})[]
  /** the small green: the pitch */
  pitch: Rect
  /** the ground's footprint at the top of the main street */
  ground: Rect
  places: MapPlace[]
  kiosk: Rect
}

const rect = (x0: number, x1: number, z0: number, z1: number): Rect => ({x: x0, y: z0, w: x1 - x0, h: z1 - z0})

/** which place a person gives or takes a job in, by id */
const PERSON_PLACE: Record<PersonId, PlaceId | null> = {dad: 'home', mate: 'corner', kiosk: 'kiosk', neighbour: null}

/** where the job's next stop is: a place id, or null */
export function jobPlaces(run: Pick<HoodRun, 'job' | 'sim' | 'level'>): Set<PlaceId> {
  const out = new Set<PlaceId>(), h = run.level.hood!
  const at = h.jobs[0] ? PERSON_PLACE[h.jobs[0].giver] : null
  if (run.job === 'idle' && at) out.add(at)
  else if (run.job === 'active') {
    const s = run.level.steps[run.sim.step]
    if (s) { const near = h.places.map(p => [p, Math.hypot(p.x - s.x, p.z - s.z)] as const).sort((a, b) => a[1] - b[1])[0]; if (near) out.add(near[0].id) }
  }
  return out
}

export function districtModel(level: Level, run?: Pick<HoodRun, 'job' | 'sim' | 'level'>): DistrictModel {
  const h = level.hood!, b = level.bounds, {walk, half, side} = level
  const jobs = run ? jobPlaces(run) : new Set<PlaceId>()
  // the map draws the STREETS: the floors of the places he walks into (the flat's rooms, the school's yard and rooms, Hapoel's hall) are not roads
  const rooms = new Set([...(h.home?.floor ?? []), ...(h.yard?.floor ?? []), ...(h.court ? [h.court.floor] : []), ...(h.hall?.floor ?? []), ...(h.shops ? [...h.shops.club.floor, ...h.shops.fanlife.floor] : []), ...Object.values(h.venues ?? {}).flatMap(v => v!.floor)].map(q => `${q.x0},${q.x1},${q.z0},${q.z1}`))
  const streets = level.areas.filter(a => !rooms.has(`${a.x0},${a.x1},${a.z0},${a.z1}`)).map(a => rect(a.x0, a.x1, a.z0, a.z1))
  // blocks: in each band between two cross streets, one block either side of the main street, trimmed by the seed
  const cz = [...level.crossings].sort((p, q) => q - p)  // from the home end (large z) to the ground end
  const edges = [b.z1 - 2, ...cz.flatMap(z => [z + 8.4, z - 8.4]), b.z0 + 36]
  const blocks: DistrictModel['blocks'] = []
  let n = (level.seed * 2654435761) >>> 0
  const rnd = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296 }
  for (let i = 0; i + 1 < edges.length; i += 2) {
    const zTop = edges[i + 1]!, zBot = edges[i]!   // zTop < zBot
    if (zBot - zTop < 6) continue
    for (const sd of [-1, 1]) {
      const x0 = walk + 1.5, x1 = side - 2
      // two or three buildings per side per band, a lane's gap between them
      const cuts = 2 + Math.floor(rnd() * 2), span = (zBot - zTop) / cuts
      for (let k = 0; k < cuts; k++) {
        const w = (x1 - x0) * (0.55 + rnd() * 0.4), z0 = zTop + k * span + 1.2, z1 = zTop + (k + 1) * span - 1.2
        if (z1 - z0 < 4) continue
        const xa = sd === 1 ? x0 : -x0 - w
        blocks.push({...rect(xa, xa + w, z0, z1), tone: (Math.floor(rnd() * 3) % 3) as 0 | 1 | 2})
      }
    }
  }
  // the blocks must not sit on the named places
  const pad = (id: string) => id === 'school' ? 15 : id === 'pitch' ? 11 : 3
  const clear = blocks.filter(bl => !h.places.some(p => p.id !== 'ground' && p.id !== 'home' && p.x > bl.x - pad(p.id) && p.x < bl.x + bl.w + pad(p.id) && p.z > bl.y - pad(p.id) && p.z < bl.y + bl.h + pad(p.id)))
  const pitch = rect(h.pitch.x - h.pitch.w / 2, h.pitch.x + h.pitch.w / 2, h.pitch.z - h.pitch.d / 2, h.pitch.z + h.pitch.d / 2)
  const ground = rect(-30, 30, b.z0 - 43, b.z0 - 1)
  const k = level.blocks[0]
  return {
    bounds: rect(b.x0, b.x1, b.z0 - 48, b.z1),
    streets, blocks: clear, pitch, ground,
    places: h.places.filter(p => !h.shut?.has(p.id)).map(p => ({id: p.id, key: p.key, descKey: `${p.key}.desc`, x: p.x, y: p.z, r: p.r, job: jobs.has(p.id)})),
    kiosk: k ? rect(k.x0, k.x1, k.z0, k.z1) : rect(0, 0, 0, 0),
  }
}

/** the place nearest a map point within `tol` metres (the tap on a map) */
export function placeNear(m: DistrictModel, x: number, y: number, tol: number): MapPlace | null {
  let best: MapPlace | null = null, bd = Infinity
  for (const p of m.places) { const d = Math.hypot(p.x - x, p.y - y); if (d < tol && d < bd) { bd = d; best = p } }
  return best
}

export type Target = {x: number; z: number; kind: 'waypoint' | 'step' | 'giver'}
/** what the HUD arrow points to: the player's waypoint first, else the open step of the job, else nothing */
export function hudTarget(run: HoodRun, waypoint: PlaceId | null, giver: string | null = null): Target | null {
  if (waypoint) { const p = run.level.hood!.places.find(q => q.id === waypoint); if (p) return {x: p.x, z: p.z, kind: 'waypoint'} }
  if (openStep(run) >= 0) { const t = stepTarget(run.level, run.sim); if (t) return {x: t.x, z: t.z, kind: 'step'} }
  // nothing open: the person who gives the next mission (the story always has one; nothing walks him there)
  if (giver) { const p = run.level.hood!.people.find(q => q.id === giver) ?? run.level.hood!.cast?.find(q => q.id === giver) /* one of the cast book's people, at his own spot (rule life-they-come-themselves) */; if (p) return {x: p.x, z: p.z, kind: 'giver'} }
  return null
}
export const metresTo = (run: Pick<HoodRun, 'sim'>, t: {x: number; z: number}): number => Math.round(Math.hypot(t.x - run.sim.x, t.z - run.sim.z))

/** the minimap's ring: how far through the job (when one is open) or how far down the street to the ground */
export function ringProgress(run: HoodRun): number {
  const h = run.level.hood!, j = h.jobs[0]
  if (run.job === 'done') return 1
  if (run.job === 'active' && j) return Math.max(0, Math.min(1, (run.sim.step - j.from) / j.steps))
  const b = run.level.bounds
  return Math.max(0, Math.min(1, (run.level.start.z - run.sim.z) / (run.level.start.z - b.z0)))
}

/**
 * The way drawn on the map from the player to a place, along the streets: out to the main street's middle, down it to the
 * place's cross street, then along that street to the place. It is a drawing only; nothing walks it for him.
 */
export function routeTo(level: Level, from: {x: number; z: number}, to: {x: number; z: number}): {x: number; z: number}[] {
  if (level.hood?.city) return mappedRoute(level, from, to)
  const pts = [{x: from.x, z: from.z}, {x: 0, z: from.z}, {x: 0, z: to.z}, {x: to.x, z: to.z}]
  return pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1]!.x, p.z - pts[i - 1]!.z) > 0.5)
}

type Point = {x: number; z: number}
type Street = {p: Point[]; road: number; walk: number}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

// Keep the street graph in level coordinates. Sample long edges so that both
// endpoints can attach mid-block, including at a junction on another polyline.
function streetGraph(streets: readonly Street[]) {
  const nodes: Point[] = [], edges: number[][] = [], radii: number[] = []
  const buckets = new Map<string, number[]>()
  function link(a: number, b: number) {
    if (a === b || edges[a]!.includes(b)) return
    edges[a]!.push(b); edges[b]!.push(a)
  }
  function add(p: Point, radius: number) {
    const x = Math.floor(p.x / 6), z = Math.floor(p.z / 6), id = nodes.length
    const neighbours: number[] = []
    for (let u = x - 1; u <= x + 1; u++) for (let v = z - 1; v <= z + 1; v++) {
      const near = buckets.get(u + ':' + v)
      if (near) for (const j of near) {
        const d = distance(p, nodes[j]!)
        if (d < 0.05) return j
        if (d <= Math.min(5, radius + radii[j]! - 0.25)) neighbours.push(j)
      }
    }
    nodes.push(p); edges.push([]); radii.push(radius)
    for (const j of neighbours) link(id, j)
    const key = x + ':' + z, list = buckets.get(key)
    if (list) list.push(id); else buckets.set(key, [id])
    return id
  }
  for (const s of streets) {
    const r = s.road / 2 + s.walk
    if (s.p.length < 2) continue
    let prev = add(s.p[0]!, r)
    for (let i = 1; i < s.p.length; i++) {
      const a = s.p[i - 1]!, b = s.p[i]!, n = Math.max(1, Math.ceil(distance(a, b) / 5))
      for (let j = 1; j <= n; j++) {
        const next = add({x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n}, r)
        link(prev, next); prev = next
      }
    }
  }
  const cost = new Float64Array(nodes.length), next = new Int32Array(nodes.length)
  let goal = -1
  function nearest(q: Point, reachable: boolean) {
    let best = -1, score = Infinity
    const x = Math.floor(q.x / 6), z = Math.floor(q.z / 6)
    for (let u = x - 3; u <= x + 3; u++) for (let v = z - 3; v <= z + 3; v++) {
      const ids = buckets.get(u + ':' + v)
      if (!ids) continue
      for (const i of ids) {
        const d = distance(q, nodes[i]!)
        if (d < score && (!reachable || Number.isFinite(cost[i]))) { score = d; best = i }
      }
    }
    return best
  }
  // Reverse shortest paths are reused until the destination changes.
  function solve(end: number) {
    cost.fill(Infinity); next.fill(-1); cost[end] = 0; goal = end
    const queue = [end], queued = new Uint8Array(nodes.length)
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k]!; queued[i] = 0
      for (const j of edges[i]!) {
        const d = cost[i]! + distance(nodes[i]!, nodes[j]!)
        if (d >= cost[j]! - 0.0001) continue
        cost[j] = d; next[j] = i
        if (!queued[j]) { queue.push(j); queued[j] = 1 }
      }
    }
  }
  return (a: Point, b: Point) => {
    const end = nearest(b, false)
    if (end < 0) return []
    if (goal !== end) solve(end)
    let i = nearest(a, true)
    if (i < 0) return []
    const path: Point[] = []
    while (i >= 0) { path.push(nodes[i]!); i = next[i]! }
    return path
  }
}
const navigation = new WeakMap<Level, {walk: ReturnType<typeof streetGraph>; doors: ReturnType<typeof hoodWay>['rooms']; last?: {a: Point; b: Point; points: Point[]}}>()
function mappedRoute(level: Level, from: Point, to: Point): Point[] {
  let nav = navigation.get(level)
  if (!nav) {
    nav = {walk: streetGraph(level.hood!.city!.district.streets), doors: hoodWay(level).rooms}
    navigation.set(level, nav)
  }
  const last = nav.last
  if (last && distance(last.a, from) < 0.8 && distance(last.b, to) < 0.25) return last.points
  const a = {x: from.x, z: from.z}, b = {x: to.x, z: to.z}
  const out: Point[] = [a], into: Point[] = [b]
  let shared = false
  for (const r of nav.doors) {
    const start = r.inside(a.x, a.z), end = r.inside(b.x, b.z)
    if (start && end) { shared = true; break }
    if (start || end) {
      const side = start ? out : into
      if (r.in && distance(side[side.length - 1]!, r.door) > 1.6) side.push(r.in)
      side.push(r.door)
      if (r.out) side.push(r.out)
    }
  }
  const x = out[out.length - 1]!, z = into[into.length - 1]!
  const middle = !shared && distance(x, z) > 8 ? nav.walk(x, z) : []
  const points = [...out, ...middle, ...into.reverse()]
  nav.last = {a, b, points}
  return points
}
