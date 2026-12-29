/**
 * LIFE · eyes that meet eyes (owner, 28.12.2026: "feet and gaze"). A person was turned toward whoever he spoke to and nothing
 * more: his head never went down to a child or up to a father, his eyes only ran ahead of his head and came to rest on nobody,
 * and every passer-by stared at the player for as long as he was near (measured on the shipped bodies: 20 to 30 degrees over a
 * boy's head at an arm's length).
 *
 * Whoever is asked to look at somebody looks at that person's eyes, up or down: the head does the most of it and the two eyes
 * finish it, each from its own place, so they come together on a face that is near. He looks as people look: long while he
 * listens, shorter while he speaks, a second or two at a stranger, then away and back. Somebody with nothing to look at
 * notices who speaks beside him and who goes by. An act that directs its own people (`palm`) is left as it was directed.
 */
import type * as THREE from 'three'

/** seconds (from, to): on a face while listening, while speaking, at a stranger; off it, the same three; a free man's look round */
const HOLD = {hears: [2.6, 5.2], speaks: [1.6, 3.2], passes: [1.1, 2.6]} as const, OFF = {hears: [0.35, 0.9], speaks: [0.6, 1.4], passes: [2.6, 6.5]} as const, ROUND = [1.8, 4.6] as const
export const GAZE = {near: 7.5, /** how far (radians) from where the scene turned him the face may be */ asked: 0.45, side: 1.15, up: 0.6, down: 0.75, eyeX: 0.42, eyeY: 0.3, /** a scene that lifts his eyes this much over the face means something else up there */ over: 0.28, dist: 15} as const
type How = keyof typeof HOLD
/** somebody who can be looked at */
export type Face = {root: THREE.Object3D; /** he speaks now */ says: boolean; shown: boolean; /** the middle of his eyes in the world */ eyes(out: THREE.Vector3): THREE.Vector3}
export type Look = {who: Face | null; on: boolean; until: number; n: number; seed: number; /** where the eyes go while they are off a face */ ax: number; ay: number; /** he was asked by the scene */ asked: boolean; /** the left eye's turn (down, left), the right's */ e: [number, number, number, number]; /** how far his head comes up or down to that face, over how his body holds it */ nod: number}
export const newLook = (seed: number): Look => ({who: null, on: false, until: 0, n: 0, seed, ax: 0, ay: 0, asked: false, e: [0, 0, 0, 0], nod: 0})
/** his own dice (0 … 1): the same man looks the same way every time */
const die = (L: Look): number => { const v = Math.sin(++L.n * 127.1 + L.seed * 311.7) * 43758.5453; return v - Math.floor(v) }
const span = (L: Look, [a, b]: readonly [number, number]) => a + (b - a) * die(L)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** whom of `all` he is turned to (`yaw`, off his chest), or, unasked, whom he would notice: who speaks, then who is near and ahead */
export function pickFace(all: readonly Face[], me: THREE.Object3D, yaw: number | null, dice: number): Face | null {
  const p = me.matrixWorld.elements, x = p[12]!, y = p[13]!, z = p[14]!, face = Math.atan2(p[8]!, p[10]!)
  let best: Face | null = null, least = Infinity
  for (const f of all) {
    if (f.root === me || !f.shown) continue
    const e = f.root.matrixWorld.elements, dx = e[12]! - x, dz = e[14]! - z, d = Math.hypot(dx, dz); if (d > GAZE.near || d < 0.25 || Math.abs(e[13]! - y) > 2.2) continue
    const at = wrap(Math.atan2(dx, dz) - face), off = yaw === null ? Math.abs(at) : Math.abs(wrap(at - yaw))
    if (off > (yaw === null ? GAZE.side : GAZE.asked)) continue
    const cost = yaw === null ? d * (0.7 + 0.6 * dice) + off * 1.5 - (f.says ? 5 : 0) : off * 4 + d * 0.35
    if (cost < least) { least = cost; best = f }
  }
  return best
}

/** one frame of where he looks: true while his eyes are on `L.who` */
export function lookOn(L: Look, all: readonly Face[], me: THREE.Object3D, t: number, x: {/** the scene turned him to somebody */ yaw: number | null; how: How; /** never off the face (a last picture, the player) */ fixed: boolean; /** nothing is asked of his eyes */ free: boolean}): boolean {
  const asked = x.yaw !== null
  if (asked !== L.asked) { L.asked = asked; L.until = t; L.on = !asked || !(x.how !== 'passes' || die(L) < 0.8); L.who = null }
  if (!asked && !x.free) { L.who = null; L.on = false; return false }
  if (asked && (!L.who || !L.who.shown)) L.who = pickFace(all, me, x.yaw, 0)
  if (t >= L.until || L.until - t > 9) {
    const was = L.on; L.on = asked ? !was || x.fixed : !was && die(L) < 0.6
    if (asked) { L.who = pickFace(all, me, x.yaw, 0); L.until = t + span(L, (L.on ? HOLD : OFF)[x.how]) }
    else { L.who = L.on ? pickFace(all, me, null, die(L)) : null; L.on = !!L.who; L.until = t + span(L, ROUND) }
    // off a face the eyes go aside and a little down, past the ear and not to the sky
    const s = die(L) < 0.5 ? -1 : 1; L.ax = s * (0.22 + 0.2 * die(L)); L.ay = -0.04 + 0.2 * die(L)
  }
  return L.on && !!L.who
}
