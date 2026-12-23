/**
 * LIFE · the lighter shapes of a supporter's body. `<id>-lod1.glb` is about 4,200 triangles; a terrace holds hundreds of
 * people. Each body gets three shorter lists of triangles over the SAME vertices (so the same skeleton, picture and mask
 * serve every one): public/life/assets/cast/terrace.bin, read by lib/life/rush-render/look/terracePeople.ts.
 *   node scripts/life/crowd/lighter.mjs
 * File: 'LTP1', then for each body and level (order of BODIES, LEVELS) a uint32 count and its uint16 indices, padded to 4.
 */
import fs from 'node:fs'
import {MeshoptDecoder as D} from 'meshoptimizer/meshopt_decoder.module.js'
import {MeshoptSimplifier as S} from 'meshoptimizer/meshopt_simplifier.module.js'
export const BODIES = ['look-fan-man-80s', 'look-fan-older-80s', 'look-fan-teen-80s', 'father_heavy', 'mother', 'look-fan-man-00s', 'look-fan-older-00s', 'look-fan-teen-00s', 'look-fan-man-20s', 'look-fan-older-20s', 'look-fan-teen-20s', 'teen']
export const LEVELS = [1500, 650, 260]
const CAST = 'public/life/assets/cast/'
await Promise.all([D.ready, S.ready])
const out = [Buffer.from('LTP1')]
for (const id of BODIES) {
  const b = fs.readFileSync(`${CAST}${id}-lod1.glb`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n)
  const view = i => { const v = j.bufferViews[i], e = v.extensions?.EXT_meshopt_compression; if (!e) return {u: Uint8Array.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)), st: v.byteStride}
    const u = new Uint8Array(e.count * e.byteStride); D.decodeGltfBuffer(u, e.count, e.byteStride, bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength), e.mode, e.filter); return {u, st: e.byteStride} }
  const pr = j.meshes[0].primitives[0], ac = j.accessors[pr.attributes.POSITION], ix = j.accessors[pr.indices], pv = view(ac.bufferView), iv = view(ix.bufferView)
  const dv = new DataView(pv.u.buffer), pos = new Float32Array(ac.count * 3), f32 = ac.componentType === 5126
  for (let i = 0; i < ac.count; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = f32 ? dv.getFloat32(i * pv.st + k * 4 + (ac.byteOffset ?? 0), true) : dv.getInt16(i * pv.st + k * 2 + (ac.byteOffset ?? 0), true) / 32767
  const idx = ix.componentType === 5125 ? new Uint32Array(iv.u.buffer, 0, ix.count) : Uint32Array.from(new Uint16Array(iv.u.buffer, 0, ix.count))
  for (const t of LEVELS) {
    const [r, err] = S.simplify(idx, pos, 3, t * 3, 1, []), pad = r.length % 2, h = Buffer.alloc(4); h.writeUInt32LE(r.length)
    out.push(h, Buffer.from(Uint16Array.from(r).buffer), Buffer.alloc(pad * 2)); console.log(id, t, r.length / 3, err.toFixed(3))
  }
}
fs.writeFileSync(`${CAST}terrace.bin`, Buffer.concat(out)); console.log(fs.statSync(`${CAST}terrace.bin`).size)
