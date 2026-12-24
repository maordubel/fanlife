import {readdirSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {actInput, actResult, actStep, actTap, newAct, type ActState, type Pt} from '@/lib/life/hood/acts/acts'
import {extraDef, variantDef, variantOf, variants, type VariantDef} from '@/lib/life/hood/acts/registry'
import {variantCue, variantTouch, type Fingers} from '@/lib/life/hood/acts/scenes/variants'
import {VARIANT_WORDS} from '@/lib/life/hood/acts/variant-words'
import {DEMO, hudOf, statOf, storyLineOf} from '@/lib/life/hood/acts/shell'
import {demoInputs} from '@/lib/life/hood/acts/demos'
import {SCENE_PX, sceneOf} from '@/lib/life/hood/acts/scenes'
import {SFX} from '@/lib/life/hood/sfx'
import {HOLD, wait} from '@/lib/life/hood/acts/scenes/hold-back'
import {ROOM} from '@/lib/life/hood/acts/scenes/room-witness'
import {SOURCES} from '@/lib/life/hood/acts/scenes/four-voices'
import {PAD} from '@/lib/life/hood/acts/scenes/dictation'
import {FOG} from '@/lib/life/hood/acts/scenes/fog'
import {SILENCE} from '@/lib/life/hood/acts/scenes/silence'
import {going, LINES, lineX, offBeat} from '@/lib/life/hood/acts/scenes/bus-words'
import {NAMELESS} from '@/lib/life/hood/acts/scenes/no-name'
import {UNPACK} from '@/lib/life/hood/acts/scenes/unpack'
import {LACE} from '@/lib/life/hood/acts/scenes/shoelace'
import {OLD} from '@/lib/life/hood/acts/scenes/old-envelope'
import {NOTE} from '@/lib/life/hood/acts/scenes/give-note'
import {MEGA} from '@/lib/life/hood/acts/scenes/give-megaphone'
import {KEYS} from '@/lib/life/hood/acts/scenes/give-keys'
import {KIN} from '@/lib/life/hood/acts/scenes/give-scarf'

/**
 * LIFE · THE FLAT SCENES OF THE FINAL SCRIPT: fifteen moments that play one of the flat games by rules of their own
 * (`acts/scenes/variants.ts`). Every one of them can be played by a finger, by one button, by a keyboard and by nobody; it
 * always ends, it never overwrites what the plain game remembers, and every word it needs exists.
 */
const ALL = variants(), NAMES = ALL.map(d => `${d.id}/${d.v}`), FRAME = 1 / 30
const open = (id: string, seed = 7, level = 0) => { const [act, v] = id.split('/') as [string, string]; return newAct(act as never, {seed, v, level}) as ActState }
const outOf = (s: ActState) => (s as unknown as {out: string | null}).out
type Hand = (s: never, h: {down(p: Pt, f?: 1): void; move(p: Pt, f?: 1): void; up(p: Pt, f?: 1): void; key(id: string, on?: boolean): void; tap(): void}) => void
/** run it frame by frame with somebody's hand on it, and return everything it said and played */
function play(s: ActState, hand: Hand | null, secs = 130) {
  const d = variantOf(s)!, heard: string[] = [], barks = new Set<string>(), cues = new Set<string>(), hints = new Set<string>()
  const at = (k: 'down' | 'move' | 'up') => (p: Pt, f?: 1) => { heard.push(...actInput(s, {k, p, t: (s as unknown as {t: number}).t * 1000, ...(f ? {f} : {})})) }
  const h = {down: at('down'), move: at('move'), up: at('up'), key: (id: string, on = true) => { heard.push(...d.press(s as never, id, on)) }, tap: () => { heard.push(...actTap(s)) }}
  for (let n = 0; n < secs / FRAME && !(s as unknown as {done: boolean}).done; n++) {
    if (outOf(s) === null) hand?.(s as never, h)
    heard.push(...actStep(s, FRAME))
    const b = (s as unknown as {bk?: {key: string}}).bk; if (b) barks.add(b.key)
    const c = d.cue(s as never).k; if (c) cues.add(`story.act.${d.id}.${d.v}.cue.${c}`)
    hints.add(d.words(s as never).hint)
  }
  return {s, heard, barks, cues, hints}
}
const every = (n: number, f: (h: Parameters<Hand>[1], s: never) => void): Hand => { let k = 0; return (s, h) => { if (k++ % n === n - 1) f(h, s) } }
/** a finger that is walked along points, `v` picture heights a second, one frame at a time; then it lets go */
function drags(plan: (s: never) => Pt[] | null, v = 0.5): Hand {
  let path: Pt[] | null = null, p: Pt = {x: 0, y: 0}
  return (s, h) => {
    if (!path) { const q = plan(s); if (!q) return; path = q.slice(1); p = {...q[0]!}; h.down(p); return }
    const to = path[0]; if (!to) { h.up(p); path = null; return }
    const dx = to.x - p.x, dy = to.y - p.y, d = Math.hypot(dx, dy), step = v * FRAME
    if (d <= step) { p = {...to}; path.shift() } else p = {x: p.x + dx / d * step, y: p.y + dy / d * step}
    h.move(p)
  }
}
const ring = (c: Pt, r = 0.16): Pt[] => Array.from({length: 26}, (_, i) => ({x: c.x + Math.cos(-1.57 + i * 0.26) * r, y: c.y + Math.sin(-1.57 + i * 0.26) * r / 1.25}))

/* ─────────── the good hand of each ─────────── */
const GOOD: Record<string, () => Hand> = {
  'drum-tempo/hold-back': () => (s: {hits: number[]; t: number}, h) => { if (wait(s) <= 0 && s.t > 0.3) { h.down(HOLD.skin); h.up(HOLD.skin) } },
  'who-was-there/room': () => { const d = drags((s: {phase: string; friends: {in: boolean; p: Pt; spot: number}[]}) => { if (s.phase !== 'place') return null; const f = s.friends.find(q => !q.in)!, to = ROOM.spots[f.spot]!; return [{x: f.p.x, y: f.p.y - 0.06}, {x: to.x, y: to.y - 0.04}] }, 1); return (s: {phase: string; pt: number}, h) => { if (s.phase === 'look') { if (s.pt > 1) { h.down(ROOM.window); h.up(ROOM.window) } } else d(s as never, h) } },
  'radio-dial/sources': () => (s: {voices: {x: number; slip: boolean; says: string | null; lies: boolean; cut: boolean}[]; hand: string | null}, h) => {
    const v = s.voices.find(q => !q.slip && q.says); if (v) { if (s.hand !== 'knob') h.down({x: v.x, y: 0.5}); else h.move({x: v.x, y: 0.5}); return }
    const odd = s.voices.findIndex(q => q.lies && !q.cut); if (s.hand === 'knob') { h.up({x: 0.5, y: 0.5}); return }
    if (odd >= 0) { h.down({x: 0.14 + odd * 0.24, y: SOURCES.slipY}); h.up({x: 0.14 + odd * 0.24, y: SOURCES.slipY}); return }
    if (s.hand !== 'air') h.down(SOURCES.mic)
  },
  'fanzine-deadline/dictate': () => drags((s: {lines: {k: string; cut: boolean; read: number}[]; at: number}) => { const n = s.lines.findIndex((l, i) => i >= s.at && l.k !== 'fact' && !l.cut && l.read < 0.4); if (n < 0) return null; const y = PAD.top + (n + 0.5) * PAD.h; return [{x: 0.2, y}, {x: 0.8, y}] }, 3),
  'chalk-goal/fog': () => { let last = 0.2; return (s: {phase: string; pt: number; pen: Pt | null; n: number; spots: {ring: Pt}[]}, h) => { if (s.phase === 'hear') { if (s.pen) h.up(s.pen); else if (s.pt > 1.2) h.down(s.spots[s.n]!.ring) } else if (s.phase === 'own') { if (last === 0.2) h.down({x: 0.2, y: 0.5}); last = last > 0.7 ? 0.21 : last + 0.06; h.move({x: last, y: 0.5}) } } },
  'touchline-mic/silence': () => { let on = false; return (s: {full: boolean; t: number}, h) => { if (!on && s.t > 0.8) { on = true; h.down(SILENCE.mic) } if (on && s.full) h.up(SILENCE.mic) } },
  'encore-beat/words': () => (s: {held: number | null; words: Parameters<typeof going>[0][]; t: number; beat: number}, h) => { if (s.held !== null) { if (Math.abs(offBeat(s)) < 0.05) h.up({x: 0.5, y: 0.6}); return } const p = s.words.find(q => q.w !== 'him' && going(q, s.t) && lineX(q, s.t) < 0.8 && lineX(q, s.t) > 0.2); if (p && Math.abs(offBeat(s)) > 0.2) h.down({x: lineX(p, s.t), y: p.y}) },
  'guarantee-sign/nameless': () => drags((s: {pen: Pt; from: Pt | null}) => (Math.abs(s.pen.y - NAMELESS.y) < 0.01 ? [{...s.pen}, {x: s.pen.x + 0.01, y: 1.2}] : null), 0.8),
  'pocket-check/unpack': () => drags((s: {items: {k: keyof typeof UNPACK.places; p: Pt; in: boolean}[]; at: number}) => { const i = s.items[s.at]; return i && Math.hypot(i.p.x - 0.5, i.p.y - UNPACK.mouth.y) < 0.05 ? [{...i.p}, {...UNPACK.places[i.k]}] : null }, 1.2),
  'lost-scarf/lace': () => drags((s: {phase: string}) => (s.phase === 'stuff' ? [LACE.paper, LACE.mouth] : s.phase === 'loop' ? ring(LACE.knot) : [{x: 0.42, y: 0.55}, {x: 0.42, y: 0.9}]), 0.45),
  'packet-open/envelope': () => drags((s: {phase: keyof typeof OLD & string}) => ((s.phase as string) === 'read' ? null : [{...(OLD[s.phase] as {a: Pt}).a}, {...(OLD[s.phase] as {b: Pt}).b}]), 0.4),
  'keepsake-give/envelope': () => { let p: Pt | null = null; return (s: {p: Pt}, h) => { if (!p) { p = {...NOTE.rest}; h.down(p) } else if (p.y > NOTE.hand.y) { p.y -= 0.012; h.move(p) } } },
  'keepsake-give/megaphone': () => { let p: Pt | null = null; return (s: {tugs: number}, h) => { if (!p) { p = {...MEGA.rest}; h.down(p) } else if (p.y < 0.9) { p.y += 0.02; h.move(p) } else if (s.tugs >= 2) h.up(p) } },
  'keepsake-give/keys': () => drags((s: {p: Pt; kept: number | null}) => [{...s.p}, s.kept === null ? KEYS.pocket : KEYS.palm], 1.6),
  'keepsake-give/scarf': () => { let n = 0, p: {x: number; y: number} = {...KIN.rest}; return (_s: never, h) => { n++; if (n === 2) h.down(KIN.child); if (n === 20) h.down(p, 1); if (n > 20) { p = {x: p.x + (KIN.hands.x - p.x) * 0.1, y: p.y + (KIN.hands.y - p.y) * 0.1}; h.move(p, 1) } } },
}
/* ─────────── a keyboard ─────────── */
const cycle = (s: {cur: number}, want: number, n: number, h: Parameters<Hand>[1], go = 'put') => (s.cur === want ? h.key(go) : h.key((want - s.cur + n) % n <= n / 2 ? 'right' : 'left'))
const BOARD: Record<string, () => Hand> = {
  'drum-tempo/hold-back': () => (s: {hits: number[]; t: number}, h) => { if (wait(s) <= 0) h.key('hit') },
  'who-was-there/room': () => every(12, (h, s: {phase: string; cur: number; friends: {in: boolean; spot: number}[]}) => (s.phase === 'look' ? cycle(s, 2, 3, h) : cycle(s, s.friends.find(f => !f.in)!.spot, 5, h))),
  'radio-dial/sources': () => every(3, (h, s: {knob: number; voices: {x: number; slip: boolean; lies: boolean; says: string | null; cut: boolean}[]}) => {
    const v = s.voices.find(q => !q.slip && q.says) ?? s.voices.find(q => q.lies && !q.cut); if (!v) { h.key('send'); return }
    if (Math.abs(v.x - s.knob) > 0.02) h.key(v.x > s.knob ? 'up' : 'down'); else if (v.slip) h.key('cut')
  }),
  'fanzine-deadline/dictate': () => every(4, (h, s: {lines: {k: string; cut: boolean; read: number}[]; at: number; cur: number}) => { const n = s.lines.findIndex((l, i) => i >= s.at && l.k !== 'fact' && !l.cut && l.read < 0.4); if (n >= 0) h.key(n === s.cur ? 'cut' : n > s.cur ? 'down' : 'up') }),
  'chalk-goal/fog': () => every(3, (h, s: {phase: string; cur: Pt; n: number; spots: {ring: Pt}[]}) => { if (s.phase === 'own') { h.key('put'); return } const q = s.spots[s.n]?.ring; if (!q) return; const dx = q.x - s.cur.x, dy = q.y - s.cur.y; h.key(Math.abs(dx) > 0.03 ? (dx > 0 ? 'right' : 'left') : Math.abs(dy) > 0.025 ? (dy > 0 ? 'down' : 'up') : 'put') }),
  'touchline-mic/silence': () => { let on = false; return (s: {full: boolean}, h) => { if (!on) { on = true; h.key('hold') } else if (s.full) h.key('hold', false) } },
  'encore-beat/words': () => (s: {held: number | null; t: number; beat: number}, h) => { if (s.held !== null) { if (Math.abs(offBeat(s)) < 0.05) h.key('hold', false) } else if (Math.abs(offBeat(s)) > 0.3) h.key('hold') },
  'guarantee-sign/nameless': () => every(20, h => h.key('down')),
  'pocket-check/unpack': () => every(10, (h, s: {cur: number; at: number; items: {k: string}[]}) => cycle(s, ['brush', 'passport', 'jacket', 'tape', 'socks', 'stone'].indexOf(s.items[s.at]!.k), 6, h)),
  'lost-scarf/lace': () => every(20, h => h.key('tie')),
  'packet-open/envelope': () => every(20, h => h.key('open')),
  'keepsake-give/envelope': () => every(20, h => h.key('offer')),
  'keepsake-give/megaphone': () => { let on = false; return (s: {tugs: number}, h) => { if (!on) { on = true; h.key('back') } else if (s.tugs >= 2) h.key('back', false) } },
  'keepsake-give/keys': () => every(12, (h, s: {kept: number | null}) => h.key(s.kept === null ? 'keep' : 'give')),
  'keepsake-give/scarf': () => { let n = 0; return (_s: never, h) => { n++; if (n === 2) h.key('child'); if (n === 30) h.key('offer') } },
}
/** the one-touch way: a tap every so often; the two that are held are tapped when the coach says so */
const TAPS: Record<string, () => Hand> = Object.fromEntries(NAMES.map(id => [id, id === 'touchline-mic/silence'
  ? () => { let on = false; return (s: {full: boolean}, h: Parameters<Hand>[1]) => { if (!on || s.full) { on = true; h.tap() } } }
  : id === 'drum-tempo/hold-back' ? () => (s: {hits: number[]; t: number}, h: Parameters<Hand>[1]) => { if (wait(s) <= 0) h.tap() }
  : () => every(18, h => h.tap())])) as Record<string, () => Hand>

/** what each of them ends on: with a good hand, and with nobody's */
const ENDS: Record<string, {good: string; idle: string; all: string[]}> = {
  'drum-tempo/hold-back': {good: 'held', idle: 'ran', all: ['held', 'ran', 'handed']},
  'who-was-there/room': {good: 'window', idle: 'unseen', all: ['window', 'accused', 'unseen']},
  'radio-dial/sources': {good: 'two', idle: 'dead', all: ['two', 'early', 'dead']},
  'fanzine-deadline/dictate': {good: 'exact', idle: 'named', all: ['exact', 'short', 'named']},
  'chalk-goal/fog': {good: 'owned', idle: 'carried', all: ['owned', 'carried']},
  'touchline-mic/silence': {good: 'forty', idle: 'spoke', all: ['forty', 'breath', 'spoke']},
  'encore-beat/words': {good: 'verse', idle: 'scraps', all: ['verse', 'about', 'scraps']},
  'guarantee-sign/nameless': {good: 'nameless', idle: 'taken', all: ['nameless', 'signed', 'taken']},
  'pocket-check/unpack': {good: 'home', idle: 'packed', all: ['home', 'kept', 'packed']},
  'lost-scarf/lace': {good: 'snug', idle: 'undone', all: ['snug', 'tight', 'undone']},
  'packet-open/envelope': {good: 'whole', idle: 'his', all: ['whole', 'torn', 'his']},
  'keepsake-give/envelope': {good: 'given', idle: 'quiet', all: ['given', 'quiet']},
  'keepsake-give/megaphone': {good: 'passed', idle: 'kept', all: ['passed', 'dropped', 'kept']},
  'keepsake-give/keys': {good: 'one', idle: 'ring', all: ['all', 'one', 'ring']},
  'keepsake-give/scarf': {good: 'half', idle: 'nod', all: ['half', 'sit', 'nod']},
}
const flagOf = (d: VariantDef) => `act:${d.id}:${d.v}`

describe('the fifteen flat scenes', () => {
  it('are the fifteen the script asks for, and each has a hand in this test', () => {
    expect([...NAMES].sort()).toEqual(Object.keys(ENDS).sort())
    for (const t of [GOOD, BOARD, TAPS]) expect(Object.keys(t).sort()).toEqual([...NAMES].sort())
  })
  it.each(NAMES)('%s: a good hand ends it well, on every seed and level', id => {
    for (const seed of [1, 7, 42, 99, 1234]) for (const level of [0, 1, 2]) {
      const {s} = play(open(id, seed, level), GOOD[id]!()), r = actResult(s)
      expect(outOf(s), `${id} seed ${seed} level ${level}`).toBe(ENDS[id]!.good); expect(r.grade, `${id} ${seed}/${level}`).toBe('clean')
    }
  })
  it.each(NAMES)('%s: one button is enough, and so is a keyboard', id => {
    for (const seed of [3, 7, 21]) {
      const t = play(open(id, seed), TAPS[id]!()).s, k = play(open(id, seed), BOARD[id]!()).s
      expect((t as unknown as {done: boolean}).done && (k as unknown as {done: boolean}).done, id).toBe(true)
      expect(ENDS[id]!.all).toContain(outOf(t)); expect(outOf(t), `${id} by taps`).toBe(ENDS[id]!.good)
      expect([ENDS[id]!.good, ...(id === 'encore-beat/words' ? ['about'] : [])], `${id} by keys`).toContain(outOf(k))
    }
  })
  it.each(NAMES)('%s: with nobody’s hand on it it still ends, kindly', id => {
    const {s} = play(open(id), null); expect((s as unknown as {done: boolean}).done).toBe(true); expect(outOf(s)).toBe(ENDS[id]!.idle)
    expect(actResult(s).flags).toHaveProperty([flagOf(variantOf(s)!)], ENDS[id]!.idle)
  })
  it.each(NAMES)('%s: the same life plays the same table again', id => {
    const a = play(open(id, 55), GOOD[id]!()).s, b = play(open(id, 55), GOOD[id]!()).s; expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
  it.each(NAMES)('%s: remembers itself, and never what the plain game remembers', id => {
    const d = variantDef(...(id.split('/') as [string, string]))!, plain = Object.keys(actResult(newAct(d.id as never, {seed: 7})).flags)
    for (const h of [GOOD[id]!(), null]) for (const k of Object.keys(actResult(play(open(id), h).s).flags)) { expect(k.startsWith(flagOf(d)), k).toBe(true); expect(plain).not.toContain(k) }
  })
  it.each(NAMES)('%s: a call that takes the finger away decides nothing', id => {
    const s = open(id), d = variantOf(s)!, g: Fingers = {}; for (let n = 0; n < 40; n++) actStep(s, FRAME)
    const p = d.demo(s as never)[0]!.pts[0]!; variantTouch(d, s as never, g, 'down', p, 1400, 1); variantTouch(d, s as never, g, 'move', {x: p.x + 0.02, y: p.y}, 1450, 1); variantTouch(d, s as never, g, 'cancel', p, 1500, 1)
    expect(outOf(s)).toBeNull(); expect(g).toEqual({one: undefined, two: undefined})
  })
})

describe('the ends that are not the good one', () => {
  const ends = (id: string, hand: Hand, seed = 7) => { const r = play(open(id, seed), hand); expect(ENDS[id]!.all).toContain(outOf(r.s)); return {...r, out: outOf(r.s)} }
  it('hold-back: the drum goes back to its owner', () => {
    let at = 0; expect(ends('drum-tempo/hold-back', (s: {t: number}, h) => { if (s.t < 9) return; if (!at) h.down({x: 0.5, y: 0.7}); else if (at < 12) h.move({x: 0.5 + at * 0.032, y: 0.7 - at * 0.012}); else h.up(HOLD.hand); at++ }).out).toBe('handed')
  })
  it('hold-back: who claps with them runs with them', () => { expect(ends('drum-tempo/hold-back', every(9, h => { h.down(HOLD.skin); h.up(HOLD.skin) })).out).toBe('ran') })
  it('room: he looked at a friend first', () => {
    const good = GOOD['who-was-there/room']!(); let looked = false
    expect(ends('who-was-there/room', (s: {phase: string; pt: number; friends: {p: Pt}[]}, h) => { if (s.phase === 'look' && s.pt > 0.7 && !looked) { looked = true; h.down({x: s.friends[0]!.p.x, y: s.friends[0]!.p.y - 0.12}); return } good(s as never, h) }).out).toBe('accused')
  })
  it('sources: out with the first voice, and never a score', () => { expect(ends('radio-dial/sources', every(5, (h, s: {knob: number; voices: {x: number; slip: boolean; says: string | null}[]}) => { const v = s.voices.find(q => q.says)!; if (v.slip) h.key('send'); else if (Math.abs(v.x - s.knob) > 0.02) h.key(v.x > s.knob ? 'up' : 'down') })).out).toBe('early') })
  it('dictate: the coins run out when only the name is struck', () => { expect(ends('fanzine-deadline/dictate', drags((s: {lines: {k: string; cut: boolean}[]; at: number}) => { const n = s.lines.findIndex((l, i) => i >= s.at && l.k === 'name' && !l.cut); return n < 0 ? null : [{x: 0.2, y: PAD.top + (n + 0.5) * PAD.h}, {x: 0.8, y: PAD.top + (n + 0.5) * PAD.h}] }, 3)).out).toBe('short') })
  it('silence: a finger that slips and comes back is a breath, not a word', () => {
    let k = 0; expect(ends('touchline-mic/silence', (s: {full: boolean; quiet: number}, h) => { if (k === 0) { h.down(SILENCE.mic); k = 1 } else if (k === 1 && s.quiet > 12) { h.up(SILENCE.mic); k = 2 } else if (k > 1 && k < 9) k++; else if (k === 9) { h.down(SILENCE.mic); k = 10 } else if (s.full) h.up(SILENCE.mic) }).out).toBe('breath')
  })
  it('words: the best line is about the man two rows ahead', () => {
    const good = GOOD['encore-beat/words']!(); let mine = false
    expect(ends('encore-beat/words', (s: {held: number | null; words: Parameters<typeof going>[0][]; t: number; beat: number}, h) => { const him = s.words.find(p => p.w === 'him' && p.done === null && going(p, s.t)); if (him && s.held === null) { if (lineX(him, s.t) < 0.8) { mine = true; h.down({x: lineX(him, s.t), y: him.y}) } return } good(s as never, h) }).out).toBe('about'); expect(mine).toBe(true)
  })
  it('nameless: who writes along the line has signed it', () => { expect(ends('guarantee-sign/nameless', drags(() => [{x: NAMELESS.x0, y: NAMELESS.y}, {x: 0.98, y: NAMELESS.y}], 0.5)).out).toBe('signed') })
  it('unpack: the thing he did not know may stay in the bag', () => {
    const good = GOOD['pocket-check/unpack']!(), stay = drags((s: {items: {p: Pt}[]; at: number}) => [{...s.items[s.at]!.p}, {x: 0.5, y: 0.45}, UNPACK.bag], 1)
    expect(ends('pocket-check/unpack', (s: {at: number; laid: number; t: number}, h) => (s.at < 5 ? good(s as never, h) : s.t - s.laid > 0.5 ? stay(s as never, h) : undefined)).out).toBe('kept')
  })
  it('lace: a hand in a hurry is felt in the foot', () => { const good = GOOD['lost-scarf/lace']!(), fast = drags(() => [{x: 0.42, y: 0.5}, {x: 0.42, y: 0.95}], 2.4); expect(ends('lost-scarf/lace', (s: {phase: string}, h) => (s.phase === 'pull' ? fast : good)(s as never, h)).out).toBe('tight') })
  it('envelope: a quick finger tears it, and the last page is still read to its end', () => {
    const r = ends('packet-open/envelope', drags((s: {phase: 'band' | 'flap' | 'draw' | 'fold' | 'read'}) => (s.phase === 'read' ? null : [{...OLD[s.phase].a}, {...OLD[s.phase].b}]), 2)); expect(r.out).toBe('torn'); expect(r.heard).toContain('letter')
    const s = open('packet-open/envelope'); play(s, GOOD['packet-open/envelope']!(), 60); expect((s as unknown as {pt: number}).pt).toBeGreaterThanOrEqual(OLD.readS)
  })
  it('the note: his hand does not come to a thing that is waved, and it can be kept in silence', () => {
    let n = 0; const wave = play(open('keepsake-give/envelope'), (_s: never, h) => { n++; if (n === 1) h.down(NOTE.rest); else h.move({x: NOTE.hand.x + (Math.floor(n / 26) % 2 ? 0.06 : -0.06), y: NOTE.hand.y}) }, 12)
    expect((wave.s as unknown as {rushed: number}).rushed).toBeGreaterThan(0); expect(outOf(wave.s)).toBeNull()
    expect(ends('keepsake-give/envelope', (s: {t: number; held: boolean}, h) => (s.held ? h.move({x: 0.5, y: 0.96}) : h.down(NOTE.rest))).out).toBe('quiet')
  })
  it('megaphone: let go before a hand is there, twice, and it falls', () => { expect(ends('keepsake-give/megaphone', drags((s: {p: Pt}) => (Math.abs(s.p.y - MEGA.rest.y) < 0.03 ? [MEGA.rest, {x: 0.5, y: 0.9}] : null), 1)).out).toBe('dropped') })
  it('keys: the bunch goes over as one, and he takes one off to keep, only one (court 36)', () => {
    type K = {kept: number | null; order: number[]; out: string | null; n: number}
    const s = play(open('keepsake-give/keys'), every(10, h => h.key('keep')), 6).s as unknown as K; expect(s.kept).toBe(0); expect(s.order).not.toContain(0); expect(s.out).toBeNull()
    // one draw to the right is all of them at once
    const all = ends('keepsake-give/keys', every(10, h => h.key('give'))); expect(all.out).toBe('all'); expect(actResult(all.s).flags['act:keepsake-give:keys:kept']).toBe(0)
    // the ones that turn out go round, the first door and the one that never opened anything among them
    let k = 0; const last = ends('keepsake-give/keys', every(10, h => h.key(k++ < 4 ? 'turn' : k === 5 ? 'keep' : 'give'))); expect(last.out).toBe('one'); expect(actResult(last.s).flags['act:keepsake-give:keys:kept']).toBe(KEYS.of); expect(last.barks).toContain('story.act.keepsake-give.keys.bark.k.17')
  })
  it('scarf: the other hand can also ask him to sit; and with one thumb nobody gets lost', () => {
    let n = 0; expect(ends('keepsake-give/scarf', (_s: never, h) => { n++; if (n === 2) h.down(KIN.child); if (n === 15) h.down(KIN.seat, 1) }).out).toBe('sit')
    let on: string | null = null; const one = ends('keepsake-give/scarf', (s: {grip: number; scarf: Pt}, h) => {
      const want = on === 'child' ? (s.grip < 0.99 ? 'child' : 'scarf') : s.grip < 0.45 ? 'child' : 'scarf'
      if (want !== on) { if (on) h.up(on === 'child' ? KIN.child : KIN.hands); on = want; h.down(want === 'child' ? KIN.child : s.scarf) } else if (on === 'scarf') h.move(KIN.hands)
    }); expect(one.out).toBe('half'); expect((one.s as unknown as {slipped: number}).slipped).toBe(0)
  })
})

describe('their words, their picture, their sounds', () => {
  const has = (k: string) => expect(VARIANT_WORDS[k], k).toBeTruthy()
  const KEYS_OF = ['title', 'do', 'scene', 'tap', 'detail', 'stat']
  it('has every word a card needs, and nothing says a word that is not there', () => {
    const used = new Set<string>()
    for (const d of ALL) {
      const id = `${d.id}/${d.v}`, at = `story.act.${d.id}.${d.v}`; for (const k of KEYS_OF) { has(`${at}.${k}`); used.add(`${at}.${k}`) }
      for (const k of d.keys) { has(`${at}.ctl.${k.id}`); used.add(`${at}.ctl.${k.id}`) }
      for (const o of ENDS[id]!.all) { has(`${at}.story.${o}`); used.add(`${at}.story.${o}`) }
      for (const [n, h] of [GOOD[id]!(), BOARD[id]!(), TAPS[id]!(), null].entries()) for (const seed of [2, 7, 11, 31]) {
        const r = play(open(id, seed, n % 3), h ? [GOOD, BOARD, TAPS][n]![id]!() : null); for (const k of [...r.barks, ...r.cues, ...r.hints]) { has(k); used.add(k) }
      }
      has(d.words(open(id) as never).goal)
    }
    // the other way round: every line in the table belongs to a scene that exists
    for (const k of Object.keys(VARIANT_WORDS)) expect(ALL.some(d => k.startsWith(`story.act.${d.id}.${d.v}.`)), k).toBe(true)
    expect(used.size).toBeGreaterThan(200)
  })
  it('every bark, cue and painted word that is written in a scene’s file has its line', () => {
    const dir = 'lib/life/hood/acts/scenes/'
    for (const f of readdirSync(dir)) {
      const src = readFileSync(dir + f, 'utf8'), id = /registerVariant<[^>]+>\(\{\s*id: '([^']+)', v: '([^']+)'/.exec(src); if (!id) continue
      for (const m of src.matchAll(/bark\(s, '([a-z0-9.]+)'\)/g)) has(`story.act.${id[1]}.${id[2]}.bark.${m[1]}`)
      for (const m of src.matchAll(/paintedWord\('([^']+)'\)/g)) has(m[1]!)
      // no colour of its own: the look file only
      expect(src, f).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/)
    }
  })
  it('opens on a line a phone can hold, says no date, no score and no name of a club', () => {
    for (const d of ALL) expect(VARIANT_WORDS[`story.act.${d.id}.${d.v}.do`]!.length, d.v).toBeLessThanOrEqual(28)
    for (const [k, v] of Object.entries(VARIANT_WORDS)) { if (k.includes('.cue.')) expect(v.length, k).toBeLessThanOrEqual(40); expect(v, k).not.toMatch(/\b(19|20)\d\d\b|\d\s*[:–-]\s*\d|hapoel|maccabi|beitar|panathinaikos|olympiacos/i) }
  })
  it('has the other two languages beside it', () => {
    const he = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>, el = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
    const keys = Object.keys(VARIANT_WORDS); if (!keys.some(k => k in he)) return // the dictionaries are filled by the round's own hand
    for (const k of keys) { expect(he[k], `he ${k}`).toBeTruthy(); expect(el[k], `el ${k}`).toBeTruthy(); expect([...(he[k]!.match(/\{\w+\}/g) ?? [])].sort(), k).toEqual([...(VARIANT_WORDS[k]!.match(/\{\w+\}/g) ?? [])].sort()) }
  })
  it.each(NAMES)('%s: makes only sounds that exist, and the shell can read it', id => {
    const r = play(open(id), GOOD[id]!()); for (const e of r.heard) expect(SFX, e).toHaveProperty([e])
    expect(r.heard.length).toBeGreaterThan(3)
    const h = hudOf(r.s); expect(h.progress).toBeGreaterThanOrEqual(0); expect(h.progress).toBeLessThanOrEqual(1)
    const stat = statOf(r.s)!; expect(stat.key).toBe(`story.act.${variantOf(r.s)!.id}.stat`); for (const m of VARIANT_WORDS[`story.act.${id.replace('/', '.')}.stat`]!.match(/\{(\w+)\}/g) ?? []) expect(stat.vars).toHaveProperty([m.slice(1, -1)])
    expect(storyLineOf(id.split('/')[0]!, actResult(r.s))).toBe(`story.act.${id.replace('/', '.')}.story.${ENDS[id]!.good}`)
  })
  it.each(NAMES)('%s: shows its first move by itself, without finishing it', id => {
    const s = open(id, DEMO.seed), d = variantOf(s)!, strokes = d.demo(s as never), before = JSON.stringify(s); let t = 0
    for (const k of strokes) expect(k.at + k.dur, id).toBeLessThanOrEqual(DEMO.loopS + 0.01)
    while (t < DEMO.loopS) { const a = t; t += FRAME; for (const i of demoInputs(strokes, a, t)) actInput(s, i); actStep(s, FRAME) }
    expect(JSON.stringify(s)).not.toBe(before); expect(outOf(s), id).not.toBe(ENDS[id]!.idle)
  })
  it.each(NAMES)('%s: is drawn from its first frame to its last, moving or still', id => {
    const grad = {addColorStop: () => {}}, g = new Proxy({} as Record<string | symbol, unknown>, {get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => grad : k === 'measureText' ? () => ({width: 10}) : k === 'getLineDash' ? () => [] : () => {}), set: (t, k, v) => { t[k] = v; return true }}) as unknown as CanvasRenderingContext2D
    const ink = {bg: 'b', b2: 'b', b3: 'b', cream: 'c', dim: 'd', accent: 'a', line: 'l'}, sc = sceneOf(id.split('/')[0]!)!
    for (const h of [GOOD[id]!(), null]) for (const reduced of [false, true]) { const s = open(id); let n = 0; play(s, (q, hand) => { h?.(q, hand); if (n++ % 25 === 0) sc.draw(g, SCENE_PX.w, SCENE_PX.w / sc.aspect, s, ink, n / 30, {pop: 0, at: null, reduced}) }); sc.draw(g, SCENE_PX.w, SCENE_PX.w / sc.aspect, s, ink, 9, {pop: 0, at: null, reduced}) }
  })
  it('has its own coach line, and the plain games keep theirs', () => {
    for (const id of NAMES) { const c = variantCue(open(id)); expect(c, id).not.toBeNull(); expect(c!.line).not.toMatch(/^story\.|\{/) }
    for (const d of ALL) expect(variantCue(newAct(d.id as never, {seed: 1}))).toBeNull()
    expect(extraDef('keepsake-give')!.id).toBe('keepsake-give')
  })
})
