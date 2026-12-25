// LIFE · Leoforos: pack Blender's output for the web (README.md in this folder).
// node scripts/life/blender/leoforos/pack.mjs <build dir>
// *-raw.glb -> gltfpack (meshopt, names kept) -> public/life/leoforos/*.glb. The pictures are old Bloomfield's own sheet
// (public/life/bloomfield/trim-*.webp, mesh.webp): one sheet for both grounds. Writes manifest.json.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
const [work, name = 'leoforos', called = 'Leoforos (Apostolos Nikolaidis)', by = 'leoforos'] = process.argv.slice(2); if (!work) { console.error('usage: pack.mjs <build dir>'); process.exit(2) }
const out = `public/life/${name}`, gltfpack = process.env.GLTFPACK || 'gltfpack', tris = JSON.parse(readFileSync(join(work, 'tris.json'), 'utf8')), files = []
mkdirSync(out, {recursive: true})
for (const p of Object.keys(tris)) {
  execFileSync(gltfpack, ['-i', join(work, `${p}-raw.glb`), '-o', join(out, `${p}.glb`), '-cc', '-km', '-kn', '-kv', '-vpf', '-vtf'], {stdio: 'ignore'})
  const b = readFileSync(join(out, `${p}.glb`)); files.push({file: `${p}.glb`, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex'), triangles: Object.values(tris[p]).reduce((a, c) => a + c, 0), nodes: tris[p]})
}
writeFileSync(join(out, 'manifest.json'), JSON.stringify({
  note: called + ', modelled and baked in Blender by scripts/life/blender/' + by + '/ (README.md). The photographs were used to measure places and shapes; no pixel of one is here.',
  licence: 'own geometry and bake; its pictures are old Bloomfield\'s sheet (public/life/bloomfield/manifest.json)', treatment: ['bake', 'meshopt'],
  brands: 'no real one: the boards are blank here; the game hangs its own invented products on them (lib/life/outdoorAds.ts)', triangles: files.reduce((s, f) => s + f.triangles, 0), bytes: files.reduce((s, f) => s + f.bytes, 0), files}, null, 1) + '\n')
for (const f of files) console.log(f.file, f.bytes, f.triangles)
