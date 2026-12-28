/**
 * LIFE · one body settled into a pose with nobody watching it move: the supporters of the stands, the street's far people and
 * the players are baked once from a clip (look/crowd.ts, look/standPeople.ts), so they never pass through the
 * troupe. They get the same hands, elbows, fingers and feet as the people beside them (owner, 24.12.2026: "all the background
 * people" too).
 */
import * as THREE from 'three'
import {anatomyOf, SIDES, signOf, type Anatomy, type Side, type V3} from './anatomy'
import {cheerAim, fingers, guardArm, layOne, newArms, partHands, type ArmWant} from './arms'
import {handsOf, SHAPES, type ShapeName} from './fingers'
import {layHold, newHold, type HoldIn, type HoldName} from './holds'
import {dirToPose, handTurn, readRig, rigOf, type Rig} from './rig'
import {newStance, standStill} from './stance'

/** the standing clips whose authored hands are a named pose: the pose is laid as whole arms over them */
export const CLIP_HOLD: Readonly<Record<string, HoldName>> = {idle_2: 'hip', idle_3: 'clasp'}
/** a pose a skirt has no place for */
export const onSkirt = (n: HoldName, A: Anatomy): HoldName => n === 'pockets' && A.skirt ? 'clasp' : n
const STANDS = /^(idle|cheer|wave|talk|laugh)/
const SHAPE: Readonly<Record<string, ShapeName>> = {cheer: 'fist', wave: 'open', run: 'loose', cmu_run: 'loose'}

/** a rig on a model that is not the troupe's (a clone of an asset's scene); null when it is not one of ours */
export function rigFor(model: THREE.Object3D, scene: THREE.Object3D): Rig | null {
  const A = anatomyOf(scene); if (!A) return null
  const r = rigOf(model, A); if (!r) return null
  const b: Record<string, THREE.Object3D> = {}; model.traverse(o => { if ((o as THREE.Bone).isBone) b[o.name] ??= o }); r.hands = handsOf(b, A); return r
}
const thigh = new THREE.Vector3(), f = new THREE.Vector3(), p = new THREE.Vector3()
const ahead = new THREE.Vector3(), under = new THREE.Vector3()
/** one hand in another's, two people walking side by side: the arms hang to it, the palm of the grown one (`over`) faces back and
 *  closes on it, the other one's faces forward inside. `to` (the body's own space) moves to its side of the two palms. */
export function handInHand(r: Rig, s: Side, to: V3, over: boolean, turn: THREE.Quaternion): void {
  ahead.subVectors(to, r.j[('upperarm_' + s) as 'upperarm_l'].p).normalize(); under.set(over ? -signOf(s) * 0.35 : signOf(s) * -0.35, 0, over ? -1 : 1)
  handTurn(turn, r.A, s, ahead, under); to.z += (over ? 0.021 : -0.017) * r.A.k
}
/** a hand laid on a table, a counter, a set: the fingers away from him and flat, the palm down on the wood (`to`, the body's own space) */
/** `up`: the hand is under what it carries, the palm up and the fingers forward along its bottom */
export function flatHand(r: Rig, s: Side, to: V3, turn: THREE.Quaternion, up = false): void {
  ahead.subVectors(to, r.j[('upperarm_' + s) as 'upperarm_l'].p).setY(0); if (ahead.lengthSq() < 1e-6) ahead.set(0, 0, 1)
  ahead.normalize(); if (up) { ahead.x *= 0.4; ahead.y = 0.12 } else ahead.y = -0.18; handTurn(turn, r.A, s, ahead, under.set(0, up ? 1 : -1, 0))
}
/** one finger out: how far its tip is from the middle of the palm, along the hand and to the thumb's side, metres of a 1.75 m body */
const TIP = {out: 0.105, side: 0.022} as const
/** a hand that writes on what is before him: the finger goes to it, the others are folded, and `to` (the body's own space, where the TIP has to be) moves back to where the palm is then */
export function fingerHand(r: Rig, s: Side, to: V3, turn: THREE.Quaternion): void {
  ahead.subVectors(to, r.j[('upperarm_' + s) as 'upperarm_l'].p); ahead.y *= 0.55; if (ahead.lengthSq() < 1e-6) ahead.set(0, 0, 1)
  ahead.normalize(); under.set(-signOf(s) * 0.35, -1, 0); handTurn(turn, r.A, s, ahead, under)
  under.addScaledVector(ahead, -under.dot(ahead)).normalize(); v.crossVectors(ahead, under).multiplyScalar(-signOf(s)) // the side of his thumb
  to.addScaledVector(ahead, -TIP.out * r.A.k).addScaledVector(v, -TIP.side * r.A.k)
}
/** a hand laid on his own thigh where the thigh is now: the wrist, the elbow's way and the hand's turn */
export function lapAim(r: Rig, s: Side, at: V3, pole: V3, turn: THREE.Quaternion): void {
  const H = r.j[('thigh_' + s) as 'thigh_l'].p, K = r.j[('calf_' + s) as 'calf_l'].p, k = r.A.k, d = signOf(s)
  thigh.subVectors(K, H).normalize(); p.set(0, -1, 0).addScaledVector(thigh, thigh.y).normalize() // the palm on the thigh
  at.copy(H).lerp(K, 0.5).addScaledVector(p, -(r.A.thigh * 0.85 + 0.036 * k)); at.x += d * 0.012 * k
  handTurn(turn, r.A, s, f.copy(thigh).multiplyScalar(1).add(v.set(-d * 0.28, 0, 0)), p); dirToPose(r, pole.set(d * 0.8, -0.5, -0.7), 0.8)
}
const v = new THREE.Vector3(), at = new THREE.Vector3()
const IN: HoldIn = {t: 1.7, phase: 0.3, seed: 3, g: 0.8, yaw: 0, beat: 1, drum: false}

/** `model` (a clone of `scene`, at one moment of `clip`) with its hands and feet where they belong. Call before it is skinned. */
export function settle(model: THREE.Object3D, scene: THREE.Object3D, clip: string, seed = 1): boolean {
  const r = rigFor(model, scene); if (!r) return false
  readRig(r)
  if (STANDS.test(clip)) standStill(r, newStance(seed))
  const arms = newArms(), hold = CLIP_HOLD[clip], H = hold ? layHold(newHold(), onSkirt(hold, r.A), r.A, IN) : null
  for (const s of SIDES) {
    const aim = H?.[s].on ? H[s] : null
    const w: ArmWant = {key: aim ? hold! : '', w: 1, aim, at: null, pole: null, turn: null, hang: 0, shape: aim?.shape ?? SHAPES[SHAPE[clip] ?? 'rest'], straight: clip === 'cheer' ? 0.85 : 0, easy: aim ? 0 : 1}
    if (clip === 'cheer' && cheerAim(r, s, at)) { w.key = 'cheer'; w.at = at }
    layOne(r, arms, s, w, 0, false); if (!aim?.touch) guardArm(r, s)
  }
  if (!H) partHands(r)
  fingers(r, arms, 1, () => 0)
  model.updateMatrixWorld(true)
  return true
}
