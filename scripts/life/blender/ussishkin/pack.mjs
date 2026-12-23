// LIFE · Ussishkin: pack Blender's output for the web (README.md in this folder).
// node scripts/life/blender/ussishkin/pack.mjs <work>   (work = the folder build.py wrote into)
// arena-raw.glb -> gltfpack (meshopt, names kept) -> public/life/ussishkin/arena.glb
// <atlas>-color.png / -normal.png -> WebP 1024 (desk) and 512 (phone); fixtures at 512/256; normals only at 1024.
// Every texel is checked against lib/isYellow's band and pulled out of it (no yellow on Hapoel's surfaces).
// Writes manifest.json: sha256, bytes, licence, triangles.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync, readFileSync, writeFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'

const work = process.argv[2]
if (!work) { console.error('usage: pack.mjs <work>'); process.exit(2) }
const out = 'public/life/ussishkin'
// gltfpack is not a dependency of the app: point GLTFPACK at its binary (npm i gltfpack in any folder), else it is looked up on PATH
const gltfpack = process.env.GLTFPACK || 'gltfpack'
mkdirSync(out, {recursive: true})

const ATLASES = ['envelope', 'roof', 'stands', 'steel', 'fixtures', 'exterior']
const NORMALS = ['envelope', 'roof', 'exterior']

// lib/isYellow.ts: hue 38-70 deg, saturation >= .35, value >= .35
function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  let h = 0
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255]
}
const yellow = ([h, s, v]) => h >= 38 && h <= 70 && s >= 0.35 && v >= 0.35
async function deyellow(file) {
  const {data, info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject: true})
  let moved = 0
  for (let i = 0; i < data.length; i += 3) {
    const c = hsv(data[i], data[i + 1], data[i + 2])
    if (!yellow(c)) continue
    // desaturate to under the band's floor, keep the value (a warm grey, never a yellow)
    const v = Math.max(data[i], data[i + 1], data[i + 2]), k = 0.3
    for (let j = 0; j < 3; j++) data[i + j] = Math.round(v - (v - data[i + j]) * k)
    const again = hsv(data[i], data[i + 1], data[i + 2])
    if (yellow(again)) { const m = Math.round((data[i] + data[i + 1] + data[i + 2]) / 3); data[i] = data[i + 1] = data[i + 2] = m }
    moved++
  }
  return {img: sharp(data, {raw: info}), moved, size: info.width}
}

const files = []
const sha = buf => createHash('sha256').update(buf).digest('hex')
const record = (name, extra = {}) => {
  const p = join(out, name), buf = readFileSync(p)
  files.push({file: name, bytes: buf.length, sha256: sha(buf), ...extra})
}

// geometry
execFileSync(gltfpack, ['-i', join(work, 'arena-raw.glb'), '-o', join(out, 'arena.glb'), '-cc', '-km', '-kn', '-kv', '-noq'], {stdio: 'inherit'})
const tris = JSON.parse(readFileSync(join(work, 'tris.json'), 'utf8'))
record('arena.glb', {triangles: tris.total ?? Object.values(tris).reduce((a, b) => a + b, 0)})

let deyellowed = 0
for (const a of ATLASES) {
  const tiers = a === 'fixtures' ? [512, 256] : [1024, 512]
  const {img, moved} = await deyellow(join(work, `${a}-color.png`)); deyellowed += moved
  const base = await img.png().toBuffer()
  for (const t of tiers) {
    const name = `${a}-color-${t}.webp`
    // resizing and the codec can push a texel back into the band: check what ships, grey its surroundings, encode again
    const raw = await sharp(base).removeAlpha().resize(t, t, {kernel: 'lanczos3'}).raw().toBuffer()
    for (let pass = 0; ; pass++) {
      const webp = await sharp(raw, {raw: {width: t, height: t, channels: 3}}).webp({quality: t >= 1024 ? 82 : 78, effort: 6}).toBuffer()
      const got = await sharp(webp).removeAlpha().raw().toBuffer(), bad = []
      for (let i = 0; i < got.length; i += 3) if (yellow(hsv(got[i], got[i + 1], got[i + 2]))) bad.push(i / 3)
      if (!bad.length) { writeFileSync(join(out, name), webp); break }
      if (pass > 7) throw new Error(`${name}: ${bad.length} yellow texels left`)
      deyellowed += bad.length
      for (const b of bad) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = b % t + dx, y = Math.floor(b / t) + dy; if (x < 0 || y < 0 || x >= t || y >= t) continue
        const i = (y * t + x) * 3, m = (raw[i] + raw[i + 1] + raw[i + 2]) / 3; for (let j = 0; j < 3; j++) raw[i + j] = Math.round(m + (raw[i + j] - m) * .6) }
    }
    record(name, {atlas: a, kind: 'color', size: t})
  }
  if (NORMALS.includes(a)) {
    const name = `${a}-normal-1024.webp`
    await sharp(join(work, `${a}-normal.png`)).removeAlpha().resize(1024, 1024, {kernel: 'lanczos3'}).webp({quality: 88, effort: 6}).toFile(join(out, name))
    record(name, {atlas: a, kind: 'normal', size: 1024})
  }
}

const bytes = files.reduce((s, f) => s + f.bytes, 0)
const manifest = {
  note: 'Ussishkin Arena as it stood in 2003-2005: the shared building for LIFE\'s hall, modelled and baked in Blender by scripts/life/blender/ussishkin/ (README.md). Reference video was used to trace shapes and proportions only; no frame, photo or texture from it is in these files.',
  licence: 'procedural, own work (CC0-equivalent): every texture is generated by Blender nodes in common.py; no third-party asset',
  licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  treatment: ['bake', 'meshopt', 'encode-webp'],
  brands: 'none: advertising boards are blank neutral panels; club identity is the runtime skin (hallBowl.ts), never baked',
  deyellowedTexels: deyellowed,
  triangles: files[0].triangles,
  bytes,
  files,
}
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n')
// the game asks for this bake by its hash, so no cache can hand it half of the last one
const loaderFile = 'lib/life/rush-render/look/hallAsset.ts', build = createHash('sha256').update(readFileSync(join(out, 'manifest.json'))).digest('hex').slice(0, 8)
writeFileSync(loaderFile, readFileSync(loaderFile, 'utf8').replace(/HALL_BUILD = '[0-9a-f]*'/, `HALL_BUILD = '${build}'`))
console.log('PACKED', files.length, 'files', bytes, 'bytes', 'tris', manifest.triangles, 'deyellowed', deyellowed)
for (const f of files) console.log(f.file, f.bytes, statSync(join(out, f.file)).size)
