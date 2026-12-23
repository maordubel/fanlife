/**
 * LIFE · the player's own walk and stance (owner, 21.12.2026: "ההליכה של הדמות הראשית, יותר אנושית, יותר איטית ועם ביטחון
 * ופאסון. שפת גוף של עבריין קל").
 *
 * The library has no strut (UAL Standard: a casual walk, a formal walk, a jog and a sprint, CC0), so his walk is the casual
 * walk (motion.heroMotion) with a carriage laid over it here, by hand, for the player only (rank 0):
 *   - the hips roll onto each planted leg and turn with the stride; the shoulders turn back against them, loose
 *   - the chest a little out, the chin a touch high, the head kept level over a body that sways (it takes the roll back)
 *   - the arms a little away from the body and swinging wider than the clip's own (the clip's swing, made bigger)
 *   - the weight settles into each step (a small dip of the trunk at every heel strike)
 *   - now and then a look aside, as a man who knows his street looks round it
 *   - standing: the weight on one leg (a cocked hip, changed now and then), the shoulders back, a shrug or a neck roll
 * Not a cartoon gangster and never a threat: every number is small. Reduced motion keeps the posture and only a share of
 * whatever sways (`REDUCED`). Pure numbers and a fixed scratch buffer: nothing is made per frame.
 */
import * as THREE from 'three'

/** the carriage, in radians of the figure's own axes (x forward/down, y to his left, z a tilt; a left bone's +z lifts it) */
export const SWAGGER = {
  /** the hip dropping onto the planted leg, each step */
  hipRoll: 0.05,
  /** the hips' extra turn with the stride (over heroMotion's swagger) */
  hipYaw: 0.035,
  /** the shoulders turned back against the hips */
  counter: 0.06,
  /** the shoulders rising and falling with the step, loose */
  shoulderRoll: 0.045,
  /** the chest held out (walking and standing) */
  chest: 0.045,
  /** the chin a touch high */
  chin: 0.04,
  /** the trunk's dip as the weight goes down into each step */
  settle: 0.022,
  /** the upper arms a little away from the body */
  armOut: 0.085,
  /** how much bigger than the clip's own the arms swing (0.3 = 30 % more) */
  armSwing: 0.32,
  /** the share of the trunk's roll and turn the neck and head take back (the head stays level) */
  headLevel: 0.85,
  /** a look aside now and then (radians of head turn), every `glanceEvery` seconds, for a fifth of it */
  glance: 0.3, glanceEvery: 7.3,
  /** standing: the hip cocked onto one leg, the side changed about every `cockEvery` seconds */
  cock: 0.05, cockEvery: 11,
  /** standing: a shrug of the shoulders every `shrugEvery` seconds, a slow neck roll every `rollEvery` */
  shrug: 0.11, shrugEvery: 13, neckRoll: 0.07, rollEvery: 17,
} as const

/**
 * Where in the stride the casual walk's own pelvis rolls and turns (read from `ual_walk` in clips/ual.glb, in the figure's
 * axes, by tests/life-hero-walk.test.ts): roll ≈ 0.042 · sin(2πφ − π/2), turn ≈ 0.034 · sin(2πφ + 1.335), with φ the
 * stride's phase (human.ts plays the clip at φ × its length). The carriage rolls and turns the hips WITH the clip (more of
 * what the walk already does, never against it); the heel strikes are at φ ≈ 0 (left) and ½ (right).
 */
export const CLIP_PHASE = {roll: -Math.PI / 2, yaw: 1.335} as const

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
 * The carriage for one frame, into `out` (see GAIT_BONES). `ph` the stride's phase (0 … 1, the clip's), `walk` how much he
 * is walking (0 … 1: a jog keeps only the posture and some of the arms), `still` how much he is standing, `t` the clock,
 * `seed` his own offset, `free` how much of him is his own (a gesture, a line or a look somewhere takes the glance and the
 * idle tics: 0 … 1), `reduced` the player's reduced-motion setting.
 */
export function heroGait(out: Float32Array, ph: number, walk: number, still: number, t: number, seed: number, free: number, reduced: boolean): Float32Array {
  const G = SWAGGER, sway = reduced ? REDUCED : 1, w = Math.min(1, Math.max(0, walk)), st = Math.min(1, Math.max(0, still)), on = Math.min(1, w + st)
  const a = ph * TAU
  // the hips roll and turn with the clip's own pelvis (CLIP_PHASE), only further
  const rs = Math.sin(a + CLIP_PHASE.roll), ys = Math.sin(a + CLIP_PHASE.yaw)
  const roll = rs * G.hipRoll * w * sway
  const yaw = ys * G.hipYaw * w * sway
  // the weight settles: a small dip at each heel strike (0 and ½ of the stride)
  const settle = Math.pow(Math.max(0, Math.cos(2 * a)), 3) * G.settle * w * sway
  // standing: the weight on one leg, changed now and then (held most of the time, never a pendulum)
  const cockSide = Math.tanh(3 * Math.sin(TAU * t / (G.cockEvery * 2) + seed)), cock = cockSide * G.cock * st * sway
  const shrug = beat(t, G.shrugEvery, 0.14, seed * 0.37) * G.shrug * st * free * sway
  const nr = beat(t, G.rollEvery, 0.22, seed * 0.61 + 0.5) * st * free, nrA = nr * TAU * 1.0
  const neckRoll = nr * G.neckRoll * sway
  // a look round his street now and then, to one side and then the other
  const n = Math.floor(t / G.glanceEvery + seed * 0.13), look = beat(t, G.glanceEvery, 0.2, seed * 0.13) * (n % 2 === 0 ? 1 : -1) * G.glance * free * on * sway
  const chest = G.chest * on, chin = G.chin * on
  const counter = -yaw - ys * G.counter * w * sway
  out.fill(0)
  // spine_01: the hips' roll and turn, the settle, the cocked hip
  out[S1] = settle; out[S1 + 1] = yaw; out[S1 + 2] = roll + cock
  // spine_02 / 03: the chest out, the trunk's roll taken back half, the shoulders turned against the hips
  out[S2] = -chest * 0.55; out[S2 + 2] = -(roll + cock) * 0.5
  out[S3] = -chest * 0.45; out[S3 + 1] = counter; out[S3 + 2] = -(roll + cock) * 0.25
  // the neck and head: level over the sway (what is left of the trunk's roll and turn is taken back), chin up, the glance
  const trunkRoll = (roll + cock) * 0.25, trunkYaw = yaw + counter
  out[NECK] = -chin * 0.4 + settle * -0.5 + Math.sin(nrA) * neckRoll * 0.6; out[NECK + 1] = -trunkYaw * G.headLevel * 0.5 + look * 0.45; out[NECK + 2] = -trunkRoll * G.headLevel * 0.5 + Math.cos(nrA) * neckRoll * (nr > 0.02 ? 1 : 0)
  out[HEAD] = -chin * 0.6; out[HEAD + 1] = -trunkYaw * G.headLevel * 0.5 + look * 0.55; out[HEAD + 2] = -trunkRoll * G.headLevel * 0.5
  // the shoulders: loose, rising and falling against the step; a shrug when standing
  const sr = rs * G.shoulderRoll * w * sway
  out[CL + 2] = Math.max(0, sr) + shrug; out[CR + 2] = -(Math.max(0, -sr) + shrug)
  // the arms a little away from the body (more walking than standing)
  const out_ = G.armOut * (0.45 + 0.55 * w) * on
  out[AL + 2] = out_; out[AR + 2] = -out_
  return out
}

/** the running mean of each upper arm's turn (what the swing goes round), and how much of him is his own, eased */
export type SwingMem = {l: THREE.Quaternion; r: THREE.Quaternion; ready: boolean; free: number}
export const newSwing = (): SwingMem => ({l: new THREE.Quaternion(), r: new THREE.Quaternion(), ready: false, free: 1})
/** how long `free` takes to ease between his own and busy (seconds): no snap of the head's glance or of the arms */
export const FREE_EASE = 0.2
const tq = new THREE.Quaternion()
/** how long the mean takes to follow (seconds): longer than one stride, so the swing goes round it */
export const SWING_LAG = 1.2

/**
 * The arms swing wider than the clip's own: each upper arm is pushed further from the running mean of its own turn, by
 * `gain` (0 = the clip, 0.32 = a third more). Direction-free: whichever way the clip swings, it swings that way further.
 */
export function swingArms(l: THREE.Object3D | undefined, r: THREE.Object3D | undefined, mem: SwingMem, gain: number, dt: number): void {
  if (!l || !r) return
  if (!mem.ready) { mem.l.copy(l.quaternion); mem.r.copy(r.quaternion); mem.ready = true; return }
  const k = 1 - Math.exp(-Math.max(0, dt) / SWING_LAG)
  mem.l.slerp(l.quaternion, k); mem.r.slerp(r.quaternion, k)
  if (gain <= 0.001) return
  l.quaternion.copy(tq.copy(mem.l).slerp(l.quaternion, 1 + gain))
  r.quaternion.copy(tq.copy(mem.r).slerp(r.quaternion, 1 + gain))
}

/**
 * The stand-in's take (figure.ts, the code-built body that stands in until the skinned one is here, and on the lightest
 * picture): the same carriage in a few numbers over its captured stride.
 */
export type StandInStrut = {swing: number; roll: number; chest: number; chin: number; counter: number; armOut: number; cock: number}
export function standInStrut(out: StandInStrut, ph: number, walk: number, still: number, t: number, seed: number, reduced: boolean): StandInStrut {
  const G = SWAGGER, sway = reduced ? REDUCED : 1, w = Math.min(1, Math.max(0, walk)), st = Math.min(1, Math.max(0, still)), on = Math.min(1, w + st)
  out.swing = 1 + G.armSwing * w * sway
  out.roll = 1 + 0.6 * w * sway
  out.chest = -G.chest * on
  out.chin = -G.chin * on
  out.counter = -Math.sin(ph * TAU + CLIP_PHASE.yaw) * G.counter * w * sway
  out.armOut = G.armOut * (0.45 + 0.55 * w) * on
  out.cock = Math.tanh(3 * Math.sin(TAU * t / (G.cockEvery * 2) + seed)) * G.cock * st * sway
  return out
}

/**
 * Where a body is between its walk and its run at a pace, and how far one turn of its stride carries it (human.ts plays
 * the stride by the ground covered, not the clock). `wLen`/`rLen` a walk's and a run's stride in the body's metres (after
 * its own stride share), `wDur`/`rDur` their loops, `sc` the body's scale. `cycle` is the ground of one turn: when it is
 * more than the clip's own stride (`len`) the planted foot slides by the difference (`skate`, a share of the ground).
 */
/** the share of the run's stride in a brisk walk */
export const BRISK_REACH = 0.12
export type GaitBand = {nat: number; natR: number; moving: number; run: number; len: number; cycle: number; skate: number}
export const newBand = (): GaitBand => ({nat: 0, natR: 0, moving: 0, run: 0, len: 0, cycle: 0, skate: 0})
export function gaitBand(out: GaitBand, sp: number, wLen: number, wDur: number, rLen: number, rDur: number, sc: number): GaitBand {
  const nat = wLen * sc / wDur, natR = rLen * sc / rDur
  // a brisk walk is a longer stride before it is a quicker one: a tenth of the run's reach goes into it, and the feet stay
  // planted. The run itself begins where nobody walks any more (a boy's brisk walk is 2.5 times his stroll)
  const jog = sm(nat * 2.7, Math.max(nat * 3.4, natR * 0.8), sp), run = BRISK_REACH * sm(nat * 1.1, nat * 1.8, sp) + (1 - BRISK_REACH) * jog
  const len = (wLen + (rLen - wLen) * run) * sc, natNow = nat + (natR - nat) * run
  out.nat = nat; out.natR = natR; out.moving = sm(0.08, 0.5, sp / nat); out.run = run; out.len = len
  out.cycle = len * Math.min(1.05 + 0.25 * jog, Math.max(0.7, sp / natNow)) // (walking, the steps come quicker; only a run may slide)
  out.skate = Math.abs(out.cycle - len) / out.cycle
  return out
}

/** what `heroCarriage` reads each frame (one object, filled by the caller) */
export type CarriageIn = {ph: number; walk: number; still: number; t: number; seed: number; dt: number; live: boolean
  /** a gesture, a line, a look somewhere: only the posture is his */ busy: boolean
  /** on his feet with his body his own (not seated, kneeling, riding, carrying or cheering) */ on: boolean}
/** a body the carriage can be laid on: its options and its bones */
export type Carrier = {o: {hero?: boolean; reduced?: boolean}; b: Record<string, THREE.Object3D | undefined>}
const MEM = new WeakMap<object, SwingMem>(), CARRY = newGait()
/** does this body walk the player's walk? Only the playable hero (`hero: true`, set by the stage), never anybody else of
 *  rank 0 (the films' Dad is rank 0 too) */
export const carriesHeroGait = (o: Carrier['o']): boolean => o.hero === true
/** a new body (strip/build, a look swapped in): the arm swing and the ease start again from it */
export const forgetCarriage = (h: object): void => { MEM.delete(h) }

/**
 * The player's carriage for one frame: the wider arm swing over the clip, then the turns of `heroGait` through `turn`
 * (human.ts's own bone turn). Nothing for anybody but the hero, or when he is not on his feet. Returns whether it was laid.
 */
export function heroCarriage(h: Carrier, i: CarriageIn, turn: (bone: string, x: number, y: number, z: number) => void): boolean {
  if (!carriesHeroGait(h.o) || !i.on) return false
  let m = MEM.get(h); if (!m) MEM.set(h, m = newSwing())
  const want = i.busy ? 0 : 1, dt = i.live ? i.dt : 0
  m.free = i.live ? m.free + (want - m.free) * Math.min(1, dt / FREE_EASE) : want
  const reduced = !!h.o.reduced
  swingArms(h.b.upperarm_l, h.b.upperarm_r, m, i.live ? SWAGGER.armSwing * i.walk * m.free * (reduced ? REDUCED : 1) : 0, dt)
  const g = heroGait(CARRY, i.ph, i.walk, i.still, i.t, i.seed, m.free, reduced)
  for (let k = 0; k < GAIT_BONES.length; k++) turn(GAIT_BONES[k]!, g[k * 3]!, g[k * 3 + 1]!, g[k * 3 + 2]!)
  return true
}
