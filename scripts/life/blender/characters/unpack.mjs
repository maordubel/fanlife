// Trusted repository GLBs only. Undo EXT_meshopt_compression so Blender's importer can read a shipped body:
// every compressed bufferView is decoded with meshoptimizer's own decoder and the file is rewritten with one plain buffer.
//   node scripts/life/blender/characters/unpack.mjs <in.glb> <out.glb>
import {readFileSync, writeFileSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer'
await MeshoptDecoder.ready
const src = readFileSync(process.argv[2])
if (src.toString('ascii', 0, 4) !== 'glTF') throw Error('not a GLB')
const jl = src.readUInt32LE(12), doc = JSON.parse(src.toString('utf8', 20, 20 + jl))
const bin = src.subarray(20 + jl + 8, 20 + jl + 8 + src.readUInt32LE(20 + jl))
const parts = []; let off = 0
for (const bv of doc.bufferViews) {
  const ext = bv.extensions?.EXT_meshopt_compression
  let bytes
  if (ext) {
    if ((ext.buffer ?? 0) !== 0) throw Error('compressed data outside the GLB buffer')
    const out = new Uint8Array(ext.count * ext.byteStride)
    MeshoptDecoder.decodeGltfBuffer(out, ext.count, ext.byteStride, bin.subarray(ext.byteOffset ?? 0, (ext.byteOffset ?? 0) + ext.byteLength), ext.mode, ext.filter ?? 'NONE')
    bytes = Buffer.from(out); delete bv.extensions.EXT_meshopt_compression
    if (!Object.keys(bv.extensions).length) delete bv.extensions
    if (ext.mode === 'ATTRIBUTES') bv.byteStride = ext.byteStride; else delete bv.byteStride
  } else bytes = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength)
  const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad }
  bv.buffer = 0; bv.byteOffset = off; bv.byteLength = bytes.length; parts.push(bytes); off += bytes.length
}
const body = Buffer.concat(parts), binPad = Buffer.alloc((4 - body.length % 4) % 4)
doc.buffers = [{byteLength: body.length + binPad.length}]
for (const k of ['extensionsUsed', 'extensionsRequired']) if (doc[k]) { doc[k] = doc[k].filter(e => e !== 'EXT_meshopt_compression'); if (!doc[k].length) delete doc[k] }
let js = Buffer.from(JSON.stringify(doc)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)])
const head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8)
const total = 12 + 8 + js.length + 8 + body.length + binPad.length
head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(total, 8)
jh.writeUInt32LE(js.length, 0); jh.write('JSON', 4); bh.writeUInt32LE(body.length + binPad.length, 0); bh.write('BIN\0', 4)
writeFileSync(process.argv[3], Buffer.concat([head, jh, js, bh, body, binPad]))
