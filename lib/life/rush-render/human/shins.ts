/**
 * LIFE · a leg between the sock and the hem. Some dressed bodies were exported with the skin mask of long trousers and then given
 * a skirt or shorts: ten centimetres of the leg are not in the file, and the mother walked on two socks (found 24.12.2026 by the
 * pose bench). Read once per file: where a leg has nothing on it between the ankle and the hem, the skin that is there goes on up
 * under the cloth, a calf where a calf is, on the body's own bones and in the body's own skin.
 */
import * as THREE from 'three'
import {anatomyOf, SIDES} from './anatomy'
import {toFile} from './cloth'

const STEP = 0.012, ROUND = 14
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const v = new THREE.Vector3()
type Part = {m: THREE.SkinnedMesh; at: Float32Array; skin: boolean}

/** the legs of the body in `scene` made whole; how many needed it */
export function wholeLegs(scene: THREE.Object3D): number {
  const A = anatomyOf(scene); if (!A) return 0
  scene.updateMatrixWorld(true); const inv = scene.matrixWorld.clone().invert(), parts: Part[] = [], k = A.k
  scene.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.geometry.index || /^(Acc_|Hair|Brows|Lashes|Eyes|Teeth|Tongue|Head)/.test(m.name)) return
    const P = m.geometry.getAttribute('position'), at = new Float32Array(P.count * 3); m.skeleton.update()
    for (let i = 0; i < P.count; i++) { m.applyBoneTransform(i, v.fromBufferAttribute(P, i)); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv).toArray(at, i * 3) }
    parts.push({m, at, skin: m.name === 'Body'}) })
  // the far body is one mesh with everything on it
  const host = parts.find(x => x.skin) ?? (parts.length === 1 ? parts[0] : undefined); if (!host) return 0
  const bones = host.m.skeleton.bones.map(b => b.name), bins = Math.ceil(A.hipY / (STEP * k)), add: {p: number[]; n: number[]; w: number[]; like: number[]; tri: number[]}[] = []
  for (const s of SIDES) {
    const H = A.p['thigh_' + s]!, K = A.p['calf_' + s]!, F = A.p['foot_' + s]!, calf = bones.indexOf('calf_' + s), thigh = bones.indexOf('thigh_' + s); if (calf < 0 || thigh < 0) return 0
    const on = new Uint8Array(bins), sign = Math.sign(H.x), axis = (y: number, out: THREE.Vector3) => y < K.y ? out.lerpVectors(F, K, (y - F.y) / (K.y - F.y)) : out.lerpVectors(K, H, (y - K.y) / (H.y - K.y))
    for (const {m, at} of parts) { const I = m.geometry.index!; for (let f = 0; f + 2 < I.count; f += 3) { let lo = 9, hi = -9, x = 0; for (let c = 0; c < 3; c++) { const i = I.getX(f + c) * 3; lo = Math.min(lo, at[i + 1]!); hi = Math.max(hi, at[i + 1]!); x += at[i]! } if (x * sign < 0) continue; for (let b = Math.max(0, Math.floor(lo / (STEP * k))); b <= hi / (STEP * k) && b < bins; b++) on[b] = 1 } }
    let a = Math.ceil((F.y + 0.03 * k) / (STEP * k)); while (a < bins && on[a]) a++
    let b = a; while (b < bins && !on[b]) b++
    if (b >= bins || b === a) continue
    // the last ring of what is there: how thick he is, and whose colour the rest takes
    const y0 = a * STEP * k, y1 = Math.min(H.y - 0.06 * k, b * STEP * k + 0.07 * k), c = new THREE.Vector3(), last: [number, number, number, number][] = []; let r0 = 0, ox = 0, oz = 0
    for (let i = 0; i < host.at.length / 3; i++) { const x = host.at[i * 3]!, y = host.at[i * 3 + 1]!, z = host.at[i * 3 + 2]!; if (x * sign < 0 || y > y0 + 0.01 * k || y < y0 - 0.075 * k) continue
      axis(y, c); if (Math.hypot(x - c.x, z - c.z) > 0.08 * k) continue; last.push([x - c.x, z - c.z, i, y0 - y]) }
    if (last.length < 6) continue
    // (the calf lies behind the line of the joints: the ring has a middle of its own)
    const X = last.map(q => q[0]), Z = last.map(q => q[1]); ox = (Math.min(...X) + Math.max(...X)) / 2; oz = (Math.min(...Z) + Math.max(...Z)) / 2; for (const q of last) r0 += Math.hypot(q[0] - ox, q[1] - oz) / last.length
    // all the way round: how far out it is there, and the point whose skin goes on up
    const own = Array.from({length: ROUND}, (_, j) => { const th = j / ROUND * Math.PI * 2, near = last.map(q => ({q, off: Math.abs(Math.atan2(Math.sin(Math.atan2(q[0] - ox, q[1] - oz) - th), Math.cos(Math.atan2(q[0] - ox, q[1] - oz) - th)))})).filter(e => e.off < 0.5)
      return near.length ? {r: Math.max(...near.map(e => Math.hypot(e.q[0] - ox, e.q[1] - oz))), i: near.sort((e, f) => e.off + e.q[3] * 8 - f.off - f.q[3] * 8)[0]!.q[2]} : {r: r0, i: last[0]![2]} })
    // (the mask was cut on the slant: start under the lowest of its edge)
    const low = Math.max(-0.09 * k, -Math.max(...Array.from({length: 8}, (_, j) => { const th = (j + 0.5) / 8 * Math.PI * 2 - Math.PI, d = last.filter(q => Math.abs(Math.atan2(q[0] - ox, q[1] - oz) - th) < Math.PI / 8).map(q => q[3]); return d.length ? Math.min(...d) : 0 })) - 0.026 * k), yS = y0 + low
    const p: number[] = [], n: number[] = [], w: number[] = [], tri: number[] = [], rings = Math.max(8, Math.ceil((y1 - yS) / (0.015 * k))), hem = b * STEP * k, full = 0.047 * k * Math.max(0.85, Math.min(1.15, r0 / (0.036 * k)))
    for (let i = 0; i <= rings; i++) { const y = yS + (y1 - yS) * i / rings, t = (y - F.y) / (K.y - F.y); axis(y, c)
      for (let j = 0; j < ROUND; j++) { const th = j / ROUND * Math.PI * 2, front = Math.cos(th), knee = Math.exp(-(((t - 1) / 0.13) ** 2)), belly = Math.exp(-(((t - 0.7) / 0.25) ** 2))
        const shape = full * (0.92 + 0.05 * knee * (1 + front) + 0.2 * belly * (0.55 - 0.75 * front) + 0.12 * Math.max(0, t - 1)), up = ss(yS + 0.03 * k, y0 + 0.09 * k, y), r = ((own[j]!.r + (0.004 * ss(yS, yS + 0.026 * k, y) - 0.002) * k) * (1 - up) + shape * up) * (1 - 0.2 * ss(hem, hem + 0.05 * k, y))
        const off = 1 - 0.8 * ss(y0, y0 + 0.16 * k, y); p.push(c.x + ox * off + Math.sin(th) * r, y, c.z + oz * off + front * r); n.push(Math.sin(th), 0, front); const high = ss(0.82, 1.18, t); w.push(1 - high, high)
        if (i) { const q = (i - 1) * ROUND + j, e = (i - 1) * ROUND + (j + 1) % ROUND; tri.push(q, e, q + ROUND, e, e + ROUND, q + ROUND) } } }
    add.push({p, n, w, like: own.map(q => q.i), tri})
    Object.assign(add.at(-1)!, {bones: [calf, thigh]})
  }
  if (add.length) sew(host.m, add as (typeof add[number] & {bones: [number, number]})[], inv)
  return add.length
}

/** more of a mesh, in its own attributes: the new points look like the point they go on from */
function sew(m: THREE.SkinnedMesh, add: {p: number[]; n: number[]; w: number[]; like: number[]; tri: number[]; bones: [number, number]}[], inv: THREE.Matrix4): void {
  const g = m.geometry, N = g.getAttribute('position').count, more = add.reduce((s, x) => s + x.p.length / 3, 0), out = new THREE.BufferGeometry(); out.name = g.name; out.userData = g.userData
  const file = toFile(m), O = m.applyBoneTransform(0, new THREE.Vector3()).applyMatrix4(m.matrixWorld).applyMatrix4(inv)
  for (const [name, a] of Object.entries(g.attributes)) { const S = a.itemSize, real = name === 'position' || name === 'normal', arr = real ? new Float32Array((N + more) * S) : new (a.array.constructor as Float32ArrayConstructor)((N + more) * S), b = new THREE.BufferAttribute(arr, S, real ? false : a.normalized)
    for (let i = 0; i < N; i++) for (let c = 0; c < S; c++) b.setComponent(i, c, a.getComponent(i, c))
    let at = N; for (const x of add) for (let i = 0; i < x.p.length / 3; i++, at++) {
      if (name === 'position') { v.fromArray(x.p, i * 3).sub(O).applyMatrix4(file); b.setXYZ(at, v.x, v.y, v.z) }
      else if (name === 'normal') { v.fromArray(x.n, i * 3).transformDirection(file); b.setXYZ(at, v.x, v.y, v.z) }
      else if (name === 'skinIndex') b.setXYZW(at, x.bones[0], x.bones[1], 0, 0)
      else if (name === 'skinWeight') b.setXYZW(at, x.w[i * 2]!, x.w[i * 2 + 1]!, 0, 0)
      else for (let c = 0; c < S; c++) b.setComponent(at, c, a.getComponent(x.like[i % ROUND]!, c)) }
    out.setAttribute(name, b) }
  const I = g.index!, idx = new Uint32Array(I.count + add.reduce((s, x) => s + x.tri.length, 0)); for (let i = 0; i < I.count; i++) idx[i] = I.getX(i)
  let q = I.count, from = N; for (const x of add) { for (const t of x.tri) idx[q++] = from + t; from += x.p.length / 3 }
  out.setIndex(new THREE.BufferAttribute(N + more < 65536 ? new Uint16Array(idx) : idx, 1))
  for (const [name, list] of Object.entries(g.morphAttributes)) out.morphAttributes[name as 'position'] = list!.map(a => { const b = new THREE.BufferAttribute(new Float32Array((N + more) * a.itemSize), a.itemSize); b.name = a.name; for (let i = 0; i < N; i++) for (let c = 0; c < a.itemSize; c++) b.setComponent(i, c, a.getComponent(i, c)); return b })
  out.morphTargetsRelative = g.morphTargetsRelative; m.geometry = out
}
