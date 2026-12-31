/**
 * LIFE · the city — THE LANDMARKS' DRAWINGS: one inked elevation per kind of landmark, the same drawing on the illustrated
 * map (standing up off the paper at its real place, `MapWorld`) and on the street's horizon (a flat, unlit silhouette at
 * its real bearing, `rush-render/look/horizon.ts`). Pure geometry: polygons in drawing metres, x across (centred), y up
 * from the ground line, each part with a TONE that the map paints from its tokens and the street from its palette.
 *
 * States: a landmark RISING is drawn lower inside a scaffold; one that was there and is GONE for a while (the Old Bridge
 * after November 1993, the Avala tower after April 1999) is drawn as what was left (`ruin`).
 */
import type {Glyph, LandmarkState} from './types'

export const TONES = ['rock', 'hill', 'far', 'light', 'mass', 'dark', 'roof', 'copper', 'lit', 'signal', 'water', 'green', 'brick', 'glass', 'sand'] as const
export type Tone = typeof TONES[number]
export type Pt = readonly [number, number]
export type Part = {tone: Tone; pts: Pt[]}
export type Drawing = {parts: Part[]; /** its extent: half width and height in drawing metres */ w: number; h: number}

const R = (tone: Tone, x0: number, x1: number, y0: number, y1: number): Part => ({tone, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]})
const P = (tone: Tone, ...pts: Pt[]): Part => ({tone, pts})
/** the top half of a circle, standing on y */
const dome = (tone: Tone, cx: number, y: number, r: number, n = 10): Part => ({tone, pts: [[cx - r, y], ...Array.from({length: n - 1}, (_, i) => { const a = Math.PI * (1 - (i + 1) / n); return [cx + Math.cos(a) * r, y + Math.sin(a) * r] as Pt }), [cx + r, y]]})
/** a thin band along a polyline (cables, arches) */
function band(tone: Tone, line: Pt[], t: number): Part {
  const up: Pt[] = [], dn: Pt[] = []
  line.forEach(([x, y], i) => { const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * t / 2, ny = dx / l * t / 2; up.push([x + nx, y + ny]); dn.push([x - nx, y - ny]) })
  return {tone, pts: [...up, ...dn.reverse()]}
}
const curve = (x0: number, x1: number, f: (x: number) => number, n = 12): Pt[] => Array.from({length: n + 1}, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, f(x)] as Pt })

/** a hill that is a neighbourhood (Kastella): flats in terraces up its side, trees between them, a white chapel on the top */
function townHill(): Part[] {
  const side = (x: number) => 15 * Math.cos(Math.min(1, Math.abs(x) / 41) * Math.PI / 2) ** 1.25, own = (n: number) => { const v = Math.sin(n * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v) }
  const out: Part[] = [P('green', [-42, 0], ...curve(-41, 41, side, 20), [42, 0])]
  // from the back of the hill to its foot: each row covers the feet of the one above it
  for (let row = 5; row >= 0; row--) { const y = row * 2.45, half = 41 * (1 - (y / 15.6) ** 1.5) - 1
    for (let x = -half + own(row) * 2, i = 0; x < half - 2; i++) { const n = row * 40 + i, w = 3 + own(n) * 2.2, h = 2.5 + own(n + 7) * 1.5, tone: Tone = (['light', 'sand', 'light', 'mass', 'sand'] as const)[Math.floor(own(n + 3) * 5)]!
      if (own(n + 5) > 0.1) { out.push(R(tone, x, x + w, y, y + h)); for (let f = 1; f * 0.95 < h - 0.3; f++) out.push(R('dark', x + 0.35, x + w - 0.35, y + f * 0.95 - 0.2, y + f * 0.95 + 0.12)) }
      x += w + (own(n + 11) < 0.3 ? 1.1 : 0.12) } }
  return [...out, R('lit', -1.8, 1.8, 14.6, 17.4), P('roof', [-2.1, 17.4], [2.1, 17.4], [0, 18.6]), R('lit', 2, 3, 14.6, 19.4)]
}

function base(g: Glyph): Part[] {
  switch (g) {
    case 'acropolis': return [
      P('rock', [-36, 0], [-31, 6], [-24, 10], [-10, 13], [14, 13], [26, 10], [32, 5], [38, 0]),
      R('lit', -13, 11, 13, 14.6), ...Array.from({length: 9}, (_, i) => R('lit', -12 + i * 2.6, -10.9 + i * 2.6, 14.6, 20)), R('lit', -13, 11, 20, 21.6), P('lit', [-13, 21.6], [11, 21.6], [-1, 24.2])]
    case 'hill': return [P('hill', [-40, 0], [-28, 8], [-12, 15], [4, 16], [20, 11], [34, 4], [42, 0])]
    case 'chapelHill': return [P('hill', [-26, 0], [-14, 10], [-5, 24], [0, 27], [6, 23], [14, 10], [26, 0]), R('lit', -2, 2, 25, 30), P('dark', [-2.4, 30], [2.4, 30], [0, 31.6])]
    case 'townHill': return townHill()
    case 'crossHill': return [P('hill', [-40, 0], [-22, 12], [-6, 19], [8, 20], [24, 12], [40, 0]), R('lit', 3, 4.4, 19.5, 32), R('lit', 0.4, 7, 27, 28.4)]
    case 'mountain': return [P('far', [-70, 0], [-48, 14], [-34, 10], [-18, 24], [-4, 18], [10, 28], [26, 16], [44, 20], [70, 0])]
    case 'clock': return [R('light', -2.6, 2.6, 0, 18), R('dark', -3.4, 3.4, 18, 19), R('light', -2.2, 2.2, 19, 24), R('lit', -1.3, 1.3, 20.4, 22.8), P('dark', [-2.7, 24], [2.7, 24], [0, 26.8])]
    case 'belltower': return [R('light', -3, 3, 0, 22), R('dark', -1.9, -0.5, 17, 20.5), R('dark', 0.5, 1.9, 17, 20.5), P('roof', [-3.5, 22], [3.5, 22], [0, 30])]
    case 'spire': return [R('mass', -4.5, 4.5, 0, 20), R('mass', -3.2, 3.2, 20, 27), R('lit', -1.3, 1.3, 22, 24.4), R('copper', -2, 2, 27, 32), P('copper', [-1.6, 32], [1.6, 32], [0, 39])]
    case 'minaret': return [R('light', -1.2, 1.2, 0, 22), R('dark', -2.1, 2.1, 18, 19), P('roof', [-1.4, 22], [1.4, 22], [0, 28])]
    case 'mosque': return [R('light', -13, 13, 0, 8), dome('roof', 0, 8, 8.5), dome('roof', -9, 8, 3.6, 6), dome('roof', 9, 8, 3.6, 6), R('light', -17, -15.2, 0, 24), P('roof', [-17.3, 24], [-14.9, 24], [-16.1, 29]), R('light', 15.2, 17, 0, 24), P('roof', [14.9, 24], [17.3, 24], [16.1, 29])]
    case 'archBridge': return [R('water', -26, 26, -1, 1.4), R('light', -24, -14.5, 0, 12), R('light', 14.5, 22, 0, 10),
      P('light', ...curve(-15, 15, x => 5.4 + 9.6 * (1 - (x / 15) ** 2)), ...curve(15, -15, x => 4 + 8.2 * (1 - (x / 15) ** 2)))]
    case 'suspension': return [R('mass', -21, -19, 0, 26), R('mass', 19, 21, 0, 26), R('mass', -42, 42, 9, 10.4),
      band('dark', [[-42, 10.4], [-20, 26], ...curve(-20, 20, x => 11 + 15 * (x / 20) ** 2, 10).slice(1, -1), [20, 26], [42, 10.4]], 0.7)]
    case 'cranes': return [-18, -2, 14].flatMap((x0, i) => [R('dark', x0 - 4, x0 - 3, 0, 14 + i), R('dark', x0 + 3, x0 + 4, 0, 14 + i), R('dark', x0 - 6, x0 + 11, 14 + i, 15.8 + i), P('dark', [x0 - 3, 15.8 + i], [x0 + 3, 15.8 + i], [x0, 21 + i]), R('signal', x0 + 10, x0 + 11, 15.8 + i, 16.8 + i)])
    case 'hammerhead': return [R('dark', -2, 2, 0, 30), R('dark', -17, 13, 30, 33), R('dark', -7, -1, 26, 30), R('signal', 12, 13, 33, 34)]
    case 'ferry': return [R('water', -32, 32, -1, 0.6), P('light', [-24, 0], [22, 0], [27, 5], [-26, 5]), R('light', -15, 11, 5, 9), R('light', -10, 6, 9, 12), R('lit', -14, 10, 6.2, 7.2), R('dark', 1.5, 5, 12, 16)]
    case 'fortress': return [R('mass', -30, 30, 0, 8), ...[-30, -18, -6, 6, 18].map(x => R('mass', x, x + 3, 8, 9.6)), R('mass', -31, -24, 0, 12), R('mass', 24, 31, 0, 12), R('mass', -4, 4, 0, 15), R('dark', 13.4, 14.6, 8, 20), R('dark', 13, 15, 20, 23.4)]
    case 'tower': return [R('mass', -4, 4, 0, 40), ...[8, 14, 20, 26, 32].map(y => R('lit', -3.2, 3.2, y, y + 0.8)), R('dark', -3, 3, 40, 42)]
    case 'towers': return [R('mass', -13, -5, 0, 44), R('mass', -2, 6, 0, 40), P('mass', [9, 0], [15, 0], [15, 36], [9, 33]), ...[10, 18, 26, 34].flatMap(y => [R('lit', -12, -6, y, y + 0.8), R('lit', -1, 5, y - 2, y - 1.2)])]
    case 'tvtower': return [P('mass', [-3, 0], [3, 0], [1.2, 30], [-1.2, 30]), R('mass', -3.4, 3.4, 30, 35), R('lit', -3, 3, 32, 33), R('dark', -0.35, 0.35, 35, 48)]
    case 'bunker': return [R('dark', -14, 14, 0, 20), R('dark', -15.5, -10.5, 20, 23.5), R('dark', 10.5, 15.5, 20, 23.5), R('dark', -6, 6, 20, 21.5), ...[5, 10, 15].map(y => R('mass', -12, 12, y, y + 0.5))]
    case 'lighthouse': return [R('light', -5.5, -2.2, 0, 4), P('light', [-2.2, 0], [2.2, 0], [1.4, 16], [-1.4, 16]), R('lit', -1.6, 1.6, 16, 19), P('dark', [-2, 19], [2, 19], [0, 21.2])]
    case 'dome': return [R('light', -14, 14, 0, 10), dome('roof', 0, 10, 9.4, 12), R('light', -1, 1, 19.2, 22)]
    case 'archRoof': return [R('light', -26, 26, 0, 8), band('light', curve(-31, 31, x => 22 * (1 - (x / 31) ** 2), 14), 1.1), band('light', curve(-27, 27, x => 19 * (1 - (x / 27) ** 2), 14), 0.9)]
    case 'market': return [R('mass', -18, 18, 0, 9), R('signal', -10, 10, 9, 13), R('lit', -14, 14, 3, 4.2)]
    case 'necropolis': return [P('hill', [-30, 0], [-18, 10], [0, 14], [16, 9], [30, 0]), R('mass', -1, 1, 14, 24), R('mass', -1.8, 1.8, 24, 26.4), R('mass', 8, 9.4, 10, 16), R('mass', -10, -8.8, 11, 15.5),
      R('mass', -36, -25, 0, 12), P('mass', [-31.6, 12], [-29.4, 12], [-30.5, 23])]
    case 'walledTown': return [P('hill', [-44, 0], [-34, 7], [-30, 10], [30, 10], [34, 7], [44, 0]), R('mass', -30, 30, 10, 12.4),
      ...[-26, -18, -11, 4, 12, 20].map((x, i) => R('light', x, x + 6, 12.4, 16 + (i % 3) * 1.6)), R('light', -3, 1, 12.4, 32), P('roof', [-3.4, 32], [1.4, 32], [-1, 34.4]), dome('roof', 9, 17.6, 4, 8)]
    case 'pyramids': return [P('sand', [-42, 0], [-14, 0], [-28, 14]), P('sand', [-17, 0], [19, 0], [1, 19]), P('sand', [15, 0], [35, 0], [25, 10])]
    case 'concertHall': return [R('brick', -15, 15, 0, 14), P('glass', [-15, 14], [15, 14], [15, 22], [9, 24.5], [3.5, 21], [-2, 25.5], [-7.5, 22], [-15, 24.5])]
    case 'groves': return Array.from({length: 7}, (_, i) => dome('green', -21 + i * 7, 0, 3.3, 6))
    case 'palace': return [R('light', -14, 14, 0, 12), R('light', -15, -10, 0, 16), P('roof', [-15.4, 16], [-9.6, 16], [-12.5, 21]), R('light', 10, 15, 0, 16), P('roof', [9.6, 16], [15.4, 16], [12.5, 21]), R('lit', -9, 9, 5, 6.2)]
    case 'shrine': return [P('green', [-22, 0], [22, 0], [16, 3], [10, 3], [8, 5], [-8, 5], [-10, 3], [-16, 3]), R('light', -7, 7, 5, 12), R('light', -4.6, 4.6, 12, 16), dome('roof', 0, 16, 4.6, 8)]
    case 'promenade': return [R('light', -26, 26, 0, 1.4), ...[-18, 0, 18].flatMap(x => [R('dark', x - 0.4, x + 0.4, 1.4, 10), P('green', [x - 5, 9], [x, 11.5], [x + 5, 9], [x, 10.2])])]
  }
}

/** what was left of a landmark that was there and is gone for a while */
function ruin(g: Glyph): Part[] {
  if (g === 'archBridge') return [R('water', -26, 26, -1, 1.4), R('light', -24, -14.5, 0, 12), R('light', 14.5, 22, 0, 10), band('dark', [[-14.5, 9], [0, 7.6], [14.5, 8.6]], 0.5)]
  if (g === 'tvtower') return [P('mass', [-3, 0], [3, 0], [2.4, 6], [0.6, 4.6], [-1.6, 7.2], [-2.4, 5])]
  return base(g).map(p => ({...p, pts: p.pts.map(([x, y]) => [x, Math.min(y, 6 + Math.abs(Math.sin(x * 1.7)) * 4)] as Pt)}))
}
/** a landmark being built: the lower part inside a scaffold of poles to its full height */
function rising(g: Glyph): Part[] {
  const full = base(g), top = Math.max(...full.flatMap(p => p.pts.map(q => q[1]))), xs = full.flatMap(p => p.pts.map(q => q[0])), x0 = Math.min(...xs), x1 = Math.max(...xs)
  const lower = full.map(p => ({...p, pts: p.pts.map(([x, y]) => [x, Math.min(y, top * 0.55)] as Pt)}))
  const poles = [0, 0.33, 0.66, 1].map(f => R('dark', x0 + (x1 - x0) * f - 0.3, x0 + (x1 - x0) * f + 0.3, 0, top)), bars = [0.5, 0.8].map(f => R('dark', x0, x1, top * f, top * f + 0.4))
  return [...lower, ...poles, ...bars, R('dark', x1 - 1, x1 - 0.4, top, top + top * 0.25), R('dark', x0 + (x1 - x0) * 0.4, x1, top * 1.22, top * 1.25)]
}

/** the drawing of a landmark kind in a state ('gone' draws nothing) */
export function drawing(g: Glyph, state: LandmarkState | 'ruin'): Drawing | null {
  if (state === 'gone') return null
  const parts = state === 'ruin' ? ruin(g) : state === 'rising' ? rising(g) : base(g)
  let w = 0, h = 0
  for (const p of parts) for (const [x, y] of p.pts) { w = Math.max(w, Math.abs(x)); h = Math.max(h, y) }
  return {parts, w, h}
}
