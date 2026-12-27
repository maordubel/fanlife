/**
 * LIFE · ink on his skin (rule life-tattoo-room). A tattoo is a patch of his own skin: the triangles of the body under the
 * needle are taken as they are, lifted by a hair, and given the drawing as their picture, wrapped round the limb. So it
 * bends with the elbow, swells with nothing, and a sleeve that covers the arm covers it too. Nothing of the body is changed.
 * It is cut again only when the body is (a shirt that leaves the arm bare is another mesh), never by the frame.
 */
import * as THREE from 'three'
import {inkKey, type InkFacts, type InkMark, type InkPart} from '@/lib/life/hood/ink'
import {INK_H, INK_W, paintInk} from './inkArt'

/** the limb each part is on: from one joint to the next, where its middle is, how much of the limb it takes, and which way it looks (x: away from the body's middle, y: up, z: forward) */
type Seat = {from: string; to: string; mid: number; tall: number; look: readonly [number, number, number]; side: 1 | -1}
export const SEAT: Readonly<Record<InkPart, Seat>> = {
  foreL: {from: 'lowerarm_l', to: 'hand_l', mid: 0.42, tall: 0.56, look: [1, 0.7, -0.35], side: 1}, foreR: {from: 'lowerarm_r', to: 'hand_r', mid: 0.42, tall: 0.56, look: [1, 0.7, -0.35], side: -1},
  calfL: {from: 'calf_l', to: 'foot_l', mid: 0.36, tall: 0.42, look: [0.8, 0, -0.75], side: 1}, calfR: {from: 'calf_r', to: 'foot_r', mid: 0.36, tall: 0.42, look: [0.8, 0, -0.75], side: -1},
  neck: {from: 'neck_01', to: 'head', mid: 0.36, tall: 0.62, look: [1, 0, -0.55], side: 1},
}
/** how far off the skin it lies, metres of a man of 1.75; the drawing never goes further round than this (radians each way) */
const LIFT = 0.0011, ROUND = 1.75
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** the meshes that are his skin: the body and whatever the wardrobe put in a part of its place */
const SKIN = /^(Body|kit_skin|outfit_leg)$/
export function skinMeshes(model: THREE.Object3D, at: InkPart): THREE.SkinnedMesh[] {
  // his neck is the lower end of his head's own mesh
  if (at === 'neck') { const h: THREE.SkinnedMesh[] = []; model.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.visible && m.name === 'Head') h.push(m) }); return h }
  const own: THREE.SkinnedMesh[] = []; let mat: THREE.Material | null = null
  model.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.name === 'Body') mat ??= m.material as THREE.Material })
  model.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.visible && (SKIN.test(m.name) || mat && m.material === mat)) own.push(m) })
  return own
}
/** the patch of one skin mesh under one part, or null where that mesh has no skin there */
export function patchOf(m: THREE.SkinnedMesh, at: InkPart): THREE.BufferGeometry | null {
  const s = SEAT[at], bones = m.skeleton.bones.map(b => b.name), ia = bones.indexOf(s.from), ib = bones.indexOf(s.to); if (ia < 0 || ib < 0) return null
  // a joint as it stood when the mesh was made, in the mesh's own numbers
  const joint = (i: number) => V().applyMatrix4(m.skeleton.boneInverses[i]!.clone().multiply(m.bindMatrix).invert())
  const a = joint(ia), b = joint(ib), ax = b.clone().sub(a), L = ax.length(); if (!(L > 1e-6)) return null; ax.divideScalar(L)
  const g = m.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), I = g.index; if (!P || !J || !W) return null
  // up on the drawing is toward the shoulder, the knee, the head
  const up = at === 'neck' ? ax.clone() : ax.clone().negate(), out = V(s.look[0] * s.side, s.look[1], s.look[2]); out.addScaledVector(ax, -out.dot(ax)).normalize(); const right = V().crossVectors(up, out)
  const n = P.count, T = new Float32Array(n), A = new Float32Array(n), R = new Float32Array(n), ok = new Uint8Array(n), p = V(), limb = new Set([ia, ib, ...bones.flatMap((x, i) => at !== 'neck' && x.startsWith(s.from.replace(/_[lr]$/, '')) && x.endsWith(s.from.slice(-2)) ? [i] : [])]), radii: number[] = []
  for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (limb.has(J.getComponent(i, k))) w += W.getComponent(i, k); if (w < 0.3) continue
    p.fromBufferAttribute(P, i).sub(a); const t = p.dot(ax); p.addScaledVector(ax, -t); R[i] = p.length(); T[i] = t / L; A[i] = Math.atan2(p.dot(right), p.dot(out)); ok[i] = 1; if (Math.abs(T[i]! - s.mid) < s.tall / 2) radii.push(R[i]!) }
  if (radii.length < 6) return null
  radii.sort((x, y) => x - y); const r = radii[radii.length >> 1]!, high = s.tall * L, half = Math.min(ROUND, high * INK_W / INK_H / 2 / r)
  const uv = (i: number): [number, number] => [0.5 + A[i]! / half / 2, 0.5 + (at === 'neck' ? 1 : -1) * (T[i]! - s.mid) / s.tall]
  const pos: number[] = [], nor: number[] = [], uvs: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], made = new Map<number, number>(), q = V(), lift = LIFT * L / (at === 'neck' ? 0.12 : at.startsWith('calf') ? 0.42 : 0.26)
  const put = (i: number): number => { let k = made.get(i); if (k !== undefined) return k; k = pos.length / 3; made.set(i, k); p.fromBufferAttribute(P, i); if (N) q.fromBufferAttribute(N, i).normalize(); else q.set(0, 0, 0); pos.push(p.x + q.x * lift, p.y + q.y * lift, p.z + q.z * lift); nor.push(q.x, q.y, q.z)
    uvs.push(...uv(i)); for (let c = 0; c < 4; c++) { si.push(J.getComponent(i, c)); sw.push(W.getComponent(i, c)) } return k }
  for (let f = 0; f < (I ? I.count : n); f += 3) { const t = [0, 1, 2].map(c => I ? I.getX(f + c) : f + c) as [number, number, number]; if (!t.every(i => ok[i]) || t.some(i => R[i]! > r * 2.4)) continue
    const as = t.map(i => A[i]!); if (Math.max(...as) - Math.min(...as) > 3) continue // (the seam behind the limb)
    const us = t.map(uv); if (us.every(x => x[0] < 0) || us.every(x => x[0] > 1) || us.every(x => x[1] < 0) || us.every(x => x[1] > 1)) continue
    idx.push(...t.map(put)) }
  if (!idx.length) return null
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); o.setIndex(idx); return o
}

export type InkView = {/** the middle of the part, in the world */ p: THREE.Vector3; /** the way it looks */ out: THREE.Vector3; /** how long the limb is there, metres */ long: number}
export type Ink = {/** where a close picture of a part is taken from */ view(model: THREE.Object3D, at: InkPart): InkView | null; /** what he has on him now; cheap when nothing changed */ wear(model: THREE.Object3D | null | undefined, marks: readonly InkMark[], f: InkFacts | null): void; dispose(): void}
export function createInk(lite: boolean): Ink {
  let was = '', on: THREE.SkinnedMesh[] = [], crest: HTMLImageElement | null = null, asked = ''
  const mats = new Map<string, THREE.MeshStandardMaterial>()
  const off = () => { for (const m of on) { m.removeFromParent(); m.geometry.dispose() } on = [] }
  const mat = (k: InkMark, f: InkFacts): THREE.MeshStandardMaterial => { const key = `${k.art}|${k.stencil ? 1 : 0}|${k.art === 'crest' ? crest?.src ?? '' : ''}|${f.p}`; let m = mats.get(key); if (m) return m
    const w = lite ? 192 : 384, h = Math.round(w * INK_H / INK_W), c = document.createElement('canvas'), pad = Math.round(w * 0.05); c.width = w; c.height = h
    const d = document.createElement('canvas'); d.width = w - (k.art === 'band' ? 0 : pad * 2); d.height = h - pad * 2; const g = d.getContext('2d'); if (g) paintInk(g, k.art, f, k.art === 'crest' ? crest : null, d.width, d.height, k.stencil); c.getContext('2d')?.drawImage(d, (w - d.width) / 2, pad)
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = lite ? 2 : 8
    m = new THREE.MeshStandardMaterial({map, transparent: true, opacity: k.stencil ? 0.72 : 0.88, roughness: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}); m.name = 'ink'; mats.set(key, m); return m }
  return {
    view(model, at) {
      const s = SEAT[at], a = model.getObjectByName(s.from), b = model.getObjectByName(s.to); if (!a || !b) return null
      model.updateWorldMatrix(true, true); const pa = a.getWorldPosition(V()), pb = b.getWorldPosition(V()), ax = pb.clone().sub(pa), long = ax.length() || 0.2, axis = ax.clone().normalize(), mid = pa.clone().addScaledVector(ax, s.mid)
      for (const m of skinMeshes(model, at)) { const g = patchOf(m, at); if (!g) continue
        const U = g.getAttribute('uv'); let best = -1, far = 9; for (let i = 0; i < U.count; i++) { const e = Math.hypot(U.getX(i) - 0.5, U.getY(i) - 0.5); if (e < far) { far = e; best = i } } if (far > 0.2) { g.dispose(); continue }
        const t = new THREE.SkinnedMesh(g); t.bind(m.skeleton, m.bindMatrix); t.bindMode = m.bindMode; t.bindMatrixInverse.copy(m.bindMatrixInverse); const p = t.getVertexPosition(best, V()).applyMatrix4(m.matrixWorld); g.dispose()
        const out = p.clone().sub(pa); out.addScaledVector(axis, -out.dot(axis)); if (out.lengthSq() < 1e-8) continue; return {p, out: out.normalize(), long} }
      const out = mid.clone().sub(model.getWorldPosition(V())); out.y = 0; return {p: mid, out: out.lengthSq() > 1e-6 ? out.normalize() : V(0, 0, 1), long}
    },
    wear(model, marks, f) {
      if (!model || !marks.length || !f || typeof document === 'undefined') { if (on.length) off(); was = ''; return }
      if (f.crest && f.crest !== asked && marks.some(m => m.art === 'crest')) { asked = f.crest; const im = new Image(); im.decoding = 'async'; im.onload = () => { crest = im; was = '' }; im.src = f.crest }
      const skins = new Map(marks.map(k => [k.at, skinMeshes(model, k.at)])), key = `${inkKey(marks)}|${model.uuid}|${[...skins.values()].flat().map(m => m.geometry.uuid).join()}`; if (key === was) return
      was = key; off();
      for (const k of marks) { if (k.art === 'crest' && !crest) continue
        for (const s of skins.get(k.at) ?? []) { const g = patchOf(s, k.at); if (!g || !s.parent) { g?.dispose(); continue }
          const m = new THREE.SkinnedMesh(g, mat(k, f)); m.name = 'ink_' + k.at; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = !lite; m.renderOrder = 2
          m.position.copy(s.position); m.quaternion.copy(s.quaternion); m.scale.copy(s.scale); m.bindMode = s.bindMode; m.bind(s.skeleton, s.bindMatrix); s.parent.add(m); on.push(m) } }
    },
    dispose() { off(); for (const m of mats.values()) { m.map?.dispose(); m.dispose() } mats.clear() },
  }
}
