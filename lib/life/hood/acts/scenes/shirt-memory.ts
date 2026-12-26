/**
 * LIFE · the hood — SHIRT MEMORY (Wave 4, item 12): Dad's cupboard, the rail of his shirts. He holds them all up for a
 * look, folds them back, and you find each shirt's twin: the stripes with the stripes, the sash with the sash. The cuts
 * are the kit engine's own (`lib/kit/spec.ts` PatternId: the cuts the club's shirts were drawn in), never a shirt the
 * club did not wear invented as fact: no season, no maker, no sponsor is claimed on a card.
 *
 *   LOOK   the whole rail face up for a moment.
 *   PLAY   turn two; a pair stays up, two that differ fold back. Six pairs.
 *   TAP    a tap turns the next one for you, and remembers what it has seen (no memory needed).
 *   STORY  the rail is kept whole, most of it, or some (`script:LATE:rail`), with the misses it took.
 *
 * Pure and deterministic; drawn from the card's ink, the close-up look's palette and the jersey cloth texture.
 */
import type {ActCue, ActResult, Pt} from '../acts'
import type {PatternId} from '@/lib/kit/spec'
import {bark, registerAct, type ExtraState, type Ink} from '../registry'
import {clubOf} from './ground'
import {LOOK} from './look'
import {alpha, grain, lin, mix, noShadow, rr, shade, texture, vignette, type G} from './paint'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }

/** the cuts on the rail: the kit engine's patterns that read at a glance on a small card */
export const RAIL_CUTS: readonly PatternId[] = ['solid', 'stripe-wide', 'hoop-tonal', 'sash', 'halves', 'chevron', 'quarters', 'pinstripe', 'chest-band', 'diagonal', 'twin-stripe', 'yoke-v']
export type RailCard = {cut: PatternId; /** the shirt's ground: the club's colour, or white with the colour on it */ home: boolean; up: boolean; won: boolean; seen: boolean; at: number}
export type Rail = ExtraState & {act: 'shirt-memory'; lv: number; cards: RailCard[]; open: number[]; shut: number; misses: number; streak: number}
export const RAIL = {pairs: 6, cols: 3, rows: 4, lookS: 1.6, foldS: 0.8, limitS: 50, x0: 0.2, dx: 0.3, y0: 0.24, dy: 0.2, w: 0.26, h: 0.17, cleanMisses: 5} as const

export const cardAt = (k: number): Pt => ({x: RAIL.x0 + (k % RAIL.cols) * RAIL.dx, y: RAIL.y0 + Math.floor(k / RAIL.cols) * RAIL.dy})
export const cardUnder = (p: Pt): number => { for (let k = 0; k < RAIL.pairs * 2; k++) { const c = cardAt(k); if (Math.abs(p.x - c.x) <= RAIL.w / 2 && Math.abs(p.y - c.y) <= RAIL.h / 2) return k } return -1 }
export const pairsOf = (s: Pick<Rail, 'cards'>): number => s.cards.filter(c => c.won).length / 2
const twin = (a: RailCard, b: RailCard) => a.cut === b.cut && a.home === b.home
const looking = (s: Pick<Rail, 't'>) => s.t < RAIL.lookS

function fold(s: Rail): void { for (const k of s.open) { const c = s.cards[k]!; if (!c.won) { c.up = false; c.at = s.t } } s.open = []; s.shut = 0 }

function turn(s: Rail, k: number): ActCue[] {
  if (s.done || looking(s) || k < 0) return []
  const c = s.cards[k]!
  if (c.won || c.up) return []
  if (s.open.length >= 2) fold(s)
  c.up = true; c.seen = true; c.at = s.t; s.open.push(k)
  if (s.open.length < 2) return ['page']
  const a = s.cards[s.open[0]!]!
  if (twin(a, c)) {
    a.won = c.won = true; s.open = []; s.streak++
    if (pairsOf(s) >= RAIL.pairs) { s.done = true; bark(s, s.misses <= RAIL.cleanMisses ? 'whole' : 'got-there'); return ['sticker', 'keep'] }
    bark(s, s.streak >= 2 ? 'run' : 'pair'); return ['sticker']
  }
  s.misses++; s.streak = 0; s.shut = s.t + RAIL.foldS
  if (s.misses === 3 || s.misses === 7) bark(s, 'miss')
  return ['bounce']
}

registerAct<Rail>({
  id: 'shirt-memory', px: {w: 720, h: 900},
  start: o => {
    const r = seeded(o.seed), lv = o.level ?? 0
    const pool = [...RAIL_CUTS]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j]!, pool[i]!] }
    // a harder life: two shirts of the same cut, one home and one white, so the colour matters as much as the cut
    const designs = pool.slice(0, RAIL.pairs).map((cut, i) => ({cut: lv >= 1 && i === 1 ? pool[0]! : cut, home: lv >= 1 && i <= 1 ? i === 0 : r() < 0.6}))
    const cards: RailCard[] = designs.flatMap(d => [0, 1].map(() => ({cut: d.cut, home: d.home, up: true, won: false, seen: false, at: 0})))
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cards[i], cards[j]] = [cards[j]!, cards[i]!] }
    return {extra: true, act: 'shirt-memory', t: 0, done: false, lv, cards, open: [], shut: 0, misses: 0, streak: 0}
  },
  step: (s, dt) => {
    if (s.done) return []
    const was = looking(s)
    s.t += dt
    if (was && !looking(s)) { for (const c of s.cards) { c.up = false; c.at = s.t } return ['page'] }
    if (s.shut && s.t >= s.shut) fold(s)
    if (s.t >= RAIL.limitS) { s.done = true; return ['whistle'] }
    return []
  },
  input: (s, i) => (i.k === 'down' ? turn(s, cardUnder(i.p)) : []),
  // the tap way: the twin of the open shirt when it has been seen, else a pair already seen, else the next unseen one
  tap: s => {
    if (s.done) return []
    if (looking(s)) { s.t = RAIL.lookS; for (const c of s.cards) { c.up = false; c.at = s.t } return ['page'] }
    if (s.open.length >= 2) fold(s)
    const down = s.cards.map((c, k) => ({c, k})).filter(x => !x.c.won && !x.c.up)
    const open = s.open[0]
    if (open !== undefined) { const o = s.cards[open]!, m = down.find(x => x.c.seen && twin(x.c, o)) ?? down.find(x => !x.c.seen) ?? down[0]; return m ? turn(s, m.k) : [] }
    const known = down.find(x => x.c.seen && down.some(y => y.k !== x.k && y.c.seen && twin(x.c, y.c)))
    const m = known ?? down.find(x => !x.c.seen) ?? down[0]
    return m ? turn(s, m.k) : []
  },
  result: (s): ActResult => {
    const n = pairsOf(s), v = n >= RAIL.pairs ? 'whole' : n >= 3 ? 'most' : 'some'
    return {grade: n >= RAIL.pairs && s.misses <= RAIL.cleanMisses ? 'clean' : 'part', flags: {'script:LATE:rail': v, 'script:LATE:rail-misses': s.misses}, keep: null}
  },
  limit: () => RAIL.limitS,
  tier: s => (pairsOf(s) >= RAIL.pairs && s.misses <= RAIL.cleanMisses ? 'clean' : pairsOf(s) >= 3 ? 'scrappy' : 'missed'),
  words: s => { const ph = looking(s) ? 'look' : s.open.length === 1 ? 'second' : 'first'; return {goal: `story.act.shirt-memory.goal.${ph}`, hint: `story.act.shirt-memory.hint.${ph}`} },
  meter: s => pairsOf(s) / RAIL.pairs,
  draw: (g, W, H, s, ink, now, fx) => {
    const u = W / 720, X = (x: number) => x * W, Y = (y: number) => y * H
    // the cupboard: dark wood inside, the rail across the top, a bulb's pool of light
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, LOOK.woodDark], [1, LOOK.room]]); g.fillRect(0, 0, W, H)
    g.globalAlpha = 0.25; g.strokeStyle = LOOK.woodGrain; g.lineWidth = 2 * u
    for (let x = 0; x < W; x += 46 * u) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8 * u, H * 0.3, x - 8 * u, H * 0.7, x + 4 * u, H); g.stroke() }
    g.globalAlpha = 1
    g.fillStyle = lin(g, 0, Y(0.06), 0, Y(0.09), [[0, LOOK.chromeHi], [1, LOOK.chromeDark]]); g.fillRect(X(0.03), Y(0.065), X(0.94), 10 * u)
    // the cards: a hanger on the rail for each column, the shirt (face up) or the folded back (face down)
    for (let k = 0; k < s.cards.length; k++) {
      const c = s.cards[k]!, p = cardAt(k), cw = X(RAIL.w), chh = Y(RAIL.h), x = X(p.x) - cw / 2, y = Y(p.y) - chh / 2
      const flip = fx?.reduced ? 1 : Math.min(1, (s.t - c.at) / 0.16), sx = Math.max(0.06, Math.abs(Math.cos((1 - flip) * Math.PI / 2)))
      g.save(); g.translate(X(p.x), Y(p.y)); g.scale(sx, 1); g.translate(-X(p.x), -Y(p.y))
      shade(g, 14 * u, 8 * u, 0.55); rr(g, x, y, cw, chh, 10 * u); g.fillStyle = c.up || c.won ? LOOK.paper : mix(clubOf(ink), LOOK.shadow, 0.28); g.fill(); noShadow(g)
      if (c.up || c.won) shirt(g, X(p.x), Y(p.y) + 4 * u, chh * 0.4, c, ink)
      else { g.strokeStyle = alpha(LOOK.paper, 0.75); g.lineWidth = 3 * u; rr(g, x + 10 * u, y + 10 * u, cw - 20 * u, chh - 20 * u, 6 * u); g.stroke(); g.globalAlpha = 0.85; g.fillStyle = LOOK.paper; g.beginPath(); g.arc(X(p.x), Y(p.y), chh * 0.16, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1 }
      if (c.won) { g.strokeStyle = ink.accent; g.lineWidth = 5 * u; rr(g, x + 3 * u, y + 3 * u, cw - 6 * u, chh - 6 * u, 8 * u); g.stroke() }
      g.restore()
    }
    // the misses and the pairs, under the rail
    for (let k = 0; k < RAIL.pairs; k++) { g.fillStyle = k < pairsOf(s) ? ink.accent : ink.line; rr(g, X(0.2 + k * 0.1) - 18 * u, Y(0.02), 36 * u, 10 * u, 5 * u); g.fill() }
    if (s.t < RAIL.lookS) { g.globalAlpha = 0.25 + 0.15 * Math.sin(now * 6); g.fillStyle = ink.cream; g.fillRect(0, Y(0.975), X(1 - s.t / RAIL.lookS), 8 * u); g.globalAlpha = 1 }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.03)
  },
})

/** one shirt, its cut drawn inside the outline: the club's colour (`home`) or white with the colour on it */
function shirt(g: G, cx: number, cy: number, r: number, c: RailCard, ink: Ink): void {
  const base = c.home ? clubOf(ink) : LOOK.fabric, mark = c.home ? LOOK.fabric : clubOf(ink)
  g.save(); g.translate(cx, cy)
  const path = () => { g.beginPath(); g.moveTo(-r * 0.42, -r); g.lineTo(-r * 1.05, -r * 0.62); g.lineTo(-r * 0.8, -r * 0.18); g.lineTo(-r * 0.56, -r * 0.32); g.lineTo(-r * 0.56, r); g.lineTo(r * 0.56, r); g.lineTo(r * 0.56, -r * 0.32); g.lineTo(r * 0.8, -r * 0.18); g.lineTo(r * 1.05, -r * 0.62); g.lineTo(r * 0.42, -r); g.quadraticCurveTo(0, -r * 0.7, -r * 0.42, -r); g.closePath() }
  shade(g, 6, 3, 0.35); path(); g.fillStyle = base; g.fill(); noShadow(g)
  g.save(); path(); g.clip(); g.fillStyle = mark
  const band = (x: number, w: number) => g.fillRect(x, -r * 1.1, w, r * 2.2)
  switch (c.cut) {
    case 'stripe-wide': for (let x = -r; x < r; x += r * 0.5) band(x, r * 0.25); break
    case 'pinstripe': for (let x = -r; x < r; x += r * 0.18) band(x, r * 0.04); break
    case 'twin-stripe': band(-r * 0.2, r * 0.1); band(r * 0.1, r * 0.1); break
    case 'hoop-tonal': g.globalAlpha = 0.55; for (let y = -r; y < r; y += r * 0.4) g.fillRect(-r * 1.1, y, r * 2.2, r * 0.2); break
    case 'chest-band': g.fillRect(-r * 1.1, -r * 0.35, r * 2.2, r * 0.32); break
    case 'sash': g.beginPath(); g.moveTo(-r * 0.7, -r); g.lineTo(-r * 0.35, -r); g.lineTo(r * 0.7, r); g.lineTo(r * 0.35, r); g.closePath(); g.fill(); break
    case 'diagonal': for (let k = -3; k < 4; k++) { g.beginPath(); g.moveTo(k * r * 0.5, -r); g.lineTo(k * r * 0.5 + r * 0.18, -r); g.lineTo(k * r * 0.5 - r * 0.6, r); g.lineTo(k * r * 0.5 - r * 0.78, r); g.closePath(); g.fill() } break
    case 'halves': g.fillRect(0, -r * 1.1, r * 1.2, r * 2.2); break
    case 'quarters': g.fillRect(0, -r * 1.1, r * 1.2, r * 1.1); g.fillRect(-r * 1.2, 0, r * 1.2, r * 1.1); break
    case 'chevron': g.beginPath(); g.moveTo(-r * 0.6, -r * 0.5); g.lineTo(0, -r * 0.05); g.lineTo(r * 0.6, -r * 0.5); g.lineTo(r * 0.6, -r * 0.25); g.lineTo(0, r * 0.2); g.lineTo(-r * 0.6, -r * 0.25); g.closePath(); g.fill(); break
    case 'yoke-v': g.beginPath(); g.moveTo(-r * 1.1, -r * 0.45); g.lineTo(0, -r * 0.1); g.lineTo(r * 1.1, -r * 0.45); g.lineTo(r * 1.1, -r * 1.1); g.lineTo(-r * 1.1, -r * 1.1); g.closePath(); g.fill(); break
    default: g.fillRect(-r * 1.1, -r * 1.02, r * 2.2, r * 0.08)
  }
  texture(g, '/life/town/tex/fabric/jersey.webp', -r * 1.05, -r, r * 2.1, r * 2, 0.4, 'overlay')
  g.restore()
  g.strokeStyle = alpha(LOOK.shadow, 0.35); g.lineWidth = 2; path(); g.stroke()
  g.restore()
}
