/**
 * LIFE · body language — what each gesture reads as, and how each person stands apart (owner, 21.12.2026: "the
 * characters look and dress the same, without unique body language").
 *
 * Measured before: fifteen gestures were played by three talking clips (point and shrug were both `talk_3`, open and laugh
 * both `talk_1`, thumb, give and play all `talk_2`), and only six had a hand shape of their own. There are no new authored
 * clips to draw on (the kit's 37 and the library's 14 are all CC0 and all loaded), so each gesture is read as a TRIPLE:
 *   - the nearest clip (or a better CC0 one already in the set: the kit's own `laugh_body` for a laugh, unplayed till now);
 *   - a procedural OVERLAY laid over the clip: the shoulders lift in a shrug, the arm goes out to where he points, the palms
 *     open forward, the chest bobs in a laugh, the hand goes out to offer, both hands up for a lift;
 *   - a HAND: one of the five captured finger shapes at a weight of its own (a flat open hand is a light relaxed curl over
 *     the clip's straight fingers; a cupped offer is half; a fist is whole).
 * No two gestures share a triple (tests/life-hood-body-language.test.ts).
 *
 * And a crowd never moves in step: every person has his own weight shift (period, phase, depth) and a stoop by his age.
 * Pure: no three.js here; `human.ts` lays it on the bones.
 */
import type {Gesture} from '../figure'

/** how much white is mixed into a tinted hair, brow and trouser over the body's neutral light-grey cloth, in sRGB terms (was
 *  0.35, 0.3, 0.45 mixed in LINEAR light: navy trousers came out mid-grey #828589, black hair a washed grey) */
export const TINT_LIFT = {hair: 0.1, brows: 0.08, pants: 0.12} as const
/** the player's undyed jeans keep the old lift in LINEAR light (the blue denim atlas times a dark colour goes near-black
 *  without it: #2c3446 × the atlas fell from 0.47 to 0.07 luminance) */
export const JEANS_LIFT = 0.45

export const HAND_SHAPES = ['hand_relaxed', 'hand_fist', 'hand_point', 'hand_thumb_up', 'hand_palm_down_rest'] as const
export type HandShape = typeof HAND_SHAPES[number]
export const OVERLAYS = ['palms', 'point', 'shrug', 'rest', 'ruffle', 'sway', 'lift', 'jab', 'bounce', 'nod', 'laughBob', 'offer', 'drape', 'embrace', 'holdR', 'holdL', 'carry', 'play', 'kick'] as const
export type Overlay = typeof OVERLAYS[number]
export type GestureRead = {
  /** the clip that carries the arms (null: the legs' own clip and the overlay only) and its weight */
  clip: string | null; w: number
  /** a CC0 clip already in the set that reads the gesture better: played instead once it has arrived */
  prefer?: string
  overlay: Overlay
  /** the finger shape and its weight over the clip's own fingers */
  hand: readonly [HandShape, number]
}

export const GESTURE_READ: Readonly<Record<Gesture, GestureRead>> = {
  open: {clip: 'talk_1', w: 1, overlay: 'palms', hand: ['hand_relaxed', 0.2]},
  point: {clip: 'talk_3', w: 0.6, overlay: 'point', hand: ['hand_point', 1]},
  shrug: {clip: 'talk_3', w: 0.9, overlay: 'shrug', hand: ['hand_relaxed', 0.35]},
  shoulder: {clip: 'hand_on_shoulder', w: 1, overlay: 'rest', hand: ['hand_palm_down_rest', 0.85]},
  ruffle: {clip: 'ruffle_hair', w: 1, overlay: 'ruffle', hand: ['hand_relaxed', 0.6]},
  wave: {clip: 'wave', w: 1, overlay: 'sway', hand: ['hand_relaxed', 0.1]},
  lift: {clip: 'wave', w: 0.8, overlay: 'lift', hand: ['hand_fist', 0.7]},
  thumb: {clip: 'talk_2', w: 0.9, overlay: 'jab', hand: ['hand_thumb_up', 1]},
  cheer: {clip: 'cheer', w: 1, overlay: 'bounce', hand: ['hand_fist', 1]},
  nod: {clip: null, w: 0, overlay: 'nod', hand: ['hand_relaxed', 0.75]},
  laugh: {clip: 'talk_1', w: 0.35, prefer: 'laugh_body', overlay: 'laughBob', hand: ['hand_fist', 0.45]},
  give: {clip: 'talk_2', w: 0.7, overlay: 'offer', hand: ['hand_relaxed', 0.5]},
  scarfOn: {clip: 'put_scarf_on', w: 1, overlay: 'drape', hand: ['hand_fist', 0.6]},
  hug: {clip: 'hug', w: 1, overlay: 'embrace', hand: ['hand_relaxed', 1]},
  hold: {clip: null, w: 0, overlay: 'holdR', hand: ['hand_fist', 0.5]},
  held: {clip: null, w: 0, overlay: 'holdL', hand: ['hand_fist', 0.35]},
  carryKid: {clip: 'child_on_shoulders_carrier', w: 1, overlay: 'carry', hand: ['hand_fist', 1]},
  play: {clip: 'talk_2', w: 0.55, overlay: 'play', hand: ['hand_relaxed', 0.4]},
  kick: {clip: null, w: 0, overlay: 'kick', hand: ['hand_fist', 0.6]},
}

const PICK = Object.fromEntries(Object.entries(GESTURE_READ).map(([g, r]) => [g, {
  prefer: r.prefer ? [r.prefer, Math.max(0.8, r.w)] as const : null, plain: r.clip ? [r.clip, r.w] as const : null}])) as Record<Gesture, {prefer: readonly [string, number] | null; plain: readonly [string, number] | null}>
/** the clip a gesture plays on this body: the preferred CC0 clip once it is in the set, else the nearest (shared tuples:
 *  nothing is made per frame) */
export function gestureClip(g: Gesture, has: (clip: string) => boolean): readonly [string, number] | null {
  const k = PICK[g]
  return k.prefer && has(k.prefer[0]) ? k.prefer : k.plain
}

/** a point for a hand: metres on a 1.75 m body (right hand at −x, forward +z), or absolute metres when `abs` */
export type HandAt = [number, number, number]
export type OverlayPose = {
  /** turns laid over the clip, radians in the figure's axes (x forward/down, y to his left, z a tilt; a clavicle's z lifts
   *  the left shoulder when positive and the right when negative) */
  clavL: number; clavR: number; spineX: number; spineY: number; headX: number; headZ: number
  r: HandAt; l: HandAt; rOn: boolean; lOn: boolean; ik: number; abs: boolean
}
/** a fresh pose to fill (the renderer keeps one and passes it back every frame: nothing is made per frame) */
export const newOverlay = (): OverlayPose => ({clavL: 0, clavR: 0, spineX: 0, spineY: 0, headX: 0, headZ: 0, r: [0, 0, 0], l: [0, 0, 0], rOn: false, lOn: false, ik: 0, abs: false})
const put = (p: OverlayPose, side: 'r' | 'l', x: number, y: number, z: number) => { const v = p[side]; v[0] = x; v[1] = y; v[2] = z; if (side === 'r') p.rOn = true; else p.lOn = true }
const sm = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
/** a shrug's lift: up in a third of a second, held, down, again every 2.4 s */
const shrugPulse = (t: number) => { const f = t % 2.4; return sm(0, 0.35, f) * (1 - sm(1.2, 1.6, f)) }

/**
 * What a gesture adds over its clip at `tG` seconds into it. `seed` keeps two people's laughs out of step; `yaw` is where a
 * pointing arm goes (radians, to his left positive, the stage's `gestureYaw`).
 */
export function overlayPose(kind: Overlay, tG: number, seed = 0, yaw = 0, p: OverlayPose = newOverlay()): OverlayPose {
  p.clavL = p.clavR = p.spineX = p.spineY = p.headX = p.headZ = p.ik = 0; p.rOn = p.lOn = p.abs = false
  switch (kind) {
    case 'palms': { const b = 0.03 * Math.sin(tG * 2.6 + seed); put(p, 'r', -0.27 - b, 1.02, 0.3); put(p, 'l', 0.27 + b, 1.02, 0.3); p.ik = 0.55; p.spineX = -0.02; p.headX = -0.03; break }
    // the arm straight out from its shoulder toward where he points; to his left he points with the left hand (a right arm
    // reaching across the chest reads as a shield, not a point)
    case 'point': { const y = Math.max(-1.2, Math.min(1.2, yaw)), left = y > 0.35, sx = left ? 0.19 : -0.19, reach = 0.64
      put(p, left ? 'l' : 'r', sx + reach * Math.sin(y), 1.42, 0.02 + reach * Math.cos(y))
      if (left) p.clavL = 0.05; else p.clavR = -0.05
      p.ik = 0.95; p.spineY = y * 0.25; p.headX = -0.02; break }
    case 'shrug': { const s = shrugPulse(tG); p.clavL = 0.22 * s; p.clavR = -0.22 * s; p.headZ = 0.08 * s; p.headX = -0.04 * s; put(p, 'r', -0.33, 0.98, 0.2); put(p, 'l', 0.33, 0.98, 0.2); p.ik = 0.6 * s; break }
    case 'rest': p.headX = 0.06; p.spineX = 0.04; break
    case 'ruffle': p.headX = 0.1; p.spineX = 0.06; break
    case 'sway': p.spineY = 0.06 * Math.sin(tG * 2.8); p.headZ = 0.04 * Math.sin(tG * 2.8 + 0.6); break
    case 'lift': put(p, 'r', -0.2, 1.8, 0.18); put(p, 'l', 0.2, 1.8, 0.18); p.ik = 0.8; p.spineX = -0.06; p.headX = -0.1; break
    case 'jab': { const j = 0.04 * Math.max(0, Math.sin(tG * 3.1)); put(p, 'r', -0.14, 1.22, 0.34 + j); p.ik = 0.7; p.spineX = 0.03; p.headX = -0.03; break }
    case 'bounce': { const b = Math.abs(Math.sin(tG * 5.2)); p.spineX = 0.04 * b; p.clavL = 0.12 * b; p.clavR = -0.12 * b; break }
    case 'nod': p.spineX = 0.02; break
    case 'laughBob': { const b = Math.pow(Math.max(0, Math.sin(tG * 9 + seed)), 2) * (0.6 + 0.4 * Math.sin(tG * 1.3 + seed * 2)); p.spineX = 0.03 + 0.05 * b; p.clavL = 0.07 * b; p.clavR = -0.07 * b; p.headX = -0.12 + 0.05 * b; break }
    case 'offer': put(p, 'r', -0.1, 1.16, 0.42); p.ik = 1; p.spineX = 0.06; p.headX = 0.08; break
    case 'drape': p.spineX = 0.05; p.headX = 0.1; break
    case 'embrace': p.spineX = 0.05; p.headZ = 0.05; break
    case 'holdR': put(p, 'r', -0.27, 0.74, 0.03); p.ik = 1; p.abs = true; break
    case 'holdL': put(p, 'l', 0.27, 0.74, 0.03); p.ik = 1; p.abs = true; break
    case 'carry': put(p, 'r', -0.14, 1.45, 0.13); put(p, 'l', 0.14, 1.45, 0.13); p.ik = 1; break
    case 'play': put(p, 'r', -0.05 + Math.sin(tG * 0.9 + seed) * 0.1, 0.86, 0.4); p.ik = 0.8; p.abs = true; break
    case 'kick': break
  }
  return p
}

/** how a person stands apart from the next one: his own weight shift and his stoop (his idle clip is his mien's, motion.ts:
 *  every mien names one, so nothing here overrides it; the library's `ual_idle` is a knees-bent game stance, never used) */
export type IdleStyle = {
  /** the weight shift: depth (radians of the lower back's tilt), period (seconds), phase (radians) */
  sway: number; period: number; offset: number
  /** forward bend of the back (age, build) and how much of it the chin takes back to look ahead */
  stoop: number; chin: number
}
const frac = (x: number) => x - Math.floor(x)
/** by the body: elders stoop, the heavy hold their chest back, a teenager slouches, a child stands straight */
const STOOP: Readonly<Record<string, number>> = {grandfather: 0.1, grandmother: 0.09, father_heavy: 0.025, mother_heavy: 0.03, teen: 0.045, father: 0.01, mother: 0.005, boy: 0, girl: 0}
export function idleStyle(seed: number, phase: number, cast: string): IdleStyle {
  const a = frac(seed * 0.618034 + 0.1), b = frac(seed * 0.414214 + phase * 0.7), c = frac(seed * 0.271828 + 0.3)
  const stoop = (STOOP[cast] ?? 0.01) + (c - 0.5) * 0.03
  return {sway: 0.016 + a * 0.024, period: 5.5 + b * 4, offset: (phase + a) * Math.PI * 2, stoop: Math.max(0, stoop), chin: Math.max(0, stoop) * 0.55}
}
/** his weight shift at `t` (radians of tilt): slow, his own period and phase, only while he stands */
export const idleSway = (s: IdleStyle, t: number) => s.sway * Math.sin((t / s.period) * Math.PI * 2 + s.offset)
