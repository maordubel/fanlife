/**
 * LIFE · WHAT A BALCONY LOOKS OUT ON (owner, 30.12.2026: the same flat in both towns, and from its balcony the town he is in).
 * Two flat pictures behind the rail, the houses over the way and the town behind them, each moved with the eye as a thing at
 * its own distance moves: a picture that far off, seen through an opening, is the same picture shifted and scaled, so it costs
 * two plain quads and no program of its own. Painted as he comes near, one hour at a time, and let go when he has left.
 * No name, no sign, no building of anybody's: the kinds of house each town is made of.
 */
import * as THREE from 'three'
import {disc, fill, line, mix, plaster, poly, roll, type G} from './placeFront'
import {painted} from './painted'
import {later} from './placeSkin'

/** a layer: metres away, the picture's own metres (it repeats sideways), how far under the floor it begins */
type Layer = {far: number; w: number; h: number; low: number; px: readonly [number, number]}
export const LAYERS: Readonly<Record<'gr' | 'il', {near: Layer; back: Layer}>> = {
  gr: {near: {far: 13, w: 40, h: 22, low: -14, px: [1536, 832]}, back: {far: 300, w: 640, h: 200, low: -80, px: [1024, 320]}},
  il: {near: {far: 17, w: 46, h: 25, low: -15, px: [1536, 832]}, back: {far: 170, w: 360, h: 170, low: -50, px: [1024, 480]}},
}
type R = () => number
const leaves = (g: G, r: R, u: number, v: number, s: number, n: number, greens: readonly string[]) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * s; disc(g, greens[Math.floor(r() * greens.length)]!, u + Math.cos(a) * q * 1.2, v + Math.sin(a) * q * 0.8, s * (0.08 + r() * 0.1)) } }
const GREEN = ['#33502f', '#466b3c', '#5b7f49', '#2a4228'] as const
const lit = '#ffcf9c'
/** the windows with somebody home, kept while a picture is painted: the night is laid over the houses and these are lit again over it */
let home: [number, number, number, number][] = []

/** a cloth let down over a balcony: the slope, its seams, the scalloped edge */
const awning = (g: G, u: number, v: number, w: number, h: number, c: string) => { fill(g, c, u, v, w, h); const l = g.createLinearGradient(0, v, 0, v + h); l.addColorStop(0, 'rgba(0,0,0,.2)'); l.addColorStop(1, 'rgba(255,255,255,.12)'); fill(g, l, u, v, w, h)
  for (let k = 1; k * 1.25 < w; k++) fill(g, 'rgba(0,0,0,.16)', u + k * 1.25, v, 0.03, h); for (let x = 0; x < w - 0.05; x += 0.22) disc(g, mix(c, '#000000', 0.06), u + x + 0.11, v, 0.11) }
const rail = (g: G, u: number, v: number, w: number, c: string, step = 0.13) => { for (let x = 0; x < w; x += step) fill(g, c, u + x, v, 0.03, 0.95); fill(g, c, u, v + 0.95, w, 0.06); fill(g, c, u, v + 0.08, w, 0.04) }
const pane = (g: G, r: R, u: number, v: number, w: number, h: number, night: boolean, leaf: string) => { const on = night && r() < 0.42; fill(g, mix(leaf, '#000000', 0.3), u - 0.06, v - 0.04, w + 0.12, h + 0.1); fill(g, on ? lit : night ? '#1b2029' : '#3a4147', u, v, w, h); if (on) home.push([u, v, w, h]); else fill(g, leaf, u, v + h * (0.3 + r() * 0.4), w, h) ; fill(g, mix(leaf, '#ffffff', 0.4), u + w / 2 - 0.02, v, 0.04, h) }
/** water heated by the sun: the drum, the glass that leans under it */
const boiler = (g: G, u: number, v: number) => { poly(g, '#39444e', [[u, v], [u + 0.95, v], [u + 1.25, v + 0.95], [u + 0.35, v + 0.95]]); line(g, '#77828b', 0.03, [[u + 0.3, v], [u + 0.62, v + 0.95]]); fill(g, '#b9bec1', u + 0.2, v + 0.98, 1.3, 0.42); fill(g, '#e6e9ea', u + 0.2, v + 1.2, 1.3, 0.1); disc(g, '#9ca2a5', u + 0.2, v + 1.19, 0.21); disc(g, '#cfd3d4', u + 1.5, v + 1.19, 0.21) }
const aerial = (g: G, u: number, v: number, h: number) => { line(g, '#50565a', 0.035, [[u, v], [u, v + h]]); for (const k of [0.72, 0.84, 0.95]) line(g, '#50565a', 0.025, [[u - 0.42, v + h * k], [u + 0.42, v + h * k]]) }

function athensNear(g: G, r: R, night: boolean): void {
  // the yard between: old low roofs, a wall, trees gone up on their own
  fill(g, '#7d776c', 0, 0, 40, 8.5); for (const [u, w, h, c] of [[0, 4, 7.4, '#a5665a'], [3.4, 4.2, 6.4, '#b9ab93'], [36, 4, 7, '#9b8f7c']] as const) { fill(g, mix(c, '#000000', 0.25), u, 0, w, h); poly(g, c, [[u - 0.2, h], [u + w + 0.2, h], [u + w - 0.6, h + 1], [u + 0.6, h + 1]]) }
  for (const [u, v, s] of [[1.4, 9, 2.3], [4.9, 8.2, 1.9], [38.2, 9.2, 2.4], [6.6, 6.4, 1.4]] as const) leaves(g, r, u, v, s, 260, GREEN)
  const block = (u: number, w: number, top: number, wall: string, cloths: readonly string[], wood: boolean) => { plaster(g, {u, v: 0, w, h: top}, wall, r, 1.4)
    for (let k = 0; k < 14; k++) { g.globalAlpha = 0.1; fill(g, '#5a5044', u + r() * (w - 0.2), 0, 0.08 + r() * 0.14, top * (0.5 + r() * 0.5)); g.globalAlpha = 1 }
    for (let f = 0; top - f * 3.05 > 1; f++) { const v = top - (f + 1) * 3.05, c = cloths[f % cloths.length]!
      fill(g, 'rgba(30,26,24,.34)', u + 0.25, v + 0.14, w - 0.5, 2.55); for (let x = u + 0.7; x < u + w - 1.2; x += 1.9) pane(g, r, x, v + 0.2, 1.05, 2.05, night, f % 2 ? '#5a4437' : '#8b8f8c')
      if (r() < 0.7) { fill(g, '#e7e6e1', u + w - 1.3, v + 1.7, 0.75, 0.5); disc(g, '#8e9395', u + w - 1.05, v + 1.95, 0.19) }
      fill(g, '#dcd8cc', u - 0.12, v, w + 0.24, 0.2); if (wood && f === 1) { fill(g, '#b98a58', u, v + 0.2, w * 0.72, 0.95); for (let x = 0; x < w * 0.72; x += 0.16) fill(g, '#8f6539', u + x, v + 0.2, 0.025, 0.95) } else rail(g, u, v + 0.2, w, f % 2 ? '#d9dad6' : '#6b5550')
      for (let k = 0; k < 4; k++) if (r() < 0.6) leaves(g, r, u + 0.6 + r() * (w - 1.2), v + 0.75, 0.3 + r() * 0.25, 26, GREEN)
      if (c) awning(g, u + 0.1 + (f % 2) * w * 0.12, v + 1.5, w * (f % 3 === 2 ? 0.55 : 0.84), 1.35, c) }
    fill(g, '#c9c5ba', u - 0.15, top, w + 0.3, 0.3); fill(g, '#efece4', u, top + 0.3, w, 0.45) }
  block(7.6, 9.6, 14.4, '#ddcfae', ['#c3c7cc', '#a9cdbf', '#e3ddd0', '#2f6a55'], true)
  block(17.6, 13.8, 15.8, '#d9d3c4', ['', '#b9bdc4', '#cfcabd', '#a79f95'], false)
  // its top floor stands back under a strip of tiles
  fill(g, '#e6dfcf', 17.9, 13, 13.2, 2.4); for (let k = 0; k < 3; k++) { fill(g, '#d3cab8', 20.4 + k * 2.9, 13.1, 2.75, 2.1); fill(g, '#9a917f', 20.4 + k * 2.9, 13.1, 0.05, 2.1) } pane(g, r, 18.4, 13.1, 1.5, 2, night, '#6e4d3c'); leaves(g, r, 18.6, 14, 0.7, 60, GREEN)
  poly(g, '#8d3c33', [[17.5, 15.35], [31.5, 15.35], [31.2, 15.95], [17.8, 15.95]]); for (let x = 17.6; x < 31.4; x += 0.24) fill(g, '#6f2c27', x, 15.35, 0.05, 0.6)
  block(31.8, 4.6, 12.2, '#e3ddcd', ['#4c79a0', '#b9bdc4', '#a9cdbf'], false)
  // the roofs: the stair's white box, drums and glass, aerials, a dish
  for (const [u, v, w, h] of [[23.4, 16.5, 4.6, 2.5], [10.4, 15.1, 2.6, 1.9], [33, 12.9, 1.8, 1.6]] as const) { plaster(g, {u, v, w, h}, '#e9e8e3', r, 0.9); fill(g, '#c8c6bd', u - 0.1, v + h, w + 0.2, 0.16) }
  boiler(g, 24.2, 19.1); boiler(g, 26, 19.1); boiler(g, 19, 16.4); boiler(g, 14.2, 15); boiler(g, 34.6, 12.8); fill(g, '#2b3034', 22.2, 16.4, 0.5, 1.5); fill(g, '#555c60', 22.1, 17.9, 0.7, 0.14)
  for (const [u, v, h] of [[21.2, 16.4, 2.9], [28.8, 16.4, 3.4], [9.2, 15, 3.2], [13.6, 15, 2.4], [32.6, 12.9, 2.6]] as const) aerial(g, u, v, h)
  g.save(); g.translate(12, 17.4); g.scale(1, 1.25); disc(g, '#d5d7d6', 0, 0, 0.45); disc(g, '#a9adae', 0.1, 0, 0.3); g.restore()
}
function telAvivNear(g: G, r: R, night: boolean): void {
  // the street below: tarmac, parked cars, ficus crowns
  fill(g, '#6a6a68', 0, 0, 46, 5); fill(g, '#a8a298', 0, 4.4, 46, 1.2); for (const [u, c] of [[1, '#dfe1e2'], [5.2, '#8a2f2c'], [28.8, '#3c4650'], [40.5, '#c9cccd']] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(u + 1.9, 4.7, 2, 0.62, 0, 0, 7); g.fill(); fill(g, '#2a3036', u + 0.9, 4.9, 2, 0.45) }
  const strip = (u: number, w: number, top: number, wall: string, old: boolean) => { plaster(g, {u, v: 4.6, w, h: top - 4.6}, wall, r, old ? 2.4 : 1)
    if (old) for (let k = 0; k < 34; k++) { const x = u + 0.4 + r() * (w - 1.4), y = 6 + r() * (top - 7.4), s = 0.25 + r() * 0.8; poly(g, r() < 0.5 ? '#b5aa96' : '#8f8674', Array.from({length: 9}, (_, i) => [x + Math.cos(i / 9 * 6.28) * s * (0.6 + r() * 0.6), y + Math.sin(i / 9 * 6.28) * s * 0.7 * (0.6 + r() * 0.6)] as const)) }
    for (let v = top - 3.1; v > 4.8; v -= 3.1) { for (let x = u + 0.8; x < u + w - 1.4; x += 2.5) pane(g, r, x, v + 0.9, 1.35, 1.25, night, old ? '#7f8a86' : '#d8dbd8'); if (r() < 0.8) { fill(g, '#dcdcd6', u + w - 1.3, v + 1, 0.8, 0.55); disc(g, '#8d9293', u + w - 1, v + 1.27, 0.2) }
      // the long balcony with its round end, the plaster band of the thirties
      fill(g, mix(wall, '#000000', 0.32), u - 0.2, v - 0.05, w * 0.56, 0.14); fill(g, mix(wall, '#ffffff', 0.14), u - 0.35, v + 0.08, w * 0.56, 0.92); disc(g, mix(wall, '#ffffff', 0.14), u - 0.35 + w * 0.56, v + 0.54, 0.46) }
    fill(g, mix(wall, '#000000', 0.18), u - 0.15, top, w + 0.3, 0.35) }
  strip(0, 8.4, 13.2, '#d6d0c3', false); strip(12.5, 15.6, 16.4, '#cbb694', true); strip(30.2, 9, 14, '#e6e2d8', false)
  // its top balcony shut in with iron and glass, and the week's washing under it
  fill(g, '#3b4042', 13, 14, 9.4, 2); for (let x = 13; x < 22.3; x += 0.78) fill(g, night && r() < 0.4 ? lit : '#7f929a', x + 0.06, 14.1, 0.66, 1.75); for (let k = 0; k < 9; k++) fill(g, ['#f3f2ee', '#b3413b', '#3f6f8f', '#f3f2ee', '#59605f'][k % 5]!, 13.6 + k * 0.72, 13 - (k % 3) * 0.12, 0.5, 0.72 + (k % 3) * 0.12); line(g, '#4a4f50', 0.03, [[13.2, 13.74], [20.4, 13.74]])
  // the tall white side of the next house
  plaster(g, {u: 41, v: 4.6, w: 5, h: 20.4}, '#eceae4', r, 0.8); for (let v = 6.6; v < 24; v += 3.05) { pane(g, r, 42.1, v, 1.7, 1.15, night, '#c9cdca'); fill(g, '#cfccc3', 41, v - 0.75, 5, 0.05) }
  for (const u of [14.6, 24.2, 33]) boiler(g, u, u < 28 ? 16.7 : 14.3); aerial(g, 19.4, 16.7, 2.8); aerial(g, 35.4, 14.3, 2.4)
  // a palm in front of it all, and the street's crowns
  for (const [u, v, s] of [[9.6, 6, 2.4], [29, 6.4, 2.2], [38.6, 6, 2]] as const) leaves(g, r, u, v, s, 320, GREEN)
  poly(g, '#7f6a54', [[11.2, 4.4], [11.75, 4.4], [11.6, 10.2], [11.3, 10.2]]); for (let v = 4.6; v < 10; v += 0.26) fill(g, '#5f4e3d', 11.24, v, 0.44, 0.06)
  for (let k = 0; k < 17; k++) { const a = -0.55 + k / 16 * 4.25, L = 2.5 + r() * 0.7, c = GREEN[k % 4]!; let x = 11.45, y = 10.3, px = x, py = y; for (let s = 1; s <= 9; s++) { x = 11.45 + Math.cos(a) * L * s / 9; y = 10.3 + Math.sin(a) * L * s / 9 - (s / 9) ** 2 * 1.5; line(g, c, 0.07, [[px, py], [x, y]]); const nx = -(y - py), ny = x - px, q = 0.5 / Math.hypot(nx, ny) * (1.1 - s / 11); for (const sd of [-1, 1]) line(g, c, 0.06, [[x, y], [x + nx * q * sd * 1.3 + (x - px) * 1.2, y + ny * q * sd * 1.3 - 0.22]]); px = x; py = y } }
}
const sky = (g: G, w: number, h: number, from: number, night: boolean, day: readonly [string, string]) => { const l = g.createLinearGradient(0, from, 0, h); l.addColorStop(0, night ? '#4a4252' : day[1]); l.addColorStop(0.3, night ? '#262d45' : mix(day[1], day[0], 0.55)); l.addColorStop(1, night ? '#0f1629' : day[0]); fill(g, l, 0, 0, w, h) }
const speckle = (g: G, r: R, u: number, v: number, w: number, h: number, night: boolean, step: readonly [number, number], glass: string) => { for (let x = u + step[0] * 0.3; x < u + w - step[0] * 0.5; x += step[0]) for (let y = v + step[1] * 0.35; y < v + h - step[1] * 0.4; y += step[1]) fill(g, night ? (r() < 0.24 ? lit : '#20242e') : glass, x, y, step[0] * 0.55, step[1] * 0.5) }
function athensBack(g: G, r: R, night: boolean): void { const W = 640, H = 200, eye = 80
  sky(g, W, H, eye, night, ['#2f74c4', '#bcd8ea'])
  // the far range in the haze, then the wooded hill with its bare rock
  poly(g, night ? '#2b3045' : '#93a9bd', [[0, 70], [0, 99], ...Array.from({length: 33}, (_, k) => [k * 20, 97 + Math.sin(k / 32 * Math.PI * 6) * 4 + (k % 32 ? r() * 3 : 0)] as const), [W, 70]])
  const hill = (x: number) => 84 + 30 * Math.exp(-(((x - 330) / 105) ** 2)) + 13 * Math.exp(-(((x - 210) / 60) ** 2))
  poly(g, night ? '#18211f' : '#5d6f4a', [[90, 70], ...Array.from({length: 97}, (_, k) => [90 + k * 5, hill(90 + k * 5)] as const), [570, 70]])
  for (let k = 0; k < 1500; k++) { const x = 100 + r() * 460, y = 78 + r() * (hill(x) - 78); disc(g, night ? '#121a19' : r() < 0.12 ? '#a99f86' : r() < 0.5 ? '#465b38' : '#6d8055', x, y, 0.7 + r() * 1.3) }
  fill(g, night ? '#20242f' : '#b9b3a4', 0, 0, W, 34)
  // the town climbing it: white boxes on white boxes
  for (let row = 0; row < 9; row++) { const base = 88 - row * 7; for (let x = -8; x < W; ) { const w = 9 + r() * 15, h = 9 + r() * 12, up = row < 3 ? Math.max(0, hill(x + w / 2) - 90) * (0.42 - row * 0.12) : 0, c = ['#f0ede4', '#e2dac8', '#ece6d8', '#d8c8ad', '#f4f3ee'][Math.floor(r() * 5)]!, wall = night ? mix(c, '#141827', 0.84) : mix(c, '#b6c9d8', Math.max(0, 0.34 - row * 0.05)), y = base + up - 12
    fill(g, wall, x, y - 10, w, h + 10); fill(g, mix(wall, '#000000', 0.16), x + w * 0.74, y - 10, w * 0.26, h + 10); speckle(g, r, x, y - 8, w * 0.72, h + 7, night, [2.5, 3], mix(wall, '#3c4852', 0.45)); if (r() < 0.4) fill(g, night ? '#39404c' : '#c7cdd1', x + r() * w * 0.6, y + h, 2.2, 1.6); x += w * (0.8 + r() * 0.35) } } 
  for (let k = 0; k < 60; k++) disc(g, night ? '#131b1a' : '#4c6a41', r() * W, 20 + r() * 55, 2 + r() * 2.5)
}
function telAvivBack(g: G, r: R, night: boolean): void { const W = 360, H = 170, eye = 50
  sky(g, W, H, eye, night, ['#3b82cb', '#cfe2ee'])
  if (!night) for (let k = 0; k < 11; k++) { const x = 20 + r() * (W - 60), y = 78 + r() * 74; for (let q = 0; q < 26; q++) { const a = x + (r() - 0.5) * 46, b = y + r() * r() * 13, s = 3 + r() * 6, l = g.createRadialGradient(a, b, 0, a, b, s); l.addColorStop(0, 'rgba(255,255,255,.5)'); l.addColorStop(1, 'rgba(255,255,255,0)'); fill(g, l, a - s, b - s, 2 * s, 2 * s) } }
  const tone = (c: string, k = 0) => (night ? mix(c, '#121624', 0.8) : mix(c, '#bcd0de', k))
  // glass far off
  for (const [u, w, h, c] of [[18, 16, 98, '#8aa3b5'], [38, 20, 90, '#7d95a8'], [232, 15, 86, '#9db1bf'], [252, 22, 104, '#8197a8'], [300, 14, 82, '#a5b5bf']] as const) { fill(g, tone(c, 0.35), u, 0, w, h); speckle(g, r, u, 30, w, h - 31, night, [2.2, 2.6], tone('#60798c', 0.3)); fill(g, 'rgba(255,255,255,.14)', u, 0, w * 0.2, h) }
  // the bent slab of the seventies: bands of concrete, and the shade running round its curve
  { const u = 108, w = 38, top = 132; for (let y = 0; y < top; y += 3.4) { fill(g, tone('#c2b7a2'), u, y, w, 2); fill(g, tone('#5f676b'), u, y + 2, w, 1.4); if (night) for (let x = u; x < u + w - 2; x += 2.6) if (r() < 0.2) fill(g, lit, x, y + 2.05, 1.8, 1.25) } const l = g.createLinearGradient(u, 0, u + w, 0); l.addColorStop(0, 'rgba(20,20,26,.5)'); l.addColorStop(0.45, 'rgba(20,20,26,.05)'); l.addColorStop(1, 'rgba(255,246,230,.16)'); fill(g, l, u, 0, w, top); fill(g, tone('#a79c88'), u + w - 6, 0, 6, top + 4); fill(g, tone('#b5ab98'), u + 8, top, 18, 5) }
  // the round white one: a ring of little balconies on every floor
  { const c = 184, R0 = 14, top = 112; const l = g.createLinearGradient(c - R0, 0, c + R0, 0); l.addColorStop(0, tone('#a8a9a6')); l.addColorStop(0.35, tone('#f2f0ea')); l.addColorStop(1, tone('#c1c1bd')); fill(g, l, c - R0, 0, R0 * 2, top); for (let y = 2; y < top - 2; y += 3.5) for (let k = 0; k < 7; k++) { const a = (k + 0.5 + (Math.round(y / 3.5) % 2) * 0.5) / 7 * Math.PI, x = c - Math.cos(a) * R0, s = 1.7 * Math.sin(a) + 0.5; fill(g, night && r() < 0.3 ? lit : tone('#59656c'), x - s * 0.8, y + 1.1, s * 1.6, 1.7); g.fillStyle = tone('#fbfaf6'); g.beginPath(); g.ellipse(x, y + 0.9, s, 0.85, 0, 0, 7); g.fill() } fill(g, tone('#dedcd5'), c - 9, top, 18, 4); fill(g, tone('#b9b8b2'), c - 5, top + 4, 10, 3) }
  fill(g, night ? '#20242f' : '#b3aea2', 0, 0, W, 20)
  // the low white town round their feet
  for (let row = 0; row < 7; row++) for (let x = -6; x < W; ) { const w = 9 + r() * 12, h = 8 + r() * 9, c = tone(['#ece8de', '#dcd3c1', '#e6e1d6', '#d2c6b0'][Math.floor(r() * 4)]!, Math.max(0, 0.26 - row * 0.05)), y = 47 - row * 7; fill(g, c, x, y - 9, w, h + 9); fill(g, mix(c, '#000000', 0.15), x + w * 0.76, y - 9, w * 0.24, h + 9); speckle(g, r, x, y - 7, w * 0.74, h + 6, night, [2.4, 3], mix(c, '#46545c', 0.45)); if (r() < 0.3) disc(g, tone('#4f7044'), x + w, y - 4, 2.6); x += w * (0.85 + r() * 0.3) }
}
const PAINT = {gr: {near: athensNear, back: athensBack}, il: {near: telAvivNear, back: telAvivBack}} as const

export type BalconyView = {/** the pictures move with the eye */ look(eye: {x: number; y: number; z: number}): void; /** painted as he comes near, let go when he has left */ near(d: number): void; hour(dark: boolean): void}
/** @param at the plane of the opening (it looks along +x), `z0`..`z1` and `y0`..`y1` its edges, `floor` the balcony's own floor */
export function hangView(o: {scene: THREE.Object3D; gr: boolean; lite: boolean; dark: boolean; at: number; z0: number; z1: number; y0: number; y1: number; floor: number; keep: <T extends {dispose(): void}>(x: T) => T}): BalconyView {
  const town = o.gr ? 'gr' : 'il', L = o.z1 - o.z0, Hh = o.y1 - o.y0, geo = o.keep(new THREE.PlaneGeometry(L, Hh)), blank = o.keep(new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1)); blank.needsUpdate = true
  let dark = o.dark, want = false, gone = false
  const layers = (['back', 'near'] as const).map((k, i) => { const l = LAYERS[town][k], mat = o.keep(new THREE.MeshBasicMaterial({map: blank, alphaTest: 0.4, fog: false, toneMapped: true, color: '#ffffff'})), m = new THREE.Mesh(geo, mat)
    m.rotation.y = -Math.PI / 2; m.position.set(o.at - i * 0.01, (o.y0 + o.y1) / 2, (o.z0 + o.z1) / 2); m.name = `view:${k}`; o.scene.add(m); return {k, l, mat, m, pic: null as THREE.CanvasTexture | null, of: null as boolean | null} })
  const free = (q: typeof layers[number]) => { q.mat.map = blank; q.pic?.dispose(); q.pic = null; q.of = null }
  o.keep({dispose: () => { gone = true; layers.forEach(free) }})
  const paint = () => { for (const q of layers) later(() => { if (gone || !want || q.of === dark) return
    const hour = dark, f = o.lite ? 0.6 : 1, w = Math.round(q.l.px[0] * f), h = Math.round(q.l.px[1] * f)
    const t = painted(w, h, g => { g.setTransform(w / q.l.w, 0, 0, -h / q.l.h, 0, h); home = []; PAINT[town][q.k](g, roll(q.k === 'near' ? 41 : 77), hour)
      // (a street's houses at night: the pictures keep their lamps and lose their daylight)
      if (hour && q.k === 'near') { g.globalCompositeOperation = 'source-atop'; fill(g, 'rgba(12,16,34,.66)', 0, 0, q.l.w, q.l.h); for (const [u, v, a, b] of home) { fill(g, lit, u, v, a, b); fill(g, 'rgba(120,70,40,.4)', u, v, a * 0.3, b); fill(g, 'rgba(60,40,36,.8)', u + a / 2 - 0.02, v, 0.04, b) } g.globalCompositeOperation = 'source-over' } })
    t.wrapS = THREE.RepeatWrapping; t.repeat.copy(q.mat.map!.repeat); t.offset.copy(q.mat.map!.offset)
    q.pic?.dispose(); q.pic = t; q.of = hour; q.mat.map = t }) }
  return {
    look(e) { const dc = Math.max(0.3, o.at - e.x); for (const q of layers) { const k = (dc + q.l.far) / dc, t = q.mat.map!, z = e.z + (o.z0 - e.z) * k - (o.z0 + o.z1) / 2, y = e.y + (o.y0 - e.y) * k - o.floor - q.l.low
      t.repeat.set(L * k / q.l.w, Hh * k / q.l.h); t.offset.set(z / q.l.w + 0.5, y / q.l.h) } },
    near(d) { if (d > 34) { if (want) { want = false; layers.forEach(free) } } else if (d < 16 && !want) { want = true; paint() } },
    hour(d) { if (d === dark) return; dark = d; if (want) paint() },
  }
}
