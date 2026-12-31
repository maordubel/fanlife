/** LIFE · the film kit: the game's street cars with their meshes unpacked, for Blender (it has no meshopt decoder). cars(<out folder>) */
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {MeshoptDecoder} from 'meshoptimizer'
const from = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../public/life/studio/vehicles'), EXT = 'EXT_meshopt_compression'
export const CARS = ['fiat-500', 'hatch-87', 'hatch-12', 'punto-95', 'renault-4', 'saloon-10', 'saloon-98', 'sedan-86', 'suv-15']
export async function cars(out) {
  await MeshoptDecoder.ready; mkdirSync(out, {recursive: true})
  for (const n of CARS) {
    const b = readFileSync(path.join(from, `${n}.glb`)), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l)), bin = b.subarray(28 + l), parts = []; let at = 0
    for (const v of j.bufferViews) {
      const m = v.extensions?.[EXT]; let d
      if (m) { d = new Uint8Array(m.count * m.byteStride); MeshoptDecoder.decodeGltfBuffer(d, m.count, m.byteStride, bin.subarray(m.byteOffset ?? 0, (m.byteOffset ?? 0) + m.byteLength), m.mode, m.filter); delete v.extensions } else d = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)
      Object.assign(v, {buffer: 0, byteOffset: at, byteLength: d.length}); const pad = (4 - d.length % 4) % 4; parts.push(d, new Uint8Array(pad)); at += d.length + pad
    }
    j.buffers = [{byteLength: at}]; for (const k of ['extensionsUsed', 'extensionsRequired']) if (j[k]) j[k] = j[k].filter(x => x !== EXT)
    let s = Buffer.from(JSON.stringify(j)); s = Buffer.concat([s, Buffer.alloc((4 - s.length % 4) % 4, 32)]); const h = Buffer.alloc(20), k = Buffer.alloc(8)
    h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + s.length + at, 8); h.writeUInt32LE(s.length, 12); h.write('JSON', 16); k.writeUInt32LE(at); k.write('BIN\0', 4)
    writeFileSync(path.join(out, `${n}.glb`), Buffer.concat([h, s, k, ...parts]))
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await cars(process.argv[2])
