// node scripts/life/blender/grounds/textures.mjs <dir of CC0 colour maps, one folder an id>
// The shared tiling surfaces: the slow blotches taken out (a tile is seen forty times), the grain kept, all brought to a
// known brightness so that the faces' own tints decide the colour. 1024 (desk) and 512 (phone).
import {mkdirSync, readdirSync, statSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
const src = process.argv[2], out = 'public/life/grounds/tex'; mkdirSync(out, {recursive: true})
//        source              value, colour kept, contrast
const SET = {concrete: ['Concrete034', 190, .45, 1.25], 'concrete-old': ['Concrete044B', 184, .5, 1.2], plaster: ['Plaster001', 208, .4, 1.6], corrugated: ['CorrugatedSteel005', 178, .35, 1.1],
  asphalt: ['Asphalt025C', 128, .3, 1.1], paving: ['PavingStones138', 160, .4, 1], grass: ['Grass004', 112, .8, 1], metal: ['Metal049A', 204, .2, .8], roof: ['RoofingTiles012A', 130, .4, 1]}
for (const [name, [id, val, sat, con]] of Object.entries(SET)) {
  const f = join(src, id, readdirSync(join(src, id)).find(x => x.endsWith('Color.jpg'))), n = 1024
  const a = await sharp(f).removeAlpha().resize(n, n).raw().toBuffer(), low = await sharp(a, {raw: {width: n, height: n, channels: 3}}).blur(80).raw().toBuffer(), mean = [0, 0, 0]
  for (let i = 0; i < a.length; i++) mean[i % 3] += a[i] / (n * n)
  const g = (mean[0] + mean[1] + mean[2]) / 3, o = Buffer.alloc(a.length)
  for (let i = 0; i < a.length; i += 3) { let l = 0; for (let k = 0; k < 3; k++) l += (a[i + k] - .8 * (low[i + k] - mean[k])) / 3
    const v = (l - g) * con * val / Math.max(g, 90) + val; for (let k = 0; k < 3; k++) o[i + k] = Math.max(0, Math.min(255, v * ((mean[k] / g - 1) * sat + 1))) }
  for (const px of [1024, 512]) await sharp(o, {raw: {width: n, height: n, channels: 3}}).resize(px, px).webp({quality: px > 512 ? 78 : 72, effort: 6}).toFile(join(out, `${name}-${px}.webp`))
  console.log(name, statSync(join(out, `${name}-1024.webp`)).size, statSync(join(out, `${name}-512.webp`)).size)
}
// the woven wire: diamonds of thin steel, drawn (own work)
{ const k = 9, s = 1024; let l = ''; for (let i = -k; i <= 2 * k; i++) { const c = i * s / k; l += `<path d="M${c} 0L${c + s} ${s}" stroke="#d2d6dc"/><path d="M${c + s} 0L${c} ${s}" stroke="#aab0b8"/>` }
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><g stroke-width="13">${l}</g></svg>`)).resize(256, 256).webp({quality: 80, effort: 6}).toFile(join(out, 'mesh-256.webp')) }
