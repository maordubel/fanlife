/**
 * LIFE · our own products: the side of a Leah box as a sheet of cardboard, the way it is cut up and stood in a window
 * (`acts3d/patch.ts`: the neighbour's kitchen). One flat print by the hand that drew the bottle and its crate (art.mjs): brown
 * board with its flutes, one red ink that did not quite cover, a fold, what boxes say. No real brand; no yellow.
 *
 *   node --import tsx scripts/life/products/board.mjs      → public/life/products/leah-board.webp, leah-board-m.webp
 */
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {css, exe, rect, RED, T, tame} from './art.mjs'

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../public/life/products')
const W = 1056, H = 696, KRAFT = '#b78269', DEEP = '#8d5c49', INK = '#a81f28'
const wob = i => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
/** a bottle in one ink: its outline, its label left bare */
const bottle = (x, y, k, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})" fill="${INK}"><path d="M-9 0H9V26Q9 40 17 52Q26 64 26 82V160Q26 172 14 172H-14Q-26 172 -26 160V82Q-26 64 -17 52Q-9 40 -9 26Z"/><rect x="-26" y="92" width="52" height="42" fill="${KRAFT}"/>${T(0, 122, 27, 'Leah', {f: 'Script', c: INK, w: 44})}<rect x="-11" y="-12" width="22" height="9" rx="2"/></g>`
const up = (x, y) => `<g fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M${x} ${y + 62}V${y}M${x - 22} ${y + 24}L${x} ${y}L${x + 22} ${y + 24}"/></g>`
const svg = () => rect(0, 0, W, H, KRAFT)
  + Array.from({length: 88}, (_, i) => rect(i * 12, 0, 5, H, i % 2 ? '#ffffff' : DEEP, `opacity="${(.035 + .05 * wob(i)).toFixed(3)}"`)).join('')
  + rect(0, 0, W, 34, INK) + rect(0, H - 34, W, 34, INK)
  + T(520, 420, 372, 'Leah', {f: 'Script', c: INK, w: 760})
  + T(528, 530, 62, 'ASK FOR TWO.', {f: 'Tall', c: INK, w: 420, ls: 3})
  + bottle(76, 250, 1.35, -7) + bottle(982, 232, 1.35, 7)
  + up(66, 72) + up(126, 72) + T(262, 122, 40, 'THIS WAY UP', {c: INK, w: 196})
  + T(840, 112, 54, '24 BOTTLES', {f: 'Tall', c: INK, w: 300}) + T(200, 626, 36, 'KEEP COLD', {c: INK, w: 170}) + T(858, 626, 36, 'BRING THE BOX BACK', {c: INK, w: 300})
  // the fold, a scuff, a corner that got wet
  + rect(0, 184, W, 5, DEEP, 'opacity=".55"') + rect(0, 189, W, 3, '#e2bfa6', 'opacity=".5"')
  + Array.from({length: 90}, (_, i) => { const x = W * wob(i), y = H * wob(i + 90), l = 10 + 46 * wob(i + 180); return `<path d="M${x} ${y}l${l} ${(wob(i + 270) - .5) * 14}" stroke="${i % 3 ? KRAFT : '#d8b094'}" stroke-width="${(1 + 2.4 * wob(i + 360)).toFixed(1)}" opacity="${(.3 + .5 * wob(i + 450)).toFixed(2)}"/>` }).join('')
  + `<circle cx="744" cy="566" r="74" fill="none" stroke="${DEEP}" stroke-width="7" opacity=".28"/>`

const browser = await chromium.launch({executablePath: exe, args: ['--no-sandbox']}), page = await browser.newPage({viewport: {width: W, height: H}})
await page.setContent(`<!doctype html><meta charset=utf-8><style>${css}body{margin:0}</style><body><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .35" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .11  0 0 0 0 .07  .55 .3 0 0 -.33"/></filter></defs>${svg()}<rect width="${W}" height="${H}" filter="url(#g)" opacity=".5"/></svg>`)
await page.evaluate(() => document.fonts.ready)
const {data} = await sharp(await page.screenshot({type: 'png'})).removeAlpha().raw().toBuffer({resolveWithObject: true})
for (const [name, w] of [['leah-board', W], ['leah-board-m', W / 2]]) {
  const h = Math.round(H * w / W), size = {raw: {width: w, height: h, channels: 3}}, raw = w === W ? data : await sharp(data, {raw: {width: W, height: H, channels: 3}}).resize(w, h).raw().toBuffer(); let webp
  tame(raw)
  for (let n = 0; ; n++) { // the codec can push a texel back into the band: calm its neighbours and print again
    webp = await sharp(raw, size).webp({quality: 80, smartSubsample: true, effort: 6}).toBuffer(); const back = await sharp(webp).removeAlpha().raw().toBuffer(), was = Buffer.from(back); if (!tame(back)) break
    if (n === 14) throw new Error(name + ': yellow left')
    for (let i = 0; i < back.length; i += 3) if (back[i] !== was[i] || back[i + 1] !== was[i + 1] || back[i + 2] !== was[i + 2]) { const x = i / 3 % w, y = Math.floor(i / 3 / w)
      for (let q = Math.max(0, y - 3); q <= Math.min(h - 1, y + 3); q++) for (let a = Math.max(0, x - 3); a <= Math.min(w - 1, x + 3); a++) { const p = (q * w + a) * 3, m = (raw[p] + raw[p + 1] + raw[p + 2]) / 3; for (let c = 0; c < 3; c++) raw[p + c] = Math.round(m + (raw[p + c] - m) * .8) } }
  }
  writeFileSync(path.join(out, `${name}.webp`), webp); console.log(name, w, h, webp.length)
}
await browser.close()
