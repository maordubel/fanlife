import type {District, RoomId} from '@/lib/life/hood/district/build'
import type {FleetTown} from './fleetCars'
import type {ThingUse} from './things'

/**
 * LIFE · small composed scenes on the ground (owner, 22.12.2026: every space fuller and warmer): the ring seller's stand,
 * a market stall with its melons, four old friends' dominoes, a chair and basins by a door, schoolbags at the rack, two
 * bags for a goal, a wall being built, tyres by the workshop. Each is one model (street.json, `set-…`, with the sources of
 * what stands in it), so a whole scene is one draw. Where they stand is worked out here, without drawing: first beside
 * the place they belong to, then along the walk, never in a road, a door, a wall or the walking line. Pure.
 */
type V = {x: number; z: number}
export type SceneUse = Extract<ThingUse, 'home' | 'school' | 'tyres' | 'rings' | 'market' | 'domino' | 'goal' | 'building'>
export type ScenePlace = {use: SceneUse; x: number; z: number; ry: number; /** its footprint, metres along and off the wall */ w: number; d: number}
/** each scene: its footprint, the rooms it belongs beside, how often along the walk (metres; 0 = only beside its room), and the years and towns that have it */
export const SCENES: Record<SceneUse, {w: number; d: number; by: RoomId[]; every: number; from?: number; to?: number; town?: FleetTown; /** needs a square, a lane without cars or a park */ wide?: boolean; /** something in it leans on the wall behind it (a broom, a stack): never without one */ leans?: boolean}> = {
  home: {w: 2.4, d: 0.8, by: ['home', 'adult-home'], every: 130, leans: true},
  school: {w: 2.6, d: 0.9, by: ['school'], every: 0},
  tyres: {w: 1.5, d: 1.1, by: ['workshop'], every: 340, to: 2012},
  rings: {w: 1.7, d: 0.7, by: ['station', 'ground'], every: 260, town: 'ath'},
  market: {w: 3.2, d: 2.4, by: ['corner'], every: 150, wide: true},
  domino: {w: 2.2, d: 2.2, by: ['park', 'kiosk'], every: 170, to: 2015, wide: true},
  goal: {w: 3.4, d: 1.7, by: ['pitch'], every: 260, to: 2008, wide: true},
  building: {w: 4, d: 2.3, by: ['workshop'], every: 330, wide: true},
}
const inside = (p: readonly V[], q: V) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) on = !on } return on }
/** the corners and the middle of a footprint turned by `ry`, a hand wider than the scene */
const corners = (q: V, ry: number, w: number, d: number): V[] => { const c = Math.cos(ry), s = Math.sin(ry); return [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]].map(([a, b]) => ({x: q.x + c * a! * w / 2 + s * b! * d / 2, z: q.z - s * a! * w / 2 + c * b! * d / 2})) }

export function placeScenes(d: Pick<District, 'streets' | 'rooms' | 'buildings' | 'green'>, o: {year: number | null; town: FleetTown; lite: boolean; free: (q: V, r: number) => boolean; near: (q: V, m: number) => boolean; along: (p: V[], step: number, off: number, start: number) => (V & {ry: number; nx: number; nz: number})[]}): ScenePlace[] {
  const y = o.year ?? 1995, out: ScenePlace[] = [], uses = (Object.keys(SCENES) as SceneUse[]).filter(u => { const s = SCENES[u]; return y >= (s.from ?? 0) && y <= (s.to ?? 9999) && (!s.town || s.town === o.town) })
  /** is there a house right behind it, from end to end? */
  const backed = (q: V, ry: number, w: number, deep: number) => { const c = Math.cos(ry), s = Math.sin(ry), b = -deep / 2 - 0.4
    return [-0.45, 0, 0.45].every(u => { const p = {x: q.x + c * w * u + s * b, z: q.z - s * w * u + c * b}; return d.buildings.some(h => inside(h.p, p)) }) }
  const put = (use: SceneUse, q: V, ry: number, gap: number): boolean => {
    const {w, d: deep} = SCENES[use], at = corners(q, ry, w + 0.2, deep + 0.2)
    if (out.some(p => Math.hypot(p.x - q.x, p.z - q.z) < (p.use === use ? gap : 14))) return false
    if (!at.every(p => o.free(p, 0.15))) return false
    if (d.buildings.some(b => Math.abs(b.p[0]!.x - q.x) < 90 && Math.abs(b.p[0]!.z - q.z) < 90 && at.some(p => inside(b.p, p)))) return false
    if (SCENES[use].leans && !backed(q, ry, w, deep)) return false
    out.push({use, x: q.x, z: q.z, ry, w, d: deep}); return true
  }
  // beside the place it belongs to: along the wall from the door, or a few steps before it
  for (const use of uses) for (const r of d.rooms) { if (!SCENES[use].by.includes(r.id)) continue
    const {door, face} = r, ry = Math.atan2(face.x, face.z), deep = SCENES[use].d
    find: for (const side of SCENES[use].leans ? [2.7, -2.7, 3.6, -3.6, 4.5, -4.5, 5.5, -5.5, 8, -8, 11, -11] : [3.6, -3.6, 5.5, -5.5, 8, -8, 11, -11]) for (const step of SCENES[use].leans ? [deep / 2 + 0.12, deep / 2 + 0.25] : [deep / 2 + 0.7, deep / 2 + 1.6, deep / 2 + 3, deep / 2 + 5]) if (put(use, {x: door.x + face.x * step + face.z * side, z: door.z + face.z * step - face.x * side}, ry, 25)) break find }
  // along the walk, by the walls: a walker keeps at least 1.2 m between a scene and the kerb
  for (const [n, use] of uses.entries()) { const s = SCENES[use]; if (!s.every) continue
    for (const st of d.streets) { const lane = st.road <= 0; if ((s.wide ? !lane && st.walk < s.d + 1.3 : st.walk < s.d + 1.2) || (st.kind === 'promenade' && use !== 'rings')) continue
      for (const sd of [1, -1]) for (const q of o.along(st.p, s.every, sd * (st.road / 2 + st.walk - s.d / 2 - 0.15), 9 + n * 17 % (s.every / 2))) if (o.near(q, o.lite ? 60 : 90)) put(use, q, Math.atan2(-q.nx * sd, -q.nz * sd), s.every) } }
  // in the parks by the walk
  for (const g of d.green) { if (g.kind !== 'park' && g.kind !== 'playground') continue
    const c = {x: g.p.reduce((a, q) => a + q.x, 0) / g.p.length, z: g.p.reduce((a, q) => a + q.z, 0) / g.p.length}
    for (const use of ['domino', 'goal'] as const) if (uses.includes(use)) for (const k of [0, 2, 4, 6]) { const q = g.p[k % g.p.length]!, L = Math.hypot(c.x - q.x, c.z - q.z) || 1, t = {x: q.x + (c.x - q.x) / L * 3.5, z: q.z + (c.z - q.z) / L * 3.5}
      if (L > 5 && o.near(t, 90) && inside(g.p, t) && put(use, t, Math.atan2(q.x - t.x, q.z - t.z), 60)) break } }
  return out
}
