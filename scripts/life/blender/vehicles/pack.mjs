/**
 * LIFE · vehicles and kerb pieces — from Blender's output to what the game downloads.
 *
 *   node scripts/life/blender/vehicles/pack.mjs <build dir>        (after build.py)
 *
 * GLB: meshopt-compressed by gltfpack (`GLTFPACK`, default /home/user/tools/gltf/node_modules/.bin/gltfpack; MIT, a build
 * tool only, never a dependency of the app), node names kept, positions left unquantised so the bounds in the file are
 * the metres the game reads. The app decodes with the MeshoptDecoder it already ships (look/props.ts).
 * Textures: WebP at 1024 (desk) and 512 (phone lite), flipY false (glTF's uv). Albedo keeps its alpha (the second paint).
 * Writes public/life/vehicles/<files> + manifest.json (every file's bytes and sha256, triangles per node, the licence).
 */
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'
import sharp from 'sharp'

const SRC = process.argv[2]
if (!SRC) { console.error('usage: pack.mjs <build dir>'); process.exit(1) }
const GLTFPACK = process.env.GLTFPACK || '/home/user/tools/gltf/node_modules/.bin/gltfpack'
const OUT = path.resolve('public/life/vehicles')
fs.mkdirSync(OUT, {recursive: true})
const stats = JSON.parse(fs.readFileSync(path.join(SRC, 'stats.json'), 'utf8'))
const files = []
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
// (the cars and buses are scripts/life/studio/objects now)
for (const pack of ['props']) {
  const glb = path.join(OUT, `${pack}.glb`)
  execFileSync(GLTFPACK, ['-i', path.join(SRC, `${pack}.glb`), '-o', glb, '-cc', '-noq', '-kn', '-km', '-kv'], {stdio: 'ignore'})
  files.push(glb)
  for (const map of ['albedo', 'orm', 'normal']) {
    for (const px of [1024, 512]) {
      const out = path.join(OUT, `${pack}-${map}-${px}.webp`)
      const q = map === 'normal' ? 90 : map === 'orm' ? 88 : 82
      await sharp(path.join(SRC, `${pack}-${map}.png`)).resize(px, px, {kernel: 'lanczos3'})
        .webp({quality: q, alphaQuality: 100, smartSubsample: true, effort: 6, ...(map === 'albedo' ? {} : {})}).toFile(out)
      files.push(out)
    }
  }
}
const manifest = {
  generator: 'scripts/life/blender/vehicles/build.py (Blender 4.2 LTS, procedural: no downloaded model or texture) + pack.mjs',
  licence: 'original: generated from code in this repository (build.py), covered by the repository\'s own licence; no third-party model, texture, brand, badge or likeness',
  thirdParty: 'none',
  sources: [],
  textureMax: 1024, textureLite: 512,
  tris: stats.tris,
  files: files.map(f => ({file: path.basename(f), bytes: fs.statSync(f).size, sha256: sha(f)})),
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n')
console.log(manifest.files.map(f => `${f.file} ${f.bytes}`).join('\n'), '\ntotal', manifest.files.reduce((a, f) => a + f.bytes, 0))
