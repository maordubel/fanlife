/**
 * LIFE · cloth that bends with the body in it. The bodies' garments took their bone weights from the nearest skin, so where
 * the arm meets the side and where a skirt hangs between two legs, neighbours in the cloth followed different bones: a sleeve
 * tore into slivers when the arm went up and a skirt fell into shards when its wearer sat down (owner, 24.12.2026).
 *
 * Read once per file, on the shared asset, before anybody wears it: round the shoulder the weights are evened out along the
 * cloth itself, and the skin under it follows the same bones (or it came through the sleeve); a skirt hangs from the hips, is
 * shared by the two thighs from side to side, and carries three morphs: `lap`, how it lies on somebody who sits, and `step_l` /
 * `step_r`, how it is drawn from the knee in front to the one behind when he strides. The meshes keep their shape, their triangles and their storage.
 */
import * as THREE from 'three'
import {anatomyOf} from './anatomy'

const GARMENT = /^tint_top$|^tint_trim$|clothes|^lod$/i, UNDER = /^skin|^tint_inner$/i
/** how many times a weight is averaged with its neighbours in the cloth */
const ROUNDS = 9
const v = new THREE.Vector3()
type Piece = {m: THREE.SkinnedMesh; at: Int32Array}
/** the skirt's morphs: sitting, and a stride with the left or the right leg in front (by the sine between the two thighs) */
export const LAP = 'lap', STEP_L = 'step_l', STEP_R = 'step_r'
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function easeCloth(scene: THREE.Object3D): number {
  const A = anatomyOf(scene); if (!A) return 0
  scene.updateMatrixWorld(true); const inv = scene.matrixWorld.clone().invert()
  const pieces: Piece[] = [], skins: THREE.SkinnedMesh[] = [], key = new Map<number, number>(), pos: number[] = [], names: string[] = [], slot = new Map<string, number>(), low = new Set<number>()
  scene.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.geometry.index) return
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material)?.name ?? ''; if (UNDER.test(mat) && !/head/i.test(m.name)) skins.push(m); if (!GARMENT.test(mat)) return
    const p = m.geometry.getAttribute('position'), at = new Int32Array(p.count); m.skeleton.update()
    for (let i = 0; i < p.count; i++) { m.applyBoneTransform(i, v.fromBufferAttribute(p, i)); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv)
      const k = (Math.round(v.x * 4000) + 8192) * 268435456 + (Math.round(v.y * 4000) + 8192) * 16384 + Math.round(v.z * 4000) + 8192; let n = key.get(k); if (n === undefined) { n = pos.length / 3; key.set(k, n); pos.push(v.x, v.y, v.z) } at[i] = n }
    const J = m.geometry.getAttribute('skinIndex'), w = m.geometry.getAttribute('skinWeight'), used = new Uint8Array(m.skeleton.bones.length)
    for (let i = 0; i < p.count; i++) for (let c = 0; c < 4; c++) if (w.getComponent(i, c) > 0) used[J.getComponent(i, c)] = 1
    m.skeleton.bones.forEach((b, i) => { if ((used[i] || /^(pelvis|thigh_)/.test(b.name)) && !slot.has(b.name)) { slot.set(b.name, names.length); names.push(b.name) } })
    pieces.push({m, at})
    // the far body is one mesh: its tint mask says which of it is the garment on top
    const mask = /^lod$/i.test(mat) ? m.geometry.getAttribute('color') : null
    for (let i = 0; i < p.count; i++) if (mask && mask.getX(i) < 0.4 && mask.getZ(i) < 0.4) low.add(at[i]!)
    if (mask) skins.push(m) })
  if (!pieces.length) return 0
  const N = pos.length / 3, B = names.length, is = (re: RegExp) => names.map(n => re.test(n))
  const arm = is(/^upperarm/), hand = is(/^(lowerarm|hand|index|middle|ring|pinky|thumb)/), leg = is(/^(thigh|calf|foot|ball)/)
  let W = new Float32Array(N * B); const seen = new Uint8Array(N), near: number[][] = Array.from({length: N}, () => []), mine = new Uint8Array(N)
  const cross: number[] = [], whole: Int32Array[] = []
  for (const {m, at} of pieces) { const had = cross.length, J = m.geometry.getAttribute('skinIndex'), w = m.geometry.getAttribute('skinWeight'), I = m.geometry.index!, to = m.skeleton.bones.map(b => slot.get(b.name) ?? -1)
    for (let i = 0; i < at.length; i++) { const n = at[i]!; if (seen[n]) continue; seen[n] = 1; for (let c = 0; c < 4; c++) { const x = w.getComponent(i, c); if (x > 0) W[n * B + to[J.getComponent(i, c)]!]! += x } }
    for (let f = 0; f + 2 < I.count; f += 3) { const t = [at[I.getX(f)]!, at[I.getX(f + 1)]!, at[I.getX(f + 2)]!], X = t.map(n => pos[n * 3]!), y = t.reduce((q, n) => q + pos[n * 3 + 1]!, 0) / 3
      // cloth from one leg to the other below the crotch: a skirt (trousers have none there)
      if (Math.min(...X) < 1e-3 && Math.max(...X) > -1e-3 && y < A.hipY - 0.18 * A.k && y > A.hipY - 0.5 * A.k) cross.push(t[0]!)
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { const p = at[I.getX(f + a)]!, q = at[I.getX(f + b)]!; if (p !== q) { near[p]!.push(q); near[q]!.push(p) } } }
    // (a skirt that is its own piece brings its lining and the flaps of its slit)
    if (cross.length > had + 3 && !/^lod$/i.test((Array.isArray(m.material) ? m.material[0]! : m.material).name)) whole.push(at) }
  // the skirt is all the cloth that hangs together with it, up to the waist
  if (cross.length > 3) for (const at of whole) for (const n of at) cross.push(n)
  if (cross.length > 3) while (cross.length) { const n = cross.pop()!; if (mine[n] || pos[n * 3 + 1]! > A.hipY + 0.05 * A.k) continue; mine[n] = 2; for (const q of near[n]!) if (!mine[q]) cross.push(q) }
  // the shoulder: whatever is held by the arm and the trunk both, and three neighbours round it
  const L = slot.get('thigh_l'), R = slot.get('thigh_r'), P = slot.get('pelvis')
  for (let n = 0; n < N; n++) { if (mine[n] === 2) continue; let a = 0, h = 0, l = 0; for (let b = 0; b < B; b++) { const x = W[n * B + b]!; if (arm[b]) a += x; if (hand[b]) h += x; if (leg[b]) l += x } if (a > 0.03 && a < 0.97 && h < 0.05 && l < 0.05) mine[n] = 1 }
  for (let g = 0; g < 3; g++) { const add: number[] = []; for (let n = 0; n < N; n++) if (!mine[n] && near[n]!.some(q => mine[q] === 1)) { let l = 0, h = 0; for (let b = 0; b < B; b++) { if (leg[b]) l += W[n * B + b]!; if (hand[b]) h += W[n * B + b]! } if (l < 0.05 && h < 0.05) add.push(n) } for (const n of add) mine[n] = 1 }
  if (L !== undefined && R !== undefined && P !== undefined) for (let n = 0; n < N; n++) { if (mine[n] !== 2) continue
    const x = pos[n * 3]!, y = pos[n * 3 + 1]!, up = sm(A.hipY - 0.13 * A.k, A.hipY + 0.05 * A.k, y)
    const left = shareL(x, A.k); let kept = 0; for (let b = 0; b < B; b++) { if (leg[b] || b === P) W[n * B + b] = 0; else { W[n * B + b]! *= up; kept += W[n * B + b]! } }
    const rest = Math.max(0, 1 - kept); W[n * B + P] = rest * up; W[n * B + L] = rest * (1 - up) * left; W[n * B + R] = rest * (1 - up) * (1 - left) }
  const sh: number[] = []; for (let n = 0; n < N; n++) if (mine[n] === 1) sh.push(n)
  for (let r = 0; r < ROUNDS; r++) { const O = new Float32Array(W); for (const n of sh) { const Q = near[n]!; if (!Q.length) continue; for (let b = 0; b < B; b++) { let s = 0; for (const q of Q) s += W[q * B + b]!; O[n * B + b] = 0.35 * W[n * B + b]! + 0.65 * s / Q.length } } W = O }
  let moved = 0
  for (const {m, at} of pieces) if (at.some(n => mine[n]!)) { moved += write(m, names, i => mine[at[i]!] ? W.subarray(at[i]! * B, at[i]! * B + B) : null); if (at.some(n => mine[n] === 2)) lap(m, at, mine, pos, A) }
  // what is under the shoulder's cloth, his skin and the shirt inside an open jacket, by the nearest of the cloth
  const cell = (low.size ? 0.1 : 0.04) * A.k, // (the far body's cloth has a point every few centimetres)
     grid = new Map<number, number[]>(), at3 = (x: number, y: number, z: number) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512
  for (let n = 0; n < N; n++) if (mine[n] === 1 && !low.has(n)) { const g = at3(pos[n * 3]!, pos[n * 3 + 1]!, pos[n * 3 + 2]!); (grid.get(g) ?? grid.set(g, []).get(g)!).push(n) }
  const row = new Float32Array(B)
  if (grid.size) for (const m of skins) { const p = m.geometry.getAttribute('position'), J = m.geometry.getAttribute('skinIndex'), w = m.geometry.getAttribute('skinWeight'), bones = m.skeleton.bones, on = pieces.find(x => x.m === m)?.at, skin = /^skin/i.test((Array.isArray(m.material) ? m.material[0]! : m.material).name); m.skeleton.update()
    write(m, names, i => { if (on && (!low.has(on[i]!) || mine[on[i]!] === 2)) return null
      m.applyBoneTransform(i, v.fromBufferAttribute(p, i)); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv)
      // (the neck belongs to the head beside it, which is not touched)
      if ((skin && Math.abs(v.x) < A.shoulderX * 0.6) || v.y < A.hipY + 0.1 * A.k) return null
      let s = 0, nearest = cell; row.fill(0)
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const n of grid.get(at3(v.x + x * cell, v.y + y * cell, v.z + z * cell)) ?? []) { const d = Math.hypot(pos[n * 3]! - v.x, pos[n * 3 + 1]! - v.y, pos[n * 3 + 2]! - v.z); if (d >= cell) continue; nearest = Math.min(nearest, d); const k = 1 / (d * d + 4e-5); s += k; for (let b = 0; b < B; b++) row[b]! += W[n * B + b]! * k }
      const k = 1 - sm(0.45 * cell, cell, nearest); if (!s || k < 0.02) return null
      for (let b = 0; b < B; b++) row[b]! *= k / s
      for (let c = 0; c < 4; c++) { const b = slot.get(bones[J.getComponent(i, c)]!.name); if (b !== undefined) row[b]! += w.getComponent(i, c) * (1 - k) }
      return row }) }
  // the waist of a skirt goes under what he wears over it, or it comes through in patches
  const tops = pieces.filter(x => /^tint_top$/i.test((Array.isArray(x.m.material) ? x.m.material[0]! : x.m.material).name)), waist = pieces.filter(x => whole.includes(x.at) && !tops.includes(x))
  if (tops.length && waist.length) { let hem = 9; const ring = new Map<number, number>(), way = (x: number, z: number) => Math.floor((Math.atan2(x, z) / Math.PI + 1) * 12) % 24
    for (const {at} of tops) for (const n of new Set(at)) { const x = pos[n * 3]!, y = pos[n * 3 + 1]!; if (Math.abs(x) > A.shoulderX) continue; hem = Math.min(hem, y); const a = way(x, pos[n * 3 + 2]!); ring.set(a, Math.min(ring.get(a) ?? 9, y)) }
    for (const {m, at} of waist) tuck(m, () => true, (i, o) => { const n = at[i]! * 3; o.set(pos[n]!, pos[n + 1]!, pos[n + 2]!); return sm(0.004 * A.k, 0.03 * A.k, o.y - (ring.get(way(o.x, o.z)) ?? hem)) * 1.6 }, A.k) }
  // and room between the two on the far body: a shirt under an open jacket
  const over = new Map<number, number[]>(), top = pieces.filter(x => /^(tint_top|lod)$/i.test((Array.isArray(x.m.material) ? x.m.material[0]! : x.m.material).name)), put = (n: number) => { const g = at3(pos[n * 3]!, pos[n * 3 + 1]!, pos[n * 3 + 2]!); (over.get(g) ?? over.set(g, []).get(g)!).push(n) }
  const lies = (x: number, y: number, z: number) => { let d = cell; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const n of over.get(at3(x + a * cell, y + b * cell, z + c * cell)) ?? []) d = Math.min(d, Math.hypot(pos[n * 3]! - x, pos[n * 3 + 1]! - y, pos[n * 3 + 2]! - z)); return 1 - sm(0.6 * cell, cell, d) }
  const shirts = skins.filter(m => /^lod$/i.test((Array.isArray(m.material) ? m.material[0]! : m.material).name))
  if (shirts.length) { for (const {at} of top) for (const n of new Set(at)) if (!low.has(n)) put(n)
    for (const m of shirts) { const p = m.geometry.getAttribute('position'), c = pieces.find(x => x.m === m) ? m.geometry.getAttribute('color') : null; m.skeleton.update()
      tuck(m, i => !c || c.getY(i) > 0.5, (i, o) => { m.applyBoneTransform(i, o.fromBufferAttribute(p, i)); o.applyMatrix4(m.matrixWorld).applyMatrix4(inv); const u = o.y > A.shoulderY - 0.02 * A.k ? 0 : lies(o.x, o.y, o.z); o.z += 0.02 * A.k; return u }, A.k) } }
  return moved
}

/** new weights onto a mesh, in the attribute's own storage and adding up to exactly one: a weight short by a rounding pulls the point to the ground */
function write(m: THREE.SkinnedMesh, names: string[], of: (i: number) => Float32Array | null): number {
  const J = m.geometry.getAttribute('skinIndex').clone() as THREE.BufferAttribute, w = m.geometry.getAttribute('skinWeight').clone() as THREE.BufferAttribute, own = new Map(m.skeleton.bones.map((b, i) => [b.name, i]))
  const full = w.normalized ? (w.array instanceof Uint8Array ? 255 : 65535) : 0; let moved = 0
  for (let i = 0; i < w.count; i++) { const W = of(i); if (!W) continue
    const top: [number, number][] = []; for (let b = 0; b < W.length; b++) { const x = W[b]!, j = x > 0.004 ? own.get(names[b]!) : undefined; if (j !== undefined) top.push([x, j]) }
    top.sort((a, b) => b[0] - a[0]); top.length = Math.min(4, top.length); let s = 0; for (const t of top) s += t[0]; if (!(s > 0)) continue; moved++
    let left = full || 1; for (let c = 3; c >= 0; c--) { const t = top[c], x = !t ? 0 : c === 0 ? left : full ? Math.round(t[0] / s * full) : t[0] / s; left -= x; w.array[i * 4 + c] = x; J.array[i * 4 + c] = t ? t[1] : 0 } }
  if (moved) { m.geometry.setAttribute('skinIndex', J); m.geometry.setAttribute('skinWeight', w) }
  return moved
}

/** how much of the skirt at `x` the left thigh carries */
const shareL = (x: number, k: number) => sm(-0.09 * k, 0.09 * k, x)
/** the skirt of somebody who sits: it lies along the thighs, over them and under them, instead of standing off them as it hangs */
function lap(m: THREE.SkinnedMesh, at: Int32Array, mine: Uint8Array, pos: number[], A: NonNullable<ReturnType<typeof anatomyOf>>): void {
  const p = m.geometry.getAttribute('position'), n = p.count; if (m.geometry.morphAttributes.position?.length) return
  // from the body's space back to the file's own numbers (a packed file keeps its scale in the skeleton)
  const inv = toFile(m)
  const d = new Float32Array(n * 3), sl = new Float32Array(n * 3), sr = new Float32Array(n * 3), H = A.p.thigh_l!, K = A.p.calf_l!
  for (let i = 0; i < n; i++) { const g = at[i]!; if (mine[g] !== 2) continue
    const x = pos[g * 3]!, y = pos[g * 3 + 1]!, z = pos[g * 3 + 2]!, low = sm(A.hipY + 0.02 * A.k, A.hipY - 0.14 * A.k, y); if (low <= 0) continue
    const t = Math.max(0, Math.min(1, (H.y - y) / (H.y - K.y))), cz = H.z + (K.z - H.z) * t, r = (A.thigh + (A.knee - A.thigh) * t) * 1.08, wide = A.hipX + r
    const dz = z - cz, over = Math.max(-1, Math.min(1, x / wide)), tz = Math.sign(dz) * Math.min(Math.abs(dz), r * Math.sqrt(Math.max(0.12, 1 - over * over * 0.8))), tx = Math.sign(x) * Math.min(Math.abs(x), wide)
    v.set((tx - x) * low, 0, (tz - dz) * low).applyMatrix4(inv); d[i * 3] = v.x; d[i * 3 + 1] = v.y; d[i * 3 + 2] = v.z
    // striding: in front it hangs from the leg in front all the way across to the other hip, behind from the leg behind.
    // (left to the thighs alone it split at the middle and the inside of the knee came through)
    const L = shareL(x, A.k), face = Math.max(-1, Math.min(1, dz / (0.05 * A.k))), h = (H.y - y) * low
    const reach = (from: number) => Math.max(0, Math.min(1, (from + 0.17 * A.k) / (0.16 * A.k)))
    const lF = reach(x) - L, rF = reach(-x) - (1 - L)
    // (cloth that stands off the leg is not swung up with it: the hem stays level)
    const level = -dz * 0.5 * (2 * L - 1) * low
    // and what is drawn along by a knee goes up with it a little
    const lift = 0.35 * h * Math.abs(face), rise = lift * Math.max(0, face > 0 ? lF : rF), riseR = lift * Math.max(0, face > 0 ? rF : lF)
    const put = (o: Float32Array, z: number, y: number) => { v.set(0, y, z).applyMatrix4(inv); o[i * 3] = v.x; o[i * 3 + 1] = v.y; o[i * 3 + 2] = v.z }
    put(sl, face > 0 ? Math.max(0, lF) * h * face : Math.max(0, rF) * h * face, level + rise); put(sr, face > 0 ? Math.max(0, rF) * h * face : Math.max(0, lF) * h * face, riseR - level) }
  m.geometry.morphAttributes.position = ([[LAP, d], [STEP_L, sl], [STEP_R, sr]] as const).map(([name, a]) => { const b = new THREE.BufferAttribute(a, 3); b.name = name; return b }); m.geometry.morphTargetsRelative = true; m.updateMorphTargets()
}
/** a direction in the body's metres to the numbers of a mesh's own file */
export function toFile(m: THREE.SkinnedMesh): THREE.Matrix4 {
  const O = new THREE.Vector3(), E = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], scale = rootInverse(m)
  const go = (q: THREE.Vector3) => { m.applyBoneTransform(0, q); return q.applyMatrix4(m.matrixWorld).applyMatrix4(scale) }
  go(O); for (const e of E) go(e).sub(O); return new THREE.Matrix4().makeBasis(E[0]!, E[1]!, E[2]!).invert()
}
/** the shirt inside a far body's jacket lies as near under it as a millimetre; under the jacket's cloth it goes `IN` deeper, or it comes through when he folds his arms */
const IN = 0.012
function tuck(m: THREE.SkinnedMesh, inner: (i: number) => boolean, at: (i: number, out: THREE.Vector3) => number, k: number): void {
  const p = m.geometry.getAttribute('position').clone() as THREE.BufferAttribute, inv = toFile(m), d = new THREE.Vector3(); let n = 0
  for (let i = 0; i < p.count; i++) { if (!inner(i)) continue; const under = at(i, d); if (under <= 0) continue; d.set(d.x, 0, d.z); if (d.lengthSq() < 1e-6) continue
    d.normalize().multiplyScalar(-IN * k * under).applyMatrix4(inv); p.setXYZ(i, p.getX(i) + d.x, p.getY(i) + d.y, p.getZ(i) + d.z); n++ }
  if (n) m.geometry.setAttribute('position', p)
}
const rootInverse = (o: THREE.Object3D) => { let r = o; while (r.parent) r = r.parent; return r.matrixWorld.clone().invert() }
