/**
 * The paint on the carriageway, decided where it can be tested (look/district.ts draws it): the lane dashes every 6 m and
 * the zebras at the crossings with lights. A dash is never laid across another street's carriageway (a junction) nor
 * within CROSSING_CLEAR metres of a zebra, where it used to run into the stripes and the road across.
 */
import {carriageway} from './carriageway'
import type {District} from './build'

type V = {x: number; z: number}
export type Mark = {x: number; y: number; z: number; ry: number; sx: number; sy: number; sz: number}
export type Crossing = V & {ry: number; width: number}
/** the paint is laid within this many metres of the walk */
export const MARK_REACH = 260
/** no lane dash within this many metres of a zebra's stripes */
export const CROSSING_CLEAR = 4
/** the paint's heights: a dash and a zebra a centimetre apart, over the asphalt (the materials' polygon offsets do the rest) */
export const DASH_Y = 0.036, ZEBRA_Y = 0.046

const segDist = (p: readonly V[], q: V) => { let m = Infinity; for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2)); m = Math.min(m, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)) } return m }
function every(p: readonly V[], step: number, off: number, start: number): (V & {ry: number})[] {
  const out: (V & {ry: number})[] = []; let carry = start
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue
    const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L
    for (let t = carry; t < L; t += step) out.push({x: a.x + dx * t + dz * off, z: a.z + dz * t - dx * off, ry: Math.atan2(dx, dz)})
    carry = ((carry - L) % step + step) % step
  }
  return out
}
/** how far a dash (its centre, its way and half its length) comes to a zebra: 0 when it touches the stripes */
export function dashToCrossing(p: {x: number; z: number; ry: number; sz: number}, q: Crossing): number {
  // into the crossing's frame: `along` the road (the stripes are 3 m long that way), `across` it (half the road wide)
  const sn = Math.sin(q.ry), cs = Math.cos(q.ry)
  const half = p.sz / 2, ax = Math.sin(p.ry) * half, az = Math.cos(p.ry) * half
  let best = Infinity
  for (const k of [-1, -0.5, 0, 0.5, 1]) {
    const dx = p.x + ax * k - q.x, dz = p.z + az * k - q.z
    const along = Math.abs(dx * sn + dz * cs) - 1.5, across = Math.abs(dx * cs - dz * sn) - q.width
    best = Math.min(best, Math.hypot(Math.max(0, along), Math.max(0, across)))
  }
  return best
}

export function laneMarks(d: District): {dash: Mark[]; zebra: Mark[]; crossings: Crossing[]} {
  const route = d.route ?? [], near = (q: V) => route.length < 2 || segDist(route, q) < MARK_REACH
  const drive = carriageway(d.streets)
  const dash: Mark[] = [], zebra: Mark[] = []
  for (const s of d.streets) {
    if (s.road < 6.5 || s.cls === 'pedestrian') continue
    const lanes = s.road >= 12 ? (s.oneway ? [-s.road / 6, s.road / 6] : [0, -s.road / 4, s.road / 4]) : s.oneway ? [] : [0]
    for (const o of lanes) for (const q of every(s.p, 6, o, 1.5)) {
      if (!near(q)) continue
      const wide = o === 0 && !s.oneway && s.road >= 12, sz = wide ? 6 : 3
      // a junction: the dash (either end, or its middle) on another street's carriageway is not painted
      const ex = Math.sin(q.ry) * sz / 2, ez = Math.cos(q.ry) * sz / 2
      if ([q, {x: q.x + ex, z: q.z + ez}, {x: q.x - ex, z: q.z - ez}].some(p => drive(p, 0.3, s))) continue
      dash.push({x: q.x, y: DASH_Y, z: q.z, ry: q.ry, sx: wide ? 0.22 : 0.14, sy: 0.01, sz})
    }
  }
  const crossings: Crossing[] = []
  const pilot = d.club === 'hapoel-tel-aviv' || d.club === 'panathinaikos'
  for (const sg of d.signals ?? []) {
    if (!near(sg)) continue
    let best: {s: District['streets'][number]; d: number; i: number} | null = null
    for (const s of d.streets) { if (s.road < 6 || s.cls === 'pedestrian') continue; for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i]!, b = s.p[i + 1]!; const dd = segDist([a, b], sg); if (!best || dd < best.d) best = {s, d: dd, i} } }
    if (!best || best.d > 8) continue
    const a = best.s.p[best.i]!, b = best.s.p[best.i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, ry = Math.atan2(dx, dz)
    // A signal can be on the pavement. Project to the carriageway and keep the whole stripe on this segment.
    if (pilot) {
      if (L < 3.2) continue
      const t = (sg.x - a.x) * dx + (sg.z - a.z) * dz
      const at = Math.max(1.55, Math.min(L - 1.55, t + (t < L / 2 ? 4 : -4)))
      const cx = a.x + dx * at, cz = a.z + dz * at
      if (crossings.some(q => Math.hypot(q.x - cx, q.z - cz) < 4 && Math.abs(Math.cos(q.ry - ry)) > .92)) continue
      const width = best.s.road / 2
      crossings.push({x: cx, z: cz, ry, width})
      const n = Math.floor((width - .25) / .9)
      for (let k = -n; k <= n; k++) zebra.push({x: cx + dz * k * .9, y: ZEBRA_Y, z: cz - dx * k * .9, ry, sx: .5, sy: .01, sz: 3})
      continue
    }
    // the stripes run along the road, laid across it
    const cx = sg.x + dx * 4, cz = sg.z + dz * 4, width = best.s.road / 2
    crossings.push({x: cx, z: cz, ry, width})
    for (let k = -Math.floor(width / 0.9); k <= Math.floor(width / 0.9); k++) zebra.push({x: cx + dz * k * 0.9, y: ZEBRA_Y, z: cz - dx * k * 0.9, ry, sx: 0.5, sy: 0.01, sz: 3})
  }
  // no lane paint under a crossing or within CROSSING_CLEAR of it (the surviving dashes packed, never hidden)
  if (crossings.length) {
    let count = 0
    for (const p of dash) {
      if (crossings.some(q => Math.abs(p.x - q.x) < q.width + 16 && Math.abs(p.z - q.z) < q.width + 16 && dashToCrossing(p, q) < CROSSING_CLEAR)) continue
      dash[count++] = p
    }
    dash.length = count
  }
  return {dash, zebra, crossings}
}
