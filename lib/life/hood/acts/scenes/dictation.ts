/**
 * LIFE · the hood — SIXTY SECONDS (fanzine-deadline, `dictate`): the journalist's door. One phone box in the whole town
 * that nobody cleared, an open line to the desk, and a pocket of coins that falls into the slot one word at a time. He
 * reads out what is on the pad; what he strikes out before his voice gets there costs nothing. And one thing on the pad
 * may never be read: who told him.
 *
 *   PLAY   swipe across a line to strike it out, before it is read. Swipe again to put it back.
 *   TWIST  the desk wants a name, and it is on the pad again. The man waiting outside for the phone is the one who told him.
 *   ENDS   the exact sentence; the coins ran out before the end of it; the source was named.
 *          (`act:fanzine-deadline:dictate`, and `:facts`, how many got through)
 */
import {seeded, type ActCue} from '../acts'
import {bark, registerVariant} from '../registry'
import {paintedWord} from '../variant-words'
import {lettering, place} from './ground'
import {clamp, ease, end, flags, fresh, fromRight, outro, over, struck, type Played} from './kit'
import {LOOK} from './look'
import {alpha, coin, disc, grain, hash, lin, mix, noShadow, paper, rad, rr, shade, TAU, vignette, type G} from './paint'
import {sprite} from './sprites'

type Out = 'exact' | 'short' | 'named'
export type PadLine = {k: 'fact' | 'air' | 'name'; id: string; cost: number; cut: boolean; read: number}
export type Dictate = Played<'fanzine-deadline', 'dictate', Out> & {lines: PadLine[]; at: number; coins: number; full: number; from: {row: number; x: number} | null; swipe: number; cur: number; asked: boolean; paid: number}
/** the pad: where its first line is and how high a line is; seconds a word costs; the coins he has */
export const PAD = {top: 0.31, h: 0.0585, tickS: 0.92, coins: 24, askAt: 3, swipe: 0.2, breath: 2.8} as const
const FACTS = ['fact.1', 'fact.2', 'fact.3', 'fact.4'], AIR = ['air.1', 'air.2', 'air.3', 'air.4', 'air.5'], NAMES = ['name.1', 'name.2']
const facts = (s: Pick<Dictate, 'lines'>): number => s.lines.filter(l => l.k === 'fact' && l.read >= 0.5).length

function toggle(s: Dictate, row: number): ActCue[] {
  const l = s.lines[row]; if (!l || row < s.at || (row === s.at && l.read >= 0.5)) return []
  l.cut = !l.cut; if (l.cut && l.k === 'fact') bark(s, 'fact'); else if (l.cut && l.k === 'name') bark(s, 'name'); return l.cut ? ['brush'] : ['page']
}
function close(s: Dictate): ActCue[] {
  const named = s.lines.some(l => l.k === 'name' && l.read >= 0.5), all = facts(s) === FACTS.length
  end(s, named ? 'named' : all ? 'exact' : 'short'); bark(s, s.out!); return named ? ['gauge-down', 'phone'] : all ? ['objective', 'phone'] : ['phone']
}

registerVariant<Dictate>({
  id: 'fanzine-deadline', v: 'dictate',
  start: o => {
    const r = seeded(o.seed), pick = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!] } return b }
    const airs = pick(AIR), line = (k: PadLine['k'], id: string, cost: number): PadLine => ({k, id, cost, cut: false, read: 0})
    // a harder life has one more line of air on the pad. The facts keep their order (it is one sentence); what surrounds them does not. The first line is always only air: time to look
    const body = FACTS.map(f => line('fact', f, 4)), extra = pick([line('air', airs[1]!, 4), line('air', airs[2]!, 4), line('name', NAMES[0]!, 3), ...((o.level ?? 0) >= 1 ? [line('air', airs[3]!, 4)] : [])])
    extra.forEach(e => body.splice(1 + Math.floor(r() * body.length), 0, e))
    return {...fresh('fanzine-deadline', 'dictate', o.level), lines: [line('air', airs[0]!, 4), ...body], at: 0, coins: PAD.coins, full: PAD.coins, from: null, swipe: 0, cur: 1, asked: false, paid: 0}
  },
  step: (s, dt) => {
    if (over(s, dt, PAD.breath)) return []
    if (s.t < 1.2) return []
    const ev: ActCue[] = []
    while (s.lines[s.at]?.cut) { s.at++; s.cur = Math.max(s.cur, s.at) }
    const l = s.lines[s.at]; if (!l) return close(s)
    const ticks = dt / (PAD.tickS - s.lv * 0.07); l.read = Math.min(1, l.read + ticks / l.cost); s.coins -= ticks
    if (Math.floor(s.full - s.coins) !== s.paid) { s.paid = Math.floor(s.full - s.coins); ev.push(s.paid % 4 ? 'tick' : 'coins') }
    if (l.k === 'name' && l.read >= 0.5 && l.read - ticks / l.cost < 0.5) bark(s, 'said')
    if (l.read >= 1) { s.at++; s.cur = Math.max(s.cur, s.at) }
    // the desk changes the headline while he is still talking: a name, and it is back on the pad
    if (!s.asked && s.at >= PAD.askAt) { s.asked = true; s.lines.splice(Math.min(s.lines.length, s.at + 2), 0, {k: 'name', id: NAMES[1]!, cost: 3, cut: false, read: 0}); bark(s, 'desk'); ev.push('phone') }
    if (s.coins <= 0) { s.coins = 0; return [...ev, ...close(s)] }
    return ev
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'down') { const row = Math.floor((i.p.y - PAD.top) / PAD.h); s.from = row >= s.at && row < s.lines.length ? {row, x: i.p.x} : null; s.swipe = 0; if (s.from) s.cur = row; return s.from ? ['tick'] : [] }
    if (!s.from) return []
    s.swipe = clamp(Math.abs(i.p.x - s.from.x) / 0.6)
    if (i.k === 'move') return []
    const {row, x} = s.from; s.from = null; s.swipe = 0
    return Math.abs(i.p.x - x) >= PAD.swipe ? toggle(s, row) : []
  },
  // the tap way: the next line that should not be read
  tap: s => { const k = s.lines.findIndex((l, n) => n >= s.at && !l.cut && l.read < 0.5 && (l.k === 'name' || l.k === 'air')); return s.out || k < 0 ? [] : toggle(s, k) },
  cancel: s => { s.from = null; s.swipe = 0 },
  keys: [{id: 'up', keys: ['ArrowUp', 'w']}, {id: 'down', keys: ['ArrowDown', 's']}, {id: 'cut', keys: [' ', 'Enter', 'x']}],
  press: (s, id, on) => { if (!on || s.out) return []; if (id === 'cut') return toggle(s, s.cur); s.cur = clamp(s.cur + (id === 'up' ? -1 : 1), s.at, s.lines.length - 1); return ['tick'] },
  demo: s => { const row = Math.max(1, s.lines.findIndex((l, n) => n > 0 && l.k !== 'fact')), y = PAD.top + (row + 0.5) * PAD.h; return [{at: 0.5, dur: 0.8, pts: [{x: 0.2, y}, {x: 0.82, y: y - 0.004}]}] },
  cue: s => { if (s.out) return {k: ''}; const risk = s.lines.findIndex((l, n) => n >= s.at && !l.cut && l.k === 'name' && l.read < 0.5); return risk >= 0 && risk - s.at <= 2 ? {k: 'name', hot: true} : {k: s.t < 8 ? 'cut' : s.coins < 7 ? 'coins' : 'keep', value: s.coins / s.full} },
  words: () => ({goal: 'story.act.fanzine-deadline.dictate.do', hint: 'story.act.fanzine-deadline.dictate.hint'}),
  result: s => ({grade: s.out === 'exact' ? 'clean' : 'part', flags: flags('fanzine-deadline', 'dictate', s.out ?? 'short', {facts: facts(s)}), keep: null}),
  tier: s => (s.out === 'short' && facts(s) >= 2 ? 'scrappy' : 'missed'),
  meter: s => facts(s) / FACTS.length,
  count: s => ({n: facts(s), of: FACTS.length}),
  stat: s => ({n: String(facts(s)), of: String(FACTS.length)}),
  draw: (g, W, H, s, _ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, k = outro(s, PAD.breath, fx.reduced)
    // the street through the glass of the box, and the man who waits for the phone with his back to it
    place(g, W, H, fx, 0.3, LOOK.street); g.fillStyle = rad(g, X(0.72), Y(0.05), 0, X(0.7), [[0, alpha(LOOK.glowSoft, 0.4)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, 0, W, Y(0.4))
    const turned = s.out !== null && k > 0.18, gone = s.out === 'named' ? ease((k - 0.45) * 2) : 0, near = s.out && s.out !== 'named' ? ease((k - 0.2) * 1.6) : 0, sway = fx.reduced ? 0 : Math.sin(now * 0.9) * 5 * u
    if (!turned) sprite(g, 'b-man0', X(0.73) + sway, Y(0.72), {h: Y(0.66), tint: LOOK.coat3}); else sprite(g, 'f-man', X(0.73 + gone * 0.45), Y(0.33 + near * 0.04), {h: Y(0.33 + near * 0.05), tint: LOOK.coat3, alpha: 1 - gone})
    booth(g, W, H, now, fx.reduced)
    receiver(g, X(0.21), Y(0.15), u, s.out !== null)
    // the pad, the pencil, and the line his voice is on
    const cx = X(0.5), pw = X(0.9), top = Y(PAD.top) - Y(0.03), ph = Y(PAD.h) * 11 + Y(0.045); paper(g, cx, top + ph / 2, pw, ph, {rot: -0.006}); g.save(); g.translate(cx, top + ph / 2); g.rotate(-0.006); g.translate(-cx, -(top + ph / 2))
    g.fillStyle = LOOK.inkDark; for (let i = 0; i < 13; i++) { disc(g, X(0.1) + i * X(0.0667), top + 12 * u, 5 * u, alpha(LOOK.shadow, 0.55)) } g.strokeStyle = alpha(LOOK.inkBlue, 0.16); g.lineWidth = 2; for (let i = 0; i <= 11; i++) { const y = Y(PAD.top + (i + 0.96) * PAD.h); g.beginPath(); g.moveTo(cx - pw / 2, y); g.lineTo(cx + pw / 2, y); g.stroke() }
    s.lines.forEach((l, n) => {
      const y = Y(PAD.top + (n + 0.5) * PAD.h), txt = paintedWord(`story.act.fanzine-deadline.dictate.w.${l.id}`), right = fromRight(txt), on = n === s.at && !s.out, done = l.read >= 1 || n < s.at, h = Y(PAD.h)
      if (on) { g.fillStyle = alpha(l.k === 'name' ? LOOK.stampRed : LOOK.inkBlue, 0.14); g.fillRect(cx - pw / 2, y - h / 2, pw, h); g.fillStyle = l.k === 'name' ? LOOK.stampRed : LOOK.inkBlue; const w = pw * l.read; g.fillRect(right ? cx + pw / 2 - w : cx - pw / 2, y + h * 0.38, w, 7 * u) }
      if (l.k === 'name') { g.strokeStyle = alpha(LOOK.stampRed, l.cut ? 0.25 : 0.75); g.lineWidth = 3 * u; g.beginPath(); g.ellipse(cx, y, pw * 0.4, h * 0.44, 0.01, 0, TAU); g.stroke() }
      lettering(g, txt, cx, y + 2, h * 0.5, l.cut ? alpha(LOOK.inkDark, 0.38) : done ? alpha(LOOK.inkBlue, 0.72) : LOOK.inkDark, pw * 0.8)
      // what it costs him: one tick a word
      if (!done && !l.cut) for (let q = 0; q < l.cost; q++) { g.fillStyle = alpha(LOOK.copper, 0.75); g.beginPath(); g.arc((right ? cx - pw / 2 + X(0.022) : cx + pw / 2 - X(0.022)) + (right ? 1 : -1) * q * 10 * u, y, 3.6 * u, 0, TAU); g.fill() }
      const mine = s.from?.row === n ? s.swipe : 0; if (l.cut || mine) struck(g, cx, y, pw * 0.82, l.cut ? 1 - mine : mine, LOOK.inkDark, 6 * u, right)
      if (n === s.cur && !s.out && n >= s.at) { g.strokeStyle = alpha(LOOK.inkDark, 0.35); g.lineWidth = 2; g.setLineDash([7, 7]); rr(g, cx - pw * 0.485, y - h * 0.47, pw * 0.97, h * 0.92, 6); g.stroke(); g.setLineDash([]) }
    })
    g.restore()
    // the coins he has left stand on the shelf, and they fall
    const n = Math.ceil(s.coins); for (let i = 0; i < n; i++) coin(g, X(0.09 + (i % 14) * 0.063), Y(0.985) - Math.floor(i / 14) * 15 * u, 21 * u, i % 3 ? 'silver' : 'copper', {seed: i, tilt: 1}); if (!s.out && s.t > 1.2) { const q = (s.full - s.coins) % 1; coin(g, X(0.9), Y(0.2 + 0.05 * q), 15 * u * (1 - q * 0.6), 'silver', {seed: n, tilt: 0.3}) }
    if (s.out === 'named') { g.fillStyle = alpha(LOOK.night, 0.35 * ease(k * 2)); g.fillRect(0, 0, W, H) } else if (s.out === 'exact') { g.fillStyle = rad(g, X(0.73), Y(0.2), 0, X(0.7), [[0, alpha(LOOK.glowSoft, 0.3 * near)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, 0, W, H) }
    vignette(g, W, H, 0.38); grain(g, W, H, 0.03)
  },
})
/** the box from inside: its frame, breath on the glass, the slot */
function booth(g: G, W: number, H: number, now: number, still: boolean): void {
  const u = W / 720; g.fillStyle = lin(g, 0, 0, W, H * 0.4, [[0, alpha(LOOK.glass, 0.22)], [0.4, alpha(LOOK.glass, 0.04)], [1, alpha(LOOK.glass, 0.18)]]); g.fillRect(0, 0, W, H * 0.42)
  for (let i = 0; i < 26; i++) { const x = W * hash(i * 3), y = (H * 0.4 * (hash(i * 5) + (still ? 0 : now * 0.02 * (1 + hash(i))))) % (H * 0.4); g.fillStyle = alpha(LOOK.white, 0.25); g.beginPath(); g.ellipse(x, y, 2 * u, 5 * u, 0, 0, TAU); g.fill() }
  shade(g, 12 * u, 0, 0.6); g.fillStyle = lin(g, 0, 0, 0, H * 0.4, [[0, LOOK.steel], [1, LOOK.steelDark]]); /* steel posts, and the glass goes on up: the frame was burnt orange, and on a tall phone it was an orange wall (26.12.2026) */ g.fillRect(W * 0.44, -H * 0.5, 17 * u, H * 0.8); g.fillRect(0, 0, 20 * u, H); g.fillRect(W - 20 * u, 0, 20 * u, H); g.beginPath(); g.rect(0, -6 * u, W, 14 * u); g.fill(); noShadow(g)
  // the telephone on its wall
  shade(g, 18 * u, 10 * u, 0.6); rr(g, W * 0.045, H * 0.035, W * 0.36, H * 0.235, 16 * u); g.fillStyle = lin(g, 0, 0, W * 0.4, 0, [[0, LOOK.steelDark], [0.4, LOOK.steel], [1, LOOK.steelDark]]); g.fill(); noShadow(g)
  for (let i = 0; i < 12; i++) { const x = W * (0.285 + (i % 3) * 0.036), y = H * (0.085 + Math.floor(i / 3) * 0.034); disc(g, x, y, 10 * u, LOOK.night); disc(g, x, y - 2 * u, 8.5 * u, LOOK.chrome) }
  rr(g, W * 0.86, H * 0.12, W * 0.085, H * 0.15, 8 * u); g.fillStyle = LOOK.steelDark; g.fill(); g.fillStyle = LOOK.night; g.fillRect(W * 0.897, H * 0.145, 8 * u, H * 0.05); g.fillStyle = alpha(LOOK.chromeHi, 0.5); g.fillRect(W * 0.865, H * 0.123, W * 0.075, 4 * u)
}
function receiver(g: G, x: number, y: number, u: number, down: boolean): void {
  // while he speaks it is at his own ear: an empty hook and the cord going to him (it leaned on the box with nobody's hand on it, 26.12.2026)
  if (!down) {
    g.lineCap = 'round'; shade(g, 8 * u, 5 * u, 0.6); g.strokeStyle = LOOK.night; g.lineWidth = 16 * u; g.beginPath(); g.moveTo(x - 62 * u, y - 44 * u); g.lineTo(x - 62 * u, y - 18 * u); g.lineTo(x - 14 * u, y - 18 * u); g.lineTo(x - 14 * u, y - 44 * u); g.stroke(); noShadow(g)
    g.strokeStyle = alpha(LOOK.chromeHi, 0.35); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x - 58 * u, y - 22 * u); g.lineTo(x - 18 * u, y - 22 * u); g.stroke()
    g.strokeStyle = LOOK.night; g.lineWidth = 6 * u; g.beginPath(); for (let i = 0; i <= 90; i++) { const k = i / 90, cx = x - 40 * u - k * k * 190 * u, cy = y + 84 * u + Math.sin(k * Math.PI * 0.8) * 60 * u, q = k * TAU * 15; g.lineTo(cx + Math.cos(q) * 5 * u, cy + Math.sin(q) * 7 * u) } g.stroke()
    return
  }
  g.strokeStyle = LOOK.steelDark; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(x - 60 * u, y + 90 * u); g.quadraticCurveTo(x - 150 * u, y + 150 * u, x - 70 * u, y + 190 * u); g.stroke()
  g.save(); g.translate(x, y); g.rotate(down ? 0 : -0.35); g.translate(down ? -34 * u : -20 * u, down ? 0 : 6 * u); shade(g, 14 * u, 8 * u, 0.7); g.strokeStyle = mix(LOOK.night, LOOK.bakelite, 0.4); g.lineCap = 'round'; g.lineWidth = 34 * u; g.beginPath(); g.moveTo(0, -78 * u); g.quadraticCurveTo(24 * u, 0, 0, 78 * u); g.stroke(); noShadow(g); g.lineWidth = 52 * u; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(-7 * u, m * 80 * u); g.lineTo(-13 * u, m * 80 * u); g.stroke() }
  g.strokeStyle = alpha(LOOK.white, 0.22); g.lineWidth = 6 * u; g.beginPath(); g.moveTo(4 * u, -70 * u); g.quadraticCurveTo(28 * u, 0, 4 * u, 70 * u); g.stroke(); g.restore()
}
