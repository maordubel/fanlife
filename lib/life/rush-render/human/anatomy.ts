/**
 * LIFE · what a body is, measured once from the body itself (owner, 24.12.2026: hands tangled in front of him, hands inside
 * a woman's hip, "work thoroughly on everything about movement and hands"). A hand used to know one thing, the point its wrist
 * goes to; it did not know where his belly ends, which way his palm faces or which way his elbow bends.
 *
 * Everything here is in the MODEL's own space: metres of the body as it was built, x to his left, y up, z the way he faces.
 *   - the joints where they stand in the bind pose, and how each is turned;
 *   - his trunk in slices from the crotch to the collarbone: how wide, how far in front and behind (his clothes included);
 *   - his thighs, and whether cloth hangs between his legs (a skirt has no pockets and no gap to put a hand in).
 * Read on the shared asset, never on a posed person: one measure per file, kept as long as the file is.
 */
import * as THREE from 'three'

export type V3 = THREE.Vector3
export type Side = 'l' | 'r'
export const SIDES: readonly Side[] = ['l', 'r']
/** +1 on his left, −1 on his right */
export const signOf = (s: Side) => s === 'l' ? 1 : -1
const TRUNK = ['pelvis', 'spine_01', 'spine_02', 'spine_03'] as const
export const FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'] as const
const SLICES = 18
/** the trunk's section is between an ellipse and a box */
const SQUARE = 2.5

export type Anatomy = {
  /** his height against a man of 1.75 m */
  k: number
  /** bind position and turn of every bone that is posed */
  p: Record<string, V3>; q: Record<string, THREE.Quaternion>
  /** bind turn of a bone under its parent (the fingers are posed from it) */
  rest: Record<string, THREE.Quaternion>
  /** which way an elbow (a knee) folds, the way the palm faces, the way the hand points, per side */
  hinge: Record<string, V3>; palm: Record<Side, V3>; point: Record<Side, V3>
  hipY: number; shoulderY: number; shoulderX: number; hipX: number; hand: number
  /** the trunk's slices, bottom up: half width, front, back (z), from `y0` every `dy` */
  y0: number; dy: number; half: Float32Array; front: Float32Array; back: Float32Array
  thigh: number; knee: number
  skirt: boolean
}

const cache = new WeakMap<THREE.Object3D, Anatomy | null>()
const v = new THREE.Vector3(), a1 = new THREE.Vector3(), b1 = new THREE.Vector3()

/** the measures of the body in `scene` (an asset's own scene, standing in its bind pose); null when it is not one of ours */
export function anatomyOf(scene: THREE.Object3D): Anatomy | null {
  let A = cache.get(scene)
  if (A === undefined) { try { A = measure(scene) } catch { A = null } cache.set(scene, A) }
  return A
}

function measure(scene: THREE.Object3D): Anatomy | null {
  scene.updateMatrixWorld(true)
  const inv = scene.matrixWorld.clone().invert(), invQ = scene.getWorldQuaternion(new THREE.Quaternion()).invert()
  const p: Anatomy['p'] = {}, q: Anatomy['q'] = {}, rest: Anatomy['rest'] = {}
  scene.traverse(o => { if (!(o as THREE.Bone).isBone) return
    p[o.name] = o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv); q[o.name] = o.getWorldQuaternion(new THREE.Quaternion()).premultiply(invQ); rest[o.name] = o.quaternion.clone() })
  for (const n of [...TRUNK, 'upperarm_l', 'lowerarm_l', 'hand_l', 'thigh_l', 'calf_l', 'foot_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_r', 'calf_r', 'foot_r', 'middle_01_l', 'index_01_l', 'pinky_01_l', 'middle_01_r', 'index_01_r', 'pinky_01_r', 'neck_01', 'head']) if (!p[n]) return null
  const hinge: Anatomy['hinge'] = {}, palm = {} as Anatomy['palm'], point = {} as Anatomy['point']
  for (const s of SIDES) {
    for (const [u, l, e, back] of [['upperarm_', 'lowerarm_', 'hand_', 1], ['thigh_', 'calf_', 'foot_', -1]] as const) {
      const h = a1.subVectors(p[l + s]!, p[u + s]!).cross(b1.subVectors(p[e + s]!, p[l + s]!))
      // (a leg modelled dead straight still folds backwards: its hinge is the figure's own side axis)
      hinge[u + s] = h.length() > 2e-3 || back > 0 ? h.clone().normalize() : new THREE.Vector3(1, 0, 0)
    }
    const f = p['middle_01_' + s]!.clone().sub(p['hand_' + s]!).normalize(), side = a1.subVectors(p['index_01_' + s]!, p['pinky_01_' + s]!)
    point[s] = f; palm[s] = new THREE.Vector3().crossVectors(f, side).multiplyScalar(signOf(s)).normalize()
  }
  const hipY = (p.thigh_l!.y + p.thigh_r!.y) / 2, shoulderY = (p.upperarm_l!.y + p.upperarm_r!.y) / 2
  // 1.426 is where the shoulders of the 1.75 m body stand
  const k = shoulderY / 1.426
  const y0 = hipY - 0.1 * k, dy = (p.neck_01!.y - 0.03 * k - y0) / (SLICES - 1)
  const half = new Float32Array(SLICES).fill(0), front = new Float32Array(SLICES).fill(-9), back = new Float32Array(SLICES).fill(9)
  let thigh = 0, knee = 0, between = 0
  scene.traverse(o => {
    const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || /^(Acc_|Hair|Head|Eyes|Brows|Lashes|Teeth|Tongue|Shoes)/.test(m.name)) return
    const pos = m.geometry.getAttribute('position'), J = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight'); if (!pos || !J || !W) return
    const kind = m.skeleton.bones.map(b => /^(pelvis|spine_)/.test(b.name) ? 1 : b.name.startsWith('clavicle') ? 2 : b.name.startsWith('thigh') ? 3 : b.name.startsWith('calf') ? 4 : 0)
    m.skeleton.update()
    const step = pos.count > 9000 ? 3 : pos.count > 4000 ? 2 : 1
    for (let i = 0; i < pos.count; i += step) {
      let trunk = 0, leg = 0
      for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c), t = kind[J.getComponent(i, c)]; if (t === 1 || t === 2) trunk += w; else if (t === 3 || t === 4) leg += w }
      if (trunk + leg < 0.6) continue
      m.applyBoneTransform(i, v.fromBufferAttribute(pos, i)); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv)
      if (leg > 0.3 && v.y < hipY - 0.12 * k) {
        for (const s of SIDES) { if (v.x * signOf(s) < 0) continue; const H = p['thigh_' + s]!, K = p['calf_' + s]!, t = (H.y - v.y) / (H.y - K.y); if (t > 1.1) continue
          const d = Math.hypot(v.x - (H.x + (K.x - H.x) * t), v.z - (H.z + (K.z - H.z) * t)); if (t < 0.5) thigh = Math.max(thigh, d); else if (t > 0.7) knee = Math.max(knee, d) }
        if (Math.abs(v.x) < 0.022 * k && v.y < hipY - 0.2 * k && v.y > hipY - 0.4 * k) between++
      }
      const f = (v.y - y0) / dy, n = Math.round(f); if (n < 0 || n >= SLICES || Math.abs(f - n) > 0.62) continue
      half[n] = Math.max(half[n]!, Math.abs(v.x)); front[n] = Math.max(front[n]!, v.z); back[n] = Math.min(back[n]!, v.z)
    }
  })
  // a slice nobody's cloth fell in takes its neighbour's
  for (let i = 0; i < SLICES; i++) if (half[i]! < 0.03 * k || front[i]! < back[i]!) { let j = i; while (j > 0 && (half[j]! < 0.03 * k || front[j]! < back[j]!)) j--; if (half[j]! < 0.03 * k) { j = i; while (j < SLICES - 1 && half[j]! < 0.03 * k) j++ } if (half[j]! < 0.03 * k) return null; half[i] = half[j]!; front[i] = front[j]!; back[i] = back[j]! }
  return {k, p, q, rest, hinge, palm, point, hipY, shoulderY, shoulderX: Math.abs(p.upperarm_l!.x), hipX: Math.abs(p.thigh_l!.x), hand: p.middle_01_l!.distanceTo(p.hand_l!),
    y0, dy, half, front, back, thigh: Math.min(0.13 * k, Math.max(0.07 * k, thigh)), knee: Math.min(0.1 * k, Math.max(0.05 * k, knee)), skirt: between > 6}
}

const at = (A: Anatomy, row: Float32Array, y: number) => { const f = Math.max(0, Math.min(SLICES - 1.001, (y - A.y0) / A.dy)), i = Math.floor(f), t = f - i; return row[i]! + (row[i + 1]! - row[i]!) * t }
/** half his width at a height (bind pose) */
export const halfAt = (A: Anatomy, y: number) => at(A, A.half, y)
/** the surface of his front (+1) or his back (−1) at a height, at `x` from the middle */
export function surfaceAt(A: Anatomy, x: number, y: number, face: 1 | -1): number {
  const h = at(A, A.half, y), f = at(A, A.front, y), b = at(A, A.back, y), c = (f + b) / 2, u = Math.min(0.96, Math.abs(x) / h)
  return c + face * ((f - b) / 2) * Math.pow(1 - Math.pow(u, SQUARE), 1 / SQUARE)
}
/** a ball of radius `r` at `p` (bind space) out of the trunk; how far it had to move */
export function outOfTrunk(A: Anatomy, p: V3, r: number): number {
  const top = A.y0 + A.dy * (SLICES - 1); if (p.y < A.y0 - r || p.y > top + r) return 0
  const h = at(A, A.half, p.y) + r, f = at(A, A.front, p.y) + r, b = at(A, A.back, p.y) - r, c = (f + b) / 2, d = (f - b) / 2
  const u = Math.abs(p.x) / h, w = Math.abs(p.z - c) / d, g = Math.pow(Math.pow(u, SQUARE) + Math.pow(w, SQUARE), 1 / SQUARE)
  if (g >= 1) return 0
  // out the nearer way: to the side for a hand at his side, forward (or back) for one before him
  const sx = p.x, sz = p.z, kx = (1 - u) * h, kz = (1 - w) * d, share = kz / Math.max(1e-6, kx + kz)
  const wx = share * share, wz = (1 - share) * (1 - share)
  for (let i = 0; i < 4; i++) {
    const uu = Math.abs(p.x) / h, ww = Math.abs(p.z - c) / d, gg = Math.pow(Math.pow(uu, SQUARE) + Math.pow(ww, SQUARE), 1 / SQUARE); if (gg >= 0.999) break
    p.x += Math.sign(p.x || 1) * (1 - gg) * h * wx * 1.6; p.z += Math.sign(p.z - c || 1) * (1 - gg) * d * wz * 1.6
  }
  return Math.hypot(p.x - sx, p.z - sz)
}
