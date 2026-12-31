/**
 * LIFE · the city — what the walk shows him for the first time (owner, 17.12.2026: "emotion from the walk alone, joined
 * to the story"): the sea at the end of the street, the promenade, Jaffa's clock, Lycabettus ahead on Alexandras, the
 * floodlights over the roofs near the ground. Pure: where each sight is seen from, and the line he says once. The words
 * are `hood.sight.*` (words.ts); nothing here invents a fact about a place, only what anyone on that pavement sees.
 */
import type {District} from './build'
import {inCourt, WORKS, worksCourt} from './hatehiya'
import {REAL_SIGNS, signWall} from './realSigns'

type V = {x: number; z: number}
export type SightId = 'sea' | 'promenade' | 'clock' | 'lycabettus' | 'floodlights' | 'hartov' | 'kiss'
export type Sight = {id: SightId; at: V; r: number; key: string; /** the last year it is there */ until?: number}

const segDist = (p: V[], q: V) => { let m = Infinity; for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2)); m = Math.min(m, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)) } return m }
/** the first point of the walk within `r` of a test, walking from home */
function firstOnRoute(route: V[], hit: (q: V) => boolean, step = 6): V | null {
  for (let i = 0; i + 1 < route.length; i++) { const a = route[i]!, b = route[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); for (let t = 0; t < L; t += step) { const q = {x: a.x + (b.x - a.x) * t / L, z: a.z + (b.z - a.z) * t / L}; if (hit(q)) return q } }
  return null
}

/** the walk's sights in the district's frame (the frame cityLevel plays in) */
export function sightsOf(d: District): Sight[] {
  const route = d.route ?? [], out: Sight[] = []
  if (route.length < 2) return out
  const coast = (d.coast ?? []).flat()
  if (coast.length) { const q = firstOnRoute(route, p => segDist(coast, p) < 160); if (q) out.push({id: 'sea', at: q, r: 26, key: 'hood.sight.sea'}) }
  const prom = d.streets.filter(s => s.kind === 'promenade' && s.road === 0)
  if (prom.length) { const q = firstOnRoute(route, p => prom.some(s => segDist(s.p, p) < 30)); if (q) out.push({id: 'promenade', at: q, r: 30, key: 'hood.sight.promenade'}) }
  for (const m of d.marks ?? []) if (m.glyph === 'clock') out.push({id: 'clock', at: m.at, r: 45, key: 'hood.sight.clock'})
  if ((d.skyline ?? []).some(m => m.glyph === 'chapelHill')) { const L = route.length, q = route[Math.min(L - 1, Math.max(1, Math.floor(L * 0.3)))]!; out.push({id: 'lycabettus', at: q, r: 40, key: 'hood.sight.lycabettus'}) }
  const g = d.rooms.find(r => r.id === 'ground')
  if (g) out.push({id: 'floodlights', at: g.door, r: 230, key: 'hood.sight.floodlights'})
  // the court of HaTehiya 14, before Har-Tov's door (rule life-hartov-front)
  const works = worksCourt(d); if (works) out.push({id: 'hartov', at: inCourt(works, WORKS.door, works.deep - 1.4), r: 9, key: 'hood.sight.hartov'})
  // the bakery before the gates, while it was there (rule life-real-signs)
  const kiss = REAL_SIGNS.find(s => s.id === 'french-kiss')!, wall = signWall(d, kiss)
  if (wall) out.push({id: 'kiss', at: {x: (wall.l.x + wall.r.x) / 2 + wall.nx * 4, z: (wall.l.z + wall.r.z) / 2 + wall.nz * 4}, r: 9, key: 'hood.sight.kiss', until: kiss.until})
  return out
}

/** the sight he has just come to and not seen before, if any */
export function sightAt(list: readonly Sight[], x: number, z: number, seen: ReadonlySet<SightId>, year = 0): Sight | null {
  for (const s of list) if (!seen.has(s.id) && year <= (s.until ?? year) && Math.hypot(s.at.x - x, s.at.z - z) <= s.r) return s
  return null
}
