/**
 * LIFE · the city's seated life (owner, 19.12.2026: "people sitting in cafés, people at the beach"): where the real
 * district puts a café's tables out on a wide pavement against a shopfront, and a beach's umbrellas on the sand, with
 * the people sitting at them. One list for both sides: the level makes the sitters (seated standers, solid where they
 * sit), the picture lays the tables, chairs and umbrellas under them (look/district.ts). Pure, seeded, deterministic.
 *   · cafés: the café's own door first (the hood's `cafe` room), then the promenade, the pedestrian streets and the
 *     wide pavements near the walk home, one terrace every ~45 m at most, never on a walker's line;
 *   · beach: umbrellas on the sand spaced ~10 m apart, one or two chairs under each, faced to the sea.
 * The furniture is the decade's (wooden café chairs before 1990, then the white plastic monobloc).
 */
import {behindFront} from './footprints'
import type {District} from './build'

type V = {x: number; z: number}
export type Seat = {x: number; z: number; /** where the sitter looks (radians, the game's yaw) */ face: number}
export type Terrace = {kind: 'cafe' | 'beach'; x: number; z: number; /** the street's heading at the terrace */ ry: number; seats: Seat[]; /** the game is on this table (dadTable.ts) */ board?: true}
export type StreetSeats = {cafes: Terrace[]; beach: Terrace[]}

const rng = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
const segNear = (p: V[], q: V) => { let m = Infinity; for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2)); m = Math.min(m, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)) } return m }
const inside = (p: V[], q: V) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) o = !o } return o }

/** the furniture of a decade: what the café and the beach sit on */
export function seatProp(year: number | null): 'wooden-chair' | 'monobloc' { return (year ?? 2026) < 1990 ? 'wooden-chair' : 'monobloc' }

/** a table with its chairs: two across it along the street (one empty now and then), faced in */
function table(x: number, z: number, hx: number, hz: number, r: () => number): Seat[] {
  const out: Seat[] = []
  for (const s of [-1, 1]) { if (out.length && r() < 0.3) continue; const sx = x + hx * s * 0.62, sz = z + hz * s * 0.62; out.push({x: sx, z: sz, face: Math.atan2(x - sx, z - sz)}) }
  return out
}

/**
 * The terraces and the beach. `open(x, z)` is the sim's own "may a body stand here" (sim.openGround): a seat that is not
 * open ground is not laid, so a sitter is never moved off his chair. `lite` keeps fewer.
 */
export function streetSeats(d: District, o: {seed: number; open: (x: number, z: number) => boolean; lite?: boolean; reach?: number}): StreetSeats {
  const r = rng(o.seed ^ 0xcafe), reach = o.reach ?? 200, route = d.route.length > 1 ? d.route : null
  const nearWalk = (q: V) => !route || segNear(route, q) < reach
  const maxCafe = o.lite ? 6 : 12, maxBeach = o.lite ? 6 : 14
  const cafes: Terrace[] = [], taken: V[] = []
  const free = (q: V, gap: number) => taken.every(t => Math.hypot(t.x - q.x, t.z - q.z) > gap)
  const seatsOpen = (s: Seat[]) => s.every(q => o.open(q.x, q.z) && !behindFront(d, q.x, q.z))
  /** a terrace on the building side of a pavement at `q`, the street heading (hx, hz), `nx, nz` towards the wall */
  const tryCafe = (q: V, hx: number, hz: number, nx: number, nz: number, gap: number) => {
    if (cafes.length >= maxCafe || !free(q, gap) || !nearWalk(q)) return false
    // against a shopfront: a wall right behind the tables, open pavement in front of them
    if (!(behindFront(d, q.x + nx * 1.4, q.z + nz * 1.4) || behindFront(d, q.x + nx * 2.4, q.z + nz * 2.4)) || behindFront(d, q.x, q.z)) return false
    const n = r() < 0.5 ? 2 : 1, seats: Seat[] = []
    for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * 2.2; seats.push(...table(q.x + hx * off, q.z + hz * off, hx, hz, r)) }
    if (!seats.length || !seatsOpen(seats)) return false
    cafes.push({kind: 'cafe', x: q.x, z: q.z, ry: Math.atan2(hx, hz), seats}); taken.push(q); return true
  }
  // the café's own door: its terrace beside it
  const cafeRoom = d.rooms.find(m => m.id === 'cafe')
  if (cafeRoom) {
    const st = d.streets.filter(s => s.p.length > 1).map(s => ({s, m: segNear(s.p, cafeRoom.door)})).sort((a, b) => a.m - b.m)[0]?.s
    if (st) { const h = headingAt(st.p, cafeRoom.door); for (const along of [2.4, -2.4, 4.2, -4.2]) { const q = {x: cafeRoom.door.x + h.hx * along - h.nx * 0.9, z: cafeRoom.door.z + h.hz * along - h.nz * 0.9}; if (tryCafe(q, h.hx, h.hz, h.nx, h.nz, 2)) break } }
  }
  // the promenade, the pedestrian streets and the wide pavements
  const wide = d.streets.filter(s => s.p.length > 1 && (s.kind === 'promenade' || s.cls === 'pedestrian' || s.walk >= 3.5))
    .sort((a, b) => (route ? segNear(route, a.p[0]!) - segNear(route, b.p[0]!) : 0))
  for (const s of wide) {
    if (cafes.length >= maxCafe) break
    // the pavement's outer third: walkers keep to its middle or its kerb (district/level.ts sideLine)
    const off = s.road / 2 + s.walk - 0.75
    for (let i = 0; i + 1 < s.p.length && cafes.length < maxCafe; i++) {
      const a = s.p[i]!, b = s.p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 8) continue
      const hx = (b.x - a.x) / L, hz = (b.z - a.z) / L
      for (let t = 4 + r() * 10; t < L - 4; t += 18 + r() * 20) for (const sd of r() < 0.5 ? [1, -1] : [-1, 1]) {
        // the left of travel is (-hz, hx): sd 1 the left pavement, -1 the right
        const nx = -hz * sd, nz = hx * sd, q = {x: a.x + hx * t + nx * off, z: a.z + hz * t + nz * off}
        if (r() < 0.55 && tryCafe(q, hx, hz, nx, nz, 45)) break
      }
    }
  }
  // the beach: umbrellas on the sand, faced to the nearest sea
  const beach: Terrace[] = [], coast = (d.coast ?? []).filter(c => c.length > 1)
  for (const g of d.green) {
    if (g.kind !== 'beach' || g.p.length < 4 || beach.length >= maxBeach) continue
    const xs = g.p.map(q => q.x), zs = g.p.map(q => q.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
    const pts: V[] = []
    for (let x = x0 + 4; x < x1 - 2; x += 10) for (let z = z0 + 4; z < z1 - 2; z += 10) { const q = {x: x + (r() - 0.5) * 4, z: z + (r() - 0.5) * 4}; if (inside(g.p, q) && nearWalk(q)) pts.push(q) }
    // nearest the walk first, so the few that are laid are the ones seen
    if (route) pts.sort((a, b) => segNear(route, a) - segNear(route, b))
    for (const q of pts) {
      if (beach.length >= maxBeach) break
      if (r() < 0.25) continue
      const sea = nearestOn(coast, q), face = sea ? Math.atan2(sea.x - q.x, sea.z - q.z) : 0
      const sx = Math.cos(face), sz = -Math.sin(face) // across the facing direction
      const n = r() < 0.6 ? 2 : 1, seats: Seat[] = []
      for (let k = 0; k < n; k++) { const off = n === 1 ? 0 : (k ? 0.55 : -0.55); seats.push({x: q.x + sx * off, z: q.z + sz * off, face: face + (r() - 0.5) * 0.4}) }
      if (!seats.every(s => o.open(s.x, s.z))) continue
      beach.push({kind: 'beach', x: q.x, z: q.z, ry: face, seats})
    }
  }
  return {cafes, beach}
}

function headingAt(p: V[], q: V): {hx: number; hz: number; nx: number; nz: number} {
  let best = 0, bd = Infinity
  for (let i = 0; i + 1 < p.length; i++) { const m = segNear([p[i]!, p[i + 1]!], q); if (m < bd) { bd = m; best = i } }
  const a = p[best]!, b = p[best + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z) || 1, hx = (b.x - a.x) / L, hz = (b.z - a.z) / L
  // the normal pointing from the street towards q (the café's door side)
  const side = Math.sign((q.x - a.x) * -hz + (q.z - a.z) * hx) || 1
  return {hx, hz, nx: -hz * side, nz: hx * side}
}

function nearestOn(lines: V[][], q: V): V | null {
  let best: V | null = null, bd = Infinity
  for (const p of lines) for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2))
    const x = a.x + dx * t, z = a.z + dz * t, dd = (x - q.x) ** 2 + (z - q.z) ** 2
    if (dd < bd) { bd = dd; best = {x, z} }
  }
  return best
}
