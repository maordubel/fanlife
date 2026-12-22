// node scripts/life/blender/grounds/textures.mjs <dir of CC0 colour maps, one folder an id>
// The shared tiling surfaces: the slow blotches taken out (a tile is seen forty times), the grain kept, all brought to a
// known brightness so that the faces' own tints decide the colour. 1024 (desk) and 512 (phone).
import {mkdirSync, readdirSync, statSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
const src = process.argv[2], out = 'public/life/grounds/tex'; mkdirSync(out, {recursive: true})
//        source              value, colour kept, contrast
const SET = {concrete: ['Concrete034', 190, .45, 1.25], 'concrete-old': ['Concrete044B', 184, .5, 1.2], plaster: ['PaintedPlaster017', 206, .35, 1.7], corrugated: ['CorrugatedSteel005', 178, .35, 1.1],
  asphalt: ['Asphalt025C', 128, .3, 1.1], paving: ['PavingStones138', 160, .4, 1], grass: ['Grass004', 112, .8, 1], metal: ['Metal049A', 204, .2, .8], roof: ['RoofingTiles012A', 130, .4, 1]}
for (const [name, [id, val, sat, con]] of Object.entries(SET)) {
  const f = join(src, id, readdirSync(join(src, id)).find(x => x.endsWith('Color.jpg'))), n = 1024
  const a = await sharp(f).removeAlpha().resize(n, n).raw().toBuffer(), low = await sharp(a, {raw: {width: n, height: n, channels: 3}}).blur(80).raw().toBuffer(), mean = [0, 0, 0]
  for (let i = 0; i < a.length; i++) mean[i % 3] += a[i] / (n * n)
  const g = (mean[0] + mean[1] + mean[2]) / 3, o = Buffer.alloc(a.length)
  for (let i = 0; i < a.length; i += 3) { let l = 0; for (let k = 0; k < 3; k++) l += (a[i + k] - .8 * (low[i + k] - mean[k])) / 3
    const v = (l - g) * con * val / Math.max(g, 90) + val; for (let k = 0; k < 3; k++) o[i + k] = Math.max(0, Math.min(255, v * ((mean[k] / g - 1) * sat + 1))) }
  for (const px of [1024, 512]) await sharp(o, {raw: {width: n, height: n, channels: 3}}).resize(px, px).webp({quality: px > 512 ? 78 : 72, effort: 6}).toFile(join(out, `${name}-${px}.webp`))
  // the relief of the same surface (OpenGL, +y up): grain that turns with the light
  if (name !== 'metal') for (const px of [1024, 512]) await sharp(f.replace('Color.jpg', 'NormalGL.jpg')).removeAlpha().resize(px, px).webp({quality: px > 512 ? 82 : 76, effort: 6}).toFile(join(out, `${name}-n-${px}.webp`))
  console.log(name, statSync(join(out, `${name}-1024.webp`)).size, statSync(join(out, `${name}-512.webp`)).size)
}
// the slatted roller shutter, a metre of it: drawn, colour and relief from one height (own work)
{ const n = 1024, k = 18, c = Buffer.alloc(n * n * 3), m = Buffer.alloc(n * n * 3)
  for (let y = 0; y < n; y++) { const t = (y / n * k) % 1, gap = t < .07 || t > .95, h = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .05) / .9)))
    for (let x = 0; x < n; x++) { const i = (y * n + x) * 3, hole = t < .11 && ((x / n * 40) % 1) < .3, grime = 6 * Math.sin(x * .021 + Math.sin(y * .013) * 2) + (Math.floor(y / n * k) * 37 % 11 - 5), v = Math.max(30, Math.min(255, (gap ? 88 : 168 + 40 * h) + grime - (hole ? 90 : 0)))
      c[i] = c[i + 1] = c[i + 2] = v; const d = gap ? 0 : Math.cos(Math.PI * (t - .05) / .9) * .75; m[i] = 128; m[i + 1] = Math.round(128 + 127 * d); m[i + 2] = Math.round(128 + 127 * Math.sqrt(1 - d * d)) } }
  for (const px of [1024, 512]) for (const [b, s] of [[c, ''], [m, '-n']]) await sharp(b, {raw: {width: n, height: n, channels: 3}}).resize(px, px).webp({quality: 82, effort: 6}).toFile(join(out, `shutter${s}-${px}.webp`)) }
// where paint has let go of a wall: a seamless height; the game cuts it at one level, so the edges stay sharp close by (own work)
{ const n = 512, o = Buffer.alloc(n * n), H = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v) }
  const noise = (x, y, f, s) => { const X = x * f, Y = y * f, a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, q = u * u * (3 - 2 * u), w = v * v * (3 - 2 * v), g = (i, j) => H((a + i) % f, (b + j) % f, s); return (g(0, 0) * (1 - q) + g(1, 0) * q) * (1 - w) + (g(0, 1) * (1 - q) + g(1, 1) * q) * w }
  let lo = 9, hi = -9; const a = new Float32Array(n * n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [f, k] of [[4, 1], [9, .55], [19, .34], [41, .2], [83, .12], [167, .06]]) v += k * noise(x / n, y / n, f, f); a[y * n + x] = v; lo = Math.min(lo, v); hi = Math.max(hi, v) }
  for (let i = 0; i < a.length; i++) o[i] = Math.round(255 * (a[i] - lo) / (hi - lo))
  await sharp(o, {raw: {width: n, height: n, channels: 1}}).webp({quality: 88, effort: 6}).toFile(join(out, 'wear-512.webp')) }
// the woven wire: diamonds of thin steel, drawn (own work)
{ const k = 9, s = 1024; let l = ''; for (let i = -k; i <= 2 * k; i++) { const c = i * s / k; l += `<path d="M${c} 0L${c + s} ${s}" stroke="#d2d6dc"/><path d="M${c + s} 0L${c} ${s}" stroke="#aab0b8"/>` }
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><g stroke-width="13">${l}</g></svg>`)).resize(256, 256).webp({quality: 80, effort: 6}).toFile(join(out, 'mesh-256.webp')) }
