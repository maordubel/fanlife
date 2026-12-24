/**
 * LIFE · the hood — the corner map in the HUD, in the illustrated map's own hand (round 4): the same town as the district
 * map (`atlas.ts`, the same projection, the same paper, inked roofs and round trees), a window about 80 m across round
 * him, north up. On it: him and the way he faces, the way to the next thing, who has a job for him (an arrow at the rim
 * when they are off the window), and the places as small signposts. Colours are read from the page's tokens
 * (globals.css --life-map-*), never written here. Canvas 2D; drawn every few frames by the host.
 */
import type {Level} from '@/lib/life/rush/level'
import {isGroundLot} from '../district/groundPlot'
import {atlas, project, type Atlas} from './atlas'
import {closed, groundArt, type GroundArt} from './cityArt'

type Pal = Record<'stone' | 'kerb' | 'track' | 'stripe' | 'paper' | 'ink' | 'grass' | 'meadow' | 'road' | 'pave' | 'lane' | 'wall' | 'shade' | 'tile' | 'tileDark' | 'flat' | 'slate' | 'tree' | 'treeDark' | 'pitch' | 'sign' | 'cream', string>
const TOK: Record<keyof Pal, string> = {stone: '--life-map-stone', kerb: '--life-map-kerb', track: '--life-map-track', stripe: '--life-map-pitch-stripe', paper: '--life-map-paper', ink: '--life-map-ink', grass: '--life-map-grass', meadow: '--life-map-meadow', road: '--life-map-asphalt', pave: '--life-map-pave', lane: '--life-map-lane', wall: '--life-map-wall', shade: '--life-map-wall-shade', tile: '--life-map-roof-tile', tileDark: '--life-map-roof-tile-dark', flat: '--life-map-roof-flat', slate: '--life-map-roof-slate', tree: '--life-map-tree', treeDark: '--life-map-tree-dark', pitch: '--life-map-pitch', sign: '--life-map-sign', cream: '--life-scene-cream'}
let pal: Pal | null = null
function palette(el: Element): Pal {
  if (pal) return pal
  const cs = getComputedStyle(el), out = {} as Pal
  for (const k of Object.keys(TOK) as (keyof Pal)[]) out[k] = cs.getPropertyValue(TOK[k]).trim() || 'gray'
  pal = out; return out
}
const cache = new WeakMap<Level, {year: number | null; a: Atlas}>()
export function atlasOf(level: Level, year: number | null): Atlas {
  const c = cache.get(level); if (c && c.year === year) return c.a
  const a = atlas(level, year); cache.set(level, {year, a}); return a
}

/** the town under the window: its parks and the club's ground, the big map's own drawing of it (cityArt.ts), kept as canvas paths */
type Land = {greens: Path2D[]; ground: GroundArt | null; at: (d: string) => Path2D}
const lands = new WeakMap<Level, {year: number | null; land: Land}>()
function landOf(level: Level, year: number | null): Land {
  const c = lands.get(level); if (c && c.year === year) return c.land
  const d = level.hood!.city!.district, kept = new Map<string, Path2D>(), at = (s: string) => { let p = kept.get(s); if (!p) kept.set(s, p = new Path2D(s)); return p }
  const land: Land = {greens: d.green.filter(g => g.kind !== 'pitch' && g.p.length > 2).map(g => new Path2D(closed(g.p))), ground: groundArt(d, year), at}
  lands.set(level, {year, land}); return land
}

/** the window's width in metres of map */
export const MINI_SPAN = 80

export type MiniMarks = {year: number | null; accent: string; heading: number
  /** the way to the next thing (world points along the streets) */ route?: {x: number; z: number}[] | null
  givers?: {x: number; z: number; main: boolean}[]; places?: {x: number; z: number; job: boolean}[]}

export function drawAtlasMini(ctx: CanvasRenderingContext2D, size: number, level: Level, at: {x: number; z: number}, m: MiniMarks): void {
  const P = palette(ctx.canvas), A = atlasOf(level, m.year)
  // a light accent (cream) vanishes on the paper: him and the next mission's giver take the signboards' navy
  const hx6 = /^#?([0-9a-f]{6})$/i.exec(m.accent.trim()), lum = hx6 ? (n => (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255)(parseInt(hx6[1]!, 16)) : 0, mark = lum > 0.62 ? P.sign : m.accent
  const dpr = ctx.canvas.width / size, k = size / MINI_SPAN, me = project(at.x, at.z)
  const X = (x: number, z: number, h = 0) => { const p = project(x, z, h); return [size / 2 + (p.x - me.x) * k, size / 2 + (p.y - me.y) * k + size * 0.08] as const }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size)
  ctx.save(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2); ctx.clip()
  ctx.fillStyle = level.hood?.city ? P.paper : P.grass; ctx.fillRect(0, 0, size, size)
  const R = MINI_SPAN * 0.75, vis = (x0: number, x1: number, z0: number, z1: number) => x1 > at.x - R && x0 < at.x + R && z1 > at.z - R * 1.4 && z0 < at.z + R * 1.4
  const quad = (pts: (readonly [number, number])[], fill: string, line = 0.8) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.lineWidth = line; ctx.strokeStyle = P.ink; ctx.stroke() } }
  const rect = (q: {x0: number; x1: number; z0: number; z1: number}, fill: string, line = 0.8, h = 0) => quad([X(q.x0, q.z0, h), X(q.x1, q.z0, h), X(q.x1, q.z1, h), X(q.x0, q.z1, h)], fill, line)
  const district = level.hood?.city?.district
  if (district) {
    // Reuse the same centre lines and pavement widths as the 3D street.
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'
    const land = landOf(level, m.year), onPaper = (draw: () => void) => { ctx.save(); ctx.translate(size / 2 - me.x * k, size / 2 - me.y * k + size * 0.08); ctx.scale(k, k); draw(); ctx.restore() }
    onPaper(() => { ctx.fillStyle = P.meadow; for (const g of land.greens) ctx.fill(g) })
    for (const pavement of [true, false]) for (const s of district.streets) {
      if (!pavement && !s.road) continue
      let open = false
      for (let i = 1; i < s.p.length; i++) {
        const a = s.p[i - 1]!, b = s.p[i]!
        if (!vis(Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z))) continue
        if (!open) { ctx.beginPath(); open = true }
        ctx.moveTo(...X(a.x, a.z)); ctx.lineTo(...X(b.x, b.z))
      }
      if (open) { ctx.strokeStyle = pavement ? P.pave : P.road; ctx.lineWidth = Math.max(1, (s.road + (pavement ? 2 * s.walk : 0)) * k); ctx.stroke() }
    }
    // the ground is the temple here too: concrete round it, its rows, its grass and its lines (it was a green nothing: 24.12.2026)
    const g = land.ground
    if (g && Math.hypot(g.c.x - me.x, g.c.y - me.y) < g.size + MINI_SPAN) onPaper(() => {
      const fill = (d: string | null, c: string) => { if (d) { ctx.fillStyle = c; ctx.fill(land.at(d)) } }, line = (d: string | null, c: string, w: number) => { if (d) { ctx.strokeStyle = c; ctx.lineWidth = w / k; ctx.stroke(land.at(d)) } }
      fill(g.plaza, P.stone); line(g.plaza, P.kerb, 0.8); fill(g.rim, P.shade)
      const rows = (l: string[]) => l.forEach((d, i) => fill(d, i === 3 ? m.accent : i % 2 ? P.shade : P.stone))
      rows(g.far); fill(g.apron, P.track); fill(g.pitch, P.pitch); fill(g.stripes, P.stripe); line(g.lines, P.lane, 1); rows(g.near)
      fill(g.wall, P.wall); fill(g.wallShade, P.shade); fill(g.band, m.accent); line(g.rim, P.ink, 1); fill(g.roof, P.flat); line(g.roof, P.ink, 0.8)
    })
    for (const q of level.hood!.city!.lots) if (!isGroundLot(q) && vis(q.x0, q.x1, q.z0, q.z1)) {
      // most of the old streets are tile, some are flat: the place decides, so a roof never changes under him
      const n = Math.abs(Math.round(q.x0 * 7 + q.z0 * 13)) % 5
      rect(q, n < 2 ? P.tile : n < 4 ? P.tileDark : P.flat)
    }
  } else {
  for (const g of A.green) if (vis(g.x0, g.x1, g.z0, g.z1)) rect(g, P.meadow, 0)
  for (const q of A.walks) if (vis(q.x0, q.x1, q.z0, q.z1)) rect(q, P.pave, 0)
  for (const q of A.roads) if (vis(q.x0, q.x1, q.z0, q.z1)) rect(q, P.road, 0.9)
  rect(A.pitch, P.pitch); rect(A.ground.bowl, P.shade)
  // the houses and the trees, back to front: a roof and a lit front, inked
  const items: {z: number; draw: () => void}[] = []
  for (const b of A.buildings) if (b.kind !== 'far' && vis(b.x0, b.x1, b.z0, b.z1)) items.push({z: b.z1, draw: () => {
    quad([X(b.x1, b.z1), X(b.x1, b.z0), X(b.x1, b.z0, b.h), X(b.x1, b.z1, b.h)], P.shade, 0.6)
    quad([X(b.x0, b.z1), X(b.x1, b.z1), X(b.x1, b.z1, b.h), X(b.x0, b.z1, b.h)], P.wall, 0.6)
    rect(b, b.roof === 'tile' ? (b.tone % 2 ? P.tileDark : P.tile) : b.roof === 'flat' ? P.flat : P.slate, 0.7, b.h) }})
  for (const t of A.trees) if (vis(t.x, t.x, t.z, t.z)) items.push({z: t.z, draw: () => { const [x, y] = X(t.x, t.z, 1.1 + t.r * 0.7); ctx.beginPath(); ctx.arc(x, y, t.r * k, 0, Math.PI * 2); ctx.fillStyle = t.v === 1 ? P.treeDark : P.tree; ctx.fill(); ctx.lineWidth = 0.6; ctx.strokeStyle = P.ink; ctx.stroke() }})
  items.sort((p, q) => p.z - q.z); for (const it of items) it.draw()
  }
  // the way to the next thing
  if (m.route && m.route.length > 1) {
    ctx.beginPath(); m.route.forEach((p, i) => { const [x, y] = X(p.x, p.z); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = P.cream; ctx.stroke(); ctx.setLineDash([5, 4]); ctx.lineWidth = 3; ctx.strokeStyle = mark; ctx.stroke(); ctx.setLineDash([])
  }
  // the places, as small signposts
  const rMax = size / 2 - 8
  for (const p of m.places ?? []) { const [x, y] = X(p.x, p.z); if (Math.hypot(x - size / 2, y - size / 2) > rMax) continue
    ctx.fillStyle = P.ink; ctx.fillRect(x - 0.6, y - 7, 1.2, 7); ctx.fillStyle = p.job ? mark : P.sign; ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.rect(x - 4, y - 11, 8, 5); ctx.fill(); ctx.stroke() }
  // who has a job for him: a bubble; the next mission's giver stays on the rim when off the window
  for (const g of m.givers ?? []) { let [x, y] = X(g.x, g.z, 2.2); const dx = x - size / 2, dy = y - size / 2, d = Math.hypot(dx, dy)
    if (d > rMax) { if (!g.main) continue; x = size / 2 + dx / d * rMax; y = size / 2 + dy / d * rMax }
    ctx.beginPath(); ctx.arc(x, y, g.main ? 5 : 3.6, 0, Math.PI * 2); ctx.fillStyle = g.main ? mark : P.paper; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = P.ink; ctx.stroke() }
  if (district && m.route?.length) {
    const end = m.route[m.route.length - 1]!, [x, y] = X(end.x, end.z)
    const dx = x - size / 2, dy = y - size / 2, f = Math.min(1, rMax / Math.max(1, Math.hypot(dx, dy)))
    ctx.save(); ctx.translate(size / 2 + dx * f, size / 2 + dy * f); ctx.rotate(Math.PI / 4)
    ctx.fillStyle = mark; ctx.fillRect(-5, -5, 10, 10); ctx.strokeStyle = P.cream; ctx.lineWidth = 2; ctx.strokeRect(-5, -5, 10, 10); ctx.restore()
  }
  // him: a disc and the way he faces
  const [hx, hy] = X(at.x, at.z), a = Math.atan2(Math.sin(m.heading), -Math.cos(m.heading) * 0.82)
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, district ? -16 : -11); ctx.lineTo(5.5, -3); ctx.lineTo(-5.5, -3); ctx.closePath(); ctx.fillStyle = mark; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = P.ink; ctx.stroke(); ctx.restore()
  ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fillStyle = P.paper; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = mark; ctx.stroke()
  ctx.restore()
  // the rim: an inked ring
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1.5, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = P.ink; ctx.stroke()
}
