// LIFE · the three away grounds: Blender's output made ready for the web (README.md).
// GLTFPACK=<binary> node scripts/life/blender/grounds/pack.mjs <work> [ground ...]
// raw.glb / raw-lite.glb -> meshopt; <zone>-light.png -> WebP 2048 (desk) and 1024 (phone); manifest.json with every sha256.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'

const [work, ...only] = process.argv.slice(2), OUT = 'public/life/grounds', gltfpack = process.env.GLTFPACK || 'gltfpack'
if (!work) { console.error('usage: pack.mjs <work> [ground ...]'); process.exit(2) }
for (const g of only.length ? only : ['quarter', 'bowl', 'europe']) {
  const from = join(work, g), to = join(OUT, g); mkdirSync(to, {recursive: true})
  for (const [a, b] of [['raw', 'ground'], ['raw-lite', 'ground-lite']]) execFileSync(gltfpack, ['-i', join(from, `${a}.glb`), '-o', join(to, `${b}.glb`), '-cc', '-km', '-kn', '-kv', '-vp', '16', '-vtf'], {stdio: 'ignore'})
  for (const z of ['near', 'far', 'way']) for (const px of [2048, 1024]) if (existsSync(join(from, `${z}-light.png`)))
    await sharp(join(from, `${z}-light.png`)).removeAlpha().resize(px, px, {kernel: 'lanczos3', withoutEnlargement: true}).webp({quality: px > 1024 ? 80 : 78, effort: 6}).toFile(join(to, `${z}-light-${px}.webp`))
}
// where the game stands its own pieces: the build says it, the game reads it
{ const p = 'lib/life/hood/away/spots.json', all = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {}
  for (const g of only.length ? only : ['quarter', 'bowl', 'europe']) all[g] = JSON.parse(readFileSync(join(work, g, 'stats.json'), 'utf8')).spots ?? {}
  writeFileSync(p, JSON.stringify(all) + '\n') }
const files = [], sha = b => createHash('sha256').update(b).digest('hex')
for (const d of ['tex', 'quarter', 'bowl', 'europe']) if (existsSync(join(OUT, d))) for (const f of readdirSync(join(OUT, d)).sort()) { const b = readFileSync(join(OUT, d, f)); files.push({file: `${d}/${f}`, bytes: b.length, sha256: sha(b)}) }
const sum = f => files.filter(x => f(x.file)).reduce((s, x) => s + x.bytes, 0), tex = lite => sum(f => f.startsWith('tex/') && (f.includes('mesh') || f.includes('wear') || f.includes(lite ? '-512' : '-1024')))
const visit = Object.fromEntries(['quarter', 'bowl', 'europe'].map(g => [g, {phone: tex(true) + sum(f => f.startsWith(g + '/') && (f.includes('lite') || f.includes('1024'))), desk: tex(false) + sum(f => f.startsWith(g + '/') && (f.endsWith('ground.glb') || f.includes('2048')))}]))
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({
  note: 'LIFE, the three away grounds: generic grounds of three kinds, modelled and lit in Blender by scripts/life/blender/grounds/ (README.md). No real ground is copied, no name, mark or club colour is baked in.',
  geometry: 'own work', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  sources: ['Concrete034', 'Concrete044B', 'PaintedPlaster017', 'CorrugatedSteel005', 'Asphalt025C', 'PavingStones138', 'Grass004', 'Metal049A', 'RoofingTiles012A'].map(id => ({id, site: 'ambientCG', url: `https://ambientcg.com/view?id=${id}`, licence: 'CC0 1.0'})),
  download: visit, files}, null, 1) + '\n')
console.log(visit)
