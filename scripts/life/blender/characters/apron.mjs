// LIFE · an apron hangs from the back, not from the arms. Its bib had taken the weights of the nearest skin in the A pose,
// the forearms': with his arms down the shopkeeper's bib folded open like a box. Every arm weight goes to the spine bones at
// the point's own height, shared between the two it stands between. outfit.py binds a new apron the same way.
//   cd <dir with @gltf-transform@4 and meshoptimizer> && node apron.mjs <cast/<id>.glb> [...]     (in place)
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {dequantize, meshopt} from '@gltf-transform/functions'
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer'
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
const ARM = /^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/, SPINE = ['pelvis', 'spine_01', 'spine_02', 'spine_03']
const box = l => [0, 1, 2].map(k => [Math.min(...l.map(v => v[k])), Math.max(...l.map(v => v[k]))])
/** a part's points as they stand, in metres (every file keeps its positions at a scale of its own) */
function rest(node, p) { const skin = node.getSkin(), M = skin.listJoints().map((j, i) => { const a = j.getWorldMatrix(), b = skin.getInverseBindMatrices().getElement(i, []); return [0, 1, 2].map(r => [0, 1, 2, 3].map(c => a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + (c === 3 ? a[12 + r] : 0))) }), P = p.getAttribute('POSITION'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0')
  return {size: Math.abs(M[0][2][2]) || Math.abs(M[0][2][1]), at: Array.from({length: P.getCount()}, (_, i) => { const v = P.getElement(i, []), j = J.getElement(i, []), w = W.getElement(i, []), s = w.reduce((a, b) => a + b, 0); return [0, 1, 2].map(r => w.reduce((a, k, e) => k ? a + k / s * (M[j[e]][r][0] * v[0] + M[j[e]][r][1] * v[1] + M[j[e]][r][2] * v[2] + M[j[e]][r][3]) : a, 0)) })} }
/** the far body (-lod1) is one mesh: the apron is the loose piece of it that fills the near body's apron's own box */
async function farPiece(f, node, p) {
  const near = (await io.read(f.replace('-lod1', ''))), n = near.getRoot().listNodes().find(x => x.getName() === 'Look_apron' && x.getMesh()); if (!n) return null
  await near.transform(dequantize()); const want = box(rest(n, n.getMesh().listPrimitives()[0]).at)
  const at = rest(node, p).at, up = at.map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, seen = new Map()
  at.forEach((v, i) => { const k = v.map(c => Math.round(c * 1e4)).join(); seen.has(k) ? up[top(i)] = top(seen.get(k)) : seen.set(k, i) })
  const I = p.getIndices(); for (let t = 0; t < I.getCount(); t += 3) { up[top(I.getScalar(t))] = top(I.getScalar(t + 1)); up[top(I.getScalar(t + 1))] = top(I.getScalar(t + 2)) }
  const parts = new Map(); at.forEach((_, i) => { const r = top(i); parts.has(r) ? parts.get(r).push(i) : parts.set(r, [i]) })
  const off = l => box(l.map(i => at[i])).slice(0, 2).reduce((a, b, k) => a + Math.abs(b[0] - want[k][0]) + Math.abs(b[1] - want[k][1]), 0)
  const best = [...parts.values()].sort((a, b) => off(a) - off(b))[0]; return off(best) < 0.06 ? new Set(best) : null
}
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f); await doc.transform(dequantize())
  const node = doc.getRoot().listNodes().find(n => n.getName() === 'Look_apron' && n.getMesh()) ?? (f.includes('-lod1') ? doc.getRoot().listNodes().find(n => n.getMesh() && n.getSkin()) : null)
  const far = f.includes('-lod1') && node ? await farPiece(f, node, node.getMesh().listPrimitives()[0]) : null; if (!node || (f.includes('-lod1') && !far)) { console.log(f.split('/').pop(), 'no apron'); continue }
  const skin = node.getSkin(), joints = skin.listJoints(), names = joints.map(j => j.getName()), spine = SPINE.map(n => ({j: names.indexOf(n), y: joints[names.indexOf(n)]?.getWorldMatrix()[13]})).filter(s => s.j >= 0)
  let moved = 0
  for (const p of node.getMesh().listPrimitives()) { const P = p.getAttribute('POSITION'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), {at, size} = rest(node, p); let mine = 0
    for (let i = 0; i < P.getCount(); i++) { const j = J.getElement(i, []), w = W.getElement(i, []); if ((far && !far.has(i)) || !j.some((b, k) => w[k] > 0 && ARM.test(names[b]))) continue
      const y = at[i][1], up = spine.findIndex(b => b.y > y), hi = spine[up < 0 ? spine.length - 1 : up], lo = spine[Math.max(0, up < 0 ? spine.length - 1 : up - 1)], t = hi === lo ? 1 : (y - lo.y) / (hi.y - lo.y)
      J.setElement(i, [lo.j, hi === lo ? 0 : hi.j, 0, 0]); W.setElement(i, hi === lo ? [1, 0, 0, 0] : [1 - t, t, 0, 0]); mine++ }
    // and the whole panel a finger's breadth further out, where the shirt's hem came through it
    if (mine) for (let i = 0; i < P.getCount(); i++) { if (far && !far.has(i)) continue; const v = P.getElement(i, []); P.setElement(i, [v[0], v[1], v[2] + 0.018 / size]) }
    moved += mine }
  if (moved) { await doc.transform(meshopt({encoder: MeshoptEncoder, level: 'medium'})); await io.write(f, doc) }
  console.log(f.split('/').pop(), 'points taken off the arms', moved)
}
