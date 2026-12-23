/**
 * LIFE · the minimum 3D standard, measured on the files themselves (rule: docs/rules/life-3d-standard.md).
 *
 *   node scripts/life/studio/check-models.mjs            what is under the standard, by class
 *   node scripts/life/studio/check-models.mjs --write    refresh the waiting list (it may only get shorter)
 *
 * Reads every .glb under public/life: triangles, relief (normal) maps, roughness, largest colour map, weight.
 * Models that were under the standard when it was written are named in below-standard.json and leave it as they are replaced.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.join(HERE, '../../../public/life')
export const LIST = path.join(HERE, 'below-standard.json')

/** The numbers. tri = [least, most] at full detail; tex = smallest side allowed for the largest colour map; kb = weight. */
export const CLASSES = {
  vehicle: { of: /^(vehicles|studio\/vehicles)\//, tri: [6000, 30000], tex: 1024, kb: 1600, relief: true },
  large: { of: /^studio\/(furniture|street|shop|building)\//, tri: [800, 20000], tex: 1024, kb: 1400, relief: true },
  small: { of: /^(props|studio\/small)\//, tri: [200, 6000], tex: 512, kb: 500, relief: true },
  person: { of: /^assets\/cast\/(?!.*-lod)/, tri: [18000, 45000], tex: 1024, kb: 1700, relief: true },
}

function webpSize(b) {
  const kind = b.toString('ascii', 12, 16)
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)] }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
}
function jpegSize(b) {
  for (let i = 2; i < b.length - 9;) {
    const m = b[i + 1], n = b.readUInt16BE(i + 2)
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]
    i += 2 + n
  }
  return [0, 0]
}
export function imageSize(b) {
  if (b.toString('ascii', 8, 12) === 'WEBP') return webpSize(b)
  if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)]
  return jpegSize(b)
}

/** What a .glb holds, read from its header and its pictures. */
export function measure(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = 28 + n
  let tri = 0
  // a street model carries its three shapes (nodes lod0, lod1, lod2); the first is its full detail
  const later = new Set(), under = (i) => { const q = g.nodes[i]; if (q.mesh !== undefined) later.add(q.mesh); (q.children ?? []).forEach(under) }
  ;(g.nodes ?? []).forEach((q, i) => { if (/^lod[1-9]/.test(q.name ?? '')) under(i) })
  for (const [k, m] of (g.meshes ?? []).entries()) if (!later.has(k)) for (const p of m.primitives) tri += g.accessors[p.indices ?? p.attributes.POSITION].count / 3
  const mats = g.materials ?? []
  let tex = 0
  for (const m of mats) {
    const t = m.pbrMetallicRoughness?.baseColorTexture; if (!t) continue
    const tx = g.textures[t.index], im = g.images[tx.extensions?.EXT_texture_webp?.source ?? tx.source], v = g.bufferViews[im.bufferView]
    tex = Math.max(tex, ...imageSize(b.subarray(bin + (v.byteOffset ?? 0), bin + (v.byteOffset ?? 0) + v.byteLength)))
  }
  return { tri: Math.round(tri), mats: mats.length, relief: mats.some((m) => m.normalTexture), rough: mats.some((m) => m.pbrMetallicRoughness?.metallicRoughnessTexture), tex, kb: Math.round(b.length / 1024) }
}

/** Why a model is under the standard; an empty list is a pass. */
export function faults(rel, m) {
  const c = Object.values(CLASSES).find((x) => x.of.test(rel)); if (!c) return []
  const f = []
  if (m.tri < c.tri[0]) f.push(`${m.tri} triangles, at least ${c.tri[0]}`)
  if (m.tri > c.tri[1]) f.push(`${m.tri} triangles, at most ${c.tri[1]}`)
  if (c.relief && !m.relief) f.push('no relief map')
  if (m.tex < c.tex) f.push(`colour map ${m.tex}, at least ${c.tex}`)
  if (m.kb > c.kb) f.push(`${m.kb} KB, at most ${c.kb}`)
  return f
}

export function audit(root = ROOT) {
  const out = {}
  for (const e of fs.readdirSync(root, { recursive: true })) {
    const rel = String(e).split(path.sep).join('/'); if (!rel.endsWith('.glb') || /-(?:lod\d|m)\.glb$/.test(rel)) continue // (lighter shapes, and the phone's copies)
    const f = faults(rel, measure(path.join(root, rel))); if (f.length) out[rel] = f
  }
  return out
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const now = audit(), names = Object.keys(now).sort(), was = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : null
  for (const n of names) console.log(`${n}: ${now[n].join('; ')}`)
  const fresh = was ? names.filter((n) => !was.includes(n)) : []
  console.log(`${names.length} under the standard, ${fresh.length} of them new`)
  if (process.argv.includes('--write') && !fresh.length) fs.writeFileSync(LIST, JSON.stringify(names, null, 1) + '\n')
  else if (fresh.length) { console.error('new under the standard:\n' + fresh.join('\n')); process.exitCode = 1 }
}
