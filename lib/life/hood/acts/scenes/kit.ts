/**
 * LIFE · the hood — WHAT THE SCENES OF THE SCRIPT SHARE (`variants.ts`): the small rules every variant plays by (an end
 * is an answer first and closes only after its picture was seen) and the few things several of them draw: a hand that
 * reaches in, a thumb on a thing, a strip of paper with something said on it. Colours from the look file only.
 */
import type {ActResult, Pt} from '../acts'
import type {VariantState} from '../registry'
import {lettering, scribble} from './ground'
import {LOOK} from './look'
import {alpha, disc, lin, mix, noShadow, paper, rad, rr, shade, TAU, type G} from './paint'
import {gripped, sprite, type GripId, type SpriteOpt} from './sprites'

/** a variant's state: how it ended (null: still his), and when; the act closes a breath later, so the end is seen */
export type Played<A extends string, V extends string, O extends string> = VariantState & {act: A; v: V; lv: number; out: O | null; endT: number}
export const fresh = <A extends string, V extends string>(act: A, v: V, lv = 0) => ({extra: true as const, act, v, lv: Math.max(0, Math.min(2, Math.floor(lv))), t: 0, done: false, out: null, endT: 0})
export function end<O extends string>(s: {out: O | null; endT: number; t: number}, out: O): void { if (s.out === null) { s.out = out; s.endT = s.t } }
/** the clock of a frame: true once the answer has been given (`breath` seconds of its picture, then it is over) */
export function over(s: {t: number; done: boolean; out: string | null; endT: number}, dt: number, breath: number): boolean {
  s.t += dt
  if (s.out === null) return false
  if (s.t - s.endT >= breath) s.done = true
  return true
}
/** how far into its last picture it is, 0..1 (a still picture under reduced motion) */
export const outro = (s: {t: number; out: string | null; endT: number}, secs: number, still = false): number => (s.out === null ? 0 : still ? 1 : Math.min(1, (s.t - s.endT) / secs))
export const flags = (act: string, v: string, out: string, more: Record<string, string | number | boolean> = {}): ActResult['flags'] => ({[`act:${act}:${v}`]: out, ...Object.fromEntries(Object.entries(more).map(([k, x]) => [`act:${act}:${v}:${k}`, x]))})

/** how far two points are on the glass, in widths of the picture (the picture is taller than it is wide) */
export const apart = (a: Pt, b: Pt, tall = 1.25): number => Math.hypot(a.x - b.x, (a.y - b.y) * tall)
export const clamp = (n: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, n))
export const ease = (k: number): number => { const q = clamp(k); return q * q * (3 - 2 * q) }
export const toward = (p: Pt, to: Pt, k: number): void => { p.x += (to.x - p.x) * k; p.y += (to.y - p.y) * k }
/** a page that is read from the right */
export const fromRight = (txt: string): boolean => /[\u0590-\u05ff]/.test(txt)

/** an open hand that reaches in: its palm on (x, y), its fingers along `a` (0: up), a sleeve from the wrist */
export function reach(g: G, id: 'palm' | 'palm-boy', x: number, y: number, h: number, a: number, o: {sleeve?: string; flip?: boolean; alpha?: number; of?: SpriteOpt['of']} = {}): void {
  g.save(); g.translate(x, y); g.rotate(a); if (o.flip) g.scale(-1, 1); g.globalAlpha *= o.alpha ?? 1
  shade(g, h * 0.05, h * 0.025, 0.5); sprite(g, id, 0, h * 0.6, {h, of: o.of}); noShadow(g)
  if (o.sleeve) cuff(g, h, o.sleeve)
  g.restore()
}
/**
 * a hand that HOLDS: `what` is drawn between the hand and the fingers that lie over it, in the scene's own coordinates.
 * The middle of its palm is on (x, y), `h` is the same hand as in `reach`, `a` turns it (a handle that stands up lies in a
 * hand that comes from the side: about ±1.1). `grip` goes round a handle, `pinch` takes something flat under the thumb.
 */
export function holds(g: G, id: GripId, x: number, y: number, h: number, a: number, what: () => void, o: {sleeve?: string; flip?: boolean} = {}): void {
  const q = h / 726, put = (on: boolean) => { g.save(); g.translate(x, y); g.rotate(a); if (o.flip) g.scale(-1, 1); if (on) shade(g, h * 0.018, h * 0.01, 0.5); else shade(g, h * 0.05, h * 0.025, 0.5); gripped(g, id, q, on); noShadow(g); if (!on && o.sleeve) cuff(g, h, o.sleeve); g.restore() }
  put(false); what(); put(true)
}
function cuff(g: G, h: number, sleeve: string): void {
  const w = h * 0.27, y0 = h * 0.29
  shade(g, h * 0.05, -h * 0.01, 0.4); /* an arm comes from off the picture: a sleeve that ended in the air was a stump (26.12.2026) */ rr(g, -w / 2, y0, w, h * 4, w * 0.16); g.fillStyle = lin(g, -w / 2, 0, w / 2, 0, [[0, mix(sleeve, LOOK.shadow, 0.35)], [0.35, mix(sleeve, LOOK.white, 0.1)], [1, mix(sleeve, LOOK.shadow, 0.5)]]); g.fill(); noShadow(g)
  g.fillStyle = alpha(LOOK.shadow, 0.28); g.fillRect(-w / 2, y0 + h * 0.05, w, h * 0.008)
}
/** the sleeve of a hand that is drawn whole with its arm: from (x, y) of the arm on, `w` wide, turned by `a`, and out of the picture */
function sleeve(g: G, x: number, y: number, w: number, a: number, color: string): void {
  g.save(); g.translate(x, y); g.rotate(a); shade(g, w * 0.16, -w * 0.04, 0.4); rr(g, -w / 2, 0, w, w * 12, w * 0.16); g.fillStyle = lin(g, -w / 2, 0, w / 2, 0, [[0, mix(color, LOOK.shadow, 0.35)], [0.35, mix(color, LOOK.white, 0.1)], [1, mix(color, LOOK.shadow, 0.5)]]); g.fill(); noShadow(g)
  g.fillStyle = alpha(LOOK.shadow, 0.28); g.fillRect(-w / 2, w * 0.2, w, w * 0.03); g.restore()
}
/** a hand photographed with its arm: the arm is cut under the sleeve's mouth, so no skin shows beside the cloth */
function armed(g: G, id: GripId, x: number, y: number, w: number, a: number): void {
  g.save(); g.beginPath(); g.rect(-2000, -2000, 4000, 2000 + y + 36); g.clip(); gripped(g, id, 1); g.restore(); noShadow(g); sleeve(g, x, y, w, a, LOOK.coat3)
}
/** his own thumb from above, its nail to us and the hand it belongs to: the tip on (x, y), as wide as `w`, turned by `a`; `flip`: the left hand's */
export function thumb(g: G, x: number, y: number, w: number, a: number, o: {flip?: boolean} = {}): void {
  g.save(); g.translate(x, y); g.rotate(a); if (o.flip) g.scale(-1, 1); shade(g, w * 0.3, w * 0.12, 0.5); gripped(g, 'thumb', w / 60); noShadow(g); g.restore()
}
/** his hand writes: the nib on (x, y); `h` is how tall the pen would stand. The pen is photographed in his fingers, and the hand lies under the line, so what comes next is still seen */
export function pen(g: G, x: number, y: number, h: number): void {
  g.save(); g.translate(x, y); g.rotate(0.42); shade(g, h * 0.05, h * 0.03, 0.5); g.scale(h / 250, h / 250); armed(g, 'write', 216, 450, 178, 0.1); g.restore()
}
/** a drum stick in his fist, its felt head on (x, y): `w` is how wide the head is, `a` turns it (0: his arm straight up from below, the stick to the left) */
export function beats(g: G, x: number, y: number, w: number, a: number, o: {flip?: boolean} = {}): void {
  g.save(); g.translate(x, y); g.rotate(a); if (o.flip) g.scale(-1, 1); shade(g, w * 0.3, w * 0.16, 0.5); g.save(); g.scale(w / 92, w / 92); armed(g, 'stick', 424, 410, 178, 0.17); g.restore()
  shade(g, w * 0.2, w * 0.1, 0.4); disc(g, 0, 0, w / 2, rad(g, -w * 0.12, -w * 0.16, w * 0.04, w * 0.56, [[0, LOOK.white], [0.6, LOOK.paper], [1, LOOK.concrete]])); noShadow(g); g.restore()
}
/** a strip of paper with something said on it; `h` is its height */
export function strip(g: G, txt: string, x: number, y: number, w: number, h: number, o: {rot?: number; color?: string; ink?: string; lift?: number; size?: number} = {}): void {
  paper(g, x, y, w, h, {rot: o.rot, color: o.color, lift: o.lift, r: 4})
  lettering(g, txt, x, y + h * 0.04, h * (o.size ?? 0.56), o.ink ?? LOOK.inkDark, w * 0.9, {rot: o.rot})
}
/** a pencil through a line, `k` of the way, from the side the page is read from */
export function struck(g: G, x: number, y: number, w: number, k: number, color: string, width: number, right = false): void {
  if (k <= 0) return
  const d = right ? -1 : 1, x0 = x - d * w / 2, n = 16
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath()
  for (let i = 0; i <= n; i++) { const q = i / n * k; g[i ? 'lineTo' : 'moveTo'](x0 + d * w * q, y + Math.sin(i * 2.1) * width * 0.55) }
  g.stroke()
}
/** a sheet that was written on by hand, and lies there */
export function letter(g: G, x: number, y: number, w: number, h: number, o: {rot?: number; lines?: number; ink?: string; color?: string; seed?: number; lift?: number} = {}): void {
  paper(g, x, y, w, h, {rot: o.rot, color: o.color, lift: o.lift}); g.save(); g.translate(x, y); g.rotate(o.rot ?? 0)
  scribble(g, -w * 0.38, -h * 0.34, w * 0.76, o.lines ?? 5, h * 0.72 / (o.lines ?? 5), o.ink ?? LOOK.inkBlue, o.seed ?? 3); g.restore()
}
/** the share of a hold, drawn round the thing that is held */
export function holding(g: G, x: number, y: number, r: number, k: number, color: string): void {
  g.lineCap = 'round'; g.lineWidth = Math.max(8, r * 0.1); g.strokeStyle = alpha(LOOK.shadow, 0.35); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke()
  if (k > 0) { g.strokeStyle = color; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k)); g.stroke() }
}
