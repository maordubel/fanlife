/**
 * LIFE · the acts in the street — a finger on the glass, as a point in the act's world. The act's lens is known (its
 * `cam`), so a touch at (x, y) across the glass (0..1, y down) is a ray from the lens, and where the ray meets the act's
 * aim plane (the wall, the paving) is where he is aiming. Pure vector arithmetic, the same lens the renderer uses
 * (a perspective camera with a vertical field of view and `lookAt` with +y up).
 */
import type {ArenaCam, L3} from './types'

const sub = (a: L3, b: L3): L3 => ({u: a.u - b.u, y: a.y - b.y, v: a.v - b.v})
const dot = (a: L3, b: L3): number => a.u * b.u + a.y * b.y + a.v * b.v
const norm = (a: L3): L3 => { const n = Math.hypot(a.u, a.y, a.v) || 1; return {u: a.u / n, y: a.y / n, v: a.v / n} }
/** the cross product in the renderer's own right-handed axes (x = -u, y, z = v), handed back as u, y, v */
function cross(a: L3, b: L3): L3 {
  const ax = -a.u, az = a.v, bx = -b.u, bz = b.v
  const x = a.y * bz - az * b.y, y = az * bx - ax * bz, z = ax * b.y - a.y * bx
  return {u: -x, y, v: z}
}

/** the lens's basis: forward, the glass's right and up */
export function lensBasis(c: ArenaCam): {f: L3; r: L3; up: L3} {
  const f = norm(sub(c.look, c.at)), r = norm(cross(f, {u: 0, y: 1, v: 0})), up = cross(r, f)
  return {f, r, up}
}

/** the ray through a point of the glass */
export function rayAt(c: ArenaCam, aspect: number, x: number, y: number): {o: L3; d: L3} {
  const {f, r, up} = lensBasis(c), th = Math.tan((c.fov * Math.PI) / 360)
  const sx = (x * 2 - 1) * th * aspect, sy = (1 - y * 2) * th
  return {o: c.at, d: norm({u: f.u + r.u * sx + up.u * sy, y: f.y + r.y * sx + up.y * sy, v: f.v + r.v * sx + up.v * sy})}
}

/** where the touch meets the plane n·p = d (null: the ray runs away from it) */
export function touchOn(c: ArenaCam, aspect: number, x: number, y: number, plane: {n: L3; d: number}): L3 | null {
  const {o, d} = rayAt(c, aspect, x, y), den = dot(plane.n, d)
  if (Math.abs(den) < 1e-6) return null
  const k = (plane.d - dot(plane.n, o)) / den
  if (k <= 0) return null
  return {u: o.u + d.u * k, y: o.y + d.y * k, v: o.v + d.v * k}
}

/** a world point on the glass (0..1, y down), the inverse of `rayAt` (the HUD pins its marks on the act's things) */
export function glassOf(c: ArenaCam, aspect: number, p: L3): {x: number; y: number; front: boolean} {
  const {f, r, up} = lensBasis(c), q = sub(p, c.at), z = dot(q, f), th = Math.tan((c.fov * Math.PI) / 360)
  if (z <= 0.01) return {x: 0.5, y: 0.5, front: false}
  return {x: 0.5 + dot(q, r) / z / (th * aspect) / 2, y: 0.5 - dot(q, up) / z / th / 2, front: true}
}

/** somebody's head as the lens needs it: the top of it, the chin, and whether he is one of the two or three the picture is about */
export type Head3 = {/** the player's own man: the picture is about him first */ he?: boolean; crown: L3; chin: L3; own: boolean; /** his face is to the lens */ faces: boolean}
/** the free part of the glass over the card, and the most a lens is turned to keep a face in it (parts of the glass) */
export const FACE_ROOM = {top: 0.05, low: 0.47, side: 0.04, /** and with somebody beside him: a shoulder's room at each edge */ two: 0.11, third: 0.3, tilt: 0.42, pan: 0.5, big: 0.045, /** how close somebody stands to be with him, in metres, and how much wider a lens may open for the two of them */ beside: 1.35, wide: 1.6, fov: 66} as const
/**
 * The last picture has a face in it, whole (owner, 25.12.2026: the boy with the dog on a lead stood over the card without a
 * head). A film's shot is written for one height and one way of standing; he is six, or forty, and he jumps. So the lens is
 * turned, never moved, by as much as it takes to bring the one the picture is about, and whoever stands close enough to him to
 * fit beside him, between the top of the glass and the card. Whoever stands beside him and does not fit opens the lens: a father
 * was a hand at the edge of the picture of the two of them (25.12.2026). A shot from far away, where nobody's head is bigger than a coin, is left alone.
 */
export function keepFace(c: ArenaCam, aspect: number, heads: readonly Head3[]): FaceBy {
  const one = keepIn(c, aspect, heads), th = Math.tan((c.fov * Math.PI) / 360); if (one.k <= 1.001) return one
  const wide = {...c, fov: (Math.atan(th * one.k) * 360) / Math.PI}; return {...keepIn(wide, aspect, heads, FACE_ROOM.big / one.k * 0.98), k: one.k}
}
/** how far the picture goes over the glass (parts of it, y down), and how much wider the lens is (1: as it was) */
export type FaceBy = {dx: number; dy: number; k: number}
function keepIn(c: ArenaCam, aspect: number, heads: readonly Head3[], big: number = FACE_ROOM.big): FaceBy {
  const on = heads.flatMap(h => { const a = glassOf(c, aspect, h.crown), b = glassOf(c, aspect, h.chin); if (!a.front || !b.front) return []
    const top = Math.min(a.y, b.y), low = Math.max(a.y, b.y), tall = low - top, x = (a.x + b.x) / 2, half = tall * 0.42 / aspect
    if (tall < big || x < -0.5 || x > 1.5 || low < -0.4 || top > 1.2) return []
    return [{top, low, l: x - half, r: x + half, own: h.own, at: h.chin, score: Math.min(tall, 0.2) * (h.own ? 2 : 1) * (h.he ? 1.7 : 1) * (h.faces ? 2 : 1) / (1 + 2 * Math.abs(x - 0.5) + Math.abs(top - 0.2))}] }).sort((a, b) => b.score - a.score)
  const him = on[0]; if (!him) return {dx: 0, dy: 0, k: 1}
  let box = {top: him.top, low: him.low, l: him.l, r: him.r}, k = 1; const most = Math.min(FACE_ROOM.wide, Math.tan((FACE_ROOM.fov * Math.PI) / 360) / Math.tan((c.fov * Math.PI) / 360))
  for (const o of on.slice(1)) { if (!o.own) continue
    const both = {top: Math.min(box.top, o.top), low: Math.max(box.low, o.low), l: Math.min(box.l, o.l), r: Math.max(box.r, o.r)}
    const tall = (both.low - both.top) / (FACE_ROOM.low - FACE_ROOM.top), need = (m: number) => Math.max((both.r - both.l) / (1 - 2 * m), tall), more = need(FACE_ROOM.side), airy = need(FACE_ROOM.two), pair = him.own && Math.hypot(o.at.u - him.at.u, o.at.v - him.at.v) < FACE_ROOM.beside
    if (airy <= 1 || (more <= 1 && !pair)) box = both; else if (pair && more <= most) { box = both; k = Math.max(k, Math.min(airy, most)) } }
  // a face at the edge has its shoulder outside: as much air beside him as half a head (a shoulder, when they are two), when there is that much to give
  const room = Math.max(FACE_ROOM.side, Math.min(Math.max((him.r - him.l) * 0.6, k > 1 ? FACE_ROOM.two : 0), (1 - (box.r - box.l)) / 2))
  const into = (a: number, b: number, lo: number, hi: number) => (a < lo || b - a > hi - lo ? lo - a : b > hi ? hi - b : 0), hold = (x: number, m: number) => Math.max(-m, Math.min(m, x))
  // and it is a picture of them, not of the wall beside them: the middle of the faces stays off the two outer quarters (he stood half cut at the edge of an empty road, 26.12.2026)
  const slid = into(box.l, box.r, room, 1 - room), mid = (box.l + box.r) / 2 + slid, dx = mid < FACE_ROOM.third ? slid + FACE_ROOM.third - mid : mid > 1 - FACE_ROOM.third ? slid + 1 - FACE_ROOM.third - mid : slid
  return {k, dx: hold(dx, FACE_ROOM.pan), dy: hold(into(box.top, box.low, FACE_ROOM.top, FACE_ROOM.low), FACE_ROOM.tilt)}
}
/** the same lens, `k` wider, turned so that the whole picture goes over the glass by `dx`, `dy` (parts of it, y down) */
export function turned(c0: ArenaCam, aspect: number, by: {dx: number; dy: number; k?: number}): ArenaCam {
  const k = by.k ?? 1, c = k > 1 ? {...c0, fov: (Math.atan(Math.tan((c0.fov * Math.PI) / 360) * k) * 360) / Math.PI} : c0; if (!by.dx && !by.dy) return c
  const {f, r, up} = lensBasis(c), th = 2 * Math.tan((c.fov * Math.PI) / 360), d = Math.hypot(c.look.u - c.at.u, c.look.y - c.at.y, c.look.v - c.at.v), a = -by.dx * th * aspect, b = by.dy * th
  return {...c, look: {u: c.at.u + (f.u + r.u * a + up.u * b) * d, y: c.at.y + (f.y + r.y * a + up.y * b) * d, v: c.at.v + (f.v + r.v * a + up.v * b) * d}}
}
/** A hand laid on him is laid on his SHOULDER, whatever his age: the acts say where a grown man's is, and on a boy of ten that is his
 *  throat (his father stood holding him by the neck in the last picture, 26.12.2026). `tall`: his height; `from`: whose hand it is. */
export const SHOULDER = {near: 0.3, low: 0.79, high: 1, out: 0.14} as const
export function onShoulder<P extends {x: number; y: number; z: number}>(hand: P, him: {x: number; y: number; z: number}, tall: number, from: {x: number; z: number}): P {
  const y = (hand.y - him.y) / tall; if (Math.hypot(hand.x - him.x, hand.z - him.z) > SHOULDER.near || y < SHOULDER.low || y > SHOULDER.high) return hand
  const dx = from.x - him.x, dz = from.z - him.z, n = Math.hypot(dx, dz) || 1, side = ((hand.x - him.x) * dx + (hand.z - him.z) * dz) / n, more = Math.max(0, SHOULDER.out - side) / n
  return {...hand, x: hand.x + dx * more, y: him.y + SHOULDER.low * tall, z: hand.z + dz * more}
}
/** The shoulder a hand of somebody at `from` goes to: of the two, the one nearer him; face to face, the one his right hand is on.
 *  Round `him`, on the ground of the picture (his `face` as the street turns him: 0 is +z) */
export function shoulderOf(him: {x: number; z: number; face: number}, tall: number, from: {x: number; z: number}): {x: number; y: number; z: number} {
  const o = 0.95 * SHOULDER.out * tall, sx = Math.cos(him.face) * o, sz = -Math.sin(him.face) * o, dx = him.x - from.x, dz = him.z - from.z, n = Math.hypot(dx, dz) || 1
  const near = (q: number) => Math.hypot(dx + sx * q, dz + sz * q) - 0.015 * q * (-dz * sx + dx * sz) / (n * o), q = near(1) <= near(-1) ? 1 : -1
  // (the wrist is what is sent there: a hand short of the shoulder and a little under its top, and the palm lies on it)
  return {x: him.x + sx * q - (dx / n) * 0.09, y: 0.765 * tall, z: him.z + sz * q - (dz / n) * 0.09}
}
