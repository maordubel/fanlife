/**
 * LIFE · the hood — DAD'S TABLE (owner, 25.12.2026: "Dad does not just stand there; let him sit and play backgammon with
 * friends"). By his own door, on the pavement: a small table with the board on it, Dad on one chair, a friend on the other
 * and a neighbour standing over the game. He gets up when he has something to say, walks over (comes.ts) and goes back to
 * the game after. Pure: the level seats them here, the picture lays the table from the same list (look/district.ts).
 */
import type {Terrace} from './streetSeats'

type V = {x: number; z: number}
/** half the way between the two chairs; `door` keeps the way out of the house free; `reach` is how far from his spot it may stand */
export const TABLE = {half: 0.62, door: 1.7, reach: 7, /** nobody who walks comes nearer its middle than this */ round: 1, /** as far as a father's voice carries over his street */ calls: 21} as const
export type DadTable = {terrace: Terrace; dad: V & {face: number}; friend: V & {face: number}; watcher: (V & {face: number}) | null}

/** the nearest free place to where he stood: both chairs, the table and a step round it on open pavement, clear of the door */
export function dadTable(o: {dad: V; door: V; ok: (x: number, z: number) => boolean}): DadTable | null {
  for (let r = 0.6; r <= TABLE.reach; r += 0.4) for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, c = {x: o.dad.x + Math.cos(a) * r, z: o.dad.z + Math.sin(a) * r}
    if (Math.hypot(c.x - o.door.x, c.z - o.door.z) < TABLE.door + TABLE.half) continue
    for (let k = 0; k < 4; k++) { const h = k * Math.PI / 4, ux = Math.sin(h), uz = Math.cos(h)
      const free = (u: number, v: number) => o.ok(c.x + ux * u + uz * v, c.z + uz * u - ux * v)
      if (![-1.05, -0.62, 0, 0.62, 1.05].every(u => free(u, 0)) || !free(0, 0.55) || !free(0, -0.55)) continue
      const seat = (s: 1 | -1) => ({x: c.x + ux * TABLE.half * s, z: c.z + uz * TABLE.half * s, face: Math.atan2(-ux * s, -uz * s)})
      const dad = seat(1), friend = seat(-1), side = ([1, -1] as const).find(s => free(0, 1.05 * s))
      const watcher = side ? {x: c.x + uz * 1.05 * side, z: c.z - ux * 1.05 * side, face: Math.atan2(-uz * side, ux * side)} : null
      return {terrace: {kind: 'cafe', board: true, x: c.x, z: c.z, ry: h, seats: [dad, friend]}, dad, friend, watcher}
    }
  }
  return null
}

/** the chair across the table from the one he sits on */
export const acrossFrom = (seat: V & {face: number}): V & {face: number} => ({x: seat.x + 2 * TABLE.half * Math.sin(seat.face), z: seat.z + 2 * TABLE.half * Math.cos(seat.face), face: Math.atan2(-Math.sin(seat.face), -Math.cos(seat.face))})
/** one step of his way to that chair (`n` metres): round the table, never over it, then in beside the chair and on to it */
export function stepToChair(at: V, chair: V & {face: number}, n: number): V & {there: boolean} {
  const c = tableOf(chair), by = besideSeat(chair, at), d0 = Math.hypot(chair.x - at.x, chair.z - at.z), to = d0 < 0.95 ? chair : by, d = Math.hypot(to.x - at.x, to.z - at.z)
  if (d0 <= n) return {x: chair.x, z: chair.z, there: true}
  let x = at.x + (to.x - at.x) / (d || 1) * Math.min(n, d), z = at.z + (to.z - at.z) / (d || 1) * Math.min(n, d)
  if (to === by) { const r = Math.hypot(x - c.x, z - c.z), min = 0.98; if (r < min) { const ox = (x - c.x) / (r || 1), oz = (z - c.z) / (r || 1), s = (by.x - c.x) * oz - (by.z - c.z) * ox > 0 ? 1 : -1; x = c.x + ox * min + oz * s * n; z = c.z + oz * min - ox * s * n } }
  return {x, z, there: false}
}
/** may he be walked to that chair from here: near enough to be called over, and nothing but open ground on the very steps he would take. Further
 *  off, or with a house between, nobody calls: the way to his father is on his map, and he is called when he comes round the corner */
export function calledOver(at: V, chair: V & {face: number}, open: (x: number, z: number) => boolean): boolean {
  if (Math.hypot(chair.x - at.x, chair.z - at.z) > TABLE.calls) return false
  // (the last two metres are the table's own: its chairs and its board are no ground, and he goes round them by `stepToChair`)
  // (a body's width of it, not a line)
  let q = {x: at.x, z: at.z, there: false}; const w = 0.14, clear = (x: number, z: number) => open(x, z) && open(x + w, z) && open(x - w, z) && open(x, z + w) && open(x, z - w)
  for (let n = 0; n < 170 && !q.there; n++) { q = stepToChair(q, chair, 0.2); if (Math.hypot(chair.x - q.x, chair.z - q.z) < 1.9) return true; if (!clear(q.x, q.z)) return false }
  return q.there
}
/** where he stands once he is up: beside his chair on the boy's side, then up to 1.5 m nearer him, never through the table */
export function upFrom(seat: V & {face: number}, boy: V, reach: number, clear?: (x: number, z: number) => boolean): V {
  const at = besideSeat(seat, boy), d = Math.hypot(boy.x - at.x, boy.z - at.z)
  if (d > 3.6 || d < 0.01) return at
  // a boy who stands right by the chair is not stood upon: he comes to his feet an arm's length off, round the boy, on open ground
  if (clear && d < reach - 0.12) { const c0 = tableOf(seat), a0 = Math.atan2(at.x - boy.x, at.z - boy.z)
    for (let k = 0; k <= 7; k++) for (const s of k ? [1, -1] : [1]) { const a = a0 + s * k * 0.25, x = boy.x + Math.sin(a) * reach, z = boy.z + Math.cos(a) * reach
      if (Math.hypot(x - seat.x, z - seat.z) > 0.55 && Math.hypot(x - c0.x, z - c0.z) > 0.75 && clear(x, z)) return {x, z} } }
  const go = Math.max(0, Math.min(1.5, d - reach)), to = {x: at.x + (boy.x - at.x) / d * go, z: at.z + (boy.z - at.z) / d * go}
  const c = tableOf(seat)
  for (let k = 1; k <= 6; k++) if (Math.hypot(at.x + (to.x - at.x) * k / 6 - c.x, at.z + (to.z - at.z) * k / 6 - c.z) < 0.7) return at
  return to
}
/** the middle of the table he sits at */
export const tableOf = (seat: V & {face: number}): V => ({x: seat.x + Math.sin(seat.face) * TABLE.half, z: seat.z + Math.cos(seat.face) * TABLE.half})
/** on his feet beside his chair, on the side of whoever he gets up for */
export function besideSeat(seat: V & {face: number}, to: V): V {
  const fx = Math.sin(seat.face), fz = Math.cos(seat.face), side = (to.x - seat.x) * fz - (to.z - seat.z) * fx >= 0 ? 1 : -1
  return {x: seat.x + fz * 0.85 * side, z: seat.z - fx * 0.85 * side}
}
