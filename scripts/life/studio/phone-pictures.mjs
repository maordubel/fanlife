/**
 * LIFE · the phone's copy of a model, its pictures in the card's own packed form (KTX2/Basis Universal): `<id>.glb` → `<id>-m.glb`.
 * A webp is unpacked to 4 bytes a pixel on the card (5.6 MB for a 1024 with its mips), so a phone could only hold 512s, and the
 * street looked nothing like the desk's (owner, 23.12.2026). Packed, the same 1024 weighs 0.7 MB there and stays packed: sharper
 * than the 512 and half its weight. Shapes, bones and materials are not touched, byte for byte.
 *
 *   npm i --prefix <a scratch folder> ktx2-encoder sharp        (Basis Universal, Apache 2.0; ktx2-encoder, MIT)
 *   node scripts/life/studio/phone-pictures.mjs <that folder> <out folder> <file.glb> ...
 *   node scripts/life/studio/phone-pictures.mjs <that folder> <out folder> <name-col-d.webp> ...   (a loose picture: name-col.ktx2)
 */
import fs from 'node:fs'; import path from 'node:path'; import {createHash} from 'node:crypto'; import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url'
const [tools, OUT, ...files] = process.argv.slice(2)
if (!files.length) { console.error('usage: phone-pictures.mjs <tools folder> <out folder> <file.glb> ...'); process.exit(1) }
const need = createRequire(path.resolve(tools, 'x.js')), sharp = need('sharp')
const {encodeToKTX2} = await import(pathToFileURL(path.resolve(tools, 'node_modules/ktx2-encoder/dist/node/index.js')).href)
const CACHE = path.resolve(tools, 'packed'); fs.mkdirSync(CACHE, {recursive: true}); fs.mkdirSync(OUT, {recursive: true})

/** how a picture is packed, by what it is on the model: its longest side, and the fine form (uastc, 1 byte a pixel) or the small one (etc1s, half) */
export function plan(use, material, file = '') {
  // a room's piece is a hand's breadth on a phone: its folds are felt at 256
  if (/\/(props|pets)\//.test(file) && use === 'normal') return {side: 256, fine: true}
  if (/teeth|tongue|lashes|brows/.test(material)) return {side: 128, fine: false}
  if (/eyes/.test(material)) return {side: 256, fine: true}
  if (use === 'normal') return {side: 512, fine: true}
  // three measures in one picture (shade, sheen, metal): the small form runs them into one another, and chrome breaks into blocks
  if (use === 'orm') return {side: /\/(props|pets)\//.test(file) ? 256 : 512, fine: true}
  if (/hair|beard|moustache/.test(material)) return {side: 512, fine: true}
  return {side: 1024, fine: false}
}
/** a loose picture of the city kit (public/life/city/kit): the walls and the ground are the largest things in view */
export const loose = name => /leaf/.test(name) ? {side: 1024, fine: true} : /-nr/.test(name) ? {side: 1024, fine: true} : /trim/.test(name) ? {side: 1536, fine: false} : {side: 2048, fine: false}
const pack = async (data, p, colour, turned = false) => {
  const key = path.join(CACHE, createHash('sha1').update(data).update(JSON.stringify(turned ? [p, colour, 1, 'turned'] : [p, colour, 1])).digest('hex') + '.ktx2')
  if (fs.existsSync(key)) return fs.readFileSync(key)
  const im = sharp(data), m = await im.metadata(), k = Math.min(1, p.side / Math.max(m.width, m.height)), four = n => Math.max(4, Math.round(n * k / 4) * 4), w = four(m.width), h = four(m.height)
  // each channel is made smaller by itself: a cut-out's colour is never multiplied by its alpha
  const raw = await sharp(data).ensureAlpha().raw().toBuffer(), chans = await Promise.all([0, 1, 2, 3].map(c => { const one = Buffer.alloc(m.width * m.height); for (let i = 0; i < one.length; i++) one[i] = raw[i * 4 + c]; return sharp(one, {raw: {width: m.width, height: m.height, channels: 1}}).resize(w, h, {kernel: 'lanczos3'}).extractChannel(0).raw().toBuffer() }))
  // a loose picture is read upside down by three (flipY), which a packed one cannot be: it is turned here
  const px = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) px[((turned ? h - 1 - y : y) * w + x) * 4 + c] = chans[c][y * w + x]
  const quiet = console.log; console.log = () => {}
  try {
    const out = Buffer.from(await encodeToKTX2(new Uint8Array(data), {isUASTC: p.fine, needSupercompression: p.fine, qualityLevel: 220, compressionLevel: 2, generateMipmap: true, isPerceptual: colour, isSetKTX2SRGBTransferFunc: colour, enableDebug: false, imageDecoder: async () => ({data: px, width: w, height: h})}))
    fs.writeFileSync(key + '.' + process.pid, out); fs.renameSync(key + '.' + process.pid, key); return out
  } finally { console.log = quiet }
}

async function phone(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), base = 20 + n + 8
  const use = new Map(), say = (t, u, m) => { if (t) { const x = j.textures[t.index], i = x.extensions?.EXT_texture_webp?.source ?? x.source; if (!use.has(i)) use.set(i, {use: u, material: m}) } }
  for (const m of j.materials ?? []) { const p = m.pbrMetallicRoughness ?? {}, name = m.name ?? ''; say(p.baseColorTexture, 'colour', name); say(m.emissiveTexture, 'colour', name); say(m.normalTexture, 'normal', name); say(p.metallicRoughnessTexture, 'orm', name); say(m.occlusionTexture, 'orm', name) }
  const views = new Map(); (j.images ?? []).forEach((im, i) => views.set(im.bufferView, i))
  const spots = j.bufferViews.map((v, i) => ({i, at: v.extensions?.EXT_meshopt_compression ?? v})).filter(s => (s.at.buffer ?? 0) === 0).sort((x, y) => (x.at.byteOffset ?? 0) - (y.at.byteOffset ?? 0))
  const body = []; let size = 0; const put = d => { body.push(d); size += d.length }
  for (const {i, at} of spots) {
    const off = base + (at.byteOffset ?? 0); let d = b.subarray(off, off + at.byteLength)
    if (views.has(i)) { const im = views.get(i), u = use.get(im) ?? {use: 'orm', material: ''} /* a map of an extension: data, never colour */; d = await pack(d, plan(u.use, u.material, path.resolve(file)), u.use === 'colour'); j.images[im].mimeType = 'image/ktx2' }
    if (size % 8) put(Buffer.alloc(8 - size % 8)); at.byteOffset = size; at.byteLength = d.length; put(d)
  }
  if (size % 4) put(Buffer.alloc(4 - size % 4))
  for (const t of j.textures ?? []) { const source = t.extensions?.EXT_texture_webp?.source ?? t.source; delete t.source; t.extensions = {KHR_texture_basisu: {source}} }
  for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = [...new Set([...(j[k] ?? []).filter(e => e !== 'EXT_texture_webp'), 'KHR_texture_basisu'])]
  j.buffers[0].byteLength = size
  let head = Buffer.from(JSON.stringify(j)); if (head.length % 4) head = Buffer.concat([head, Buffer.alloc(4 - head.length % 4, 32)])
  const top = Buffer.alloc(20); top.write('glTF', 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(28 + head.length + size, 8); top.writeUInt32LE(head.length, 12); top.write('JSON', 16)
  const mid = Buffer.alloc(8); mid.writeUInt32LE(size, 0); mid.write('BIN\0', 4)
  return Buffer.concat([top, head, mid, ...body])
}
let was = 0, now = 0
for (const f of files) {
  const flat = f.endsWith('.webp'), name = path.basename(f, flat ? '.webp' : '.glb'), d = flat ? await pack(fs.readFileSync(f), loose(name), !/-nr/.test(name), true) : await phone(f)
  fs.writeFileSync(path.join(OUT, flat ? name.replace(/-d$/, '') + '.ktx2' : name + '-m.glb'), d); was += fs.statSync(f).size; now += d.length
}
console.log(files.length, 'files', (was / 1e6).toFixed(1), 'MB to', (now / 1e6).toFixed(1), 'MB')
