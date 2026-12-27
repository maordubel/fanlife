/**
 * LIFE · the drawings of the tattoo room (lib/life/hood/ink.ts), one painter for the wall, the tile and the skin. Every one is
 * drawn here; the club's crest is the club's own file, taken down to ink. Black with one colour, the way a street parlour
 * works: heavy outline, a little shading in dots, bare skin for the light. Pure canvas (no three.js): 100 × 140 units, `y` down.
 */
import type {InkArt, InkFacts} from '@/lib/life/hood/ink'

type G = CanvasRenderingContext2D
export const INK_W = 100, INK_H = 140
/** old ink: never black, a little blue has come into it */
export const BLACK = '#1c232b'
type P = readonly (readonly [number, number])[]
const trace = (g: G, p: P, close = false) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath() }
const stroke = (g: G, p: P, w = 3.4, c = BLACK, close = false) => { g.strokeStyle = c; g.lineWidth = w; trace(g, p, close); g.stroke() }
const fill = (g: G, p: P, c = BLACK) => { g.fillStyle = c; trace(g, p, true); g.fill() }
const ring = (g: G, x: number, y: number, r: number, w = 3.4, c = BLACK) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke() }
const dot = (g: G, x: number, y: number, r: number, c = BLACK) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
/** shading of dots, thick where `deep` is near one */
const dots = (g: G, x: number, y: number, w: number, h: number, deep: (u: number, v: number) => number) => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < w * h * 0.16; i++) { const u = r(), v = r(); if (r() < deep(u, v)) dot(g, x + u * w, y + v * h, 0.55) } }
/** figures cut like a shirt's: straight strokes and no font, so no phone draws them its own way */
const SEG: Readonly<Record<string, P[]>> = {
  0: [[[0, 0], [1, 0], [1, 2], [0, 2], [0, 0]]], 1: [[[0.15, 0.35], [0.6, 0], [0.6, 2]], [[0.2, 2], [1, 2]]], 2: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [1, 2]]], 3: [[[0, 0], [1, 0], [1, 2], [0, 2]], [[0.25, 1], [1, 1]]],
  4: [[[0, 0], [0, 1.15], [1, 1.15]], [[0.8, 0], [0.8, 2]]], 5: [[[1, 0], [0, 0], [0, 1], [1, 1], [1, 2], [0, 2]]], 6: [[[1, 0], [0, 0], [0, 2], [1, 2], [1, 1], [0, 1]]], 7: [[[0, 0], [1, 0], [0.4, 2]]],
  8: [[[0, 0], [1, 0], [1, 2], [0, 2], [0, 0]], [[0, 1], [1, 1]]], 9: [[[1, 1], [0, 1], [0, 0], [1, 0], [1, 2], [0, 2]]],
}
export function figures(g: G, n: string, cx: number, y: number, w: number, h: number, c: string) {
  const each = w / n.length, k = each * 0.66, t = Math.min(each * 0.24, h * 0.13); g.lineJoin = 'miter'; g.lineCap = 'butt'
  for (const [col, wide] of [[BLACK, t + 3.6], [c, t]] as const) [...n].forEach((ch, i) => { for (const s of SEG[ch] ?? []) stroke(g, s.map(([x, v]) => [cx - w / 2 + i * each + (each - k) / 2 + x * k, y + v * h / 2] as const), wide, col) })
  g.lineJoin = 'round'; g.lineCap = 'round'
}
/** the old leather ball: eighteen panels and a lace */
const ball = (g: G, x: number, y: number, r: number, c: string) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); fill(g, [[x - r, y - r * 0.33], [x + r, y - r * 0.33], [x + r, y + r * 0.33], [x - r, y + r * 0.33]], c)
  for (const v of [-0.33, 0.33]) stroke(g, [[x - r, y + r * v], [x + r, y + r * v]], 2); for (const s of [-1, 1]) for (const u of [0.3, 0.72]) stroke(g, [[x + r * u * s, y - r], [x + r * u * s * 0.92, y - r * 0.33]], 2), stroke(g, [[x + r * u * s, y + r], [x + r * u * s * 0.92, y + r * 0.33]], 2)
  for (let k = -2; k <= 2; k++) stroke(g, [[x + k * r * 0.13, y - r * 0.13], [x + k * r * 0.13, y + r * 0.13]], 1.7); stroke(g, [[x - r * 0.34, y], [x + r * 0.34, y]], 1.7)
  dots(g, x - r, y - r, r * 2, r * 2, (u, v) => Math.max(0, (u + v - 1.1) * 0.9)); g.restore(); ring(g, x, y, r, 4) }
const person = (g: G, x: number, foot: number, k: number, step: number) => { dot(g, x, foot - 58 * k, 6.6 * k); fill(g, [[x - 8 * k, foot - 49 * k], [x + 8 * k, foot - 49 * k], [x + 7 * k, foot - 24 * k], [x - 7 * k, foot - 24 * k]]); g.lineCap = 'round'
  stroke(g, [[x - 3 * k, foot - 25 * k], [x - (3 + step) * k, foot - 12 * k], [x - (5 + step) * k, foot]], 6 * k); stroke(g, [[x + 3 * k, foot - 25 * k], [x + (3 + step) * k, foot - 13 * k], [x + (3 + step * 0.4) * k, foot]], 6 * k) }

const DRAW: Readonly<Record<InkArt, (g: G, f: InkFacts, crest: CanvasImageSource | null) => void>> = {
  // the club's own crest, its light left to the skin
  crest: (g, f, im) => { if (!im) { ring(g, 50, 64, 38, 4); ball(g, 50, 64, 22, f.p); return }
    const w = (im as HTMLImageElement).naturalWidth || (im as HTMLCanvasElement).width || 1, h = (im as HTMLImageElement).naturalHeight || (im as HTMLCanvasElement).height || 1, k = Math.min(92 / w, 112 / h); g.drawImage(im, 50 - w * k / 2, 66 - h * k / 2, w * k, h * k) },
  // the year it all began, between two branches
  founded: (g, f) => { figures(g, String(f.founded ?? ''), 50, 50, 74, 32, f.p); for (const s of [-1, 1]) { const stem: P = Array.from({length: 9}, (_, k) => [50 + s * (4 + 38 * Math.sin(k / 8 * 1.5)), 118 - k * 3.2 - (k / 8) ** 2 * 10] as const); stroke(g, stem, 2.4)
      stem.slice(1).forEach(([x, y], k) => { for (const o of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(s * (0.5 - k * 0.1) + o * 0.85 * s); g.beginPath(); g.ellipse(0, -7, 2.9, 7, 0, 0, 7); g.fillStyle = o > 0 ? BLACK : f.p; g.fill(); g.restore() } }) }
    ball(g, 50, 28, 15, f.p); stroke(g, [[18, 90], [82, 90]], 2.4) },
  // his own year, small and square
  born: (g, f) => { figures(g, String(f.born ?? ''), 50, 52, 84, 36, f.p); stroke(g, [[10, 42], [90, 42]], 2.6); stroke(g, [[10, 98], [90, 98]], 2.6); for (const s of [-1, 0, 1]) { dot(g, 50 + s * 12, 33, 2.4); dot(g, 50 + s * 12, 107, 2.4) } },
  // the scarf tied round the arm: it is a band, so it runs off both sides
  band: (g, f) => { for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? BLACK : f.p; g.fillRect(-2, 46 + k * 7, 104, 7) } for (const y of [45, 88]) stroke(g, [[-2, y], [102, y]], 3.4)
    for (let k = 0; k < 14; k++) stroke(g, [[40 + (k % 7) * 3.4, 88], [38 + (k % 7) * 3.9, 108 + (k % 3) * 3]], 1.8, k % 2 ? f.p : BLACK) },
  // the stand: rows of hands over the rail and a flag above them
  terrace: (g, f) => { fill(g, [[56, 8], [94, 14], [86, 26], [93, 40], [56, 34]], f.p); stroke(g, [[56, 6], [56, 84]], 3.2); stroke(g, [[56, 8], [94, 14], [86, 26], [93, 40], [56, 34]], 2.6, BLACK, true)
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6 - (r % 2); k++) { const x = 12 + (r % 2) * 8 + k * 15.5, y = 62 + r * 19, a = (k * 7 + r * 3) % 4; dot(g, x, y, 5.2); fill(g, [[x - 7, y + 7], [x + 7, y + 7], [x + 8, y + 20], [x - 8, y + 20]]); if (a < 3) stroke(g, [[x - 6, y + 9], [x - 7.5, y - 10 - a * 2]], 3); if (a !== 1) stroke(g, [[x + 6, y + 9], [x + 7.5, y - 12 + a]], 3) }
    fill(g, [[4, 120], [96, 120], [96, 127], [4, 127]], f.p); stroke(g, [[4, 120], [96, 120], [96, 127], [4, 127]], 2.6, BLACK, true) },
  // a man and a boy on the way to the ground, the scarf between them
  walk: (g, f) => { ring(g, 50, 46, 34, 3); g.save(); g.beginPath(); g.arc(50, 46, 32.5, 0, 7); g.clip(); fill(g, [[10, 56], [90, 56], [90, 90], [10, 90]], f.p); for (const x of [24, 76]) { stroke(g, [[x, 60], [x, 24]], 2.6); fill(g, [[x - 8, 17], [x + 8, 17], [x + 8, 26], [x - 8, 26]]) } g.restore()
    person(g, 40, 116, 1.02, 5); person(g, 67, 116, 0.66, 5); stroke(g, [[47, 72], [54, 86], [61.5, 88]], 4); stroke(g, [[34, 69], [46, 69]], 4.4, f.p); stroke(g, [[62.5, 86], [71.5, 86]], 3.4, f.p); stroke(g, [[14, 119], [86, 119]], 3); dots(g, 16, 121, 70, 9, (u, v) => (1 - v) * (1 - Math.abs(u - 0.5) * 1.6)) },
  ball: (g, f) => { ball(g, 50, 70, 38, f.p) },
  // the kitchen radio, and the match coming out of it
  radio: (g, f) => { stroke(g, [[70, 58], [88, 18]], 3); dot(g, 88, 17, 3.4); const b: P = [[10, 58], [90, 58], [90, 112], [10, 112]]; fill(g, b, f.p); stroke(g, b, 4, BLACK, true); dot(g, 33, 85, 18); for (const r of [6, 11]) ring(g, 33, 85, r, 1.6, f.p); fill(g, [[58, 67], [83, 67], [83, 79], [58, 79]]); stroke(g, [[72, 69], [72, 77]], 1.8, f.p); for (const x of [63, 78]) { dot(g, x, 96, 6) } for (const x of [20, 80]) stroke(g, [[x, 112], [x, 118]], 5)
    for (const [r, w] of [[14, 3], [25, 2.6], [36, 2.2]] as const) { g.strokeStyle = BLACK; g.lineWidth = w; g.beginPath(); g.arc(33, 52, r, -2.35, -0.8); g.stroke() } },
  // the mast that is seen from every roof of the quarter
  lights: (g, f) => { fill(g, [[24, 16], [76, 10], [78, 42], [26, 46]]); for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) dot(g, 32 + c * 9.6, 22 + r * 9 - c * 1.1, 3.5, f.p); stroke(g, [[44, 45], [34, 128]], 3.4); stroke(g, [[58, 44], [68, 128]], 3.4); for (let k = 0; k < 6; k++) { const a = 46 + k * 14, b = a + 14, w = (y: number, s: number) => 51 + s * (7 + (y - 45) * 0.12); stroke(g, [[w(a, -1), a], [w(b, 1), b]], 2); stroke(g, [[w(a, 1), a], [w(b, -1), b]], 2) } stroke(g, [[22, 129], [80, 129]], 3.4)
    for (const [x, y, x1, y1] of [[18, 24, 4, 20], [18, 36, 5, 42], [83, 16, 96, 9], [84, 34, 97, 37]] as const) stroke(g, [[x, y], [x1, y1]], 2.4) },
  paw: (g, f) => { g.fillStyle = BLACK; for (const [x, y, a, b, r] of [[24, 58, 9, 13, -0.4], [42, 42, 9.5, 14, -0.12], [62, 43, 9.5, 14, 0.15], [79, 60, 9, 13, 0.42]] as const) { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill() } fill(g, [[51, 64], [66, 74], [78, 92], [72, 105], [58, 102], [51, 100], [43, 102], [29, 105], [24, 92], [36, 74]]); fill(g, [[51, 97], [41, 87], [43, 80], [51, 84], [59, 80], [61, 87]], f.p) },
  // the number of the gate over its two leaves
  gate: (g, f) => { const arch: P = [[14, 122], [14, 58], ...Array.from({length: 11}, (_, k) => [50 - 36 * Math.cos(k / 10 * Math.PI), 58 - 36 * Math.sin(k / 10 * Math.PI)] as const), [86, 58], [86, 122]]; stroke(g, arch, 6); stroke(g, [[8, 123], [92, 123]], 4); for (let x = 24; x < 82; x += 8.7) stroke(g, [[x, 82], [x, 121]], 2.6); stroke(g, [[16, 82], [84, 82]], 3); figures(g, f.gate ?? '', 50, 36, 28 * Math.max(1, (f.gate ?? '').length * 0.8), 38, f.p) },
  // half a ticket, torn where the steward tore it
  stub: (g, f) => { g.save(); g.translate(50, 70); g.rotate(-0.16); g.translate(-50, -70); const edge: P = [[14, 28], [86, 28], [86, 106], ...Array.from({length: 13}, (_, k) => [86 - (k + 1) * 5.54, 106 + (k % 2 ? 0 : 7)] as const)]; fill(g, [[14, 28], [86, 28], [86, 48], [14, 48]], f.p); stroke(g, edge, 3.6, BLACK, true); stroke(g, [[14, 48], [86, 48]], 3); ball(g, 34, 72, 13, f.p); for (const [y, x] of [[64, 82], [73, 76], [82, 80]] as const) stroke(g, [[56, y], [x, y]], 3); for (let k = 0; k < 13; k++) stroke(g, [[24 + k * 4.4, 92], [24 + k * 4.4, 101]], k % 3 ? 1.4 : 2.8); for (const x of [24, 38, 52, 66]) stroke(g, [[x, 38], [x + 8, 38]], 3.4); g.restore() },
  // the away coach from the front, the road under it
  coach: (g, f) => { const b: P = [[18, 24], [82, 24], [88, 98], [12, 98]]; fill(g, [[14, 72], [86, 72], [88, 98], [12, 98]], f.p); stroke(g, b, 4.4, BLACK, true); fill(g, [[24, 40], [76, 40], [79, 68], [21, 68]]); stroke(g, [[34, 64], [44, 44]], 2, f.p); stroke(g, [[56, 64], [66, 44]], 2, f.p); fill(g, [[32, 28], [68, 28], [68, 36], [32, 36]]); for (const x of [24, 76]) { dot(g, x, 85, 6.4); dot(g, x, 85, 2.6, f.p); stroke(g, [[x, 98], [x, 106]], 9) } stroke(g, [[38, 85], [62, 85]], 3); for (const s of [-1, 1]) stroke(g, [[50 + s * 34, 108], [50 + s * 48, 130]], 3); for (const y of [110, 122]) stroke(g, [[50, y], [50, y + 7]], 3.4) },
  key: (g, f) => { dot(g, 50, 36, 25, f.p); ring(g, 50, 36, 25, 5); ball(g, 50, 36, 14, f.p); fill(g, [[45, 61], [55, 61], [55, 126], [45, 126]]); fill(g, [[55, 100], [72, 100], [72, 107], [63, 107], [63, 112], [72, 112], [72, 122], [55, 122]]); for (const y of [66, 71]) stroke(g, [[41, y], [59, y]], 3) },
}
/** one drawing on a clear ground. `crest` is the club's own file once it has loaded; a stencil is the same lines in the transfer paper's violet */
export function paintInk(g: G, art: InkArt, f: InkFacts, crest: CanvasImageSource | null, wide: number, high: number, stencil = false): void {
  g.save(); g.clearRect(0, 0, wide, high); g.scale(wide / INK_W, high / INK_H); g.lineCap = 'round'; g.lineJoin = 'round'; DRAW[art](g, f, crest); g.restore()
  if (stencil) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#4a3f8c'; g.globalAlpha = 0.72; g.fillRect(0, 0, wide, high); g.restore() }
}
