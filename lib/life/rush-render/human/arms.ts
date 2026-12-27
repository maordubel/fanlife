/**
 * LIFE · the arms of one person, every frame, after the clips and the turns of his back: his pose or gesture (holds.ts) or a
 * point in the world he reaches for, laid as whole arms (rig.ts); then what no arm may do, whoever moved it: go into his own
 * trunk or thighs, or into his other hand. Then the fingers. A change from one pose to the next is taken up over a quarter of
 * a second (the last arm's difference fades), never in one frame.
 */
import * as THREE from 'three'
import {outOfTrunk, SIDES, signOf, type Side, type V3} from './anatomy'
import {ease, handsOf, layFingers, SHAPES, type Shape} from './fingers'
import type {Aim, Hold} from './holds'
import {dirToPose, handTurn, layArm, limit, readJoint, readRig, toBind, toPose, twistAbout, type JointName, type Rig} from './rig'

/** seconds a pose takes to become another (the owner's motion skill: 0.12 to 0.25) */
export const CROSS = 0.24
type Arm = {key: string; w: number; /** the pose he is in or leaving, on his body */ at: V3; pole: V3; q: THREE.Quaternion; hand: boolean; touch: boolean; palm: boolean; grasp: number; shape: Shape
  /** the bones as they were left, and what still separates them from where the new pose has them */ last: THREE.Quaternion[]; off: THREE.Quaternion[]; left: number; seen: boolean}
export type Arms = Record<Side, Arm>
const quats = () => [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()]
const arm = (): Arm => ({key: '', w: 0, at: new THREE.Vector3(), pole: new THREE.Vector3(), q: new THREE.Quaternion(), hand: false, touch: false, palm: false, grasp: 0, shape: SHAPES.rest, last: quats(), off: quats(), left: 0, seen: false})
export const newArms = (): Arms => ({l: arm(), r: arm()})
const BONES: Record<Side, readonly [JointName, JointName, JointName]> = {l: ['upperarm_l', 'lowerarm_l', 'hand_l'], r: ['upperarm_r', 'lowerarm_r', 'hand_r']}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), clip = quats()
const POLE = new THREE.Vector3(), UPRIGHT = new THREE.Vector3(), WRIST_AT = new THREE.Vector3(), MISS = new THREE.Vector3()
/** where an elbow falls when nobody says: under the arm, a little out and behind him; a hand high over his head opens it outward */
export function easyPole(r: Rig, s: Side, to: V3, out: V3): V3 {
  const d = signOf(s); v1.subVectors(to, r.j[('upperarm_' + s) as 'upperarm_l'].p).normalize(); const high = Math.max(0, v1.y)
  out.set(d * (0.35 + 0.65 * high), -1 + 0.5 * high, -0.42 + 0.5 * high)
  // an elbow falls to the ground, not along his back: bent over his work, half of it is the world's own down (on a man leaning
  // over a pipe it stood over his shoulder, 25.12.2026)
  return dirToPose(r, UPRIGHT.copy(out), 0.3) && out.lerp(UPRIGHT, 0.45).normalize()
}
/** an arm of a pose: from the body it was written on to the body as it stands */
export function takeAim(r: Rig, a: Arm, key: string, from: Aim): void {
  a.key = key; a.touch = from.touch; a.shape = from.shape; a.hand = true
  toPose(r, a.at.copy(from.at)); dirToPose(r, a.pole.copy(from.pole), from.share); dirToPose(r, v2.copy(from.f), from.share); dirToPose(r, v3.copy(from.p), from.share)
}
const sm = (x: number) => x * x * (3 - 2 * x)

export type ArmWant = {key: string; /** 0 … 1 how much of it he is in */ w: number; aim: Aim | null; /** a point of the body's space he reaches for */ at: V3 | null; /** the elbow and the hand of such a point, when they are known */ pole: V3 | null; turn: THREE.Quaternion | null; hang: number; shape: Shape
  /** `at` is where the thing is, so the middle of his palm goes there, not his wrist (an act's; 25.12.2026: with the wrist on it every held thing hung a hand's length off his fingers) */ palm?: boolean
  /** and how closed the hand is round it (0 … 1): a thing in a fist lies in the hollow under the fingers, not through the bones of the hand */ grasp?: number
  /** the hand straight on its forearm, whatever the clip bent it to (0 … 1) */ straight: number
  /** an arm that hangs turns its palm to the thigh (0 … 1) */ easy: number}
/**
 * One frame of an arm. `want.key` is empty when the clip has it; an arm on its way back keeps the last pose under its fading
 * weight. `slow` 0 … 1: this frame's share of the way.
 */
export function layOne(r: Rig, A: Arms, s: Side, want: ArmWant, dt: number, live: boolean): void {
  const a = A[s], B = BONES[s], bones = [r.j[B[0]].b, r.j[B[1]].b, r.j[B[2]].b] as const
  for (let i = 0; i < 3; i++) clip[i]!.copy(bones[i]!.quaternion)
  const jump = live && want.key !== '' && a.key !== '' && want.key !== a.key && a.w > 0.05
  if (want.key) {
    if (want.aim) { a.palm = false; takeAim(r, a, want.key, want.aim); handTurn(a.q, r.A, s, v2, v3) }
    else if (want.at) { a.key = want.key; a.at.copy(want.at); a.palm = !!want.palm; a.grasp = want.grasp ?? 0; a.hand = !!want.turn; if (want.turn) a.q.copy(want.turn); a.touch = false; if (want.pole) a.pole.copy(want.pole); else easyPole(r, s, a.at, a.pole); if (want.hang > 0) a.pole.lerp(POLE.set(signOf(s) * 0.12, -1, 0), want.hang) }
  }
  a.shape = want.shape
  a.w += ((want.key ? want.w : 0) - a.w) * (live ? Math.min(1, dt * 7) : 1); if (!want.key && a.w < 0.01) { a.w = 0; a.key = '' }
  // a raised arm takes its shoulder up with it
  const U = r.j[B[0]], C = ('clavicle_' + s) as JointName
  if (a.w > 0.01) { v1.subVectors(a.at, U.p).normalize(); const k = Math.max(0, Math.min(1, (v1.y + 0.05) / 0.95)) * a.w; if (k > 0.01) { r.j[C].b.quaternion.premultiply(q1.copy(r.j[C].up!.q).invert().multiply(q2.setFromAxisAngle(v2.set(0, 0, signOf(s)), k * 0.36)).multiply(r.j[C].up!.q)); readJoint(r, C); for (const n of B) readJoint(r, n) } }
  if (want.straight > 0.01) straighten(r, s, want.straight)
  if (want.easy > 0.01) hangEasy(r, s, want.easy)
  if (a.w > 0.01) {
    for (let i = 0; i < 3; i++) clip[i]!.copy(bones[i]!.quaternion)
    layArm(r, s, a.at, a.pole, a.hand ? a.q : null, 0.35)
    // where the hand's own length has put his palm, taken off the way his wrist goes
    if (a.palm) { WRIST_AT.copy(a.at); for (let i = 0; i < 3; i++) { WRIST_AT.add(MISS.subVectors(a.at, palmOf(r, s, MISS, 0.85 + 0.07 * a.grasp, 0.34 * a.grasp))); layArm(r, s, WRIST_AT, a.pole, a.hand ? a.q : null, 0.35) } }
    if (a.w < 0.995) { const k = sm(a.w); for (let i = 0; i < 3; i++) bones[i]!.quaternion.copy(q1.copy(clip[i]!).slerp(bones[i]!.quaternion, k)); for (const n of B) readJoint(r, n) }
  }
  // one pose straight into the next: what separates them fades
  if (jump) { a.left = 1; for (let i = 0; i < 3; i++) a.off[i]!.copy(a.last[i]!).multiply(q1.copy(bones[i]!.quaternion).invert()) }
  if (a.left > 0) { a.left = Math.max(0, a.left - dt / CROSS); const k = sm(a.left); if (k > 0) { for (let i = 0; i < 3; i++) bones[i]!.quaternion.premultiply(q1.identity().slerp(a.off[i]!, k)); for (const n of B) readJoint(r, n) } }
}
/** the wrist a clip bent further than a wrist goes, brought back; `k` 1: the hand straight on the forearm */
function straighten(r: Rig, s: Side, k: number): void {
  const [, F, H] = BONES[s]; const J = r.j[H]
  q1.copy(r.j[F].q).multiply(q2.copy(r.A.q[F]!).invert()).multiply(r.A.q[H]!) // the hand as it is built on this forearm
  q2.copy(q1).invert().premultiply(J.q) // what the clip added
  v1.subVectors(J.p, r.j[F].p).normalize(); const t = twistAbout(q2, v1); q2.multiply(clip[2]!.setFromAxisAngle(v1, -t)) // the bend without the roll
  if (limit(q2, 0.75 * (1 - k)) || k > 0) { q2.multiply(clip[2]!.setFromAxisAngle(v1, t)).multiply(q1); J.b.quaternion.copy(r.j[F].q).invert().multiply(q2); readJoint(r, H) }
}

/** an arm that hangs turns its palm to the thigh and a little back; the clips hang it with the back of the hand to the front, as an ape
 *  does. The less it hangs (a runner's, a talker's), the less of it. */
function hangEasy(r: Rig, s: Side, k: number): void {
  const [, F, H] = BONES[s], d = signOf(s); v1.subVectors(r.j[H].p, r.j[F].p).normalize(); const down = Math.max(0, Math.min(1, (-v1.y - 0.7) / 0.22)) * k; if (down < 0.01) return
  v2.copy(r.A.palm[s]).applyQuaternion(q1.copy(r.j[H].q).multiply(q2.copy(r.A.q[H]!).invert())); v2.addScaledVector(v1, -v2.dot(v1)).normalize()
  dirToPose(r, v3.set(-d, 0, -0.42), 0.6); v3.addScaledVector(v1, -v3.dot(v1)).normalize()
  const a = Math.atan2(v4.crossVectors(v2, v3).dot(v1), v2.dot(v3)) * down; if (Math.abs(a) < 0.02) return
  q1.copy(r.j[H].q).premultiply(clip[2]!.setFromAxisAngle(v1, a)); q2.copy(r.j[F].q).premultiply(clip[2]!.setFromAxisAngle(v1, a * 0.55))
  r.j[F].b.quaternion.copy(r.j[F].up!.q).invert().multiply(q2); readJoint(r, F); r.j[H].b.quaternion.copy(r.j[F].q).invert().multiply(q1); readJoint(r, H)
}

/** fists over his head, never on it: where the clip throws them, wider and higher. False while the arm is still on its way up. */
export function cheerAim(r: Rig, s: Side, out: V3): boolean {
  const w = r.j[BONES[s][2]].p, H = r.j.head.p, k = r.A.k, d = signOf(s); if (w.y < H.y - 0.1 * k) return false
  out.copy(w); out.x += d * 0.11 * k; out.y += 0.05 * k
  const min = 0.2 * k + Math.max(0, H.y + 0.12 * k - out.y) * 0.4; if ((out.x - H.x) * d < min) out.x = H.x + d * min
  return true
}

/** the balls a hand and its forearm are, metres of a 1.75 m body */
const R = {wrist: 0.034, palm: 0.036, tips: 0.024, fore: 0.044, elbow: 0.05} as const
const push = new THREE.Vector3(), knuckle = new THREE.Vector3()
/** how far a ball at `p` (posed) has to move to be out of his trunk and thighs; into `out` */
function clear(r: Rig, p: V3, rad: number, out: V3): number {
  v3.copy(p); toBind(r, v3); v4.copy(v3); let far = outOfTrunk(r.A, v4, rad)
  if (far > 0) { toPose(r, v4); out.subVectors(v4, p) } else out.set(0, 0, 0)
  for (const s of SIDES) { const H = r.j[('thigh_' + s) as 'thigh_l'].p, K = r.j[('calf_' + s) as 'calf_l'].p
    v3.subVectors(K, H); const n = v3.lengthSq(), t = Math.max(0, Math.min(1.05, v4.copy(p).add(out).sub(H).dot(v3) / n)); v4.sub(v3.multiplyScalar(t)); const d = v4.length(), need = r.A.thigh + (r.A.knee - r.A.thigh) * t + rad
    if (t > 0.04 && d < need && d > 1e-4) { v4.multiplyScalar((need - d) / d); out.add(v4); far += need - d } }
  return far
}
/** the middle of the palm, posed */
export function palmOf(r: Rig, s: Side, out: V3, along = 0.85, /** how far under the palm, in hands: the hollow of a fist (human.ts, humanGrip) */ under = 0): V3 {
  const J = r.j[BONES[s][2]]; v3.copy(r.A.point[s]).multiplyScalar(r.A.hand * along).addScaledVector(r.A.palm[s], r.A.hand * under).applyQuaternion(q2.copy(J.q).multiply(q1.copy(r.A.q['hand_' + s]!).invert())); return out.copy(J.p).add(v3)
}
/** an arm brought out of his body: the least move that does it, the elbow kept where the pose had it */
export function guardArm(r: Rig, s: Side, pad = 0): number {
  const [U, F, H] = BONES[s], k = r.A.k; let total = 0
  for (let it = 0; it < 3; it++) {
    const e = r.j[F].p, w = r.j[H].p; push.set(0, 0, 0); let far = 0
    const take = (p: V3, rad: number, share: number) => { const d = clear(r, p, rad * k + pad, v2); if (d > 0) { for (const c of ['x', 'y', 'z'] as const) if (Math.abs(v2[c] * share) > Math.abs(push[c])) push[c] = v2[c] * share; far = Math.max(far, d) } }
    take(w, R.wrist, 1); take(palmOf(r, s, knuckle), R.palm, 1); take(palmOf(r, s, knuckle, 1.5), R.tips, 0.9); take(knuckle.copy(e).lerp(w, 0.5), R.fore, 1.3)
    const de = clear(r, e, R.elbow * k + pad, v2); POLE.subVectors(e, r.j[U].p); if (de > 0) { POLE.addScaledVector(v2, 1.4); far = Math.max(far, de) }
    if (far < 0.002) break
    total += far
    // the hand keeps the turn it has; the arm is laid again to the point beside him
    q2.copy(r.j[H].q); const keepQ = guardQ.copy(q2); layArm(r, s, knuckle.copy(w).add(push), POLE, keepQ)
  }
  return total
}
const guardQ = new THREE.Quaternion()
/** two hands of two different errands are not in one place: each gives way by half */
export function partHands(r: Rig): boolean {
  palmOf(r, 'l', v1); palmOf(r, 'r', v2); const need = 0.082 * r.A.k, d = v1.distanceTo(v2); if (d >= need) return false
  push.subVectors(v1, v2); if (push.lengthSq() < 1e-8) push.set(1, 0, 0); push.normalize().multiplyScalar((need - d) / 2)
  for (const s of SIDES) { const J = r.j[BONES[s][2]], U = r.j[BONES[s][0]], E = r.j[BONES[s][1]]; layArm(r, s, knuckle.copy(J.p).addScaledVector(push, signOf(s)), POLE.subVectors(E.p, U.p), guardQ.copy(J.q)) }
  return true
}
/** how fast a shoulder, an elbow and a wrist turn at most, radians a second: whatever two poses meet, the arm takes the way between them */
export const PACE = [8, 10, 14] as const
/** the last word on the arms: no joint turns faster than a joint turns, and the bones as this frame leaves them are what the next starts from */
export function remember(r: Rig, A: Arms, dt = 0, live = false): void {
  for (const s of SIDES) { let held = false
    for (let i = 0; i < 3; i++) { const q = r.j[BONES[s][i]!].b.quaternion, was = A[s].last[i]!
      if (live && A[s].seen && dt < 0.1) { const a = was.angleTo(q), max = PACE[i]! * dt; if (a > max) { q.copy(q1.copy(was).slerp(q, max / a)); held = true } }
      was.copy(q) }
    if (held) for (const n of BONES[s]) readJoint(r, n)
    A[s].seen = true }
}
export function fingers(r: Rig, A: Arms, rate: number, life: (s: Side) => number): void { const h = r.hands; if (!h) return; for (const s of SIDES) { ease(h, s, A[s].shape, rate); layFingers(h, r.A, s, life(s)) } }
export {handsOf, readRig}
export type {Hold}
