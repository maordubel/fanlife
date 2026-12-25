/**
 * LIFE · the hall on the map (owner, 25.12.2026: "add the 3D icon for the hall on the overhead map too"): Ussishkin
 * standing up off the paper beside the ground, from the building's own outline and heights (`places/hall.ts → HALL_SHELL`):
 * the green ribbed box with its ridge, the turned wall, the lean-to down S1's side, the billboard over the red doors. Pure.
 */
import {bowlToWorld, HALL, HALL_SHELL as S, hallCentre, type HallPlan} from '../places/hall'
import {project} from './atlas'

/** drawn taller than it is, as every house of this map is, so its front is seen under the roof */
const TALL = 1.7

export type HallArt = {/** where it is held when it is drawn larger than it is, and its longest side */ c: {x: number; y: number}; size: number; /** its highest line on the paper */ top: number
  shadow: string; roof: readonly [string, string]; ribs: string; ridge: string; walls: {d: string; is: 'green' | 'greenDark' | 'white' | 'shade' | 'pane' | 'red' | 'sign' | 'frame' | 'bill' | 'slate'}[]; outline: string
  /** the ball on its billboard, and the big one on its roof that says from afar what the place is */ ball: {x: number; y: number; r: number}; mark: {x: number; y: number; r: number}}

export function hallArt(plan: HallPlan): HallArt {
  const at = (u: number, v: number, y: number) => { const w = bowlToWorld(plan, u, v); return project(w.x, w.z, y * TALL) }
  const n = (q: {x: number; y: number}) => q.x.toFixed(1) + ' ' + q.y.toFixed(1)
  type P = readonly [number, number, number]
  const path = (...ps: P[]) => 'M' + ps.map(p => n(at(...p))).join('L') + 'Z', line = (...ps: P[]) => 'M' + ps.map(p => n(at(...p))).join('L')
  const L = S.lean, G = S.gable, E = S.endE1 + 0.3, vi = S.upperV + 0.35, [, o1, o2] = S.e2Out, back: [number, number] = [S.cut.u1 + 0.45, -S.outerV2], cut: [number, number] = [E, S.cut.v0 - 0.3]
  const h = (u: number) => L.eaves + (L.ridge - L.eaves) * Math.max(0, 1 - Math.abs(u - S.ridgeU) / (u > S.ridgeU ? E - S.ridgeU : S.ridgeU - G))
  const top = (u: number, v: number): P => [u, v, h(u)], R = S.ridgeU, cutAt = back[1] + (cut[1] - back[1]) * (R - back[0]) / (cut[0] - back[0]), ridgeV = R < back[0] ? back[1] : cutAt
  const walls: HallArt['walls'] = [], add = (is: HallArt['walls'][number]['is'], ...ps: P[]) => walls.push({is, d: path(...ps)})
  /** a piece of the front on the street, or of the long side, `off` metres out of it */
  const front = (is: HallArt['walls'][number]['is'], v0: number, v1: number, y0: number, y1: number, off = 0) => add(is, [G - off, v0, y0], [G - off, v1, y0], [G - off, v1, y1], [G - off, v0, y1])
  const side = (is: HallArt['walls'][number]['is'], u0: number, u1: number, v: number, y0: number, y1: number) => add(is, [u0, v, y0], [u1, v, y0], [u1, v, y1], [u0, v, y1])
  // the long side: the green box over the lean-to, its row of panes, the pale roof stepping down, the white bays
  side('greenDark', G, E, vi, L.top, L.eaves); side('pane', G + 1.5, E - 1.5, vi, L.top + 0.5, L.top + 1.35)
  add('slate', [G, vi, L.top], [E, vi, L.top], [E, S.outerV, L.fascia], [G, S.outerV, L.fascia])
  side('shade', G, E, S.outerV, 0, L.wall); side('greenDark', G, E, S.outerV, L.wall, L.fascia); for (let u = G + 5; u < E - 2; u += 5) side('white', u, u + 0.5, S.outerV, 0, L.wall)
  // the wall that turns away to the river, then the front
  add('white', [o1[0], o1[1], 0], [o2[0], o2[1], 0], [o2[0], o2[1], L.wall], [o1[0], o1[1], L.wall]); add('green', [o1[0], o1[1], L.wall], [o2[0], o2[1], L.wall], top(o2[0], o2[1]), top(o1[0], o1[1]))
  front('white', o1[1], S.outerV, 0, L.wall); add('green', [G, o1[1], L.wall], [G, vi, L.wall], [G, vi, L.eaves], [G, o1[1], L.eaves]); add('green', [G, vi, L.wall], [G, S.outerV, L.wall], [G, S.outerV, L.fascia], [G, vi, L.top])
  front('red', 9.05, 18.6, 0, 3.25); for (const v of [HALL.doorV, 12.6, 14.2, 16.4]) front('frame', v - 0.7, v + 0.7, 0.1, 2.3)
  front('sign', 8.75, 18.8, 3.3, 4.55, 0.3)
  const b = {v0: 7, v1: 19.9, y0: 5.05, y1: 9.55, off: 1.3}; front('frame', b.v0 - 0.4, b.v1 + 0.4, b.y0 - 0.4, b.y1 + 0.4, b.off); front('bill', b.v0, b.v1, b.y0, b.y1, b.off)
  const crown = at(R, 0, L.ridge), mid = at(G - b.off, 10.4, (b.y0 + b.y1) / 2), c = hallCentre(plan), foot = project(c.x, c.z)
  const ribs: string[] = []; for (let u = G + 3; u < E - 1; u += 3) { const lo = u < o2[0] ? o1[1] + (o2[1] - o1[1]) * (u - o1[0]) / (o2[0] - o1[0]) : u > back[0] ? back[1] + (cut[1] - back[1]) * (u - back[0]) / (cut[0] - back[0]) : back[1]; ribs.push(line(top(u, lo), top(u, vi))) }
  const s = (u: number, v: number): P => [u, v, 0], sh = (p: P) => { const q = at(...p); return n({x: q.x + 9, y: q.y + 3}) }
  return {
    c: foot, size: Math.max(E - G, S.outerV + S.outerV2), top: at(E, vi, L.eaves).y,
    shadow: 'M' + [s(G, S.outerV), s(E, S.outerV), s(...cut), s(...back), s(...o2), s(...o1)].map(sh).join('L') + 'Z',
    roof: [path(top(R, vi), top(E, vi), top(...cut), ...(R < back[0] ? [top(...back)] : []), top(R, ridgeV)), path(top(G, vi), top(R, vi), top(R, ridgeV), ...(R < back[0] ? [] : [top(...back)]), top(o2[0], o2[1]), top(o1[0], o1[1]))],
    ribs: ribs.join(''), ridge: line(top(R, ridgeV), top(R, vi)), walls, ball: {x: mid.x, y: mid.y, r: 2.6}, mark: {x: crown.x, y: crown.y, r: 11},
    outline: path(top(G, vi), top(E, vi), top(...cut), top(...back), top(o2[0], o2[1]), top(o1[0], o1[1])),
  }
}
/** how much larger than life it is drawn at a scale: held at a thumb's size far out, but never into the ground beside it
 *  (`gap`, map metres between the two); 0 when there is no room left for it at all */
export function hallHold(size: number, s: number, gap: number): number {
  const real = size * s, px = Math.min(62, gap * s * 0.62)
  return real >= px ? 1 : px < 16 ? 0 : Math.round(px / real * 8) / 8
}
