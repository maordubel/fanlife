/**
 * LIFE · the hood — FOUR LINES (encore-beat, `words`): the songwriter's door. The back seat of a night bus, and real words
 * go by: off a sign, out of somebody's mouth, a bad joke from the front. The seam in the road is the beat. He takes a line
 * as it passes, keeps it, and lets it go on the thump. What he caught is the verse he has, in the order he caught it.
 *
 *   PLAY   press a line as it goes by, let go when the bus thumps. Off the beat, and the whole bus goes quiet.
 *   TWIST  the best line of the night is about the man two rows ahead.
 *   ENDS   a verse; a verse with the line about him in it; scraps. (`act:encore-beat:words`, `:lines`)
 */
import {seeded, type ActCue, type Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {paintedWord} from '../variant-words'
import {closing, lettering, place} from './ground'
import {clamp, ease, end, flags, fresh, outro, over, type Played} from './kit'
import {LOOK} from './look'
import {alpha, disc, grain, hash, lin, mix, noShadow, paper, rad, rr, shade, TAU, texture, vignette, type G} from './paint'

type Out = 'verse' | 'about' | 'scraps'
export type Passing = {w: string; at: number; y: number; done: 'line' | 'lost' | null}
export type BusWords = Played<'encore-beat', 'words', Out> & {beat: number; words: Passing[]; held: number | null; finger: Pt | null; verse: string[]; bad: number; fell: {w: string; t: number; p: Pt} | null}
export const LINES = {need: 4, crossS: 3.1, win: 0.17, breath: 4, band: [0.13, 0.55], sheet: 0.8} as const
const POOL = ['1', '2', '3', '4', '5', '6', '7', '8', '9'], HIM = 'him'
/** where a line is while it goes by: in at the right, out at the left (the bus drives) */
export const lineX = (p: Passing, t: number): number => 1.22 - 1.44 * (t - p.at) / LINES.crossS
export const going = (p: Passing, t: number): boolean => p.done === null && t >= p.at && t <= p.at + LINES.crossS
/** seconds to the nearest thump of the road (minus: it was) */
export const offBeat = (s: Pick<BusWords, 't' | 'beat'>): number => { const q = s.t / s.beat; return (q - Math.round(q)) * s.beat }

function take(s: BusWords, k: number, p: Pt): ActCue[] { s.held = k; s.finger = p; return ['sticker'] }
function lay(s: BusWords, sure = false): ActCue[] {
  const w = s.words[s.held!]!, p = s.finger ?? {x: 0.5, y: 0.4}; s.held = null; s.finger = null
  if (!sure && Math.abs(offBeat(s)) > LINES.win - s.lv * 0.02) { w.done = 'lost'; s.bad++; s.fell = {w: w.w, t: s.t, p}; bark(s, 'quiet'); return ['bounce'] }
  w.done = 'line'; s.verse.push(w.w); bark(s, w.w === HIM ? 'him' : s.verse.length === LINES.need ? 'last' : `on.${s.verse.length}`)
  if (s.verse.length === LINES.need) { end(s, s.verse.includes(HIM) ? 'about' : 'verse'); return ['drum', 'objective'] }
  return ['drum', 'clap']
}

registerVariant<BusWords>({
  id: 'encore-beat', v: 'words',
  start: o => {
    const r = seeded(o.seed), a = [...POOL]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] }
    // the line about him comes when he already has a song: never first, never last. Two of them come round again
    a.splice(3 + Math.floor(r() * 3), 0, HIM); const all = [...a, a[0]!, a[1]!], lv = o.level ?? 0; let t = 0.5, lane = -1
    return {...fresh('encore-beat', 'words', lv), beat: 0.96 - lv * 0.06, words: all.map(w => { let l = Math.floor(r() * 4); if (l === lane) l = (l + 1) % 4; lane = l; const p: Passing = {w, at: t, y: 0.17 + l * 0.1, done: null}; t += 2.15 - Math.min(0.55, t * 0.03); return p }), held: null, finger: null, verse: [], bad: 0, fell: null}
  },
  step: (s, dt) => {
    const was = Math.floor(s.t / s.beat); if (over(s, dt, LINES.breath)) return Math.floor(s.t / s.beat) !== was ? ['drum'] : []
    // a line he holds stays with him, whatever the road does
    if (s.words.every((p, k) => p.done !== null || (k !== s.held && s.t > p.at + LINES.crossS))) { end(s, 'scraps'); bark(s, 'scraps'); return ['bus'] }
    return Math.floor(s.t / s.beat) !== was ? ['drum'] : []
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'down') {
      const near = s.words.map((p, k) => ({p, k, d: Math.max(Math.abs(lineX(p, s.t) - i.p.x) / 0.25, Math.abs(p.y - i.p.y) / 0.075)})).filter(q => q.p.done === null && going(q.p, s.t)).sort((a, b) => a.d - b.d)[0]
      return near && near.d <= 1 ? take(s, near.k, {...i.p}) : []
    }
    if (s.held === null) return []
    s.finger = {...i.p}; return i.k === 'up' ? lay(s) : []
  },
  // the tap way: the line that is nearest, on the next thump by itself (never the one about him: that one is his to take)
  tap: s => { if (s.out) return []; if (s.held !== null) return lay(s, true); const k = s.words.findIndex(p => p.w !== HIM && going(p, s.t)); if (k < 0) return []; take(s, k, {x: 0.5, y: 0.6}); return lay(s, true) },
  cancel: s => { s.held = null; s.finger = null },
  keys: [{id: 'hold', keys: [' ', 'Enter'], hold: true}],
  press: (s, _id, on) => {
    if (s.out) return []
    if (!on) return s.held === null ? [] : lay(s)
    const near = s.words.map((p, k) => ({p, k, d: Math.abs(lineX(p, s.t) - 0.5)})).filter(q => going(q.p, s.t)).sort((a, b) => a.d - b.d)[0]
    return s.held === null && near ? take(s, near.k, {x: 0.5, y: near.p.y}) : []
  },
  demo: s => { const p = s.words[0]!, t0 = Math.ceil((p.at + 0.9) / s.beat) * s.beat - 0.55, x = lineX(p, t0); return [{at: t0, dur: 0.55, pts: [{x, y: p.y}, {x: x - 0.02, y: p.y + 0.16}]}] },
  cue: s => { if (s.out) return {k: ''}; const d = offBeat(s); return s.held !== null ? {k: Math.abs(d) <= LINES.win ? 'now' : 'keep', hot: Math.abs(d) <= LINES.win, value: 1 - Math.abs(d) / s.beat * 2} : s.words.some(p => p.w === HIM && going(p, s.t)) ? {k: 'him', hot: true} : {k: s.t < 5 ? 'press' : 'next'} },
  words: () => ({goal: 'story.act.encore-beat.words.do', hint: 'story.act.encore-beat.words.hint'}),
  result: s => ({grade: s.out !== 'scraps' && s.out !== null && s.bad <= 1 ? 'clean' : 'part', flags: flags('encore-beat', 'words', s.out ?? 'scraps', {lines: s.verse.length}), keep: null}),
  tier: s => (s.verse.length >= 2 ? 'scrappy' : 'missed'),
  meter: s => s.verse.length / LINES.need,
  count: s => ({n: s.verse.length, of: LINES.need}),
  stat: s => ({n: String(s.verse.length), of: String(LINES.need)}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, off = offBeat(s), thump = still ? 0 : Math.max(0, 1 - Math.abs(off) / 0.1), k = outro(s, 1.3, still), quiet = s.bk?.key.endsWith('.quiet') && s.t - s.bk.t < 1.4 ? 1 - (s.t - s.bk.t) / 1.4 : 0
    place(g, W, H, fx, 0.75, LOOK.night); g.save(); g.translate(0, thump * 5 * u)
    street(g, W, H, s, u, still)
    // the lines that go by outside, like shop signs in the wet glass; the one about him is lit from inside the bus
    s.words.forEach((p, n) => {
      if (n === s.held || !going(p, s.t)) return
      const x = X(lineX(p, s.t)), y = Y(p.y), him = p.w === HIM, txt = paintedWord(`story.act.encore-beat.words.w.${p.w}`), size = 42 * u
      g.fillStyle = rad(g, 0, 0, 0, 1, [[0, alpha(him ? LOOK.glow : LOOK.night, him ? 0.5 : 0.62)], [1, alpha(him ? LOOK.glow : LOOK.night, 0)]]); g.save(); g.translate(x, y); g.scale(X(0.3), Y(0.055)); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore()
      shade(g, 12 * u, 0, 0.9); lettering(g, txt, x, y, size, him ? LOOK.glowSoft : LOOK.paper, X(0.5)); noShadow(g)
    })
    inside(g, W, H, u, s.verse.includes(HIM), s.out === 'about' ? k : 0)
    if (s.fell) { const q = (s.t - s.fell.t) / 0.8; if (q < 1) lettering(g, paintedWord(`story.act.encore-beat.words.w.${s.fell.w}`), X(s.fell.p.x - q * 0.5), Y(s.fell.p.y + q * q * 0.25), 40 * u, alpha(LOOK.paper, 1 - q), X(0.5), {rot: -q * 0.7}) }
    if (quiet > 0) { g.fillStyle = alpha(LOOK.night, 0.5 * quiet); g.fillRect(0, 0, W, H) }
    // the one in his hand, and the ring that shuts on the thump
    if (s.held !== null && s.finger) {
      const x = X(clamp(s.finger.x, 0.24, 0.76)), y = Y(s.finger.y) - 34 * u, w = s.words[s.held]!.w, hot = Math.abs(off) <= LINES.win, to = off < 0 ? -off : s.beat - off
      closing(g, X(s.finger.x), Y(s.finger.y), 52 * u, clamp(to / s.beat), hot, ink); shade(g, 16 * u, 8 * u, 0.7); rr(g, x - X(0.24), y - 34 * u, X(0.48), 66 * u, 10 * u); g.fillStyle = w === HIM ? mix(LOOK.paper, LOOK.glowSoft, 0.5) : LOOK.paper; g.fill(); noShadow(g); lettering(g, paintedWord(`story.act.encore-beat.words.w.${w}`), x, y, 40 * u, LOOK.inkDark, X(0.44))
    }
    g.restore()
    // the back of a cigarette-paper of a page on his knee: the verse, in his own order. At the end it is the whole picture
    const grow = s.out && s.out !== 'scraps' ? ease(k) : 0, cy = Y(LINES.sheet + 0.05 - 0.3 * grow), ph = Y(0.3 + 0.24 * grow), pw = X(0.8 + 0.06 * grow), gap = ph * 0.2
    if (grow) { g.fillStyle = alpha(LOOK.night, 0.6 * grow); g.fillRect(0, 0, W, H) }
    paper(g, X(0.5), cy, pw, ph, {rot: -0.015, lift: 0.3 + grow}); g.save(); g.translate(X(0.5), cy); g.rotate(-0.015)
    for (let i = 0; i < LINES.need; i++) {
      const y = -ph * 0.29 + i * gap, w = s.verse[i]; g.strokeStyle = alpha(LOOK.inkBlue, 0.28); g.lineWidth = 2; g.beginPath(); g.moveTo(-pw * 0.42, y + gap * 0.42); g.lineTo(pw * 0.42, y + gap * 0.42); g.stroke()
      if (w) lettering(g, paintedWord(`story.act.encore-beat.words.w.${w}`), 0, y, gap * 0.68, w === HIM ? LOOK.stampRed : LOOK.inkBlue, pw * 0.84)
    }
    g.restore()
    vignette(g, W, H, 0.42); grain(g, W, H, 0.03)
  },
})
/** the town going by at night; a lamp passes on every thump of the road */
function street(g: G, W: number, H: number, s: BusWords, u: number, still: boolean): void {
  const t = still ? 0 : s.t, y1 = H * 0.6; g.fillStyle = lin(g, 0, 0, 0, y1, [[0, LOOK.night], [0.7, mix(LOOK.night, LOOK.cloth, 0.55)], [1, mix(LOOK.night, LOOK.roomLit, 0.6)]]); g.fillRect(0, 0, W, y1)
  for (let i = 0; i < 9; i++) { const w = W * (0.16 + 0.12 * hash(i)), x = (((i * 0.21 - t * 0.055) % 1.9 + 1.9) % 1.9 - 0.35) * W, h = H * (0.2 + 0.22 * hash(i * 3)); g.fillStyle = mix(LOOK.night, LOOK.cloth, 0.28 + 0.2 * hash(i * 5)); g.fillRect(x, y1 - h, w, h); for (let q = 0; q < 12; q++) if (hash(i * 31 + q) < 0.34) { g.fillStyle = alpha(LOOK.glowSoft, 0.55); g.fillRect(x + w * (0.14 + (q % 3) * 0.28), y1 - h * (0.9 - Math.floor(q / 3) * 0.2), w * 0.14, h * 0.09) } }
  // the lamps: one every beat, so the eye has the road's thump too
  for (let i = -1; i < 2; i++) { const x = (0.5 - ((s.t / s.beat + i) - Math.round(s.t / s.beat)) * 0.62) * W, lx = still ? (0.5 + i * 0.62) * W : x; g.strokeStyle = LOOK.steelDark; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(lx, y1); g.lineTo(lx, H * 0.075); g.stroke(); g.fillStyle = rad(g, lx, H * 0.075, 0, W * 0.3, [[0, alpha(LOOK.glowSoft, 0.75)], [0.12, alpha(LOOK.glow, 0.3)], [1, alpha(LOOK.glow, 0)]]); g.fillRect(lx - W * 0.3, 0, W * 0.6, H * 0.4) }
  for (let i = 0; i < 40; i++) { const y = (hash(i * 7) + (still ? 0 : s.t * 0.11 * (0.5 + hash(i)))) % 1; g.fillStyle = alpha(LOOK.glass, 0.28); g.beginPath(); g.ellipse(W * hash(i * 3), y1 * y, 2.4 * u, (5 + 8 * hash(i * 5)) * u, 0.35, 0, TAU); g.fill() }
}
/** the inside of the bus: the window's frame, two rows of seats, and his head two rows ahead. `known`: he heard it */
function inside(g: G, W: number, H: number, u: number, known: boolean, turn: number): void {
  const y = H * 0.6; shade(g, 14 * u, 0, 0.7); g.fillStyle = lin(g, 0, y, 0, H, [[0, LOOK.steelDark], [0.06, LOOK.night], [1, LOOK.night]]); g.fillRect(0, y, W, H - y); g.fillStyle = LOOK.bakelite; g.fillRect(0, 0, W, H * 0.05); g.fillRect(0, y - 9 * u, W, 16 * u); g.fillRect(W * 0.955, 0, W * 0.045, y); noShadow(g); g.fillStyle = alpha(LOOK.chrome, 0.35); g.fillRect(0, H * 0.05, W, 3 * u)
  // the man two rows ahead: only the back of his head, until the line about him is sung
  const x = W * 0.2, hy = H * 0.565; g.save(); if (turn) g.translate(W * 0.03 * ease(turn), 0); shade(g, 18 * u, 6 * u, 0.6); rr(g, x - W * 0.115, hy + 46 * u, W * 0.23, H * 0.16, 44 * u); g.fillStyle = mix(LOOK.coat3, LOOK.night, 0.35); g.fill(); g.fillStyle = mix(LOOK.skinShade, LOOK.night, 0.35); g.fillRect(x - 25 * u, hy + 20 * u, 50 * u, 46 * u); noShadow(g); g.beginPath(); g.ellipse(x, hy - 10 * u, 47 * u, 58 * u, 0, 0, TAU); g.fillStyle = rad(g, x + 20 * u, hy - 30 * u, 4, 80 * u, [[0, LOOK.leather], [1, LOOK.night]]); g.fill(); for (const m of [-1, 1]) { g.beginPath(); g.ellipse(x + m * 47 * u, hy + 2 * u, 8 * u, 14 * u, 0, 0, TAU); g.fillStyle = mix(LOOK.skinShade, LOOK.night, 0.25); g.fill() } if (known) { g.strokeStyle = alpha(LOOK.glowSoft, 0.75); g.lineWidth = 5 * u; g.beginPath(); g.ellipse(x, hy - 10 * u, 47 * u, 58 * u, 0, -Math.PI * 0.45, Math.PI * 0.3); g.stroke() } g.restore()
  for (const [sx, sy, sw] of [[0.2, 0.635, 0.36], [0.74, 0.66, 0.44]] as const) { shade(g, 18 * u, -4 * u, 0.6); rr(g, W * (sx - sw / 2), H * sy, W * sw, H * 0.4, 30 * u); g.fillStyle = lin(g, 0, H * sy, 0, H * (sy + 0.12), [[0, LOOK.wool], [1, mix(LOOK.wool, LOOK.night, 0.7)]]); g.fill(); noShadow(g); g.save(); g.clip(); texture(g, '/life/town/tex/fabric/knit.webp', W * (sx - sw / 2), H * sy, W * sw, H * 0.2, 0.3, 'soft-light'); g.restore(); g.strokeStyle = LOOK.chrome; g.lineWidth = 9 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * (sx - sw * 0.3), H * sy - 4 * u); g.lineTo(W * (sx + sw * 0.3), H * sy - 4 * u); g.stroke() }
  disc(g, W * 0.93, H * 0.64, 10 * u, LOOK.stampRed)
}
