/**
 * LIFE · the acts in the street — YOU SAY WHEN (`crate-shift`, court of 31.12.2026). Crates of the house drink have to go up,
 * one on another, straight. A crate sways in two hands over the tower; the thumb's way down the glass is the crate's way down,
 * and it is put down as it passes the middle. He may stop a finger's breadth over it and wait for one more swing.
 *
 *   show   the second crate is set by somebody who knows how: the whole game once, before any finger
 *   give   the next one comes off the pile and over the tower
 *   work   it sways, and goes where the thumb goes; a thumb that is lifted lets it float back up, never down
 *   back   it was too far out to sit: the hands take it up again, and it comes back with half the sway
 *   sit    it is down
 *   turn   (a small boy) the tower has passed him: the man takes the crate over, the boy walks round and becomes the one who
 *          says when, with his palm. The same thumb is that palm now
 *   radio  (at twelve) the radio goes on top, and the last crate is his seat
 *   end    it stands with no hands on it, or it stands because somebody is holding it
 *
 * No clock; nothing falls and nothing breaks. What is crooked stays in the picture as a lean, and the next crate can mend it.
 * Heavy ones first, glass on top. Pure and deterministic; `rush-render/acts/stack.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {burst, capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

export const STACK_ID = 'crate-shift'
/** `grown` is what it is when nobody says otherwise: a man, his mate and a wall */
export type Ver = 'grown' | 'kiosk' | 'empties' | 'seat' | 'his'
type Phase = 'show' | 'give' | 'work' | 'back' | 'sit' | 'turn' | 'radio' | 'end'
/** a crate as it is stacked: wall on wall */
export const CRATE = {w: 0.4, h: 0.205, d: 0.3} as const
/** where the tower stands, the single crate that will be his seat, the closed ones, the ones with glass, and where the next is held */
export const TOWER = {u: 0, v: 0.45} as const, SEAT = {u: -0.6, v: 0.45} as const, PILE = {u: 0.66, v: 0.8} as const, GLASS = {u: 1.09, v: 0.8} as const
const HOLD: L3 = {u: 0.52, y: 0.88, v: 0.8}
/** what hangs in the kiosk's window, and the wall it is in */
export const WINDOW = {u: -0.6, y: 1.8, v: 1.75} as const
export const STACK = {base: 2, /** how many go up, by level (the last row is not reached today) */ n: {grown: [5, 5, 5, 5], kiosk: [6, 7, 7, 7], empties: [6, 7, 7, 7], his: [6, 7, 7, 7], seat: [5, 5, 5, 5]} as Readonly<Record<Ver, readonly number[]>>,
  /** the swing: how far (metres), how long (seconds), and how much further with every crate */ A: [0.14, 0.149, 0.167, 0.18], T: [3.3, 2.8, 2.5, 2.3], more: 0.004, /** the last one's first swing is this much slower */ slow: 1.6,
  /** this near to the middle it sits dead straight, and further out than `sits` it does not sit; the first of a round is forgiven more */ flush: [0.024, 0.02, 0.017, 0.015], first: 0.04, sits: 0.1, firstSits: 0.14,
  /** one that came back swings half as far, and never further than it may sit */ half: 0.5, most: 0.095,
  /** how high over the tower it waits, low down and high up (his arms end somewhere) */ wait: [0.32, 0.2], waitAt: [1, 1.4],
  /** metres of the crate's way to one whole glass of the thumb's: upright, lying down */ gain: [1.78, 1.15], /** the crate's weight: slow in the air, at the thumb close over the tower */ soft: 14, stiff: 40,
  /** a thumb faster than this (metres a second) bangs it down: how much of the swing that adds */ bang: 0.75, bangs: 0.1, /** a finger gone: it waits, then floats up */ rest: 0.25, up: 0.6, lower: 0.25, raise: 0.4,
  /** the help stops this far over the tower, and after so long it sets no worse than this */ close: 0.03, patience: 5, kind: 0.05,
  /** arms that hold it low this long begin to shake: so much a second, up to so much */ tired: 4, tire: 0.08, tireMost: 1.35, /** the empties are lighter */ light: 1.15, quick: 0.2,
  /** the lean: over this it has to be held at the end; under this it is straight; from here somebody says he has it */ held: 0.085, true: 0.045, leans: 0.07, /** how it is drawn: radians a metre, and the most */ tilt: 0.61, tiltMost: 0.061,
  show: 2.3, give: 0.55, fetch: 1, far: 1.35, /** this much of it he is on his way to the pile */ goes: 0.42, seat: 1.2, back: 0.4, sit: 0.32, steady: 0.75, turn: 2.1, radio: 1.6, end: 2.8, endSeat: 3.4, /** nobody touched it for so long: a line */ idle: 7} as const

type Set1 = {x: number; true: boolean}
export type StackS = Act3dState & {kind: 'stack'; aspect: number; v: Ver; phase: Phase; pt: number; still: boolean
  /** crates to go up, the one in hand, the tower from the ground (its middles), what sat how, and where the seat came down */ n: number; k: number; xs: number[]; sets: Set1[]; seat: number | null
  /** the one in the air: its bottom, its speed, where the thumb wants it, where it came from */ y: number; vy: number; to: number; was: number; from: L3
  /** its swing: how wide now, seconds of it, where it began, how slow it still is, and how often this one came back */ amp: number; c: number; ph: number; lag: number; backs: number; tire: number; low: number
  down: boolean; py: number; pa: number; ya: number; free: number; btn: 'lower' | 'up' | null; /** the help: brings it close (1), puts it down (2) */ auto: 0 | 1 | 2; autoT: number; touched: boolean; idle: number; fast: boolean
  /** the thumb's speed, evened out, and what it was as it went through the top of the tower */ thumb: number; hit: number; bangs: number; run: number
  /** seconds since the last one was handed over (whoever hands them takes the next off the pile meanwhile) */ gt: number; /** how high the lens is, whether it stands back, and the lean as it is seen */ r: number; back: boolean; tilt: number; shiver: number; turned: boolean; radio: boolean
  said: {key: string; t: number; for: number} | null; last: 'true' | 'off' | null}
/** what the picture is told: every crate where it is drawn (its bottom), and which of them have glass in them */
export type StackScene = {k: 'stack'; v: Ver; phase: Phase; pt: number; n: number; set: number; tower: readonly {at: L3; glass: boolean}[]; seat: readonly L3[]; air: {at: L3; roll: number; glass: boolean; last: boolean} | null; held: {at: L3; glass: boolean; last: boolean} | null; pile: readonly {at: L3; glass: boolean; last: boolean}[]
  tilt: number; shiver: number; top: number; radio: L3 | null; on: number; near: number; way: Way | null; still: boolean; done: boolean; seed: number}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d)
const lv = <T,>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.max(0, n))]!, mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
const bend = (a: L3, b: L3, c: L3, k: number): L3 => mix(mix(a, b, k), mix(b, c, k), k)
const isVer = (v: string | undefined): v is Ver => v === 'kiosk' || v === 'empties' || v === 'seat' || v === 'his'

/* ─── who does what ─── */
/** the tower passes a small boy after his second crate, and they change places */
export const turns = (s: Pick<StackS, 'v'>): boolean => s.v === 'kiosk' || s.v === 'empties'
const child = (s: Pick<StackS, 'v'>) => turns(s) || s.v === 'seat'
export const helperOf = (s: Pick<StackS, 'v'>): 'mate' | 'kiosk' => (s.v === 'grown' ? 'mate' : 'kiosk')
/** nobody hands him this one: whoever lifts takes it off the pile himself */
const fetches = (s: Pick<StackS, 'v'>, k: number) => s.v === 'his' || (turns(s) && k > 2)
/** the last one of the boy of twelve goes down on the pavement */
const onSeat = (s: Pick<StackS, 'v' | 'k' | 'n'>) => s.v === 'seat' && s.k === s.n - 1
/** (the one he is going to sit on is a closed one) */
const glassIn = (s: Pick<StackS, 'v' | 'n'>, k: number) => s.v === 'empties' || (s.v === 'seat' ? k === s.n - 2 : k >= s.n - 2)

/* ─── the tower ─── */
export const topOf = (s: Pick<StackS, 'xs' | 'v' | 'k' | 'n'>): number => (onSeat(s) ? CRATE.h : s.xs.length * CRATE.h)
const baseX = (s: StackS) => (onSeat(s) ? SEAT.u : s.xs[s.xs.length - 1]!)
export const liftAt = (top: number): number => lerp(STACK.wait[0], STACK.wait[1], smooth((top - STACK.waitAt[0]) / (STACK.waitAt[1] - STACK.waitAt[0])))
const waitY = (s: StackS) => topOf(s) + liftAt(topOf(s))
/** how far all that stands over a joint is from the crate under it: the worst one, with its side */
export function leanOf(s: Pick<StackS, 'xs'>): number { let worst = 0, sum = 0; for (let i = s.xs.length - 1; i >= STACK.base; i--) { sum += s.xs[i]!; const d = sum / (s.xs.length - i) - s.xs[i - 1]!; if (Math.abs(d) > Math.abs(worst)) worst = d } return worst }
export type Way = 'stands' | 'held'
export const bangsMost = (s: Pick<StackS, 'n'>): number => Math.min(4, s.n - 2)
export const wayOf = (s: Pick<StackS, 'xs' | 'bangs' | 'n'>): Way => (Math.abs(leanOf(s)) > STACK.held || s.bangs >= bangsMost(s) ? 'held' : 'stands')
export const trues = (s: Pick<StackS, 'sets'>): number => s.sets.filter(x => x.true).length
export const stackStars = (s: StackS): Stars => capped(s, (s.phase !== 'end' || !s.touched ? 0 : wayOf(s) === 'held' ? 1 : Math.abs(leanOf(s)) <= STACK.true && trues(s) * 2 >= s.n ? 3 : 2) as Stars)

/* ─── the swing ─── */
const period = (s: StackS) => lv(STACK.T, s.lv) - (s.v === 'empties' ? STACK.quick : 0)
/** how wide it wants to swing now */
export function widthOf(s: StackS): number {
  const a = (lv(STACK.A, s.lv) + STACK.more * s.k) * (s.v === 'empties' ? STACK.light : 1); return (s.backs ? Math.min(STACK.most, a * STACK.half) * 0.7 ** (s.backs - 1) : a) * s.tire
}
const rate = (s: StackS) => (s.lag > 0 ? 1 / STACK.slow : 1), turnOf = (s: StackS) => (Math.PI * 2 * s.c) / period(s) + s.ph
/** where the crate in the air is over the one under it, and how fast it goes by */
export const swingOf = (s: StackS): number => s.amp * Math.sin(turnOf(s))
export const swingV = (s: StackS): number => (s.amp * Math.cos(turnOf(s)) * Math.PI * 2 * rate(s)) / period(s)
export const flushOf = (s: Pick<StackS, 'k' | 'lv'>): number => (s.k ? lv(STACK.flush, s.lv) : STACK.first), sitsOf = (s: Pick<StackS, 'k'>): number => (s.k ? STACK.sits : STACK.firstSits)

function start(o: {act: StackS['act']; seed: number; level: number; v?: string; still?: boolean; again?: boolean}): StackS {
  const v: Ver = isVer(o.v) ? o.v : 'grown', n = lv(STACK.n[v], o.level)
  const s: StackS = {act: o.act, kind: 'stack', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, aspect: 0.46, v, phase: 'show', pt: 0, still: !!o.still, n, k: 0, xs: [0], sets: [], seat: null,
    y: 0, vy: 0, to: 0, was: 0, from: {...HOLD}, amp: 0, c: 0, ph: 0, lag: 0, backs: 0, tire: 1, low: 0, down: false, py: 0.5, pa: 0.5, ya: 0, free: 0, btn: null, auto: 0, autoT: 0, touched: false, idle: 0, fast: false,
    thumb: 0, hit: 0, bangs: 0, run: 0, gt: 0, r: 0, back: false, tilt: 0, shiver: 9, turned: false, radio: false, said: {key: v === 'his' ? 'his.hi' : 'hi', t: 0.2, for: 2.5}, last: null}
  // (he has seen it done: another go begins with the first one in his hands)
  if (o.again) { s.xs.push(0); s.gt = 9; give(s) }
  return s
}

/* ─── one crate after another ─── */
const say1 = (s: StackS, key: string, sec = 2.2, after = 0) => { s.said = {key, t: s.t + after, for: sec} }
const go = (s: StackS, p: Phase) => { s.phase = p; s.pt = 0 }
/** the next one leaves the pile: its swing is its own, and the lens goes up with the tower */
function give(s: StackS): void {
  const held = nextOf(s); s.from = fetches(s, s.k) || !held ? pileAt(s, s.k) : held.at
  go(s, 'give'); s.gt = 0; swingNew(s); s.r = topOf(s) - STACK.base * CRATE.h; if (onSeat(s)) s.r = 0.35; if (s.k >= 2) s.back = true
}
function swingNew(s: StackS): void { const r = seeded(s.seed * 53 + s.k * 101 + 9); r(); s.ph = r() * Math.PI * 2; s.c = 0; s.amp = 0; s.backs = 0; s.tire = 1; s.low = 0; s.lag = s.k === s.n - 1 ? period(s) * STACK.slow : 0; s.y = waitY(s); s.vy = 0; s.to = s.was = s.y }
/** how far the crate itself has come: one he fetches waits on the pile till he is behind it */
const held1 = (s: StackS): number => { const k = s.pt / giveFor(s); return fetches(s, s.k) ? clamp((k - STACK.goes) / (1 - STACK.goes)) : k }
const giveFor = (s: StackS): number => (onSeat(s) ? STACK.seat : fetches(s, s.k) ? (s.k >= s.n - 2 ? STACK.far : STACK.fetch) : STACK.give)
/** it waits over the tower, and the thumb that is on the glass begins from where it is */
function work(s: StackS): void { go(s, 'work'); s.y = s.to = s.was = s.ya = waitY(s); s.vy = 0; s.pa = s.py; s.thumb = s.hit = 0; s.free = 0; s.idle = 0; s.autoT = 0 }
function next(s: StackS): ActCue[] {
  s.k++; s.auto = 0
  if (s.k >= s.n) { go(s, 'end'); s.down = false; s.btn = null; s.said = null; s.back = true; return [] }
  if (turns(s) && !s.turned && s.k === 2) { const h = nextOf(s); s.from = h ? h.at : pileAt(s, s.k); go(s, 'turn'); s.turned = true; s.back = true; s.r = topOf(s) - STACK.base * CRATE.h; swingNew(s); say1(s, 'where', 1.15, 0.72); return ['flap'] }
  if (onSeat(s) && !s.radio) { go(s, 'radio'); return ['static'] }
  give(s); return ['flap']
}
/** it touches the tower */
function land(s: StackS): ActCue[] {
  const top = topOf(s), bang = s.down && !s.auto && s.hit > STACK.bang; let e = swingOf(s); if (bang) e += STACK.bangs * swingV(s)
  if (s.auto === 2 && s.autoT >= STACK.patience) e = clamp(e, -STACK.kind, STACK.kind)
  s.y = top; s.vy = 0; const ev: ActCue[] = []
  if (bang) { s.shiver = 0; s.run = 0; if (s.k >= 2) s.bangs++; ev.push('bounce'); say1(s, 'bang'); burst(s, 'dust', p3(baseX(s), top, TOWER.v - CRATE.d / 2), 10) }
  if (Math.abs(e) > sitsOf(s)) { go(s, 'back'); s.backs++; s.auto = 0; s.tire = 1; s.low = 0; if (!bang) say1(s, 'back'); return bang ? ev : ['stamp-miss'] }
  const good = !bang && Math.abs(e) <= flushOf(s), x = baseX(s) + (good ? 0 : e), was = Math.abs(leanOf(s)) > STACK.leans
  s.sets.push({x, true: good}); s.last = good ? 'true' : 'off'; if (onSeat(s)) s.seat = x; else s.xs.push(x)
  const leans = Math.abs(leanOf(s)) > STACK.leans; go(s, 'sit'); s.auto = 0
  if (s.v === 'empties') ev.push('coins')
  // (one that sat true says so along the line he was looking at)
  if (good) for (const q of [-1, 1]) burst(s, 'chalk', p3(x + (q * CRATE.w) / 2, top, TOWER.v - CRATE.d / 2), 6)
  if (good) { s.run++; ev.push('stamp', 'click'); if (s.run % 3 === 0) ev.push('whistle'); if (trues(s) === 1) say1(s, 'flush') } else { s.run = 0; if (!bang) { ev.push('mat'); if (s.sets.filter(q => !q.true).length === 1) say1(s, 'off') } }
  if (leans && !was && !bang) say1(s, 'lean', 2.4); if (turns(s) && s.xs.length === 7 && !leans) say1(s, 'high')
  return ev
}

/* ─── the thumb ─── */
const gain = (s: StackS) => STACK.gain[s.aspect > 1 ? 1 : 0]
const hold = (s: StackS, y: number) => { s.ya = s.to = s.y; s.pa = y; s.vy = Math.min(0, s.vy) * 0.3 }
function input(s: StackS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end') { s.down = false; return [] }
  const y = i.p.y
  if (i.k === 'down') { s.down = s.touched = true; s.btn = null; s.auto = 0; s.idle = 0; s.py = s.pa = y; if (s.phase === 'show') s.fast = true; if (s.phase === 'work') { hold(s, y); s.was = s.to; s.thumb = 0 } return [] }
  if (!s.down) return []
  if (i.k === 'up') { s.down = false; letGo(s); return [] }
  s.py = y; s.idle = 0; if (s.phase !== 'work') return []
  // a finger that only rests on the glass does not take the crate back from the help; one that moves does
  if (s.auto) { if (Math.abs(y - s.pa) < 0.025) return []; s.auto = 0; hold(s, y); s.was = s.to }
  const w = waitY(s); s.to = s.ya - (y - s.pa) * gain(s); if (s.to > w) { s.to = s.ya = w; s.pa = y }
  return []
}
/** nothing is holding it down any more: it stays a moment, and floats up */
function letGo(s: StackS): void { if (s.phase !== 'work' || s.auto) return; s.to = s.was = s.y = Math.max(s.y, topOf(s) + 0.002); s.vy = 0; s.free = STACK.rest; s.hit = s.thumb = 0 }
/** the way without drawing: the first press brings it close, where it goes on swinging; the second puts it down */
function tap(s: StackS): ActCue[] {
  if (s.done || s.phase === 'end') return []; s.assist = s.touched = true; s.idle = 0; s.btn = null; s.pa = s.py; if (s.phase === 'show') s.fast = true
  if (s.auto === 1 && s.phase === 'work' && s.y - topOf(s) < STACK.close * 2) { s.auto = 2; return [] }
  if (!s.auto) { s.auto = 1; s.autoT = 0 } return []
}
function press(s: StackS, id: string, on: boolean): ActCue[] {
  if (s.done || s.phase === 'end') return []; const b = id === 'up' ? 'up' as const : 'lower' as const
  if (!on) { if (s.btn === b) { s.btn = null; letGo(s) } return [] }
  s.touched = true; s.idle = 0; s.auto = 0; s.down = false; s.btn = b; if (s.phase === 'show') s.fast = true; if (s.phase === 'work') { s.to = s.was = s.y; s.vy = 0 } return ['tick']
}

function step(s: StackS, dt: number): ActCue[] {
  if (s.done || dt <= 0) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt * (s.phase === 'show' && s.fast ? 2.2 : 1); s.gt += dt; s.shiver = Math.min(9, s.shiver + dt)
  const m = leanOf(s); s.tilt = near(s.tilt, Math.sign(m) * Math.min(STACK.tiltMost, Math.abs(m) * STACK.tilt), dt * 0.12)
  if (s.said && s.t - s.said.t > s.said.for) s.said = null
  if (s.phase === 'end') {
    const e = s.v === 'seat' ? STACK.endSeat : STACK.end, at = (x: number) => s.pt - dt < x && s.pt >= x
    if (wayOf(s) === 'stands') { if (at(1.25)) ev.push('crowd-hush'); if (at(1.75)) ev.push(s.v === 'seat' ? 'tune' : 'clap') } else { if (at(0.8)) ev.push('stamp'); if (at(1.5)) ev.push('mat') }
    if (s.pt >= e) { s.done = true; ev.push('objective') } return ev
  }
  if (s.phase !== 'show' && s.phase !== 'sit') { s.c += dt * rate(s); s.lag = Math.max(0, s.lag - dt); s.amp = near(s.amp, widthOf(s), dt * 0.42) }
  if (s.phase === 'show') { if (s.xs.length === 1 && s.pt >= SHOWN) { s.xs.push(0); ev.push('stamp', 'click') } if (s.pt >= (s.v === 'his' ? SHOWN + 0.35 : STACK.show)) { s.gt = s.v === 'his' ? s.gt : 9; give(s) } return ev }
  if (s.phase === 'give') { if (s.pt >= giveFor(s)) work(s); return ev }
  if (s.phase === 'turn') { if (s.pt >= STACK.turn) { say1(s, 'when', 2.6); s.gt = 9; work(s) } return ev }
  if (s.phase === 'radio') { if (s.pt - dt < SET_DOWN && s.pt >= SET_DOWN) { s.radio = true; ev.push('knob') } if (s.pt >= STACK.radio) give(s); return ev }
  if (s.phase === 'back') { s.y = topOf(s) + liftAt(topOf(s)) * smooth(s.pt / STACK.back); if (s.pt >= STACK.back) work(s); return ev }
  if (s.phase === 'sit') { if (s.pt >= (Math.abs(m) > STACK.leans ? STACK.steady : STACK.sit)) ev.push(...next(s)); return ev }
  /* the work: where the thumb wants it, and the crate after it with its weight */
  const top = topOf(s), w = waitY(s), free = !s.down && !s.btn && !s.auto; s.idle = s.down && !free ? s.idle + dt : free ? s.idle + dt : 0
  if (s.auto) { s.autoT += dt; s.to = s.auto === 1 ? Math.max(top + STACK.close, s.to - dt * 0.7) : Math.max(top - 0.04, s.to - dt * 0.4) }
  else if (s.btn === 'lower') s.to -= STACK.lower * dt; else if (s.btn === 'up') s.to = Math.min(w, s.to + STACK.raise * dt)
  else if (free) { if (s.free > 0) s.free -= dt; else s.to = Math.min(w, s.to + STACK.up * dt) }
  s.thumb += ((s.down && !s.auto ? Math.max(0, s.was - s.to) / dt : 0) - s.thumb) * (1 - Math.exp(-dt / 0.04)); if (s.to > top) s.hit = 0; else if (s.was > top) s.hit = s.thumb; s.was = s.to
  // (its own weight in the air, and none of it in the last centimetre: what he sees is what he sets)
  const o = lerp(STACK.stiff, STACK.soft, smooth((s.y - top - 0.04) / 0.08)), d = s.y - s.to, q = (s.vy + o * d) * dt, f = Math.exp(-o * dt); s.y = s.to + (d + q) * f; s.vy = (s.vy - o * q) * f
  if (s.to > top) { if (s.y < top + 0.002) { s.y = top + 0.002; s.vy = 0 } } else if (s.y <= top + 0.0015 && !free) return [...ev, ...land(s)]
  if (!s.auto && s.y - top < (w - top) * 0.6) { s.low += dt; if (s.low > STACK.tired) s.tire = Math.min(STACK.tireMost, s.tire + STACK.tire * dt) } else { s.low = 0; s.tire = near(s.tire, 1, dt * 0.5) }
  return ev
}

/* ─── where everything is ─── */
/** the moment the first lesson touches, and the one the radio does */
const SHOWN = 1.1, SET_DOWN = 1.25, PICK = {at: 0.45, for: 0.75}
/** crate `k` on the pile: the closed ones on one, the ones with glass beside it, and glass is taken last */
export const pileAt = (s: Pick<StackS, 'n'>, k: number): L3 => (k >= s.n - 2 ? p3(GLASS.u, (s.n - 1 - k) * CRATE.h, GLASS.v) : p3(PILE.u, (s.n - 3 - k) * CRATE.h, PILE.v))
/** what is at height `y` of a tower that leans */
const leanX = (s: StackS, x: number, y: number) => x + s.tilt * y
/** the one that waits in the hands of whoever hands them over */
export function nextOf(s: StackS): {id: number; at: L3; k: number} | null {
  const id = s.phase === 'show' ? 0 : s.k + 1; if (id >= s.n || fetches(s, id) || s.phase === 'end' || s.phase === 'turn') return null
  const t = s.phase === 'show' ? s.pt - 1.55 : s.gt - (s.phase === 'give' && onSeat(s) ? 9 : PICK.at); if (t <= 0) return null
  const k = clamp(t / PICK.for), a = pileAt(s, id); return {id, k, at: p3(lerp(a.u, HOLD.u, smooth((k - 0.25) / 0.75)), lerp(a.y, HOLD.y, smooth(k * 1.5)), lerp(a.v, HOLD.v, smooth(k)))}
}
const overAt = (s: StackS, y: number): L3 => p3(onSeat(s) ? baseX(s) + swingOf(s) : leanX(s, baseX(s) + swingOf(s), Math.min(y, topOf(s))), y, TOWER.v)
/** the crate in the change of hands: to the boy, up before his face, and out of his hands */
const TURN = {got: 0.42, up: 0.85, takes: 1.02, his: 1.42, free: 1.36} as const, EYES = 1.0
function turnAt(s: StackS): L3 {
  const t = s.pt, over = overAt(s, waitY(s)); if (t < TURN.got) return mix(s.from, p3(0, 0.84, 0.46), smooth(t / TURN.got))
  const y = t < TURN.up ? lerp(0.84, EYES, smooth((t - TURN.got) / (TURN.up - TURN.got))) : lerp(EYES, over.y, smooth((t - TURN.his) / 0.45)), wob = Math.sin(t * 13) * 0.016 * smooth((t - TURN.got) / 0.3) * (1 - smooth((t - TURN.takes) / 0.2))
  return p3(lerp(wob, over.u, smooth((t - TURN.his) / (STACK.turn - TURN.his))), y, 0.46 - 0.01 * smooth((t - TURN.his) / 0.4))
}
/** the crate in the air (or going down in the first lesson), as it is drawn */
export function airOf1(s: StackS): L3 | null {
  if (s.phase === 'show') { const k = clamp(s.pt / SHOWN); return s.xs.length > 1 ? null : p3(0.05 * Math.sin((1 - k) * 4.2), CRATE.h + liftAt(0) * (1 - smooth(k)), TOWER.v) }
  if (s.phase === 'work' || s.phase === 'back') return overAt(s, s.y)
  if (s.phase === 'turn') return turnAt(s)
  if (s.phase !== 'give') return null
  const k = held1(s), over = overAt(s, waitY(s)); if (onSeat(s)) return bend(s.from, p3(0.02, 1.12, 1.18), over, smooth(k))
  // (up first, and across when it is over the pile)
  const c = mix(s.from, over, smooth(k)); return p3(c.u, lerp(s.from.y, over.y, smooth(k * 1.35)), c.v)
}
/** the one that has just been put down, as long as there are hands on it */
const downAt = (s: StackS): L3 => { const wasSeat = s.seat !== null && s.k === s.n - 1, x = s.sets[s.sets.length - 1]!.x; return wasSeat ? p3(x, CRATE.h, SEAT.v) : p3(leanX(s, x, (s.xs.length - 1) * CRATE.h), (s.xs.length - 1) * CRATE.h, TOWER.v) }
/** his radio: on the single crate, then on top of the tower; when the tower has to be held, on his knees */
export const RADIO_H = 0.0625
function radioAt(s: StackS): L3 | null {
  if (s.v !== 'seat') return null; const h = s.xs.length * CRATE.h, foot = p3(SEAT.u, CRATE.h + RADIO_H, SEAT.v), top = p3(leanX(s, s.xs[s.xs.length - 1]!, h), h + RADIO_H, TOWER.v)
  if (s.phase === 'radio') return bend(foot, p3(-0.62, 1.75, 0.62), top, smooth((s.pt - 0.42) / (SET_DOWN - 0.42)))
  if (s.phase === 'end' && wayOf(s) === 'held') { const a = seated(s), k = smooth((s.pt - 0.6) / 0.35); return mix(top, p3(a.u - Math.sin(a.face) * 0.29, a.k > 0 ? lerp(1.02, 0.74, a.k) : 1.02, a.v + Math.cos(a.face) * 0.29), k) }
  return s.radio ? top : foot
}
/** a way on foot: points, and when he is at each */
type Leg = readonly [number, number, number, number]
function walk(way: readonly Leg[], t: number): {u: number; v: number; face: number; speed: number} {
  const l = way[way.length - 1]!; if (t <= way[0]![0]) return {u: way[0]![1], v: way[0]![2], face: way[0]![3], speed: 0}; if (t >= l[0]) return {u: l[1], v: l[2], face: l[3], speed: 0}
  const i = way.findIndex(w => w[0] > t), a = way[i - 1]!, b = way[i]!, k = (t - a[0]) / (b[0] - a[0]), e = i === 1 && way.length === 2 ? smooth(k) : i === 1 ? k * k * (2 - k) : i === way.length - 1 ? 1 - (1 - k) * (1 - k) * (1 + k) : k, d = Math.hypot(b[1] - a[1], b[2] - a[2])
  return {u: lerp(a[1], b[1], e), v: lerp(a[2], b[2], e), face: lerp(a[3], b[3], smooth(k)), speed: d < 0.03 ? 0 : clamp(d / (b[0] - a[0]), 0.4, 1.2)}
}
/** facing the street, and at the tower's side: turned to it, a quarter to the lens */
const OUT = Math.PI, ASIDE = Math.PI * 2 - 1.92, SIDE = {u: -0.64, v: 0.36} as const, BY = {u: 0.52, v: 1.17} as const
/** round behind the seat to its front, and down on it */
function seated(s: StackS): {u: number; v: number; face: number; speed: number; k: number} {
  const held = wayOf(s) === 'held', x = s.seat ?? SEAT.u, a = bodyU(x), w = held ? 0.95 : 0.3
  const p = walk([...(held ? [[0, a, 0.8, OUT], [0.4, -0.2, 0.8, OUT]] as Leg[] : []), [w, held ? -0.2 : a, 0.8, OUT], [w + 0.65, -1.1, 0.74, OUT], [w + 1.1, -1.08, 0.14, OUT], [w + 1.5, x, 0.14, OUT - 0.12], [w + 1.9, x, SEAT.v - 0.06, OUT - 0.12]], s.pt); return {...p, k: smooth((s.pt - w - 1.45) / 0.4)}
}

/* ─── bodies ─── */
/** he stands behind what he carries, and does not go the whole way with every swing */
const bodyU = (u: number): number => u - clamp(u * 0.5, -0.06, 0.15), BEHIND = 0.35, GRIP_Y = 0.1
/** knees for what is low: a man has further to go */
const bent = (y: number, small: boolean): number => (small ? 1 - smooth((y - 0.22) / 0.42) : 1 - smooth((y - 0.2) / 0.72))
type Body = ArenaActor
/** two hands on the two short ends, the crate before his belly, his face to the street */
function carries(c: L3, small: boolean, o: {speed?: number; mood?: ArenaActor['pose']['mood']; r?: boolean; l?: boolean; dv?: number; u?: number; v?: number} = {}): Body {
  const y = c.y + lerp(0.15, GRIP_Y, smooth((c.y - 0.2) / 0.2)), dv = o.dv ?? 0
  return {at: p3(o.u ?? bodyU(c.u), 0, o.v ?? c.v + BEHIND), face: OUT, pose: {speed: o.speed ?? 0, mood: o.mood ?? 'neutral', crouch: bent(c.y, small), lookDown: clamp((1.1 - c.y) * 0.45, -0.1, 0.4), grip: 0.5, ...(o.r === false ? {} : {reachR: p3(c.u - CRATE.w / 2, y, c.v + dv)}), ...(o.l === false ? {} : {reachL: p3(c.u + CRATE.w / 2, y, c.v + dv)})}}
}
const stands = (p: {u: number; v: number; face: number; speed: number}, pose: ArenaActor['pose'] = {}): Body => ({at: p3(p.u, 0, p.v), face: p.face, pose: {speed: p.speed, mood: 'neutral', ...pose}})
const at = (u: number, v: number, face = OUT) => ({u, v, face, speed: 0})
/** the palm that says when: flat, as high as the crate's bottom while he can reach that, and lower in the same measure after. The old man's dips as it passes the middle, and that is true */
function palm(s: StackS): L3 {
  if (s.v === 'his') { const k = s.phase === 'work' ? clamp(Math.abs(swingOf(s)) / 0.1) : 1; return p3(-0.4, lerp(1.0, 1.13, smooth(k)), 0.17) }
  const k = clamp((s.y - topOf(s)) / liftAt(topOf(s))), low = Math.min(topOf(s), 0.9); return p3(-0.43, lerp(low, Math.min(low + 0.32, 1.2), k), 0.17)
}
/** the face he makes at how the last one sat */
const face1 = (s: StackS): ArenaActor['pose']['mood'] => (s.phase === 'sit' ? (s.last === 'true' ? 'smile' : 'worried') : s.phase === 'back' ? 'worried' : 'neutral')
/** where whoever lifts stood when he let go of the last one */
const stood = (s: StackS): number => (s.sets.length ? bodyU(downAt(s).u) : 0)
/** whoever lifts this one: from the pile to over the tower, down, and his hands off it */
function lifts(s: StackS, small: boolean): Body {
  const a = airOf1(s)
  if (s.phase === 'sit') { const d = downAt(s), on = s.pt < (Math.abs(leanOf(s)) > STACK.leans ? STACK.steady : STACK.sit) - 0.06; return on ? carries(d, small, {mood: face1(s)}) : stands(at(bodyU(d.u), d.v + BEHIND), {crouch: bent(d.y, small), mood: face1(s)}) }
  if (!a) return stands(at(0, TOWER.v + BEHIND))
  if (s.phase === 'give') { const k = s.pt / giveFor(s)
    // (off the pile by himself: he is behind it before his hands are on it)
    if (fetches(s, s.k)) { const g = clamp(k / STACK.goes), q = smooth(g); return g < 1 ? {at: p3(lerp(stood(s), bodyU(a.u), q), 0, lerp(TOWER.v, a.v, q) + BEHIND), face: OUT, pose: {speed: 1, mood: 'neutral', crouch: bent(a.y, small) * smooth(g * 2 - 1), lookY: OUT - 0.35 * (1 - g), lookDown: 0.2 * g}} : carries(a, small, {speed: k < 0.9 ? 1 : 0}) }
    const u = onSeat(s) ? bodyU(a.u) - 0.1 * (1 - k) : lerp(stood(s), bodyU(a.u), k), v = onSeat(s) ? a.v + BEHIND : TOWER.v + BEHIND, on = k > 0.36
    return on ? carries(a, small, {u, v, dv: -0.05, speed: onSeat(s) ? 1 : 0}) : stands({...at(onSeat(s) ? lerp(stood(s), u, k / 0.36) : u, onSeat(s) ? lerp(TOWER.v + BEHIND, v, k / 0.36) : v), speed: onSeat(s) ? 1 : 0}, {lookY: OUT + 0.45, mood: 'smile'}) }
  return carries(a, small, {mood: face1(s)})
}
/** whoever hands them over: his hands on it until the other has it, then the next one off the pile; he is never empty for long */
function hands(s: StackS): Body {
  const n = nextOf(s), a = airOf1(s)
  if (s.phase === 'give' && !fetches(s, s.k) && a && s.pt / giveFor(s) < 0.5) { const k = s.pt / giveFor(s), c = carries(a, false, {u: lerp(BY.u, onSeat(s) ? BY.u + 0.08 : BY.u - 0.12, k * 2), v: BY.v, dv: 0.06, mood: 'smile'}); return c }
  if (n) return carries(n.at, false, {u: n.at.u - 0.02, v: n.at.v + 0.37, speed: n.k < 1 ? 0.8 : 0, mood: s.said ? 'smile' : s.phase === 'sit' && s.last === 'true' ? 'smile' : 'warm'})
  // (on his way to the pile he has nothing in his hands)
  const id = s.phase === 'show' ? 0 : s.k + 1, k = id < s.n && !fetches(s, id) ? smooth((s.phase === 'show' ? s.pt - 1.2 : s.gt - 0.28) / (s.phase === 'show' ? 0.35 : 0.17)) : 0, to = pileAt(s, id), small = p3(lerp(BY.u, to.u - 0.02, k), 0, BY.v)
  return {at: small, face: OUT, pose: {speed: k > 0 && k < 1 ? 0.8 : 0, mood: s.said || s.last === 'true' ? 'smile' : 'warm', crouch: k * bent(to.y, false), lookY: OUT - 0.35 * (1 - k)}}
}
const gapLook = (s: StackS) => clamp((1.05 - topOf(s)) * 0.5, -0.12, 0.35)
/** the boy (or the old man) at the side of it, with his palm */
function says(s: StackS, p = at(SIDE.u, SIDE.v, ASIDE)): Body { return stands(p, {mood: face1(s) === 'neutral' ? 'warm' : face1(s), lookDown: gapLook(s), flat: 'r', reachR: palm(s)}) }

/** the change of hands: his face goes behind the crate, then all of him; the man has it, and he comes round */
function changeOver(s: StackS): {boy: Body; man: Body} {
  const t = s.pt, c = turnAt(s), L = CRATE.w / 2, y = c.y + GRIP_Y
  const b = walk([[0, stood(s), 0.8, OUT], [0.3, 0, 0.8, OUT], [TURN.takes - 0.12, 0, 0.8, OUT], [TURN.his, -0.36, 0.86, OUT], [1.72, -0.68, 0.72, OUT + 0.6], [STACK.turn - 0.04, SIDE.u, SIDE.v, ASIDE]], t)
  const boy = stands(b, {mood: t < TURN.up ? 'neutral' : t < TURN.free ? 'surprised' : 'smile', grip: 0.5, lookDown: t < TURN.got ? 0.1 : 0, ...(t > 0.16 && t < TURN.free ? {reachR: p3(c.u - L, y, c.v - 0.03)} : t > 1.9 ? {flat: 'r' as const, reachR: palm(s)} : {}), ...(t > 0.16 && t < TURN.takes + 0.1 ? {reachL: p3(c.u + L, y, c.v - 0.03)} : {})})
  const m = walk([[0, BY.u, BY.v, OUT], [0.3, BY.u, BY.v, OUT], [TURN.takes + 0.06, 0.28, 0.86, OUT], [TURN.free - 0.1, 0.26, 0.82, OUT], [1.75, bodyU(c.u), TOWER.v + BEHIND, OUT]], t)
  const man = stands(m, {mood: t > 0.7 ? 'laugh' : 'smile', grip: 0.5, ...(t < 0.24 ? {reachR: p3(c.u - L, y, c.v + 0.06), reachL: p3(c.u + L, y, c.v + 0.06)} : t > TURN.takes + 0.02 ? {reachL: p3(c.u + L, y, c.v + 0.05), ...(t > TURN.free - 0.06 ? {reachR: p3(c.u - L, y, c.v + 0.05)} : {})} : {})}); return {boy, man}
}

/** the last picture: he lets go of it, or he cannot */
function ends(s: StackS): {hero: Body; other: Body} {
  const w = wayOf(s), t = s.pt, his = s.v === 'his', q = his ? -1 : 1, top = s.xs.length * CRATE.h, y = Math.min(1.26, top - 0.12), x = leanX(s, s.xs[s.xs.length - 1]!, y), open = w === 'stands' ? smooth((t - 1.15) / 0.3) : 0
  const from: Leg[] = his ? [[0, SIDE.u, SIDE.v, ASIDE]] : turns(s) ? [[0, stood(s), 0.8, OUT], [0.32, 0.42, 0.82, OUT - 0.5]] : [[0, BY.u, BY.v, OUT], [0.3, 0.5, 0.9, OUT - 0.8]]
  // (one that leans away from him is held from half a step nearer)
  const by = 0.43 * q + clamp(x * 0.6, -0.09, 0.09), o = walk([...from, [0.75, by, 0.45, OUT - q * Math.PI / 2], [1.15, by, 0.45, OUT - q * Math.PI / 2], [1.5, w === 'stands' ? 0.52 * q : by, w === 'stands' ? 0.4 : 0.45, w === 'stands' ? OUT - q * 0.5 : OUT - q * (Math.PI / 2 - 0.12)]], t), on = t > 0.62
  // both arms round it at first, whoever it is; then the hands go up and away from it, and nothing moves. Or they stay
  const near1 = (v: number) => (w === 'held' ? p3(q * Math.max((x - 0.04 * q) * q, o.u * q - 0.4), y, v) : mix(p3(x + 0.16 * q, y, v), p3(o.u + (v < TOWER.v ? 0.32 : -0.2) * q, 1.36, 0.14), open)), lens = near1(TOWER.v - 0.17), back = w === 'held' ? near1(TOWER.v + 0.17) : near1(TOWER.v + 0.17)
  const other = stands(o, {mood: w === 'held' ? (t > 1 ? 'laugh' : 'worried') : open > 0.5 ? 'proud' : 'neutral', lookY: OUT - q * (w === 'held' ? 0.62 : 0.3), lookDown: w === 'held' ? 0.06 : -0.05, ...(on ? {grip: open > 0 ? 0 : 0.35, ...(q > 0 ? {reachL: lens, reachR: back} : {reachR: lens, reachL: back})} : {})})
  const glad = {mood: w === 'held' ? 'laugh' as const : t > 1.5 ? 'proud' as const : 'neutral' as const, lookDown: -0.04}
  if (s.v === 'seat') { const p = seated(s), r = w === 'held' ? radioAt(s) : null, c = Math.cos(p.face) * 0.1, d = Math.sin(p.face) * 0.1
    return {other, hero: {at: p3(p.u, 0.05 * p.k, p.v), face: p.face, pose: {speed: p.speed, mood: p.k > 0 ? (w === 'held' ? 'laugh' : 'smile') : 'neutral', ...(p.k > 0.02 ? {sit: true, lookDown: 0.04} : {}), ...(r && t > 0.42 ? {grip: 0.5, reachR: p3(r.u + c, r.y, r.v + d), reachL: p3(r.u - c, r.y, r.v - d)} : {})}}} }
  const h = turns(s) ? walk([[0, SIDE.u, SIDE.v, ASIDE], [0.5, SIDE.u, SIDE.v, ASIDE], [1.05, -0.56, 0.18, OUT + 0.3]], t) : walk([[0, stood(s), 0.8, OUT], [0.5, -0.56 * q, 0.78, OUT], [1.05, -0.56 * q, 0.18, OUT + 0.3 * q]], t)
  return {other, hero: stands(h, glad)}
}

/** everybody in it: him, and the one he does it with */
function people(s: StackS): {hero: Body; other: Body} {
  if (s.phase === 'end') return ends(s)
  if (s.v === 'his') return {hero: lifts(s, false), other: says(s)}
  if (s.phase === 'show') { const a = airOf1(s), t = s.pt, WAIT = -0.66
    // the lesson: the other one does it, he watches; then each goes to his place
    const other = a ? carries(a, false, {mood: 'smile'}) : t < 1.55 ? stands(walk([[1.15, 0, 0.8, OUT], [1.55, pileAt(s, 0).u - 0.02, BY.v, OUT]], t), {mood: 'smile'}) : hands(s)
    return {other, hero: stands(walk([[0, WAIT, 0.6, ASIDE], [1.35, WAIT, 0.6, ASIDE], [2.2, 0, 0.8, OUT]], t), {mood: t < SHOWN ? 'neutral' : 'smile', lookDown: 0.12})} }
  if (s.phase === 'turn') { const {boy, man} = changeOver(s); return {hero: boy, other: man} }
  if (turns(s) && s.k >= 2) return {hero: says(s), other: lifts(s, false)}
  if (s.phase === 'radio') { const r = radioAt(s)!, t = s.pt, on = t > 0.3 && t < SET_DOWN + 0.06, u = t < 0.42 ? lerp(stood(s), -0.45, smooth(t / 0.38)) : bodyU(r.u), v = TOWER.v + BEHIND
    return {other: hands(s), hero: {at: p3(u, 0, v), face: OUT, pose: {speed: t < 0.38 || (t > 0.7 && on) ? 0.8 : 0, mood: 'smile', crouch: on || t < 0.4 ? bent(r.y - 0.1, true) * smooth(t / 0.3) : 0, lookDown: 0.1, ...(on ? {grip: 0.5, reachR: p3(r.u - 0.1, r.y, r.v), reachL: p3(r.u + 0.1, r.y, r.v)} : {})}}} }
  return {hero: lifts(s, child(s)), other: hands(s)}
}
const hero = (s: StackS): ArenaActor => people(s).hero
const cast = (s: StackS): (ArenaActor & {who: string})[] => [{who: helperOf(s), ...people(s).other}]

/* ─── the picture ─── */
/** straight at it, and nearer while it is low; it goes up with the tower between two crates and never under a thumb. For the seat it turns to it */
export function stackCam(s: Pick<StackS, 'r' | 'back' | 'v' | 'still'> & {phase?: Phase}, aspect: number): ArenaCam {
  const tall = aspect < 1, away = s.back ? 1 : 0, low = s.v === 'seat' && s.r === 0.35, side = turns(s) && away ? -0.1 : low ? -0.26 : 0
  return {at: p3(side, 1.2 + 0.4 * s.r, tall ? lerp(-2.4, -2.8, away) : lerp(-2.55, -2.95, away)), look: p3(side, (tall ? 0.66 : 0.72) + 0.5 * s.r, TOWER.v), fov: tall ? 59 : 46, rate: s.still ? 60 : 4.5}
}
const firstOn = (s: StackS): number => { const n = nextOf(s); return n ? n.id + 1 : s.phase === 'show' ? 0 : s.k + 1 }
function scene(s: StackS): StackScene {
  const a = airOf1(s), h = nextOf(s), last = (k: number) => k === s.n - 1, k = s.phase === 'show' ? -1 : s.k
  return {k: 'stack', v: s.v, phase: s.phase, pt: s.pt, n: s.n, set: s.sets.length, tilt: s.tilt, shiver: s.shiver, top: s.xs.length * CRATE.h, near: s.phase === 'work' ? s.y - topOf(s) : 9, on: s.sets.length / s.n, radio: radioAt(s), way: s.phase === 'end' ? wayOf(s) : null, still: s.still, done: s.done, seed: s.seed,
    tower: s.xs.map((x, i) => ({at: p3(leanX(s, x, i * CRATE.h), i * CRATE.h, TOWER.v), glass: i >= STACK.base && glassIn(s, i - STACK.base)})), seat: s.v === 'seat' ? [p3(SEAT.u, 0, SEAT.v), ...(s.seat === null ? [] : [p3(s.seat, CRATE.h, SEAT.v)])] : [],
    air: a && {at: a, roll: s.tilt * (onSeat(s) || s.phase === 'show' ? 0 : 1) + (s.phase === 'work' || s.phase === 'back' ? swingV(s) * 0.08 : 0), glass: k >= 0 && glassIn(s, k), last: last(k)}, held: h && {at: h.at, glass: glassIn(s, h.id), last: last(h.id)}, pile: Array.from({length: Math.max(0, s.n - firstOn(s))}, (_, i) => { const j = firstOn(s) + i; return {at: pileAt(s, j), glass: glassIn(s, j), last: last(j)} })}
}

const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: StackS): FilmShot[] {
  const c = stackCam(s, s.aspect), tall = s.aspect < 1
  // what it is for: over his shoulder, up to the shirt in the window. At twelve, the radio; for a man, how much of it there is
  const first = turns(s) || s.v === 'his' ? shot(2, [p3(-0.98, 1.2, -1.15), p3(WINDOW.u - 0.02, 1.52, WINDOW.v), tall ? 44 : 30], [p3(-0.9, 1.28, -0.85), p3(WINDOW.u, 1.62, WINDOW.v), tall ? 42 : 28], 'step')
    : s.v === 'seat' ? shot(2, [p3(-1.25, 0.72, -0.95), p3(-0.57, 0.42, 0.45), tall ? 42 : 28], [p3(-1.05, 0.66, -0.75), p3(-0.58, 0.4, 0.45), tall ? 40 : 27], 'static')
      : shot(2, [p3(1.55, 1.05, -1.9), p3(0.62, 0.62, 0.8), tall ? 56 : 38], [p3(1.35, 1.1, -1.8), p3(0.5, 0.7, 0.8), tall ? 56 : 38], 'stamp')
  return [first, shot(2, [p3(-1.35, 1.35, -2.5), p3(-0.12, 0.92, 0.55), tall ? 56 : 40], [c.at, c.look, c.fov], 'step')]
}
function exit(s: StackS, h: L3, good: boolean): FilmShot[] {
  const tall = s.aspect < 1, q = Math.sign(h.u || -1), w = good ? wayOf(s) : 'held'
  // it stands: him, all of it and whoever helped, and the lens draws back to see how high. It is held: from the other side, nearer and nearer, on the two of them
  return w === 'stands' ? [shot(6, [p3(0.3 * q, 1.02, -2.4), p3(0.02 * q, 1.16, 0.35), tall ? 61 : 36], [p3(0.08 * q, 1.12, -2.85), p3(0, 1.2, 0.35), tall ? 58 : 38])]
    : [shot(6, [p3(-0.62 * q, 1.3, -2.75), p3(0, 1.08, 0.35), tall ? 60 : 38], [p3(-0.42 * q, 1.24, -2.35), p3(0, 1.12, 0.35), tall ? 62 : 38])]
}

const K = 'story.act3d.stack', A = `story.act.${STACK_ID}`
const WORDS: PlugWords = {
  [`${A}.title`]: 'Crate On Crate', [`${A}.title.kiosk`]: 'You Say When', [`${A}.title.empties`]: 'You Say When', [`${A}.title.his`]: 'You Say When',
  [`${A}.cut.1`]: 'All of it has to go up', [`${A}.cut.2`]: 'Heavy below, glass on top',
  [`${A}.cut.1.kiosk`]: 'There it is, in the window', [`${A}.cut.1.empties`]: 'There it is, in the window', [`${A}.cut.1.seat`]: 'The match is on the radio', [`${A}.cut.2.seat`]: 'First, somewhere to put it', [`${A}.cut.1.his`]: 'Same kiosk, same crates', [`${A}.cut.2.his`]: 'Now you do the lifting',
  [`${A}.story.stands`]: 'It stands, and nobody has a hand on it.', [`${A}.story.held`]: 'One of you can’t let go. You both laugh till it shakes.',
  [`${A}.story.stands.kiosk`]: 'It stands with no hands on it, taller than you.', [`${A}.story.stands.empties`]: 'It stands with no hands on it, taller than you.', [`${A}.story.held.kiosk`]: 'He can’t let go. You laugh till it shakes.', [`${A}.story.held.empties`]: 'He can’t let go. You laugh till it shakes.',
  [`${A}.story.stands.seat`]: 'The last one is yours. The voice comes in clear.', [`${A}.story.held.seat`]: 'He holds the tower, you hold the radio. You hear every word.',
  'story.act3d.do.crate-shift': 'Straight, all the way up', 'story.act3d.do.crate-shift.kiosk': 'Stack them higher than you', 'story.act3d.do.crate-shift.empties': 'Stack them higher than you', 'story.act3d.do.crate-shift.seat': 'Stack a place for the radio',
  'story.act3d.how.stack': 'Slide down to lower it. Touch when it’s straight.', 'story.act3d.tap.stack': 'Bring it close for me', 'story.act3d.score.stack': 'crates up', 'story.act3d.stat.stack': 'Dead straight: {n} of {of}',
  [`${K}.goal.lift`]: 'Put it down as it passes the middle', [`${K}.goal.when`]: 'Now you say when', [`${K}.goal.seat`]: 'The last one is your seat', [`${K}.goal.end`]: 'Hands off',
  [`${K}.hint`]: 'Stop just over it, and wait for one more swing.', [`${K}.ctl.lower`]: 'Lower it', [`${K}.ctl.up`]: 'Up a bit',
  [`${K}.say.hi`]: '“Slow hands. It’s a heavy one.”', [`${K}.say.his.hi`]: '“My back’s gone. My eye isn’t.”', [`${K}.say.flush`]: '“Click. Hear that?”', [`${K}.say.off`]: '“It sits. It also leans.”', [`${K}.say.back`]: '“Not there. Once more.”', [`${K}.say.bang`]: '“Softer. It’s a crate, not a goal kick.”',
  [`${K}.say.where`]: '“Where did everything go?”', [`${K}.say.when`]: '“You can see it. You say when.”', [`${K}.say.high`]: '“It’s taller than you now.”', [`${K}.say.lean`]: '“I’ve got it. Keep going.”',
  [`${K}.say.end.stands`]: '“No hands. Look at that.”', [`${K}.say.end.held`]: '“Bring me lunch. I live here now.”', [`${K}.say.seat.stands`]: '“Front row. Don’t tell anyone.”', [`${K}.say.seat.held`]: '“You hold the radio. I hold this.”', [`${K}.say.his.stands`]: '“Straight. You remembered.”',
  'story.act.cue.stack-down': 'Slide down, slowly', 'story.act.cue.stack-wait': 'Wait for the middle', 'story.act.cue.stack-higher': 'Lift, and start higher', 'story.act.cue.stack-palm': 'He follows your hand down', 'story.act.cue.stack-touch': 'Straight? Press once more',
}
function say(s: StackS): {key: string; who: string} | null {
  if (s.phase === 'end') { const w = wayOf(s); return s.pt < (s.v === 'seat' ? 2 : 1.35) ? null : {key: `${K}.say.${s.v === 'seat' ? `seat.${w}` : s.v === 'his' && w === 'stands' ? 'his.stands' : `end.${w}`}`, who: helperOf(s)} }
  return s.said && s.t >= s.said.t ? {key: `${K}.say.${s.said.key}`, who: s.said.key === 'where' ? 'hero' : helperOf(s)} : null
}
type Say = (key: string) => string
function cue(s: StackS, L: Say): {line: string; hot?: boolean} {
  if (s.phase !== 'work') return {line: ''}; const over = s.y - topOf(s)
  if (s.auto) return {line: s.auto === 1 && over < 0.05 ? L('stack-touch') : ''}
  if (s.down && s.py > 0.85 && over > 0.03) return {line: L('stack-higher'), hot: true}
  if (s.idle > STACK.idle) return {line: L(over < 0.12 ? 'stack-wait' : 'stack-down'), hot: true}
  if (turns(s) && s.k === 2) return {line: over < 0.09 ? '' : L('stack-palm')}
  return s.k > 1 ? {line: ''} : {line: L(over < 0.09 ? 'stack-wait' : 'stack-down')}
}

export const STACK_PLUG = plug<StackS>({
  id: STACK_ID, kind: 'stack', home: 'street', family: 'hands', calm: true, track: 'cobblestones-and-saltwater', demo: 1e9, words: WORDS, cancel: s => { s.down = false; s.btn = null; letGo(s) },
  guide: ['Stack them', 'Slide down to lower it. Touch when it’s straight.', 'The crate goes down with your thumb. Stop just over the tower and wait for the middle. Lift your thumb and it only floats back up. Nothing falls.'],
  controls: [{id: 'up', label: `${K}.ctl.up`, hold: true, keys: ['ArrowUp', 'w']}, {id: 'lower', label: `${K}.ctl.lower`, hold: true, keys: ['ArrowDown', ' ', 'Enter']}],
  shows: s => s.phase !== 'end', press, value: (s, id) => (id === 'lower' && s.phase === 'work' ? clamp(1 - (s.y - topOf(s)) / liftAt(topOf(s))) : null),
  cue: (s, L) => cue(s, L), count: s => ({n: s.sets.length, of: s.n}), stat: s => ({key: 'story.act3d.stat.stack', vars: {n: String(trues(s)), of: String(s.n)}}),
  entry, exit: (s, h, good) => exit(s, h, good), under: s => s.aspect > 1, air: () => null,
  def: {
    kind: 'stack', start, step, input, tap, stars: stackStars,
    result: s => resultOf(stackStars(s), s.phase !== 'end' ? {} : {'act:tower:end': wayOf(s), 'script:F13:van': wayOf(s) === 'stands' ? 'whole' : 'behind', 'script:F13:dropped': 0}),
    words: s => ({goal: `${K}.goal.${s.phase === 'end' ? 'end' : onSeat(s) ? 'seat' : turns(s) && s.k >= 2 && s.phase !== 'turn' ? 'when' : 'lift'}`, hint: `${K}.hint`}),
    say, meter: s => s.sets.length / s.n, plane: () => null, scene, hero, cast, cam: stackCam, score: s => s.sets.length, clock: s => (s.v === 'his' ? 18 * 60 : 16 * 60 + 40),
  },
})
