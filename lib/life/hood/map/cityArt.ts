/**
 * LIFE · the district map — the real town in the map's own hand (owner, 23.12.2026: "nicer drawings on the overhead map";
 * the stadium "is the supporter's temple" and may never be a grey square). Pure: district data in, SVG path strings out.
 * Buildings stand up off the paper (shadow, lit fronts, roofs in four tones) in a few painter's-order bands, so two thousand
 * houses are some hundred paths; the trees are two strokes of round dots. The ground is drawn from its mapped outline, its
 * mapped pitch and what stood there that year (district/groundEra.ts).
 */
import type {District} from '../district/build'
import {districtGates, groundPitch, type StandGates, type V} from '../district/standGates'
import {groundEra, type GroundEra, type Side} from '../district/groundEra'
import {bearingIn} from '../district/standGates'
import {project} from './atlas'

const n1 = (v: number) => (Math.round(v * 10) / 10).toString()
const xy = (p: V, h = 0) => { const q = project(p.x, p.z, h); return n1(q.x) + ' ' + n1(q.y) }
const ringOf = (p: readonly V[]): V[] => p.length > 1 && p[0]!.x === p[p.length - 1]!.x && p[0]!.z === p[p.length - 1]!.z ? p.slice(0, -1) : [...p]
export const closed = (p: readonly V[], h = 0) => 'M' + p.map(q => xy(q, h)).join('L') + 'Z'
const areaOf = (s: readonly V[]) => { let a = 0; for (let i = 0; i < s.length; i++) { const p = s[i]!, q = s[(i + 1) % s.length]!; a += p.x * q.z - q.x * p.z } return a / 2 }

/** a building's height on the paper: true for a house, held down for a block so the street behind it is still seen */
export const drawnHeight = (h: number) => Math.min(13, h <= 6 ? h * 0.8 : 4.8 + (h - 6) * 0.42)
export const ROOFS = 4
export type Band = {shadow: string; lit: string; shade: string; roofs: string[]; /** close up only: a front's windows, a tiled roof's shaded and lit slopes and its ridge, what stands on a flat roof */ close?: {windows: string; slopeDark: string; slopeLit: string; ridge: string; parapet: string; panel: string; tank: string}}
/** the town's houses in bands from the far side of the page to the near one */
export function houseBands(buildings: District['buildings'], bands = 26, skip?: (c: V, half: number) => boolean, close = false): Band[] {
  const list = buildings.map(b => { const r = ringOf(b.p); return {b, r, z: r.reduce((s, p) => Math.max(s, p.z), -Infinity), c: {x: r.reduce((s, p) => s + p.x, 0) / r.length, z: r.reduce((s, p) => s + p.z, 0) / r.length}} })
    .filter(q => q.r.length > 2 && !skip?.(q.c, q.r.reduce((s, p) => Math.max(s, Math.hypot(p.x - q.c.x, p.z - q.c.z)), 0))).sort((p, q) => p.z - q.z)
  const per = Math.max(1, Math.ceil(list.length / bands)), out: Band[] = []
  for (let i = 0; i < list.length; i += per) {
    const band: Band = {shadow: '', lit: '', shade: '', roofs: Array.from({length: ROOFS}, () => ''), ...(close && {close: {windows: '', slopeDark: '', slopeLit: '', ridge: '', parapet: '', panel: '', tank: ''}})}
    for (const {b, r, c} of list.slice(i, i + per)) {
      const h = drawnHeight(b.h), ccw = areaOf(r) > 0
      band.shadow += closed(r.map(p => ({x: p.x + h * 0.55, z: p.z + 0.5})))
      for (let k = 0; k < r.length; k++) {
        const p = r[k]!, q = r[(k + 1) % r.length]!, L = Math.hypot(q.x - p.x, q.z - p.z); if (L < 0.4) continue
        const nx = (ccw ? 1 : -1) * (q.z - p.z) / L, nz = (ccw ? -1 : 1) * (q.x - p.x) / L
        // a wall is seen when it faces the reader; the one that faces right is in shade
        if (nz * 0.82 + nx * 0.3 <= 0.05) continue
        const w = `M${xy(p)}L${xy(q)}L${xy(q, h)}L${xy(p, h)}Z`
        if (nx > 0.5) band.shade += w; else band.lit += w
        if (band.close && nz > 0.4 && L > 3) band.close.windows += windowsOf(p, q, L, h, b.h)
      }
      const tone = Math.abs(Math.round(c.x * 3.1 + c.z * 1.7)) % 7
      const kind = b.h > 11 ? 3 : tone < 3 ? 0 : tone < 5 ? 1 : 2
      band.roofs[kind] += closed(r, h)
      if (band.close) roofClose(band.close, r, c, h, kind, tone)
    }
    out.push(band)
  }
  return out
}
/** a front's windows: a floor every three metres, one every two and a half along it */
function windowsOf(p: V, q: V, L: number, h: number, real: number): string {
  const floors = Math.max(1, Math.min(8, Math.round(real / 3.1))), n = Math.max(1, Math.floor(L / 2.6)), fh = h / floors; let out = ''
  for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) { const m = (k + 0.5) / n, w = 0.5 / L, y = fh * (f + 0.34), a = mix(p, q, m - w), b = mix(p, q, m + w); out += `M${xy(a, y)}L${xy(b, y)}L${xy(b, y + fh * 0.42)}L${xy(a, y + fh * 0.42)}Z` }
  return out
}
/** the corners that turn: a mapped wall often has points along it */
const corners = (r: readonly V[]) => r.filter((p, i) => { const a = r[(i + r.length - 1) % r.length]!, b = r[(i + 1) % r.length]!, l = Math.hypot(p.x - a.x, p.z - a.z) * Math.hypot(b.x - p.x, b.z - p.z); return l > 0 && Math.abs((p.x - a.x) * (b.z - p.z) - (p.z - a.z) * (b.x - p.x)) / l > 0.17 })
/** what a roof is from above: four tiled slopes to a ridge, or a flat one with its parapet, its water tank and its panel */
function roofClose(o: NonNullable<Band['close']>, ring: readonly V[], c: V, h: number, kind: number, tone: number) {
  const r = corners(ring), len = (i: number) => Math.hypot(r[(i + 1) % 4]!.x - r[i]!.x, r[(i + 1) % 4]!.z - r[i]!.z)
  if (kind === 0 && r.length === 4) {
    const s = len(0) >= len(1) ? 0 : 1, [a, b, d, e] = [r[s]!, r[(s + 1) % 4]!, r[(s + 2) % 4]!, r[(s + 3) % 4]!], w = Math.min(len(s + 1 > 3 ? 0 : s + 1), len(s)) / 2 / len(s)
    const m0 = mix(a, e, 0.5), m1 = mix(b, d, 0.5), R0 = mix(m0, m1, Math.min(0.48, w)), R1 = mix(m1, m0, Math.min(0.48, w)), up = h + Math.min(2.4, len((s + 1) % 4) * 0.2)
    for (const [p, q, t] of [[a, b, [R1, R0]], [b, d, [R1]], [d, e, [R0, R1]], [e, a, [R0]]] as [V, V, V[]][]) {
      const face = `M${xy(p, h)}L${xy(q, h)}` + t.map(v => 'L' + xy(v, up)).join('') + 'Z', mx = (p.x + q.x) / 2 - c.x, mz = (p.z + q.z) / 2 - c.z
      if (mx > Math.abs(mz) * 0.6) o.slopeDark += face; else if (mz > 0) o.slopeLit += face
      o.ridge += face
    }
    return
  }
  // off the middle, each his own way, so a row of roofs is not one roof stamped twenty times
  const j = Math.abs(Math.sin(c.x * 12.9 + c.z * 78.2)) * 4.6 - 2.3, i = Math.abs(Math.sin(c.x * 39.3 + c.z * 11.1)) * 3 - 1.5, at = (dx: number, dz: number) => ({x: c.x + dx + j, z: c.z + dz + i}), in_ = inside(ring, at(-1.4, -1)) && inside(ring, at(1.6, 1)) && inside(ring, at(1.6, -1)) && inside(ring, at(-1.4, 1))
  if (r.length <= 5) o.parapet += closed(r.map(p => mix(p, c, 0.13)), h)
  if (!in_ || Math.round(Math.abs(c.x * 7.3 + c.z * 2.9)) % 5 > 2) return
  o.panel += `M${xy(at(-1.3, 0.8), h + 0.2)}L${xy(at(0.3, 0.8), h + 0.2)}L${xy(at(0.3, -0.5), h + 1.1)}L${xy(at(-1.3, -0.5), h + 1.1)}Z`
  o.tank += `M${xy(at(-1.1, -0.7), h + 1.5)}L${xy(at(0.1, -0.7), h + 1.5)}`
}
const inside = (r: readonly V[], q: V) => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i]!, b = r[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) on = !on } return on }
/** a street's name lies along it: the longest stretch near the middle of the screen that keeps its direction (a bend of 12
 *  degrees ends it), its middle and its turn on the paper (never upside down) */
export function nameOn(p: readonly V[], on: (v: V) => boolean): {at: V; turn: number; long: number} | null {
  let best: {at: V; turn: number; long: number} | null = null
  const dir = (a: V, b: V) => { const A = project(a.x, a.z), B = project(b.x, b.z); return {turn: Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI, long: Math.hypot(B.x - A.x, B.y - A.y)} }
  for (let i = 0; i < p.length - 1; i++) { const first = dir(p[i]!, p[i + 1]!).turn; let j = i + 1
    while (j < p.length - 1 && Math.abs((dir(p[j]!, p[j + 1]!).turn - first + 540) % 360 - 180) < 12) j++
    // (its middle first; a long street with only an end on the paper is named on that end, in the room there is round it)
    const {turn: t, long: run} = dir(p[i]!, p[j]!)
    for (const k of [0.5, 0.25, 0.75]) { const at = mix(p[i]!, p[j]!, k), long = run * 2 * Math.min(k, 1 - k); if (!on(at) || (best && long <= best.long)) continue
      best = {at, turn: t > 90 ? t - 180 : t <= -90 ? t + 180 : t, long} } }
  return best
}
/** the ground asked for: the whole of it on the paper, its middle in the middle */
export const groundView = (size: number, mapW: number, room: number): number => Math.max(1.4, Math.min(5, Math.min(mapW * 0.8, room * 0.62) / size))
/** where the ground's name stands on the screen: `up` over its middle, never higher than the masthead while the ground is on it */
export const rimName = (middle: number, up: number): number => middle > 0 ? Math.max(118, middle - up) : middle - up
/** round trees as dots: a zero-length stroke with round ends, in three sizes */
export function treeDots(trees: readonly {x: number; z: number; r: number}[]): {r: number; base: string; top: string}[] {
  return [1.7, 2.3, 3].map((size, i, all) => { let base = '', top = ''
    for (const t of trees) { if ((i === 0 ? t.r < 1.9 : i === all.length - 1 ? t.r >= 2.6 : t.r >= 1.9 && t.r < 2.6) === false) continue
      base += 'M' + xy(t, 1.6) + 'h0'; top += 'M' + xy({x: t.x - size * 0.25, z: t.z}, 2.4) + 'h0' }
    return {r: size, base, top} }).filter(t => t.base)
}

export type GroundArt = {
  c: {x: number; y: number}; /** how wide it lies on the paper, metres */ size: number
  plaza: string; shadow: string; rim: string; wall: string; wallShade: string; piers: string; band: string
  /** the rows from the rim down to the grass, far side then near side, light and dark by turns */ far: string[]; near: string[]
  aisles: string; apron: string; pitch: string; stripes: string; lines: string; goals: string; edge: string
  roof: string | null; roofEdge: string | null
  masts: {x0: number; y0: number; x1: number; y1: number}[]; trusses: string[]
  gates: {x: number; y: number; stand: 'family' | 'ultras'}[]
  board: string | null; era: GroundEra | null
}
const H = 15, FOOT = 1.2, ROWS = 7
const mix = (a: V, b: V, k: number): V => ({x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k})

/** a point on a ring in the way of a bearing from its middle */
function onRing(ring: readonly V[], c: V, a: number): V {
  const d = {x: Math.cos(a), z: Math.sin(a)}; let best = 0
  for (let i = 0; i < ring.length; i++) { const p = ring[i]!, q = ring[(i + 1) % ring.length]!, ex = q.x - p.x, ez = q.z - p.z, den = d.x * ez - d.z * ex
    if (Math.abs(den) < 1e-9) continue
    const t = ((p.x - c.x) * ez - (p.z - c.z) * ex) / den, u = ((p.x - c.x) * d.z - (p.z - c.z) * d.x) / den
    if (t > best && u >= -1e-6 && u <= 1 + 1e-6) best = t }
  return {x: c.x + d.x * best, z: c.z + d.z * best}
}

/** the ground, drawn as what it is to the people who go there: a bowl standing up off the page round its grass */
export function groundArt(d: Pick<District, 'groundShape' | 'green' | 'rooms'> & {club?: string; turn?: number}, year: number | null): GroundArt | null {
  const shape = d.groundShape; if (!shape || shape.length < 4) return null
  const ring = ringOf(shape), gates: StandGates | null = districtGates(d as Parameters<typeof districtGates>[0])
  const era = groundEra(d.club, year)
  const field = groundPitch(shape, d.green), f0 = field ? ringOf(field) : ring
  const whole = Math.abs(areaOf(f0)) > Math.abs(areaOf(ring)) * 0.75
  const u = gates?.axis ?? {x: 1, z: 0}, v = {x: -u.z, z: u.x}
  const mid = {x: f0.reduce((s, p) => s + p.x, 0) / f0.length, z: f0.reduce((s, p) => s + p.z, 0) / f0.length}
  const ext = (r: readonly V[], w: V) => r.reduce((m, p) => Math.max(m, Math.abs((p.x - mid.x) * w.x + (p.z - mid.z) * w.z)), 0)
  // the grass: the mapped touchlines; where the whole ground is mapped as one pitch, a pitch's share of it
  const PL = whole ? ext(ring, u) * 0.6 : ext(f0, u), PW = whole ? Math.min(ext(ring, v) * 0.6, PL * 0.68) : ext(f0, v)
  const at = (a: number, b: number): V => ({x: mid.x + u.x * a * PL + v.x * b * PW, z: mid.z + u.z * a * PL + v.z * b * PW})
  const N = 72, ang = (i: number) => i / N * Math.PI * 2, wrap = (i: number) => (i + N) % N
  const outer = Array.from({length: N}, (_, i) => onRing(ring, mid, ang(i)))
  const foot: V[] = [at(-1.1, -1.12), at(1.1, -1.12), at(1.1, 1.12), at(-1.1, 1.12)]
  const inner = Array.from({length: N}, (_, i) => { const p = onRing(foot, mid, ang(i)), q = outer[i]!, lo = Math.hypot(p.x - mid.x, p.z - mid.z), hi = Math.hypot(q.x - mid.x, q.z - mid.z); return lo > hi * 0.9 ? mix(mid, q, 0.9) : p })
  const row = (i: number, k: number) => { const p = mix(outer[wrap(i)]!, inner[wrap(i)]!, k / ROWS); return xy(p, H + (FOOT - H) * k / ROWS) }
  const isFar = (i: number) => outer[wrap(i)]!.z + outer[wrap(i + 1)]!.z < mid.z * 2
  const far = Array.from({length: ROWS}, () => ''), near = Array.from({length: ROWS}, () => '')
  let aisles = '', wall = '', wallShade = '', piers = '', band = ''
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < ROWS; k++) { const s = `M${row(i, k)}L${row(i + 1, k)}L${row(i + 1, k + 1)}L${row(i, k + 1)}Z`; if (isFar(i)) far[k] += s; else near[k] += s }
    if (i % 3 === 0) aisles += `M${row(i, 0)}L${row(i, ROWS)}`
    const p = outer[i]!, q = outer[wrap(i + 1)]!, out = {x: (p.x + q.x) / 2 - mid.x, z: (p.z + q.z) / 2 - mid.z}
    if (out.z * 0.82 + out.x * 0.3 <= 0) continue
    const w = `M${xy(p)}L${xy(q)}L${xy(q, H)}L${xy(p, H)}Z`
    if (out.x > Math.abs(out.z)) wallShade += w; else wall += w
    band += `M${xy(p, H * 0.82)}L${xy(q, H * 0.82)}L${xy(q, H)}L${xy(p, H)}Z`
    if (i % 2 === 0) piers += `M${xy({x: p.x + out.x * 0.02, z: p.z + out.z * 0.02})}L${xy(p, H * 0.82)}`
  }
  const quad = (a0: number, a1: number, b0: number, b1: number) => closed([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)])
  let stripes = ''; for (let i = 0; i < 10; i += 2) stripes += quad(-1 + i * 0.2, -0.8 + i * 0.2, -1, 1)
  const circle = (r: number) => { const k = r / 52.5 * PL; return 'M' + Array.from({length: 24}, (_, i) => xy({x: mid.x + Math.cos(i / 12 * Math.PI) * k, z: mid.z + Math.sin(i / 12 * Math.PI) * k})).join('L') + 'Z' }
  const line = 0.96, box = (s: number) => quad(s * line, s * (line - 0.31), -0.56, 0.56) + quad(s * line, s * (line - 0.1), -0.26, 0.26)
  const lines = quad(-line, line, -line, line) + `M${xy(at(0, -line))}L${xy(at(0, line))}` + circle(9.15) + box(1) + box(-1)
  const goals = [1, -1].map(s => `M${xy(at(s * line, -0.11))}L${xy(at(s * line, -0.11), 3)}L${xy(at(s * line, 0.11), 3)}L${xy(at(s * line, 0.11))}`).join('')
  // the side of the bowl a compass word means
  const WAY: Record<Side, number> = {north: 0, east: 90, south: 180, west: 270}
  const way = (s: Side) => bearingIn(d.turn ?? 0, WAY[s])
  const facing = (w: V, i: number, reach: number) => { const o = outer[wrap(i)]!, L = Math.hypot(o.x - mid.x, o.z - mid.z) || 1; return ((o.x - mid.x) * w.x + (o.z - mid.z) * w.z) / L > reach }
  let roof: string | null = null, roofEdge: string | null = null
  for (const s of era?.roofed ?? []) { const w = way(s), idx = Array.from({length: N}, (_, i) => i).filter(i => facing(w, i, 0.8)).sort((a, b) => (outer[a]!.x - outer[b]!.x) * -w.z + (outer[a]!.z - outer[b]!.z) * w.x); if (idx.length < 3) continue
    const back = idx.map(i => xy(outer[i]!, H + 5)), front = idx.map(i => xy(mix(outer[i]!, inner[i]!, 0.62), H + 4)).reverse()
    roof = (roof ?? '') + 'M' + [...back, ...front].join('L') + 'Z'; roofEdge = (roofEdge ?? '') + 'M' + front.join('L') }
  const corner = (a: number, b: number) => { const p = at(a, b), an = Math.atan2(p.z - mid.z, p.x - mid.x), o = onRing(ring, mid, an); return {x: mid.x + (o.x - mid.x) * 0.98, z: mid.z + (o.z - mid.z) * 0.98} }
  const mastAt = era && !era.masts ? [] : [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)].sort((a, b) => a.z - b.z)
  const trusses = era?.trusses ? [-1, 1].map(s => { const a = corner(-0.95, s), b = corner(0.95, s); return 'M' + Array.from({length: 13}, (_, i) => xy(mix(a, b, i / 12), H + 4 + Math.sin(i / 12 * Math.PI) * 11)).join('L') }) : []
  // the scoreboard: over the halfway line of the east stand before the rebuild (docs/life/bloomfield-reference.md)
  let board: string | null = null
  if (era?.face === 'old') { const w = way('east'), a = Math.atan2(w.z, w.x), o = onRing(ring, mid, a), t = {x: -w.z, z: w.x}, e = (k: number, h: number) => xy({x: o.x + t.x * k, z: o.z + t.z * k}, h); board = `M${e(-7, H + 1)}L${e(7, H + 1)}L${e(7, H + 8)}L${e(-7, H + 8)}Z` }
  const grow = (k: number) => outer.map(p => ({x: mid.x + (p.x - mid.x) * k, z: mid.z + (p.z - mid.z) * k})), cc = project(mid.x, mid.z)
  return {
    c: cc, size: Math.max(...outer.map(p => p.x)) - Math.min(...outer.map(p => p.x)),
    plaza: closed(grow(1.13)), shadow: closed(outer.map(p => ({x: p.x + 5, z: p.z + 1.5}))), rim: closed(outer, H), wall, wallShade, piers, band, far, near, aisles,
    apron: 'M' + inner.map(p => xy(p, FOOT)).join('L') + 'Z', pitch: quad(-1, 1, -1, 1), stripes, lines, goals, edge: 'M' + inner.map(p => xy(p, FOOT)).join('L') + 'Z',
    roof, roofEdge, trusses, board, era,
    masts: mastAt.map(m => { const a = project(m.x, m.z), b = project(m.x, m.z, 27); return {x0: a.x, y0: a.y, x1: b.x, y1: b.y} }),
    gates: gates ? (['family', 'ultras'] as const).map(s => ({stand: s, ...project(gates[s].x, gates[s].z)})) : [],
  }
}
