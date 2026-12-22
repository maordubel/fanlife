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
// the matchday pieces and the trees (pieces.py, trees.py), when they were made again: <work>/bits
{ const from = join(work, 'bits'), to = join(OUT, 'bits')
  if (existsSync(from)) { mkdirSync(to, {recursive: true})
    for (const f of readdirSync(from)) if (f.endsWith('.glb')) execFileSync(gltfpack, ['-i', join(from, f), '-o', join(to, f), '-cc', '-kn', '-vp', '14', '-vtf'], {stdio: 'ignore'})
    for (const [a, name] of [['tree_small_02', 'tree-a'], ['island_tree_01', 'tree-b']]) if (existsSync(join(from, `${a}.0.png`))) for (const px of [512, 256]) {
      const one = await Promise.all([0, 1, 2].map(k => sharp(join(from, `${a}.${k}.png`)).resize(px, px).toBuffer()))
      await sharp({create: {width: px * 3, height: px, channels: 4, background: {r: 60, g: 74, b: 44, alpha: 0}}}).composite(one.map((input, k) => ({input, left: k * px, top: 0}))).webp({quality: 80, alphaQuality: 80, effort: 6}).toFile(join(to, `${name}-${px}.webp`)) } } }
// where the game stands its own pieces: the build says it, the game reads it
{ const p = 'lib/life/hood/away/spots.json', all = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {}
  for (const g of only.length ? only : ['quarter', 'bowl', 'europe']) all[g] = JSON.parse(readFileSync(join(work, g, 'stats.json'), 'utf8')).spots ?? {}
  writeFileSync(p, JSON.stringify(all) + '\n') }
const files = [], sha = b => createHash('sha256').update(b).digest('hex')
for (const d of ['tex', 'bits', 'quarter', 'bowl', 'europe']) if (existsSync(join(OUT, d))) for (const f of readdirSync(join(OUT, d)).sort()) { const b = readFileSync(join(OUT, d, f)); files.push({file: `${d}/${f}`, bytes: b.length, sha256: sha(b)}) }
const sum = f => files.filter(x => f(x.file)).reduce((s, x) => s + x.bytes, 0), tex = lite => sum(f => f.startsWith('tex/') && (f.includes('mesh') || f.includes('wear') || f.includes(lite ? '-512' : '-1024')))
const spots = JSON.parse(readFileSync('lib/life/hood/away/spots.json', 'utf8')), bits = (g, lite) => [...new Set(Object.values(spots[g] ?? {}).flatMap(z => Object.keys(z)).filter(k => k[0] === '@').map(k => k.slice(1)))].reduce((s, k) => s + sum(f => f === `bits/${k}.glb` || f === `bits/${k}-${lite ? 256 : 512}.webp`), 0)
const visit = Object.fromEntries(['quarter', 'bowl', 'europe'].map(g => [g, {phone: bits(g, true) + tex(true) + sum(f => f.startsWith(g + '/') && (f.includes('lite') || f.includes('1024'))), desk: bits(g, false) + tex(false) + sum(f => f.startsWith(g + '/') && (f.endsWith('ground.glb') || f.includes('2048')))}]))
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({
  note: 'LIFE, the three away grounds: generic grounds of three kinds, modelled and lit in Blender by scripts/life/blender/grounds/ (README.md). No real ground is copied, no name, mark or club colour is baked in.',
  geometry: 'own work', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  sources: ['Concrete034', 'Concrete044B', 'PaintedPlaster017', 'CorrugatedSteel005', 'Asphalt025C', 'PavingStones138', 'Grass004', 'Metal049A', 'RoofingTiles012A'].map(id => ({id, site: 'ambientCG', url: `https://ambientcg.com/view?id=${id}`, licence: 'CC0 1.0'})),
  pieces: [['cart', 'Street Food Vendor Challenge - Kokorec', 'Berk Gedik', '141db37d07fc4ccba84ab5f38a8181b5'], ['scooter', 'Old Scooter', 'Nadia Ribitis', '5e9b5072b2224ba982366490ad5f31d9'], ['coach', 'Generic Town Bus', 'own.guest', '14fe03d792914d51b6c6250b393c44fd'], ['van', 'British van - Low poly model', 'Daniel Zhabotinsky', '1c9a72bc6c77450194ad55c4b7ff7b5b'], ['foodvan', 'French delivery van', 'Daniel Zhabotinsky', 'a350a422d200485ea57778dc42139edc'], ['tram', 'Soviet tram x-series', 'Net Med', 'dd4aeab12b4b4c3891156d7662b79cc2'], ['umbrella', 'White outdoor Umbrella', 'Ngo.Phuoc.Truong', 'd6c9705a4f8e421ea473196ab9910088']].map(([file, name, author, id]) => ({file: `bits/${file}.glb`, name, author, licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', url: `https://sketchfab.com/3d-models/${id}`, changed: 'made lighter, repainted without lettering, one colour map'}))
    .concat([['tree-a', 'Tree Small 02', 'Rico Cilliers', 'tree_small_02'], ['tree-b', 'Island Tree 01', 'Rob Tuytel, Rico Cilliers', 'island_tree_01']].map(([file, name, author, id]) => ({file: `bits/${file}`, name, author, licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', url: `https://polyhaven.com/a/${id}`, changed: 'rendered from three sides to crossed cards'}))),
  download: visit, files}, null, 1) + '\n')
console.log(visit)
