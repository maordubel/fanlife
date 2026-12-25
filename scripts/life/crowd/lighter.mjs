/**
 * LIFE · the lighter shapes of a supporter's body. `<id>-lod1.glb` is about 4,200 triangles; a terrace holds hundreds of
 * people. Each body gets four shorter lists of triangles over the SAME vertices (so the same skeleton, picture and mask
 * serve every one): public/life/assets/cast/terrace-2.bin, read by lib/life/rush-render/look/terracePeople.ts.
 *   node scripts/life/crowd/lighter.mjs
 * File: 'LTP2', then for each body and level (order of BODIES, LEVELS, then FAR) a uint32 count and its uint16 indices, padded to 4.
 * The far shapes may close a seam of the picture (`Permissive`), which the simplifier in the repository (0.18, three's) cannot:
 *   npm i --prefix /tmp/mo meshoptimizer@1.3.0 --ignore-scripts && MESHOPT=/tmp/mo/node_modules/meshoptimizer node scripts/life/crowd/lighter.mjs
 */
import fs from 'node:fs'
import {MeshoptDecoder as D} from 'meshoptimizer/meshopt_decoder.module.js'
import {MeshoptSimplifier as S} from 'meshoptimizer/meshopt_simplifier.module.js'
export const BODIES = ['look-fan-man-80s', 'look-fan-older-80s', 'look-fan-teen-80s', 'father_heavy', 'mother', 'look-fan-man-00s', 'look-fan-older-00s', 'look-fan-teen-00s', 'look-fan-man-20s', 'look-fan-older-20s', 'look-fan-teen-20s', 'teen']
export const LEVELS = [1500, 650]
/** the far ones: a person a few centimetres tall on the glass, and a thumbnail's height */
export const FAR = [260, 150]
const {MeshoptSimplifier: F} = await import((process.env.MESHOPT ?? '/tmp/mo/node_modules/meshoptimizer') + '/meshopt_simplifier.js')
/**
 * What nobody can see is taken out before the shapes are made lighter: skin under a shirt, a scalp under hair. A lighter
 * shape moves a surface by up to a centimetre, and a scalp left under its hair came through it in patches.
 * A triangle is hidden when most rays out of it (its own way, and leaning four ways) meet another piece within 6 cm.
 */
function shown(pos, idx) {
  const n = pos.length / 3, key = new Map(), root = new Int32Array(n).map((_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i }
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(a => Math.round(pos[i * 3 + a] * 2e4)).join(); if (key.has(k)) root[find(i)] = find(key.get(k)); else key.set(k, i) }
  for (let i = 0; i < idx.length; i += 3) { root[find(idx[i])] = find(idx[i + 1]); root[find(idx[i + 1])] = find(idx[i + 2]) }
  const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a) || 1
  // (the file's own units: a body is `H` of them tall)
  const span = [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, pos[i * 3 + a]); hi = Math.max(hi, pos[i * 3 + a]) } return hi - lo }), H = Math.max(...span), reach = 0.06 / 1.75 * H
  const tri = []; for (let i = 0; i < idx.length; i += 3) { const a = P(idx[i]), e = sub(P(idx[i + 1]), a), f = sub(P(idx[i + 2]), a), N = cr(e, f), l = len(N); tri.push({a, e, f, n: N.map(x => x / l), c: [0, 1, 2].map(k => a[k] + (e[k] + f[k]) / 3), r: Math.max(len(e), len(f)), part: find(idx[i])}) }
  const hit = (o, d, t) => { const p = cr(d, t.f), det = dot(t.e, p); if (Math.abs(det) < 1e-12) return false; const s = sub(o, t.a), u = dot(s, p) / det; if (u < 0 || u > 1) return false; const q = cr(s, t.e), v = dot(d, q) / det; if (v < 0 || u + v > 1) return false; const k = dot(t.f, q) / det; return k > 0 && k < reach }
  const out = []
  tri.forEach((t, i) => {
    const near = tri.filter(o => o.part !== t.part && len(sub(o.c, t.c)) < reach + o.r), x = cr(t.n, Math.abs(t.n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]), y = cr(t.n, x)
    const met = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].filter(([a, b]) => { const d = [0, 1, 2].map(k => t.n[k] + x[k] * a + y[k] * b), l = len(d); return near.some(o => hit(t.c, d.map(v => v / l), o)) }).length
    if (met < 4) out.push(idx[i * 3], idx[i * 3 + 1], idx[i * 3 + 2])
  })
  return Uint32Array.from(out)
}
const CAST = 'public/life/assets/cast/'
await Promise.all([D.ready, S.ready, F.ready])
const out = [Buffer.from('LTP2')]
for (const id of BODIES) {
  const b = fs.readFileSync(`${CAST}${id}-lod1.glb`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n)
  const view = i => { const v = j.bufferViews[i], e = v.extensions?.EXT_meshopt_compression; if (!e) return {u: Uint8Array.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)), st: v.byteStride}
    const u = new Uint8Array(e.count * e.byteStride); D.decodeGltfBuffer(u, e.count, e.byteStride, bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength), e.mode, e.filter); return {u, st: e.byteStride} }
  const pr = j.meshes[0].primitives[0], ac = j.accessors[pr.attributes.POSITION], ix = j.accessors[pr.indices], pv = view(ac.bufferView), iv = view(ix.bufferView)
  const dv = new DataView(pv.u.buffer), pos = new Float32Array(ac.count * 3), f32 = ac.componentType === 5126
  for (let i = 0; i < ac.count; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = f32 ? dv.getFloat32(i * pv.st + k * 4 + (ac.byteOffset ?? 0), true) : dv.getInt16(i * pv.st + k * 2 + (ac.byteOffset ?? 0), true) / 32767
  const idx = ix.componentType === 5125 ? new Uint32Array(iv.u.buffer, 0, ix.count) : Uint32Array.from(new Uint16Array(iv.u.buffer, 0, ix.count))
  const open = shown(pos, idx); console.log(id, 'shown', open.length / 3, 'of', idx.length / 3)
  for (const t of LEVELS) {
    const [r, err] = S.simplify(open, pos, 3, Math.min(open.length, t * 3), 1, []), pad = r.length % 2, h = Buffer.alloc(4); h.writeUInt32LE(r.length)
    out.push(h, Buffer.from(Uint16Array.from(r).buffer), Buffer.alloc(pad * 2)); console.log(id, t, r.length / 3, err.toFixed(3))
  }
  // (the picture is weighed with the shape, so a shirt never takes its colour from a face)
  { const ta = j.accessors[pr.attributes.TEXCOORD_0], tv = view(ta.bufferView), td = new DataView(tv.u.buffer), uv = new Float32Array(ta.count * 2), size = {5126: 4, 5123: 2, 5122: 2, 5121: 1, 5120: 1}[ta.componentType]
    const read = {5126: o => td.getFloat32(o, true), 5123: o => td.getUint16(o, true) / 65535, 5122: o => td.getInt16(o, true) / 32767, 5121: o => td.getUint8(o) / 255, 5120: o => td.getInt8(o) / 127}[ta.componentType]
    for (let i = 0; i < ta.count; i++) for (let k = 0; k < 2; k++) uv[i * 2 + k] = read(i * tv.st + k * size + (ta.byteOffset ?? 0))
    for (const t of FAR) { const [r, err] = F.simplifyWithAttributes(open, pos, 3, uv, 2, [0.6, 0.6], null, t * 3, 1, ['Permissive', 'Prune']), pad = r.length % 2, h = Buffer.alloc(4); h.writeUInt32LE(r.length)
    out.push(h, Buffer.from(Uint16Array.from(r).buffer), Buffer.alloc(pad * 2)); console.log(id, t, r.length / 3, err.toFixed(3)) } }
}
fs.writeFileSync(`${CAST}terrace-2.bin`, Buffer.concat(out)); console.log(fs.statSync(`${CAST}terrace-2.bin`).size)
