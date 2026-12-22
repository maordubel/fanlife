/**
 * LIFE · the city — the whole of Athens on one plan: the main roads, parks, sea and metro (public/life/city/athens/map.json,
 * athens-map.py) and, when one is opened, a quarter's own streets and houses in the same metres (Omonia at the origin, x
 * east, z south, north up). Pure but for the two fetches; nothing is loaded before the plan is on the screen.
 */
import {inPoly, type District} from '../district/build'
import {AMPELOKIPOI, QUARTERS, quarterFile, type AthensId, type LatLon} from '../district/quarters'
import {vdec} from '../district/wide'

type V = {x: number; z: number}
export type AthensRaw = {bounds: {x0: number; x1: number; z0: number; z1: number}; classes: string[]; roads: string[][]; water: string[]; green: string[]; /** each piece of track and each station with the year it first carried passengers */ metro: {line: 1 | 2 | 3; track: [number, string[]][]; stops: [number, number, number][]}[]}
export type Box = {x: number; y: number; w: number; h: number}

const O: LatLon = [37.9841, 23.7281], KX = 111320 * Math.cos(O[0] * Math.PI / 180), KZ = 110540
/** a place's metres on the plan */
export const onPlan = (p: LatLon): V => ({x: Math.round((p[1] - O[1]) * KX), z: Math.round((O[0] - p[0]) * KZ)})

/** a list of packed lines as one SVG path */
export function planPath(list: readonly string[], close = false): string {
  let out = ''
  for (const s of list) { const v = vdec(s); out += `M${v[0]} ${v[1]}`; for (let i = 2; i < v.length; i += 2) out += `l${v[i]} ${v[i + 1]}`; if (close) out += 'z' }
  return out
}

/** a district's own point back on the plan: its frame (build.ts districtFrame) undone */
export function unframe(d: Pick<District, 'turn' | 'origin'>, at: V = {x: 0, z: 0}): (q: V) => V {
  const a = d.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), o = d.origin
  return q => ({x: q.x * c - q.z * s + o.x + at.x, z: q.x * s + q.z * c + o.z + at.z})
}

export type PlanQuarter = {id: AthensId; station: {id: string; line: 1 | 2 | 3; at: V}; /** the file it is drawn from, and where that file's own origin lies on the plan */ file: string; shift: V; /** the years its ground was not there */ gone?: readonly [number, number]}
/** Panathinaikos' district was measured from its own middle (content/life/city/panathinaikos.osm.json) */
const PAO_ORIGIN: LatLon = [37.9875, 23.758]
export const PLAN: readonly PlanQuarter[] = [
  {id: AMPELOKIPOI.id, station: {...AMPELOKIPOI.station, at: onPlan(AMPELOKIPOI.station.at)}, file: '/life/city/panathinaikos.json', shift: onPlan(PAO_ORIGIN)},
  ...QUARTERS.map(q => ({id: q.id, station: {...q.station, at: onPlan(q.station.at)}, file: quarterFile(q.id), shift: {x: 0, z: 0}, ...(q.ground?.gone ? {gone: q.ground.gone} : {})})),
]
/** the railway as it ran in that year */
export const metroIn = (m: AthensRaw, year: number) => m.metro.map(l => ({line: l.line, track: l.track.filter(t => t[0] <= year).flatMap(t => t[1]), stops: l.stops.filter(s => s[2] <= year)})).filter(l => l.track.length)

export type QuarterArt = {box: Box; roads: [number, string][]; walks: string; houses: string; green: string; coast: string; ground: string; /** points along its walk, for the button that goes on from one to the next */ along: V[]}
/** a line's points about every 350 metres, its two ends among them */
function steps(p: V[]): V[] {
  const out: V[] = []; let since = Infinity
  p.forEach((q, i) => { if (i) since += Math.hypot(q.x - p[i - 1]!.x, q.z - p[i - 1]!.z); if (since >= 350 || i === p.length - 1) { out.push(q); since = 0 } })
  return out
}
/** was the quarter's ground standing that year? */
export const groundStood = (q: PlanQuarter, year: number): boolean => !q.gone || year < q.gone[0] || year > q.gone[1]
/** a quarter drawn on the plan: one path per layer */
export function quarterArt(d: District, shift: V): QuarterArt {
  const U = unframe(d, shift), r = Math.round
  const path = (p: readonly V[], close = false) => { let o = ''; p.forEach((q, i) => { const u = U(q); o += (i ? 'L' : 'M') + r(u.x) + ' ' + r(u.z) }); return close ? o + 'z' : o }
  const roads = new Map<number, string>(); let walks = ''
  for (const s of d.streets) { if (s.road) roads.set(s.road, (roads.get(s.road) ?? '') + path(s.p)); else walks += path(s.p) }
  // the ground is drawn as the ground, in its own years, never as a house
  const mid = (p: readonly V[]) => ({x: p.reduce((a, q) => a + q.x, 0) / p.length, z: p.reduce((a, q) => a + q.z, 0) / p.length}), houses = d.buildings.filter(h => !d.groundShape || !inPoly(d.groundShape, mid(h.p)))
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (const b of d.buildings) for (const q of b.p) { const u = U(q); x0 = Math.min(x0, u.x); x1 = Math.max(x1, u.x); z0 = Math.min(z0, u.z); z1 = Math.max(z1, u.z) }
  return {box: {x: x0, y: z0, w: x1 - x0, h: z1 - z0}, roads: [...roads], walks, houses: houses.map(b => path(b.p, true)).join(''), green: d.green.map(g => path(g.p, true)).join(''), coast: (d.coast ?? []).map(c => path(c)).join(''), ground: d.groundShape ? path(d.groundShape, true) : '', along: steps((d.route ?? []).map(U))}
}

const get = async <T,>(url: string): Promise<T | null> => { try { const r = await fetch(url); return r.ok ? await r.json() as T : null } catch { return null } }
export const loadAthens = () => get<AthensRaw>('/life/city/athens/map.json')
export const loadQuarter = (q: PlanQuarter) => get<District>(q.file)
