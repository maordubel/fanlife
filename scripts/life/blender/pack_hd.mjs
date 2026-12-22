/**
 * LIFE · the desk's high-detail packs — from Blender's output to what a desk on high downloads.
 *
 *   node scripts/life/blender/pack_hd.mjs vehicles-hd <build dir>     (after vehicles/build_hd.py)  -> public/life/vehicles-hd/
 *   node scripts/life/blender/pack_hd.mjs facade-hd <build dir>       (after facade_hd.py)          -> public/life/facades/
 *
 * GLB: meshopt-compressed by gltfpack (`GLTFPACK`, default /home/user/tools/gltf/node_modules/.bin/gltfpack; MIT, a build
 * tool only), node names kept, positions and UVs left as floats (the game reads a node's geometry without its transform:
 * no quantisation scale may hide in the node), normals quantised (three reads normalised attributes as they are). The
 * threejs-export settings: Y up, no materials, normals and one UV set. Textures: WebP at 2048 only (a phone never fetches these packs, kit.ts loadKit).
 * Writes manifest.json in the pack's folder: every file's bytes and sha256, triangles per node, the licence.
 */
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'
import sharp from 'sharp'

const [PACK, SRC] = process.argv.slice(2)
const DEST = {'vehicles-hd': 'public/life/vehicles-hd', 'facade-hd': 'public/life/facades'}[PACK]
if (!DEST || !SRC) { console.error('usage: pack_hd.mjs vehicles-hd|facade-hd <build dir>'); process.exit(1) }
const GLTFPACK = process.env.GLTFPACK || '/home/user/tools/gltf/node_modules/.bin/gltfpack'
const OUT = path.resolve(DEST)
fs.mkdirSync(OUT, {recursive: true})
const stats = JSON.parse(fs.readFileSync(path.join(SRC, PACK === 'vehicles-hd' ? 'stats-hd.json' : 'stats-facade.json'), 'utf8'))
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const files = []
const glb = path.join(OUT, `${PACK}.glb`)
execFileSync(GLTFPACK, ['-i', path.join(SRC, `${PACK}.glb`), '-o', glb, '-cc', '-vpf', '-vtf', '-kn', '-km', '-kv'], {stdio: 'ignore'})
files.push(glb)
for (const map of ['albedo', 'orm', 'normal']) {
  const out = path.join(OUT, `${PACK}-${map}-2048.webp`)
  const q = map === 'normal' ? 90 : map === 'orm' ? 88 : 84
  await sharp(path.join(SRC, `${PACK}-${map}.png`)).resize(2048, 2048, {kernel: 'lanczos3'}).webp({quality: q, alphaQuality: 100, smartSubsample: true, effort: 6}).toFile(out)
  files.push(out)
}
const manifest = {
  generator: PACK === 'vehicles-hd'
    ? 'scripts/life/blender/vehicles/build_hd.py (Blender 4.2 LTS, procedural: no downloaded model or texture) + pack_hd.mjs'
    : 'scripts/life/blender/facade_hd.py (Blender 4.2 LTS, procedural: no downloaded model or texture) + pack_hd.mjs',
  licence: 'original: generated from code in this repository, covered by the repository\'s own licence; no third-party model, texture, brand, badge, sign or likeness',
  thirdParty: 'none',
  sources: [],
  tier: 'desk high only (kit.ts hdTier); a phone never fetches this pack',
  textureMax: 2048,
  tris: stats.tris,
  files: files.map(f => ({file: path.basename(f), bytes: fs.statSync(f).size, sha256: sha(f)})),
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n')
console.log(manifest.files.map(f => `${f.file} ${f.bytes}`).join('\n'), '\ntotal', manifest.files.reduce((a, f) => a + f.bytes, 0))
