/**
 * LIFE · fingers. The clips' own fingers were a splayed fan, and a hand shape was mixed INTO them by weight, so a fist was
 * never closed and a resting hand was a claw (24.12.2026). Here the fingers are not in the clips at all: each finger is
 * folded by so much of its own full fold, from the hand's rest, after the clips.
 */
import * as THREE from 'three'
import {FINGERS, SIDES, signOf, type Anatomy, type Side} from './anatomy'

/** how far each finger is folded (0 as the hand is built, a little below it straight … 1 a fist), the thumb (−1 up, 0 flat beside the
 *  hand, 0.5 resting, 1 over the fist), how far it stands against the fingers (0 … 1), the fan of the four (0 together, 1 spread) */
export type Shape = {index: number; middle: number; ring: number; pinky: number; thumb: number; against: number; fan: number}
const shape = (index: number, middle: number, ring: number, pinky: number, thumb: number, against: number, fan: number): Shape => ({index, middle, ring, pinky, thumb, against, fan})
export const SHAPES = {
  /** a hand with nothing to do: folded a little, more toward the little finger, the fingers side by side */
  rest: shape(0.13, 0.18, 0.23, 0.28, 0.5, 0, 0.1),
  /** laid flat on something: a thigh, a hip, his own arm */
  laid: shape(0, 0.02, 0.04, 0.08, 0.25, 0, 0.2),
  /** held out open */
  open: shape(-0.03, 0, 0.04, 0.1, 0.05, 0, 0.45),
  /** coins, a crumb: the hollow of a hand */
  cup: shape(0.2, 0.24, 0.28, 0.32, 0.5, 0.15, 0.05),
  /** round something thick (a telephone, a camera, a shoulder) */
  hold: shape(0.3, 0.33, 0.37, 0.42, 0.5, 0.75, 0.05),
  /** round something thin (a paper, a rope, a rail) */
  grip: shape(0.7, 0.76, 0.8, 0.84, 1, 0, 0),
  fist: shape(1, 1, 1, 1, 1, 0, 0),
  /** a runner's loose fist */
  loose: shape(0.5, 0.58, 0.64, 0.7, 0.8, 0, 0),
  pinch: shape(0.4, 0.55, 0.74, 0.86, 0.5, 1, 0.05),
  /** a cigarette between the first two, the others folded away */
  smoke: shape(0.14, 0.2, 0.52, 0.66, 0.45, 0.45, 0.02),
  point: shape(-0.17, 0.95, 1, 1, 0.95, 0, 0),
  thumb: shape(1, 1, 1, 1, -1, 0, 0),
} as const satisfies Record<string, Shape>
export type ShapeName = keyof typeof SHAPES

/** each joint's whole fold as a rotation vector in the bone's own axes, on his right hand (his left mirrors y and z): measured
 *  on the kit's own fist */
type R3 = readonly [number, number, number]
const FULL: Record<'index' | 'middle' | 'ring' | 'pinky', readonly [R3, R3, R3]> = {
  index: [[1.154, 0, -0.475], [1.477, -0.106, -0.574], [1.269, -0.109, -0.481]],
  middle: [[1.267, 0, -0.273], [1.615, 0.087, -0.326], [1.379, 0.023, -0.312]],
  ring: [[1.285, 0, -0.17], [1.622, 0.13, -0.269], [1.399, 0.008, -0.202]],
  pinky: [[1.247, 0, 0.051], [1.585, 0.086, 0.062], [1.356, 0.038, 0.112]],
}
/** the thumb is posed by where its three bones lie: along the hand, out of the palm, toward the index finger's side. (The kit's
 *  fist folded it straight out in front of the palm: ten centimetres of thumb in the air over every fist.) */
type Lie = readonly [R3, R3, R3]
const THUMB: Readonly<Record<'up' | 'beside' | 'rest' | 'over' | 'against', Lie>> = {
  up: [[0.6, 0.25, 0.8], [0.22, 0.08, 0.97], [0.08, -0.08, 1]],
  beside: [[0.68, 0.36, 0.62], [0.84, 0.22, 0.48], [0.94, 0.16, 0.28]],
  rest: [[0.74, 0.52, 0.42], [0.88, 0.42, 0.18], [0.9, 0.42, 0.02]],
  over: [[0.8, 0.5, 0.36], [0.68, 0.68, -0.24], [0.36, 0.06, -0.93]],
  against: [[0.58, 0.74, 0.32], [0.68, 0.72, 0.04], [0.88, 0.46, -0.06]],
}
/** the kit's hands are modelled with the fingers spread 34°: what brings each beside its neighbour, radians, toward the thumb */
const CLOSE = {index: -0.17, middle: 0.02, ring: 0.14, pinky: 0.2} as const
/** a half-folded finger bends most at its middle joint and least at its tip */
const JOINT = [0.9, 1.15, 0.72] as const

const q = new THREE.Quaternion(), w = new THREE.Quaternion(), ax = new THREE.Vector3()
const fold = (out: THREE.Quaternion, r: R3, k: number, m: number) => { ax.set(r[0], r[1] * m, r[2] * m); const a = ax.length() * k; return out.setFromAxisAngle(ax.normalize(), a) }

/** the thumb's poses on one hand, as turns of its bones under their parents */
function thumbOf(A: Anatomy, s: Side): Record<keyof typeof THUMB, THREE.Quaternion[]> {
  const f = A.point[s], p = A.palm[s], t = new THREE.Vector3().crossVectors(p, f).normalize(), out = {} as Record<keyof typeof THUMB, THREE.Quaternion[]>
  if (new THREE.Vector3().subVectors(A.p['index_01_' + s]!, A.p['pinky_01_' + s]!).dot(t) < 0) t.negate()
  const B = ['thumb_01_' + s, 'thumb_02_' + s, 'thumb_03_' + s] as const, is = B.map((n, j) => !A.p[n] ? null : j < 2 && A.p[B[j + 1]!] ? A.p[B[j + 1]!]!.clone().sub(A.p[n]!).normalize() : new THREE.Vector3(0, 1, 0).applyQuaternion(A.q[n]!))
  for (const k of Object.keys(THUMB) as (keyof typeof THUMB)[]) { const up = A.q['hand_' + s]!.clone()
    out[k] = B.map((n, j) => { const d = is[j]; if (!d) return new THREE.Quaternion(); const L = THUMB[k][j]!, to = new THREE.Vector3().addScaledVector(f, L[0]).addScaledVector(p, L[1]).addScaledVector(t, L[2]).normalize()
      const now = new THREE.Quaternion().setFromUnitVectors(d, to).multiply(A.q[n]!), local = up.clone().invert().multiply(now); up.copy(now); return local }) }
  return out
}
export type Hands = {bones: Record<Side, (THREE.Object3D | null)[]>; now: Record<Side, Shape>; fan: Record<Side, THREE.Vector3[]>; thumb: Record<Side, Record<keyof typeof THUMB, THREE.Quaternion[]>>}
/** the fingers of one person: his bones, and the shape each hand is in now */
export function handsOf(b: Record<string, THREE.Object3D | undefined>, A: Anatomy): Hands {
  const h: Hands = {bones: {l: [], r: []}, now: {l: {...SHAPES.rest}, r: {...SHAPES.rest}}, fan: {l: [], r: []}, thumb: {l: thumbOf(A, 'l'), r: thumbOf(A, 'r')}}
  for (const s of SIDES) for (const f of FINGERS) { for (const j of ['_01_', '_02_', '_03_']) h.bones[s].push(b[f + j + s] ?? null); const bq = A.q[f + '_01_' + s]; h.fan[s].push(bq ? A.palm[s].clone().applyQuaternion(q.copy(bq).invert()) : new THREE.Vector3(0, 0, 1)) }
  return h
}
const KEYS = ['index', 'middle', 'ring', 'pinky', 'thumb', 'against', 'fan'] as const
/** the hand on its way to a shape: `rate` 0 … 1 of the way this frame */
export function ease(h: Hands, s: Side, to: Shape, rate: number): void { const n = h.now[s]; for (const k of KEYS) n[k] += (to[k] - n[k]) * rate }
/** the fingers onto the bones; `life` is the small closing and opening of a hand that is alive (−1 … 1) */
export function layFingers(h: Hands, A: Anatomy, s: Side, life = 0): void {
  const n = h.now[s], B = h.bones[s], m = -signOf(s) // the table is his right hand's
  for (let f = 0; f < 4; f++) {
    const name = FINGERS[f] as 'index', c = Math.max(-0.2, Math.min(1.05, n[name] + life * 0.05 * (1 + f * 0.35) * Math.min(1, 1 - n[name]))), F = FULL[name]
    const soft = Math.min(1, 1 - c)
    for (let j = 0; j < 3; j++) { const b = B[f * 3 + j]; if (!b) continue; const r = A.rest[b.name]; if (!r) continue
      b.quaternion.copy(r)
      // (a fist brings the fingers together by itself: the closing of the fan is for an open hand)
      if (j === 0) b.quaternion.multiply(w.setFromAxisAngle(h.fan[s][f]!, CLOSE[name] * (1 - n.fan) * soft * -m))
      b.quaternion.multiply(fold(q, F[j]!, c * (JOINT[j]! + (1 - JOINT[j]!) * Math.max(0, c)), m)) }
  }
  const t = Math.max(-1, Math.min(1, n.thumb + life * 0.05)), P = h.thumb[s]
  const [a, b, k] = t < 0 ? [P.beside, P.up, -t] : t < 0.5 ? [P.beside, P.rest, t * 2] : [P.rest, P.over, t * 2 - 1]
  for (let j = 0; j < 3; j++) { const o = B[12 + j]; if (!o) continue; o.quaternion.copy(a[j]!).slerp(b[j]!, k); if (n.against > 0.01) o.quaternion.slerp(P.against[j]!, n.against) }
}
