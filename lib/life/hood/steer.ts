/**
 * LIFE · the hood — the stick follows the picture. Pure.
 *
 * Up on the stick is AWAY FROM THE LENS, whatever the lens is doing: the street's over-the-shoulder lens, a room's
 * corner lens, the yard's. (It used to be the map's north: the moment the lens came round behind him, "up" walked him
 * sideways or back at the glass.)
 *
 * Two things keep that from spinning him in circles:
 *   · THE FRAME IS HELD WHILE THE STICK IS HELD. The lens's direction is read when he pushes the stick and kept while he
 *     holds it, so a straight push is a straight walk even while the lens comes round behind him or a room cuts to its
 *     other corner. It is read again when he lets go, or when he turns the stick to a new direction (a new decision,
 *     made looking at the picture as it is now).
 *   · THE LENS IS LAZY (`lensYaw`). It comes round behind the way he walks, slowly; when he walks AT it, it waits (he may
 *     only be stepping back) and then comes round in one move.
 * Angles are yaws on the ground: the direction (sin a, cos a) in (x, z), the same as the sim's heading.
 */
export type SteerFrame = {/** the lens's yaw the stick is read against */ ref: number; held: boolean; /** the stick's own angle when the frame was taken */ dir: number}

export const STEER = {dead: 0.14, /** a turn of the stick this large is a new decision */ redo: 0.5, /** the lens follows a walk this lazily (1/s) */ follow: 1.5, /** walking at the lens: it waits this long… */ wait: 0.8, /** …then comes round this fast */ swing: 4.2, /** and "at the lens" starts here (rad from straight ahead) */ back: 2.0} as const

export const wrap = (a: number) => { let x = (a + Math.PI) % (2 * Math.PI); if (x < 0) x += 2 * Math.PI; return x - Math.PI }

/** the frame the stick is read in, this tick. `stick`: x right, y down (a screen's), any length */
export function steerFrame(prev: SteerFrame | null, stick: {x: number; y: number}, lens: number): SteerFrame {
  const len = Math.hypot(stick.x, stick.y)
  if (len < STEER.dead) return {ref: lens, held: false, dir: 0}
  const dir = Math.atan2(stick.x, -stick.y)
  if (!prev || !prev.held || Math.abs(wrap(dir - prev.dir)) > STEER.redo) return {ref: lens, held: true, dir}
  return prev
}

/** the stick as a push in the world: up is along the frame's yaw, right is its right hand */
export function toWorld(stick: {x: number; y: number}, ref: number): {x: number; z: number} {
  const fx = Math.sin(ref), fz = Math.cos(ref), f = -stick.y, r = stick.x
  return {x: fx * f - fz * r, z: fz * f + fx * r}
}

export type LensYaw = {yaw: number; /** how long he has been walking at the lens */ at: number}
/** the street's lens: where it looks next, given the way he is walking (null: standing still) */
export function lensYaw(prev: LensYaw, move: number | null, dt: number): LensYaw {
  if (move === null) return {yaw: prev.yaw, at: 0}
  const off = wrap(move - prev.yaw), back = Math.abs(off) > STEER.back
  // (once it has started round it finishes the move: the count is kept until it is nearly behind him)
  const at = back ? prev.at + dt : prev.at > STEER.wait && Math.abs(off) > 0.3 ? prev.at : 0
  // at the lens: wait, then come round in one move; otherwise follow lazily
  const k = at > STEER.wait ? STEER.swing : back ? 0 : STEER.follow
  return {yaw: k ? wrap(prev.yaw + off * Math.min(1, dt * k)) : prev.yaw, at}
}

/* ── the way there ─────────────────────────────────────────────────────────────────────────────────────────────── */

export type Way = {/** the street: the main road's half width, where the side streets cross it and how wide they are */ walk: number; crossings: readonly number[]; sideW: number
  /**
   * places with one way in: he is inside when `inside` says so, and the way in or out is `door`. A door in a wall (a
   * doorway between two rooms) also names the step through it: `out` just past it outside, `in` just past it inside, so
   * the last metre is walked straight through the gap and never cut across the wall beside it. List inner rooms first.
   */
  rooms: readonly WayRoom[]
  /** what stands on the pavement (the kiosk): the way goes round a corner of it, not through it */
  blocks?: readonly {x0: number; x1: number; z0: number; z1: number}[]}
export type WayRoom = {inside(x: number, z: number): boolean; door: {x: number; z: number}; out?: {x: number; z: number}; in?: {x: number; z: number}}

/**
 * Where to walk NOW to get to `to`: the point itself when the way is open, else the next corner — the door of the place
 * one of them is inside, the main street when he is down a side street that is not the target's, the mouth of the
 * target's side street when he is on the main street. An arrow that points through a wall is an arrow nobody can follow.
 */
export function wayTo(w: Way, from: {x: number; z: number}, to: {x: number; z: number}): {x: number; z: number} {
  return round(w, from, wayOpen(w, from, to))
}

/** a straight walk from `a` to `b` crosses this box */
const crosses = (q: {x0: number; x1: number; z0: number; z1: number}, a: {x: number; z: number}, b: {x: number; z: number}): boolean => {
  let t0 = 0, t1 = 1
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, q.x0, q.x1], [a.z, b.z - a.z, q.z0, q.z1]] as const) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue }
    let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false
  }
  return true
}
/**
 * The kiosk on the pavement (playtest r5: the arrow pointed through the kiosk and he walked into
 * it): when the way there crosses one, the way is the nearer of its corners that can be walked to straight.
 */
const inBox = (q: {x0: number; x1: number; z0: number; z1: number}, p: {x: number; z: number}) => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1
function round(w: Way, from: {x: number; z: number}, wp: {x: number; z: number}): {x: number; z: number} {
  const P = 0.9, hit = (w.blocks ?? []).map(q => ({x0: q.x0 - P, x1: q.x1 + P, z0: q.z0 - P, z1: q.z1 + P})).find(q => crosses(q, from, wp) && !inBox(q, from) && !inBox(q, wp))
  if (!hit) return wp
  const E = 0.25, corners = [{x: hit.x0 - E, z: hit.z0 - E}, {x: hit.x1 + E, z: hit.z0 - E}, {x: hit.x0 - E, z: hit.z1 + E}, {x: hit.x1 + E, z: hit.z1 + E}]
    .filter(c => Math.abs(c.x) <= w.walk && Math.hypot(c.x - from.x, c.z - from.z) > 0.6 && !crosses(hit, from, c)).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) + Math.hypot(wp.x - a.x, wp.z - a.z) - Math.hypot(b.x - from.x, b.z - from.z) - Math.hypot(wp.x - b.x, wp.z - b.z))
  return corners[0] ?? wp
}

function wayOpen(w: Way, from: {x: number; z: number}, to: {x: number; z: number}): {x: number; z: number} {
  for (const r of w.rooms) {
    const a = r.inside(from.x, from.z), b = r.inside(to.x, to.z)
    if (a === b) continue
    if (Math.hypot(r.door.x - from.x, r.door.z - from.z) > 0.9) return a ? r.door : wayOpen({...w, rooms: w.rooms.filter(q => q !== r)}, from, r.door)
    // at the doorway: through it, straight (`out` / `in`), then on
    const through = a ? r.out : r.in
    if (through) return through
  }
  const main = (p: {x: number}) => Math.abs(p.x) <= w.walk
  const cross = (z: number) => w.crossings.find(c => Math.abs(z - c) <= w.sideW) ?? null
  if (main(from) && main(to)) return to
  const fc = main(from) ? null : cross(from.z), tc = main(to) ? null : cross(to.z)
  // down a side street that is not the target's: back to the main street first
  if (fc !== null && fc !== tc) return {x: Math.sign(from.x) * (w.walk - 2), z: fc}
  // on the main street, the target down a side street: to that street's mouth
  if (fc === null && tc !== null && Math.abs(from.z - tc) > w.sideW - 1.5) return {x: Math.max(-w.walk + 2, Math.min(w.walk - 2, from.x)), z: tc}
  return to
}
