// LIFE · no scalp through the hair. The bodies' hair is a shell laid on the head; where the head stands level with it, or a
// hair's breadth above, skin shows as holes in the crown (seen on Dad from the front, on the boy from behind). Every head
// point that hair covers is set at least UNDER metres beneath the hair's outer face. Faces, ears and the hairline stay:
// only points above the brow are asked, and none moves more than MOST.
//   cd <dir with @gltf-transform@4 and meshoptimizer> && node scalp.mjs [--dry] <cast/<id>.glb> [...]     (in place)
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {dequantize, meshopt} from '@gltf-transform/functions'
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer'
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
const UNDER = 0.004, MOST = 0.014, IN = 0.02, OUT = 0.03
const dry = process.argv.includes('--dry')
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const inv3 = m => { const [a, b, c, d, e, f, g, h, i] = m, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map(v => v / D) }
/** every point of a skinned part as it stands in the rest pose, in metres, with the matrix that put it there */
function rest(node) {
  const skin = node.getSkin(), joints = skin.listJoints(), ibm = skin.getInverseBindMatrices(), M = joints.map((j, i) => mul(j.getWorldMatrix(), ibm.getElement(i, [])))
  const p = node.getMesh().listPrimitives()[0], P = p.getAttribute('POSITION'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), at = [], mat = []
  for (let i = 0; i < P.getCount(); i++) { const j = J.getElement(i, []), w = W.getElement(i, []), v = P.getElement(i, []), s = w.reduce((a, b) => a + b, 0) || 1, m = new Array(16).fill(0)
    for (let k = 0; k < 4; k++) if (w[k]) for (let e = 0; e < 16; e++) m[e] += M[j[k]][e] * w[k] / s
    mat.push(m); at.push([m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]]) }
  return {p, P, at, mat, idx: [...p.getIndices().getArray()]}
}
for (const f of process.argv.slice(2).filter(a => !a.startsWith('--'))) {
  const doc = await io.read(f); await doc.transform(dequantize())
  const nodes = doc.getRoot().listNodes(), by = n => nodes.find(x => x.getName() === n && x.getMesh() && x.getSkin()), head = by('Head'), hair = by('Hair'), eye = nodes.find(n => n.getName() === 'eye_l')
  if (!head || !hair || !eye) { console.log(f.split('/').pop(), 'no hair'); continue }
  const H = rest(head), R = rest(hair), brow = eye.getWorldMatrix()[13] + 0.035, C = 0.02, grid = new Map()
  for (let t = 0; t < R.idx.length; t += 3) { const q = [R.at[R.idx[t]], R.at[R.idx[t + 1]], R.at[R.idx[t + 2]]], lo = [0, 1, 2].map(k => Math.floor(Math.min(...q.map(v => v[k])) / C)), hi = [0, 1, 2].map(k => Math.floor(Math.max(...q.map(v => v[k])) / C))
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = `${x},${y},${z}`; grid.has(k) ? grid.get(k).push(q) : grid.set(k, [q]) } }
  const N = H.at.map(() => [0, 0, 0]); const weld = new Map(), key = v => v.map(c => Math.round(c * 1e5)).join()
  for (let t = 0; t < H.idx.length; t += 3) { const [a, b, c] = [H.idx[t], H.idx[t + 1], H.idx[t + 2]], n = cross(sub(H.at[b], H.at[a]), sub(H.at[c], H.at[a]))
    for (const i of [a, b, c]) { const k = key(H.at[i]), s = weld.get(k) ?? [0, 0, 0]; for (let e = 0; e < 3; e++) s[e] += n[e]; weld.set(k, s) } }
  let covered = 0, moved = 0, far = 0
  H.at.forEach((v, i) => { if (v[1] < brow) return
    let n = weld.get(key(v)); const l = Math.hypot(...n); if (!l) return; n = n.map(c => c / l)
    const from = v.map((c, e) => c - n[e] * IN), seen = new Set(); let best = -9
    for (let d = 0; d <= IN + OUT; d += C / 4) for (const q of grid.get(from.map((c, e) => Math.floor((c + n[e] * d) / C)).join()) ?? []) { if (seen.has(q)) continue; seen.add(q)
      const e1 = sub(q[1], q[0]), e2 = sub(q[2], q[0]), h = cross(n, e2), a = dot(e1, h); if (Math.abs(a) < 1e-12) continue
      const s = sub(from, q[0]), u = dot(s, h) / a, r = cross(s, e1), w = dot(n, r) / a, d2 = dot(e2, r) / a; if (u >= -0.02 && w >= -0.02 && u + w <= 1.02 && d2 >= 0 && d2 <= IN + OUT) best = Math.max(best, d2 - IN) }
    if (best < -1) return; covered++; const need = Math.min(MOST, UNDER - best); if (need <= 0) return
    moved++; far = Math.max(far, need); if (dry) return
    const m = H.mat[i], I = inv3([m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]), w = n.map(c => -c * need), p = H.P.getElement(i, [])
    H.P.setElement(i, [p[0] + I[0] * w[0] + I[1] * w[1] + I[2] * w[2], p[1] + I[3] * w[0] + I[4] * w[1] + I[5] * w[2], p[2] + I[6] * w[0] + I[7] * w[1] + I[8] * w[2]]) })
  console.log(f.split('/').pop(), `under hair ${covered}, too near ${moved}, furthest ${(far * 1000).toFixed(1)} mm, hair ${R.p.getMaterial()?.getAlphaMode()}`)
  if (!dry && moved) { await doc.transform(meshopt({encoder: MeshoptEncoder, level: 'medium'})); await io.write(f, doc) }
}
