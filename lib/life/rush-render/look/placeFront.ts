/**
 * LIFE · THE FACE OF A PLACE (owner, 24.12.2026: "all our rooms look completely identical; make unique, varied and fitting
 * rooms"). Every place on the street had one grey wall, one row of windows and one brown door; only its sign told it apart.
 * Here each has the ground-floor front its own trade would have: the café is painted timber and small panes, the workshop is
 * brick with an iron window and yesterday's paint, the tickets are sold through arches in striped render, the press pastes
 * its pages outside. `FRONT` is the shape (where the glass is, the colour of the roof's edge), `paintFront` the picture of
 * the wall round it, `frontGear` what stands off it (an awning, a canopy, a flag, a creeper).
 *
 * Painted in the place's own METRES, `v` upwards from the pavement, `u` from the left as the street sees it; the glass and the
 * door are cut clean through, so one looks into the real room. No word and no crest is painted: the sign says the name.
 * Pure canvas (no three.js); `placeSkin.ts` hangs it.
 */
import type {VenueId} from '@/lib/life/hood/places/venue'

export type G = CanvasRenderingContext2D
export type Ink = {/** the club's two colours, already passed by its banned list */ p: string; s: string; /** Athens: marble, neoclassical colours, wooden shutters */ gr: boolean}
export type Win = {u0: number; u1: number; v0: number; v1: number; arch?: boolean}
export type FrontPlan = {w: number; h: number; door: [number, number]; wins: Win[]}
type Roll = () => number

export type Front = {/** the glass: its sill and its head over the floor */ sill: number; head: number; /** how much wall stands between the glass and the door, and at the corners */ pier: number; edge: number; /** one wide pane, or a window to every so many metres */ every?: number; arch?: boolean; /** the roof's edge */ cap: string; /** the wall's own tone, before the picture is painted and where it is not seen */ tone: string}
export const FRONT: Readonly<Record<Exclude<VenueId, 'park'>, Front>> = {
  cafe: {sill: 0.72, head: 2.3, pier: 0.14, edge: 0.2, cap: '#1f3d36', tone: '#2f5a4e'},
  workshop: {sill: 1.0, head: 2.3, pier: 0.4, edge: 0.45, cap: '#3b3431', tone: '#96523f'},
  ticket: {sill: 0.95, head: 2.2, pier: 0.24, edge: 0.22, arch: true, cap: '#8f8678', tone: '#e2d8c8'},
  office: {sill: 0.5, head: 2.34, pier: 0.3, edge: 0.3, every: 1.05, cap: '#a59a88', tone: '#cbbfa9'},
  media: {sill: 0.9, head: 2.2, pier: 0.7, edge: 0.25, cap: '#171c26', tone: '#2b3546'},
  station: {sill: 0.95, head: 2.3, pier: 0.3, edge: 0.3, every: 1.9, cap: '#d9dcdc', tone: '#dfe4e3'},
  adult_home: {sill: 0.95, head: 2.15, pier: 0.5, edge: 0.55, cap: '#a0694a', tone: '#e9ddd0'},
  business: {sill: 1.35, head: 2.25, pier: 0.35, edge: 0.4, cap: '#4a5560', tone: '#8d99a3'},
  training: {sill: 1.65, head: 2.3, pier: 0.4, edge: 0.35, cap: '#5c6a5e', tone: '#cfd3cc'},
  flat_cheap: {sill: 1.05, head: 2.05, pier: 0.55, edge: 0.5, cap: '#6d5f52', tone: '#c3a893'},
  flat_average: {sill: 0.92, head: 2.15, pier: 0.45, edge: 0.45, cap: '#8fa3ab', tone: '#b9c9cc'},
  flat_luxury: {sill: 0.14, head: 2.4, pier: 0.16, edge: 0.9, cap: '#1d2023', tone: '#4e555b'},
  tattoo: {sill: 0.6, head: 2.32, pier: 0.2, edge: 0.3, cap: '#15171a', tone: '#23272c'},
}
/** where its glass is, in the front's own metres */
export function frontPlan(id: string, w: number, h: number, door: [number, number]): FrontPlan {
  const f = FRONT[id as keyof typeof FRONT] ?? FRONT.office, wins: Win[] = []
  for (const [a, b] of [[f.edge, door[0] - f.pier], [door[1] + f.pier, w - f.edge]] as const) { const L = b - a; if (L < 0.35) continue
    const n = f.every ? Math.max(1, Math.round(L / f.every)) : 1, gap = 0.22, each = (L - gap * (n - 1)) / n
    for (let k = 0; k < n; k++) wins.push({u0: a + k * (each + gap), u1: a + k * (each + gap) + each, v0: f.sill, v1: f.head, ...(f.arch ? {arch: true} : {})}) }
  return {w, h, door, wins}
}

/* ---- the painter's hands ---- */
export const roll = (seed: number): Roll => { let s = (seed * 7919 + 13) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] as const }
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('') }
const dark = (c: string, k: number) => mix(c, '#000000', k), pale = (c: string, k: number) => mix(c, '#ffffff', k)
export const fill = (g: G, c: string | CanvasGradient, u: number, v: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(u, v, w, h) }
export const poly = (g: G, c: string, pts: readonly (readonly [number, number])[]) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
export const disc = (g: G, c: string, u: number, v: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(u, v, r, 0, 7); g.fill() }
export const line = (g: G, c: string, t: number, pts: readonly (readonly [number, number])[]) => { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
type R = {u: number; v: number; w: number; h: number}
/** a wall of `base`, uneven the way a hand lays it */
export const plaster = (g: G, b: R, base: string, r: Roll, rough = 1, /** a strip that is laid end to end: nothing is cut at its edges */ strip = false) => { fill(g, base, b.u, b.v, b.w, b.h)
  for (let i = 0; i < b.w * b.h * 5; i++) { const s = 0.25 + r() * 0.6, x = strip ? b.u + s + r() * (b.w - 2 * s) : b.u + r() * b.w, y = b.v + r() * b.h, k = r() < 0.5 ? '0,0,0' : '255,255,255', a = (0.03 + r() * 0.05) * rough, l = g.createRadialGradient(x, y, 0, x, y, s); l.addColorStop(0, `rgba(${k},${a})`); l.addColorStop(1, `rgba(${k},0)`)
    const u0 = Math.max(b.u, x - s), v0 = Math.max(b.v, y - s); fill(g, l, u0, v0, Math.min(b.u + b.w, x + s) - u0, Math.min(b.v + b.h, y + s) - v0) }
  for (let i = 0; i < b.w * b.h * 60; i++) { g.globalAlpha = 0.03 + r() * 0.05 * rough; fill(g, r() < 0.5 ? '#000000' : '#ffffff', b.u + r() * (b.w - 0.06), b.v + r() * b.h, 0.02 + r() * 0.04, 0.012) } g.globalAlpha = 1 }
/** courses of anything laid in a bond: bricks, blocks, glazed tiles, slabs */
export const courses = (g: G, b: R, base: string, joint: string, w: number, h: number, t: number, r: Roll, o: {bond?: number; vary?: number; shine?: number} = {}) => {
  fill(g, joint, b.u, b.v, b.w, b.h); g.save(); g.beginPath(); g.rect(b.u, b.v, b.w, b.h); g.clip()
  for (let j = 0; j * h < b.h; j++) for (let i = -1; i * w < b.w + w; i++) { const u = b.u + i * w + ((j % 2) * (o.bond ?? 0.5)) * w, k = (r() - 0.5) * 2 * (o.vary ?? 0.16)
    fill(g, k < 0 ? dark(base, -k) : pale(base, k), u + t / 2, b.v + j * h + t / 2, w - t, h - t)
    if (o.shine) { g.globalAlpha = o.shine; fill(g, '#ffffff', u + t, b.v + (j + 1) * h - t * 2.2, w - 2 * t, t * 1.2); g.globalAlpha = 1 } }
  g.restore() }
export const boards = (g: G, b: R, base: string, each: number, r: Roll, up = true) => { const n = Math.round((up ? b.w : b.h) / each), t = (up ? b.w : b.h) / n
  for (let k = 0; k < n; k++) { const c = r() < 0.5 ? dark(base, r() * 0.12) : pale(base, r() * 0.08); if (up) { fill(g, c, b.u + k * t, b.v, t, b.h); fill(g, dark(base, 0.42), b.u + k * t, b.v, 0.012, b.h) } else { fill(g, c, b.u, b.v + k * t, b.w, t); fill(g, dark(base, 0.42), b.u, b.v + k * t, b.w, 0.012) } } }
export const corrugated = (g: G, b: R, base: string, pitch = 0.11) => { for (let u = 0; u < b.w; u += pitch) { const w = Math.min(pitch, b.w - u); fill(g, base, b.u + u, b.v, w, b.h); fill(g, pale(base, 0.2), b.u + u + w * 0.12, b.v, w * 0.26, b.h); fill(g, dark(base, 0.28), b.u + u + w * 0.68, b.v, w * 0.26, b.h) } }
/** rain and street: darker at the foot, a run under every sill */
const weather = (g: G, p: FrontPlan, r: Roll, k = 1) => { const l = g.createLinearGradient(0, 0, 0, 0.75); l.addColorStop(0, `rgba(30,24,20,${0.38 * k})`); l.addColorStop(1, 'rgba(30,24,20,0)'); fill(g, l, 0, 0, p.w, 0.75)
  for (const q of p.wins) for (let i = 0; i < 5; i++) { g.globalAlpha = 0.05 * k + r() * 0.07 * k; const u = q.u0 + r() * (q.u1 - q.u0); const lo = q.v0 - 0.2 - r() * 0.5; fill(g, '#241c18', u, Math.max(0, lo), 0.02 + r() * 0.03, q.v0 - 0.06 - Math.max(0, lo)) } g.globalAlpha = 1 }
const shapeOf = (g: G, q: Win, grow = 0) => { const a = q.u0 - grow, b = q.u1 + grow, lo = q.v0 - grow, hi = q.v1 + grow; g.beginPath(); g.moveTo(a, lo); g.lineTo(b, lo)
  if (q.arch) { const rr = (b - a) / 2, sq = Math.min(rr, (hi - lo) * 0.45); g.lineTo(b, hi - sq); g.ellipse((a + b) / 2, hi - sq, rr, sq, 0, 0, Math.PI) } else { g.lineTo(b, hi); g.lineTo(a, hi) } g.closePath() }
/** the glass is cut through the wall, then its frame and its bars are painted back over the hole */
const glaze = (g: G, q: Win, frame: string, t: number, bars: {n?: number; at?: readonly number[]; thin?: number} = {}) => {
  g.fillStyle = frame; shapeOf(g, q, t); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; shapeOf(g, q); g.fill(); g.restore()
  const thin = bars.thin ?? 0.035; g.save(); shapeOf(g, q); g.clip(); for (let k = 1; k < (bars.n ?? 1); k++) fill(g, frame, q.u0 + (q.u1 - q.u0) * k / bars.n! - thin / 2, q.v0, thin, q.v1 - q.v0)
  for (const v of bars.at ?? []) fill(g, frame, q.u0, q.v0 + (q.v1 - q.v0) * v - thin / 2, q.u1 - q.u0, thin); g.restore() }
/** a leaf pushed back beside its window: slats */
const shutter = (g: G, u: number, q: Win, w: number, c: string) => { fill(g, dark(c, 0.35), u, q.v0 - 0.03, w, q.v1 - q.v0 + 0.06); for (let v = q.v0 + 0.02; v < q.v1 - 0.03; v += 0.062) { fill(g, c, u + 0.035, v, w - 0.07, 0.044); fill(g, pale(c, 0.18), u + 0.035, v + 0.034, w - 0.07, 0.01) } }
const leafy = (g: G, r: Roll, pts: readonly (readonly [number, number])[], n: number, spread: number, greens: readonly string[], bloom?: string) => { for (let i = 0; i < n; i++) { const k = r() * (pts.length - 1), a = pts[Math.floor(k)]!, b = pts[Math.min(pts.length - 1, Math.floor(k) + 1)]!, f = k % 1
  const u = a[0] + (b[0] - a[0]) * f + (r() - 0.5) * spread * 2, v = a[1] + (b[1] - a[1]) * f + (r() - 0.5) * spread; disc(g, bloom && r() < 0.34 ? (r() < 0.4 ? pale(bloom, 0.25) : bloom) : greens[Math.floor(r() * greens.length)]!, u, v, 0.03 + r() * 0.045) } }
/** a page of the paper, a poster: columns and a picture, never a word */
export const page = (g: G, r: Roll, u: number, v: number, w: number, h: number, paper: string, ink: string, hot?: string) => { g.save(); g.translate(u + w / 2, v + h / 2); g.rotate((r() - 0.5) * 0.07); g.translate(-w / 2, -h / 2)
  fill(g, 'rgba(0,0,0,.25)', 0.012, -0.014, w, h); fill(g, paper, 0, 0, w, h); fill(g, hot ?? ink, w * 0.08, h * 0.84, w * 0.84, h * 0.09); fill(g, mix(paper, ink, 0.55), w * 0.08, h * 0.46, w * (0.4 + r() * 0.3), h * 0.32)
  g.globalAlpha = 0.6; for (let c = 0; c < 3; c++) for (let k = 0; k < 7; k++) fill(g, ink, w * (0.08 + c * 0.29), h * (0.06 + k * 0.052), w * (0.18 + r() * 0.07), h * 0.018); g.restore() }

/** brick: burnt red on the coast, and the buff of the Attic clay in Athens (where red is the neighbour's) */
export const brick = (i: Ink) => (i.gr ? '#ad8566' : '#96523f')
/** the wall's plain tone in this town, before its picture and where no picture is */
export const toneOf = (id: string, i: Ink) => (id === 'workshop' && i.gr ? '#ad8566' : (FRONT[id as keyof typeof FRONT] ?? FRONT.office).tone)

/* ---- the twelve fronts ---- */
type Paint = (g: G, p: FrontPlan, i: Ink, r: Roll) => void
const all = (p: FrontPlan): R => ({u: 0, v: 0, w: p.w, h: p.h})
const PAINT: Readonly<Record<keyof typeof FRONT, Paint>> = {
  // THE CAFÉ: a painted timber shopfront, small panes over raised panels, cream lines a sign-writer pulled
  cafe: (g, p, i, r) => { const c = i.gr ? '#2f4d63' : '#2f5a4e', cream = '#eadfca'; plaster(g, all(p), mix(cream, c, 0.12), r); boards(g, {u: 0, v: 2.36, w: p.w, h: 1.3}, c, 0.16, r); fill(g, c, 0, 0, p.w, 2.4)
    for (const v of [2.36, 3.62]) { fill(g, dark(c, 0.4), 0, v, p.w, 0.05); fill(g, cream, 0, v + 0.05, p.w, 0.025) }
    for (const q of p.wins) { const n = Math.max(1, Math.round((q.u1 - q.u0) / 0.6)), w = (q.u1 - q.u0) / n; for (let k = 0; k < n; k++) { const u = q.u0 + k * w + 0.05; fill(g, dark(c, 0.35), u, 0.16, w - 0.1, 0.42); fill(g, pale(c, 0.1), u + 0.02, 0.16, w - 0.12, 0.4); fill(g, cream, u + 0.07, 0.23, w - 0.24, 0.012); fill(g, cream, u + 0.07, 0.49, w - 0.24, 0.012) }
      glaze(g, q, cream, 0.05, {n: Math.max(2, Math.round((q.u1 - q.u0) / 0.42)), at: [0.68]}) } weather(g, p, r, 0.7) },
  // THE WORKSHOP: brick, an iron window of many panes, and the drips of every banner that was ever carried out wet
  workshop: (g, p, i, r) => { courses(g, all(p), brick(i), '#b3a090', 0.23, 0.078, 0.012, r, {vary: 0.16}); fill(g, '#6f6b67', 0, 0, p.w, 0.3); for (let k = 0; k < 60; k++) disc(g, r() < 0.6 ? i.p : i.s, r() * p.w, 0.05 + r() * r() * 1.5, 0.008 + r() * 0.022)
    for (const q of p.wins) { fill(g, '#cfc5b8', q.u0 - 0.12, q.v1 + 0.03, q.u1 - q.u0 + 0.24, 0.16); glaze(g, q, '#30383b', 0.05, {n: Math.max(3, Math.round((q.u1 - q.u0) / 0.3)), at: [0.25, 0.5, 0.75], thin: 0.026}); fill(g, '#b8aea2', q.u0 - 0.1, q.v0 - 0.12, q.u1 - q.u0 + 0.2, 0.08) }
    const [a, b] = p.door; for (const [c, u, v, w, h] of [[i.p, a - 0.34, 0.32, 0.22, 1.1], [mix(i.s, '#8b8f93', 0.1), b + 0.1, 0.32, 0.26, 0.7]] as const) { g.globalAlpha = 0.85; fill(g, c, u, v, w, h); for (let k = 0; k < 6; k++) fill(g, c, u + r() * w * 0.9, v - r() * 0.28, 0.018, 0.4); g.globalAlpha = 1 }
    weather(g, p, r) },
  // THE TICKET OFFICE: a booth in awning stripes, two arches, a worn stone foot where the queue leans
  ticket: (g, p, i, r) => { plaster(g, all(p), '#e6dccd', r, 0.6); for (let u = 0; u < p.w; u += 0.44) fill(g, mix(i.p, '#e6dccd', 0.12), u, 0.6, 0.22, 1.72)
    courses(g, {u: 0, v: 0, w: p.w, h: 0.62}, '#a39a8c', '#6f675c', 0.5, 0.31, 0.02, r); fill(g, '#f1e9dc', 0, 0.6, p.w, 0.07); fill(g, '#f1e9dc', 0, 2.34, p.w, 0.1); fill(g, i.p, 0, 2.44, p.w, 0.035)
    for (const q of p.wins) { glaze(g, q, '#f1e9dc', 0.085); g.save(); shapeOf(g, q); g.clip(); for (let u = q.u0 + 0.09; u < q.u1; u += 0.13) fill(g, '#43352c', u, q.v0, 0.016, 2); g.restore() } weather(g, p, r, 0.8) },
  // THE CLUB'S OFFICE: dressed stone, pilasters, tall windows; a building that wants to be older than it is
  office: (g, p, i, r) => { courses(g, all(p), i.gr ? '#ddd8cd' : '#cbbfa9', '#a39885', 0.72, 0.36, 0.012, r, {vary: 0.07}); fill(g, '#8c8271', 0, 0, p.w, 0.34); fill(g, '#ddd3bf', 0, 0.34, p.w, 0.05)
    for (const q of p.wins) { glaze(g, q, '#efe7d8', 0.07, {n: 2, at: [0.7]}); fill(g, '#efe7d8', q.u0 - 0.12, q.v1 + 0.06, q.u1 - q.u0 + 0.24, 0.07) }
    for (const u of [0.02, p.door[0] - 0.28, p.door[1] + 0.06, p.w - 0.24]) { fill(g, '#ddd3bf', u, 0.34, 0.22, 2.1); for (const k of [0.05, 0.1, 0.15]) fill(g, '#b3a99a', u + k, 0.5, 0.014, 1.75); fill(g, '#efe7d8', u - 0.03, 2.4, 0.28, 0.08) }
    fill(g, '#efe7d8', 0, 3.7, p.w, 0.12); for (let u = 0.05; u < p.w; u += 0.2) fill(g, '#efe7d8', u, 3.6, 0.1, 0.1); weather(g, p, r, 0.6) },
  // THE PRESS: night-blue brick, blinds half down, and the week's pages pasted by the door for whoever cannot buy one
  media: (g, p, i, r) => { courses(g, all(p), '#2f3a4d', '#1d2532', 0.23, 0.078, 0.012, r, {vary: 0.1}); fill(g, '#1a202b', 0, 0, p.w, 0.36); fill(g, '#e8e2d6', 0, 2.4, p.w, 0.035); fill(g, i.p, 0, 2.33, p.w, 0.07)
    for (const q of p.wins) { glaze(g, q, '#e8e2d6', 0.045, {n: 2}); for (let k = 0; k < 7; k++) fill(g, '#cfc9bd', q.u0, q.v1 - 0.05 - k * 0.062, q.u1 - q.u0, 0.036) }
    for (const [u0, u1] of [[p.door[0] - 0.68, p.door[0] - 0.08], [p.door[1] + 0.08, p.door[1] + 0.68]] as const) for (let k = 0; k < 5; k++) page(g, r, u0 + r() * Math.max(0.02, u1 - u0 - 0.34), 0.5 + k * 0.34, 0.32, 0.42, r() < 0.3 ? '#efe9da' : '#d9d3c6', '#23262e', k === 3 ? i.p : undefined); weather(g, p, r, 0.7) },
  // THE STATION: enamel tiles, the line and its stops running the length of the wall, round corners painted for speed
  station: (g, p, i, r) => { courses(g, all(p), '#e6eae9', '#b9c0c0', 0.3, 0.15, 0.012, r, {vary: 0.04, shine: 0.5}); courses(g, {u: 0, v: 0, w: p.w, h: 0.75}, '#3f5a66', '#2b3f48', 0.3, 0.15, 0.012, r, {vary: 0.08, shine: 0.25})
    fill(g, i.p, 0, 2.42, p.w, 0.09); fill(g, '#3f5a66', 0, 2.53, p.w, 0.03); for (let u = 0.5; u < p.w; u += 1.25) { disc(g, '#ffffff', u, 2.465, 0.085); disc(g, '#23303a', u, 2.465, 0.055) }
    for (const q of p.wins) glaze(g, q, '#8f9aa0', 0.055, {n: 2, at: [0.72]}); weather(g, p, r, 0.8) },
  // THE FAMILY HOME: warm render, wooden shutters thrown open, a bougainvillea that has had the wall for years
  adult_home: (g, p, i, r) => { const c = i.gr ? '#d9a48c' : '#efe6da', sh = i.gr ? '#4f6f78' : '#5f7f6b'; plaster(g, all(p), c, r); fill(g, i.gr ? '#e9e2d6' : '#b9785c', 0, 0, p.w, 0.42)
    for (const q of p.wins) { fill(g, '#f7f1e7', q.u0 - 0.1, q.v0 - 0.1, q.u1 - q.u0 + 0.2, q.v1 - q.v0 + 0.2); glaze(g, q, '#6b4432', 0.045, {n: 2, at: [0.72]}); for (const u of [q.u0 - 0.44, q.u1 + 0.06]) shutter(g, u, q, 0.38, sh); fill(g, '#8d5a44', q.u0 - 0.06, q.v0 - 0.2, q.u1 - q.u0 + 0.12, 0.13); leafy(g, r, [[q.u0, q.v0 - 0.04], [q.u1, q.v0 - 0.04]], 60, 0.07, ['#4c7245', '#5f8752'], '#b0568a') }
    { const green = ['#3f6640', '#527a49', '#6b9058'], bloom = '#b0406e', x = (k: number) => p.w - 0.3 - k * (p.w * 0.52), y = (k: number) => 2.75 + Math.sin(k * 1.7) * 1.15 // the stem, then the mass of it, then what hangs
      line(g, '#6a4d3c', 0.05, [[p.w - 0.14, 0], [p.w - 0.2, 1.3], [p.w - 0.16, 2.2], [x(0), y(0)]]); leafy(g, r, [[p.w - 0.16, 0.9], [p.w - 0.22, 1.9], [x(0), y(0)]], 170, 0.13, green, bloom)
      for (const [k, n, wide] of [[0.04, 230, 0.34], [0.2, 260, 0.42], [0.42, 210, 0.36], [0.64, 150, 0.3], [0.86, 90, 0.22], [1, 46, 0.15]] as const) leafy(g, r, [[x(k) - 0.16, y(k)], [x(k) + 0.16, y(k) - 0.05]], n, wide, green, bloom)
      for (let k = 0; k < 9; k++) { const at = 0.02 + k * 0.115, long = 0.35 + r() * 0.6; leafy(g, r, [[x(at), y(at) - 0.1], [x(at) + 0.05, y(at) - long]], 34, 0.06, green, k % 2 ? bloom : undefined) } } weather(g, p, r, 0.5) },
  // THE FACTORY FLOOR: sheet steel on a block foot, a high ribbon of wired glass, the club's stripes where the lorries turn
  business: (g, p, i, r) => { corrugated(g, all(p), '#8796a1'); courses(g, {u: 0, v: 0, w: p.w, h: 1.2}, '#a5a39e', '#7c7a76', 0.4, 0.2, 0.014, r, {vary: 0.1})
    g.save(); g.beginPath(); g.rect(0, 1.14, p.w, 0.14); g.clip(); fill(g, '#eee9e0', 0, 1.14, p.w, 0.14); for (let u = -0.3; u < p.w + 0.3; u += 0.34) poly(g, i.p, [[u, 1.14], [u + 0.17, 1.14], [u + 0.31, 1.28], [u + 0.14, 1.28]]); g.restore()
    for (const q of p.wins) { glaze(g, q, '#3b4650', 0.05, {n: Math.max(2, Math.round((q.u1 - q.u0) / 0.62))}); g.save(); shapeOf(g, q); g.clip(); g.globalAlpha = 0.45; for (let u = q.u0 - 1; u < q.u1; u += 0.16) { line(g, '#4a555e', 0.008, [[u, q.v0], [u + 0.9, q.v1]]); line(g, '#4a555e', 0.008, [[u + 0.9, q.v0], [u, q.v1]]) } g.restore() }
    for (let k = 0; k < 40; k++) { g.globalAlpha = 0.1 + r() * 0.16; fill(g, '#7a4c32', r() * p.w, 1.3 + r() * 2.6, 0.02 + r() * 0.03, 0.1 + r() * 0.5) } g.globalAlpha = 1; for (let u = 0.3; u < p.w; u += 0.55) disc(g, '#5c6973', u, 2.42, 0.018); weather(g, p, r) },
  // THE TRAINING GROUND: painted block, windows too high to look through, and the mural the youth team did one summer
  training: (g, p, i, r) => { courses(g, all(p), '#d5d8d0', '#b4b8ae', 0.4, 0.2, 0.012, r, {vary: 0.05}); fill(g, '#3f7150', 0, 0, p.w, 0.62); line(g, '#f1eee6', 0.05, [[0, 0.62], [p.w, 0.62]])
    for (const q of p.wins) { glaze(g, q, '#5c6a5e', 0.05, {n: Math.max(2, Math.round((q.u1 - q.u0) / 0.55))}) }
    const [a, b] = p.door, run = (u: number, k: number, c: string, f: 1 | -1) => { g.save(); g.translate(u, 0.36); g.scale(k * f, k); disc(g, c, 0.1, 1.18, 0.1); poly(g, c, [[-0.1, 0.66], [0.1, 0.62], [0.2, 1.06], [0, 1.1]]); line(g, c, 0.085, [[0.13, 1.0], [0.34, 0.88], [0.42, 1.02]]); line(g, c, 0.085, [[0.02, 1.0], [-0.2, 0.88], [-0.3, 0.7]]); line(g, c, 0.1, [[0.04, 0.68], [0.3, 0.52], [0.26, 0.2], [0.4, 0.16]]); line(g, c, 0.1, [[-0.02, 0.68], [-0.14, 0.38], [-0.42, 0.34]]); g.restore() }
    g.lineCap = 'round'; g.lineJoin = 'round'; for (let k = 0; k < 2; k++) { if (a > 1.4) run(a - 0.62 - k * 0.9, 0.9, k ? mix(i.s, '#7d857f', 0.35) : i.p, 1); if (p.w - b > 1.4) run(b + 0.62 + k * 0.9, 0.9, k ? i.p : '#2f3a42', -1) } disc(g, '#f4f0e6', Math.max(0.2, a - 0.14), 0.52, 0.12); disc(g, '#2b2f36', Math.max(0.2, a - 0.14), 0.52, 0.045); weather(g, p, r, 0.6) },
  // THE CHEAP ROOM: paint over paint over brick, bars on a small window, a wall everybody has written on and nobody signed
  flat_cheap: (g, p, i, r) => { plaster(g, all(p), '#c9a994', r, 2); fill(g, '#8f7a6c', 0, 0, p.w, 0.95); plaster(g, {u: 0, v: 0, w: p.w, h: 0.95}, '#8f7a6c', r, 2)
    for (const [u, v, s] of [[0.35, 0.5, 0.42], [p.w - 0.55, 2.35, 0.5], [p.w * 0.62, 3.5, 0.55]] as const) { const pts = Array.from({length: 11}, (_, k) => [u + Math.cos(k / 11 * 6.28) * s * (0.6 + r() * 0.5), v + Math.sin(k / 11 * 6.28) * s * 0.7 * (0.6 + r() * 0.5)] as const); poly(g, '#e2d3c4', pts.map(([x, y]) => [u + (x - u) * 1.13, v + (y - v) * 1.13] as const)); g.save(); g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); courses(g, {u: u - 1, v: v - 1, w: 2, h: 2}, brick(i), '#b9a797', 0.23, 0.078, 0.014, r); g.restore() }
    g.lineCap = 'round'; g.lineJoin = 'round'; for (const [c, u, v] of [[i.p, 0.5, 0.75], ['#39536b', p.w - 1.1, 0.62], ['#2f3338', p.door[1] + 0.12, 1.15]] as const) { const big = 0.8 + r() * 0.35, lean = r() * 0.05; g.globalAlpha = 0.86; line(g, c, 0.034, Array.from({length: 46}, (_, k) => { const a = k * 0.52; return [u + (k * 0.016 + Math.cos(a) * 0.075 + Math.sin(a) * lean) * big, v + (Math.sin(a) * (0.13 - k * 0.0014) + k * 0.0012) * big] as const })); line(g, c, 0.026, [[u - 0.02, v - 0.2 * big], [u + 0.4 * big, v - 0.17 * big], [u + 0.82 * big, v - 0.21 * big]]); for (const q of [0.2, 0.5]) fill(g, c, u + q * big, v - (0.32 + r() * 0.1) * big, 0.012, 0.16 * big); g.globalAlpha = 1 }
    for (const q of p.wins) { glaze(g, q, '#6d5546', 0.055, {n: 2}); g.save(); shapeOf(g, q); g.clip(); for (let u = q.u0 + 0.07; u < q.u1; u += 0.12) fill(g, '#3a322d', u, q.v0, 0.018, 2); g.restore() }
    for (let k = 0; k < 14; k++) { g.globalAlpha = 0.12; fill(g, '#2c211b', r() * p.w, 2.4 + r(), 0.05 + r() * 0.08, 1.2 + r()) } g.globalAlpha = 1; weather(g, p, r, 1.4) },
  // THE FLAT ON THE SQUARE: the plain honest block everybody grew up in: soft render, long lines, roller blinds, letter boxes
  flat_average: (g, p, i, r) => { plaster(g, all(p), i.gr ? '#e3cfc0' : '#c3d2d3', r, 0.8); fill(g, '#e9ecea', 0, 0, p.w, 0.5); for (const v of [0.5, 2.36, 2.5, 3.66]) fill(g, '#f1f2ee', 0, v, p.w, 0.05)
    for (const q of p.wins) { fill(g, '#e9ecea', q.u0 - 0.06, q.v1, q.u1 - q.u0 + 0.12, 0.17); glaze(g, q, '#f4f3ee', 0.05, {n: 2}); for (let k = 0; k < 5; k++) { fill(g, '#dfe2de', q.u0, q.v1 - 0.06 - k * 0.058, q.u1 - q.u0, 0.05); fill(g, '#a9b0ae', q.u0, q.v1 - 0.06 - k * 0.058, q.u1 - q.u0, 0.009) } }
    const u = p.door[1] + 0.08; for (let k = 0; k < 6; k++) { fill(g, '#54616a', u + (k % 2) * 0.17, 1.02 + Math.floor(k / 2) * 0.2, 0.155, 0.18); fill(g, '#20272c', u + 0.025 + (k % 2) * 0.17, 1.14 + Math.floor(k / 2) * 0.2, 0.105, 0.018) } leafy(g, r, [[0.05, 0.1], [0.4, 0.25], [0.12, 0.55]], 150, 0.16, ['#4c7245', '#668b58']); weather(g, p, r, 0.7) },
  // THE TATTOO ARTIST'S: black timber gone soft, a wide pane with a painted border, sheets of drawings pasted by the door
  tattoo: (g, p, i, r) => { boards(g, all(p), '#23272c', 0.19, r); fill(g, '#15171a', 0, 0, p.w, 0.42); for (const v of [0.42, 2.44, 3.6]) { fill(g, i.p, 0, v, p.w, 0.05); fill(g, '#e9e2d4', 0, v + 0.05, p.w, 0.018) }
    for (const q of p.wins) { glaze(g, q, '#e9e2d4', 0.03); for (const u of [q.u0 + 0.12, q.u1 - 0.12]) for (const v of [q.v0 + 0.12, q.v1 - 0.12]) { g.strokeStyle = i.p; g.lineWidth = 0.022; g.beginPath(); g.arc(u, v, 0.06, 0, 7); g.stroke() } }
    for (const u of [p.door[1] + 0.03, p.door[0] - 0.17]) for (let k = 0; k < 4; k++) { fill(g, '#ded6c6', u, 0.62 + k * 0.42, 0.14, 0.34); disc(g, k % 2 ? i.p : '#1c232b', u + 0.07, 0.8 + k * 0.42, 0.045); line(g, '#1c232b', 0.012, [[u + 0.03, 0.69 + k * 0.42], [u + 0.11, 0.69 + k * 0.42]]) } weather(g, p, r, 0.7) },
  // THE NEW TOWER: dark stone and oak slats, glass from the floor, one thin line of light
  flat_luxury: (g, p, i, r) => { courses(g, all(p), '#565d63', '#34393d', 1.2, 0.6, 0.012, r, {vary: 0.07, bond: 0}); for (const [u0, u1] of [[0.06, 0.78], [p.w - 0.78, p.w - 0.06]] as const) for (let u = u0; u < u1; u += 0.075) { fill(g, '#8a6446', u, 0.1, 0.048, 2.36); fill(g, '#a97f5d', u, 0.1, 0.014, 2.36) }
    fill(g, '#f7ece2', 0, 2.47, p.w, 0.025); fill(g, 'rgba(255,228,210,.16)', 0, 2.36, p.w, 0.11); for (const q of p.wins) glaze(g, q, '#17191b', 0.035); void i },
}
/** a place's front, painted: `g` is in metres already (placeSkin.ts turns it over, so `v` goes up) */
export function paintFront(g: G, id: string, p: FrontPlan, ink: Ink): void {
  const paint = PAINT[id as keyof typeof PAINT]; if (!paint) return
  g.save(); paint(g, p, ink, roll([...id].reduce((s, c) => s + c.charCodeAt(0), 7))); g.restore()
  // the way in is the door's own
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(p.door[0], -0.1, p.door[1] - p.door[0], 2.45); g.restore()
}

/** what stands off the wall: boxes in the front's own metres, `out` from its face */
export type Gear = {c: string; u: number; v: number; w: number; h: number; out: number; deep: number}
export function frontGear(id: string, p: FrontPlan, i: Ink): Gear[] {
  const o: Gear[] = [], b = (c: string, u: number, v: number, w: number, h: number, out: number, deep: number) => o.push({c, u: u + w / 2, v, w, h, out, deep}), [a, z] = p.door
  const sills = (c: string, deep = 0.14, h = 0.05) => { for (const q of p.wins) b(c, q.u0 - 0.06, q.v0 - h, q.u1 - q.u0 + 0.12, h, 0, deep) }
  /** a clipped little tree in a pot: balls of leaf that narrow as they rise */
  const shrub = (u: number, v: number, out: number, deep: number) => { let at = v; for (const [w, h, c] of [[0.1, 0.1, '#5a4636'], [0.3, 0.16, '#3f6640'], [0.26, 0.16, '#4c7548'], [0.2, 0.14, '#426b43'], [0.12, 0.12, '#578152']] as const) { b(c, u - w / 2, at, w, h, out + (deep - w * 0.9) / 2, w * 0.9); at += h } }
  switch (id) {
    case 'cafe': { const n = Math.max(6, Math.round(p.w / 0.42)), w = p.w / n; for (let k = 0; k < n; k++) for (let s = 0; s < 3; s++) b(k % 2 ? '#efe6d4' : i.p, k * w, 2.4 - s * 0.045, w, 0.04, s * 0.32, 0.33)
      for (let k = 0; k < n; k++) b(k % 2 ? '#efe6d4' : i.p, k * w, 2.17, w, 0.15, 0.94, 0.02); sills('#eadfca'); break }
    case 'workshop': { sills('#b8aea2', 0.12, 0.08); for (const k of [0, 1, 2]) b(['#8a6a4c', '#a07c59', '#76593f'][k]!, 0.06 + k * 0.05, 0, 0.05, 2.1 - k * 0.3, 0.03 + k * 0.03, 0.05); b('#3b4144', p.w - 0.3, 0, 0.12, 4.2, 0.02, 0.12); break }
    case 'ticket': { sills('#8f8678', 0.26, 0.07); b('#8f8678', 0, 2.34, p.w, 0.08, 0, 0.12); break }
    case 'office': { b('#b3a99a', 0, 3.72, p.w, 0.12, 0, 0.2); b('#efe7d8', a - 0.34, 2.42, z - a + 0.68, 0.08, 0, 0.34); sills('#efe7d8', 0.1)
      for (const [u, c, d] of [[a - 0.17, i.p, i.s], [z + 0.17, i.s, i.p]] as const) { b('#7d7468', u - 0.015, 2.56, 0.03, 0.03, 0, 1.0); b(c, u - 0.01, 2.13, 0.02, 0.43, 0.34, 0.6); b(d, u - 0.012, 2.13, 0.024, 0.14, 0.34, 0.6) } break }
    case 'media': { sills('#e8e2d6'); b('#1a202b', a - 0.1, 2.42, z - a + 0.2, 0.05, 0, 0.6); b('#2c3340', 0.08, 0, 0.42, 0.62, 0.05, 0.34); b(i.p, 0.08, 0.62, 0.42, 0.06, 0.05, 0.34); for (const k of [0, 1, 2]) b('#ddd6c8', 0.12, 0.12 + k * 0.17, 0.34, 0.12, 0.38, 0.02); break }
    case 'station': { b('#cdd2d2', -0.1, 2.36, p.w + 0.2, 0.04, 0, 1.15); b(i.p, -0.1, 2.33, p.w + 0.2, 0.1, 1.13, 0.05); sills('#8f9aa0', 0.08); for (const u of [0.55, p.w - 1.35]) { b('#3f5a66', u, 0.42, 0.8, 0.05, 0.05, 0.34); for (const k of [0.08, 0.68]) b('#2b3f48', u + k, 0, 0.05, 0.42, 0.1, 0.24) } break }
    case 'adult_home': { b('#a0694a', a - 0.35, 2.44, z - a + 0.7, 0.05, 0, 0.72); b('#80503a', a - 0.35, 2.38, z - a + 0.7, 0.06, 0.66, 0.06); for (const q of p.wins) b('#a86a4f', q.u0 - 0.04, q.v0 - 0.22, q.u1 - q.u0 + 0.08, 0.16, 0, 0.2); for (const u of [a - 0.34, z + 0.06]) { b('#a86a4f', u, 0, 0.28, 0.3, 0.06, 0.28); shrub(u + 0.14, 0.3, 0.06, 0.28) } break }
    case 'business': { b('#4a5560', a - 0.12, 2.4, z - a + 0.24, 0.22, 0, 0.26); for (const u of [a - 0.2, z + 0.06]) for (const k of [0, 1, 2]) b(k % 2 ? '#eee9e0' : i.p, u, k * 0.3, 0.14, 0.3, 0.05, 0.14); b('#6b7883', p.w - 0.75, 3.3, 0.5, 0.5, 0, 0.22); b('#37424b', p.w - 0.69, 3.36, 0.38, 0.38, 0.22, 0.02); break }
    case 'training': { sills('#8d9689', 0.1); b('#8d9689', 0, 3.7, p.w, 0.1, 0, 0.1); for (let k = 0; k < 3; k++) b('#5c6a5e', p.w - 0.95, 0.42 + k * 0.03, 0.8, 0.02, 0.04 + k * 0.12, 0.09); for (const u of [p.w - 0.9, p.w - 0.25]) b('#3f4a42', u, 0, 0.04, 0.42, 0.06, 0.3); break }
    case 'flat_cheap': { sills('#9a8576', 0.09); b('#e2e0da', Math.max(0.1, p.wins[0] ? p.wins[0].u0 : 0.1), 0.42, 0.62, 0.4, 0, 0.26); b('#8b8f92', Math.max(0.14, p.wins[0] ? p.wins[0].u0 + 0.05 : 0.14), 0.47, 0.34, 0.3, 0.26, 0.012); b('#8f8a84', p.w - 0.16, 0, 0.07, 4.3, 0, 0.08); break }
    case 'flat_average': { sills('#f1f2ee', 0.13); b('#dfe4e2', a - 0.3, 2.42, z - a + 0.6, 0.09, 0, 0.8); b('#7f939b', 0.05, 0, 0.5, 0.34, 0.05, 0.26); break }
    case 'flat_luxury': { b('#1d2023', a - 0.5, 2.42, z - a + 1, 0.05, 0, 1.1); for (const u of [a - 0.42, z + 0.12]) { b('#24282b', u, 0, 0.3, 0.55, 0.06, 0.3); shrub(u + 0.15, 0.55, 0.06, 0.3) } break }
  }
  // somebody's name is on the bell of a home (hood.home.shut.sub), too small for anybody in the street to read
  if (id === 'adult_home' || id.startsWith('flat_')) { b('#8f9396', a - 0.15, 1.4, 0.08, 0.13, 0, 0.02); b('#e9e6df', a - 0.138, 1.475, 0.056, 0.03, 0.02, 0.004); b('#2b2d31', a - 0.122, 1.425, 0.024, 0.024, 0.02, 0.01) }
  return o
}
