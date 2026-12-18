/**
 * LIFE · room props — fetch the Poly Haven originals that `pieces.json` names, for `build.mjs`.
 *
 *   node scripts/life/props/fetch.mjs <download-dir> [only-missing-glb]
 *
 * Per piece: https://api.polyhaven.com/info/<source> (authors, polycount) and the 1k glTF with every file it
 * includes (https://api.polyhaven.com/files/<source>), into <download-dir>/<source>/. Every Poly Haven model is
 * CC0 (https://polyhaven.com/license). With `only-missing-glb`, a piece already in public/life/props is skipped.
 * Never run by the app or CI: the game ships the finished GLBs only.
 */
import fs from 'node:fs'; import path from 'node:path'

const [, , DIR, ONLY] = process.argv
if (!DIR) { console.error('usage: fetch.mjs <download-dir> [only-missing-glb]'); process.exit(1) }
const PIECES = JSON.parse(fs.readFileSync(path.resolve('scripts/life/props/pieces.json'), 'utf8'))
const API = 'https://api.polyhaven.com'
const get = async (u, tries = 4) => { for (let i = 0; ; i++) { try { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r } catch (e) { if (i >= tries) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))) } } }

for (const p of PIECES) {
  if (ONLY && fs.existsSync(path.resolve('public/life/props', `${p.id}.glb`))) continue
  const dir = path.join(DIR, p.source)
  if (fs.existsSync(path.join(dir, 'info.json'))) continue
  fs.mkdirSync(dir, {recursive: true})
  const info = await (await get(`${API}/info/${p.source}`)).json()
  const files = await (await get(`${API}/files/${p.source}`)).json()
  const g = files.gltf?.['1k']?.gltf
  if (!g) { console.error('no 1k glTF:', p.source); continue }
  const want = [[path.basename(new URL(g.url).pathname), g.url], ...Object.entries(g.include ?? {}).map(([rel, f]) => [rel, f.url])]
  for (const [rel, url] of want) { const to = path.join(dir, rel); fs.mkdirSync(path.dirname(to), {recursive: true}); fs.writeFileSync(to, Buffer.from(await (await get(url)).arrayBuffer())) }
  fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info))
  console.log(p.id, p.source, want.length, 'files')
}
