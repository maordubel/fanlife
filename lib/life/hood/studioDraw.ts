/**
 * LIFE · THE DISPLAY WORKSHOP — the one painter (`studio.ts` holds the design). The glass, the banner over the end, the
 * mosaic, the leaflets and the pictures he shares are all painted here, from the same record, at any size.
 * Colours: the club's pots, and the tones between two of them. No colour is written here.
 */
import {headFont} from '../type'
import {lightOf, TALL, type Design, type FigureId, type Placed, type ShapeId, type StampId} from './studio'

export type Figures = Partial<Record<FigureId, {w: number; h: number; p: [string, string, string]}>>
type Cut = {w: number; h: number; p: [Path2D, Path2D, Path2D]}
let asked: Promise<Figures> | null = null
/** the stencils, once a visit (100 KB on the way); one that failed is asked for again */
export const loadFigures = (): Promise<Figures> => (asked ??= fetch('/life/cloth/figures.json').then(r => (r.ok ? r.json() as Promise<Figures> : Promise.reject(new Error(String(r.status)))))).catch(() => { asked = null; return {} })

export type Paint = {pots: readonly string[]; figures: Figures; /** the poster face (`components/clubs/life/hood/type.ts`) */ font: string; /** his language reads from the right */ rtl: boolean
  crest?: CanvasImageSource & {width: number; height: number} | null; /** the piece he sprayed on the wall (`spray.ts → decalOf`) */ wall?: string | null}
const cuts = new WeakMap<object, Cut>()
const cutOf = (f: Figures, id: StampId): Cut | null => { const x = f[id as FigureId]; if (!x) return null; let c = cuts.get(x); if (!c) cuts.set(x, c = {w: x.w, h: x.h, p: x.p.map(d => new Path2D(d)) as Cut['p']}); return c }

const mix = (a: string, b: string, k: number): string => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
const ends = (pots: readonly string[]) => { const s = [...pots].sort((a, b) => lightOf(a) - lightOf(b)); return {dark: s[0]!, light: s[s.length - 1]!} }
/** a stencil's three pots: its light, the colour he chose for its middle, its dark */
export function tones(pots: readonly string[], c: number): [string, string, string] {
  const {dark, light} = ends(pots), own = pots[c] ?? pots[0]!, l = lightOf(own)
  return l > 0.86 ? [light, mix(light, dark, 0.32), dark] : l < 0.16 ? [light, mix(dark, light, 0.34), dark] : [light, own, mix(own, dark, 0.82)]
}

const SHAPE: Record<ShapeId, {w: number; h: number}> = {star: {w: 1, h: 0.96}, heart: {w: 1, h: 0.92}, disc: {w: 1, h: 1}, ring: {w: 1, h: 1}, bar: {w: 1, h: 0.16}, flame: {w: 0.62, h: 1}}
const isShape = (id: StampId): id is ShapeId => id in SHAPE
let ruler: CanvasRenderingContext2D | null = null
const LETTER = 100
/** how wide a word is for a letter of one: the face's own measure */
export function measure(text: string, font: string): number { ruler ??= document.createElement('canvas').getContext('2d'); if (!ruler) return text.length * 0.5; ruler.font = headFont(LETTER, font); return Math.max(0.3, ruler.measureText(text).width / LETTER) }
/** how big a thing lies on the cloth */
export function boxOf(t: Placed, p: Pick<Paint, 'figures' | 'font' | 'crest'>): {w: number; h: number} {
  if (t.k === 'word') { const em = t.s / measure(t.text, p.font); return {w: t.s * 1.02, h: em * (t.curve ? 1.7 : 1)} }
  if (isShape(t.id)) return {w: SHAPE[t.id].w * t.s, h: SHAPE[t.id].h * t.s}
  if (t.id === 'wall') return {w: t.s, h: (t.s * 8) / 12}
  if (t.id === 'crest') return {w: t.s, h: p.crest ? (t.s * p.crest.height) / p.crest.width : t.s}
  const f = p.figures[t.id as FigureId]; return f ? {w: t.s, h: (t.s * f.h) / f.w} : {w: t.s, h: t.s}
}

function shape(ctx: CanvasRenderingContext2D, id: ShapeId, s: number) {
  ctx.beginPath()
  if (id === 'star') for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.2 : 0.52) * s, a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.02 * s) }
  else if (id === 'heart') { ctx.moveTo(0, 0.46 * s); ctx.bezierCurveTo(-0.72 * s, -0.02 * s, -0.46 * s, -0.62 * s, 0, -0.26 * s); ctx.bezierCurveTo(0.46 * s, -0.62 * s, 0.72 * s, -0.02 * s, 0, 0.46 * s) }
  else if (id === 'flame') { ctx.moveTo(0, 0.5 * s); ctx.bezierCurveTo(-0.42 * s, 0.46 * s, -0.36 * s, 0.02 * s, -0.12 * s, -0.12 * s); ctx.bezierCurveTo(-0.12 * s, -0.3 * s, 0, -0.38 * s, 0.03 * s, -0.5 * s); ctx.bezierCurveTo(0.12 * s, -0.24 * s, 0.32 * s, -0.12 * s, 0.31 * s, 0.14 * s); ctx.bezierCurveTo(0.32 * s, 0.36 * s, 0.18 * s, 0.5 * s, 0, 0.5 * s) }
  else if (id === 'bar') ctx.rect(-s / 2, -0.08 * s, s, 0.16 * s)
  else { ctx.arc(0, 0, s / 2, 0, Math.PI * 2); if (id === 'ring') ctx.arc(0, 0, s * 0.36, 0, Math.PI * 2, true) }
  ctx.closePath(); ctx.fill()
}

/** the cloth's own pattern */
function cloth(ctx: CanvasRenderingContext2D, d: Design, p: Paint, W: number, H: number) {
  const a = p.pots[d.a] ?? p.pots[0]!, b = p.pots[d.b] ?? p.pots[1]!
  ctx.fillStyle = a; ctx.fillRect(0, 0, W, H); ctx.fillStyle = b
  if (d.cloth === 'half') ctx.fillRect(0, H * 0.5, W, H * 0.5)
  else if (d.cloth === 'cross') { ctx.fillRect(W * 0.4, 0, W * 0.2, H); ctx.fillRect(0, H * 0.38, W, W * 0.2) }
  else if (d.cloth === 'bars') for (let i = 1; i < 7; i += 2) ctx.fillRect((W * i) / 7, 0, W / 7, H)
  else if (d.cloth === 'hoops') for (let i = 1; i < 7; i += 2) ctx.fillRect(0, (H * i) / 7, W, H / 7)
  else if (d.cloth === 'check') { const s = W / 6; for (let j = 0; j * s < H; j++) for (let i = 0; i < 6; i++) if ((i + j) % 2) ctx.fillRect(i * s, j * s, s, s) }
  else if (d.cloth === 'sash') { ctx.beginPath(); ctx.moveTo(0, H * 0.52); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.4); ctx.lineTo(0, H * 0.92); ctx.closePath(); ctx.fill() }
  else if (d.cloth === 'rays') { const x = W / 2, y = H * 0.46, r = W * 1.4; for (let i = 0; i < 16; i += 2) { const q = (i * Math.PI) / 8 + 0.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); ctx.lineTo(x + Math.cos(q + Math.PI / 8) * r, y + Math.sin(q + Math.PI / 8) * r); ctx.closePath(); ctx.fill() } }
}

/** a stencil: a rim of the light round it, so it reads on any cloth */
function stencil(ctx: CanvasRenderingContext2D, c: Cut, s: number, t: [string, string, string]) {
  const k = s / c.w; ctx.scale(k, k); ctx.translate(-c.w / 2, -c.h / 2); ctx.lineJoin = 'round'
  ctx.strokeStyle = t[0]; ctx.lineWidth = Math.max(18, c.w * 0.022); ctx.stroke(c.p[0]); ctx.fillStyle = t[0]; ctx.fill(c.p[0])
  ctx.fillStyle = t[1]; ctx.fill(c.p[1], 'evenodd'); ctx.fillStyle = t[2]; ctx.fill(c.p[2], 'evenodd')
}

function word(ctx: CanvasRenderingContext2D, t: Extract<Placed, {k: 'word'}>, p: Paint, W: number) {
  const em = (t.s / measure(t.text, p.font)) * W, ink = p.pots[t.c] ?? p.pots[0]!, rim = lightOf(ink) > 0.5 ? ends(p.pots).dark : ends(p.pots).light
  ctx.font = headFont(em, p.font); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.direction = p.rtl ? 'rtl' : 'ltr'; ctx.lineWidth = em * 0.13; ctx.strokeStyle = rim; ctx.fillStyle = ink
  if (!t.curve) { ctx.strokeText(t.text, 0, em * 0.35); ctx.fillText(t.text, 0, em * 0.35); return }
  // over an arc, letter by letter in the order the eye reads them (a right-to-left word is laid from its other end)
  const right = /[\u0590-\u06ff]/.test(t.text), ch = [...t.text], list = right ? ch.reverse() : ch, w = list.map(c => ctx.measureText(c).width), all = w.reduce((n, v) => n + v, 0), R = Math.max(all * 0.62, em * 1.6)
  ctx.direction = 'ltr'
  for (const pass of [0, 1]) { let at = -all / 2; list.forEach((c, i) => { const q = (at + w[i]! / 2) / R; at += w[i]!; ctx.save(); ctx.translate(Math.sin(q) * R, R - Math.cos(q) * R - em * 0.25); ctx.rotate(q); if (pass) ctx.fillText(c, 0, em * 0.35); else ctx.strokeText(c, 0, em * 0.35); ctx.restore() }) }
}

/** the whole design, in a box `W` wide (`W · TALL` high) from the context's own corner */
export function drawDesign(ctx: CanvasRenderingContext2D, d: Design, p: Paint, W: number, o: {/** leave this one out (it is in his fingers, drawn over the rest) */ skip?: number; /** the things alone, with no cloth under them (a tile) */ bare?: boolean} = {}): void {
  const H = W * TALL; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); if (!o.bare) cloth(ctx, d, p, W, H)
  d.things.forEach((t, i) => { if (i === o.skip) return; ctx.save()
    if (t.k === 'line') { ctx.strokeStyle = p.pots[t.c] ?? p.pots[0]!; ctx.lineWidth = t.w * W; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); for (let k = 0; k + 1 < t.pts.length; k += 2) ctx.lineTo(t.pts[k]! * W, t.pts[k + 1]! * W); if (t.pts.length === 2) ctx.lineTo(t.pts[0]! * W + 0.1, t.pts[1]! * W); ctx.stroke() }
    else { ctx.translate(t.x * W, t.y * W); ctx.rotate(t.r)
      if (t.k === 'word') word(ctx, t, p, W)
      else { if (t.flip) ctx.scale(-1, 1); const s = t.s * W
        if (isShape(t.id)) { ctx.fillStyle = p.pots[t.c] ?? p.pots[0]!; shape(ctx, t.id, s) }
        else if (t.id === 'wall') { const rows = (p.wall ?? '').split('/'), T = tones(p.pots, t.c), q = s / 12; rows.forEach((row, j) => [...row].forEach((v, k) => { if (v === '0') return; ctx.fillStyle = v === '1' ? T[2] : v === '2' ? T[1] : T[0]; ctx.beginPath(); ctx.arc((k - 5.5) * q, (j - 3.5) * q, q * 0.66, 0, Math.PI * 2); ctx.fill() })) }
        else if (t.id === 'crest') { if (p.crest) { const h = (s * p.crest.height) / p.crest.width; ctx.drawImage(p.crest, -s / 2, -h / 2, s, h) } }
        else { const c = cutOf(p.figures, t.id); if (c) stencil(ctx, c, s, tones(p.pots, t.c)) } } }
    ctx.restore() })
  ctx.restore()
}

/** the painted cloth as a picture of its own (`W` pixels across) */
export function paintDesign(d: Design, p: Paint, W: number): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = W; c.height = Math.round(W * TALL); const x = c.getContext('2d'); if (x) drawDesign(x, d, p, W); return c }

/** a shoe or a paw left on wet paint, walking the way `r` points (0: up the cloth) */
export function printOn(ctx: CanvasRenderingContext2D, m: {x: number; y: number; r: number; k: 'shoe' | 'paw'}, W: number, ink: string): void {
  const q = W / 100, dot = (x: number, y: number, a: number, b: number) => { ctx.beginPath(); ctx.ellipse(x * q, y * q, a * q, b * q, 0, 0, Math.PI * 2); ctx.fill() }
  ctx.save(); ctx.translate(m.x * W, m.y * W); ctx.rotate(-m.r); ctx.fillStyle = ink; ctx.globalAlpha *= 0.82
  if (m.k === 'shoe') { dot(0, -0.75, 0.56, 0.95); dot(0, 1.05, 0.46, 0.55) } else { dot(0, 0.25, 0.42, 0.36); for (const [x, y] of [[-0.5, -0.25], [-0.18, -0.55], [0.18, -0.55], [0.5, -0.25]] as const) dot(x, y, 0.15, 0.2) }
  ctx.restore()
}
/** how it came out of the paint (`acts3d/cloth.ts → rollOf`): the places the roller missed show the bare cloth, and who walked on it */
export function wornDesign(clean: HTMLCanvasElement, roll: {bare: readonly boolean[]; prints: readonly {x: number; y: number; r: number; k: 'shoe' | 'paw'}[]} | null, o: {cols: number; raw: string; ink: string}): HTMLCanvasElement {
  const c = document.createElement('canvas'), W = c.width = clean.width, H = c.height = clean.height, x = c.getContext('2d'); if (!x) return clean
  x.drawImage(clean, 0, 0); if (!roll) return c
  const rows = Math.round(roll.bare.length / o.cols), w = W / o.cols, h = H / rows; 
  // a dry roller leaves streaks, not squares
  const dry = document.createElement('canvas'), q = dry.getContext('2d'); dry.width = W; dry.height = H
  if (q) { q.fillStyle = o.raw
    roll.bare.forEach((b, i) => { if (!b) return; const u = (i % o.cols) * w, v = Math.floor(i / o.cols) * h; for (let k = 0; k < 9; k++) { const a = Math.sin(i * 12.99 + k * 78.2), e = Math.cos(i * 4.1 + k * 31.7); q.beginPath(); q.ellipse(u + w / 2 + a * w * 0.12, v + ((k + 0.5) * h) / 9, w * (0.56 + 0.1 * e), h / 13, 0, 0, Math.PI * 2); q.fill() } })
    x.globalAlpha = 0.86; x.drawImage(dry, 0, 0); x.globalAlpha = 1 }
  for (const p of roll.prints) printOn(x, {...p, y: p.y * (H / W)}, W, o.ink)
  return c
}
