/**
 * LIFE · street scans — step 2 of 2: a baked scan (bake.mjs, or splat-mesh.py for the Jaffa square) → a phone-sized
 * GLB under public/life/scans/<city>/<slug>.glb, and its row in scripts/life/scans/build.json
 *
 *   node scripts/life/scans/build.mjs <tools-dir> <baked-dir> <originals-dir>
 *
 * <tools-dir> holds `@gltf-transform/core|extensions|functions`, `meshoptimizer` and `sharp` (NOT app dependencies: the
 * game ships the finished GLBs only and never reaches Sketchfab or arrival.space at run time). <baked-dir>/<uid>.glb is
 * the baked scan; <originals-dir>/<uid>/model.glb the file as downloaded (only hashed, to record what was taken).
 *
 * Per piece (scripts/life/scans/pieces.json): crop to the piece (triangles whose middle lies outside every box / cylinder
 * go) → pivot to the origin → turn → scale to metres → floor to y 0 → weld → simplify to the triangle budget → textures to
 * `px` WebP → normal, emissive and occlusion maps dropped → de-yellow on Tel Aviv pieces (rule 8, as props/build.mjs) →
 * meshopt. Nothing in a downloaded file is ever executed: it is read as data by glTF Transform.
 */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import {createRequire} from 'node:module'

const [, , TOOLS, BAKED, ORIG] = process.argv
if (!ORIG) { console.error('usage: build.mjs <tools-dir> <baked-dir> <originals-dir>'); process.exit(1) }
const req = createRequire(path.join(path.resolve(TOOLS), 'package.json'))
const {NodeIO} = req('@gltf-transform/core'), {ALL_EXTENSIONS} = req('@gltf-transform/extensions')
const {weld, simplify, prune, dedup, meshopt, textureCompress, compactPrimitive, join} = req('@gltf-transform/functions')
const {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} = req('meshoptimizer'), sharp = req('sharp')
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
const {pieces: PIECES} = JSON.parse(fs.readFileSync('scripts/life/scans/pieces.json', 'utf8'))
const OUT = path.resolve('public/life/scans')

const BAND = [37, 76], SAT = 0.28, VAL = 0.28, TARGET = 20
/** rule 8: a texel in the yellow band turns warm brown at the same saturation and value (props/build.mjs, deyellow.py) */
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
const triCount = doc => { let n = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) n += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3; return Math.round(n) }
const inside = (crop, x, y, z) => crop.every(c => c.box ? x >= c.box[0][0] && x <= c.box[0][1] && y >= c.box[1][0] && y <= c.box[1][1] && z >= c.box[2][0] && z <= c.box[2][1] : Math.hypot(x - c.cyl[0], z - c.cyl[1]) <= c.cyl[2])

/** the piece's own transform: crop, pivot, turn (x then y), scale; returns the doc's bounds after */
function shape(doc, p) {
  const prims = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())
  // the pivot: given, or from the cropped geometry (its middle, its back, or its floor under its middle)
  const all = []
  for (const q of prims) {
    const pos = q.getAttribute('POSITION'), idx = q.getIndices(), el = [0, 0, 0]
    if (p.crop?.length && idx) {
      const keep = []
      for (let t = 0; t < idx.getCount(); t += 3) {
        let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { pos.getElement(idx.getScalar(t + k), el); cx += el[0] / 3; cy += el[1] / 3; cz += el[2] / 3 }
        if (inside(p.crop, cx, cy, cz)) keep.push(idx.getScalar(t), idx.getScalar(t + 1), idx.getScalar(t + 2))
      }
      idx.setArray(new Uint32Array(keep)); compactPrimitive(q)
    }
    const P = q.getAttribute('POSITION'); for (let i = 0; i < P.getCount(); i++) all.push(P.getElement(i, [0, 0, 0]))
  }
  const pct = (k, f) => { const v = all.map(a => a[k]).sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * f))] }
  const pivot = p.pivot ?? (p.pivotAuto === 'back' ? [(pct(0, 0) + pct(0, 1)) / 2, pct(1, 0.01), pct(2, 0.03)] : [(pct(0, 0.02) + pct(0, 0.98)) / 2, pct(1, 0.005), (pct(2, 0.02) + pct(2, 0.98)) / 2])
  const ax = (p.rot?.x ?? 0) * Math.PI / 180, ay = (p.rot?.y ?? 0) * Math.PI / 180, s = p.scale ?? 1
  const turn = (v, isNormal) => {
    let [x, y, z] = isNormal ? v : [v[0] - pivot[0], v[1] - pivot[1], v[2] - pivot[2]]
    ;[y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)]
    ;[x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)]
    return isNormal ? [x, y, z] : [x * s, y * s, z * s]
  }
  const seen = new Set()
  for (const q of prims) for (const [name, isN] of [['POSITION', false], ['NORMAL', true]]) {
    const a = q.getAttribute(name); if (!a || seen.has(a)) continue; seen.add(a)
    for (let i = 0; i < a.getCount(); i++) a.setElement(i, turn(a.getElement(i, [0, 0, 0]), isN))
  }
  // for pivots found from the geometry, the floor sits at y 0 (a pivot given by hand already names the floor)
  if (!p.pivot) {
    const ys = []; for (const q of prims) { const P = q.getAttribute('POSITION'); for (let i = 0; i < P.getCount(); i++) ys.push(P.getElement(i, [0, 0, 0])[1]) }
    ys.sort((a, b) => a - b); const y0 = ys[Math.floor(ys.length * 0.003)]
    const done = new Set(); for (const q of prims) { const P = q.getAttribute('POSITION'); if (done.has(P)) continue; done.add(P); for (let i = 0; i < P.getCount(); i++) { const v = P.getElement(i, [0, 0, 0]); v[1] -= y0; P.setElement(i, v) } }
  }
  for (const q of prims) q.getAttribute('POSITION').setArray(q.getAttribute('POSITION').getArray()) // bounds recomputed on write
}

fs.mkdirSync(OUT, {recursive: true})
const rows = []
for (const p of PIECES) {
  const bakedFile = path.join(BAKED, p.baked ?? `${p.uid}.glb`)
  const doc = await io.read(bakedFile)
  const before = triCount(doc)
  shape(doc, p)
  await doc.transform(weld(), dedup(), join({keepNamed: false}))
  const cropped = triCount(doc)
  for (const err of [0.002, 0.01, 0.04, 0.12, 0.3]) {
    if (triCount(doc) <= p.tris) break
    await doc.transform(simplify({simplifier: MeshoptSimplifier, ratio: Math.min(1, p.tris / triCount(doc)), error: err, lockBorder: false}))
  }
  // a scan whose texture is cut into many small islands keeps every seam as a border: collapse across them (meshoptimizer's
  // permissive mode), the UV of the kept corner holding; on a street piece seen from a few metres this does not read
  for (let pass = 0; pass < 4 && triCount(doc) > p.tris * 1.25; pass++) {
    const total = triCount(doc)
    for (const q of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())) {
      const idx = q.getIndices(); if (!idx) continue
      const pos = Float32Array.from(q.getAttribute('POSITION').getArray())
      const want = Math.max(3, Math.floor(idx.getCount() * p.tris / total / 3) * 3)
      const [out] = MeshoptSimplifier.simplify(Uint32Array.from(idx.getArray()), pos, 3, want, 0.02 * (pass + 1), ['Permissive'])
      idx.setArray(new Uint32Array(out)); compactPrimitive(q)
    }
  }
  // one rough, non-metal surface; no maps a phone pays for and a scan does not need
  let yellow = 0
  for (const m of doc.getRoot().listMaterials()) {
    m.setNormalTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null); m.setEmissiveFactor([0, 0, 0])
    m.setMetallicRoughnessTexture(null); m.setMetallicFactor(0); m.setRoughnessFactor(1); m.setDoubleSided(false); m.setAlphaMode('OPAQUE')
  }
  await doc.transform(prune(), textureCompress({encoder: sharp, targetFormat: 'webp', resize: [p.px, p.px], quality: 76}))
  if (p.deyellow) for (const t of doc.getRoot().listTextures()) {
    const {data, info} = await sharp(Buffer.from(t.getImage())).ensureAlpha().raw().toBuffer({resolveWithObject: true})
    const k = deyellow(data); yellow += k
    if (k) t.setImage(new Uint8Array(await sharp(data, {raw: {width: info.width, height: info.height, channels: 4}}).webp({quality: 76}).toBuffer()))
  }
  if (p.deyellow) for (const q of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())) {
    const c = q.getAttribute('COLOR_0'); if (!c) continue
    const arr = c.getArray(), px = new Uint8ClampedArray(arr.length); for (let i = 0; i < arr.length; i++) px[i] = arr instanceof Float32Array ? arr[i] * 255 : arr[i]
    const k = deyellow(px); yellow += k
    if (k) c.setArray(arr instanceof Float32Array ? Float32Array.from(px, v => v / 255) : new Uint8Array(px))
  }
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (const q of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())) { const P = q.getAttribute('POSITION'); const mn = P.getMin([0, 0, 0]), mx = P.getMax([0, 0, 0]); lo = lo.map((v, i) => Math.min(v, mn[i])); hi = hi.map((v, i) => Math.max(v, mx[i])) }
  if (process.env.SCANS_PREVIEW_DIR) await io.write(path.join(process.env.SCANS_PREVIEW_DIR, `${p.slug}.glb`), doc) // uncompressed, for a look
  await doc.transform(meshopt({encoder: MeshoptEncoder, level: 'medium'}))
  const dir = path.join(OUT, p.city); fs.mkdirSync(dir, {recursive: true})
  const file = path.join(dir, `${p.slug}.glb`); await io.write(file, doc)
  const after = triCount(doc)
  const orig = path.join(ORIG, p.uid, 'model.glb')
  rows.push({slug: p.slug, originalSha256: fs.existsSync(orig) ? crypto.createHash('sha256').update(fs.readFileSync(orig)).digest('hex') : null, originalTriangles: before, croppedTriangles: cropped, triangles: after,
    size: hi.map((v, i) => Math.round((v - lo[i]) * 100) / 100), min: lo.map(v => Math.round(v * 100) / 100), texture: doc.getRoot().listTextures().length ? p.px : 0, bytes: fs.statSync(file).size, deyellowed: yellow})
  console.log(p.slug.padEnd(24), String(before).padStart(8), '→', String(after).padStart(6), 'tris', String(fs.statSync(file).size).padStart(8), 'B', 'size', rows.at(-1).size.join(' x '))
}
fs.writeFileSync(path.resolve('scripts/life/scans/build.json'), JSON.stringify({note: 'what scripts/life/scans/build.mjs made of each piece (pieces.json); place.ts joins it into manifest.json', rows}, null, 1) + '\n')
