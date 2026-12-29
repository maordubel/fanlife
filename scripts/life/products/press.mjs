/**
 * LIFE · the press: the drawings our posters share, and the machine that prints a sheet of them on tired paper (grain, a
 * slipped second ink, folds, darker edges) as one WebP a tier. Used by blender/ussishkin/ads.mjs (the hall) and
 * blender/bloomfield/ads.mjs (the stadium's boards and the street). No real brand, no photograph, no yellow.
 */
import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {BLUE, css, exe, INK, LEAH, PAPER, rect, RED, T, tame} from './art.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

/** the old coach that took everybody (a side view, nose to the right) */
export const coach = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">
 <path d="M8 118V34Q8 8 36 8H330Q366 8 380 40L392 78Q396 90 396 102V118Z" fill="${RED}"/><path d="M8 84H394L396 102V118H8Z" fill="${PAPER}"/><path d="M8 92H396V100H8Z" fill="${BLUE}"/>
 ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${24 + i * 48}" y="24" width="41" height="38" rx="6" fill="#bcd3e2"/><path d="M${24 + i * 48} 62V46L${40 + i * 48} 24H${54 + i * 48}Z" fill="#e4eef3"/>`).join('')}
 <path d="M316 24H338Q354 24 362 44L370 66H316Z" fill="#bcd3e2"/>
 ${[0, 1, 2, 3, 4].map(i => `<circle cx="${46 + i * 48}" cy="50" r="8" fill="${INK}"/><path d="M${38 + i * 48} 62Q${46 + i * 48} 52 ${54 + i * 48} 62Z" fill="${INK}"/>`).join('')}
 <path d="M70 24C50 -6 34 10 6 -8L2 6C30 22 44 8 62 30Z" fill="${RED}"/><path d="M52 6L42 -2L36 8L46 16ZM28 -2L18 -8L14 4L22 8Z" fill="${PAPER}"/>
 <circle cx="84" cy="120" r="25" fill="${INK}"/><circle cx="84" cy="120" r="11" fill="${PAPER}"/><circle cx="310" cy="120" r="25" fill="${INK}"/><circle cx="310" cy="120" r="11" fill="${PAPER}"/><rect x="386" y="86" width="12" height="13" rx="3" fill="#fff"/></g>`
/** a shirt on the line, held by two pegs */
export const shirt = (x, y, k, c, trim) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M60 0L4 34L28 84L52 70V210H188V70L212 84L236 34L180 0Q120 34 60 0Z" fill="${c}"/><path d="M60 0Q120 34 180 0L166 -6Q120 16 74 -6Z" fill="${trim}"/><path d="M4 34L28 84L38 78L15 28ZM236 34L212 84L202 78L225 28Z" fill="${trim}"/>
 <path d="M66 92Q74 140 64 200M174 96Q164 150 176 202" stroke="#00000030" stroke-width="7" fill="none"/><text x="120" y="168" font-family="Fat" font-size="92" text-anchor="middle" fill="${trim}">9</text>
 <rect x="70" y="-24" width="9" height="34" rx="3" fill="#9c6a4c"/><rect x="161" y="-24" width="9" height="34" rx="3" fill="#9c6a4c"/></g>`
/** a grown man and a boy from behind, one scarf over both */
export const pair = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${INK}">
 <path d="M20 330V170Q20 118 66 110Q92 104 118 110Q166 118 166 170V330Z"/><circle cx="92" cy="68" r="38"/><path d="M196 330V236Q196 200 226 194Q246 190 266 194Q298 200 298 236V330Z"/><circle cx="246" cy="164" r="28"/>
 <path d="M34 150Q18 60 30 8L54 10Q50 80 66 130ZM282 210Q318 140 314 96L292 94Q290 150 262 196Z"/>
 <g transform="translate(0 -34)"><path d="M14 2H330V42H14Z" fill="${RED}" transform="rotate(9 14 2)"/><g transform="rotate(9 14 2)">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${40 + i * 48} 2h24v40h-24z" fill="${PAPER}"/>`).join('')}</g></g></g>`
export const pack = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(8)"><path d="M0 10L10 0L20 10L30 0L40 10L50 0L60 10L70 0L80 10L90 0L100 10L110 0L120 10V200L110 210L100 200L90 210L80 200L70 210L60 200L50 210L40 200L30 210L20 200L10 210L0 200Z" fill="${PAPER}"/><rect x="0" y="52" width="120" height="66" fill="${INK}"/>${T(60, 82, 24, 'SEEDS', {f: 'Fat', c: PAPER})}${T(60, 106, 15, 'GATE 5', {c: PAPER})}${[[30, 150], [60, 165], [90, 148], [45, 182], [80, 185]].map(([a, b]) => seed(a, b, .5)).join('')}</g>`
export const seed = (x, y, k, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0 -26Q20 0 0 24Q-20 0 0 -26Z" fill="${INK}"/><path d="M-5 -14Q-11 2 -4 16M4 -15Q11 2 5 15" stroke="${PAPER}" stroke-width="3.4" fill="none"/></g>`
export const soda = (x, y, k) => { // the real bottle's outline, 1 mm to a unit (art.mjs LEAH)
  const P = LEAH.shape.map(([r, h]) => [r * 1000, (LEAH.H - h) * 1000]), run = (f, t) => P.filter((_, i) => LEAH.shape[i][1] >= f - 1e-6 && LEAH.shape[i][1] <= t + 1e-6), out = q => `M${q.map(([r, v]) => `${r} ${v}`).join('L')}L${[...q].reverse().map(([r, v]) => `${-r} ${v}`).join('L')}Z`
  const [a, b] = LEAH.label.map(h => (LEAH.H - h) * 1000)
  return `<g transform="translate(${x} ${y}) scale(${k})" stroke-linejoin="round"><path d="${out(P)}" fill="#dbe8ee" stroke="${INK}" stroke-width="3.4"/><path d="${out(run(0, .149))}" fill="#d6303d"/>${[.1065, .115, .124].map(h => `<path d="M-21 ${(LEAH.H - h) * 1000}Q0 ${(LEAH.H - h) * 1000 + 4} 21 ${(LEAH.H - h) * 1000}" stroke="#f08a8a" stroke-width="1.8" fill="none"/>`).join('')}
 <path d="M-35.4 ${a - 4}Q0 ${a + 5} 35.4 ${a - 4}V${b + 2}Q0 ${b + 10} -35.4 ${b + 2}Z" fill="${PAPER}"/>${T(-1, a - 13, 25, 'Leah', {f: 'Script', c: RED, w: 56})}<path d="M-29 70V72M-8 34V14" stroke="#fbe3e1" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="-14.5" y="-6" width="29" height="13" rx="2.5" fill="${INK}"/></g>` }
export const beer = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M26 6H48V72Q48 90 62 104Q70 112 70 126V262Q70 274 58 274H16Q4 274 4 262V126Q4 112 12 104Q26 90 26 72Z" fill="#70412f" stroke="${INK}" stroke-width="4"/><path d="M15 128V256" stroke="#b98a74" stroke-width="6" stroke-linecap="round"/><rect x="4" y="140" width="66" height="84" fill="${PAPER}"/><circle cx="37" cy="168" r="17" fill="${RED}"/>${T(37, 212, 19, 'SUNNY', {f: 'Fat', c: BLUE, w: 56})}<rect x="22" y="-6" width="30" height="15" rx="3" fill="${RED}"/></g>`
export const smokes = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${[16, 34, 52].map((a, i) => rect(a, -34 + i * 9, 14, 60, PAPER) + rect(a, -34 + i * 9, 14, 20, '#a9674a')).join('')}<rect width="96" height="150" rx="4" fill="#0c0c0f" stroke="#54565f" stroke-width="3"/><path d="M0 92L96 60V84L0 116Z" fill="${RED}"/>${T(48, 50, 30, 'MAVRO', {f: 'Tall', c: PAPER, w: 76})}${T(48, 138, 13, 'TWENTY', {c: PAPER})}</g>`


/** print a sheet: `cells` id → [x, y, w, h], `ads` id → (w, h) => svg. Always the same sheet from the same seed */
export async function printSheet({cells: CELLS, sheet: SHEET, ads: ADS, dir, name, seed: s0, constants, build: KEY, mark = `${KEY} = '`, folds: folded = () => true, css: more = ''}) {
const out = path.join(root, 'public/life', dir); mkdirSync(out, {recursive: true})
const cells = Object.entries(CELLS).map(([id, [x, y, w, h]]) => `<svg style="position:absolute;left:${x}px;top:${y}px" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${ADS[id](w, h)}</svg>`).join('')
const browser = await chromium.launch({executablePath: exe, args: ['--no-sandbox']})
const page = await browser.newPage({viewport: {width: SHEET.w, height: SHEET.h}})
await page.setContent(`<!doctype html><meta charset=utf-8><style>${css}${more}body{margin:0;background:${PAPER}}</style><body>${cells}</body>`)
await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.querySelectorAll('image')].map(i => { const m = new Image(); m.src = i.getAttribute('href'); return m.decode() })) })
// a line that says how wide it may be (`data-max`) is measured in its real face and made smaller until it fits
await page.evaluate(() => { for (const t of document.querySelectorAll('text[data-max]')) { const w = t.getComputedTextLength(), m = +t.dataset.max; if (w > m) t.setAttribute('font-size', +t.getAttribute('font-size') * m / w) } })
const shot = await page.screenshot({type: 'png'}); await browser.close()

// the press and the years: grain, a thin ink, soft folds, darker edges; always the same sheet from the same numbers
const {data, info} = await sharp(shot).removeAlpha().raw().toBuffer({resolveWithObject: true}); let s = s0
const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
for (const [id, [x, y, w, h]] of Object.entries(CELLS)) { const fold = folded(id)
  const folds = [w * (.31 + rnd() * .08), w * (.66 + rnd() * .06)], fy = h * (.48 + rnd() * .08)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = ((y + j) * info.width + x + i) * 3, edge = Math.min(i, j, w - 1 - i, h - 1 - j)
    let k = .985 + (rnd() - .5) * .06 - Math.max(0, 1 - edge / 9) * .13
    if (fold) for (const f of folds) { const d = i - f; if (Math.abs(d) < 5) k += d < 0 ? -.05 * (1 + d / 5) : .045 * (1 - d / 5) }
    if (fold) { const d = j - fy; if (Math.abs(d) < 4) k += d < 0 ? -.04 * (1 + d / 4) : .035 * (1 - d / 4) }
    const worn = rnd() < .006 ? .35 : 0
    for (let c = 0; c < 3; c++) { let v = data[p + c]; v = 22 + v * (233 / 255); v += (226 - v) * worn; data[p + c] = Math.max(0, Math.min(255, v * k)) }
  }
}
const hash = createHash('sha256')
for (const w of [2048, 1024]) {
  let raw = w === 2048 ? data : await sharp(data, {raw: info}).resize(w).raw().toBuffer(), webp
  const size = {width: w, height: raw.length / 3 / w, channels: 3}
  tame(raw)
  for (let n = 0; ; n++) { // the codec can push a texel back into the band: calm its neighbours and print again
    webp = await sharp(raw, {raw: size}).webp({quality: 80, smartSubsample: true}).toBuffer(); const back = await sharp(webp).removeAlpha().raw().toBuffer(), was = Buffer.from(back); if (!tame(back)) break
    if (n === 12) throw new Error('yellow left in the sheet')
    for (let i = 0; i < back.length; i += 3) if (back[i] !== was[i] || back[i + 1] !== was[i + 1] || back[i + 2] !== was[i + 2]) { const x = i / 3 % w, y = Math.floor(i / 3 / w)
      for (let b = Math.max(0, y - 3); b <= Math.min(size.height - 1, y + 3); b++) for (let a = Math.max(0, x - 3); a <= Math.min(w - 1, x + 3); a++) { const q = (b * w + a) * 3, m = (raw[q] + raw[q + 1] + raw[q + 2]) / 3; for (let c = 0; c < 3; c++) raw[q + c] = Math.round(m + (raw[q + c] - m) * .7) } }
  }
  writeFileSync(path.join(out, `${name}-${w}.webp`), webp); hash.update(webp); console.log(`${name}-${w}.webp`, webp.length)
}
const file = path.join(root, constants), build = hash.digest('hex').slice(0, 8)
writeFileSync(file, readFileSync(file, 'utf8').replace(new RegExp(`${mark}[^']*'`), `${mark}${build}'`)); console.log(KEY, build)
}
