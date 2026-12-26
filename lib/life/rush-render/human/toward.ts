/**
 * LIFE · he goes to what he takes. An arm is as long as an arm: where the thing is further than that, a person bends his knees,
 * leans his back and turns his shoulder to it; he does not hold his hand out short of it, in the air. (Measured 24.12.2026 over
 * every act: hands stopped 20 to 70 cm from the wheel, the ladder, the bolt, the bread.)
 *
 * From the pose as the clips and his turns left it, what is missing is worked out in numbers, taken up over a third of a second,
 * and written on the hips and the back; his feet stay where they stand. Then the arms are laid (arms.ts).
 */
import * as THREE from 'three'
import {SIDES, type Side, type V3} from './anatomy'
import {layLeg, readJoint, readRig, setJoint, type JointName, type Rig} from './rig'
import type {Stance} from './stance'

/** of a 1.75 m body: how far his hips go down and to a side, how far his back leans (radians: standing, sitting), and how much of the arm he uses */
export const TOWARD = {drop: 0.42, side: 0.1, lean: 0.8, seated: 0.6, back: 0.22, arm: 0.95, rate: 4.5} as const
export type Toward = {w: number; hip: V3; rot: THREE.Quaternion}
export const newToward = (): Toward => ({w: 0, hip: new THREE.Vector3(), rot: new THREE.Quaternion()})

const BACK = [['spine_01', 0.42], ['spine_02', 0.33], ['spine_03', 0.25]] as const
const S: Record<Side, V3> = {l: new THREE.Vector3(), r: new THREE.Vector3()}, P = new THREE.Vector3(), hip = new THREE.Vector3(), v = new THREE.Vector3(), ax = new THREE.Vector3(), sum = new THREE.Vector3()
const dirs = new THREE.Vector3(), cr = new THREE.Vector3()
const rot = new THREE.Quaternion(), dq = new THREE.Quaternion(), part = new THREE.Quaternion(), id = new THREE.Quaternion(), inv = new THREE.Quaternion()
const feet: Record<Side, {p: V3; q: THREE.Quaternion; pole: V3}> = {l: {p: new THREE.Vector3(), q: new THREE.Quaternion(), pole: new THREE.Vector3()}, r: {p: new THREE.Vector3(), q: new THREE.Quaternion(), pole: new THREE.Vector3()}}
const angleOf = (q: THREE.Quaternion) => 2 * Math.acos(Math.min(1, Math.abs(q.w)))

/** `to`: where each wrist has to be, the body's own space. `standing`: his legs may bend (his feet are on the ground and laid). */
export function goToward(r: Rig, T: Toward, to: Record<Side, V3 | null>, standing: Stance | null, seated: boolean, dt: number, live: boolean, /** the length of the hand, when it is the palm that has to get there */ hand = 0): void {
  const k = r.A.k; hip.set(0, 0, 0); rot.identity()
  if (to.l || to.r) {
    P.copy(r.j.spine_01.p); for (const s of SIDES) S[s].copy(r.j[('upperarm_' + s) as 'upperarm_l'].p)
    for (let it = 0; it < 9; it++) {
      let far = 0; sum.set(0, 0, 0); ax.set(0, 0, 0)
      for (const s of SIDES) { const g = to[s]; if (!g) continue
        const U = r.A.p[('upperarm_' + s) as 'upperarm_l']!, E = r.A.p[('lowerarm_' + s) as 'lowerarm_l']!, H = r.A.p[('hand_' + s) as 'hand_l']!, arm = (U.distanceTo(E) + E.distanceTo(H)) * TOWARD.arm
        v.subVectors(g, S[s]); const n = v.length(), over = n - arm - hand; if (over <= 0.004) continue
        far = Math.max(far, over); v.multiplyScalar(over / n); sum.add(v)
        const b = dirs.subVectors(S[s], P), l = b.lengthSq(); ax.add(cr.crossVectors(b, v).multiplyScalar(0.55 / l)) }
      if (far === 0) break
      if (standing) { v.set(sum.x * 0.2, Math.min(0, sum.y * 0.45), 0); hip.add(v); hip.x = Math.max(-TOWARD.side * k, Math.min(TOWARD.side * k, hip.x)); hip.y = Math.max(-TOWARD.drop * k, hip.y) }
      const a = ax.length(); if (a > 1e-5) { rot.premultiply(dq.setFromAxisAngle(ax.multiplyScalar(1 / a), Math.min(0.5, a))); const all = angleOf(rot)
        v.set(rot.x, rot.y, rot.z).multiplyScalar(Math.sign(rot.w) || 1); const most = seated ? TOWARD.seated : v.x < 0 && Math.abs(v.x) > Math.abs(v.z) ? TOWARD.back : TOWARD.lean; if (all > most) rot.copy(dq.copy(rot)).slerp(id, 1 - most / all) }
      // where that puts his shoulders (the back bends along its length, not at one hinge: a little less than all of it)
      P.copy(r.j.spine_01.p).add(hip); part.copy(id).slerp(rot, 0.86)
      for (const s of SIDES) S[s].subVectors(r.j[('upperarm_' + s) as 'upperarm_l'].p, r.j.spine_01.p).applyQuaternion(part).add(P)
    }
  }
  const e = live ? Math.min(1, dt * TOWARD.rate) : 1; T.hip.lerp(hip, e); T.rot.slerp(rot, e); T.w = Math.max(T.hip.length(), angleOf(T.rot)); if (T.w < 0.004) { if (!to.l && !to.r) { T.hip.set(0, 0, 0); T.rot.identity() } return }
  if (standing && T.hip.lengthSq() > 1e-6) {
    for (const s of SIDES) { const F = feet[s], J = r.j[('foot_' + s) as 'foot_l'], K = r.j[('calf_' + s) as 'calf_l'], H = r.j[('thigh_' + s) as 'thigh_l']; F.p.copy(J.p); F.q.copy(J.q); F.pole.subVectors(K.p, H.p).lerp(v.subVectors(K.p, J.p), 0.5); F.pole.z += 0.12 * k }
    const J = r.j.pelvis.b; J.position.add(v.copy(T.hip).applyQuaternion(inv.copy(r.baseq).invert())); standing.hipSet.copy(J.position); readRig(r)
    for (const s of SIDES) layLeg(r, s, feet[s].p, feet[s].pole, feet[s].q)
  }
  for (const [n, share] of BACK) { readJoint(r, n); setJoint(r, n, dq.copy(part.copy(id).slerp(T.rot, share)).multiply(r.j[n].q)) }
  // his face comes up again by half: he looks at what he does, not at his shoes
  const N: JointName = 'neck_01'; readJoint(r, N); setJoint(r, N, dq.copy(part.copy(id).slerp(T.rot, 0.45).invert()).multiply(r.j[N].q))
  readRig(r)
}

