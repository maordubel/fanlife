/**
 * LIFE · Athens — A QUARTER HE WALKS (rule life-athens-map: the map only: no home, no club's people, no mission stands here).
 * The same level the street round Leoforos is made of (hood/district/level.ts), over the quarter's own file: its real
 * streets, their traffic and the people on them, by the same rules, and he stands where the train left him. Pure.
 */
import type {Level} from '@/lib/life/rush/level'
import {nearestOpen, openGround} from '@/lib/life/rush/sim'
import {GROUND_BLOCK, type District} from '../district/build'
import {inRing} from '../district/sea'
import {cityLevel} from '../district/level'
import {streetTrees} from '../district/streetTrees'
import {QUARTERS, type QuarterId} from '../district/quarters'
import {hoodLevel, type HoodClub} from '../level'
import {cityOf} from '../city'
import {onPlan, unframe} from '../map/athens'
import {STOPS, type Stop} from './metro'

type V = {x: number; z: number}
export type QuarterDistrict = District & {quarter: QuarterId; places: {id: string; at: V}[]; squares: {id: number; name: string | null; p: V[]}[]}
/** the plan's metres into the quarter's own frame (unframe, the other way) */
export function framed(d: Pick<District, 'turn' | 'origin'>, q: V): V {
  const a = d.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x = q.x - d.origin.x, z = q.z - d.origin.z
  return {x: x * c + z * s, z: -x * s + z * c}
}
export {unframe}
/** the mouth of a station on the pavement: he comes out of it, and goes back down */
export type Mouth = {stop: Stop; x: number; z: number; ry: number; sign?: true}
export const quarterStops = (id: QuarterId): Stop[] => STOPS.filter(s => s.quarter === id)
export const quarterBy = (id: string | null | undefined) => QUARTERS.find(q => q.id === id)
/** was a ground standing in the quarter that year? */
export const groundIn = (id: QuarterId, year: number): boolean => { const g = quarterBy(id)?.ground; return !!g && (!g.gone || year < g.gone[0] || year > g.gone[1]) }

/** the way to a street's axis from a point, less half its carriageway: under nought he stands on the road */
function offRoad(d: District, p: V): {m: number; ry: number} {
  let m = Infinity, ry = 0
  for (const s of d.streets) if (s.road > 0) for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i]!, b = s.p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))), l = Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) - s.road / 2
    if (l < m) { m = l; ry = Math.atan2(dx, dz) } }
  return {m, ry}
}
const LONG = 2.7, WIDE = 1.5
/** where a stop's stairs open: the nearest pavement or square with room for them off the road (their long side along the street); none: the sign alone */
export function mouthAt(level: Level, d: District, p: V): V & {ry: number; sign?: true} {
  const trees = streetTrees(d, level.hood?.city?.lots ?? [])
  // the best of the pavement round the stop: air before the stairs and beside them counts more than a few steps nearer
  let best: (V & {ry: number}) | null = null, top = -Infinity
  for (let r = 0; r <= 70 && !(best && r > 44); r += 2) for (let k = 0; k < (r ? Math.max(8, Math.round(r * 1.6)) : 1); k++) { const a = k * 2 * Math.PI / Math.max(8, Math.round(r * 1.6)), q = {x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r}
    if (!openGround(level, q.x, q.z)) continue
    const o = offRoad(d, q); if (o.m < WIDE + 0.5) continue
    const c = Math.cos(o.ry), s = Math.sin(o.ry), at = (u: number, v: number) => openGround(level, q.x + v * c + u * s, q.z - v * s + u * c)
    if (![-LONG - 0.6, 0, LONG + 0.6].every(u => at(u, -WIDE - 0.5) && at(u, 0) && at(u, WIDE + 0.5)) || trees.some(t => Math.hypot(t.x - q.x, t.z - q.z) < LONG + 1.4)) continue
    const run = (u: number, v: number, n: number) => { let m = 0; while (m < n && at(u * (LONG + 1 + m), v * (WIDE + 1 + m))) m++; return m }
    // the stairs open to the side with more room before them
    const f = Math.min(12, run(1, 0, 6) * 2), b = Math.min(12, run(-1, 0, 6) * 2), side = run(0, 1, 6) + run(0, -1, 6); if (!f && !b) continue
    const score = Math.max(f, b) + side - r * 0.45; if (score > top) { top = score; best = {...q, ry: f >= b ? o.ry : o.ry + Math.PI} } }
  if (best) return best
  const q = nearestOpen(level, p.x, p.z, 90) ?? {x: 0, z: 0}; return {...q, ry: offRoad(d, q).ry, sign: true}
}
/** a bus stop is a sign on the pavement nearest the place, along its street */
const poleAt = (level: Level, d: District, p: V): V & {ry: number; sign: true} => { const q = nearestOpen(level, p.x, p.z, 90) ?? p; return {...q, ry: offRoad(d, q).ry, sign: true} }
/** the landmarks a walk in any quarter sees on its horizon, where they really stand (hood/city.ts) */
const horizon = (d: District): NonNullable<District['skyline']> => (cityOf('panathinaikos')?.landmarks ?? []).flatMap(m => { const p = framed(d, onPlan(m.at)), b = d.bounds
  return m.glyph && m.height && /* (too far to be seen over the roofs: nothing) */ m.height / Math.hypot(p.x, p.z) > 0.045 && (p.x < b.x0 - 60 || p.x > b.x1 + 60 || p.z < b.z0 - 60 || p.z > b.z1 + 60) && HORIZON.has(m.id) ? [{id: m.id, glyph: m.glyph, height: m.height, at: p, from: null, to: null}] : [] })
const HORIZON = new Set(['lycabettus', 'acropolis', 'hymettus'])

/** the club's ground is drawn by its year (look/rivalOutside.ts), not as the map's own block of houses: its outline stays, a wall nobody walks through */
const standing = (d: QuarterDistrict): District['buildings'] => { const g = d.groundShape; if (!g?.length) return d.buildings
  return [...d.buildings.filter(b => { const c = b.p.reduce((a, q) => ({x: a.x + q.x / b.p.length, z: a.z + q.z / b.p.length}), {x: 0, z: 0}); return !inRing(g, c) }), {id: GROUND_BLOCK, levels: 4, h: 14, kind: 'flat', src: 'osm', p: g} as District['buildings'][number]] }

export function quarterLevel(club: HoodClub, raw: QuarterDistrict, seed: number, o: {at?: string | null; /** the stations open that year (metro.ts stopsIn) */ open?: readonly {id: string; name: string; lines: number[]}[]} = {}): {level: Level; mouths: Mouth[]} {
  const base = hoodLevel(club, seed), h = base.hood!, far = {x: 0, z: 0}, d: QuarterDistrict = {...raw, buildings: standing(raw), skyline: horizon(raw)}
  const bare: Level = {...base, standers: [], steps: [], pickups: [], blocks: [], favours: [], noises: [], rings: [], patrols: [], targets: [], voice: [], escort: null,
    hood: {places: [], people: [], jobs: [], door: far, kiosk: far, school: far, pitch: {...far, w: 0, d: 0}, year: h.year}}
  const level = cityLevel(bare, d, seed), city = level.hood!.city!.district
  const mouths: Mouth[] = quarterStops(raw.quarter).filter(s => !o.open || o.open.some(q => q.id === s.id)).map(stop => ({stop, ...(stop.bus ? poleAt : mouthAt)(level, city, framed(city, stop.at))}))
  city.mouths = mouths.map(m => { const q = o.open?.find(s => s.id === m.stop.id); return {id: m.stop.id, name: q?.name ?? m.stop.id, lines: q?.lines ?? m.stop.on.map(l => l[0]), x: m.x, z: m.z, ry: m.ry, ...(m.sign ? {sign: true as const} : {})} })
  // nobody walks through the parapet: its three sides are solid, the open end is the stairs' foot
  for (const m of mouths) if (!m.sign) { const w = Math.abs(Math.sin(m.ry)) * LONG + Math.abs(Math.cos(m.ry)) * WIDE, l = Math.abs(Math.cos(m.ry)) * LONG + Math.abs(Math.sin(m.ry)) * WIDE; level.blocks.push({x0: m.x - w * 0.8, x1: m.x + w * 0.8, z0: m.z - l * 0.8, z1: m.z + l * 0.8, kind: 'metro', h: 1}) }
  // up from the train, a few steps clear of the stairs
  const m = mouths.find(q => q.stop.id === o.at) ?? mouths[0]
  return {level: {...level, start: m ? outOf(level, m) : far}, mouths}
}
/** the first steps out of a station */
export function outOf(level: Level, m: Mouth): V { const q = {x: m.x + Math.sin(m.ry) * (LONG + 1.8), z: m.z + Math.cos(m.ry) * (LONG + 1.8)}; return !m.sign && openGround(level, q.x, q.z) ? q : clearOf(level, m) }
/** he can go down there from where he stands */
export const atMouth = (mouths: readonly Mouth[], p: V, reach = 6.2): Mouth | null => mouths.reduce<{m: Mouth; d: number} | null>((b, m) => { const l = Math.hypot(m.x - p.x, m.z - p.z); return l < reach && (!b || l < b.d) ? {m, d: l} : b }, null)?.m ?? null
/** a spot a body stands on about `r` metres from the mouth, on the side with the most open ground before it */
export function clearOf(level: Level, m: V, r = 3.4): V {
  let best: V = m, bn = -1
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, p = {x: m.x + Math.sin(a) * r, z: m.z + Math.cos(a) * r}; if (!openGround(level, p.x, p.z)) continue
    let n = 0; for (let k = 1; k <= 12; k++) if (openGround(level, m.x + Math.sin(a) * (r + k * 1.5), m.z + Math.cos(a) * (r + k * 1.5))) n++; else break
    if (n > bn) { bn = n; best = p } }
  return best
}
/** the way he faces: along the longest open look from where he stands */
export function facing(level: Level, p: V): number {
  let best = Math.PI, bn = -1
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; let n = 0; for (let k = 1; k <= 30; k++) if (openGround(level, p.x + Math.sin(a) * k * 1.5, p.z + Math.cos(a) * k * 1.5)) n++; else break
    if (n > bn) { bn = n; best = a } }
  return best
}
