/**
 * LIFE · Ussishkin — the posters' sheet: FAN LIFE's own advertisements in the manner of an old sports hall's, drawn as
 * vectors, printed on tired paper (grain, halftone, a slipped second ink, creases), packed as one WebP per tier.
 *
 *   node --import tsx scripts/life/blender/ussishkin/ads.mjs [--preview <png>]
 *
 * Writes public/life/hall-ads/ads-2048.webp and ads-1024.webp and the sheet's hash into lib/life/hood/places/hallAds.ts.
 * No real brand, no photograph, no yellow (Hapoel hangs them: every texel is checked, rule yellow-hapoel-only).
 */
import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {badge, BLUE, css, DARK, dots, exe, GREEN, INK, LEAH, PAPER, rays, rect, RED, SKY, slip, star, T, tame} from '../../products/art.mjs'
import {AD_CELLS, AD_SHEET} from '../../../../lib/life/hood/places/hallAds.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), out = path.join(root, 'public/life/hall-ads'); mkdirSync(out, {recursive: true})

/** the old coach that took everybody (a side view, nose to the right) */
const coach = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">
 <path d="M8 118V34Q8 8 36 8H330Q366 8 380 40L392 78Q396 90 396 102V118Z" fill="${RED}"/><path d="M8 84H394L396 102V118H8Z" fill="${PAPER}"/><path d="M8 92H396V100H8Z" fill="${BLUE}"/>
 ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${24 + i * 48}" y="24" width="41" height="38" rx="6" fill="#bcd3e2"/><path d="M${24 + i * 48} 62V46L${40 + i * 48} 24H${54 + i * 48}Z" fill="#e4eef3"/>`).join('')}
 <path d="M316 24H338Q354 24 362 44L370 66H316Z" fill="#bcd3e2"/>
 ${[0, 1, 2, 3, 4].map(i => `<circle cx="${46 + i * 48}" cy="50" r="8" fill="${INK}"/><path d="M${38 + i * 48} 62Q${46 + i * 48} 52 ${54 + i * 48} 62Z" fill="${INK}"/>`).join('')}
 <path d="M70 24C50 -6 34 10 6 -8L2 6C30 22 44 8 62 30Z" fill="${RED}"/><path d="M52 6L42 -2L36 8L46 16ZM28 -2L18 -8L14 4L22 8Z" fill="${PAPER}"/>
 <circle cx="84" cy="120" r="25" fill="${INK}"/><circle cx="84" cy="120" r="11" fill="${PAPER}"/><circle cx="310" cy="120" r="25" fill="${INK}"/><circle cx="310" cy="120" r="11" fill="${PAPER}"/><rect x="386" y="86" width="12" height="13" rx="3" fill="#fff"/></g>`
/** a shirt on the line, held by two pegs */
const shirt = (x, y, k, c, trim) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M60 0L4 34L28 84L52 70V210H188V70L212 84L236 34L180 0Q120 34 60 0Z" fill="${c}"/><path d="M60 0Q120 34 180 0L166 -6Q120 16 74 -6Z" fill="${trim}"/><path d="M4 34L28 84L38 78L15 28ZM236 34L212 84L202 78L225 28Z" fill="${trim}"/>
 <path d="M66 92Q74 140 64 200M174 96Q164 150 176 202" stroke="#00000030" stroke-width="7" fill="none"/><text x="120" y="168" font-family="Fat" font-size="92" text-anchor="middle" fill="${trim}">9</text>
 <rect x="70" y="-24" width="9" height="34" rx="3" fill="#9c6a4c"/><rect x="161" y="-24" width="9" height="34" rx="3" fill="#9c6a4c"/></g>`
/** a grown man and a boy from behind, one scarf over both */
const pair = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${INK}">
 <path d="M20 330V170Q20 118 66 110Q92 104 118 110Q166 118 166 170V330Z"/><circle cx="92" cy="68" r="38"/><path d="M196 330V236Q196 200 226 194Q246 190 266 194Q298 200 298 236V330Z"/><circle cx="246" cy="164" r="28"/>
 <path d="M34 150Q18 60 30 8L54 10Q50 80 66 130ZM282 210Q318 140 314 96L292 94Q290 150 262 196Z"/>
 <g transform="translate(0 -34)"><path d="M14 2H330V42H14Z" fill="${RED}" transform="rotate(9 14 2)"/><g transform="rotate(9 14 2)">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${40 + i * 48} 2h24v40h-24z" fill="${PAPER}"/>`).join('')}</g></g></g>`
const pack = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(8)"><path d="M0 10L10 0L20 10L30 0L40 10L50 0L60 10L70 0L80 10L90 0L100 10L110 0L120 10V200L110 210L100 200L90 210L80 200L70 210L60 200L50 210L40 200L30 210L20 200L10 210L0 200Z" fill="${PAPER}"/><rect x="0" y="52" width="120" height="66" fill="${INK}"/>${T(60, 82, 24, 'SEEDS', {f: 'Fat', c: PAPER})}${T(60, 106, 15, 'GATE 5', {c: PAPER})}${[[30, 150], [60, 165], [90, 148], [45, 182], [80, 185]].map(([a, b]) => seed(a, b, .5)).join('')}</g>`
const seed = (x, y, k, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0 -26Q20 0 0 24Q-20 0 0 -26Z" fill="${INK}"/><path d="M-5 -14Q-11 2 -4 16M4 -15Q11 2 5 15" stroke="${PAPER}" stroke-width="3.4" fill="none"/></g>`
const soda = (x, y, k) => { // the real bottle's outline, 1 mm to a unit (art.mjs LEAH)
  const P = LEAH.shape.map(([r, h]) => [r * 1000, (LEAH.H - h) * 1000]), run = (f, t) => P.filter((_, i) => LEAH.shape[i][1] >= f - 1e-6 && LEAH.shape[i][1] <= t + 1e-6), out = q => `M${q.map(([r, v]) => `${r} ${v}`).join('L')}L${[...q].reverse().map(([r, v]) => `${-r} ${v}`).join('L')}Z`
  const [a, b] = LEAH.label.map(h => (LEAH.H - h) * 1000)
  return `<g transform="translate(${x} ${y}) scale(${k})" stroke-linejoin="round"><path d="${out(P)}" fill="#dbe8ee" stroke="${INK}" stroke-width="3.4"/><path d="${out(run(0, .149))}" fill="#d6303d"/>${[.1065, .115, .124].map(h => `<path d="M-21 ${(LEAH.H - h) * 1000}Q0 ${(LEAH.H - h) * 1000 + 4} 21 ${(LEAH.H - h) * 1000}" stroke="#f08a8a" stroke-width="1.8" fill="none"/>`).join('')}
 <path d="M-35.4 ${a - 4}Q0 ${a + 5} 35.4 ${a - 4}V${b + 2}Q0 ${b + 10} -35.4 ${b + 2}Z" fill="${PAPER}"/>${T(-1, a - 13, 25, 'Leah', {f: 'Script', c: RED, w: 56})}<path d="M-29 70V72M-8 34V14" stroke="#fbe3e1" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="-14.5" y="-6" width="29" height="13" rx="2.5" fill="${INK}"/></g>` }
const beer = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M26 6H48V72Q48 90 62 104Q70 112 70 126V262Q70 274 58 274H16Q4 274 4 262V126Q4 112 12 104Q26 90 26 72Z" fill="#70412f" stroke="${INK}" stroke-width="4"/><path d="M15 128V256" stroke="#b98a74" stroke-width="6" stroke-linecap="round"/><rect x="4" y="140" width="66" height="84" fill="${PAPER}"/><circle cx="37" cy="168" r="17" fill="${RED}"/>${T(37, 212, 19, 'SUNNY', {f: 'Fat', c: BLUE, w: 56})}<rect x="22" y="-6" width="30" height="15" rx="3" fill="${RED}"/></g>`
const smokes = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${[16, 34, 52].map((a, i) => rect(a, -34 + i * 9, 14, 60, PAPER) + rect(a, -34 + i * 9, 14, 20, '#a9674a')).join('')}<rect width="96" height="150" rx="4" fill="#0c0c0f" stroke="#54565f" stroke-width="3"/><path d="M0 92L96 60V84L0 116Z" fill="${RED}"/>${T(48, 50, 30, 'MAVRO', {f: 'Tall', c: PAPER, w: 76})}${T(48, 138, 13, 'TWENTY', {c: PAPER})}</g>`

const ADS = {
  sing: (w, h) => rect(0, 0, w, h, BLUE) + rays(200, h / 2 - 10, 1100, 26, SKY, .55) + dots(0, h - 130, w, 130, '#174468', 13) + badge(190, 172, 146)
    + slip(680, 222, 160, 'Fan Life', RED, PAPER, {f: 'Script', w: 560, d: 9}) + `<path d="M400 250Q660 300 950 236L948 250Q660 318 404 264Z" fill="${RED}"/>` + T(680, 338, 58, 'THAT’S THE WAY WE SING IT', {c: PAPER, w: 580}),
  coach: (w, h) => rect(0, 0, w, h, PAPER) + `<circle cx="250" cy="196" r="158" fill="${RED}" opacity=".16"/>` + dots(0, 270, w, 60, '#c9c2b8', 11, -1) + rect(0, 316, w, 60, INK) + [0, 1, 2, 3, 4, 5, 6].map(i => rect(20 + i * 150, 342, 84, 8, PAPER)).join('') + coach(34, 148, 1.12)
    + slip(748, 134, 112, 'SIX O’CLOCK', '#e0a59c', RED, {f: 'Fat', w: 490, d: 5}) + T(748, 200, 45, 'COACHES TO EVERY AWAY DAY', {w: 480}) + T(748, 268, 58, 'Dad has the sandwiches', {f: 'Brush', c: BLUE, w: 470}),
  leah: (w, h) => rect(0, 0, w, h, RED) + rays(820, 200, 1200, 28, '#b01a28', .8) + dots(0, 250, w, 126, DARK, 13) + `<circle cx="826" cy="190" r="164" fill="${PAPER}"/>` + soda(772, 66, 1.36) + soda(880, 66, 1.36)
    + slip(350, 232, 250, 'Leah', DARK, PAPER, {f: 'Script', w: 590, d: 11}) + T(350, 326, 58, 'ASK FOR TWO.', {c: PAPER, w: 420}),
  sunny: (w, h) => rect(0, 0, w, h, PAPER) + rays(212, 240, 1200, 32, '#c9dbe6', .9) + `<circle cx="212" cy="226" r="128" fill="${RED}"/><path d="M160 214Q172 196 186 214M238 214Q252 196 264 214M150 252Q212 316 274 252" stroke="${PAPER}" stroke-width="10" fill="none" stroke-linecap="round"/>` + beer(372, 40, .98)
    + slip(716, 186, 168, 'SUNNY', '#e3a39c', BLUE, {f: 'Fat', w: 530, d: 7}) + T(716, 258, 62, 'Even when we lose', {f: 'Brush', c: RED, w: 470}) + rect(0, h - 62, w, 62, BLUE) + T(w / 2, h - 18, 36, 'BEER · FOR GROWN-UPS · AFTER THE FINAL WHISTLE', {c: PAPER, w: 850}),
  shirt: (w, h) => rect(0, 0, w, h, RED) + rays(210, 190, 1200, 30, '#a81822', .7) + `<path d="M0 40Q210 62 430 30L${w} 16" stroke="${INK}" stroke-width="5" fill="none"/>` + shirt(74, 66, 1.16, PAPER, BLUE) + star(60, 330, 30, PAPER, 4, .22) + star(382, 130, 36, PAPER, 4, .22) + star(398, 366, 22, PAPER, 4, .22)
    + slip(706, 236, 176, 'LUCKY', INK, PAPER, {f: 'Slab', w: 540, d: 9}) + T(706, 92, 54, 'the one shirt', {f: 'Script', c: PAPER}) + rect(436, 292, 540, 62, PAPER) + T(706, 339, 43, 'NEVER WASHED. NEVER LOST.', {c: RED, w: 500}) + T(706, 414, 38, 'FAN LIFE · SOAP NOT INCLUDED', {c: PAPER, w: 420}),
  seat: (w, h) => rect(0, 0, w, h, '#bcd0dc') + rays(236, 232, 760, 28, '#d7e3ea', .9) + `<circle cx="236" cy="222" r="150" fill="${PAPER}"/>` + dots(0, 300, 500, 90, '#7fa0b6', 11) + pair(98, 92, .92) + rect(500, 0, 176, h - 52, PAPER) + badge(588, 92, 70) + T(588, 232, 50, 'SAME', {f: 'Tall'}) + T(588, 292, 58, 'SEAT.', {f: 'Tall', c: RED}) + T(588, 344, 25, 'NEXT', {}) + T(588, 376, 25, 'GENERATION.', {w: 140}) + rect(0, h - 52, w, 52, DARK) + T(w / 2, h - 13, 36, 'LIFE · ONE BOY, ONE CLUB, ALL OF IT', {c: PAPER, w: 610}),
  kol: (w, h) => rect(0, 0, w, h, '#d9e4ea') + rect(10, 10, w - 20, h - 20, 'none', `stroke="${GREEN}" stroke-width="5"`) + slip(w / 2, 118, 104, 'KOL', '#a9c9b8', GREEN, {f: 'Slab', w: 220, d: 5}) + T(w / 2, 158, 29, 'THROAT SWEETS', {w: 214}) + `<ellipse cx="139" cy="262" rx="98" ry="62" fill="${GREEN}"/><ellipse cx="139" cy="252" rx="98" ry="62" fill="#2f8a5c"/><ellipse cx="139" cy="252" rx="82" ry="48" fill="${PAPER}"/>${T(139, 272, 56, 'KOL', {f: 'Slab', c: GREEN})}` + T(w / 2, 368, 31, 'FOR WHOEVER', {w: 200}) + T(w / 2, 412, 40, 'SANG.', {f: 'Fat', c: RED, w: 150}),
  swap: (w, h) => rect(0, 0, w, h, '#d9e4ea') + `<g transform="rotate(-7 120 170)">${rect(34, 70, 140, 190, '#fff')}${rect(44, 80, 120, 140, SKY)}<circle cx="104" cy="132" r="26" fill="#c08a6c"/><path d="M58 220Q62 168 104 166Q146 168 150 220Z" fill="${RED}"/>${T(104, 249, 24, 'GOT', {})}</g><g transform="rotate(8 270 170)">${rect(204, 70, 140, 190, '#fff')}${rect(214, 80, 120, 140, '#c9c6c0')}${T(274, 178, 92, '?', {f: 'Fat', c: '#8d8a86'})}${T(274, 249, 24, 'NEED', {c: RED})}</g>` + T(w / 2, 52, 44, 'THE ALBUM', {f: 'Fat', c: BLUE, w: 320}) + T(w / 2, 318, 34, 'SWAPS AT HALF TIME', {w: 320}),
  mavro: (w, h) => rect(0, 0, w, h, '#17181c') + rays(110, 150, 640, 20, '#212229') + smokes(48, 74, 1) + slip(322, 128, 104, 'MAVRO', DARK, PAPER, {f: 'Tall', w: 296, d: 6}) + rect(174, 150, 296, 9, RED) + T(322, 206, 35, 'BLACK AS EXTRA TIME', {c: PAPER, w: 290}) + rect(0, h - 74, w, 74, PAPER) + T(w / 2, h - 43, 23, 'WARNING: SMOKING COSTS YOU', {w: 420}) + T(w / 2, h - 14, 23, 'THE LAST TEN MINUTES. ADULTS ONLY.', {w: 460}),
  seeds: (w, h) => rect(0, 0, w, h, RED) + rays(120, 170, 640, 22, '#a81822', .8) + pack(74, 62, 1.12) + slip(350, 122, 68, 'Crack on!', DARK, PAPER, {f: 'Brush', w: 250}) + T(350, 200, 46, 'GATE 5 SEEDS', {f: 'Tall', c: PAPER, w: 250}) + rect(224, 222, 252, 44, PAPER) + T(350, 255, 29, 'ONE BAG PER HALF', {c: RED, w: 226}) + seed(262, 312, 1, 40) + seed(330, 306, 1, -30) + seed(404, 316, 1, 70) + seed(456, 296, .8, 10),
  desk: (w, h) => rect(0, 0, w, h, PAPER) + rect(0, 0, w, 14, RED) + rect(0, h - 14, w, 14, RED) + badge(92, 89, 68) + slip(398, 98, 88, 'Fan Life', '#dba39c', RED, {f: 'Script', d: 4}) + T(398, 142, 31, 'OFFICIAL TABLE', {w: 340, ls: 2}),
  web: (w, h) => rect(0, 0, w, h, RED) + rect(8, 8, w - 16, h - 16, 'none', `stroke="${PAPER}" stroke-width="4"`) + T(w / 2, 78, 46, 'fanlife.dubelteam.com', {f: 'Fat', c: PAPER, w: 440}) + T(w / 2, 132, 32, 'NOW ON THE INTERNET, TOO', {c: PAPER, w: 380}),
  fan: (w, h) => rect(0, 0, w, h, PAPER) + T(w / 2, 142, 128, 'FAN LIFE', {f: 'Fat', w: 450}),
  'leah-word': (w, h) => rect(0, 0, w, h, PAPER) + T(w / 2 - 6, 146, 138, 'Leah', {f: 'Script', c: RED, w: 330}),
  'sunny-word': (w, h) => rect(0, 0, w, h, PAPER) + T(w / 2, 142, 122, 'SUNNY', {f: 'Fat', c: BLUE, w: 420}),
  song: (w, h) => rect(0, 0, w, h, PAPER) + T(w / 2, 138, 116, 'One more song', {f: 'Brush', c: INK, w: 450}),
  'floor-fan': (w, h) => rect(0, 0, w, h, '#e6e4df') + star(70, 108, 52, RED) + T(306, 146, 112, 'Fan Life', {f: 'Script', c: RED, w: 340}),
  'floor-life': (w, h) => rect(0, 0, w, h, '#e6e4df') + T(w / 2, 174, 178, 'LIFE', {f: 'Slab', c: RED, w: 420}),
  'floor-gates': (w, h) => rect(0, 0, w, h, '#e6e4df') + T(112, 172, 168, '13', {f: 'Tall', c: RED}) + T(330, 146, 104, 'GATES', {f: 'Fat', w: 280}),
  'floor-album': (w, h) => rect(0, 0, w, h, GREEN) + rect(12, 12, w - 24, h - 24, 'none', `stroke="${PAPER}" stroke-width="7"`) + T(w / 2, 146, 104, 'THE ALBUM', {f: 'Tall', c: PAPER, w: 410}),
  gates: (w, h) => rect(0, 0, w, h, '#d5e1e8') + Array.from({length: 13}, (_, i) => `<path d="M${36 + i * 72} 200V92Q${64 + i * 72} 44 ${92 + i * 72} 92V200Z" fill="${i === 12 ? RED : BLUE}" opacity="${i === 12 ? 1 : .24}"/>`).join('') + slip(w / 2, 142, 124, 'THIRTEEN GATES', PAPER, INK, {f: 'Tall', w: 860, d: 5}) + rect(0, 170, w, 52, INK) + T(w / 2, 210, 38, 'HOW WELL DO YOU KNOW YOUR CLUB?', {c: PAPER, w: 760}),
  bench: (w, h) => rect(0, 0, w, h, BLUE) + [0, 1, 2].map(i => T(180 + i * 336, 82, 78, 'FAN LIFE', {f: 'Fat', c: PAPER, w: 270}) + (i < 2 ? star(348 + i * 336, 54, 24, PAPER) : '')).join(''),
}

const cells = Object.entries(AD_CELLS).map(([id, [x, y, w, h]]) => `<svg style="position:absolute;left:${x}px;top:${y}px" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${ADS[id](w, h)}</svg>`).join('')
const browser = await chromium.launch({executablePath: exe, args: ['--no-sandbox']})
const page = await browser.newPage({viewport: {width: AD_SHEET.w, height: AD_SHEET.h}})
await page.setContent(`<!doctype html><meta charset=utf-8><style>${css}body{margin:0;background:${PAPER}}</style><body>${cells}</body>`)
await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.querySelectorAll('image')].map(i => { const m = new Image(); m.src = i.getAttribute('href'); return m.decode() })) })
const shot = await page.screenshot({type: 'png'}); await browser.close()

// the press and the years: grain, a thin ink, soft folds, darker edges; always the same sheet from the same numbers
const {data, info} = await sharp(shot).removeAlpha().raw().toBuffer({resolveWithObject: true}); let s = 120780
const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
for (const [x, y, w, h] of Object.values(AD_CELLS)) {
  const folds = [w * (.31 + rnd() * .08), w * (.66 + rnd() * .06)], fy = h * (.48 + rnd() * .08)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = ((y + j) * info.width + x + i) * 3, edge = Math.min(i, j, w - 1 - i, h - 1 - j)
    let k = .985 + (rnd() - .5) * .06 - Math.max(0, 1 - edge / 9) * .13
    for (const f of folds) { const d = i - f; if (Math.abs(d) < 5) k += d < 0 ? -.05 * (1 + d / 5) : .045 * (1 - d / 5) }
    { const d = j - fy; if (Math.abs(d) < 4) k += d < 0 ? -.04 * (1 + d / 4) : .035 * (1 - d / 4) }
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
  writeFileSync(path.join(out, `ads-${w}.webp`), webp); hash.update(webp); console.log(`ads-${w}.webp`, webp.length)
}
const file = path.join(root, 'lib/life/hood/places/hallAds.ts'), build = hash.digest('hex').slice(0, 8)
writeFileSync(file, readFileSync(file, 'utf8').replace(/AD_BUILD = '[^']*'/, `AD_BUILD = '${build}'`)); console.log('AD_BUILD', build)
