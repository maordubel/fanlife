/**
 * LIFE · the city round the district, drawn on the map only where the map looks (owner's phone, 25.12.2026: the page was
 * killed three times within seconds of the map opening). Until now every house and street of the real city, 26,000 shapes,
 * was written out as one drawing the moment the map opened, while the view showed two streets of it; the phone was holding
 * the street in 3D at the same time. Here the city is only sorted into squares when it comes, and a square is written out
 * when it is first looked at, as finely as it is seen: from far away a house is a dot, and its corners are not.
 * Pure: numbers and strings.
 */
import {TILT} from './atlas'
import type {Flat, WideCity} from '../district/wide'

/** a square of the map, map units; how many written squares are kept */
export const WIDE_TILE = 320, WIDE_KEPT = 90
export type Box = {x0: number; x1: number; y0: number; y1: number}
/** how coarse a drawing may be at a scale (pixels a metre): half a pixel, in whole metres */
export const wideStep = (s: number): number => (s >= 0.7 ? 1 : s >= 0.3 ? 2 : s >= 0.18 ? 4 : s >= 0.1 ? 8 : s >= 0.06 ? 12 : 20)

/** a lane thinner than half a pixel is the paper between two rows of houses */
const shown = (width: number, step: number) => step < 8 || width >= step * 0.75

export function flatBox(p: Flat): Box {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  for (let i = 0; i < p.length; i += 2) { const x = p[i]!, y = p[i + 1]! * TILT; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  return {x0, x1, y0, y1}
}
/** shapes as one path, on a grid of `g` metres; what the grid leaves without a body is not written */
export function flatPath(list: readonly Flat[], close: boolean, g = 1): string {
  let out = ''
  for (const p of list) {
    let px = Math.round(p[0]! / g) * g, py = Math.round(p[1]! * TILT / g) * g, n = 0
    const head = 'M' + px + ' ' + py; let line = ''
    for (let i = 2; i < p.length; i += 2) { const x = Math.round(p[i]! / g) * g, y = Math.round(p[i + 1]! * TILT / g) * g; if (x !== px || y !== py) { line += 'l' + (x - px) + ' ' + (y - py); px = x; py = y; n++ } }
    if (n >= (close ? 2 : 1)) out += head + line + (close ? 'z' : '')
  }
  return out
}

/** houses from afar: the squares of `g` metres they stand on, side by side ones written as one line, drawn as thick as they are. A house of three
 *  pixels has no corners to show, and thirteen thousand of them written out were the whole weight of the map */
export function flatDots(list: readonly Flat[], g: number): string {
  const rows = new Map<number, Set<number>>(), put = (i: number, j: number) => { const r = rows.get(j); if (r) r.add(i); else rows.set(j, new Set([i])) }
  for (const p of list) { const b = flatBox(p), i0 = Math.floor(b.x0 / g), i1 = Math.floor(b.x1 / g), j0 = Math.floor(b.y0 / g), j1 = Math.floor(b.y1 / g); let any = false
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + .5) * g, y = (j + .5) * g; let inside = false
      for (let a = 0, c = p.length - 2; a < p.length; c = a, a += 2) { const ax = p[a]!, ay = p[a + 1]! * TILT, cx = p[c]!, cy = p[c + 1]! * TILT; if (ay > y !== cy > y && x < (cx - ax) * (y - ay) / (cy - ay) + ax) inside = !inside }
      if (inside) { put(i, j); any = true } }
    if (!any) put(Math.floor((b.x0 + b.x1) / 2 / g), Math.floor((b.y0 + b.y1) / 2 / g)) }
  let out = '', px = 0, py = 0
  for (const [j, set] of [...rows].sort((a, b) => a[0] - b[0])) { const xs = [...set].sort((a, b) => a - b)
    for (let k = 0; k < xs.length;) { let n = 1; while (xs[k + n] === xs[k]! + n) n++
      const x = xs[k]! * g, y = (j + .5) * g; out += (out ? 'm' + (x - px) + ' ' + (y - py) : 'M' + x + ' ' + y) + 'h' + n * g; px = x + n * g; py = y; k += n } }
  return out
}

type Kind = 'green' | 'sand' | 'water' | 'road'
type Big = {kind: Kind; width: number; p: Flat; b: Box}
type Square = {roads: Map<number, Flat[]>; houses: Flat[]}
export type WideDrawing = {/** one path a layer, in the order they are painted */ base: {kind: Kind; width: number; d: string}[]; squares: {k: string; roads: [number, string][]; houses: string; /** the houses are lines this thick, not shapes (0) */ line: number}[]}
export type WideMap = {/** what a view shows, `step` metres coarse */ look(v: Box, step: number): WideDrawing; /** written squares held now */ held(): number}

/** the city sorted into squares; nothing is written yet */
export function wideMap(c: WideCity): WideMap {
  const T = WIDE_TILE, id = (x: number, y: number) => Math.floor(x / T) + ':' + Math.floor(y / T), squares = new Map<string, Square>(), big: Big[] = []
  const at = (b: Box) => { const k = id((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); let q = squares.get(k); if (!q) squares.set(k, q = {roads: new Map(), houses: []}); return q }
  for (const [kind, list] of [['green', c.green], ['sand', c.sand], ['water', c.water]] as const) for (const p of list) big.push({kind, width: 0, p, b: flatBox(p)})
  for (const r of c.roads) { const b = flatBox(r.p)
    if (b.x1 - b.x0 > T || b.y1 - b.y0 > T) { big.push({kind: 'road', width: r.width, p: r.p, b}); continue }
    const q = at(b), l = q.roads.get(r.width); if (l) l.push(r.p); else q.roads.set(r.width, [r.p]) }
  for (const h of c.buildings) at(flatBox(h.p)).houses.push(h.p)
  const written = new Map<string, WideDrawing['squares'][number]>()
  return {
    held: () => written.size,
    look(v, step) {
      // a shape belongs to the square of its middle, and is never wider than one: half a square more is every one that shows
      const i0 = Math.floor((v.x0 - T / 2) / T), i1 = Math.floor((v.x1 + T / 2) / T), j0 = Math.floor((v.y0 - T / 2) / T), j1 = Math.floor((v.y1 + T / 2) / T)
      const seen: WideDrawing['squares'] = []
      const take = (key: string, q: Square) => { const k = step + '/' + key; let d = written.get(k)
        if (d) written.delete(k); else d = {k, roads: Array.from(q.roads).filter(([w]) => shown(w, step)).map(([width, l]) => [width, flatPath(l, false, step)] as [number, string]), houses: step >= 4 ? flatDots(q.houses, step) : flatPath(q.houses, true, step), line: step >= 4 ? step : 0}
        written.set(k, d); seen.push(d) }
      if ((i1 - i0) * (j1 - j0) > squares.size) for (const [key, q] of squares) { const [i, j] = key.split(':').map(Number) as [number, number]; if (i >= i0 && i <= i1 && j >= j0 && j <= j1) take(key, q) }
      else for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const q = squares.get(i + ':' + j); if (q) take(i + ':' + j, q) }
      for (const k of written.keys()) { if (written.size <= Math.max(WIDE_KEPT, seen.length)) break; written.delete(k) }
      const layers = new Map<string, {kind: Kind; width: number; l: Flat[]}>()
      for (const b of big) { if (b.b.x1 < v.x0 - 20 || b.b.x0 > v.x1 + 20 || b.b.y1 < v.y0 - 20 || b.b.y0 > v.y1 + 20) continue
        if (b.kind === 'road' && !shown(b.width, step)) continue
        const k = b.kind + b.width, l = layers.get(k); if (l) l.l.push(b.p); else layers.set(k, {kind: b.kind, width: b.width, l: [b.p]}) }
      return {base: Array.from(layers.values(), x => ({kind: x.kind, width: x.width, d: flatPath(x.l, x.kind !== 'road', step)})), squares: seen}
    },
  }
}
