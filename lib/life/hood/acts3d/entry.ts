/**
 * LIFE · the acts in the street — THE WAY IN (owner, 24.12.2026: "a very, very natural transition, sometimes from exactly the
 * same angle, as if you are watching a film that has to go on inside the game"; docs/rules/life-the-way-in.md). Pure.
 *
 *   the push     the lens leaves his shoulder and goes INTO the thing in front of him, faster and faster, and the act's own
 *                first picture is already moving the same way: a place that stands elsewhere is entered on that movement
 *   the swing    a place that is right here is reached with no cut at all; and the film's last picture is never cut to the
 *                lens he plays through, it goes there, round him and never through him
 *   the tension  while he plays, the lens leans in as the moment gets tight, and breathes. Never where a finger is aiming:
 *                there the picture stands still under it
 */
import type {Act3dState, ArenaCam} from './types'

export type P3 = {x: number; y: number; z: number}
export type Lens = {pos: P3; look: P3; fov: number}

/** seconds: the push into the thing, what is left of it after the cut, and the swing from one lens to the next */
export const WAY_IN = {push: 0.62, land: 0.7, swing: 0.95, /** farther than this (metres) is another place */ far: 50, /** the push ends this close to the thing */ close: 0.9, /** and this close to a face */ face: 1.25, /** his back is to the lens past this turn, and it stops this far to the side of his nose (radians) */ turned: 1.2, side: 0.65, nose: 0.5, /** and it passes the hero's own head this wide */ head: 0.5, /** it goes up a street that is open for this long, never into the wall he stands before */ open: 4, /** with nobody there it looks this far up the street */ ahead: 7, /** and creeps on this long, at most, while the other side is being built */ wait: 1.6, creep: 0.12, zoom: 0.62, carry: 0.3} as const

const clamp = (k: number) => Math.max(0, Math.min(1, k)), mix = (a: number, b: number, k: number) => a + (b - a) * k
const ease = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
export const mixP = (a: P3, b: P3, k: number): P3 => ({x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k)})
/** how near to `p` the straight way from `a` to `b` passes, on the ground */
const passes = (a: P3, b: P3, p: P3): number => { const dx = b.x - a.x, dz = b.z - a.z, n = dx * dx + dz * dz, k = n ? clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / n) : 0; return Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z) }

/** from one lens to the next in one move: straight when nobody stands in the way, else round him, the short way */
export function swing(a: Lens, b: Lens, him: P3, k: number): Lens {
  const e = ease(k), look = mixP(a.look, b.look, e), fov = mix(a.fov, b.fov, e)
  const ra = Math.hypot(a.pos.x - him.x, a.pos.z - him.z), rb = Math.hypot(b.pos.x - him.x, b.pos.z - him.z)
  if (Math.min(ra, rb) < 0.5 || passes(a.pos, b.pos, him) > Math.min(1.1, 0.8 * Math.min(ra, rb))) return {pos: mixP(a.pos, b.pos, e), look, fov}
  const wa = Math.atan2(a.pos.x - him.x, a.pos.z - him.z), wb = Math.atan2(b.pos.x - him.x, b.pos.z - him.z), turn = Math.atan2(Math.sin(wb - wa), Math.cos(wb - wa)), w = wa + turn * e, r = mix(ra, rb, e)
  // (half way round, the lens looks at him: both pictures are about him)
  const on = Math.sin(Math.PI * e) * Math.min(1, Math.abs(turn) / Math.PI)
  return {pos: {x: him.x + Math.sin(w) * r, y: mix(a.pos.y, b.pos.y, e), z: him.z + Math.cos(w) * r}, look: mixP(look, {x: him.x, y: look.y, z: him.z}, on), fov}
}

/** the push: from his shoulder into the thing, never back, quickest at the cut */
export function push(a: Lens, to: P3, k: number, /** what it looks at on the way: a face it stops in front of, or the street ahead (never the pavement) */ at: {look?: P3; close?: number} = {}): Lens {
  const e = clamp(k) ** 2, d = Math.hypot(to.x - a.pos.x, to.y - a.pos.y, to.z - a.pos.z) || 1, go = Math.max(0, d - (at.close ?? WAY_IN.close)) / d
  // (past the end it creeps on: the picture never stands still while it waits)
  const on = 1 - WAY_IN.creep * (1 - Math.exp(-Math.max(0, k - 1)))
  return {pos: mixP(a.pos, to, go * e), look: mixP(a.look, at.look ?? to, ease(Math.min(1, k * 1.8))), fov: mix(a.fov, a.fov * WAY_IN.zoom, e) * on}
}
export type FaceSide = {/** the side it stops on */ w: number; /** his back is to it: it goes round him */ round: boolean; /** this way round */ dir: number}
/** from which side the lens looks into somebody's face: asked once, when the push begins, so it never changes its mind on the way.
 *  A little to the side of his nose always (the one he looks at stands there), on the side the lens comes from; `round`: his back is to it */
export function faceSide(a: Lens, eyes: P3, /** the way he looks (the figure's own turn) */ faces: number): FaceSide {
  const at = Math.atan2(a.pos.x - eyes.x, a.pos.z - eyes.z), off = Math.atan2(Math.sin(at - faces), Math.cos(at - faces)), round = Math.abs(off) > WAY_IN.turned
  return {w: faces + (Math.sign(off) || 1) * (round ? WAY_IN.side : Math.max(WAY_IN.nose, Math.abs(off))), round, dir: -(Math.sign(off) || 1)}
}
/** the push into somebody: straight to his face, or round him to it, never through him to the wall behind; and past the hero's own head, not through it */
export function toFace(a: Lens, eyes: P3, side: FaceSide, k: number, him?: P3): Lens {
  const b: Lens = {pos: {x: eyes.x + Math.sin(side.w) * WAY_IN.face, y: eyes.y, z: eyes.z + Math.cos(side.w) * WAY_IN.face}, look: eyes, fov: a.fov * WAY_IN.zoom}
  const c = clamp(k), on = 1 - WAY_IN.creep * (1 - Math.exp(-Math.max(0, k - 1))), e = side.round ? ease(c) : c * c, v = {pos: mixP(a.pos, b.pos, e), fov: mix(a.fov, b.fov, e)}
  if (side.round) { // (an arc about him all the way, however he moves: the way round is not chosen again)
    const at = Math.atan2(a.pos.x - eyes.x, a.pos.z - eyes.z), t = Math.atan2(Math.sin(side.w - at), Math.cos(side.w - at)), turn = t * side.dir < -1.5 ? t + side.dir * Math.PI * 2 : t
    const w = at + turn * e, r = mix(Math.hypot(a.pos.x - eyes.x, a.pos.z - eyes.z), WAY_IN.face, e); v.pos = {x: eyes.x + Math.sin(w) * r, y: v.pos.y, z: eyes.z + Math.cos(w) * r}
  }
  const pos = him && !side.round ? beside(a.pos, b.pos, v.pos, him) : v.pos
  return {pos, look: mixP(a.look, eyes, ease(Math.min(1, k * 1.8))), fov: v.fov * on}
}
/** a straight way that would pass through the hero's head leans out beside it, and comes back */
function beside(a: P3, b: P3, p: P3, him: P3): P3 {
  const dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz) || 1, ux = dx / n, uz = dz / n, rx = p.x - him.x, rz = p.z - him.z
  const along = rx * ux + rz * uz, lat = rx * -uz + rz * ux, short = WAY_IN.head - Math.abs(lat); if (short <= 0) return p
  // (nothing at either end: the way starts and ends where it should)
  const f = Math.exp(-((along / WAY_IN.head) ** 2)), o = (lat < 0 ? -1 : 1) * short * f, run = clamp(Math.hypot(p.x - a.x, p.z - a.z) / 0.5) * clamp(Math.hypot(p.x - b.x, p.z - b.z) / 0.5)
  return {x: p.x - uz * o * run, y: p.y, z: p.z + ux * o * run}
}
/** the first picture after the cut goes on the way the push was going: wider, and closing to its own width */
export const landing = (fov: number, t: number): number => fov * (1 + WAY_IN.carry * (1 - clamp(t / WAY_IN.land)) ** 2)

type Own = (s: Record<string, number>) => number
/** what is tight in an act, by the numbers it already keeps (0 … 1) */
const TIGHT: Partial<Record<Act3dState['kind'], Own>> = {
  carry: s => Math.abs(s.tilt!) / 0.62, sneak: s => s.doubt!, face: s => s.doubt!, run: s => (1 - s.breath!) * 0.7, frisk: s => 1 - s.breath!,
}
/** how tight the moment is: near the goal, near the end of the time, or in the thing itself */
export function tense(s: Act3dState, meter: number): number {
  if (s.done) return 0
  const left = s.limit > 0 ? s.limit - s.t : Infinity, own = TIGHT[s.kind]?.(s as unknown as Record<string, number>) ?? 0
  return clamp(Math.max((meter - 0.7) / 0.3 * 0.75, left < 10 ? (10 - left) / 10 : 0, Number.isFinite(own) ? own : 0))
}
/** the act's lens under that: a little closer, a little narrower, and breathing. He, the ground and the controls stay where they are */
export function leaned(c: ArenaCam, k: number, t: number): ArenaCam {
  if (k <= 0) return c
  const d = 0.06 * k, sway = Math.max(0, k - 0.35), du = Math.sin(t * 1.9) * 0.022 * sway, dy = Math.sin(t * 2.7 + 1) * 0.014 * sway
  return {...c, at: {u: mix(c.at.u, c.look.u, d) + du, y: mix(c.at.y, c.look.y, d) + dy, v: mix(c.at.v, c.look.v, d)}, fov: c.fov * (1 - 0.07 * k)}
}
