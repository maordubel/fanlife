/**
 * LIFE · the hood — THE ONE WHO WALKS WITH HIM (owner round, 30.11.2026; rule life-play-ways): on a PACE somebody
 * really leaves with him and walks the street. Pure.
 *
 * They walk HIS way: the ground he has just covered, crumb by crumb, at their own speed (a little under his walk; a
 * good deal under it when they are old), and they stop a step off his shoulder. So when he walks, they are beside him;
 * when he runs, the gap opens behind him along the street he ran; when he waits, they arrive. Once they have lost each
 * other they stand where they are until he comes back. The gap of `pace.ts` is the distance between the two of them,
 * measured, and a crossing is one of the level's own crossings.
 *
 * `carry` moves the hood's own person (and the solid body the sim knows) to where they walk, and home again after: no
 * second figure of Dad is ever made. Somebody the street has no person for (his own little one) is the sim's escort.
 */
import type {PaceWho} from './pace'

export const COMPANION = {side: 1.2, crumb: 0.8, reach: 0.45, guess: 3, cap: 600, crossHalf: 9, k: {dad: 0.95, old: 0.65, child: 0.9} as Readonly<Record<PaceWho, number>>} as const
type P = {x: number; z: number}
export type Companion = {x: number; z: number; heading: number; speed: number; /** the way he went, oldest first */ trail: P[]; /** his own walking speed, as seen */ vWalk: number; /** where he was a step ago */ mx: number | null; mz: number}

export const companionStart = (at: P): Companion => ({x: at.x, z: at.z, heading: Math.PI, speed: 0, trail: [], vWalk: 0, mx: null, mz: 0})
/** where the one who walks with him sets off from: their own spot when he is beside them (the walk starts at their door), else at his shoulder (a walk taken up again after a reload is never lost on its first step) */
export const paceFrom = (who: P | null | undefined, me: P, near: number): P => (who && Math.hypot(who.x - me.x, who.z - me.z) <= near ? {x: who.x, z: who.z} : {x: me.x + COMPANION.side, z: me.z})
/** how far apart they are, past the step they keep between them */
export const companionGap = (c: Companion, me: P): number => Math.max(0, Math.hypot(me.x - c.x, me.z - c.z) - COMPANION.side)
/** their speed: a share of his own walk */
export const companionSpeed = (c: Companion, who: PaceWho, slow = 1): number => (c.vWalk || COMPANION.guess) * COMPANION.k[who] * slow

/** one step of the street: `halted` is the pace saying they have lost each other (they stand and wait) */
export function companionStep(c: Companion, dt: number, me: P & {sprinting: boolean}, who: PaceWho, halted = false, /** his years (ageing.ts → paceOf) */ slow = 1): Companion {
  const moved = c.mx === null ? 0 : Math.hypot(me.x - c.mx, me.z - c.mz), v = dt > 0 ? moved / dt : 0
  const vWalk = !me.sprinting && v < 12 ? Math.max(c.vWalk, v) : c.vWalk
  const last = c.trail[c.trail.length - 1] ?? c, crumb = Math.hypot(me.x - last.x, me.z - last.z) >= COMPANION.crumb
  // (the trail is copied only on a step that adds a crumb or eats one: standing lost, it is the same array)
  const trail = crumb || (!halted && Math.hypot(me.x - c.x, me.z - c.z) > COMPANION.side) ? c.trail.slice() : c.trail
  if (crumb) { trail.push({x: me.x, z: me.z}); if (trail.length > COMPANION.cap) trail.shift() }
  let {x, z, heading} = c, speed = 0
  const d = Math.hypot(me.x - x, me.z - z)
  if (!halted && d > COMPANION.side) {
    let left = Math.min(companionSpeed({...c, vWalk}, who, slow) * dt, d - COMPANION.side)
    const x0 = x, z0 = z
    while (left > 1e-6) {
      const to = trail[0] ?? me, td = Math.hypot(to.x - x, to.z - z)
      if (td <= COMPANION.reach && trail.length) { trail.shift(); continue }
      if (td < 1e-6) break
      const s = Math.min(left, td); x += (to.x - x) / td * s; z += (to.z - z) / td * s; left -= s
      if (!trail.length) break
    }
    const went = Math.hypot(x - x0, z - z0)
    if (went > 1e-6) { heading = Math.atan2(x - x0, z - z0); speed = dt > 0 ? went / dt : 0 }
  }
  return {x, z, heading, speed, trail, vWalk, mx: me.x, mz: me.z}
}

/** he is in one of the level's crossings (the main street runs along z; a crossing is a band across it) */
export const crossingAt = (z: number, crossings: readonly number[]): boolean => crossings.some(c => Math.abs(z - c) < COMPANION.crossHalf)
/** the crossings on the way from one z to another */
export const crossingsBetween = (z0: number, z1: number, crossings: readonly number[]): number => crossings.filter(c => c > Math.min(z0, z1) && c < Math.max(z0, z1)).length

/** the hood's own person, taken along: the named person and the solid body the sim knows, and where home is */
export type Carrier = {home: P; bodies: P[]}
export function carry(who: string, people: readonly (P & {id: string})[], standers: readonly P[]): Carrier | null {
  const p = people.find(q => q.id === who); if (!p) return null
  const home = {x: p.x, z: p.z}
  return {home, bodies: [p, ...standers.filter(s => Math.hypot(s.x - home.x, s.z - home.z) < 0.01)]}
}
export const carryTo = (c: Carrier, x: number, z: number): void => { for (const b of c.bodies) { b.x = x; b.z = z } }
export const carryHome = (c: Carrier): void => carryTo(c, c.home.x, c.home.z)
