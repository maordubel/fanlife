/**
 * LIFE · the hood — where a bubble goes and what it looks like (rule life-speech). Pure geometry, in CSS pixels.
 *
 * A bubble stands by the head that speaks and its tail points at the mouth. It is kept inside the safe picture and never
 * over a face; the hero's hands and body cost it, so it takes them last. A voice whose mouth is not in the picture
 * docks to the edge it comes from.
 */
import type {Voice} from './speech'

/** a mouth on the glass and the size of its head */
export type Mouth = {x: number; y: number; r: number}
export type Rect = {x: number; y: number; w: number; h: number}
export type Slot = 'top' | 'top-l' | 'top-r' | 'left' | 'right' | 'under' | 'dock-l' | 'dock-r'
export type Placed = {x: number; y: number; slot: Slot; tail: {x: number; y: number; ang: number; len: number}}
export type Safe = {t: number; b: number; l: number; r: number}

const hit = (a: Rect, b: Rect, pad = 0): number => { const w = Math.min(a.x + a.w + pad, b.x + b.w) - Math.max(a.x - pad, b.x), h = Math.min(a.y + a.h + pad, b.y + b.h) - Math.max(a.y - pad, b.y); return w > 0 && h > 0 ? w * h : 0 }
/** the head itself: hair to chin round the mouth */
export const headRect = (m: Mouth): Rect => ({x: m.x - m.r * 1.05, y: m.y - m.r * 1.5, w: m.r * 2.1, h: m.r * 2.1})
/** chest and hands under it */
export const bodyRect = (m: Mouth): Rect => ({x: m.x - m.r * 2, y: m.y + m.r * 0.6, w: m.r * 4, h: m.r * 5})

export const inPicture = (m: Mouth | null, view: {w: number; h: number}, safe: Safe): m is Mouth =>
  !!m && m.r > 5 && m.x > safe.l - m.r && m.x < view.w - safe.r + m.r && m.y > safe.t + 24 && m.y < view.h - safe.b

/** the edge a voice with no mouth in the picture comes from */
export const dockSide = (m: Mouth | null, view: {w: number}, hero: boolean): 'dock-l' | 'dock-r' => m ? (m.x < view.w / 2 ? 'dock-l' : 'dock-r') : hero ? 'dock-r' : 'dock-l'

export function place(o: {mouth: Mouth | null; size: {w: number; h: number}; view: {w: number; h: number}; safe: Safe; heads: readonly Mouth[]; bodies?: readonly Mouth[]; taken?: readonly Rect[]; last?: Slot | null; /** where this very line stands on its edge already: it stays there while it is said */ was?: number | null; hero?: boolean; /** clear air between the head and the bubble (a thought floats higher) */ gap?: number}): Placed {
  const {size: s, view, safe} = o, clampX = (x: number) => Math.max(safe.l, Math.min(view.w - safe.r - s.w, x)), clampY = (y: number) => Math.max(safe.t, Math.min(view.h - safe.b - s.h, y))
  if (inPicture(o.mouth, view, safe)) {
    const m = o.mouth, gap = o.gap ?? 16
    const at: Record<Exclude<Slot, 'dock-l' | 'dock-r'>, [number, number]> = {
      'top': [m.x - s.w / 2, m.y - m.r * 1.55 - gap - s.h], 'top-l': [m.x - s.w * 0.86, m.y - m.r * 1.55 - gap - s.h], 'top-r': [m.x - s.w * 0.14, m.y - m.r * 1.55 - gap - s.h],
      'left': [m.x - m.r * 1.2 - gap - s.w, m.y - s.h * 0.72], 'right': [m.x + m.r * 1.2 + gap, m.y - s.h * 0.72],
      // the last resort beside a second face: at his chest, the tail going up
      'under': [m.x - s.w / 2, m.y + m.r * 1.5 + gap]}
    let best: {slot: Slot; x: number; y: number; cost: number} | null = null
    // a voice talked over is lifted above the bubble that took its place, never thrown to the edge of the picture
    const tries: [Slot, number, number][] = [...(Object.entries(at) as [Slot, [number, number]][]).map(([k, [x, y]]): [Slot, number, number] => [k, x, y]), ...(o.taken ?? []).flatMap((q): [Slot, number, number][] => [['top', m.x - s.w / 2, q.y - s.h - 10], ['top', m.x - s.w / 2, q.y + q.h + 10]])]
    for (const [slot, x0, y0] of tries) {
      const x = clampX(x0), y = clampY(y0), box = {x, y, w: s.w, h: s.h}
      // never over a face, never over another bubble
      if (o.heads.some(q => hit(box, headRect(q), 4) > 0) || (o.taken ?? []).some(q => hit(box, q, 6) > 0)) continue
      const cost = Math.hypot(x - x0, y - y0) + (o.bodies ?? []).reduce((a, q) => a + hit(box, bodyRect(q)) / 40, 0) + (slot === o.last ? -46 : 0) + (slot === 'top' ? 0 : slot === 'under' ? 40 : 6) + Math.max(0, m.y - m.r * 1.55 - gap - s.h - y) * 0.4
      if (!best || cost < best.cost) best = {slot, x, y, cost}
    }
    if (best) {
      const side = best.slot === 'left' || best.slot === 'right', inset = Math.min(26, s.w / 3)
      const fx = side ? (best.slot === 'left' ? best.x + s.w - 3 : best.x + 3) : Math.max(best.x + inset, Math.min(best.x + s.w - inset, m.x)), fy = side ? Math.max(best.y + 16, Math.min(best.y + s.h - 16, m.y)) : best.slot === 'under' ? best.y + 3 : best.y + s.h - 3
      // the tail stops short of the skin: at the hair from above, at the cheek from the side
      const dx = m.x - fx, dy = m.y - fy, d = Math.hypot(dx, dy) || 1, len = Math.max(12, Math.min(84, d - m.r * (side || best.slot === 'under' ? 1.05 : 1.45)))
      return {x: best.x, y: best.y, slot: best.slot, tail: {x: fx - best.x, y: fy - best.y, ang: Math.atan2(dy, dx) - Math.PI / 2, len}}
    }
  }
  const slot = dockSide(o.mouth, view, !!o.hero), x = slot === 'dock-l' ? safe.l : view.w - safe.r - s.w
  // (a line that is being read does not move: the lens settled on the boy, and his father's words went from the top of the picture to its foot in the middle of them, 31.12.2026)
  if (typeof o.was === 'number' && o.last === slot) { const y0 = clampY(o.was), box = {x, y: y0, w: s.w, h: s.h}
    if (!o.heads.some(q => hit(box, headRect(q), 4) > 0) && !(o.taken ?? []).some(q => hit(box, q, 6) > 0)) return {x, y: y0, slot, tail: {x: slot === 'dock-l' ? 4 : s.w - 4, y: s.h / 2, ang: slot === 'dock-l' ? Math.PI / 2 : -Math.PI / 2, len: 0}} }
  let y = clampY(o.mouth && o.mouth.y > safe.t ? o.mouth.y - s.h / 2 : view.h - safe.b - s.h)
  // a docked voice moves up its edge until it covers no face and no other bubble
  for (let k = 0; k < 24; k++) { const box = {x, y, w: s.w, h: s.h}; if (!o.heads.some(q => hit(box, headRect(q), 4) > 0) && !(o.taken ?? []).some(q => hit(box, q, 6) > 0)) break; y -= 22; if (y < safe.t) { y = clampY(view.h - safe.b - s.h); break } }
  return {x, y, slot, tail: {x: slot === 'dock-l' ? 4 : s.w - 4, y: s.h / 2, ang: slot === 'dock-l' ? Math.PI / 2 : -Math.PI / 2, len: 0}}
}

/* ───────────── the shapes ───────────── */
const n1 = (v: number) => Math.round(v * 10) / 10
/** a small steady noise, so a shape is drawn by a hand and never the same twice in a row */
const noise = (i: number, seed: number) => { const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v) }

/** the outline of a bubble of this voice, around a box of w × h (it may swell a few pixels past it) */
export function balloon(v: Voice, w: number, h: number, seed = 1): string {
  if (v === 'shout') {
    // a burst: a ring of points, long and short, each its own length
    const n = Math.max(14, Math.round((w + h) / 17)), out: string[] = []
    for (let i = 0; i < n * 2; i++) {
      const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 3.4) + Math.pow(Math.abs(s), 3.4), -1 / 3.4)
      const up = i % 2 ? 1 : 6 + noise(i, seed) * 8
      out.push(`${i ? 'L' : 'M'}${n1(w / 2 + c * k * (w / 2 + up))} ${n1(h / 2 + s * k * (h / 2 + up))}`)
    }
    return out.join('') + 'Z'
  }
  if (v === 'thought') {
    // a cloud: round bumps all the way along the box
    const pts: [number, number][] = [], step = 25, along = (x0: number, y0: number, x1: number, y1: number) => { const d = Math.hypot(x1 - x0, y1 - y0), k = Math.max(2, Math.round(d / step)); for (let i = 0; i < k; i++) pts.push([x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k]) }
    const c = 9; along(c, 1, w - c, 1); along(w - 1, c, w - 1, h - c); along(w - c, h - 1, c, h - 1); along(1, h - c, 1, c)
    return pts.map(([x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]!, r = n1(Math.hypot(nx - x, ny - y) * (0.54 + noise(i, seed) * 0.08)); return `${i ? '' : `M${n1(x)} ${n1(y)}`}A${r} ${r} 0 0 1 ${n1(nx)} ${n1(ny)}` }).join('') + 'Z'
  }
  if (v === 'radio') { const k = 11; return `M${k} 0H${n1(w - k)}L${n1(w)} ${k}V${n1(h - k)}L${n1(w - k)} ${n1(h)}H${k}L0 ${n1(h - k)}V${k}Z` }
  if (v === 'phone') { const r = 9; return `M${r} 0H${n1(w - r)}Q${n1(w)} 0 ${n1(w)} ${r}V${n1(h - r)}Q${n1(w)} ${n1(h)} ${n1(w - r)} ${n1(h)}H${r}Q0 ${n1(h)} 0 ${n1(h - r)}V${r}Q0 0 ${r} 0Z` }
  // talk and whisper: a full round balloon, its long sides swelling a little
  const r = Math.min(h / 2, 24), sw = Math.min(4, w / 60), sy = 2.5
  return `M${n1(r)} 0Q${n1(w / 2)} ${n1(-sw)} ${n1(w - r)} 0C${n1(w - r * .32)} 0 ${n1(w)} ${n1(r * .32)} ${n1(w)} ${n1(r)}Q${n1(w + sy)} ${n1(h / 2)} ${n1(w)} ${n1(h - r)}C${n1(w)} ${n1(h - r * .32)} ${n1(w - r * .32)} ${n1(h)} ${n1(w - r)} ${n1(h)}Q${n1(w / 2)} ${n1(h + sw)} ${n1(r)} ${n1(h)}C${n1(r * .32)} ${n1(h)} 0 ${n1(h - r * .32)} 0 ${n1(h - r)}Q${n1(-sy)} ${n1(h / 2)} 0 ${n1(r)}C0 ${n1(r * .32)} ${n1(r * .32)} 0 ${n1(r)} 0Z`
}
/** a tail 100 long, pointing down from 0,0 (the picture scales it to the length it needs) */
export const TAIL: Readonly<Record<Exclude<Voice, 'chant' | 'aside' | 'thought'>, string>> = {
  talk: 'M-13 -8C-10 30 -2 74 3 100C6 70 10 32 13 -8', whisper: 'M-8 -8C-6 30 -1 74 2 100C4 70 6 32 8 -8', shout: 'M-16 -10L4 100L15 -10',
  radio: 'M-9 -8L-9 34L6 40L-3 100L13 28L0 24L9 -8', phone: 'M-9 -8L-9 34L6 40L-3 100L13 28L0 24L9 -8',
}
