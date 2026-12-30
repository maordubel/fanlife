/**
 * LIFE · THE WALLS INSIDE A PLACE (owner, 24.12.2026: "all our rooms look completely identical"). Five rooms of five
 * different trades had one beige plaster and one grey band. Each has its own wall now, the one its people would have given it,
 * and its own floor where a pattern is the point (the café's chequers, the family's cement tiles). One strip of wall a place,
 * `STRIP.w` metres long and as high as the room, painted once and laid round the room end to end; its left edge meets its right.
 * No word is painted, no crest, no result. Pure canvas (no three.js); `placeSkin.ts` hangs it.
 */
import type {VenueId} from '@/lib/life/hood/places/venue'
import {boards, corrugated, courses, disc, fill, line, mix, page, plaster, poly, roll, type G, type Ink} from './placeFront'

export const STRIP = {w: 3, h: 3.2} as const
/** `wall`: the plain tone under the picture (and of a wall that is cut down for the lens); `low`: the band at the foot; `trim`; the lamp's light */
export type Room = {wall: string; low: string; trim: string; light: string}
export const ROOM: Readonly<Record<Exclude<VenueId, 'park'>, Room>> = {
  cafe: {wall: '#e6d6bd', low: '#6a4431', trim: '#432b20', light: '#ffd9b4'},
  workshop: {wall: '#a85f4b', low: '#7c4334', trim: '#3c3431', light: '#fff3ea'},
  ticket: {wall: '#ece4d4', low: '#4d7f7a', trim: '#2f4a49', light: '#e6f2f2'},
  office: {wall: '#7a5238', low: '#5b3b29', trim: '#3a251a', light: '#ffdcb8'},
  media: {wall: '#3c4a60', low: '#262f3e', trim: '#171c26', light: '#ffe6cc'},
  station: {wall: '#e2e7e6', low: '#3f5a66', trim: '#26363e', light: '#eaf3f6'},
  adult_home: {wall: '#dcb7a0', low: '#efe6da', trim: '#8c5f49', light: '#ffd6ae'},
  business: {wall: '#8f9ba5', low: '#6b757e', trim: '#39434c', light: '#eef4f8'},
  training: {wall: '#eceeea', low: '#3f7150', trim: '#2c4a38', light: '#f3f8f6'},
  flat_cheap: {wall: '#b9ae96', low: '#6d7f76', trim: '#453a30', light: '#ffd2a6'},
  flat_average: {wall: '#ece8de', low: '#e2ddd1', trim: '#b9ab86', light: '#ffe8d2'},
  tattoo: {wall: '#dcd5c8', low: '#23373b', trim: '#15171a', light: '#ffe9d6'},
  flat_luxury: {wall: '#efece5', low: '#e6e1d7', trim: '#e9e5dc', light: '#fff3ea'},
}
const {w: W, h: H} = STRIP, full = {u: 0, v: 0, w: W, h: H}
const rail = (g: G, c: string, v: number, h: number) => { fill(g, c, 0, v, W, h); fill(g, mix(c, '#ffffff', 0.25), 0, v + h * 0.78, W, h * 0.22); fill(g, 'rgba(0,0,0,.28)', 0, v - 0.02, W, 0.02) }
type Paint = (g: G, i: Ink, r: () => number) => void
const PAINT: Readonly<Record<keyof typeof ROOM, Paint>> = {
  // the café: panelling to the shoulder, smoke-warmed paint over it, a shelf-line of scarves nobody has taken down since
  cafe: (g, i, r) => { plaster(g, full, '#e6d6bd', r, 1, true); const l = g.createLinearGradient(0, H, 0, 2); l.addColorStop(0, 'rgba(120,80,46,.34)'); l.addColorStop(1, 'rgba(120,80,46,0)'); fill(g, l, 0, 2, W, 1.2)
    boards(g, {u: 0, v: 0, w: W, h: 1.1}, '#6a4431', 0.15, r); rail(g, '#432b20', 1.1, 0.07); rail(g, '#432b20', 0, 0.12); rail(g, '#432b20', 3.0, 0.05)
    for (let k = 0; k < 6; k++) { const u = 0.12 + k * 0.5, a = k % 3 === 2 ? mix(i.p, '#2a1a14', 0.35) : i.p, b = k % 3 === 1 ? '#efe6d4' : i.s; for (let s = 0; s < 8; s++) fill(g, s % 2 ? b : a, u, 2.98 - (s + 1) * 0.075, 0.17, 0.077); for (let f = 0; f < 5; f++) fill(g, a, u + 0.01 + f * 0.035, 2.31, 0.014, 0.075) } },
  // the workshop: bare brick, whitewash that stopped where the ladder did, and the ghosts of banners painted against it
  workshop: (g, i, r) => { const red = i.gr ? '#b58d6e' : '#a85f4b'; courses(g, full, red, '#b9a595', 0.25, 0.08, 0.012, r, {vary: 0.16}); g.globalAlpha = 0.8; fill(g, '#e9e2d8', 0, 2.1, W, H); for (let u = 0; u < W - 0.01; u += 0.1) { const low = 1.72 + Math.abs(Math.sin(u * Math.PI / 0.75)) * 0.12 + r() * 0.16; fill(g, '#e9e2d8', u, low, 0.1, 2.1 - low) } g.globalAlpha = 1
    for (let k = 0; k < 40; k++) { g.globalAlpha = 0.5; fill(g, red, r() * (W - 0.2), 2.1 + r() * 1.1, 0.08 + r() * 0.12, 0.05) } g.globalAlpha = 0.55; for (const [c, u, v, w, h] of [[i.p, 0.35, 0.42, 1.0, 0.72], [i.s, 1.7, 0.3, 0.85, 1.05]] as const) { g.strokeStyle = c; g.lineWidth = 0.05; g.strokeRect(u, v, w, h); for (let k = 0; k < 26; k++) disc(g, c, u + (r() - 0.1) * w * 1.2, v + (r() - 0.1) * h * 1.2, 0.008 + r() * 0.02) } g.globalAlpha = 1; fill(g, '#5c4a41', 0, 0, W, 0.1) },
  // the ticket office: glazed municipal tiles, one line in the club's colour at the height of a hand
  ticket: (g, i, r) => { plaster(g, full, '#ece4d4', r, 0.6, true); courses(g, {u: 0, v: 0, w: W, h: 1.65}, '#4d7f7a', '#cfd8d2', 0.15, 0.15, 0.008, r, {vary: 0.13, bond: 0, shine: 0.35}); fill(g, '#efe9dc', 0, 1.35, W, 0.075); fill(g, i.p, 0, 1.37, W, 0.035); rail(g, '#2f4a49', 1.65, 0.05); rail(g, '#2f4a49', 0, 0.09) },
  // the club's office: walnut panels floor to ceiling, the green baize of a hundred meetings
  office: (g, i, r) => { boards(g, full, '#7a5238', 0.5, r); for (const [v, h] of [[0.2, 0.72], [1.08, 1.5]] as const) for (let k = 0; k < 4; k++) { const u = 0.075 + k * 0.75; fill(g, '#4a2f20', u, v, 0.6, h); fill(g, '#93684a', u + 0.02, v, 0.58, h - 0.02); fill(g, '#80573c', u + 0.045, v + 0.045, 0.51, h - 0.09); for (let q = 0; q < 9; q++) { g.globalAlpha = 0.16; line(g, '#3a2418', 0.008, [[u + 0.08 + q * 0.05, v + 0.05], [u + 0.07 + q * 0.05 + r() * 0.03, v + h * 0.5], [u + 0.08 + q * 0.05, v + h - 0.06]]) } g.globalAlpha = 1 } rail(g, '#5b3b29', 0, 0.14); rail(g, '#5b3b29', 0.98, 0.06); rail(g, '#5b3b29', 2.68, 0.09); fill(g, '#ece2d2', 0, 2.78, W, 0.42); fill(g, i.p, 0, 2.82, W, 0.045) },
  // the press desk: ink-blue wall, and over it the pages themselves, pinned as they came off the press
  media: (g, i, r) => { plaster(g, full, '#3c4a60', r, 1, true); fill(g, '#262f3e', 0, 0, W, 0.9); rail(g, '#e2dccf', 0.9, 0.04); for (let k = 0; k < 15; k++) page(g, r, 0.06 + (k % 5) * 0.59, 1.02 + Math.floor(k / 5) * 0.62, 0.42 + r() * 0.05, 0.54, ['#ded8ca', '#cfc8b8', '#e8e2d5'][k % 3]!, '#262a33', k % 7 === 3 ? i.p : undefined); rail(g, '#171c26', 0, 0.1) },
  // the station: pale enamel, the line running round the hall with its stops, and room left for the map of it
  station: (g, i, r) => { courses(g, full, '#e6ebea', '#bcc5c5', 0.3, 0.15, 0.01, r, {vary: 0.03, shine: 0.5}); courses(g, {u: 0, v: 0, w: W, h: 0.9}, '#3f5a66', '#2c4049', 0.3, 0.15, 0.01, r, {vary: 0.08, shine: 0.25}); fill(g, i.p, 0, 2.3, W, 0.085); for (const u of [0.5, 1.5, 2.5]) { disc(g, '#ffffff', u, 2.342, 0.095); disc(g, '#26363e', u, 2.342, 0.062) }
    rail(g, '#26363e', 0, 0.09) },
  // the family's room: paper with a leaf in it, white panelling to the hip
  adult_home: (g, i, r) => { fill(g, i.gr ? '#cddad6' : '#e3c0a9', 0, 0, W, H); const a = i.gr ? '#a9c0ba' : '#cf9d82', b = i.gr ? '#8faea6' : '#b97f64'; for (let j = 0; j < 9; j++) for (let k = 0; k < 10; k++) { const u = k * 0.3 + (j % 2) * 0.15, v = 1.05 + j * 0.26; for (const s of [-1, 1]) for (const du of u < 0.12 ? [0, W] : [0]) { g.fillStyle = s > 0 ? a : b; g.beginPath(); g.ellipse(u + du + s * 0.045, v + 0.08, 0.026, 0.075, -s * 0.6, 0, 7); g.fill() } fill(g, b, u - 0.004, v - 0.04, 0.008, 0.14) }
    fill(g, '#efe6da', 0, 0, W, 0.98); for (let k = 0; k < 6; k++) { g.strokeStyle = '#cdbfae'; g.lineWidth = 0.016; g.strokeRect(0.05 + k * 0.5, 0.2, 0.4, 0.64); g.strokeStyle = '#ffffff'; g.lineWidth = 0.008; g.strokeRect(0.066 + k * 0.5, 0.19, 0.4, 0.64) } rail(g, '#f7f1e8', 0.98, 0.06); rail(g, '#f7f1e8', 0, 0.13); },
  // the factory floor: sheet and girders, a safety line, numbers of bays told by strokes
  business: (g, i, r) => { corrugated(g, full, '#95a1ab', 0.125); courses(g, {u: 0, v: 0, w: W, h: 1.2}, '#a19f9a', '#7d7b77', 0.375, 0.2, 0.012, r, {vary: 0.1}); g.save(); g.beginPath(); g.rect(0, 1.2, W, 0.13); g.clip(); fill(g, '#eee9e0', 0, 1.2, W, 0.13); for (let u = -0.375; u < W + 0.4; u += 0.375) poly(g, i.p, [[u, 1.2], [u + 0.19, 1.2], [u + 0.32, 1.33], [u + 0.13, 1.33]]); g.restore()
    for (const u of [0.02, 1.52]) { fill(g, '#46525c', u, 0, 0.16, H); fill(g, '#5f6d78', u + 0.02, 0, 0.03, H); for (let v = 0.2; v < H; v += 0.4) { disc(g, '#2f3941', u + 0.045, v, 0.012); disc(g, '#2f3941', u + 0.115, v, 0.012) } } rail(g, '#46525c', 2.78, 0.16); for (let k = 0; k < 18; k++) { g.globalAlpha = 0.13; fill(g, '#7a4c32', r() * (W - 0.1), 1.4 + r() * 1.2, 0.03, 0.3 + r() * 0.4) } g.globalAlpha = 1 },
  // the dressing room: white tiles that have heard everything, pitch green underfoot, the club at the height of a shoulder
  training: (g, i, r) => { courses(g, full, '#eff1ee', '#c6cdc8', 0.2, 0.1, 0.007, r, {vary: 0.03, shine: 0.6}); courses(g, {u: 0, v: 0, w: W, h: 0.7}, '#3f7150', '#2f573d', 0.2, 0.1, 0.007, r, {vary: 0.1, shine: 0.25}); fill(g, i.p, 0, 1.5, W, 0.2); fill(g, i.s, 0, 1.575, W, 0.05); for (let k = 0; k < 4; k++) { const u = 0.37 + k * 0.75; fill(g, '#8d9689', u - 0.05, 1.79, 0.1, 0.05); fill(g, '#5c6a5e', u - 0.012, 1.72, 0.024, 0.08) } for (let k = 0; k < 9; k++) { g.globalAlpha = 0.14; disc(g, '#5f5144', r() * (W - 0.3) + 0.15, 0.3 + r() * 0.8, 0.1) } g.globalAlpha = 1; rail(g, '#2c4a38', 0, 0.06) },
  // the cheap room: two paints that never matched, a stain with a coastline, pale squares where somebody's pictures were
  flat_cheap: (g, i, r) => { plaster(g, full, '#c4b9a2', r, 2.2, true); plaster(g, {u: 0, v: 0, w: W, h: 1.42}, '#6d7f76', r, 1.6, true); poly(g, '#6d7f76', [[0, 1.4], ...Array.from({length: 13}, (_, k) => [k * W / 12, 1.42 + (k % 12 ? (r() - 0.5) * 0.04 : 0)] as const), [W, 1.4]])
    for (const [u, v, s] of [[0.9, 2.78, 0.42], [1.02, 2.72, 0.3]] as const) { g.globalAlpha = 0.22; poly(g, '#7a5a38', Array.from({length: 18}, (_, k) => [u + Math.cos(k / 18 * 6.28) * s * (0.8 + r() * 0.35), v + Math.sin(k / 18 * 6.28) * s * 0.75 * (0.8 + r() * 0.35)] as const)) } g.globalAlpha = 0.5; for (const [u, v, w, h] of [[1.75, 1.75, 0.42, 0.56], [2.35, 1.95, 0.3, 0.4]] as const) { fill(g, '#d6cdb9', u, v, w, h); disc(g, '#4a3f36', u + w / 2, v + h + 0.04, 0.012) } g.globalAlpha = 0.6; line(g, '#5a4e42', 0.009, [[2.1, H], [2.16, 2.9], [2.07, 2.72], [2.19, 2.55], [2.14, 2.38]]); g.globalAlpha = 1
    for (const [u, v, s] of [[0.4, 0.85, 0.17], [2.5, 0.5, 0.22]] as const) { poly(g, '#d3c9b6', Array.from({length: 12}, (_, k) => [u + Math.cos(k / 12 * 6.28) * s * (0.6 + r() * 0.5), v + Math.sin(k / 12 * 6.28) * s * (0.6 + r() * 0.5)] as const)) } rail(g, '#5c4c3e', 0, 0.11); void i },
  // the flat on the square: white plaster that has been painted over since the fifties, and a tile at its foot
  flat_average: (g, i, r) => { plaster(g, full, '#ece8de', r, 0.7, true); g.globalAlpha = 0.5; for (let k = 0; k < 5; k++) { const u = 0.3 + r() * 2.3, v = 1.8 + r() * 1.1; line(g, '#c9c2b3', 0.006, [[u, v], [u + 0.1 + r() * 0.12, v - 0.1], [u + 0.14 + r() * 0.2, v - 0.26]]) } g.globalAlpha = 1; rail(g, '#a98468', 0, 0.09); void i },
  // the tattoo room: deep green tiles to the shoulder that wipe clean, pale plaster over them, sheets of drawings hung off a rail
  tattoo: (g, i, r) => { plaster(g, full, '#dcd5c8', r, 0.9, true); courses(g, {u: 0, v: 0, w: W, h: 1.35}, '#23373b', '#101c1f', 0.15, 0.075, 0.006, r, {vary: 0.14, shine: 0.45}); rail(g, '#15171a', 1.35, 0.06); fill(g, i.p, 0, 1.41, W, 0.02); rail(g, '#15171a', 0, 0.1); fill(g, '#15171a', 0, 2.92, W, 0.03)
    for (let k = 0; k < 7; k++) { const u = 0.08 + k * 0.42, v = 2.42 - (k % 3) * 0.05; fill(g, '#1c232b', u + 0.14, v + 0.42, 0.012, 2.93 - v - 0.42); fill(g, '#f3eee2', u, v, 0.29, 0.42); const c = k % 2 ? i.p : '#1c232b'; if (k % 3 === 0) { disc(g, c, u + 0.145, v + 0.24, 0.085); disc(g, '#f3eee2', u + 0.145, v + 0.24, 0.05) } else if (k % 3 === 1) poly(g, c, [[u + 0.145, v + 0.08], [u + 0.25, v + 0.27], [u + 0.2, v + 0.34], [u + 0.145, v + 0.29], [u + 0.09, v + 0.34], [u + 0.04, v + 0.27]]); else for (let j = 0; j < 4; j++) fill(g, j % 2 ? i.p : '#1c232b', u + 0.05, v + 0.1 + j * 0.06, 0.19, 0.06) } },
  // the flat across town: white from the ceiling's plaster down to a dark red skirting
  flat_luxury: (g, i, r) => { plaster(g, full, '#efece5', r, 0.8, true); rail(g, '#46352c', 0, 0.13); void i },
}
export function paintWall(g: G, id: string, ink: Ink): void { const p = PAINT[id as keyof typeof PAINT]; if (!p) return; g.save(); p(g, ink, roll([...id].reduce((s, c) => s + c.charCodeAt(0), 31))); g.restore() }

/** a floor with a pattern of its own, one square of it `FLOOR[id].m` metres wide (the rest keep their photographed floors, roomKit.ts) */
export const FLOOR: Readonly<Partial<Record<VenueId, {m: number}>>> = {cafe: {m: 0.8}, ticket: {m: 0.6}, adult_home: {m: 0.8}, flat_cheap: {m: 1.2}, flat_average: {m: 1.6}, flat_luxury: {m: 1.2728}}
export function paintFloor(g: G, id: string, ink: Ink): void {
  const m = FLOOR[id as VenueId]?.m, r = roll(id.length * 17); if (!m) return
  const wear = () => { for (let k = 0; k < 90; k++) { g.globalAlpha = 0.05; disc(g, r() < 0.5 ? '#000000' : '#ffffff', m * (0.1 + r() * 0.8), m * (0.1 + r() * 0.8), m * 0.08 * r()) } g.globalAlpha = 1 }
  if (id === 'cafe') { const q = m / 4; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { fill(g, '#8c8377', a * q, b * q, q, q); fill(g, mix((a + b) % 2 ? '#e4dccb' : ink.gr ? '#3a566b' : '#355a50', r() < 0.5 ? '#000000' : '#ffffff', r() * 0.08), a * q + 0.002, b * q + 0.002, q - 0.004, q - 0.004) } }
  else if (id === 'ticket') { const q = m / 6; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { fill(g, '#8d8a83', a * q, b * q, q, q); fill(g, mix(a % 3 === 1 && b % 3 === 1 ? '#3f6d69' : '#d8d3c7', r() < 0.5 ? '#000000' : '#ffffff', r() * 0.07), a * q + 0.002, b * q + 0.002, q - 0.004, q - 0.004) } }
  // the cement tile of the old houses: a star in every four, terracotta and the sea
  else if (id === 'adult_home') { const q = m / 4, A = '#a4573f', B = ink.gr ? '#4e7280' : '#5d7f78', C = '#e9dfce'; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { g.save(); g.translate((a + 0.5) * q, (b + 0.5) * q); g.scale(a % 2 ? -q / 2 : q / 2, b % 2 ? -q / 2 : q / 2); fill(g, C, -1, -1, 2, 2); poly(g, B, [[1, 1], [0.1, 1], [0.45, 0.45], [1, 0.1]]); poly(g, A, [[-1, -1], [0, -1], [-0.35, -0.35], [-1, 0]]); g.strokeStyle = B; g.lineWidth = 0.09; g.beginPath(); g.arc(-1, -1, 1.45, 0, Math.PI / 2); g.stroke(); disc(g, A, 0.62, -0.62, 0.17); disc(g, A, -0.62, 0.62, 0.17); g.restore(); g.strokeStyle = '#8c8377'; g.lineWidth = 0.003; g.strokeRect(a * q, b * q, q, q) } }
  // tiles the colour of honey bread, a different oven every row: ground stone in them, dark joints
  else if (id === 'flat_average') { const q = m / 8; fill(g, '#7a5836', 0, 0, m, m); for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const c = mix(['#b57f4c', '#a97344', '#bd8853', '#a26c3f'][Math.floor(r() * 4)]!, r() < 0.5 ? '#000000' : '#ffffff', r() * 0.08), u = a * q + 0.003, v = b * q + 0.003, s = q - 0.006; fill(g, c, u, v, s, s); for (let k = 0; k < 46; k++) fill(g, ['#8a5a34', '#d3a878', '#6f4a2f', '#c4966a'][k % 4]!, u + r() * (s - 0.012), v + r() * (s - 0.012), 0.004 + r() * 0.009, 0.004 + r() * 0.007) } }
  // herringbone, stained the red-brown of old waxed oak: blocks of 45 by 9, laid at half a right angle, and the tile closes on itself
  else if (id === 'flat_luxury') { const B = 0.09, n = 5, tone = ['#5f3423', '#6a3b28', '#552e20', '#733f2b', '#633625']; fill(g, '#361a12', 0, 0, m, m); g.save(); g.beginPath(); g.rect(0, 0, m, m); g.clip(); g.rotate(-Math.PI / 4)
    const block = (x: number, y: number, w: number, h: number, k: number) => { const t = 0.0022; fill(g, tone[k % 5]!, x * B + t, y * B + t, w * B - 2 * t, h * B - 2 * t); g.globalAlpha = 0.2; for (let e = 1; e < 6; e++) { const c = (e * 3 + k) % 4 ? '#2c130c' : '#a8684a'; if (w > h) fill(g, c, x * B + t, (y + e / 6) * B, w * B - 2 * t, 0.003); else fill(g, c, (x + e / 6) * B, y * B + t, 0.003, h * B - 2 * t) } g.globalAlpha = 1 }
    for (let j = -4; j <= 4; j++) for (let k = -24; k <= 24; k++) { const a = ((k % 10) + 10) % 10, b = ((j % 2) + 2) % 2, seed = (a * 7 + b * 13 + a * a * 3) % 25; block(k + j * n, k - j * n, n, 1, seed); block(k + j * n + n, k - j * n + 1 - n, 1, n, seed * 3 + 2) } g.restore() }
  // lino, printed to look like something better, worn through where the last ten people stood
  else { const q = m / 6; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { fill(g, (a + b) % 2 ? '#8b6a50' : '#7b5b44', a * q, b * q, q, q); for (let k = 0; k < 5; k++) { g.globalAlpha = 0.2; if ((a + b) % 2) fill(g, '#4e382a', a * q, b * q + (k + 0.5) * q / 5, q, 0.004); else fill(g, '#4e382a', a * q + (k + 0.5) * q / 5, b * q, 0.004, q) } g.globalAlpha = 1 } }
  wear()
}
