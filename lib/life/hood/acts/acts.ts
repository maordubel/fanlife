/**
 * LIFE · the hood — THE ACTS: the book's activities played as the real thing on touch, at the level of the wall
 * (`spray.ts`). Pure and deterministic (a seed, no dice); the card (`components/clubs/life/hood/ActCard.tsx`) draws what
 * this says and feeds it his finger. Every act:
 *   · a real physical verb (turn a dial and lift an aerial, swipe a pass, pull on the count, slide coins, peel a seam,
 *     clap the echo, run a finger down a timetable), one goal, 20–60 seconds;
 *   · a TAP way that needs no steady hand or timing (`tap`), so nobody is locked out;
 *   · a visual cue for every sound (a meter, a pulse, a glow), an in-scene hint after a stall (`hint`);
 *   · sound by name through `cue.ts` (the flow agent's `sfx(name)` when it lands);
 *   · a result that is an object or a memory the story reads later (`ActResult.flags`, `keep`), never a score on screen.
 * Coordinates are 0..1 across the card (x right, y down).
 */
import type {ActId} from '../story/script/types'
import {cardInput, cardMeter, cardResult, cardStep, cardTap, cardWords, newCardAct, type CardActState, type CardCue} from './cards'

export type ActCue = 'static' | 'tune' | 'kick' | 'bounce' | 'clap' | 'tick' | 'coins' | 'page' | 'sticker' | 'reveal' | 'objective' | 'keep' | 'door' | 'bus' | 'crowd-roar' | 'whistle' | 'gauge-down' | CardCue
export type Pt = {x: number; y: number}
export type ActInput = {k: 'down' | 'move' | 'up'; p: Pt; t: number}
export type ActGrade = 'clean' | 'part'
export type ActResult = {grade: ActGrade; flags: Record<string, string | number | boolean>; keep: string | null}

/** one seeded number generator (a fixed sequence per seed) */
export const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }

/* ─────────── RADIO DIAL · OPEN.03: turn the dial, lift the aerial, hold the station two beats ─────────── */
export type Radio = {act: 'radio-dial'; t: number; dial: number; aerial: number; station: number; signal: number; held: number; best: number; losses: number; wasClear: boolean; mumHolds: boolean; done: boolean; grabbed: 'dial' | 'aerial' | null}
export const RADIO = {holdS: 1.6, clearAt: 0.78, lostAt: 0.3, width: 0.045, limitS: 45, dialBand: 0.62} as const
export function radio(seed: number): Radio {
  const r = seeded(seed)
  return {act: 'radio-dial', t: 0, dial: 0.08, aerial: 0.2, station: 0.35 + r() * 0.5, signal: 0, held: 0, best: 0, losses: 0, wasClear: false, mumHolds: false, done: false, grabbed: null}
}
/** the signal: how near the dial is to the station (it drifts a hair), times how high the aerial is (Mum's hand is the highest) */
export const radioSignal = (s: Pick<Radio, 'dial' | 'aerial' | 'station' | 't' | 'mumHolds'>): number => {
  const drift = Math.sin(s.t * 0.7) * 0.012
  return Math.exp(-(((s.dial - s.station - drift) / RADIO.width) ** 2)) * (0.35 + 0.65 * (s.mumHolds ? 1 : s.aerial))
}
function radioStep(s: Radio, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  s.signal = radioSignal(s); s.best = Math.max(s.best, s.signal)
  if (s.signal >= RADIO.clearAt) { if (!s.wasClear) ev.push('tune'); s.wasClear = true; s.held += dt; if (s.held >= RADIO.holdS) { s.done = true; ev.push('objective') } }
  else { if (s.wasClear && s.signal < RADIO.lostAt) { s.losses++; s.wasClear = false; ev.push('static'); if (s.losses >= 2 && !s.mumHolds) { s.mumHolds = true; ev.push('reveal') } } s.held = 0 }
  // the aerial sags back if nobody holds it
  if (s.grabbed !== 'aerial' && !s.mumHolds) s.aerial = Math.max(0.15, s.aerial - dt * 0.05)
  if (s.t >= RADIO.limitS) s.done = true
  return ev
}
function radioInput(s: Radio, i: ActInput): ActCue[] {
  if (i.k === 'up') { s.grabbed = null; return [] }
  if (i.k === 'down') s.grabbed = i.p.y > RADIO.dialBand ? 'dial' : 'aerial'
  if (s.grabbed === 'dial') s.dial = Math.min(1, Math.max(0, i.p.x))
  else if (s.grabbed === 'aerial') s.aerial = Math.min(1, Math.max(0, 1 - i.p.y / RADIO.dialBand))
  return radioSignal(s) < 0.15 ? ['static'] : []
}
/** the tap way: each tap turns the dial a notch toward the hiss getting thinner, and lifts the aerial a little */
function radioTap(s: Radio): ActCue[] {
  const dir = Math.sign(s.station - s.dial) || 1
  s.dial = Math.min(1, Math.max(0, s.dial + dir * Math.min(0.06, Math.abs(s.station - s.dial)))); s.aerial = Math.min(1, s.aerial + 0.25)
  return ['tick']
}
const radioResult = (s: Radio): ActResult => ({
  grade: s.held >= RADIO.holdS && !s.mumHolds ? 'clean' : 'part',
  flags: {'script:OPEN:station': s.held >= RADIO.holdS ? (s.mumHolds ? 'with-mum' : 'clear') : 'hiss', ...(s.mumHolds ? {'script:OPEN:mum-held': true} : {})},
  keep: null,
})

/* ─────────── FIRST TOUCH · OPEN.04: swipe the ball to a runner, or between two jackets past the keeper ─────────── */
export type Kick = {act: 'first-touch'; t: number; mode: 'pass' | 'shoot'; ball: Pt; vel: Pt; moving: boolean; runner: Pt; keeper: number; tries: number; hits: number; last: 'assist' | 'score' | 'miss' | null; swipe: {p: Pt; t: number} | null; done: boolean}
export const KICK = {tries: 3, posts: [0.36, 0.64] as const, line: 0.1, runnerY: 0.32, ballY: 0.86, limitS: 50} as const
export const kick = (mode: 'pass' | 'shoot'): Kick => ({act: 'first-touch', t: 0, mode, ball: {x: 0.5, y: KICK.ballY}, vel: {x: 0, y: 0}, moving: false, runner: {x: 0.2, y: KICK.runnerY}, keeper: 0.5, tries: 0, hits: 0, last: null, swipe: null, done: false})
function kickStep(s: Kick, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  // the runner jogs across and back; the keeper "looks right" a beat before he goes left (the older boy's clue)
  s.runner.x = 0.5 + Math.sin(s.t * 0.9) * 0.32
  s.keeper = 0.5 + Math.sin(s.t * 1.3 + 1.2) * 0.1
  if (s.moving) {
    s.ball.x += s.vel.x * dt; s.ball.y += s.vel.y * dt; s.vel.x *= 1 - dt * 0.6; s.vel.y *= 1 - dt * 0.6
    if (s.mode === 'pass' && Math.hypot(s.ball.x - s.runner.x, s.ball.y - s.runner.y) < 0.07) return end(s, 'assist', ev)
    if (s.ball.y <= KICK.line) {
      const inGoal = s.ball.x > KICK.posts[0] && s.ball.x < KICK.posts[1], saved = Math.abs(s.ball.x - s.keeper) < 0.06
      return end(s, s.mode === 'shoot' && inGoal && !saved ? 'score' : 'miss', ev)
    }
    if (s.ball.x < 0 || s.ball.x > 1 || Math.hypot(s.vel.x, s.vel.y) < 0.05) return end(s, 'miss', ev)
  }
  if (s.t >= KICK.limitS) s.done = true
  return ev
}
function end(s: Kick, how: 'assist' | 'score' | 'miss', ev: ActCue[]): ActCue[] {
  s.moving = false; s.tries++; s.last = how; if (how !== 'miss') s.hits++
  ev.push(how === 'miss' ? 'bounce' : 'crowd-roar')
  s.ball = {x: 0.5, y: KICK.ballY}; s.vel = {x: 0, y: 0}
  if (s.tries >= KICK.tries) s.done = true
  return ev
}
const strike = (s: Kick, to: Pt, speed: number): ActCue[] => {
  const dx = to.x - s.ball.x, dy = to.y - s.ball.y, d = Math.hypot(dx, dy) || 1
  s.vel = {x: (dx / d) * speed, y: (dy / d) * speed}; s.moving = true
  return ['kick']
}
function kickInput(s: Kick, i: ActInput): ActCue[] {
  if (s.moving || s.done) return []
  if (i.k === 'down') { s.swipe = {p: i.p, t: i.t}; return [] }
  if (i.k !== 'up' || !s.swipe) return []
  const dt = Math.max(0.05, (i.t - s.swipe.t) / 1000), dx = i.p.x - s.swipe.p.x, dy = i.p.y - s.swipe.p.y, len = Math.hypot(dx, dy)
  s.swipe = null
  if (len < 0.04 || dy > 0) return []
  // a fast flick is a hard ball; a lazy one dies on the concrete
  return strike(s, {x: s.ball.x + dx / len, y: s.ball.y + dy / len}, Math.min(2.4, Math.max(0.6, len / dt)))
}
/** the tap way: the ball goes where he taps, at a fair pace (leading the runner is still his to judge) */
const kickTap = (s: Kick, at: Pt): ActCue[] => (s.moving || s.done ? [] : strike(s, at, 1.5))
const kickResult = (s: Kick): ActResult => ({
  grade: s.hits > 0 ? 'clean' : 'part',
  flags: {'script:OPEN:first-touch': s.hits > 0 ? (s.mode === 'pass' ? 'assist' : 'score') : 'recovered', 'script:OPEN:touches': s.hits},
  keep: null,
})

/* ─────────── DRAWER PULL · F01: pull on the count of two, together ─────────── */
export type Drawer = {act: 'drawer-pull'; t: number; stuck: number; pulls: number; jams: number; pulling: Pt | null; done: boolean; thing: string}
export const DRAWER = {beatS: 0.9, window: 0.22, onBeat: 0.26, offBeat: 0.04, limitS: 35} as const
export const DRAWER_THINGS = ['stub', 'badge', 'photo', 'pennant'] as const
export const drawer = (seed: number): Drawer => ({act: 'drawer-pull', t: 0, stuck: 1, pulls: 0, jams: 0, pulling: null, done: false, thing: DRAWER_THINGS[Math.floor(seeded(seed)() * DRAWER_THINGS.length)]!})
/** how near the count of two he is: 0 on the beat, 0.5 between */
export const beatOff = (t: number, beat: number): number => { const f = (t / beat) % 1; return Math.min(f, 1 - f) }
function drawerPull(s: Drawer): ActCue[] {
  if (s.done) return []
  s.pulls++
  const on = beatOff(s.t, DRAWER.beatS) <= DRAWER.window
  s.stuck = Math.max(0, s.stuck - (on ? DRAWER.onBeat : DRAWER.offBeat))
  if (!on) s.jams++
  if (s.stuck <= 0) { s.done = true; return ['door', 'reveal'] }
  return [on ? 'tick' : 'bounce']
}
function drawerStep(s: Drawer, dt: number): ActCue[] { if (s.done) return []; const was = Math.floor(s.t / DRAWER.beatS); s.t += dt; if (s.t >= DRAWER.limitS) { s.stuck = 0; s.done = true } return Math.floor(s.t / DRAWER.beatS) !== was ? ['tick'] : [] }
function drawerInput(s: Drawer, i: ActInput): ActCue[] {
  if (i.k === 'down') { s.pulling = i.p; return [] }
  // a pull is a drag toward him (down the card)
  if (i.k === 'up' && s.pulling) { const d = i.p.y - s.pulling.y; s.pulling = null; return d > 0.08 ? drawerPull(s) : [] }
  return []
}
/** the tap way: a tap is a pull, and the count is forgiving (half the beat counts) */
const drawerTap = (s: Drawer): ActCue[] => { const on = beatOff(s.t, DRAWER.beatS) <= 0.45; if (on) s.t = Math.round(s.t / DRAWER.beatS) * DRAWER.beatS; return drawerPull(s) }
const drawerResult = (s: Drawer): ActResult => ({grade: s.jams <= 2 ? 'clean' : 'part', flags: {'script:F01:thing': s.thing, 'script:F01:pulls': s.pulls}, keep: null})

/* ─────────── COIN COUNT · F03: tip the tin out, lay the coins in a row against the price card ─────────── */
export type Coin = {id: number; v: 1 | 2; p: Pt; onSill: boolean}
export type Coins = {act: 'coin-count'; t: number; coins: Coin[]; price: number; held: number | null; dropped: number; done: boolean}
export const COINS = {sillY: 0.72, price: 6, limitS: 40} as const
export function coins(seed: number): Coins {
  const r = seeded(seed), n = 3 + Math.floor(r() * 2)
  const list: Coin[] = Array.from({length: n}, (_, i) => ({id: i, v: (r() < 0.5 ? 1 : 2) as 1 | 2, p: {x: 0.2 + r() * 0.6, y: 0.18 + r() * 0.3}, onSill: false}))
  return {act: 'coin-count', t: 0, coins: list, price: COINS.price, held: null, dropped: 0, done: false}
}
export const onSill = (s: Coins): number => s.coins.filter(c => c.onSill).reduce((a, c) => a + c.v, 0)
/** the gap: what the card asks minus what is on the sill (a number, not a feeling) */
export const gapOf = (s: Coins): number => Math.max(0, s.price - onSill(s))
function coinsInput(s: Coins, i: ActInput): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { const c = s.coins.find(c => !c.onSill && Math.hypot(c.p.x - i.p.x, c.p.y - i.p.y) < 0.07); s.held = c?.id ?? null; return c ? ['coins'] : [] }
  const c = s.held === null ? null : s.coins[s.held]!
  if (!c) return []
  if (i.k === 'move') { c.p = {...i.p}; return [] }
  s.held = null
  return place(s, c, i.p.y >= COINS.sillY - 0.06)
}
function place(s: Coins, c: Coin, ok: boolean): ActCue[] {
  if (!ok) { s.dropped++; c.p = {x: c.p.x, y: 0.3}; return ['bounce'] }
  c.onSill = true; c.p = {x: 0.12 + s.coins.filter(k => k.onSill).length * 0.13, y: COINS.sillY + 0.08}
  if (s.coins.every(k => k.onSill)) { s.done = true; return ['coins', 'objective'] }
  return ['coins']
}
const coinsTap = (s: Coins): ActCue[] => { const c = s.coins.find(k => !k.onSill); return c ? place(s, c, true) : [] }
const coinsStep = (s: Coins, dt: number): ActCue[] => { s.t += dt; if (s.t >= COINS.limitS && !s.done) { for (const c of s.coins) if (!c.onSill) place(s, c, true); s.done = true } return [] }
const coinsResult = (s: Coins): ActResult => ({grade: s.dropped === 0 ? 'clean' : 'part', flags: {'script:F03:gap': gapOf(s), 'script:F03:counted': onSill(s)}, keep: null})

/* ─────────── PACKET OPEN · F06: peel the seam slowly, then turn each sticker and sort doubles from new ─────────── */
export type Sticker = {id: number; double: boolean; turned: boolean; sorted: 'page' | 'doubles' | null}
export type Packet = {act: 'packet-open'; t: number; seam: number; peelFrom: Pt | null; peelT: number; torn: boolean; open: boolean; stickers: Sticker[]; held: number | null; wrong: number; done: boolean}
export const PACKET = {tearSpeed: 1.6, limitS: 45} as const
export function packet(seed: number): Packet {
  const r = seeded(seed)
  return {act: 'packet-open', t: 0, seam: 0, peelFrom: null, peelT: 0, torn: false, open: false, stickers: Array.from({length: 4}, (_, i) => ({id: i, double: r() < 0.4, turned: false, sorted: null})), held: null, wrong: 0, done: false}
}
function packetInput(s: Packet, i: ActInput): ActCue[] {
  if (s.done) return []
  if (!s.open) {
    if (i.k === 'down') { s.peelFrom = i.p; s.peelT = i.t; return [] }
    if (i.k === 'move' && s.peelFrom) {
      const dx = i.p.x - s.peelFrom.x, sp = Math.abs(dx) / Math.max(0.016, (i.t - s.peelT) / 1000)
      if (sp > PACKET.tearSpeed) s.torn = true
      s.seam = Math.min(1, s.seam + Math.abs(dx) / 0.6); s.peelFrom = i.p; s.peelT = i.t
      if (s.seam >= 0.9) { s.open = true; return [s.torn ? 'page' : 'sticker', 'reveal'] }
      return s.torn ? ['page'] : []
    }
    if (i.k === 'up') s.peelFrom = null
    return []
  }
  // turn a sticker with a tap on it; drag it left (doubles) or right (the page)
  const at = s.stickers.findIndex((k, j) => !k.sorted && Math.abs(i.p.x - (0.2 + j * 0.2)) < 0.09 && Math.abs(i.p.y - 0.45) < 0.15)
  if (i.k === 'down') { s.held = at >= 0 ? at : null; return [] }
  if (i.k === 'up' && s.held !== null) {
    const k = s.stickers[s.held]!, j = s.held
    s.held = null
    if (!k.turned) { k.turned = true; return ['sticker'] }
    const dx = i.p.x - (0.2 + j * 0.2)
    if (Math.abs(dx) < 0.1) return []
    return sort(s, k, dx < 0 ? 'doubles' : 'page')
  }
  return []
}
function sort(s: Packet, k: Sticker, to: 'page' | 'doubles'): ActCue[] {
  k.sorted = to; if ((to === 'doubles') !== k.double) s.wrong++
  if (s.stickers.every(x => x.sorted)) { s.done = true; return ['keep'] }
  return [to === 'page' ? 'sticker' : 'page']
}
/** the tap way: the seam opens slowly by itself; each tap turns the next sticker and puts it where it belongs */
function packetTap(s: Packet): ActCue[] {
  if (!s.open) { s.seam = Math.min(1, s.seam + 0.34); if (s.seam >= 0.9) { s.open = true; return ['sticker', 'reveal'] } return ['page'] }
  const k = s.stickers.find(x => !x.sorted)
  if (!k) return []
  if (!k.turned) { k.turned = true; return ['sticker'] }
  return sort(s, k, k.double ? 'doubles' : 'page')
}
const packetStep = (s: Packet, dt: number): ActCue[] => { s.t += dt; if (s.t >= PACKET.limitS && !s.done) { s.open = true; for (const k of s.stickers) if (!k.sorted) { k.turned = true; sort(s, k, k.double ? 'doubles' : 'page') } } return [] }
const packetResult = (s: Packet): ActResult => ({
  grade: !s.torn && s.wrong === 0 ? 'clean' : 'part',
  flags: {'script:F06:opened': s.torn ? 'torn' : 'careful', 'script:F06:new': s.stickers.filter(k => !k.double).length, 'script:F06:doubles': s.stickers.filter(k => k.double).length},
  keep: null,
})

/* ─────────── TERRACE ECHO · F09: the end calls a rhythm, he answers it in the gap ─────────── */
export type Echo = {act: 'terrace-echo'; t: number; round: number; pattern: number[]; answers: number[]; inTime: number; phase: 'call' | 'answer' | 'rest'; phaseT: number; done: boolean}
export const ECHO = {rounds: 3, beatS: 0.5, window: 0.16, restS: 0.9} as const
const PATTERNS = [[0, 1, 2], [0, 1, 1.5, 2], [0, 0.5, 1, 2, 2.5]] as const
export const echo = (): Echo => ({act: 'terrace-echo', t: 0, round: 0, pattern: [...PATTERNS[0]], answers: [], inTime: 0, phase: 'call', phaseT: 0, done: false})
const callLen = (s: Echo) => (s.pattern[s.pattern.length - 1]! + 1) * ECHO.beatS
function echoStep(s: Echo, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], before = s.phaseT
  s.t += dt; s.phaseT += dt
  if (s.phase === 'call') {
    for (const b of s.pattern) if (before < b * ECHO.beatS && s.phaseT >= b * ECHO.beatS) ev.push('clap')
    if (s.phaseT >= callLen(s)) { s.phase = 'answer'; s.phaseT = 0; s.answers = [] }
  } else if (s.phase === 'answer') {
    if (s.phaseT >= callLen(s)) { scoreRound(s); s.phase = 'rest'; s.phaseT = 0; ev.push('crowd-roar') }
  } else if (s.phaseT >= ECHO.restS) {
    s.round++
    if (s.round >= ECHO.rounds) s.done = true
    else { s.pattern = [...PATTERNS[s.round]!]; s.phase = 'call'; s.phaseT = 0 }
  }
  return ev
}
function scoreRound(s: Echo) {
  const hit = s.pattern.every(b => s.answers.some(a => Math.abs(a - b * ECHO.beatS) <= ECHO.window)) && s.answers.length <= s.pattern.length + 1
  if (hit) s.inTime++
}
const echoClap = (s: Echo): ActCue[] => { if (s.phase !== 'answer' || s.done) return []; s.answers.push(s.phaseT); return ['clap'] }
const echoInput = (s: Echo, i: ActInput): ActCue[] => (i.k === 'down' ? echoClap(s) : [])
/** the tap way: sing along — he holds the banner up and the end carries him (no timing asked; the round counts as half) */
const echoTap = (s: Echo): ActCue[] => { if (s.phase === 'answer') { s.answers = s.pattern.map(b => b * ECHO.beatS) } return ['clap'] }
const echoResult = (s: Echo): ActResult => ({grade: s.inTime >= 2 ? 'clean' : 'part', flags: {'script:F09:echo': s.inTime}, keep: null})

/* ─────────── LAST BUS · F11: a finger down the timetable to the last one still to leave tonight ─────────── */
export type Board = {act: 'last-bus'; t: number; now: number; rows: number[]; finger: number | null; picked: number | null; tries: number; done: boolean}
export const BOARD = {limitS: 40} as const
/** departure minutes after midnight-ish (late evening to past one); `now` sits between two of them */
export function board(seed: number): Board {
  const r = seeded(seed), rows: number[] = []
  let m = 21 * 60 + Math.floor(r() * 20)
  for (let i = 0; i < 8; i++) { rows.push(m); m += 15 + Math.floor(r() * 25) }
  return {act: 'last-bus', t: 0, now: rows[6]! - 5 - Math.floor(r() * 5), rows, finger: null, picked: null, tries: 0, done: false}
}
/** the row that still leaves tonight and is the last: the right answer */
export const lastLeft = (s: Board): number => s.rows.length - 1
export const rowAt = (y: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor((y - 0.15) / (0.75 / n))))
function boardInput(s: Board, i: ActInput): ActCue[] {
  if (s.done) return []
  s.finger = rowAt(i.p.y, s.rows.length)
  if (i.k !== 'up') return i.k === 'down' ? ['page'] : []
  return pick(s, s.finger)
}
function pick(s: Board, row: number): ActCue[] {
  s.tries++; s.picked = row
  if (row === lastLeft(s) || s.tries >= 3) { s.done = true; return row === lastLeft(s) ? ['bus', 'objective'] : ['gauge-down'] }
  return ['tick']
}
/** the tap way: each tap moves the finger one row down; the row with the night's last bus glows when he stops on it */
const boardTap = (s: Board): ActCue[] => { s.finger = s.finger === null ? 0 : s.finger + 1; if (s.finger >= lastLeft(s)) return pick(s, lastLeft(s)); return ['page'] }
const boardStep = (s: Board, dt: number): ActCue[] => { s.t += dt; if (s.t >= BOARD.limitS && !s.done) { s.done = true; s.picked = null } return [] }
const boardResult = (s: Board): ActResult => ({grade: s.picked === lastLeft(s) && s.tries === 1 ? 'clean' : 'part', flags: {'script:F11:timetable': s.picked === lastLeft(s) ? 'read' : 'guessed'}, keep: null})

/* ─────────── the one interface the card and the host use ─────────── */
export type ActState = Radio | Kick | Drawer | Coins | Packet | Echo | Board | CardActState
/** `v`: the card act's variant (`card-ids.ts`), from the mission that opens it */
export function newAct(id: ActId, o: {seed: number; mode?: 'pass' | 'shoot'; v?: string}): ActState {
  switch (id) {
    case 'radio-dial': return radio(o.seed)
    case 'first-touch': return kick(o.mode ?? 'pass')
    case 'drawer-pull': return drawer(o.seed)
    case 'coin-count': return coins(o.seed)
    case 'packet-open': return packet(o.seed)
    case 'terrace-echo': return echo()
    case 'last-bus': return board(o.seed)
    default: return newCardAct(id, o)
  }
}
export function actStep(s: ActState, dt: number): ActCue[] {
  switch (s.act) { case 'radio-dial': return radioStep(s, dt); case 'first-touch': return kickStep(s, dt); case 'drawer-pull': return drawerStep(s, dt); case 'coin-count': return coinsStep(s, dt); case 'packet-open': return packetStep(s, dt); case 'terrace-echo': return echoStep(s, dt); case 'last-bus': return boardStep(s, dt); default: return cardStep(s, dt) }
}
export function actInput(s: ActState, i: ActInput): ActCue[] {
  switch (s.act) { case 'radio-dial': return radioInput(s, i); case 'first-touch': return kickInput(s, i); case 'drawer-pull': return drawerInput(s, i); case 'coin-count': return coinsInput(s, i); case 'packet-open': return packetInput(s, i); case 'terrace-echo': return echoInput(s, i); case 'last-bus': return boardInput(s, i); default: return cardInput(s, i) }
}
/** the TAP way of every act (`at`: where he tapped, used by the kick only) */
export function actTap(s: ActState, at: Pt = {x: 0.5, y: 0.2}): ActCue[] {
  switch (s.act) { case 'radio-dial': return radioTap(s); case 'first-touch': return kickTap(s, at); case 'drawer-pull': return drawerTap(s); case 'coin-count': return coinsTap(s); case 'packet-open': return packetTap(s); case 'terrace-echo': return echoTap(s); case 'last-bus': return boardTap(s); default: return cardTap(s) }
}
export const actDone = (s: ActState): boolean => s.done
export function actResult(s: ActState): ActResult {
  switch (s.act) { case 'radio-dial': return radioResult(s); case 'first-touch': return kickResult(s); case 'drawer-pull': return drawerResult(s); case 'coin-count': return coinsResult(s); case 'packet-open': return packetResult(s); case 'terrace-echo': return echoResult(s); case 'last-bus': return boardResult(s); default: return cardResult(s) }
}
/** the goal line and the in-scene hint of the moment (`story.act.<act>.goal|hint[.<phase>]`); the hint shows after a stall */
export function actWords(s: ActState): {goal: string; hint: string} {
  const k = `story.act.${s.act}`
  if (!isFirst(s)) return cardWords(s)
  if (s.act === 'packet-open') return {goal: `${k}.goal.${s.open ? 'sort' : 'peel'}`, hint: `${k}.hint.${s.open ? 'sort' : 'peel'}`}
  if (s.act === 'terrace-echo') return {goal: `${k}.goal.${s.phase}`, hint: `${k}.hint`}
  if (s.act === 'first-touch') return {goal: `${k}.goal.${s.mode}`, hint: `${k}.hint.${s.mode}`}
  if (s.act === 'radio-dial' && s.mumHolds) return {goal: `${k}.goal`, hint: `${k}.hint.mum`}
  return {goal: `${k}.goal`, hint: `${k}.hint`}
}
/** 0..1: how far along the one goal is (the meter on the card, the visual cue for every sound) */
export function actMeter(s: ActState): number {
  switch (s.act) {
    case 'radio-dial': return s.signal
    case 'first-touch': return s.tries / KICK.tries
    case 'drawer-pull': return 1 - s.stuck
    case 'coin-count': return s.coins.filter(c => c.onSill).length / s.coins.length
    case 'packet-open': return s.open ? 0.5 + 0.5 * s.stickers.filter(k => k.sorted).length / s.stickers.length : s.seam * 0.5
    case 'terrace-echo': return (s.round + (s.phase === 'rest' ? 1 : 0)) / ECHO.rounds
    case 'last-bus': return s.finger === null ? 0 : (s.finger + 1) / s.rows.length
    default: return cardMeter(s)
  }
}
const FIRST = new Set<string>(['radio-dial', 'first-touch', 'drawer-pull', 'coin-count', 'packet-open', 'terrace-echo', 'last-bus'])
const isFirst = (s: ActState): s is Radio | Kick | Drawer | Coins | Packet | Echo | Board => FIRST.has(s.act)
/** seconds after which the in-scene hint shows if nothing has moved on */
export const HINT_AFTER_S = 8
/** what an act's result changes in the life: its flags, a keep when it makes one, and the act's own grade */
export const actEffects = (mission: string, r: ActResult) => [...Object.entries(r.flags).map(([flag, v]) => ({flag, v})), {flag: `act:${mission}`, v: r.grade}, ...(r.keep ? [{keep: r.keep}] : [])]
