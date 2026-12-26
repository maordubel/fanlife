/**
 * LIFE · the hood — BROWN, WITH A RUBBER BAND (packet-open, `envelope`): twenty-one years under a loose board. The act of
 * the sticker packet, only there is no sticker: a brown envelope, a band that has gone to crumbs, notes no till takes any
 * more, and a page in a child's hand: names, and a sum beside each. The last line is why it was all taken.
 *
 *   PLAY   roll the band off to the side, slowly. Lift the flap along its edge, slowly. Draw out what is inside. Unfold it.
 *   ENDS   whole; torn (the band snapped, or the flap went); his friend's hands did it because his own did not.
 *          (`act:packet-open:envelope`) The last page cannot be hurried by anybody.
 */
import type {ActCue, Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {paintedWord} from '../variant-words'
import {lettering, place, scribble} from './ground'
import {apart, clamp, ease, flags, fresh, holds, reach, thumb, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, grain, hash, lin, mix, noShadow, paper, rad, rr, shade, TAU, texture, vignette, type G} from './paint'

type Out = 'whole' | 'torn' | 'his'
type Phase = 'band' | 'flap' | 'draw' | 'fold' | 'read'
export type OldEnvelope = Played<'packet-open', 'envelope', Out> & {phase: Phase; pt: number; k: number; from: {p: Pt; t: number; k: number} | null; last: Pt; lastT: number; hurt: number; tears: number[]; mate: boolean}
/** each thing his finger does: where it starts, where it ends, and how fast is too fast (picture widths a second) */
export const OLD = {
  band: {a: {x: 0.5, y: 0.52}, b: {x: 0.9, y: 0.52}, fast: 1.15}, flap: {a: {x: 0.16, y: 0.33}, b: {x: 0.84, y: 0.33}, fast: 1.25},
  draw: {a: {x: 0.5, y: 0.42}, b: {x: 0.5, y: 0.14}, fast: 9}, fold: {a: {x: 0.5, y: 0.36}, b: {x: 0.5, y: 0.72}, fast: 9}, mateS: 13, readS: 7,
} as const
const NEXT: Record<Phase, Phase> = {band: 'flap', flap: 'draw', draw: 'fold', fold: 'read', read: 'read'}

function onward(s: OldEnvelope): ActCue[] {
  const was = s.phase; s.phase = NEXT[was]; s.pt = 0; s.k = 0; s.from = null
  if (s.phase !== 'read') bark(s, s.phase); else s.out = s.mate ? 'his' : s.hurt ? 'torn' : 'whole'
  return was === 'band' ? ['flick'] : was === 'flap' ? ['page', 'reveal'] : was === 'draw' ? ['coins', 'page'] : ['page']
}
/** the paper is older than the friendship: a quick finger costs something, and it cannot be put back */
function hurry(s: OldEnvelope, ph: 'band' | 'flap'): ActCue[] {
  s.hurt++; bark(s, ph === 'band' ? 'snap' : 'tear')
  if (ph === 'band') return ['knife', 'bounce', ...onward(s).filter(e => e !== 'flick')]
  s.tears.push(s.k); return ['knife', 'bounce']
}

registerVariant<OldEnvelope>({
  id: 'packet-open', v: 'envelope',
  start: o => ({...fresh('packet-open', 'envelope', o.level), phase: 'band', pt: 0, k: 0, from: null, last: {x: 0, y: 0}, lastT: 0, hurt: 0, tears: [], mate: false}),
  step: (s, dt) => {
    s.t += dt; s.pt += dt
    if (s.phase === 'read') {
      if (s.pt - dt < 2.2 && s.pt >= 2.2) { bark(s, 'read'); return ['letter'] }
      if (s.pt >= OLD.readS) { s.done = true; s.endT = s.t }
      return []
    }
    // his hands do not move: the friend beside him takes over, thing by thing, to the end
    if (!s.mate && s.pt >= OLD.mateS && !s.from) { s.mate = true; bark(s, 'mate') }
    if (s.mate) { s.k = Math.min(1, s.k + dt / 1.5); if (s.k >= 1) return onward(s) }
    return []
  },
  input: (s, i) => {
    if (s.phase === 'read' || s.mate) return []
    const w = OLD[s.phase], dx = w.b.x - w.a.x, dy = (w.b.y - w.a.y) * 1.25, len = Math.hypot(dx, dy)
    if (i.k === 'down') { const at = {x: w.a.x + dx * s.k, y: w.a.y + (w.b.y - w.a.y) * s.k}; if (Math.min(apart(i.p, at), apart(i.p, w.a)) > 0.26) return []; s.from = {p: {...i.p}, t: i.t, k: s.k}; s.last = {...i.p}; s.lastT = i.t; return ['tick'] }
    if (!s.from) return []
    const go = ((i.p.x - s.from.p.x) * dx + (i.p.y - s.from.p.y) * 1.25 * dy) / (len * len), dt = (i.t - s.lastT) / 1000, v = dt > 0.004 ? apart(i.p, s.last) / dt : 0
    if (dt > 0.004) { s.last = {...i.p}; s.lastT = i.t }
    const was = Math.floor(s.k * 6); s.k = clamp(Math.max(s.k, s.from.k + go))
    if ((s.phase === 'band' || s.phase === 'flap') && v > w.fast && s.k < 0.92 && s.k > s.from.k + 0.04) { const ph = s.phase, ev = hurry(s, ph); if (ph === 'flap') s.from = null; return ev }
    if (s.k >= 0.97) return onward(s)
    if (i.k === 'up') s.from = null
    return Math.floor(s.k * 6) !== was ? [s.phase === 'band' ? 'click' : 'brush'] : []
  },
  tap: s => { if (s.phase === 'read' || s.mate) return []; s.k += 0.5; return s.k >= 0.97 ? onward(s) : [s.phase === 'band' ? 'click' : 'brush'] },
  cancel: s => { s.from = null },
  keys: [{id: 'open', keys: [' ', 'Enter', 'ArrowRight']}],
  press: (s, _id, on) => { if (!on || s.phase === 'read' || s.mate) return []; s.k += 0.34; return s.k >= 0.97 ? onward(s) : [s.phase === 'band' ? 'click' : 'brush'] },
  demo: () => [{at: 0.4, dur: 1.9, pts: [OLD.band.a, {x: 0.68, y: 0.525}, OLD.band.b]}],
  cue: s => (s.phase === 'read' || s.mate ? {k: ''} : {k: s.phase, value: s.k, hot: s.from !== null}),
  words: s => ({goal: 'story.act.packet-open.envelope.do', hint: `story.act.packet-open.envelope.hint${s.phase === 'band' || s.phase === 'flap' ? '' : '.in'}`}),
  result: s => ({grade: s.out === 'whole' ? 'clean' : 'part', flags: flags('packet-open', 'envelope', s.out ?? 'his'), keep: null}),
  tier: s => (s.out === 'torn' ? 'scrappy' : 'missed'),
  meter: s => (['band', 'flap', 'draw', 'fold', 'read'].indexOf(s.phase) + (s.phase === 'read' ? 0 : s.k)) / 4,
  stat: s => ({n: String(s.hurt)}),
  draw: (g, W, H, s, _ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, ph = s.phase, past = (p: Phase) => ['band', 'flap', 'draw', 'fold', 'read'].indexOf(ph) > ['band', 'flap', 'draw', 'fold', 'read'].indexOf(p)
    place(g, W, H, fx, 0.45, LOOK.room)
    // the first light through a roof with a hole in it: pink, over dust, over old boards
    g.fillStyle = lin(g, 0, 0, W * 0.4, H, [[0, alpha(LOOK.copperHi, 0.5)], [0.5, alpha(LOOK.wool, 0.25)], [1, alpha(LOOK.night, 0.6)]]); g.fillRect(0, 0, W, H)
    g.save(); g.globalCompositeOperation = 'screen'; for (const [a, b, c] of [[0.1, 0.3, 0.2], [0.5, 0.86, 0.13], [0.78, 1.1, 0.16]] as const) { g.fillStyle = lin(g, 0, 0, 0, H, [[0, alpha(LOOK.skinHi, 0.4)], [1, alpha(LOOK.skinHi, 0)]]); g.beginPath(); g.moveTo(X(a), 0); g.lineTo(X(a + c * 0.6), 0); g.lineTo(X(b + c), H); g.lineTo(X(b), H); g.fill() } g.restore()
    for (let i = 0; i < 40; i++) { const y = (hash(i * 3) - (still ? 0 : now * 0.012 * (1 + hash(i)))) % 1, x = hash(i * 7) + (still ? 0 : Math.sin(now * 0.3 + i) * 0.02); g.fillStyle = alpha(LOOK.skinHi, 0.25 + 0.4 * hash(i)); g.beginPath(); g.arc(X(x), Y(y < 0 ? y + 1 : y), (1.4 + 2.2 * hash(i * 5)) * u, 0, TAU); g.fill() }
    const lift = ph === 'fold' || ph === 'read' ? ease(clamp(s.pt / 0.6) + (ph === 'read' ? 1 : 0)) : 0, ey = Y(0.52) + lift * Y(0.42), shiver = s.from && !still && (ph === 'band' || ph === 'flap') ? Math.sin(now * 31) * 1.2 * u : 0
    // his friend is beside him: a hand on the other end of it
    // what is inside, on its way out of the mouth
    if (ph === 'draw') { const up = s.k * Y(0.27); notes(g, X(0.5), ey - Y(0.15) - up * 0.8, u); paper(g, X(0.52), ey - Y(0.12) - up, X(0.5), Y(0.2), {rot: 0.02, color: LOOK.paperShade}) }
    holds(g, 'pinch', X(0.86), ey + Y(0.13), Y(0.42), -0.95, () => envelope(g, X(0.5) + shiver, ey, X(0.74), Y(0.4), u, ph === 'band' ? 0 : ph === 'flap' ? s.k : 1, s.tears), {sleeve: LOOK.coat4})
    if (!past('band')) band(g, X(0.5) + shiver, ey, X(0.74), Y(0.4), u, s.k, still ? 0 : now); else if (s.hurt && s.pt < 1 && ph === 'flap' && !still) for (let i = 0; i < 7; i++) { g.strokeStyle = alpha(LOOK.enamel, 1 - s.pt); g.lineWidth = 7 * u; g.beginPath(); const x = X(0.5 + (hash(i) - 0.5) * 1.1 * s.pt + (hash(i * 3) - 0.5) * 0.3), y = ey + (hash(i * 5) - 0.5) * 120 * u + s.pt * s.pt * 260 * u; g.arc(x, y, 15 * u, i, i + 2); g.stroke() }
    if (ph === 'fold' || ph === 'read') { const open = ph === 'read' ? 1 : s.k; notes(g, X(0.24), Y(0.9), u); /* a letter is held to be read: it hung in the light by itself (26.12.2026) */ holds(g, 'pinch', X(0.85), Y(0.1 + (0.3 + 0.3 * ease(open)) * 0.84), Y(0.36), -0.95, () => page(g, W, H, u, open, ph === 'read' ? s.pt : 0), {sleeve: LOOK.coat4}) }
    if (ph !== 'read' && !s.mate) {
      const w = OLD[ph], px = X(w.a.x + (w.b.x - w.a.x) * s.k), py = Y(w.a.y + (w.b.y - w.a.y) * s.k)
      if (s.from) thumb(g, px + shiver, py + 24 * u, 92 * u, ph === 'band' ? -0.95 : -0.7); else { beacon(g, px, py, 40 * u, now, LOOK.white, still); const a = Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x), q = still ? 0.5 : (now * 0.6) % 1; g.strokeStyle = alpha(LOOK.white, 0.8 * (1 - q)); g.lineWidth = 8 * u; g.lineCap = 'round'; g.save(); g.translate(px, py); g.rotate(a); const d = (66 + 80 * q) * u; g.beginPath(); g.moveTo(d - 18 * u, -20 * u); g.lineTo(d, 0); g.lineTo(d - 18 * u, 20 * u); g.stroke(); g.restore() }
    }
    if (s.mate && ph !== 'read') { const w = OLD[ph]; reach(g, 'palm', X(w.a.x + (w.b.x - w.a.x) * s.k) + 40 * u, Y(w.a.y + (w.b.y - w.a.y) * s.k) + 60 * u, Y(0.4), -0.9, {sleeve: LOOK.coat4}) }
    vignette(g, W, H, 0.42); grain(g, W, H, 0.03)
  },
})
const kraft = (): string => mix(LOOK.brass, LOOK.paperShade, 0.42)
function envelope(g: G, x: number, y: number, w: number, h: number, u: number, open: number, tears: readonly number[]): void {
  const c = kraft(); g.save(); g.translate(x, y); g.rotate(-0.02)
  // the flap goes over as it is lifted: behind the envelope once it is open
  const flap = (up: number, col: string | CanvasGradient) => { const t = h * 0.26 * up; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(-w * 0.34, -h / 2 + t); g.lineTo(w * 0.34, -h / 2 + t); g.lineTo(w / 2, -h / 2); g.closePath(); g.fillStyle = col; g.fill() }
  if (open >= 1) { shade(g, 12 * u, 4 * u, 0.4); flap(-0.9, mix(c, LOOK.shadow, 0.28)); noShadow(g) }
  shade(g, 34 * u, 20 * u, 0.6); rr(g, -w / 2, -h / 2, w, h, 6 * u); g.fillStyle = lin(g, -w / 2, -h / 2, w / 2, h / 2, [[0, mix(c, LOOK.white, 0.14)], [0.5, c], [1, mix(c, LOOK.shadow, 0.28)]]); g.fill(); noShadow(g); g.save(); g.clip(); texture(g, '/life/rush/tex/concrete-albedo.webp', -w / 2, -h / 2, w, h, 0.6, 'soft-light')
  // twenty-one years: a ring of damp, the fold it was pushed under the board with
  g.strokeStyle = alpha(LOOK.woodDark, 0.25); g.lineWidth = 9 * u; g.beginPath(); g.arc(w * 0.26, h * 0.22, 62 * u, 0.4, 5.6); g.stroke(); g.lineWidth = 3 * u; g.strokeStyle = alpha(LOOK.shadow, 0.3); g.beginPath(); g.moveTo(-w * 0.5, h * 0.12); g.lineTo(w * 0.5, h * 0.08); g.moveTo(-w * 0.18, -h * 0.5); g.lineTo(-w * 0.2, h * 0.5); g.stroke(); g.fillStyle = alpha(LOOK.woodDark, 0.18); for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((hash(i) - 0.5) * w, (hash(i * 3) - 0.5) * h, 9 * u * hash(i * 5), 0, TAU); g.fill() } g.restore()
  if (open >= 1) { g.fillStyle = LOOK.shadow; g.beginPath(); g.ellipse(0, -h / 2 + 3 * u, w * 0.47, 12 * u, 0, 0, TAU); g.fill() }
  else {
    shade(g, 12 * u, 7 * u, 0.45); flap(1, lin2(g, h, c)); noShadow(g)
    // lifted from the left, and still glued to the right of his finger
    if (open > 0) { const q = -w / 2 + w * open; g.fillStyle = mix(c, LOOK.white, 0.3); g.beginPath(); g.moveTo(-w / 2, -h / 2 + 2); g.lineTo(q, -h / 2 + h * 0.25); g.lineTo(q - w * 0.06, -h / 2 - h * 0.09); g.lineTo(-w / 2 + 6 * u, -h / 2 - h * 0.05); g.closePath(); g.fill(); g.strokeStyle = alpha(LOOK.shadow, 0.4); g.lineWidth = 3 * u; g.stroke() }
    for (let i = 0; i < 24; i++) if (i / 24 > open) { g.fillStyle = alpha(LOOK.brassHi, 0.6); g.fillRect(-w * 0.32 + i * w * 0.027, -h / 2 + h * 0.255, 6 * u, 3 * u) }
  }
  for (const t of tears) { const q = -w / 2 + w * t; g.fillStyle = LOOK.paper; g.beginPath(); g.moveTo(q - 24 * u, -h * 0.27); g.lineTo(q - 5 * u, -h * 0.19); g.lineTo(q + 6 * u, -h * 0.11); g.lineTo(q + 14 * u, -h * 0.2); g.lineTo(q + 30 * u, -h * 0.26); g.fill(); g.strokeStyle = alpha(LOOK.shadow, 0.5); g.lineWidth = 2.5 * u; g.stroke() }
  g.restore()
}
const lin2 = (g: G, h: number, c: string): CanvasGradient => lin(g, 0, -h / 2, 0, -h * 0.24, [[0, mix(c, LOOK.white, 0.2)], [1, mix(c, LOOK.shadow, 0.12)]])
/** the rubber band: flat, cracked, holding on by habit. `k` of the way to the side */
function band(g: G, x: number, y: number, w: number, h: number, u: number, k: number, now: number): void {
  const bx = x + k * w * 0.52, bow = Math.sin(k * Math.PI) * 60 * u, q = Math.sin(now * 2) * u; g.lineCap = 'butt'
  const path = () => { g.beginPath(); g.moveTo(bx - bow * 0.2, y - h * 0.53); g.quadraticCurveTo(bx + bow + q, y, bx - bow * 0.2, y + h * 0.53) }
  shade(g, 9 * u, 5 * u, 0.6); path(); g.strokeStyle = LOOK.enamel; g.lineWidth = 19 * u; g.stroke(); noShadow(g); path(); g.strokeStyle = alpha(LOOK.enamelHi, 0.8); g.lineWidth = 6 * u; g.stroke(); path(); g.strokeStyle = alpha(LOOK.shadow, 0.45); g.lineWidth = 19 * u; g.setLineDash([2.5, 17]); g.stroke(); g.setLineDash([])
}
/** notes no till takes any more: no year, no face, only old paper with a number of lines on it */
function notes(g: G, x: number, y: number, u: number): void {
  for (let i = 0; i < 5; i++) { g.save(); g.translate(x + (hash(i) - 0.5) * 34 * u, y + i * 5 * u); g.rotate((hash(i * 3) - 0.5) * 0.3); shade(g, 8 * u, 5 * u, 0.45); g.fillStyle = [LOOK.feltLit, LOOK.coat6, LOOK.clothLit][i % 3]!; g.fillRect(-120 * u, -54 * u, 240 * u, 108 * u); noShadow(g); g.fillStyle = alpha(LOOK.paper, 0.72); g.fillRect(-120 * u, -54 * u, 240 * u, 108 * u); g.strokeStyle = alpha([LOOK.felt, LOOK.coat4, LOOK.inkBlue][i % 3]!, 0.65); g.lineWidth = 4 * u; g.strokeRect(-109 * u, -44 * u, 218 * u, 88 * u); for (let r = 0; r < 4; r++) { g.lineWidth = 2 * u; g.beginPath(); g.ellipse(0, 0, (22 + r * 11) * u, (16 + r * 7) * u, 0, 0, TAU); g.stroke() } g.restore() }
}
/** the page: it unfolds downward; names nobody can read any more and a sum by each, and the last line, which he can */
function page(g: G, W: number, H: number, u: number, k: number, read: number): void {
  const w = W * 0.72, top = H * 0.1, half = H * 0.3, x = W * 0.5, low = half * ease(k), h = half + low; paper(g, x, top + h / 2, w, h, {rot: 0, color: LOOK.paper, lift: 0.5})
  g.save(); g.beginPath(); g.rect(x - w / 2, top, w, h); g.clip(); g.strokeStyle = alpha(LOOK.inkBlue, 0.2); g.lineWidth = 2; for (let i = 1; i < 14; i++) { g.beginPath(); g.moveTo(x - w / 2, top + i * H * 0.042); g.lineTo(x + w / 2, top + i * H * 0.042); g.stroke() } g.strokeStyle = alpha(LOOK.stampRed, 0.35); g.beginPath(); g.moveTo(x - w * 0.38, top); g.lineTo(x - w * 0.38, top + h); g.stroke()
  for (let i = 0; i < 8; i++) { const y = top + (i + 1) * H * 0.042 - 8 * u; scribble(g, x - w * 0.33, y, w * (0.2 + 0.2 * hash(i * 7)), 1, 28 * u, LOOK.inkBlue, i + 2); g.fillStyle = LOOK.inkBlue; for (let q = 0; q < 2 + (i % 2); q++) { g.strokeStyle = LOOK.inkBlue; g.lineWidth = 4 * u; g.beginPath(); g.arc(x + w * 0.3 + q * 19 * u, y - 4 * u, 6.5 * u, hash(i + q) * 3, hash(i + q) * 3 + 4.6); g.stroke() } }
  if (k < 1) { g.fillStyle = lin(g, 0, top + half - 30 * u, 0, top + h, [[0, alpha(LOOK.shadow, 0)], [0.3, alpha(LOOK.shadow, 0.35 * (1 - k))], [1, alpha(LOOK.shadow, 0.1)]]); g.fillRect(x - w / 2, top + half - 30 * u, w, low + 40 * u) }
  g.strokeStyle = alpha(LOOK.shadow, 0.22); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x - w / 2, top + half); g.lineTo(x + w / 2, top + half); g.moveTo(x, top); g.lineTo(x, top + h); g.stroke()
  // written later than the names, and pressed harder
  const a = ease((read - 1.4) / 1), y = top + H * 0.505; if (k >= 1) { g.strokeStyle = alpha(LOOK.inkBlue, 0.75); g.lineWidth = 4 * u; g.beginPath(); g.moveTo(x - w * 0.4, top + H * 0.42); g.lineTo(x + w * 0.4, top + H * 0.42); g.stroke(); g.fillStyle = rad(g, x, y, 0, w * 0.6, [[0, alpha(LOOK.glowSoft, 0.45 * a)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(x - w / 2, top, w, h); lettering(g, paintedWord('story.act.packet-open.envelope.w.last'), x, y, 46 * u, alpha(LOOK.inkBlue, 0.12 + 0.88 * a), w * 0.86, {rot: -0.015}) }
  g.restore()
}
