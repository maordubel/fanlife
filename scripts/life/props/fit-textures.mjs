/**
 * LIFE · room props — the pictures of a piece, sized by what the eye gets from them.
 *
 * On a graphics card a 1024 picture costs 5.6 MB however small its file is, and a piece carries three. The colour keeps
 * its size; relief and roughness are half of it, never over 512 (relief) and 256 or 512 (roughness): at a room's distance
 * the difference is not seen, and a phone's memory for the home is halved (review of 22.12.2026).
 *
 *   node scripts/life/props/fit-textures.mjs <tools-dir> [id ...]
 *
 * Runs over the built files and corrects their rows in manifest.json. Run by hand after build.mjs; a second run changes nothing.
 */
import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module'
const [, , TOOLS, ...only] = process.argv
if (!TOOLS) { console.error('usage: fit-textures.mjs <tools-dir> [id ...]'); process.exit(1) }
const req = createRequire(path.join(path.resolve(TOOLS), 'package.json'))
const {NodeIO} = req('@gltf-transform/core'), {ALL_EXTENSIONS} = req('@gltf-transform/extensions')
const {MeshoptDecoder, MeshoptEncoder} = req('meshoptimizer'), sharp = req('sharp')
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
const DIR = path.resolve('public/life/props'), file = path.join(DIR, 'manifest.json'), man = JSON.parse(fs.readFileSync(file, 'utf8'))
for (const row of man.pieces) {
  if (only.length && !only.includes(row.id)) continue
  const f = path.join(DIR, row.id + '.glb'), doc = await io.read(f), cap = new Map()
  let base = 0
  for (const m of doc.getRoot().listMaterials()) { const t = m.getBaseColorTexture(); if (t) base = Math.max(base, ...(t.getSize() ?? [0])) }
  if (!base) base = row.texture
  // a picture used in two ways keeps the larger size
  const want = (t, px) => { if (t) cap.set(t, Math.max(cap.get(t) ?? 0, px)) }
  for (const m of doc.getRoot().listMaterials()) {
    want(m.getBaseColorTexture(), base); want(m.getEmissiveTexture(), base)
    want(m.getNormalTexture(), 512); want(m.getMetallicRoughnessTexture(), base > 512 ? 512 : 256); want(m.getOcclusionTexture(), base > 512 ? 512 : 256)
  }
  let n = 0
  for (const [t, px] of cap) { const [w, h] = t.getSize() ?? [0, 0]; if (Math.max(w, h) <= px) continue
    t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage())).resize(px, px, {fit: 'inside'}).webp({quality: 84}).toBuffer())); n++ }
  if (!n) continue
  await io.write(f, doc)
  row.bytes = fs.statSync(f).size; console.log(row.id, n, row.bytes)
}
fs.writeFileSync(file, JSON.stringify(man, null, 1) + '\n')
