/**
 * LIFE · Ussishkin — the posters' sheet: FAN LIFE's own advertisements in the manner of an old sports hall's, drawn as
 * vectors, printed on tired paper (grain, halftone, a slipped second ink, creases), packed as one WebP per tier.
 *
 *   node --import tsx scripts/life/blender/ussishkin/ads.mjs [--preview <png>]
 *
 * Writes public/life/hall-ads/ads-2048.webp and ads-1024.webp and the sheet's hash into lib/life/hood/places/hallAds.ts.
 * No real brand, no photograph, no yellow (Hapoel hangs them: every texel is checked, rule yellow-hapoel-only).
 */
import {badge, BLUE, DARK, dots, GREEN, INK, PAPER, rays, rect, RED, SKY, slip, star, T} from '../../products/art.mjs'
import {beer, coach, pack, pair, printSheet, seed, shirt, smokes, soda} from '../../products/press.mjs'
import {AD_CELLS, AD_SHEET} from '../../../../lib/life/hood/places/hallAds.ts'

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

await printSheet({cells: AD_CELLS, sheet: AD_SHEET, ads: ADS, dir: 'hall-ads', name: 'ads', seed: 120780, constants: 'lib/life/hood/places/hallAds.ts', build: 'AD_BUILD'})
