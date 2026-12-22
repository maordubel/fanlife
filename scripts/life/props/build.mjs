/**
 * LIFE · room props — the CC0 furniture pulled from Poly Haven, made fit for a phone.
 *
 * The research round (17.12.2026, docs/life/props.md) chose each piece by its own item page on
 * polyhaven.com, where every model is CC0 (https://polyhaven.com/license). This script is the record
 * of what was done to each one between that page and `public/life/props/`, so the files can be rebuilt
 * and audited. It needs `@gltf-transform/cli` and `sharp`, which are NOT dependencies of the app: the
 * game ships the finished GLBs only and never reaches Poly Haven at run time.
 *
 *   node scripts/life/props/fetch.mjs <download-dir> only-missing-glb
 *   node scripts/life/props/build.mjs <download-dir> <tools-dir>
 *   node scripts/life/props/fit-textures.mjs <tools-dir>      (relief and roughness to half the colour's size)
 *
 * Per file: 1k glTF → dedup + weld → simplify to the triangle budget → textures resized (1024 for the
 * big pieces, 512 for the small) → WebP, relief and roughness kept on every piece (rule life-3d-standard) → meshopt →
 * whole-piece recolour where the colour itself is the problem (the crate, the box) → de-yellow (rule 8: a texel in the yellow band is turned to warm brown at the same saturation and value,
 * the band and floors of scripts/brand/deyellow.py) → `public/life/props/<id>.glb` + manifest.json.
 */
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import {createRequire} from 'node:module'

const [, , SRC, TOOLS] = process.argv
if (!SRC || !TOOLS) { console.error('usage: build.mjs <download-dir> <tools-dir>'); process.exit(1) }
const req = createRequire(path.join(TOOLS, 'package.json'))
const {NodeIO} = req('@gltf-transform/core'), {ALL_EXTENSIONS} = req('@gltf-transform/extensions'), {prune} = req('@gltf-transform/functions')
const {MeshoptDecoder, MeshoptEncoder} = req('meshoptimizer'), sharp = req('sharp')
const G = path.join(TOOLS, 'node_modules/.bin/gltf-transform')
const OUT = path.resolve('public/life/props')
export const PIECES = JSON.parse(fs.readFileSync(path.resolve('scripts/life/props/pieces.json'), 'utf8'))

const BAND = [37, 76], SAT = 0.28, VAL = 0.28, TARGET = 20
/** a piece whose whole colour is the problem (a yellow crate, a tan box) is moved as one: hue set, saturation capped */
function recolour(px, {hue, sat}) {
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, v = Math.max(r, g, b), d = v - Math.min(r, g, b), s = Math.min(v ? d / v : 0, sat)
    const c = v * s, x = c * (1 - Math.abs(((hue / 60) % 2) - 1)), m = v - c, [rr, gg, bb] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x]
    px[i] = Math.round((rr + m) * 255); px[i + 1] = Math.round((gg + m) * 255); px[i + 2] = Math.round((bb + m) * 255)
  }
}
function deyellow(px) {
  let n = 0
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
    if (!d) continue
    const h = mx === r ? 60 * (((g - b) / d + 6) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4)
    const s = d / mx, v = mx / 255
    if (h < BAND[0] || h > BAND[1] || s < SAT || v < VAL) continue
    const c = v * s, x = c * (1 - Math.abs(((TARGET / 60) % 2) - 1)), m = v - c
    px[i] = Math.round((c + m) * 255); px[i + 1] = Math.round((x + m) * 255); px[i + 2] = Math.round(m * 255); n++
  }
  return n
}

await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
fs.mkdirSync(OUT, {recursive: true})
// a piece whose original is not in <download-dir> keeps the file and the row it already has (a round adds pieces
// without fetching every earlier one again)
const before = fs.existsSync(path.join(OUT, 'manifest.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')).pieces : []
const manifest = []
for (const p of PIECES) {
  const dir = path.join(SRC, p.source)
  if (!fs.existsSync(path.join(dir, 'info.json'))) { const row = before.find(r => r.id === p.id); if (row && fs.existsSync(path.join(OUT, `${p.id}.glb`))) { manifest.push(row); continue } throw new Error(`no original for ${p.id}: run fetch.mjs`) }
  const gltf = fs.readdirSync(dir).find(f => f.endsWith('.gltf'))
  const info = JSON.parse(fs.readFileSync(path.join(dir, 'info.json'), 'utf8')), tmp = `/tmp/props-${p.id}`
  const run = (...a) => execFileSync(G, a, {stdio: 'ignore'})
  run('copy', path.join(dir, gltf), `${tmp}.a.glb`); run('dedup', `${tmp}.a.glb`, `${tmp}.b.glb`); run('weld', `${tmp}.b.glb`, `${tmp}.c.glb`)
  // a mesh the 1% error bound will not bring down to its budget (a dense scan, a welded seam) is let looser, step by step
  const tris = async f => { let n = 0; for (const m of (await io.read(f)).getRoot().listMeshes()) for (const q of m.listPrimitives()) n += (q.getIndices()?.getCount() ?? q.getAttribute('POSITION').getCount()) / 3; return n }
  // the budget is in triangles, and the shop's own count is often in faces of four corners: measure the file itself
  const ratio = Math.min(1, p.tris / await tris(`${tmp}.c.glb`))
  if (ratio < 0.98) { for (const err of ['0.01', '0.04', '0.12', '0.3']) { run('simplify', `${tmp}.c.glb`, `${tmp}.d.glb`, '--ratio', String(ratio), '--error', err); if (await tris(`${tmp}.d.glb`) <= p.tris * 1.4) break } }
  else fs.copyFileSync(`${tmp}.c.glb`, `${tmp}.d.glb`)
  const built = Math.round(await tris(`${tmp}.d.glb`))
  run('resize', `${tmp}.d.glb`, `${tmp}.e.glb`, '--width', String(p.px), '--height', String(p.px)); run('webp', `${tmp}.e.glb`, `${tmp}.f.glb`, '--quality', String(p.q ?? 82))
  run('meshopt', `${tmp}.f.glb`, `${tmp}.g.glb`, '--level', 'medium')
  const doc = await io.read(`${tmp}.g.glb`); let yellow = 0
  for (const m of doc.getRoot().listMaterials()) {
    // the colour can live in the factor as well as in the picture (the crate is a grey picture times orange)
    const f = m.getBaseColorFactor(), px4 = new Uint8ClampedArray(f.map(v => Math.round(v * 255)))
    if (p.recolour) m.setBaseColorFactor([1, 1, 1, f[3]]); else if (deyellow(px4)) { m.setBaseColorFactor([...Array.from(px4.slice(0, 3), v => v / 255), f[3]]); yellow++ }
    const t = m.getBaseColorTexture(); if (!t) continue
    const {data, info: ii} = await sharp(Buffer.from(t.getImage())).ensureAlpha().raw().toBuffer({resolveWithObject: true})
    if (p.recolour) recolour(data, p.recolour)
    const k = deyellow(data); yellow += k
    if (k || p.recolour) t.setImage(new Uint8Array(await sharp(data, {raw: {width: ii.width, height: ii.height, channels: 4}}).webp({quality: p.q ?? 82}).toBuffer()))
  }
  await doc.transform(prune()); await io.write(path.join(OUT, `${p.id}.glb`), doc)
  const original = fs.readFileSync(path.join(dir, gltf))
  manifest.push({id: p.id, source: `https://polyhaven.com/a/${p.source}`, licence: 'CC0-1.0', licenceUrl: 'https://polyhaven.com/license', authors: Object.keys(info.authors ?? {}),
    originalFile: gltf, originalSha256: crypto.createHash('sha256').update(original).digest('hex'), originalTriangles: info.polycount, triangles: built,
    texture: p.px, bytes: fs.statSync(path.join(OUT, `${p.id}.glb`)).size, deyellowedTexels: yellow, use: p.use})
  console.log(p.id, manifest.at(-1).bytes, yellow ? `de-yellow ${yellow}` : '')
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({note: 'CC0 room props from Poly Haven, rebuilt by scripts/life/props/build.mjs', pieces: manifest}, null, 1) + '\n')
