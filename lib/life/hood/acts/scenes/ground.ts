/**
 * LIFE · the hood — WHAT THE CLOSE-UP GAMES STAND ON: a terrace, a road, a pitch, a wall, and the small marks every one of
 * them shares (a sheet of paper with a picture, a ring that closes on the moment, a shirt). Painted with the brushes of
 * `paint.ts` in the colours of `look.ts`; people and things come from `sprites.ts`.
 */
import {headFont} from '../../../type'
import type {Fx, Ink} from '../registry'
import {LOOK} from './look'
import {fromRight, pen} from './kit'
import {alpha, beacon, hash, lin, mix, noShadow, paper, rad, rr, shade, texture, TAU, type G} from './paint'
import {sprite, type SpriteId} from './sprites'

/** the colour the club's own things take (a shirt, a scarf): the club's, never the game's accent */
export const clubOf = (ink: Ink): string => ink.club || ink.accent
/** what people who are not dressed for the match wear */
export const COATS = [LOOK.coat1, LOOK.coat2, LOOK.coat3, LOOK.coat4, LOOK.coat5, LOOK.coat6] as const
/** the bodies there are, front to the lens: busts */
export const FACES = ['f-man', 'f-mum', 'f-teen', 'f-big', 'f-old', 'f-girl', 'f-gran', 'f-boy'] as const satisfies readonly SpriteId[]

/** the picture of the place he is in, filling the card, darkened so the game stands in front of it */
export function place(g: G, W: number, H: number, fx: Fx | undefined, dim = 0.45, base: string = LOOK.street): void {
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, base], [1, LOOK.night]]); g.fillRect(0, 0, W, H)
  const plate = fx?.stage?.plate
  if (plate) texture(g, plate, 0, 0, W, H)
  // (a photograph taken in the game has the game's own light in it: it is only put a step behind, 30.12.2026)
  g.fillStyle = alpha(LOOK.night, !plate ? dim * 0.4 : plate.startsWith('/life/backs/') ? dim * 0.55 : dim); g.fillRect(0, 0, W, H)
}
/** one concrete step seen from the pitch: its lit tread and its face down to `h` */
export function tread(g: G, W: number, y: number, h: number, lit = 1): void {
  shade(g, 16, -6, 0.35); g.fillStyle = lin(g, 0, y, 0, y + h, [[0, mix(LOOK.concreteDark, LOOK.concrete, lit)], [1, mix(LOOK.night, LOOK.concreteDark, 0.35 + 0.65 * lit)]]); g.fillRect(-20, y, W + 40, h); noShadow(g)
  g.fillStyle = alpha(LOOK.concreteHi, 0.35 + 0.5 * lit); g.fillRect(-20, y, W + 40, Math.max(3, h * 0.07))
}
/** the terrace's own grain, laid over what was painted */
export const concrete = (g: G, W: number, H: number, a = 0.5): void => { texture(g, '/life/rush/tex/concrete-albedo.webp', 0, 0, W, H, a, 'soft-light') }
/** asphalt at night with the light of one lamp on it; `roll` moves it down (somebody is walking) */
export function road(g: G, W: number, H: number, o: {lamp?: number; roll?: number; horizon?: number} = {}): void {
  const y0 = H * (o.horizon ?? 0)
  g.fillStyle = lin(g, 0, y0, 0, H, [[0, LOOK.street], [1, mix(LOOK.street, LOOK.night, 0.35)]]); g.fillRect(0, y0, W, H - y0)
  texture(g, '/life/rush/tex/asphalt-albedo.webp', 0, y0, W, H - y0, 0.8, 'overlay')
  g.fillStyle = rad(g, W * (o.lamp ?? 0.5), y0 + (H - y0) * 0.45, 0, W * 0.75, [[0, alpha(LOOK.glowSoft, 0.34)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, y0, W, H - y0)
}
/** the sets with a roof over them: the floor there is a floor */
export const INSIDE: ReadonlySet<string> = new Set(['home', 'flat', 'school', 'office', 'cafe', 'workshop', 'hall', 'shop', 'kiosk'])
/** the speckled tiles of the house, going away to `horizon` (a kerb and paving stones ran through the living room until 30.12.2026) */
function tiles(g: G, W: number, H: number, horizon: number, roll: number): void {
  const y0 = H * horizon, low = H * 1.5, at = (t: number) => y0 + (low - y0) * t, side = (q: number, y: number) => W * 0.5 + q * W * (0.42 + 1.5 * (y - y0) / (low - y0))
  g.fillStyle = lin(g, 0, y0, 0, H, [[0, mix(LOOK.paper, LOOK.night, 0.55)], [1, mix(LOOK.paper, LOOK.night, 0.34)]]); g.fillRect(0, y0, W, H - y0)
  for (let i = 0; i < 420; i++) { const t = (hash(i * 3.1) + roll / 9) % 1, y = at(t * t), x = side((hash(i * 7.7) - 0.5) * 3, y); if (y > H) continue; g.fillStyle = alpha(i % 3 ? LOOK.concreteDark : LOOK.leather, 0.4); g.beginPath(); g.ellipse(x, y, 1.4 + 5 * t, 0.8 + 2.4 * t, hash(i) * 3, 0, TAU); g.fill() }
  g.strokeStyle = alpha(LOOK.shadow, 0.3); for (let q = -6; q <= 6; q++) { g.lineWidth = 2; g.beginPath(); g.moveTo(side(q * 0.25, y0), y0); g.lineTo(side(q * 0.25, low), low); g.stroke() }
  for (let i = 0; i < 9; i++) { const t = ((i + roll) / 9) ** 2, y = at(t); g.lineWidth = 1.5 + 3 * t; g.beginPath(); g.moveTo(-20, y); g.lineTo(W + 20, y); g.stroke() }
  g.fillStyle = LOOK.woodDark; g.fillRect(-20, y0 - H * 0.012, W + 40, H * 0.014)
  g.fillStyle = lin(g, 0, y0, 0, y0 + H * 0.12, [[0, alpha(LOOK.shadow, 0.45)], [1, alpha(LOOK.shadow, 0)]]); g.fillRect(0, y0, W, H * 0.12)
}
/** a pavement of slabs going away to `horizon`, one kerb each side; `roll` (0..1) brings the next row of slabs nearer. Under a roof (`set`): the floor of the house */
export function pavement(g: G, W: number, H: number, horizon: number, roll = 0, set: string | undefined = undefined): void {
  if (set && INSIDE.has(set)) { tiles(g, W, H, horizon, roll); return }
  const y0 = H * horizon, low = H * 1.5, at = (t: number) => y0 + (low - y0) * t, side = (q: number, y: number) => W * 0.5 + q * W * (0.3 + 1.5 * (y - y0) / (low - y0))
  g.fillStyle = lin(g, 0, y0, 0, H, [[0, mix(LOOK.streetHi, LOOK.night, 0.15)], [1, LOOK.streetHi]]); g.fillRect(0, y0, W, H - y0); texture(g, '/life/rush/tex/concrete-albedo.webp', 0, y0, W, H - y0, 0.7, 'soft-light')
  const strip = (a: number, b: number, c: string | CanvasGradient) => { g.beginPath(); g.moveTo(side(a, y0), y0); g.lineTo(side(b, y0), y0); g.lineTo(side(b, low), low); g.lineTo(side(a, low), low); g.closePath(); g.fillStyle = c; g.fill() }
  strip(-0.62, 0.62, lin(g, 0, y0, 0, H, [[0, LOOK.slabDark], [0.35, mix(LOOK.slabDark, LOOK.slab, 0.6)], [1, LOOK.slab]])); strip(-0.68, -0.62, LOOK.slabHi); strip(0.62, 0.68, LOOK.slabHi)
  // (no two slabs are the same: a row of his own street)
  for (let i = 0; i < 9; i++) for (let q = -2; q < 2; q++) { const t = ((i + roll) / 9) ** 2, t1 = ((i + 1 + roll) / 9) ** 2, k = hash((i * 7 + q * 3 + 40)), a = at(t), b = at(t1); if (a > H) continue; g.beginPath(); g.moveTo(side(q * 0.31, a), a); g.lineTo(side(q * 0.31 + 0.31, a), a); g.lineTo(side(q * 0.31 + 0.31, b), b); g.lineTo(side(q * 0.31, b), b); g.closePath(); g.fillStyle = alpha(k > 0.5 ? LOOK.slabHi : LOOK.slabDark, 0.34 * Math.abs(k - 0.5) * 2); g.fill() }
  g.strokeStyle = alpha(LOOK.shadow, 0.42); for (let q = -2; q <= 2; q++) { g.lineWidth = 5; g.beginPath(); g.moveTo(side(q * 0.31, y0), y0); g.lineTo(side(q * 0.31, low), low); g.stroke() }
  for (let i = 0; i < 9; i++) { const t = ((i + roll) / 9) ** 2, y = at(t); g.lineWidth = 2 + 9 * t; g.beginPath(); g.moveTo(side(-0.62, y), y); g.lineTo(side(0.62, y), y); g.stroke() }
  g.fillStyle = rad(g, W * 0.45, H * 0.72, 0, W * 0.8, [[0, alpha(LOOK.glowSoft, 0.26)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, y0, W, H - y0)
  g.fillStyle = lin(g, 0, y0, 0, y0 + H * 0.12, [[0, alpha(LOOK.shadow, 0.5)], [1, alpha(LOOK.shadow, 0)]]); g.fillRect(0, y0, W, H * 0.12)
}
/** a pitch in perspective from `y0` down: mown grass or a pitch of dust, with its chalk */
export function pitch(g: G, W: number, H: number, y0: number, dust = false): void {
  const a = dust ? LOOK.dustDark : LOOK.grassDark, b = dust ? LOOK.dust : LOOK.grass, c = dust ? LOOK.dustHi : LOOK.grassHi, n = 9
  for (let i = 0; i < n; i++) { const t0 = (i / n) ** 1.7, t1 = ((i + 1) / n) ** 1.7; g.fillStyle = dust ? mix(b, c, 0.25 + 0.2 * hash(i)) : mix(b, c, i % 2 ? 0.55 : 0.1); g.fillRect(-20, H * (y0 + (1 - y0) * t0), W + 40, H * (1 - y0) * (t1 - t0) + 1) }
  if (dust) for (let i = 0; i < 90; i++) { const t = hash(i) ** 1.4; g.fillStyle = alpha(i % 2 ? a : LOOK.concreteHi, 0.3); g.beginPath(); g.ellipse(W * hash(i * 3 + 1), H * (y0 + (1 - y0) * t), 2 + 5 * t, 1 + 2 * t, 0, 0, TAU); g.fill() }
  g.fillStyle = lin(g, 0, H * y0, 0, H, [[0, alpha(LOOK.night, 0.55)], [0.35, alpha(LOOK.night, 0)], [1, alpha(a, 0.55)]]); g.fillRect(-20, H * y0, W + 40, H * (1 - y0))
}
/** the far stand above a pitch: rows of small heads in the light of the masts, never a face */
export function farStand(g: G, W: number, y0: number, y1: number, now: number, still: boolean, club: string, lift = 0): void {
  g.fillStyle = lin(g, 0, y0, 0, y1, [[0, LOOK.night], [1, LOOK.concreteDark]]); g.fillRect(-20, y0, W + 40, y1 - y0)
  const rows = Math.max(2, Math.round((y1 - y0) / 22))
  for (let r = 0; r < rows; r++) for (let i = 0; i < 26; i++) {
    const k = hash(r * 57 + i * 13), x = W * (i + 0.5 * (r % 2) + 0.35 * k) / 25, y = y0 + (r + 0.6) * (y1 - y0) / rows - (still ? 0 : Math.max(0, Math.sin(now * 5 + i * 0.7 + r)) * 5 * lift)
    g.fillStyle = k < 0.42 ? club : COATS[Math.floor(k * 23) % 6]!; g.beginPath(); g.ellipse(x, y + 9, 9, 8, 0, Math.PI, 0); g.fill(); g.fillStyle = k > 0.7 ? LOOK.skinShade : LOOK.skin; g.beginPath(); g.arc(x, y - 1, 4.6, 0, TAU); g.fill()
  }
  g.fillStyle = lin(g, 0, y0, 0, y1, [[0, alpha(LOOK.night, 0.62)], [1, alpha(LOOK.night, 0.2)]]); g.fillRect(-20, y0, W + 40, y1 - y0)
}
/** a soft shadow on the ground under a thing standing at (x, y) */
export function foot(g: G, x: number, y: number, r: number, a = 0.45): void { g.fillStyle = rad(g, 0, 0, 0, 1, [[0, alpha(LOOK.shadow, a)], [1, alpha(LOOK.shadow, 0)]]); g.save(); g.translate(x, y); g.scale(r, r * 0.32); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore() }
/** a printed photograph of somebody: white border, a face, a little crooked */
export function photo(g: G, who: SpriteId, x: number, y: number, w: number, o: {rot?: number; tint?: string; lift?: number} = {}): void {
  const h = w * 1.18
  paper(g, x, y, w, h, {rot: o.rot, lift: o.lift, r: 4})
  g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.beginPath(); g.rect(-w * 0.43, -h * 0.44, w * 0.86, h * 0.76); g.clip()
  g.fillStyle = lin(g, 0, -h / 2, 0, h / 2, [[0, LOOK.sky], [1, LOOK.concreteDark]]); g.fillRect(-w / 2, -h / 2, w, h)
  sprite(g, who, 0, h * 0.42, {h: h * 0.88, tint: o.tint}); g.restore()
}
/** the moment: a ring that closes on a point; at `k` 0 it is there */
export function closing(g: G, x: number, y: number, r: number, k: number, hot: boolean, ink: Ink): void {
  g.lineWidth = r * 0.09; g.strokeStyle = alpha(LOOK.white, 0.55); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke()
  g.lineWidth = hot ? r * 0.16 : r * 0.07; g.strokeStyle = hot ? ink.accent : LOOK.paper; g.beginPath(); g.arc(x, y, r * (1 + 1.6 * Math.max(0, Math.min(1, k))), 0, TAU); g.stroke()
}
/** a fat arrow somebody drew with chalk: the way to swipe */
export function chalkArrow(g: G, x: number, y: number, r: number, angle: number, color: string): void {
  g.save(); g.translate(x, y); g.rotate(angle); g.strokeStyle = color; g.lineWidth = r * 0.26; g.lineCap = 'round'; g.lineJoin = 'round'
  shade(g, 8, 2, 0.6); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(r * 0.35, -r * 0.6); g.lineTo(r, 0); g.lineTo(r * 0.35, r * 0.6); g.stroke(); noShadow(g); g.restore()
}
/** a real shirt lying flat: body, sleeves, collar, two folds and the light on it. (x, y) is the middle of the chest */
export function shirt(g: G, x: number, y: number, w: number, color: string, o: {trim?: string; rot?: number; lift?: number; sleeves?: boolean} = {}): void {
  const s = w / 100, trim = o.trim ?? LOOK.paper
  g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.scale(s, s)
  shade(g, 10 * s + 20 * (o.lift ?? 0), 5 * s + 14 * (o.lift ?? 0), 0.5)
  const body = () => { g.beginPath(); g.moveTo(-16, -46); g.quadraticCurveTo(0, -36, 16, -46); g.lineTo(30, -41); g.quadraticCurveTo(40, -37, 50, -12); g.lineTo(34, -3); g.lineTo(29, -14); g.quadraticCurveTo(27, 20, 30, 52); g.quadraticCurveTo(0, 57, -30, 52); g.quadraticCurveTo(-27, 20, -29, -14); g.lineTo(-34, -3); g.lineTo(-50, -12); g.quadraticCurveTo(-40, -37, -30, -41); g.closePath() }
  body(); g.fillStyle = color; g.fill(); noShadow(g); g.save(); body(); g.clip()
  g.fillStyle = lin(g, -40, -40, 44, 50, [[0, alpha(LOOK.white, 0.2)], [0.45, alpha(LOOK.white, 0)], [1, alpha(LOOK.shadow, 0.4)]]); g.fillRect(-60, -60, 120, 130)
  g.strokeStyle = alpha(LOOK.shadow, 0.24); g.lineWidth = 3; for (const [a, b, c] of [[-20, 8, 26], [12, -4, 18], [20, 22, 40]] as const) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 6, (b + c) / 2, a - 3, c + 14); g.stroke() }
  texture(g, '/life/town/tex/fabric/knit.webp', -50, -50, 100, 110, 0.35, 'soft-light')
  g.strokeStyle = trim; g.lineWidth = 4; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(m * 49, -10.5); g.lineTo(m * 34, -2); g.stroke() } g.restore()
  g.strokeStyle = trim; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-16, -45); g.quadraticCurveTo(0, -31, 16, -45); g.stroke(); g.restore()
}
/** hand-written lines on a sheet: strokes, no letters */
export function scribble(g: G, x: number, y: number, w: number, lines: number, gap: number, color: string, seed = 1): void {
  g.strokeStyle = color; g.lineWidth = Math.max(2, gap * 0.13); g.lineCap = 'round'
  for (let l = 0; l < lines; l++) { const end = w * (l === lines - 1 ? 0.55 : 0.82 + 0.18 * hash(seed + l)); g.beginPath(); for (let k = 0; k <= 40; k++) { const px = x + end * k / 40, py = y + l * gap + Math.sin(k * 2.3 + seed + l) * gap * 0.16 * hash(k + l * 7 + seed); if (k && hash(k * 3 + l * 11 + seed) < 0.86) g.lineTo(px, py); else g.moveTo(px, py) } g.stroke() }
}
/** letters on the picture, in the game's one type */
export function lettering(g: G, txt: string, x: number, y: number, size: number, color: string, max: number, o: {align?: CanvasTextAlign; rot?: number} = {}): void {
  g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.font = headFont(Math.round(size)); g.textAlign = o.align ?? 'center'; g.textBaseline = 'middle'; g.direction = fromRight(txt) ? 'rtl' : 'ltr'; g.fillStyle = color; g.fillText(txt, 0, 0, max); g.restore()
}
/** a wooden pallet or a box he may put a thing in, glowing a little when it is the way */
export function plank(g: G, x: number, y: number, w: number, h: number): void {
  shade(g, 18, 8, 0.6); for (let i = 0; i < 4; i++) { rr(g, x, y + i * h / 4, w, h / 4 - 4, 3); g.fillStyle = mix(LOOK.wood, LOOK.woodLight, 0.35 + 0.3 * hash(i + x)); g.fill() } noShadow(g)
}
/** a line to sign on and the pen that follows it: `k` is how much of the name is there */
export function paperName(g: G, W: number, H: number, o: {y: number; x0: number; x1: number; k: number; club: string; now: number; still: boolean}): void {
  const at = (q: number) => H * (o.y + Math.sin(q * 22) * 0.022 * (1 - q * 0.4)), to = o.x0 + (o.x1 - o.x0) * o.k
  g.fillStyle = o.club; g.fillRect(W * 0.12, H * 0.28, W * 0.18, H * 0.05); scribble(g, W * 0.34, H * 0.3, W * 0.38, 1, H * 0.05, LOOK.inkDark, 9); scribble(g, W * 0.14, H * 0.39, W * 0.66, 3, H * 0.04, alpha(LOOK.inkDark, 0.4), 5)
  g.lineCap = 'round'; g.strokeStyle = alpha(LOOK.inkDark, 0.5); g.lineWidth = 4; g.beginPath(); g.moveTo(W * o.x0, H * (o.y + 0.035)); g.lineTo(W * o.x1, H * (o.y + 0.035)); g.stroke()
  g.strokeStyle = LOOK.inkBlue; g.lineWidth = 10; g.beginPath(); g.moveTo(W * o.x0, at(0)); for (let x = o.x0; x <= to; x += 0.008) g.lineTo(W * x, at(x - o.x0)); if (o.k > 0) g.stroke()
  if (o.k < 1) beacon(g, W * to, at(to - o.x0), W * 0.04, o.now, LOOK.stampRed, o.still); pen(g, W * to, at(to - o.x0) + 4, H * 0.22)
}
