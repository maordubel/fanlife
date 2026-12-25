// LIFE · old Bloomfield: pack Blender's output for the web (README.md in this folder).
// node scripts/life/blender/bloomfield/pack.mjs <build dir> <trim dir>
// *-raw.glb -> gltfpack (meshopt, names kept) -> public/life/bloomfield/*.glb; the trim sheet -> WebP 2048 wide (desk) and
// 1024 (phone, no orm); the cut-outs and the mesh once. Every texel is checked against lib/isYellow's band and pulled out
// of it (no yellow on Hapoel's surfaces). Also lib/life/hood/bloomfield/rails.json and day.json. Writes manifest.json.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'

// --models: only the models and the cut-outs, the baked sheet stays as it is
const models = process.argv.includes('--models'), [work, trim] = process.argv.slice(2).filter(a => a !== '--models')
if (!work || !trim) { console.error('usage: pack.mjs <build dir> <trim dir>'); process.exit(2) }
const out = 'public/life/bloomfield', gltfpack = process.env.GLTFPACK || 'gltfpack'
mkdirSync(out, {recursive: true})
const files = [], record = (file, extra = {}) => { const b = readFileSync(join(out, file)); files.push({file, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex'), ...extra}) }

// lib/isYellow.ts: hue 38-70 deg, saturation >= .35, value >= .35
const yellow = (r, g, b) => { const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (!d || d / mx < 0.35 || mx < 0.35 * 255) return false
  const h = ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360; return h >= 38 && h <= 70 }
let moved = 0
async function clean(file) {
  const {data, info} = await sharp(file).raw().toBuffer({resolveWithObject: true}), n = info.channels
  for (let i = 0; i < data.length; i += n) if (yellow(data[i], data[i + 1], data[i + 2])) { const v = Math.max(data[i], data[i + 1], data[i + 2]); for (let j = 0; j < 3; j++) data[i + j] = Math.round(v - (v - data[i + j]) * 0.3); moved++ }
  return sharp(data, {raw: info}).png().toBuffer()
}

const tris = JSON.parse(readFileSync(join(work, 'tris.json'), 'utf8'))
for (const p of ['inside-terrace', 'inside-seats', 'outside', 'matchday']) {
  // -kn keeps the nodes apart (the year switches them); -vpf: positions as floats, so a metre stays a metre with no scale on the node
  execFileSync(gltfpack, ['-i', join(work, `${p}-raw.glb`), '-o', join(out, `${p}.glb`), '-cc', '-km', '-kn', '-kv', '-vpf', '-vtf'], {stdio: 'inherit'})
  record(`${p}.glb`, {triangles: Object.values(tris[p]).reduce((a, b) => a + b, 0), nodes: tris[p]})
}
const before = models ? JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')) : null, kept = f => files.push(before.files.find(x => x.file === f))
if (models) for (const k of ['color-2048', 'color-1024', 'normal-2048', 'normal-1024', 'orm-2048']) kept(`trim-${k}.webp`)
else {
const color = await clean(join(trim, 'trim-color.png'))
for (const [kind, src, q] of [['color', color, 82], ['normal', join(trim, 'trim-normal.png'), 86], ['orm', join(trim, 'trim-orm.png'), 76]]) for (const w of kind === 'orm' ? [2048] : [2048, 1024]) {
  const file = `trim-${kind}-${w}.webp`; await sharp(src).removeAlpha().resize(w, w * 1.5, {kernel: 'lanczos3'}).webp({quality: w === 1024 ? q - 4 : q, effort: 6}).toFile(join(out, file)); record(file, {kind, width: w}) }
}
for (const n of ['cutout', 'mesh']) { await sharp(await clean(join(trim, `${n}.png`))).webp({quality: 82, alphaQuality: 90, effort: 6}).toFile(join(out, `${n}.webp`)); record(`${n}.webp`, {kind: n}) }
if (models) for (const w of [2048]) kept(`day-${w}.webp`)
else for (const w of [2048]) { const file = `day-${w}.webp`; await sharp(await clean(join(trim, 'day.png'))).resize(w, w / 2, {kernel: 'lanczos3'}).webp({quality: 84, alphaQuality: 90, exact: true, effort: 6}).toFile(join(out, file)); record(file, {kind: 'day', width: w}) }
writeFileSync('lib/life/hood/bloomfield/day.json', readFileSync(join(work, 'day.json')))
writeFileSync('lib/life/hood/bloomfield/rails.json', readFileSync(join(work, 'rails.json')))

const bytes = files.reduce((s, f) => s + f.bytes, 0)
writeFileSync(join(out, 'manifest.json'), JSON.stringify({
  note: 'Bloomfield before the rebuild of 2016-2019, modelled and baked in Blender by scripts/life/blender/bloomfield/ (README.md). The photographs were used to measure places and shapes; no pixel of any picture is in these files.',
  licence: 'own geometry and bake; the concrete, plaster and metal grain is from ambientCG (CC0 1.0), see content/manual/asset-provenance.json', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  treatment: ['bake', 'meshopt', 'encode-webp'], brands: 'no real one: the boards are blank here; the game hangs its own invented products on them (lib/life/outdoorAds.ts)', deyellowedTexels: moved + (before?.deyellowedTexels ?? 0), bytes, files}, null, 1) + '\n')
console.log('PACKED', files.length, 'files', bytes, 'bytes, texels moved out of yellow', moved)
for (const f of files) console.log(f.file, f.bytes)
