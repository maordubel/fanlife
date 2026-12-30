/**
 * LIFE · the family's dog and cat: from Blender's export to what the game downloads.
 *
 *   node scripts/life/pets/pack.mjs <folder with dog.glb, cat.glb or lab.glb from clips.py>
 *
 * Each animal in two files: the full one (1024 maps) and `-lod1`, a fifth of the triangles with 512 maps, for a distance.
 * Textures become WebP first (EXT_texture_webp), then gltfpack (MIT, a build tool only; `GLTFPACK`) compresses the mesh,
 * the shape keys and the clips. `-kn` keeps the bones' names, `-kv` the UVs. manifest.json holds the two bases (author,
 * licence, address, sha256 of the downloaded file) and every file's size, triangles and clips.
 */
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'
import sharp from 'sharp'

const SRC = process.argv[2], GLTFPACK = process.env.GLTFPACK || '/home/user/tools/gltf/node_modules/.bin/gltfpack', OUT = path.resolve('public/life/pets')
if (!SRC) { console.error('usage: pack.mjs <folder>'); process.exit(1) }
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const read = b => { const n = b.readUInt32LE(12); return {json: JSON.parse(b.subarray(20, 20 + n).toString()), bin: b.subarray(28 + n, 28 + n + b.readUInt32LE(20 + n))} }
function write(json, bin) {
  const pad = (b, c) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]), j = pad(Buffer.from(JSON.stringify(json)), 32), d = pad(bin, 0), h = Buffer.alloc(20), k = Buffer.alloc(8)
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + d.length, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); k.writeUInt32LE(d.length, 0); k.write('BIN\0', 4)
  return Buffer.concat([h, j, k, d])
}
async function webp(file, px, out) {
  const {json, bin} = read(fs.readFileSync(file)), role = {}
  for (const m of json.materials) { const p = m.pbrMetallicRoughness; for (const [r, t] of [['colour', p.baseColorTexture], ['rough', p.metallicRoughnessTexture], ['relief', m.normalTexture]]) if (t) role[json.textures[t.index].source] = r; m.doubleSided = true }
  const parts = [], swap = new Map(); let at = 0
  for (const [i, im] of json.images.entries()) { const v = json.bufferViews[im.bufferView]; swap.set(im.bufferView, await sharp(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)).removeAlpha().resize(px, px).webp({quality: role[i] === 'colour' ? 86 : role[i] === 'relief' ? 84 : 72, smartSubsample: true, effort: 6}).toBuffer()); im.mimeType = 'image/webp'; im.name = role[i] }
  json.bufferViews.forEach((v, i) => { const b = swap.get(i) ?? bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), g = (4 - at % 4) % 4; parts.push(Buffer.alloc(g), b); at += g; v.byteOffset = at; v.byteLength = b.length; at += b.length })
  for (const t of json.textures) { t.extensions = {EXT_texture_webp: {source: t.source}}; delete t.source }
  for (const k of ['extensionsUsed', 'extensionsRequired']) json[k] = [...new Set([...(json[k] ?? []), 'EXT_texture_webp'])]
  json.buffers[0].byteLength = at; fs.writeFileSync(out, write(json, Buffer.concat(parts)))
}
const BASE = {
  dubel: {title: 'German Great Dane', author: 'sujirour', url: 'https://sketchfab.com/3d-models/db650c92277e4880ab445c8d25d1fe4b'},
  shahor: {title: 'Labrador Dog', author: 'kenchoo', url: 'https://sketchfab.com/3d-models/1f56cfbab07e4fe49b5d9e521c82073a', after: '"Dog" by all of life (https://skfb.ly/oHLVz), CC BY 4.0'},
  tul: {title: '3d modelling my cat: Fripouille', author: 'guillaume bolis', url: 'https://sketchfab.com/3d-models/0ab14bf98e754f8d90fe1bf1c84ca66c'},
}
const old = fs.existsSync(path.join(OUT, 'manifest.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')) : {animals: []}
fs.mkdirSync(OUT, {recursive: true}); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pets-')), animals = []
for (const [id, from] of [['dubel', 'dog'], ['tul', 'cat'], ['shahor', 'lab']]) {
  const src = path.join(SRC, from + '.glb'), files = [], kept = old.animals.find(a => a.id === id)
  if (!fs.existsSync(src)) { if (kept) animals.push(kept); continue } // only the animals handed in are packed again
  for (const [suffix, px, extra] of [['', 1024, id === 'shahor' ? ['-si', '0.36'] : []], ['-lod1', 512, ['-si', id === 'shahor' ? '0.075' : '0.2', '-sa']]]) {
    const mid = path.join(tmp, id + suffix + '.glb'), out = path.join(OUT, id + suffix + '.glb'); await webp(src, px, mid)
    execFileSync(GLTFPACK, ['-i', mid, '-o', out, '-cc', '-kn', '-kv', '-km', '-af', '20', '-vpf', ...extra], {stdio: 'inherit'})
    const b = fs.readFileSync(out), {json} = read(b); let tris = 0
    for (const m of json.meshes) for (const p of m.primitives) tris += json.accessors[p.indices].count / 3
    files.push({file: id + suffix + '.glb', bytes: b.length, triangles: tris, texture: px, clips: (json.animations ?? []).map(a => a.name), shapes: json.meshes[0].extras?.targetNames ?? [], sha256: sha(b)})
  }
  const base = process.env[`BASE_${from.toUpperCase()}`], was = old.animals.find(a => a.id === id)?.base?.originalSha256
  animals.push({id, base: {...BASE[id], licence: 'CC-BY-4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', originalSha256: base ? sha(fs.readFileSync(base)) : was, changes: id === 'shahor' ? 'proportions, closed mouth, size, skeleton, weights, clips and collar rebuilt; coat and eyes painted by code (scripts/life/pets)' : 'proportions, tail, ears, eyes, teeth, collar, skeleton, shape keys and clips rebuilt; coat painted new by code (scripts/life/pets)'}, files})
}
fs.rmSync(tmp, {recursive: true, force: true})
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({note: 'LIFE: the family’s dog and cat, and a labrador of the neighbourhood, built by scripts/life/pets', animals}, null, 1) + '\n')
for (const a of animals) for (const f of a.files) console.log(f.file, f.bytes, f.triangles, f.clips.join(','), f.shapes.join(','))
