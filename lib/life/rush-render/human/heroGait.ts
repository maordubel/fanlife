/**
 * LIFE · the player's own walk and stance (owner, 23.12.2026: the walk, the fast walk and the run must be natural, human and
 * charismatic, a body language people admire; before it 21.12.2026: more human, sure of himself).
 *
 * His steps are captured from real people (motion.heroMotion: `cmu_stride`, `cmu_run`), hips, shoulders and arms with them.
 * Until 23.12.2026 this file rolled, turned and dipped the trunk by hand over a library walk; over a real person's steps that
 * is one sway too many, so only what the capture has not is laid on, for the player only:
 *   - the chest a little open, the chin a touch high, the arms clear of the body
 *   - now and then a look aside, as a man who knows his street looks round it
 *   - standing: the weight on one leg (a cocked hip, changed now and then), the shoulders back, a shrug or a neck roll
 * Every number is small. Reduced motion keeps the posture and only a share of whatever sways (`REDUCED`). Pure numbers and a
 * fixed scratch buffer: nothing is made per frame.
 */
import * as THREE from 'three'

/** the carriage, in radians of the figure's own axes (x forward/down, y to his left, z a tilt; a left bone's +z lifts it) */
export const SWAGGER = {
  /** the chest held out (walking and standing) */
  chest: 0.03,
  /** the chin a touch high */
  chin: 0.03,
  /** the upper arms a little away from the body */
  armOut: 0.07,
  /** the share of the trunk's roll and turn the neck and head take back (the head stays level) */
  headLevel: 0.85,
  /** a look aside now and then (radians of head turn), every `glanceEvery` seconds, for a fifth of it */
  glance: 0.3, glanceEvery: 7.3,
  /** standing: the hip cocked onto one leg, the side changed about every `cockEvery` seconds */
  cock: 0.05, cockEvery: 11,
  /** standing: a shrug of the shoulders every `shrugEvery` seconds, a slow neck roll every `rollEvery` */
  shrug: 0.11, shrugEvery: 13, neckRoll: 0.07, rollEvery: 17,
} as const

/** the stand-in's stride (figure.ts) has no hips or shoulders of its own: what is laid on it by hand */
const STAND_IN = {swing: 0.32, roll: 0.6, counter: 0.06, yaw: 1.335} as const

/** reduced motion: the posture stays, this share of anything that sways or turns is kept */
export const REDUCED = 0.4

/** the bones the carriage turns, in the order of the numbers `heroGait` writes (three per bone: x, y, z) */
export const GAIT_BONES = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r'] as const
const S1 = 0, S2 = 3, S3 = 6, NECK = 9, HEAD = 12, CL = 15, CR = 18, AL = 21, AR = 24

/** a scratch buffer for `heroGait` (one per stage is enough: it is filled and read in the same call) */
export const newGait = () => new Float32Array(GAIT_BONES.length * 3)

const TAU = Math.PI * 2
const sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** a beat every `every` seconds that rises, holds and falls over `share` of it (0 … 1) */
const beat = (t: number, every: number, share: number, phase: number) => { const f = ((t / every + phase) % 1 + 1) % 1; return sm(0, share * 0.3, f) * (1 - sm(share * 0.7, share, f)) }

/**
 * The carriage for one frame, into `out` (see GAIT_BONES). `walk` how much he is walking (0 … 1: a run keeps only some of
 * the posture), `still` how much he is standing, `t` the clock,
 * `seed` his own offset, `free` how much of him is his own (a gesture, a line or a look somewhere takes the glance and the
 * idle tics: 0 … 1), `reduced` the player's reduced-motion setting.
 */
export function heroGait(out: Float32Array, walk: number, still: number, t: number, seed: number, free: number, reduced: boolean): Float32Array {
  const G = SWAGGER, sway = reduced ? REDUCED : 1, w = Math.min(1, Math.max(0, walk)), st = Math.min(1, Math.max(0, still)), on = Math.min(1, w + st)
  // standing: the weight on one leg, changed now and then (held most of the time, never a pendulum)
  const cockSide = Math.tanh(3 * Math.sin(TAU * t / (G.cockEvery * 2) + seed)), cock = cockSide * G.cock * st * sway
  const shrug = beat(t, G.shrugEvery, 0.14, seed * 0.37) * G.shrug * st * free * sway
  const nr = beat(t, G.rollEvery, 0.22, seed * 0.61 + 0.5) * st * free, nrA = nr * TAU * 1.0
  const neckRoll = nr * G.neckRoll * sway
  // a look round his street now and then, to one side and then the other
  const n = Math.floor(t / G.glanceEvery + seed * 0.13), look = beat(t, G.glanceEvery, 0.2, seed * 0.13) * (n % 2 === 0 ? 1 : -1) * G.glance * free * on * sway
  const chest = G.chest * on, chin = G.chin * on
  out.fill(0)
  // the cocked hip, the chest out over it, and the trunk's lean taken back on the way up
  out[S1 + 2] = cock
  out[S2] = -chest * 0.55; out[S2 + 2] = -cock * 0.5
  out[S3] = -chest * 0.45; out[S3 + 2] = -cock * 0.25
  // the neck and head: level over it (what is left of the lean is taken back), chin up, the glance
  const trunkRoll = cock * 0.25
  out[NECK] = -chin * 0.4 + Math.sin(nrA) * neckRoll * 0.6; out[NECK + 1] = look * 0.45; out[NECK + 2] = -trunkRoll * G.headLevel * 0.5 + Math.cos(nrA) * neckRoll * (nr > 0.02 ? 1 : 0)
  out[HEAD] = -chin * 0.6; out[HEAD + 1] = look * 0.55; out[HEAD + 2] = -trunkRoll * G.headLevel * 0.5
  // a shrug when standing
  out[CL + 2] = shrug; out[CR + 2] = -shrug
  // the arms a little away from the body (more walking than standing)
  const out_ = G.armOut * (0.45 + 0.55 * w) * on
  out[AL + 2] = out_; out[AR + 2] = -out_
  return out
}

/** how long `free` takes to ease between his own and busy (seconds): no snap of the head's glance */
export const FREE_EASE = 0.2

/**
 * The stand-in's take (figure.ts, the code-built body that stands in until the skinned one is here, and on the lightest
 * picture): the same carriage in a few numbers over its captured stride.
 */
export type StandInStrut = {swing: number; roll: number; chest: number; chin: number; counter: number; armOut: number; cock: number}
export function standInStrut(out: StandInStrut, ph: number, walk: number, still: number, t: number, seed: number, reduced: boolean): StandInStrut {
  const G = SWAGGER, sway = reduced ? REDUCED : 1, w = Math.min(1, Math.max(0, walk)), st = Math.min(1, Math.max(0, still)), on = Math.min(1, w + st)
  out.swing = 1 + STAND_IN.swing * w * sway
  out.roll = 1 + STAND_IN.roll * w * sway
  out.chest = -G.chest * on
  out.chin = -G.chin * on
  out.counter = -Math.sin(ph * TAU + STAND_IN.yaw) * STAND_IN.counter * w * sway
  out.armOut = G.armOut * (0.45 + 0.55 * w) * on
  out.cock = Math.tanh(3 * Math.sin(TAU * t / (G.cockEvery * 2) + seed)) * G.cock * st * sway
  return out
}

/**
 * Where a body is between its walk and its run at a pace, and how far one turn of its stride carries it (human.ts plays
 * the stride by the ground covered, not the clock). `wLen`/`rLen` a walk's and a run's stride in the body's metres (after
 * its own stride share), `wDur`/`rDur` their loops, `sc` the body's scale. `cycle` is the ground of one turn: when it is
 * more than the clip's own stride (`len`) the planted foot slides by the difference (`skate`, a share of the ground).
 * `own`: the player's captured steps (motion.heroMotion). His walk is long already and is a walk to half again its own pace;
 * past twice it he runs.
 */
/** the share of the run's stride in a brisk walk */
export const BRISK_REACH = 0.12
export type GaitBand = {nat: number; natR: number; moving: number; run: number; len: number; cycle: number; skate: number; /** how much of the clip's step he takes: slower than its pace the steps are shorter, not only fewer */ step: number}
export const newBand = (): GaitBand => ({nat: 0, natR: 0, moving: 0, run: 0, len: 0, cycle: 0, skate: 0, step: 1})
export function gaitBand(out: GaitBand, sp: number, wLen: number, wDur: number, rLen: number, rDur: number, sc: number, own = false): GaitBand {
  const nat = wLen * sc / wDur, natR = rLen * sc / rDur
  // a brisk walk is a longer stride before it is a quicker one: a tenth of the run's reach goes into it, and the feet stay
  // planted. The run itself begins where nobody walks any more (a boy's brisk walk is 2.5 times his stroll)
  const jog = own ? sm(nat * 1.6, nat * 2.2, sp) : sm(nat * 2.7, Math.max(nat * 3.4, natR * 0.8), sp), brisk = own ? 0 : BRISK_REACH, run = brisk * sm(nat * 1.1, nat * 1.8, sp) + (1 - brisk) * jog
  const len = (wLen + (rLen - wLen) * run) * sc, natNow = nat + (natR - nat) * run
  out.nat = nat; out.natR = natR; out.moving = sm(0.08, 0.5, sp / nat); out.run = run
  const r = sp / natNow, step = r < 1 ? (0.4 + 0.6 * r) * Math.max(0.25, out.moving) : 1; out.step = step; out.len = len * step
  out.cycle = out.len * Math.min(1.02 + 0.06 * jog, Math.max(1, r)) // (past the clip's pace the steps come quicker; the foot stays where it landed)
  out.skate = Math.abs(out.cycle - out.len) / out.cycle
  return out
}

/** what `heroCarriage` reads each frame (one object, filled by the caller) */
export type CarriageIn = {walk: number; still: number; t: number; seed: number; dt: number; live: boolean
  /** a gesture, a line, a look somewhere: only the posture is his */ busy: boolean
  /** on his feet with his body his own (not seated, kneeling, riding, carrying or cheering) */ on: boolean}
/** a body the carriage can be laid on: its options and its bones */
export type Carrier = {o: {hero?: boolean; reduced?: boolean}; b: Record<string, THREE.Object3D | undefined>}
const newEase = () => ({free: 1})
const MEM = new WeakMap<object, {free: number}>(), CARRY = newGait()
/** does this body walk the player's walk? Only the playable hero (`hero: true`, set by the stage), never anybody else of
 *  rank 0 (the films' Dad is rank 0 too) */
export const carriesHeroGait = (o: Carrier['o']): boolean => o.hero === true
/** a new body (strip/build, a look swapped in): the ease starts again from it */
export const forgetCarriage = (h: object): void => { MEM.delete(h) }

/**
 * The player's carriage for one frame: the turns of `heroGait` through `turn`
 * (human.ts's own bone turn). Nothing for anybody but the hero, or when he is not on his feet. Returns whether it was laid.
 */
export function heroCarriage(h: Carrier, i: CarriageIn, turn: (bone: string, x: number, y: number, z: number) => void): boolean {
  if (!carriesHeroGait(h.o) || !i.on) return false
  const want = i.busy ? 0 : 1, dt = i.live ? i.dt : 0
  let m = MEM.get(h); if (!m) MEM.set(h, m = newEase())
  m.free = i.live ? m.free + (want - m.free) * Math.min(1, dt / FREE_EASE) : want
  const reduced = !!h.o.reduced
  const g = heroGait(CARRY, i.walk, i.still, i.t, i.seed, m.free, reduced)
  for (let k = 0; k < GAIT_BONES.length; k++) turn(GAIT_BONES[k]!, g[k * 3]!, g[k * 3 + 1]!, g[k * 3 + 2]!)
  return true
}
