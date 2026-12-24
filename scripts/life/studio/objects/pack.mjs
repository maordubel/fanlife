/**
 * LIFE · studio: what the workshop made (refine.py + dress.py) into what the game downloads.
 *
 *   node scripts/life/studio/objects/pack.mjs <build dir> [ids...]
 *   node scripts/life/studio/phone-pictures.mjs ...          then the phone's copies (<id>-m.glb, pictures packed for the card)
 *   node scripts/life/studio/objects/relod.mjs [ids...]      then the lighter shapes again: refine.py's own are torn
 *
 * For every recipe of vehicles.json and street.json whose files are in the build dir:
 *   public/life/studio/<vehicles|street|small>/<id>.glb        full shape with its colour, orm and relief maps (WebP)
 *   public/life/studio/<...>/<id>-lod1.glb                     the lighter shapes; they wear the same maps
 * and lib/life/rush-render/look/studioData.json: size in metres, triangles, where the plates hang, the paints and years.
 * Geometry goes through gltfpack (`GLTFPACK`; MIT, a build tool only): meshopt, quantised; look/field.ts undoes the
 * quantisation when it reads. `plates.py`'s sheet is packed as studio/vehicles/plates.webp and plates-normal.webp.
 */
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import sharp from 'sharp'

const [SRC, ...ONLY] = process.argv.slice(2), HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.join(HERE, '../../../..')
if (!SRC) { console.error('usage: pack.mjs <build dir> [ids...]'); process.exit(1) }
const GLTFPACK = process.env.GLTFPACK || '/home/user/tools/gltf/node_modules/.bin/gltfpack', OUT = path.join(ROOT, 'public/life/studio'), DATA = path.join(ROOT, 'lib/life/rush-render/look/studioData.json')
const recipes = ['vehicles.json', 'street.json'].flatMap(f => JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8')).vehicles)
const pad = (b, c = 0) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)])
const read = f => { const b = fs.readFileSync(f), n = b.readUInt32LE(12); return {g: JSON.parse(b.toString('utf8', 20, 20 + n)), bin: b.subarray(28 + n)} }
const write = (f, g, bin) => {
  const j = pad(Buffer.from(JSON.stringify(g)), 32), b = pad(bin), h = Buffer.alloc(20), t = Buffer.alloc(8)
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + b.length, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(b.length, 0); t.write('BIN\0', 4)
  fs.writeFileSync(f, Buffer.concat([h, j, t, b]))
}
/** no yellow in a street map (rule 8: lib/isYellow.ts, hue 38-70, saturation and value from 0.35): straw wood and a snack's
 *  packet are drawn back to their grey side, a step below the line so the packing does not put them over it again */
function unyellow(d) {
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b); if (hi < 84 || (hi - lo) / hi < 0.3) continue
    const c = hi - lo, h = 60 * (hi === r ? (g - b) / c : hi === g ? 2 + (b - r) / c : 4 + (r - g) / c); if (h < 35 || h > 73) continue
    const k = 0.29 * hi / c; for (let q = 0; q < 3; q++) d[i + q] = hi - (hi - d[i + q]) * k
  }
}
/** the named nodes alone, through gltfpack (the places on the map stay plain floats: packed ones need a transform that only
 *  gltfpack's own materials carry, and these get theirs below) */
function shapes(src, names, tmp) {
  const {g, bin} = read(src); g.scenes[0].nodes = g.nodes.flatMap((n, i) => names.includes(n.name) ? [i] : []); delete g.materials; for (const m of g.meshes) for (const p of m.primitives) delete p.material
  write(tmp + '.in.glb', g, bin); execFileSync(GLTFPACK, ['-i', tmp + '.in.glb', '-o', tmp + '.out.glb', '-cc', '-kn', '-kv', '-vp', '14', '-vtf', '-vn', '8'], {stdio: 'ignore'}); return read(tmp + '.out.glb')
}
const data = fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, 'utf8')) : {}
for (const r of recipes) {
  const at = path.join(SRC, r.id); if ((ONLY.length && !ONLY.includes(r.id)) || !fs.existsSync(`${at}.glb`)) continue
  const kind = r.kind === 'small' ? 'small' : r.kind === 'street' ? 'street' : 'vehicles', dir = path.join(OUT, kind), tmp = path.join(os.tmpdir(), `pack-${r.id}`), px = kind === 'small' ? 512 : 1024
  fs.mkdirSync(dir, {recursive: true})
  // a wholly clear texel would lose its colour in WebP: the second paint's share stops just short of all
  const raw = await sharp(`${at}-albedo.png`).resize(px, px).ensureAlpha().raw().toBuffer(); for (let i = 3; i < raw.length; i += 4) if (raw[i] < 6) raw[i] = 6
  unyellow(raw)
  const maps = [await sharp(raw, {raw: {width: px, height: px, channels: 4}}).webp({quality: 84, alphaQuality: 90, effort: 6, smartSubsample: true}).toBuffer(),
    await sharp(`${at}-orm.png`).resize(px, px).removeAlpha().webp({quality: 80, effort: 6, smartSubsample: true}).toBuffer(), await sharp(`${at}-normal.png`).resize(px, px).removeAlpha().webp({quality: 84, effort: 6, smartSubsample: true}).toBuffer()]
  const {g, bin} = shapes(`${at}.glb`, ['lod0'], tmp); let b = pad(bin.subarray(0, g.buffers[0].byteLength))
  g.images = maps.map(m => { g.bufferViews.push({buffer: 0, byteOffset: b.length, byteLength: m.length}); b = pad(Buffer.concat([b, m])); return {bufferView: g.bufferViews.length - 1, mimeType: 'image/webp'} })
  g.buffers[0].byteLength = b.length; g.samplers = [{magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}]; g.textures = g.images.map((_, i) => ({sampler: 0, extensions: {EXT_texture_webp: {source: i}}}))
  g.materials = [{name: r.id, doubleSided: !!r.two, pbrMetallicRoughness: {baseColorTexture: {index: 0}, metallicRoughnessTexture: {index: 1}}, normalTexture: {index: 2}}]; for (const m of g.meshes) for (const p of m.primitives) p.material = 0
  for (const k of ['extensionsUsed', 'extensionsRequired']) g[k] = Array.from(new Set([...(g[k] ?? []), 'EXT_texture_webp']))
  write(path.join(dir, `${r.id}.glb`), g, b)
  const l = shapes(`${at}.glb`, ['lod1', 'lod2'], tmp); write(path.join(dir, `${r.id}-lod1.glb`), l.g, l.bin)
  const j = JSON.parse(fs.readFileSync(`${at}.json`, 'utf8'))
  data[r.id] = {path: `${kind}/${r.id}`, size: j.size, tris: Object.values(j.tris), ...(Object.keys(j.plates ?? {}).length ? {plates: j.plates} : {}), ...(r.two ? {two: true} : {}), ...(r.paints ? {paints: r.paints} : {}), ...(r.from ? {from: r.from, to: r.to} : {}), ...(r.share ? {share: r.share} : {}), ...(r.kind === 'bus' ? {bus: true} : {})}
  console.log(r.id, data[r.id].tris.join('/'), Math.round(fs.statSync(path.join(dir, `${r.id}.glb`)).size / 1024) + ' KB +', Math.round(fs.statSync(path.join(dir, `${r.id}-lod1.glb`)).size / 1024) + ' KB', maps.map(m => Math.round(m.length / 1024)).join('/'))
}
if (fs.existsSync(path.join(SRC, 'plates.png'))) {
  await sharp(path.join(SRC, 'plates.png')).webp({quality: 88, effort: 6, smartSubsample: true}).toFile(path.join(OUT, 'vehicles/plates.webp')); await sharp(path.join(SRC, 'plates-normal.png')).webp({quality: 84, effort: 6}).toFile(path.join(OUT, 'vehicles/plates-normal.webp'))
}
fs.writeFileSync(DATA, JSON.stringify(Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n')
