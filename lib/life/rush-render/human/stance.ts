/**
 * LIFE · feet that stand. Every standing clip was authored with the legs' "out" turned in: his feet came together under him
 * (measured 24.12.2026: the left ankle 5 cm left of the middle, the right 13, where his hips are 11 each), and they slid with
 * his sway and spun under him like a turntable when he turned.
 *
 * Standing, a foot is a place on the ground. It stays there while his weight moves over it, and when he has turned or been
 * moved too far from it he takes a step, one foot at a time, as a person does. The knee follows the foot. Walking, the clip
 * has the legs again.
 */
import * as THREE from 'three'
import {SIDES, signOf, type Anatomy, type Side, type V3} from './anatomy'
import {layLeg, readRig, type Rig} from './rig'

/** a foot leaves its place when he is this far from where it should be: metres of a 1.75 m body, radians of turn */
export const STEP = {drift: 0.13, turn: 0.42, seconds: 0.34, lift: 0.045, snap: 0.75} as const
type Foot = {x: number; z: number; yaw: number; /** the step he is in: from where, and how far through it (1: standing) */ fx: number; fz: number; fyaw: number; s: number}
export type Stance = {w: number; set: boolean; l: Foot; r: Foot; /** his own way: how wide, how far one foot leads, how far they turn out */ wide: number; lead: number; out: number
  /** the hips as the clip had them, and as they were left */ hip: V3; hipSet: V3}
const foot = (): Foot => ({x: 0, z: 0, yaw: 0, fx: 0, fz: 0, fyaw: 0, s: 1})
export function newStance(seed: number, hero = false): Stance {
  const f = (k: number) => { const x = Math.sin(seed * k + k) * 43758.5; return x - Math.floor(x) }
  return {w: 0, set: false, l: foot(), r: foot(), wide: 1.04 + f(1.7) * 0.26 + (hero ? 0.08 : 0), lead: (f(2.9) - 0.5) * 0.09, out: 0.1 + f(4.1) * 0.13, hip: new THREE.Vector3(), hipSet: new THREE.Vector3(NaN)}
}
const p = new THREE.Vector3(), pole = new THREE.Vector3(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), inv = new THREE.Matrix4()
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), sm = (x: number) => x * x * (3 - 2 * x)
/** where a foot belongs on his body, metres of the body's own space (the ankle), and its turn */
export function homeOf(A: Anatomy, S: Stance, s: Side, out: V3): number {
  const d = signOf(s); out.set(d * A.hipX * S.wide * (A.skirt ? 0.86 : 1), A.p['foot_' + s]!.y, -0.03 * A.k + d * S.lead * A.k); return d * S.out
}
/**
 * The clips hold the hips of a longer-legged body a centimetre or two too high for this one's legs to reach the ground from
 * (measured: the boy's soles 1.5 cm in the air): the hips come down to where both feet are down.
 */
function sink(r: Rig, S: Stance, share: number): void {
  const J = r.j.pelvis.b, A = r.A; if (S.hipSet.equals(J.position)) J.position.copy(S.hip); // (a clip that did not move them this frame left ours)
  S.hip.copy(J.position); readRig(r); let low = 0
  for (const s of SIDES) { const H = r.j[('thigh_' + s) as 'thigh_l'].p, T = A.p['thigh_' + s]!, C = A.p['calf_' + s]!, G = A.p['foot_' + s]!, t = at_[s], leg = (T.distanceTo(C) + C.distanceTo(G)) * 0.993, flat = Math.hypot(H.x - t.x, H.z - t.z)
    low = Math.max(low, H.y - t.y - Math.sqrt(Math.max(0, leg * leg - flat * flat))) }
  if (low > 0) { J.position.add(down.set(0, -Math.min(low, 0.07 * A.k) * share, 0).applyQuaternion(turned.copy(r.baseq).invert())); readRig(r) }
  S.hipSet.copy(J.position)
}
const at_: Record<Side, V3> = {l: new THREE.Vector3(), r: new THREE.Vector3()}, down = new THREE.Vector3(), turned = new THREE.Quaternion()
/** a body held still (a baked supporter): both feet at home */
export function standStill(r: Rig, S: Stance): void { for (const s of SIDES) homeOf(r.A, S, s, at_[s]); sink(r, S, 1); for (const s of SIDES) { const yaw = homeOf(r.A, S, s, p); lay(r, s, p, yaw, 0) } }
function lay(r: Rig, s: Side, at: V3, yaw: number, pitch: number): void {
  qy.setFromAxisAngle(UP, yaw); q.copy(qy); if (pitch) q.multiply(new_.setFromAxisAngle(X, pitch)); q.multiply(r.A.q['foot_' + s]!)
  layLeg(r, s, at, pole.set(Math.sin(yaw) * 0.9 + signOf(s) * 0.05, 0, Math.cos(yaw)), q)
}
const new_ = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0)

/**
 * One frame of standing. `on` 0 … 1 how much he stands (not walking, sitting, kneeling, riding or kicking); `root` his figure
 * (its place under its parent, so a man on a moving bus does not shuffle). Returns whether the legs were laid.
 */
export function stand(r: Rig, S: Stance, root: THREE.Object3D, on: number, dt: number, live: boolean): boolean {
  S.w += (on - S.w) * (live ? Math.min(1, dt * (on < S.w ? 9 : 6)) : 1); if (on === 0 && S.w < 0.02) S.w = 0
  if (S.w < 0.01) { S.set = false; return false }
  const A = r.A, sc = root.scale.x || 1, ry = root.rotation.y, c = Math.cos(ry), n = Math.sin(ry)
  // his figure's place, on the flat: body space → under the parent
  const outX = (x: number, z: number) => root.position.x + (x * c + z * n) * sc, outZ = (x: number, z: number) => root.position.z + (-x * n + z * c) * sc
  if (!S.set) { S.set = true
    for (const s of SIDES) { const F = S[s], yaw = homeOf(A, S, s, p)
      // the picture opens on people already standing; one who has just stopped has his feet where his last step left them
      if (live) { const J = r.j[('foot_' + s) as 'foot_l']; p.x = J.p.x; p.z = J.p.z }
      F.x = outX(p.x, p.z); F.z = outZ(p.x, p.z); F.yaw = ry + yaw; F.s = 1 } }
  // whose foot is furthest from where it belongs steps first; the other waits for it to land
  let worst: Side | null = null, far = 1
  const busy = S.l.s < 1 || S.r.s < 1
  for (const s of SIDES) { const F = S[s], yaw = homeOf(A, S, s, p), hx = outX(p.x, p.z), hz = outZ(p.x, p.z), d = Math.hypot(hx - F.x, hz - F.z) / (A.k * sc), a = Math.abs(wrap(ry + yaw - F.yaw))
    if (d > STEP.snap || !live) { F.x = hx; F.z = hz; F.yaw = ry + yaw; F.s = 1; continue }
    if (F.s < 1) { // the step goes to where the foot belongs NOW: he may still be turning
      F.s = Math.min(1, F.s + dt / STEP.seconds); const e = sm(F.s); F.x = F.fx + (hx - F.fx) * e; F.z = F.fz + (hz - F.fz) * e; F.yaw = F.fyaw + wrap(ry + yaw - F.fyaw) * e; continue }
    const m = Math.max(d / STEP.drift, a / STEP.turn); if (m > far) { far = m; worst = s } }
  if (worst && !busy && live) { const F = S[worst]; F.fx = F.x; F.fz = F.z; F.fyaw = F.yaw; F.s = 1e-4 }
  // under the figure again, and onto the legs: the clip's own legs give way by `w`
  inv.makeRotationY(-ry)
  const lift = (F: Foot) => F.s < 1 ? Math.sin(F.s * Math.PI) : 0
  for (const s of SIDES) { const F = S[s]; at_[s].set((F.x - root.position.x) / sc, 0, (F.z - root.position.z) / sc).applyMatrix4(inv); at_[s].y = A.p['foot_' + s]!.y + lift(F) * STEP.lift * A.k }
  sink(r, S, sm(S.w))
  for (const s of SIDES) { const F = S[s], T = ('thigh_' + s) as 'thigh_l', C = ('calf_' + s) as 'calf_l', G = ('foot_' + s) as 'foot_l', up = lift(F); p.copy(at_[s])
    if (S.w > 0.995) { lay(r, s, p, wrap(F.yaw - ry), up * 0.22); continue }
    const t0 = keep[0]!.copy(r.j[T].b.quaternion), c0 = keep[1]!.copy(r.j[C].b.quaternion), f0 = keep[2]!.copy(r.j[G].b.quaternion), k = sm(S.w)
    lay(r, s, p, wrap(F.yaw - ry), up * 0.22)
    r.j[T].b.quaternion.copy(t0.slerp(r.j[T].b.quaternion, k)); r.j[C].b.quaternion.copy(c0.slerp(r.j[C].b.quaternion, k)); r.j[G].b.quaternion.copy(f0.slerp(r.j[G].b.quaternion, k)) }
  if (S.w <= 0.995) readRig(r)
  return true
}
/** a seated body's soles on the floor in front of the seat: one sitting clip serves every length of leg (the grandfather's were 4 cm in it) */
export function seatFeet(r: Rig, share: number): void {
  for (const s of SIDES) { const J = r.j[('foot_' + s) as 'foot_l'], K = r.j[('calf_' + s) as 'calf_l'], T = r.j[('thigh_' + s) as 'thigh_l'], off = r.A.p['foot_' + s]!.y - J.p.y; if (Math.abs(off) < 0.002 || Math.abs(off) > 0.09 * r.A.k) continue
    p.copy(J.p); p.y += off * share; layLeg(r, s, p, pole.subVectors(K.p, T.p), qy.copy(J.q)) }
}
const keep = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()]
