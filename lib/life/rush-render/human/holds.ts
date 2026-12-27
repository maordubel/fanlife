/**
 * LIFE · where hands go when nothing takes them, and in every gesture: the wrist, the elbow, the way the hand points and the
 * way its palm faces, and the fingers. Before 24.12.2026 a pose was a wrist and nothing else, so folded arms went through the
 * chest, pockets were two fists on the thighs and clasped hands were two hands in one place.
 *
 * Written on the body, not in the air: heights in metres of a 1.75 m body, depth from HIS surface (belly, coat and all), so
 * the same table fits a boy, a heavy man and a woman in a dress. Right hand at −x, forward +z; `pair` writes the left as the
 * right's mirror. Pure: vectors only.
 */
import * as THREE from 'three'
import {halfAt, signOf, surfaceAt, type Anatomy, type Side, type V3} from './anatomy'
import {SHAPES, type Shape, type ShapeName} from './fingers'

export const HOLD_NAMES = ['clasp', 'crossed', 'pockets', 'behind', 'phone', 'paper', 'count', 'bounce', 'drum', 'slap', 'camera', 'watch', 'hip',
  'open', 'point', 'shrug', 'lift', 'thumb', 'give', 'carryKid', 'play', 'lap', 'smoke', 'beer'] as const
export type HoldName = typeof HOLD_NAMES[number]
/** one hand of a pose, on the body of the bind pose */
export type Aim = {on: boolean; at: V3; pole: V3; /** the fingers' way and the palm's */ f: V3; p: V3; shape: Shape
  /** 0 … 1 of the way there (a pose that comes and goes: the watch) */ w: number
  /** it lies on or in his own body or his other hand: nothing pushes it off */ touch: boolean
  /** 0 the hips … 1 the chest: whose lean and turn it follows */ share: number}
export type Hold = Record<Side, Aim>
const aim = (): Aim => ({on: false, at: new THREE.Vector3(), pole: new THREE.Vector3(), f: new THREE.Vector3(), p: new THREE.Vector3(), shape: SHAPES.rest, w: 1, touch: false, share: 0.6})
export const newHold = (): Hold => ({l: aim(), r: aim()})
/** what a pose reads of the moment */
export type HoldIn = {/** the clock at his own pace */ t: number; /** 0 … 1: his own offset */ phase: number; seed: number; /** seconds into the gesture */ g: number; /** where a point goes, to his left */ yaw: number
  /** 0 … 1: the beat of an idle that comes and goes (the watch, the camera at his eye) */ beat: number; /** he wears a drum */ drum: boolean}

type N3 = readonly [number, number, number]
let A!: Anatomy, H!: Hold
const front = (x: number, y: number) => surfaceAt(A, x * A.k, y * A.k, 1) / A.k, back = (x: number, y: number) => surfaceAt(A, x * A.k, y * A.k, -1) / A.k
/** one hand: the wrist in metres of a 1.75 m body */
function put(s: Side, at: N3, f: N3, p: N3, pole: N3, shape: ShapeName, touch = false, share = 0.6): void {
  const a = H[s]; a.on = true; a.w = 1; a.touch = touch; a.share = share
  a.at.set(at[0], at[1], at[2]).multiplyScalar(A.k); a.f.set(f[0], f[1], f[2]).normalize(); a.p.set(p[0], p[1], p[2]).normalize(); a.pole.set(pole[0], pole[1], pole[2]); a.shape = SHAPES[shape]
}
/** the right hand's numbers, and the left's as its mirror */
function pair(at: N3, f: N3, p: N3, pole: N3, shape: ShapeName, touch = false, share = 0.6): void {
  put('r', at, f, p, pole, shape, touch, share); put('l', [-at[0], at[1], at[2]], [-f[0], f[1], f[2]], [-p[0], p[1], p[2]], [-pole[0], pole[1], pole[2]], shape, touch, share)
}
/** his lips, in metres of a 1.75 m body */
const mouth = () => ({y: (A.p.eye_l?.y ?? A.p.head!.y + 0.04 * A.k) / A.k - 0.068, z: (A.p.eye_l?.z ?? 0.13 * A.k) / A.k + 0.018})
const up = (x: number) => Math.max(0, Math.sin(x))

/** a pose onto `out` (the same object every time: nothing is made per frame) */
export function layHold(out: Hold, name: HoldName, body: Anatomy, i: HoldIn): Hold {
  A = body; H = out; out.l.on = out.r.on = false
  const ph = i.t + i.phase * 6.283, breath = 0.004 * Math.sin(ph * 1.3)
  // where the shoulders and the hips are on this body, on the scale of a 1.75 m one (a woman's hips are lower and wider)
  const hip = A.hipY / A.k, wide = (y: number) => halfAt(A, y * A.k) / A.k, sh = A.shoulderX / A.k
  switch (name) {
    // the left hand over the right, at the belt and never under it (rule life-mini-games-hand 42)
    case 'clasp': { const y = hip + 0.225, z = front(0, y - 0.06)
      put('r', [-0.062, y, z + 0.03 + breath], [0.9, -0.28, 0.06], [0.05, 0.02, -1], [-1, -0.35, -0.55], 'cup', true, 0.3)
      put('l', [0.075, y + 0.012, z + 0.066 + breath], [-0.9, -0.28, -0.02], [-0.05, 0.02, -1], [1, -0.35, -0.55], 'cup', true, 0.3); break }
    // the right forearm under, its hand tucked in at the left arm; the left over it, its hand on the right arm
    case 'crossed': { const y = 1.17, z = front(0, y), big = Math.max(0, wide(y) - 0.165), tuck = Math.max(0.005, Math.max(0.02, Math.min(0.085, sh - 0.125)) - big), side = Math.min(1.3, 0.8 + big * 14) // (the hand ends on his arm, not past it; a wide man reaches less far across, his elbows out beside him)
      put('r', [tuck, y, z + 0.034 + breath], [0.93, 0.18, -0.3], [-0.25, 0.1, -1], [-side, -1, 0.35], 'laid', true, 0.9)
      put('l', [-tuck, y + 0.03, z + 0.098 + breath], [-0.95, 0.22, -0.32], [0.25, 0.05, -1], [side, -1, 0.35], 'laid', true, 0.9); break }
    // in the pockets: the hand is inside, the wrist at the pocket's mouth, the elbow back and out
    case 'pockets': { const y = hip + 0.028
      pair([-(wide(y) - 0.012), y, 0.004], [0.1, -1, 0.06], [1, 0.1, -0.1], [-0.55, 0, -1], 'laid', true, 0); break }
    case 'behind': { const y = hip + 0.05, z = back(0, y)
      put('r', [-0.05, y, z - 0.045], [0.9, -0.42, 0], [0, 0, -1], [-1, 0.1, -0.5], 'cup', true, 0.2)
      put('l', [0.055, y + 0.02, z - 0.085], [-0.9, -0.42, 0], [0, 0, 1], [1, 0.1, -0.5], 'hold', true, 0.2); break }
    // the telephone in the palm, its face to his; the other arm hangs
    case 'phone': put('r', [-0.115, 1.1 + breath, Math.max(front(0.1, 1.1) + 0.13, 0.25)], [0.28, 0.72, 0.62], [0.12, 0.6, -0.78], [-0.5, -1, -0.25], 'hold', false, 0.9); break
    case 'paper': { const z = Math.max(front(0, 1.08) + 0.15, 0.28)
      pair([-0.165, 1.07 + breath, z], [0.1, 0.5, 0.86], [0.92, 0.36, 0], [-0.6, -1, -0.2], 'pinch', false, 0.9); break }
    // coins in the left palm, the right hand telling them over
    case 'count': { const z = Math.max(front(0, 1.06) + 0.11, 0.24), tap = 0.02 * up(ph * 2.4)
      put('l', [0.115, 1.05, z], [-0.72, 0.1, 0.68], [0, 1, -0.12], [0.6, -1, -0.2], 'cup', false, 0.9)
      put('r', [-0.1, 1.15 + tap, z + 0.035], [0.72, -0.5, 0.42], [0.35, -0.75, -0.4], [-0.7, -1, -0.1], 'pinch', false, 0.9); break }
    case 'bounce': { const f = (i.t * 1.5 + i.phase) % 1; put('r', [-0.22, 0.95 - 0.07 * Math.max(0, Math.cos(f * 6.283)), 0.27], [0.05, -0.12, 1], [0, -1, -0.1], [-0.5, -1, -0.6], 'open', false, 0.5); break }
    // both hands on the drum he wears, in turn
    case 'drum': { const hit = (q: number) => 0.07 * up(ph * 4.2 + q), z = Math.max(front(0, 1.1) + 0.16, 0.26)
      put('r', [-0.13, 1.17 + hit(0), z], [0.3, -0.3, 0.9], [0, -1, -0.25], [-0.8, -0.9, -0.2], 'grip', false, 0.8); put('l', [0.13, 1.17 + hit(Math.PI), z], [-0.3, -0.3, 0.9], [0, -1, -0.25], [0.8, -0.9, -0.2], 'grip', false, 0.8); break }
    // no drum on him: he beats it on his own thighs
    case 'slap': { const hit = (q: number) => 0.06 * up(ph * 4.2 + q), y = hip - 0.02
      put('r', [-0.15, y + hit(0), 0.13], [0.12, -0.75, 0.6], [0, -0.6, -0.8], [-0.7, -0.2, -1], 'laid', false, 0); put('l', [0.15, y + hit(Math.PI), 0.13], [-0.12, -0.75, 0.6], [0, -0.6, -0.8], [0.7, -0.2, -1], 'laid', false, 0); break }
    // between the two hands at his chest, and up to his eye now and then (`camera` is held in front of the face, not in it)
    case 'camera': { const e = i.beat, eye = (A.p.eye_l?.y ?? A.p.head!.y + 0.04 * A.k) / A.k, zf = ((A.p.eye_l?.z ?? 0.13 * A.k)) / A.k, z0 = Math.max(front(0, 1.12) + 0.09, 0.2)
      const y = 1.1 + (eye - 0.075 - 1.1) * e, z = z0 + (zf + 0.075 - z0) * e
      pair([-0.095, y, z], [0.3, 0.62, 0.72], [0.92, 0.1, -0.35], [-0.8, -1, 0], 'hold', false, 0.9 + 0.1 * e); break }
    case 'watch': put('l', [0.05, 1.16, Math.max(front(0, 1.16) + 0.12, 0.24)], [-1, 0.06, 0.1], [0, -0.75, -0.65], [0.7, -1, 0], 'rest', false, 0.9); H.l.w = i.beat; break
    // the right hand on the hip, the fingers forward; the left hangs
    case 'hip': { const y = hip + 0.075; put('r', [-(wide(y) + 0.022), y, -0.035], [0.42, -0.42, 0.8], [0.9, -0.05, -0.45], [-1, 0.1, -0.55], 'laid', true, 0.2); break }
    case 'open': { const b = 0.03 * Math.sin(i.g * 2.6 + i.seed); pair([-0.29 - b, 1.06 + b * 0.6, 0.27], [-0.3, 0.12, 0.95], [0.4, 0.9, 0.1], [-0.35, -1, -0.5], 'open'); break }
    // the arm straight out from its shoulder; to his left he points with the left hand (a right arm across the chest is a shield)
    case 'point': { const y = Math.max(-1.2, Math.min(1.2, i.yaw)), s: Side = y > 0.35 ? 'l' : 'r', d = signOf(s), sx = Math.sin(y), cz = Math.cos(y)
      put(s, [d * sh + 0.508 * sx, 1.41, 0.01 + 0.508 * cz], [sx, 0.05, cz], [-d * 0.55 * cz, -1, 0.55 * d * sx], [d * 0.6, -1, -0.2], 'point', false, 0.7); break }
    case 'shrug': pair([-0.33, 1.12, 0.21], [-0.62, 0.2, 0.76], [0.2, 0.98, 0.1], [-0.3, -1, -0.4], 'open'); break
    case 'lift': pair([-0.24, 1.76, 0.12], [0.02, 1, 0.05], [0.9, 0, 0.35], [-1, 0.1, 0.35], 'fist', false, 1); break
    case 'thumb': { const j = 0.03 * up(i.g * 3.1); put('r', [-0.17, 1.17, 0.33 + j], [0.12, 0.12, 1], [1, 0.02, 0], [-0.5, -1, -0.3], 'thumb'); break }
    case 'give': put('r', [-0.13, 1.08, 0.36], [0.1, 0.06, 1], [0.12, 1, 0], [-0.4, -1, -0.4], 'cup'); break
    // his hands on the child's shins, in front of his own shoulders
    case 'carryKid': pair([-0.155, 1.31, front(0.1, 1.31) + 0.085], [0.42, 0.86, -0.1], [0.55, -0.2, -0.8], [-0.7, -1, 0.15], 'hold', true, 1); break
    case 'play': put('r', [-0.1 + Math.sin(i.g * 0.9 + i.seed) * 0.08, 0.97, 0.33], [0.2, -0.3, 0.93], [0.15, -0.9, -0.35], [-0.5, -1, -0.4], 'pinch', false, 0.9); break
    // the cigarette between his fingers at his side, and now and then at his lips (`beat`): the hand comes up in front of the face
    case 'smoke': { const e = i.beat, m = mouth(), l = (a: number, b: number) => a + (b - a) * e
      put('r', [l(-0.27, -0.075), l(0.98, m.y - 0.13), l(0.2, m.z + 0.09)], [l(0.12, 0.42), l(0.1, 0.86), l(1, -0.28)], [l(0.96, 0.3), l(-0.2, 0.05), l(0, -0.95)], [l(-0.6, -0.8), -1, l(-0.7, 0.1)], 'smoke', false, 0.8 + 0.2 * e); break }
    // the bottle by its neck's foot at his belly, and up for a mouthful
    case 'beer': { const e = i.beat, m = mouth(), l = (a: number, b: number) => a + (b - a) * e, z = Math.max(front(0.12, 1.08) + 0.13, 0.24)
      put('r', [l(-0.19, -0.095), l(1.07, m.y + 0.02), l(z, m.z + 0.135)], [l(0.3, 1), l(0.05, 0), l(0.95, 0)], [l(0.95, 0), l(0, -0.86), l(-0.3, 0.5)], [l(-0.5, -1), l(-1, -0.45), l(-0.4, 0)], 'grip', false, 0.85 + 0.15 * e); break }
    // on his thighs when he sits: laid from the thigh bones where they are (settle.ts)
    case 'lap': break
  }
  return out
}
