/**
 * LIFE · hair that comes after the head (owner, 26.12.2026: hair that moves). A head stops, its hair goes on a little, comes back and
 * settles; in a run it is blown behind; a bowed head lets it hang. One weight on one spring for a whole head of hair: each point of a
 * lock takes its share of it (groom.ts `free`: none at the root, all at the end of a long curl, almost none on a crop).
 *
 * The idea of a light spring for hair with no physics engine: miniface, Facial and Finger Motion Capture by Pooya Moradi M. and Sercan
 * Altundas (MIT with attribution, https://github.com/minifaceorg/miniface-facial-motion-capture). This one is written for this game.
 * Pure numbers (metres, seconds); the bone that carries it is hung in human.ts.
 */
export type Swing = {on: boolean; at: [number, number, number]; vel: [number, number, number]; x: [number, number, number]; v: [number, number, number]}
export const makeSwing = (): Swing => ({on: false, at: [0, 0, 0], vel: [0, 0, 0], x: [0, 0, 0], v: [0, 0, 0]})
/** how it is hung: beats a second, how soon it dies down, how much of a push it takes, how far the air of a run holds it back, and the most it ever goes, metres */
export const HANG = {beat: 2.1, calm: .34, push: .42, air: .0075, most: .06, still: .35} as const

/** one frame: `at` is a point at the back of his head in the world, `sag` how far its own weight pulls it (a tilted head), `quiet` the player's reduced motion */
export function swing(s: Swing, at: readonly [number, number, number], sag: readonly [number, number, number], dt: number, quiet = false): Swing {
  const far = Math.hypot(at[0] - s.at[0], at[1] - s.at[1], at[2] - s.at[2])
  // he was put down somewhere else, or the picture stood still: hair does not fly after a cut
  if (!s.on || dt <= 0 || dt > .25 || far > Math.max(.5, dt * 14)) { if (dt > 0 || !s.on) for (let i = 0; i < 3; i++) { s.at[i] = at[i]!; s.vel[i] = 0; s.v[i] = 0; s.x[i] = sag[i]! } s.on = true; return s }
  const w = HANG.beat * Math.PI * 2, soft = 1 - Math.exp(-dt * 22), share = quiet ? HANG.still : 1, n = Math.max(1, Math.ceil(dt * 90)), h = dt / n
  for (let i = 0; i < 3; i++) {
    const was = s.vel[i]!, now = was + ((at[i]! - s.at[i]!) / dt - was) * soft; s.at[i] = at[i]!; s.vel[i] = now
    s.v[i] = s.v[i]! - (now - was) * HANG.push * share
    const rest = sag[i]! - now * HANG.air * share
    for (let k = 0; k < n; k++) { s.v[i] = s.v[i]! + ((rest - s.x[i]!) * w * w - 2 * HANG.calm * w * s.v[i]!) * h; s.x[i] = s.x[i]! + s.v[i]! * h }
  }
  const len = Math.hypot(s.x[0], s.x[1], s.x[2]); if (len > HANG.most) for (let i = 0; i < 3; i++) { s.x[i] = s.x[i]! * HANG.most / len; s.v[i] = s.v[i]! * .6 }
  return s
}
