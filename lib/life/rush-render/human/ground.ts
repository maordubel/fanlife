/**
 * LIFE · each sole on the ground under it (owner, 28.12.2026: "feet and gaze"). A person's height was read once, under his
 * middle, and both soles were put on that one height: across a kerb one foot stood 16 cm in the air, a walking foot went 16 cm
 * into the stone, and his hips fell 15 cm in one frame as he stepped off (measured on the shipped bodies).
 *
 * Here, after the clip and his standing have laid the legs and before his hands reach: each foot asks for the ground under its
 * own ankle and toes, goes there at a foot's pace, sees a step before it is on it, and the hips come down only as far as the
 * lower leg needs. On level ground nothing is written: the pose is the clip's to the last digit.
 */
import * as THREE from 'three'
import {SIDES, type Side, type V3} from './anatomy'
import {layLeg, readRig, type Rig} from './rig'

/** the height of the ground at a point of the world */
export type FloorAt = (x: number, z: number) => number
/** the same ground asked for again and again by everybody near: each 2 cm of it is read once and kept a second (a ray a sole a frame was
 *  thirty rays a frame on a full pavement) */
export function keptFloor(floor: FloorAt, now: () => number): FloorAt {
  const kept = new Map<number, number>(); let since = -1e9
  return (x, z) => { const t = now(); if (t - since > 1000 || kept.size > 6000) { kept.clear(); since = t }
    const i = Math.round(x * 50), j = Math.round(z * 50), key = i * 1e6 + j; let y = kept.get(key); if (y === undefined) kept.set(key, y = floor(i / 50, j / 50)); return y }
}
/** metres of the world: a step higher than this is an edge and not a step (he keeps to his own level); how fast a sole goes up and
 *  comes down; how many seconds ahead a swinging toe looks; how far a foot goes before the ground is read again; how fast his hips
 *  follow, and the most they move in a second */
export const SOLE = {stand: 0.21, walk: 0.34, up: 3.2, down: 3, ahead: 0.09, again: 0.012, sink: 0.26, rate: 16, hips: 1.7, near: 14} as const
type Foot = {x: number; z: number; g: number; /** the height his sole is at now */ y: number; lx: number; lz: number; /** it is on its way */ sw: boolean; /** how far ahead of him his stride puts it down, as seen */ far: number}
export type Ground = {set: boolean; w: number; /** the height his body is carried at now, and where he was */ body: number; ox: number; oz: number; l: Foot; r: Foot; /** the hips as the clip had them, and as they were left */ was: V3; left: V3}
const foot = (): Foot => ({x: 1e9, z: 1e9, g: 0, y: 0, lx: 0, lz: 0, sw: false, far: 0})
export const newGround = (): Ground => ({set: false, w: 0, body: 0, ox: 0, oz: 0, l: foot(), r: foot(), was: new THREE.Vector3(), left: new THREE.Vector3(NaN)})

const W = new THREE.Vector3(), fwd = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), O = new THREE.Vector3()
const to: Record<Side, V3> = {l: new THREE.Vector3(), r: new THREE.Vector3()}, turn: Record<Side, THREE.Quaternion> = {l: new THREE.Quaternion(), r: new THREE.Quaternion()}, pole: Record<Side, V3> = {l: new THREE.Vector3(), r: new THREE.Vector3()}

/** before anything reads the hips: where the clip did not move them this frame, what was laid on them last time comes off */
export function liftGround(r: Rig, G: Ground): void { const p = r.j.pelvis.b.position; if (G.left.equals(p)) p.copy(G.was); G.left.x = NaN }

/** the height one sole goes to: its own ground, unless that is an edge; the higher of heel and toe, and of what the foot swings to */
export function soleGoal(base: number, heel: number, toe: number, ahead: number | null, most: number): number {
  const near = (h: number) => Math.abs(h - base) <= most ? h : base
  return Math.max(near(heel), near(toe), ahead === null ? -Infinity : near(ahead))
}

/** in how many seconds a swinging foot comes down: his stride puts it as far ahead of him as it was seen to go */
function landsIn(F: Foot, rx: number, rz: number, bx: number, bz: number, go: number, vx: number, vz: number, dt: number): number {
  if (go < 0.2) return 0
  const r = (rx * bx + rz * bz) / go, fast = (vx * bx + vz * bz) / go - go; F.far = Math.max(r, F.far - 0.08 * dt)
  return fast > 0.1 ? (Math.max(0, F.far - r) + 0.04) / fast : 0
}

/** `on`: his legs carry him (not sitting, riding, kneeling or in the air). The rig is read; it is read again when this wrote on it. */
export function footGround(r: Rig, G: Ground, floor: FloorAt, on: boolean, walking: boolean, dt: number, live: boolean): void {
  const m = r.model.matrixWorld, sc = m.getMaxScaleOnAxis() || 1, k = r.A.k, base = O.setFromMatrixPosition(m).y
  G.w += ((on ? 1 : 0) - G.w) * (live ? Math.min(1, dt * 9) : 1); if (!on && G.w < 0.02) { G.w = 0; G.set = false; return }
  // (a bench, a ladder, a bus: he is not on the ground the street has there)
  const own = floor(O.x, O.z); if (Math.abs(base - own) > SOLE.walk) { G.set = false; return }
  const fresh = !G.set || !live, most = walking ? SOLE.walk : SOLE.stand
  if (fresh || Math.abs(G.body - base) > SOLE.walk * 1.6) G.body = base
  const bx = fresh || dt <= 0 ? 0 : (O.x - G.ox) / dt, bz = fresh || dt <= 0 ? 0 : (O.z - G.oz) / dt, go = Math.hypot(bx, bz); G.ox = O.x; G.oz = O.z
  let off = Math.abs(G.body - base)
  for (const s of SIDES) {
    const F = G[s], J = r.j[('foot_' + s) as 'foot_l']; W.copy(J.p).applyMatrix4(m)
    fwd.set(0, 0, 1).applyQuaternion(q.copy(r.A.q['foot_' + s]!).invert()).applyQuaternion(J.q).transformDirection(m); fwd.y = 0; fwd.normalize()
    const vx = fresh || dt <= 0 ? 0 : (W.x - F.lx) / dt, vz = fresh || dt <= 0 ? 0 : (W.z - F.lz) / dt, swings = walking && Math.hypot(vx, vz) > 0.7; F.lx = W.x; F.lz = W.z
    if (fresh || swings !== F.sw || Math.hypot(W.x - F.x, W.z - F.z) > SOLE.again) { F.x = W.x; F.z = W.z; F.sw = swings
      const n = swings ? Math.min(SOLE.ahead, landsIn(F, W.x - O.x, W.z - O.z, bx, bz, go, vx, vz, dt)) : 0
      const tx = W.x + fwd.x * TOE * k * sc, tz = W.z + fwd.z * TOE * k * sc
      F.g = soleGoal(own, floor(W.x, W.z), floor(tx, tz), swings ? floor(tx + vx * n, tz + vz * n) : null, most) }
    if (fresh || Math.abs(F.g - F.y) > 0.6) F.y = F.g; else F.y += Math.max(-SOLE.down * dt, Math.min(SOLE.up * dt, F.g - F.y))
    off = Math.max(off, Math.abs(F.y - base)) }
  G.set = true
  if (off < 0.003) { G.body = base; return }
  // how high his body is carried: with him while he walks, over his lower foot while he stands (with both feet on a slab and his
  // middle past its edge he squatted, seen 28.12.2026), and never higher than both legs reach
  const low = Math.min(G.l.y, G.r.y), top = walking ? base : low + 0.3 * Math.abs(G.l.y - G.r.y)
  let goal = (top - base) / sc
  for (const s of SIDES) { const A = r.j[('foot_' + s) as 'foot_l'], K = r.j[('calf_' + s) as 'calf_l'], T = r.j[('thigh_' + s) as 'thigh_l'], F = G[s], t = to[s]
    t.copy(A.p); t.y += (F.y - base) / sc * G.w; turn[s].copy(A.q); pole[s].subVectors(K.p, T.p).lerp(v.subVectors(K.p, A.p), 0.5); pole[s].z += 0.12 * k
    const T0 = r.A.p['thigh_' + s]!, C0 = r.A.p['calf_' + s]!, F0 = r.A.p['foot_' + s]!, leg = (T0.distanceTo(C0) + C0.distanceTo(F0)) * 0.997
    goal = Math.min(goal, A.p.y + (Math.min(F.y, F.g) - base) / sc + Math.sqrt(Math.max(0, leg * leg - (T.p.x - t.x) ** 2 - (T.p.z - t.z) ** 2)) - T.p.y) }
  goal = base + Math.max(goal, -SOLE.sink * k) * sc
  if (fresh) G.body = goal; else G.body += Math.max(-SOLE.hips * dt, Math.min(SOLE.hips * dt, (goal - G.body) * Math.min(1, dt * SOLE.rate)))
  const J = r.j.pelvis.b; G.was.copy(J.position)
  J.position.add(v.set(0, (G.body - base) / sc * G.w, 0).applyQuaternion(q.copy(r.baseq).invert())); G.left.copy(J.position); readRig(r)
  for (const s of SIDES) layLeg(r, s, to[s], pole[s], turn[s])
  readRig(r)
}
/** from the ankle to the ball of the foot, of a 1.75 m body */
const TOE = 0.16
