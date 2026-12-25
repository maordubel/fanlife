/**
 * LIFE · our own products: the labels their 3D models wear, by the hand that drew their posters (art.mjs).
 * One 512 picture a product, laid out as build.py unfolds it. No real brand; no yellow (rule yellow-hapoel-only).
 *
 *   node --import tsx scripts/life/products/labels.mjs <work>      → <work>/<id>-512.webp, <id>-256.webp
 */
import {chromium} from 'playwright'
import {mkdirSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {BLUE, css, DARK, exe, GREEN, INK, LEAH, PAPER, rays, rect, RED, slip, star, T, tame} from './art.mjs'

const work = process.argv[2]; if (!work) { console.error('usage: labels.mjs <work>'); process.exit(2) } mkdirSync(work, {recursive: true})
const N = 512
/** a bottle unrolled: 0-400 the glass from the lip to the foot (its front at a quarter and three quarters), 404-444 the cap's
 *  skirt, the cap's top at (56, 480) and the foot at (140, 480). `print` is drawn 200 wide and stretched to the glass's turn */
const bottle = (glass, deep, shine, cap, y0, y1, print, top) => rect(0, 0, N, 400, glass) + rect(0, 0, N, 26, deep, 'opacity=".5"') + rect(0, 372, N, 28, deep)
  + [0, 1].map(i => rect(i * 256 + 196, 0, 26, 400, shine, 'opacity=".55"') + rect(i * 256 + 232, 0, 8, 400, shine, 'opacity=".35"') + rect(i * 256 + 2, 0, 34, 400, deep, 'opacity=".55"')).join('')
  + rect(0, y0, N, y1 - y0, PAPER) + rect(0, y0, N, 5, cap) + rect(0, y1 - 5, N, 5, cap) + [128, 384].map(x => `<g transform="translate(${x} ${y0}) scale(1.5 1)">${print}</g>`).join('')
  + rect(0, 404, N, 108, deep) + rect(0, 404, N, 40, cap) + Array.from({length: 22}, (_, i) => rect(i * 23.3, 404, 8, 40, '#00000030')).join('') + `<circle cx="56" cy="480" r="32" fill="${cap}"/>${top}`

const crate = (c, dark, word) => rect(0, 0, N, N, c) + rect(0, 0, N, 14, dark) + rect(0, 286, N, 14, dark) + `<rect x="176" y="34" width="160" height="46" rx="22" fill="${dark}"/>` + word + [16, 486].map(x => rect(x, 14, 10, 272, dark, 'opacity=".5"')).join('')
  + rect(0, 310, N, 202, dark) + Array.from({length: 9}, (_, i) => rect(i * 60, 310, 6, 202, '#00000055')).join('')

const DRAW = {
  // Leah's glass is clear in the model, so the picture is the drink seen through it, and the round label on the body
  'leah-bottle': () => { const row = h => 400 * (1 - h / LEAH.H), [a, b] = LEAH.label.map(row), k = 1.13
    return rect(0, 0, N, 400, '#d3293a') + rect(0, 0, N, row(LEAH.fill), '#e4eef2') + rect(0, row(.012), N, 30, '#9c1525') + [.1065, .115, .124].map(h => rect(0, row(h) - 3, N, 5, '#ec6f76')).join('') + [0, 1].map(i => rect(i * 256 + 200, 0, 22, 400, '#f7b3b3', 'opacity=".5"')).join('')
      + rect(0, b, N, a - b, PAPER) + rect(0, b + 4, N, 5, RED) + rect(0, a - 9, N, 5, RED) + [128, 384].map(x => `<g transform="translate(${x} ${b}) scale(${k} 1)">${T(0, 57, 54, 'Leah', {f: 'Script', c: RED, w: 128})}${T(0, 79, 15, 'ASK FOR TWO', {w: 92})}</g>`).join('')
      + rect(0, 404, N, 108, '#8c1322') + rect(0, 404, N, 40, INK) + Array.from({length: 22}, (_, i) => rect(i * 23.3, 404, 8, 40, '#ffffff22')).join('') + `<circle cx="56" cy="480" r="32" fill="${INK}"/>` + T(56, 490, 30, 'L', {f: 'Script', c: PAPER}) },
  'sunny-bottle': () => bottle('#613626', '#331a12', '#a87760', RED, 208, 330, `<circle cx="0" cy="38" r="25" fill="${RED}"/><path d="M-12 34q3 -6 7 0M5 34q3 -6 7 0M-13 42q13 15 26 0" stroke="${PAPER}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` + T(0, 94, 32, 'SUNNY', {f: 'Fat', c: BLUE, w: 128}) + T(0, 111, 11, 'BEER · FOR GROWN-UPS', {w: 112}), star(56, 480, 17, PAPER)),
  'mavro-pack': () => { const face = x => rect(x, 0, 220, 340, '#101114') + rect(x, 88, 220, 2, '#3a3b42') + T(x + 110, 176, 62, 'MAVRO', {f: 'Tall', c: PAPER, w: 178}) + `<path d="M${x} 236L${x + 220} 196V226L${x} 266Z" fill="${RED}"/>`
    return rect(0, 0, N, N, '#101114') + face(0) + T(110, 304, 20, 'TWENTY', {c: PAPER, ls: 4}) + face(220) + rect(220, 0, 220, 90, '#101114') + rect(232, 278, 196, 52, PAPER) + T(330, 300, 15, 'SMOKING COSTS YOU', {w: 176}) + T(330, 320, 15, 'THE LAST TEN MINUTES', {w: 176})
      + rect(440, 0, 72, 340, '#101114') + `<path d="M440 196H512V226H440Z" fill="${RED}"/>` + rect(0, 350, 80, 80, PAPER) + rect(80, 350, 80, 80, '#a9674a') + Array.from({length: 26}, () => 0).map((_, i) => rect(84 + (i * 37) % 72, 354 + (i * 53) % 72, 3, 3, '#8a4f36')).join('') + rect(160, 350, 80, 80, '#b9bbc0') + rect(240, 350, 80, 80, '#c9a48c') },
  'gate5-seeds': () => rect(0, 0, N, N, PAPER) + [0, 256].map(x => `<svg x="${x}" y="0" width="256" height="400" viewBox="0 0 256 400">${rect(0, 0, 256, 400, RED) + rays(128, 250, 400, 18, '#a81822', .8) + rect(0, 0, 256, 26, PAPER) + rect(0, 374, 256, 26, PAPER) + slip(128, 92, 52, 'Crack on!', DARK, PAPER, {f: 'Brush', w: 206})
      + rect(18, 116, 220, 74, INK) + T(128, 158, 44, 'GATE 5', {f: 'Tall', c: PAPER, w: 130}) + T(128, 182, 18, 'SUNFLOWER SEEDS', {c: PAPER, w: 176}) + (x ? T(128, 250, 22, 'SHELLS IN THE BAG,', {c: PAPER, w: 190}) + T(128, 278, 22, 'NOT ON THE STEPS.', {c: PAPER, w: 190}) : '')
      + [[70, 262, 20], [128, 290, -14], [186, 256, -34], [96, 336, 60], [170, 332, 10]].slice(x ? 3 : 0).map(([a, b, r]) => `<g transform="translate(${a} ${b}) rotate(${r})"><path d="M0 -26Q20 0 0 24Q-20 0 0 -26Z" fill="${INK}"/><path d="M-5 -14Q-11 2 -4 16M4 -15Q11 2 5 15" stroke="${PAPER}" stroke-width="3.4" fill="none"/></g>`).join('')}</svg>`).join('') + rect(0, 410, 100, 100, INK) + rect(20, 410, 10, 100, PAPER) + rect(66, 410, 10, 100, PAPER),
  'kol-tin': () => rect(0, 0, N, N, '#c6cbd0') + rect(0, 0, N, 360, GREEN) + `<ellipse cx="256" cy="180" rx="236" ry="160" fill="none" stroke="${PAPER}" stroke-width="8"/>` + slip(256, 214, 150, 'KOL', '#123f29', PAPER, {f: 'Slab', w: 320}) + T(256, 82, 34, 'THROAT SWEETS', {c: PAPER, w: 230}) + T(256, 268, 36, 'FOR WHOEVER SANG', {c: PAPER, w: 270})
    + rect(0, 370, N, 60, PAPER) + [64, 192, 320, 448].map(x => T(x, 409, 26, 'KOL', {f: 'Slab', c: GREEN, w: 60})).join(''),
  'coach-ticket': () => rect(0, 0, N, N, PAPER) + rect(0, 0, N, 40, RED) + T(18, 31, 28, 'SIX O’CLOCK COACHES', {f: 'Fat', c: PAPER, a: 'start', w: 330}) + rect(0, 196, N, 26, BLUE) + T(18, 90, 38, 'AWAY DAY', {f: 'Tall', a: 'start', w: 150}) + T(18, 124, 22, 'ONE MAN, ONE CHILD', {f: 'Type', a: 'start', w: 230}) + T(18, 152, 22, 'SEAT: BY DAD', {f: 'Type', a: 'start', w: 156}) + T(18, 180, 18, 'BRING SANDWICHES', {f: 'Type', a: 'start', w: 170})
    + `<path d="M372 44V194" stroke="${INK}" stroke-width="3" stroke-dasharray="7 7"/>` + T(442, 128, 78, '18', {f: 'Tall', c: RED}) + T(442, 166, 30, ':00', {f: 'Tall', c: RED}) + T(442, 72, 20, 'DEPARTS', {w: 96}) + rect(0, 230, N, 222, '#ded8ce') + T(256, 326, 30, 'THE COACH DOES NOT WAIT', {w: 400}) + T(256, 366, 30, 'FOR PENALTIES', {w: 220}),
  'lucky-box': () => rect(0, 0, N, N, RED) + rays(195, 300, 640, 24, '#a81822', .7) + slip(195, 92, 88, 'LUCKY', INK, PAPER, {f: 'Slab', w: 320, d: 5}) + T(195, 126, 26, 'THE ONE SHIRT', {c: PAPER, w: 210}) + rect(40, 146, 310, 268, '#cfdbe2') + rect(40, 146, 310, 268, 'none', `stroke="${PAPER}" stroke-width="8"`)
    + `<path d="M84 410V206Q86 178 128 168L160 158Q195 188 230 158L262 168Q304 178 306 206V410Z" fill="${PAPER}"/><path d="M160 158Q195 188 230 158L240 164Q195 206 150 164Z" fill="${BLUE}"/><path d="M112 206V410M278 206V410" stroke="#00000022" stroke-width="5"/>` + T(195, 350, 124, '9', {f: 'Fat', c: BLUE}) + `<path d="M52 400L170 158H206L88 400Z" fill="#fff" opacity=".18"/>`
    + rect(40, 430, 310, 40, PAPER) + T(195, 460, 27, 'NEVER WASHED. NEVER LOST.', {c: RED, w: 290}) + rect(396, 0, 116, N, DARK) + `<g transform="translate(454 256) rotate(90)">${T(0, 18, 54, 'LUCKY', {f: 'Slab', c: PAPER, w: 220})}</g>`,
  'leah-crate': () => crate(RED, DARK, slip(256, 216, 132, 'Leah', DARK, PAPER, {f: 'Script', w: 300, d: 7}) + T(256, 264, 30, 'ASK FOR TWO.', {c: PAPER, w: 190})),
  'sunny-crate': () => crate(BLUE, '#123a5e', slip(256, 210, 104, 'SUNNY', '#123a5e', PAPER, {f: 'Fat', w: 380, d: 6}) + T(256, 262, 30, 'EVEN WHEN WE LOSE', {c: PAPER, w: 280})),
}

const browser = await chromium.launch({executablePath: exe, args: ['--no-sandbox']}), page = await browser.newPage({viewport: {width: N, height: N}})
for (const [id, draw] of Object.entries(DRAW)) {
  await page.setContent(`<!doctype html><meta charset=utf-8><style>${css}body{margin:0}</style><body><svg width="${N}" height="${N}" viewBox="0 0 ${N} ${N}">${draw()}</svg>`)
  await page.evaluate(() => document.fonts.ready)
  const {data} = await sharp(await page.screenshot({type: 'png'})).removeAlpha().raw().toBuffer({resolveWithObject: true})
  for (const w of [512, 256]) {
    const raw = w === N ? data : await sharp(data, {raw: {width: N, height: N, channels: 3}}).resize(w).raw().toBuffer(); let webp
    for (let n = 0; ; n++) { tame(raw); webp = await sharp(raw, {raw: {width: w, height: w, channels: 3}}).webp({quality: 82, smartSubsample: true, effort: 6}).toBuffer(); if (!tame(await sharp(webp).removeAlpha().raw().toBuffer())) break; if (n > 5) throw new Error(id + ': yellow left') }
    writeFileSync(path.join(work, `${id}-${w}.webp`), webp)
  }
}
writeFileSync(path.join(work, 'leah.json'), JSON.stringify(LEAH))
await browser.close(); console.log(Object.keys(DRAW).length, 'labels')
