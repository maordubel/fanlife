/**
 * LIFE · a posed skeleton read and written in the body's own space, without a matrix: the arms and legs are put where they
 * belong after the clips (armPose.ts, stance.ts). A limb is solved whole: where its end goes, which way its middle joint
 * points (its pole), and how the hand lies there (the way it points and the way the palm faces). The upper bone takes most of
 * its own twist and the forearm half of the hand's, as an arm does, and a wrist never goes further than a wrist goes.
 * Nothing is made per frame.
 */
import * as THREE from 'three'
import {SIDES, signOf, type Anatomy, type Side, type V3} from './anatomy'
import type {Hands} from './fingers'

const CHAIN = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'] as const
export type JointName = typeof CHAIN[number]
type Joint = {b: THREE.Object3D; up: Joint | null; p: V3; q: THREE.Quaternion}
export type Rig = {A: Anatomy; model: THREE.Object3D; j: Record<JointName, Joint>; /** what stands between the model and his pelvis */ base: THREE.Object3D[]; basep: V3; baseq: THREE.Quaternion; hands: Hands | null}

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), q4 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4()
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3()

/** the joints of a model built on the kit's skeleton; null when one is missing */
export function rigOf(model: THREE.Object3D, A: Anatomy): Rig | null {
  const by: Record<string, THREE.Object3D> = {}; model.traverse(o => { if ((o as THREE.Bone).isBone) by[o.name] ??= o })
  const j = {} as Rig['j']
  for (const n of CHAIN) { const b = by[n]; if (!b) return null; j[n] = {b, up: null, p: new THREE.Vector3(), q: new THREE.Quaternion()} }
  for (const n of CHAIN) { const up = CHAIN.find(c => j[c].b === j[n].b.parent); if (up) j[n].up = j[up]; else if (n !== 'pelvis') return null }
  const base: THREE.Object3D[] = []; for (let o = j.pelvis.b.parent; o && o !== model; o = o.parent) base.unshift(o)
  return {A, model, j, base, basep: new THREE.Vector3(), baseq: new THREE.Quaternion(), hands: null}
}
/** where a joint stands and how it is turned, from its parent's */
export function readJoint(r: Rig, n: JointName): void {
  const J = r.j[n], P = J.up ? J.up.p : r.basep, Q = J.up ? J.up.q : r.baseq
  J.p.copy(J.b.position).applyQuaternion(Q).add(P); J.q.copy(Q).multiply(J.b.quaternion)
}
/** the whole skeleton as the clips left it */
export function readRig(r: Rig): void {
  r.basep.set(0, 0, 0); r.baseq.identity()
  for (const o of r.base) { r.basep.add(v1.copy(o.position).applyQuaternion(r.baseq)); r.baseq.multiply(o.quaternion) }
  for (const n of CHAIN) readJoint(r, n)
}
/** a bone turned to `q` (body space), under its parent as it is now */
export function setJoint(r: Rig, n: JointName, q: THREE.Quaternion): void { const J = r.j[n]; J.b.quaternion.copy(J.up ? J.up.q : r.baseq).invert().multiply(q); readJoint(r, n) }
/** how a bone is turned from its bind pose */
const delta = (r: Rig, n: JointName, out: THREE.Quaternion) => out.copy(r.j[n].q).multiply(q4.copy(r.A.q[n]!).invert())

/* ------------------------------------------------------------------ the trunk: from the bind pose to the pose and back */
const SPINE = ['pelvis', 'spine_01', 'spine_02', 'spine_03'] as const
const seg = {i: 0, t: 0}
function segment(A: Anatomy, y: number): typeof seg {
  let i = 0; while (i < 2 && y > A.p[SPINE[i + 1]!]!.y) i++
  const lo = A.p[SPINE[i]!]!.y, hi = A.p[SPINE[i + 1]!]!.y; seg.i = i; seg.t = Math.max(0, Math.min(1, (y - lo) / Math.max(1e-4, hi - lo))); return seg
}
const s1 = new THREE.Vector3(), s2 = new THREE.Vector3(), dq = new THREE.Quaternion()
/** a point on or round the trunk of the bind pose, where the pose has taken it */
export function toPose(r: Rig, p: V3): V3 {
  const {i, t} = segment(r.A, p.y), a = SPINE[i]!, b = SPINE[i + 1]!
  s1.subVectors(p, r.A.p[a]!).applyQuaternion(delta(r, a, dq)).add(r.j[a].p); s2.subVectors(p, r.A.p[b]!).applyQuaternion(delta(r, b, dq)).add(r.j[b].p)
  return p.copy(s1).lerp(s2, t)
}
const o1 = new THREE.Vector3(), o2 = new THREE.Vector3()
/** a point near the trunk of the pose, back in the bind pose (where the trunk's slices are) */
export function toBind(r: Rig, p: V3): V3 {
  o1.copy(p)
  o2.subVectors(o1, r.j.spine_01.p).applyQuaternion(delta(r, 'spine_01', dq).invert()).add(r.A.p.spine_01!)
  const {i, t} = segment(r.A, o2.y), a = SPINE[i]!, b = SPINE[i + 1]!
  s1.subVectors(o1, r.j[a].p).applyQuaternion(delta(r, a, dq).invert()).add(r.A.p[a]!); s2.subVectors(o1, r.j[b].p).applyQuaternion(delta(r, b, dq).invert()).add(r.A.p[b]!)
  return p.copy(s1).lerp(s2, t)
}
/** a direction on his body as it leans and turns with his chest (`share` 0 the hips … 1 the chest) */
export function dirToPose(r: Rig, d: V3, share = 0.6): V3 { delta(r, 'pelvis', q1); delta(r, 'spine_03', q2); return d.applyQuaternion(q1.slerp(q2, share)) }

/* ------------------------------------------------------------------ a limb of two bones */
/** a turn that lays (`d0`, `h0`) on (`d`, `h`): a direction and the axis its next joint folds about */
export function frameTurn(out: THREE.Quaternion, d0: V3, h0: V3, d: V3, h: V3): THREE.Quaternion {
  const basis = (m: THREE.Matrix4, f: V3, s: V3) => { v4.copy(s).addScaledVector(f, -s.dot(f)); if (v4.lengthSq() < 1e-8) v4.set(f.y, f.z, f.x).addScaledVector(f, -(f.y * f.x + f.z * f.y + f.x * f.z)); v4.normalize(); v5.crossVectors(f, v4); return m.makeBasis(f, v4, v5) }
  basis(m1, d, h); basis(m2, d0, h0); return out.setFromRotationMatrix(m1.multiply(m2.transpose()))
}
/** the turn of `q` about `axis`, radians (−π … π) */
export function twistAbout(q: THREE.Quaternion, axis: V3): number { const d = q.x * axis.x + q.y * axis.y + q.z * axis.z, a = 2 * Math.atan2(d, q.w); return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a }

export type LimbSolve = {/** the middle joint, and the way each bone lies */ mid: V3; d1: V3; d2: V3; hinge: V3; reach: number}
const L: LimbSolve = {mid: new THREE.Vector3(), d1: new THREE.Vector3(), d2: new THREE.Vector3(), hinge: new THREE.Vector3(), reach: 0}
/** where the elbow (knee) goes for an end at `to`, bent toward `pole` */
export function solveLimb(root: V3, to: V3, pole: V3, a: number, b: number, soft: number): LimbSolve {
  v1.subVectors(to, root); const full = v1.length(); v1.normalize()
  const d = Math.max(Math.abs(a - b) + 0.02 * (a + b), Math.min(full, (a + b) * soft)); L.reach = d - full
  v2.copy(pole).addScaledVector(v1, -pole.dot(v1)); if (v2.lengthSq() < 1e-7) v2.set(0, 0, -1).addScaledVector(v1, v1.z); v2.normalize()
  const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x))
  L.mid.copy(root).addScaledVector(v1, x).addScaledVector(v2, h)
  L.d1.subVectors(L.mid, root).normalize(); v3.copy(root).addScaledVector(v1, d).sub(L.mid); L.d2.copy(v3).normalize(); L.hinge.crossVectors(v2, v1)
  return L
}

/** how far a wrist bends any way, and how far a forearm turns the hand over, radians */
export const WRIST = 1.05, ROLL = 1.75
/** of the arm's own turn, what the shoulder takes; of the hand's roll, what the forearm takes (there are no twist bones: all of
 *  it in one joint wrings the skin like a cloth) */
const SHOULDER_SHARE = 0.72, FOREARM_SHARE = 0.55
const d01 = new THREE.Vector3(), d02 = new THREE.Vector3(), qu = new THREE.Quaternion(), qf = new THREE.Quaternion(), qh = new THREE.Quaternion(), qn = new THREE.Quaternion(), pole2 = new THREE.Vector3()
const id = new THREE.Quaternion()
/** the arm's three bones for a wrist at `to`, the elbow toward `pole`, the hand turned `hand` (null: straight on the forearm, turned
 *  `roll` about it, the palm down for +). Written on the bones. */
export function layArm(r: Rig, s: Side, to: V3, pole: V3, hand: THREE.Quaternion | null, roll = 0): void {
  const A = r.A, U = ('upperarm_' + s) as JointName, F = ('lowerarm_' + s) as JointName, H = ('hand_' + s) as JointName
  const S0 = A.p[U]!, E0 = A.p[F]!, W0 = A.p[H]!, a = E0.distanceTo(S0), b = W0.distanceTo(E0)
  const l = solveLimb(r.j[U].p, to, pole2.copy(pole), a, b, 0.985)
  d01.subVectors(E0, S0).normalize(); d02.subVectors(W0, E0).normalize()
  // the shoulder: swung from where his chest carries it, then most of the turn that lets the elbow fold the right way
  qu.copy(r.j[U].up!.q).multiply(q1.copy(A.q[('clavicle_' + s) as JointName]!).invert()).multiply(A.q[U]!)
  v1.copy(d01).applyQuaternion(q1.copy(A.q[U]!).invert()).applyQuaternion(qu)
  qu.premultiply(q1.setFromUnitVectors(v1, l.d1))
  frameTurn(q2, d01, A.hinge[U]!, l.d1, l.hinge).multiply(A.q[U]!)
  const tw = twistAbout(q3.copy(q2).multiply(q1.copy(qu).invert()), l.d1)
  qu.premultiply(q1.setFromAxisAngle(l.d1, Math.max(-1.4, Math.min(1.4, tw * SHOULDER_SHARE))))
  // the forearm, thumb up as the arm is built; the hand straight on it
  frameTurn(q2, d02, A.hinge[U]!, l.d2, l.hinge); qf.copy(q2).multiply(A.q[F]!); qn.copy(q2).multiply(A.q[H]!)
  let want = -signOf(s) * roll
  if (hand) {
    q3.copy(hand).multiply(q1.copy(qn).invert()); if (q3.w < 0) q3.set(-q3.x, -q3.y, -q3.z, -q3.w)
    want = Math.max(-ROLL, Math.min(ROLL, twistAbout(q3, l.d2)))
    // what is left once the forearm has turned it over is the wrist's, as far as a wrist goes
    q1.setFromAxisAngle(l.d2, want); q3.multiply(q2.copy(q1).invert()); limit(q3, WRIST)
    qh.copy(q3).multiply(q1).multiply(qn)
  } else qh.copy(qn).premultiply(q1.setFromAxisAngle(l.d2, want))
  qf.premultiply(q1.setFromAxisAngle(l.d2, want * FOREARM_SHARE))
  setJoint(r, U, qu); setJoint(r, F, qf); setJoint(r, H, qh)
}
/** a turn cut to `max` radians */
export function limit(q: THREE.Quaternion, max: number): boolean { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const a = 2 * Math.acos(Math.min(1, q.w)); if (a <= max) return false; q.copy(ql.copy(id).slerp(q, max / a)); return true }
const ql = new THREE.Quaternion()
/** the hand's turn for fingers along `f` and the palm facing `p` */
export function handTurn(out: THREE.Quaternion, A: Anatomy, s: Side, f: V3, p: V3): THREE.Quaternion { v3.copy(f).normalize(); return frameTurn(out, A.point[s], A.palm[s], v3, p).multiply(A.q['hand_' + s]!) }

const LEG = new THREE.Vector3()
/** a leg with its ankle at `to`, the knee toward `pole`, the foot turned `foot` */
export function layLeg(r: Rig, s: Side, to: V3, pole: V3, foot: THREE.Quaternion): void {
  const A = r.A, T = ('thigh_' + s) as JointName, C = ('calf_' + s) as JointName, F = ('foot_' + s) as JointName
  const H0 = A.p[T]!, K0 = A.p[C]!, F0 = A.p[F]!, l = solveLimb(r.j[T].p, LEG.copy(to), pole2.copy(pole), K0.distanceTo(H0), F0.distanceTo(K0), 0.9985)
  d01.subVectors(K0, H0).normalize(); d02.subVectors(F0, K0).normalize()
  frameTurn(qu, d01, A.hinge[T]!, l.d1, l.hinge).multiply(A.q[T]!); frameTurn(qf, d02, A.hinge[T]!, l.d2, l.hinge).multiply(A.q[C]!)
  setJoint(r, T, qu); setJoint(r, C, qf); setJoint(r, F, qh.copy(foot))
}
export {SIDES}
