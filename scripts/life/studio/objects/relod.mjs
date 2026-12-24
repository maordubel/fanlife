/**
 * LIFE · studio: the lighter shapes of the vehicles and the street's things, made again from the full shape that ships.
 *
 *   node scripts/life/studio/objects/relod.mjs [ids...]          then: node scripts/life/models/index.mjs
 *
 * refine.py's lighter shapes came from Blender's Decimate, which collapses across the borders of the picture's islands: at
 * 48 m on a phone nearly every car was scraps of sheet with the sky between them (24.12.2026). gltfpack's simplifier knows
 * which points are one point of the body, so the body stays closed. A shape is as light as its error allows and never
 * lighter than its share; studioData.json carries the counts, which look/field.ts spends its budget by.
 */
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), OUT = path.join(ROOT, process.env.STUDIO_OUT || 'public/life/studio'), SRC = path.join(ROOT, 'public/life/studio'), DATA = path.join(ROOT, 'lib/life/rush-render/look/studioData.json')
const GLTFPACK = process.env.GLTFPACK || '/home/user/tools/gltf/node_modules/.bin/gltfpack', ONLY = process.argv.slice(2)
const BLENDER = process.env.BLENDER || '/home/user/tools/blender/blender'
/** triangles wanted: the first from 17 m, the second from 48 m on a phone */
const LODS = [2600, 960]
const pad = (b, c = 0) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)])
const read = f => { const b = fs.readFileSync(f), n = b.readUInt32LE(12); return {g: JSON.parse(b.toString('utf8', 20, 20 + n)), bin: b.subarray(28 + n)} }
const write = (f, g, bin) => {
  const j = pad(Buffer.from(JSON.stringify(g)), 32), b = pad(bin), h = Buffer.alloc(20), t = Buffer.alloc(8)
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + b.length, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(b.length, 0); t.write('BIN\0', 4)
  fs.writeFileSync(f, Buffer.concat([h, j, t, b]))
}
const pack = (i, o, ...a) => execFileSync(GLTFPACK, ['-i', i, '-o', o, '-kn', ...a], {stdio: 'ignore'})
const count = g => g.meshes.reduce((n, m) => n + m.primitives.reduce((k, p) => k + g.accessors[p.indices].count / 3, 0), 0)
const data = JSON.parse(fs.readFileSync(DATA, 'utf8')), tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'relod-')), 'x')
for (const [id, d] of Object.entries(data)) {
  if (ONLY.length && !ONLY.includes(id) && !ONLY.includes(d.path.split('/')[0])) continue
  if (id === 'bench-iron' && !ONLY.includes(id)) continue // refine.py's own is whole, and lighter
  // the full shape alone, without its pictures and its quantisation
  const {g, bin} = read(path.join(SRC, `${d.path}.glb`)); for (const k of ['materials', 'textures', 'images', 'samplers']) delete g[k]; for (const m of g.meshes) for (const p of m.primitives) delete p.material
  for (const k of ['extensionsUsed', 'extensionsRequired']) if (g[k]) g[k] = g[k].filter(e => e !== 'EXT_texture_webp')
  // (gltfpack keeps every named node, so the file may still carry the old lighter shapes beside the full one)
  const top = g.nodes.find(n => n.name === 'lod0'), it = top.mesh !== undefined ? top : g.nodes[top.children[0]]; g.meshes = [g.meshes[it.mesh]]; g.nodes = [{...it, name: undefined, mesh: 0}]; g.scenes = [{nodes: [0]}]; g.scene = 0
  write(`${tmp}0.glb`, g, bin); pack(`${tmp}0.glb`, `${tmp}1.glb`, '-noq', '-kv')
  const want = d.path.startsWith('vehicles/') ? LODS : [Math.min(d.tris[1], d.tris[0]), Math.min(d.tris[2], d.tris[1])]
  const full = count(read(`${tmp}1.glb`).g)
  const said = String(execFileSync(BLENDER, ['-b', '--factory-startup', '-P', path.join(path.dirname(fileURLToPath(import.meta.url)), 'relod.py'), '--', `${tmp}1.glb`, `${tmp}3.glb`, ...want.map(String), d.path.split('/')[0]], {stdio: ['ignore', 'pipe', 'pipe']})).match(/LODS.*/)?.[0]; if (!said) throw new Error(`${id}: relod.py made nothing`)
  const made = read(`${tmp}3.glb`).g, tris = [full, ...LODS.map((_, i) => { const m = made.meshes[made.nodes.find(n => n.name === `lod${i + 1}`).mesh]; return count({...made, meshes: [m]}) })]
  const to = path.join(OUT, `${d.path}-lod1.glb`); fs.mkdirSync(path.dirname(to), {recursive: true}); pack(`${tmp}3.glb`, to, '-cc', '-kv', '-vp', '14', '-vtf', '-vn', '8')
  console.log(id.padEnd(18), d.tris.join('/'), '→', tris.join('/'), Math.round(fs.statSync(to).size / 1024) + ' KB', said.replace(/.*wheels/, 'wheels')); if (!process.env.STUDIO_OUT) d.tris = tris
}
fs.rmSync(path.dirname(tmp), {recursive: true, force: true}); if (!process.env.STUDIO_OUT) fs.writeFileSync(DATA, JSON.stringify(data, null, 1) + '\n')
