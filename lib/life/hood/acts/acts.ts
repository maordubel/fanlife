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
import {BARK_S, defOf, extraDef, isExtra, variantDef, type ExtraState} from './registry'
import './chapters2'
import './paths'
import './cards'
import './last'
import './bible'
import './arcs'
// the story's own mini-games (Wave 4, item 12), each in its own scene file
import './scenes/street-football'
import './scenes/shirt-memory'
import './scenes/bus-fare'
// the scenes of the final script that play one of these games by rules of their own
import './scenes/variants'
import type {CardCue} from './cards'
import type {Tier} from './juice'
export type {Tier} from './juice'

export type ActCue = 'static' | 'tune' | 'kick' | 'bounce' | 'clap' | 'tick' | 'coins' | 'page' | 'sticker' | 'reveal' | 'objective' | 'keep' | 'door' | 'bus' | 'crowd-roar' | 'whistle' | 'gauge-down' | 'stamp-miss' | CardCue
export type Pt = {x: number; y: number}
export type ActInput = {k: 'down' | 'move' | 'up'; p: Pt; t: number; /** the second finger, for the one variant that is played with two (`registry.ts → two`) */ f?: 1}
export type ActGrade = 'clean' | 'part'
export type ActResult = {grade: ActGrade; flags: Record<string, string | number | boolean>; keep: string | null; /** clean / scrappy / missed (`actTier`), landed as `act-tier:<mission>` */ tier?: Tier}

/** one seeded number generator (a fixed sequence per seed) */
export const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }

/* ─────────── RADIO DIAL · OPEN.03: turn the dial, lift the aerial, hold the station two beats ─────────── */
export type Radio = {act: 'radio-dial'; t: number; level: number; dial: number; aerial: number; station: number; signal: number; held: number; best: number; losses: number; wasClear: boolean; mumHolds: boolean; done: boolean; grabbed: 'dial' | 'aerial' | null; /** AUTO TUNE: he has tried (`tried`) and is never clear by `autoAfterS`: the needle finds the station itself (a precise action keeps a way round) */ auto?: boolean; tried?: boolean}
export const RADIO = {holdS: 1.6, clearAt: 0.78, lostAt: 0.3, width: 0.045, limitS: 45, autoAfterS: 16, autoRate: 0.22, dialBand: 0.62, narrow: 0.006, driftGrow: 0.0005, driftMax: 0.02} as const
export function radio(seed: number, level = 0): Radio {
  const r = seeded(seed)
  return {act: 'radio-dial', t: 0, level, dial: 0.08, aerial: 0.2, station: 0.35 + r() * 0.5, signal: 0, held: 0, best: 0, losses: 0, wasClear: false, mumHolds: false, done: false, grabbed: null}
}
/**
 * the signal: how near the dial is to the station, times how high the aerial is (Mum's hand is the highest). The
 * station drifts, a little more the longer the match goes on (the rising beat), and the band is narrower on a life
 * that has tuned it clean before.
 */
/** where the station has drifted to at `t` */
export const radioDrift = (t: number): number => Math.sin(t * 0.7) * (0.012 + Math.min(RADIO.driftMax, t * RADIO.driftGrow)) + Math.sin(t * 1.9 + 1) * Math.min(0.008, t * 0.0003)
export const radioSignal = (s: Pick<Radio, 'dial' | 'aerial' | 'station' | 't' | 'mumHolds'> & {level?: number}): number => {
  const drift = radioDrift(s.t)
  const width = RADIO.width - RADIO.narrow * (s.level ?? 0)
  return Math.exp(-(((s.dial - s.station - drift) / width) ** 2)) * (0.35 + 0.65 * (s.mumHolds ? 1 : s.aerial))
}
function radioStep(s: Radio, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  // AUTO TUNE (Pilot B): never clear by now, the needle glides to the station and the aerial goes up; it counts as a part, never a fail
  if (!s.auto && s.tried && !s.mumHolds && s.t >= RADIO.autoAfterS && s.best < RADIO.clearAt) { s.auto = true; ev.push('reveal') }
  if (s.auto) { const to = s.station + radioDrift(s.t), d = to - s.dial; s.dial += Math.sign(d) * Math.min(Math.abs(d), RADIO.autoRate * dt); s.aerial = Math.min(1, s.aerial + dt * 0.6) }
  s.signal = radioSignal(s); s.best = Math.max(s.best, s.signal)
  if (s.signal >= RADIO.clearAt) { if (!s.wasClear) ev.push('tune'); s.wasClear = true; s.held += dt; if (s.held >= RADIO.holdS) { s.done = true; ev.push('objective') } }
  else { if (s.wasClear && s.signal < RADIO.lostAt) { s.losses++; s.wasClear = false; ev.push('static'); if (s.losses >= 2 && !s.mumHolds) { s.mumHolds = true; ev.push('reveal') } } s.held = 0 }
  // the aerial sags back if nobody holds it
  if (s.grabbed !== 'aerial' && !s.mumHolds && !s.auto) s.aerial = Math.max(0.15, s.aerial - dt * 0.05)
  if (s.t >= RADIO.limitS) s.done = true
  return ev
}
function radioInput(s: Radio, i: ActInput): ActCue[] {
  if (i.k === 'up') { s.grabbed = null; return [] }
  if (i.k === 'down') { s.grabbed = i.p.y > RADIO.dialBand ? 'dial' : 'aerial'; s.tried = true }
  if (s.grabbed === 'dial') s.dial = Math.min(1, Math.max(0, i.p.x))
  else if (s.grabbed === 'aerial') s.aerial = Math.min(1, Math.max(0, 1 - i.p.y / RADIO.dialBand))
  return radioSignal(s) < 0.15 ? ['static'] : []
}
/** the tap way: each tap turns the dial a notch toward the hiss getting thinner, and lifts the aerial a little */
function radioTap(s: Radio): ActCue[] {
  s.tried = true
  const dir = Math.sign(s.station - s.dial) || 1
  s.dial = Math.min(1, Math.max(0, s.dial + dir * Math.min(0.06, Math.abs(s.station - s.dial)))); s.aerial = Math.min(1, s.aerial + 0.25)
  return ['tick']
}
const radioResult = (s: Radio): ActResult => ({
  grade: s.held >= RADIO.holdS && !s.mumHolds && !s.auto ? 'clean' : 'part',
  flags: {'script:OPEN:station': s.held >= RADIO.holdS ? (s.mumHolds ? 'with-mum' : 'clear') : 'hiss', ...(s.mumHolds ? {'script:OPEN:mum-held': true} : {}), ...(s.auto ? {'radio:auto-tune': true} : {})},
  keep: null,
})

/* ─────────── FIRST TOUCH · OPEN.04: swipe the ball to a runner, or between two jackets past the keeper ─────────── */
export type Kick = {act: 'first-touch'; t: number; level: number; phase: number; kphase: number; mode: 'pass' | 'shoot'; ball: Pt; vel: Pt; moving: boolean; runner: Pt; keeper: number; tries: number; hits: number; last: 'assist' | 'score' | 'miss' | null; lastAt: number; swipe: {p: Pt; t: number} | null; done: boolean}
export const KICK = {tries: 3, posts: [0.36, 0.64] as const, line: 0.1, runnerY: 0.32, ballY: 0.86, limitS: 50, faster: 0.3} as const
export const kick = (mode: 'pass' | 'shoot', level = 0): Kick => ({act: 'first-touch', t: 0, level, phase: 0, kphase: 1.2, mode, ball: {x: 0.5, y: KICK.ballY}, vel: {x: 0, y: 0}, moving: false, runner: {x: 0.2, y: KICK.runnerY}, keeper: 0.5, tries: 0, hits: 0, last: null, lastAt: -9, swipe: null, done: false})
/** how fast the runner and the keeper move: each goal or assist makes the older boys sharper (getting better is answered) */
export const kickPace = (s: Pick<Kick, 'hits' | 'level'>): number => 1 + KICK.faster * s.hits + 0.12 * s.level
function kickStep(s: Kick, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  // the runner jogs across and back; the keeper "looks right" a beat before he goes left (the older boy's clue)
  const pace = kickPace(s)
  s.phase += dt * 0.9 * pace; s.kphase += dt * 1.3 * pace
  s.runner.x = 0.5 + Math.sin(s.phase) * 0.32
  s.keeper = 0.5 + Math.sin(s.kphase) * (0.1 + 0.03 * s.hits)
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
  s.moving = false; s.tries++; s.last = how; s.lastAt = s.t; if (how !== 'miss') s.hits++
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
/** two of three is clean, one is scrappy, none is missed (and the story still says he got it back) */
const kickResult = (s: Kick): ActResult => ({
  grade: s.hits >= 2 ? 'clean' : 'part',
  flags: {'script:OPEN:first-touch': s.hits > 0 ? (s.mode === 'pass' ? 'assist' : 'score') : 'recovered', 'script:OPEN:touches': s.hits},
  keep: null,
})

/* ─────────── DRAWER PULL · F01: pull on the count of two, together ─────────── */
export type Drawer = {act: 'drawer-pull'; t: number; level: number; stuck: number; pulls: number; jams: number; combo: number; forced: boolean; pulling: Pt | null; done: boolean; thing: string}
/** `settle`: a drawer left alone settles back a little (keep pulling); `combo`: pulls on the count in a row pull harder */
export const DRAWER = {beatS: 0.9, window: 0.22, onBeat: 0.26, offBeat: 0.04, limitS: 35, settle: 0.02, combo: 0.25} as const
export const DRAWER_THINGS = ['stub', 'badge', 'photo', 'pennant'] as const
export const drawer = (seed: number, level = 0): Drawer => ({act: 'drawer-pull', t: 0, level, stuck: 1, pulls: 0, jams: 0, combo: 0, forced: false, pulling: null, done: false, thing: DRAWER_THINGS[Math.floor(seeded(seed)() * DRAWER_THINGS.length)]!})
/** how near the count of two he is: 0 on the beat, 0.5 between */
export const beatOff = (t: number, beat: number): number => { const f = (t / beat) % 1; return Math.min(f, 1 - f) }
export const drawerWindow = (s: Pick<Drawer, 'level'>): number => DRAWER.window - 0.03 * s.level
function drawerPull(s: Drawer, window = drawerWindow(s)): ActCue[] {
  if (s.done) return []
  s.pulls++
  const on = beatOff(s.t, DRAWER.beatS) <= window
  s.combo = on ? s.combo + 1 : 0
  s.stuck = Math.max(0, s.stuck - (on ? DRAWER.onBeat * (1 + DRAWER.combo * Math.min(3, s.combo - 1)) : DRAWER.offBeat))
  if (!on) s.jams++
  if (s.stuck <= 0) { s.done = true; return ['door', 'reveal', 'objective'] }
  return [on ? 'clap' : 'bounce']
}
function drawerStep(s: Drawer, dt: number): ActCue[] {
  if (s.done) return []
  const was = Math.floor(s.t / DRAWER.beatS); s.t += dt
  if (s.pulls > 0 && s.stuck < 1) s.stuck = Math.min(1, s.stuck + DRAWER.settle * dt)
  if (s.t >= DRAWER.limitS) { s.stuck = 0; s.forced = true; s.done = true }
  return Math.floor(s.t / DRAWER.beatS) !== was ? ['tick'] : []
}
function drawerInput(s: Drawer, i: ActInput): ActCue[] {
  if (i.k === 'down') { s.pulling = i.p; return [] }
  // a pull is a drag toward him (down the card)
  if (i.k === 'up' && s.pulling) { const d = i.p.y - s.pulling.y; s.pulling = null; return d > 0.08 ? drawerPull(s) : [] }
  return []
}
/** the tap way: a tap is a pull, and the count is forgiving (half the beat counts) */
const drawerTap = (s: Drawer): ActCue[] => { const on = beatOff(s.t, DRAWER.beatS) <= 0.45; if (on) s.t = Math.round(s.t / DRAWER.beatS) * DRAWER.beatS; return drawerPull(s, 0.45) }
const drawerResult = (s: Drawer): ActResult => ({grade: s.jams <= 2 && !s.forced ? 'clean' : 'part', flags: {'script:F01:thing': s.thing, 'script:F01:pulls': s.pulls}, keep: null})

/* ─────────── COIN COUNT · F03: tip the tin out, lay the coins in a row against the price card ─────────── */
export type Coin = {id: number; v: 0 | 1 | 2; p: Pt; onSill: boolean; washer?: boolean; at?: number}
export type Coins = {act: 'coin-count'; t: number; level: number; coins: Coin[]; price: number; held: number | null; dropped: number; wrong: number; forced: boolean; done: boolean}
export const COINS = {sillY: 0.72, price: 6, limitS: 40} as const
/** a life that counted clean before finds a washer in the tin (it looks like money; it is not) */
export function coins(seed: number, level = 0): Coins {
  const r = seeded(seed), n = 3 + Math.floor(r() * 2)
  const list: Coin[] = Array.from({length: n}, (_, i) => ({id: i, v: (r() < 0.5 ? 1 : 2) as 1 | 2, p: {x: 0.2 + r() * 0.6, y: 0.18 + r() * 0.3}, onSill: false}))
  for (let k = 0; k < Math.min(2, level); k++) list.push({id: list.length, v: 0, washer: true, p: {x: 0.15 + r() * 0.7, y: 0.2 + r() * 0.28}, onSill: false})
  return {act: 'coin-count', t: 0, level, coins: list, price: COINS.price, held: null, dropped: 0, wrong: 0, forced: false, done: false}
}
export const onSill = (s: Coins): number => s.coins.filter(c => c.onSill).reduce((a, c) => a + c.v, 0)
/** the gap: what the card asks minus what is on the sill (a number, not a feeling) */
export const gapOf = (s: Coins): number => Math.max(0, s.price - onSill(s))
const real = (s: Coins) => s.coins.filter(c => !c.washer)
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
  // the washer goes back in the tin, with a clink that is not money
  if (c.washer) { s.wrong++; c.p = {x: 0.85, y: 0.22}; return ['bounce'] }
  c.onSill = true; c.at = s.t; c.p = {x: 0.12 + s.coins.filter(k => k.onSill).length * 0.13, y: COINS.sillY + 0.08}
  if (real(s).every(k => k.onSill)) { s.done = true; return ['coins', 'objective'] }
  return ['coins']
}
const coinsTap = (s: Coins): ActCue[] => { const c = real(s).find(k => !k.onSill); return c ? place(s, c, true) : [] }
const coinsStep = (s: Coins, dt: number): ActCue[] => { s.t += dt; if (s.t >= COINS.limitS && !s.done) { for (const c of real(s)) if (!c.onSill) place(s, c, true); s.forced = true; s.done = true } return [] }
const coinsResult = (s: Coins): ActResult => ({grade: s.dropped === 0 && s.wrong === 0 && !s.forced ? 'clean' : 'part', flags: {'script:F03:gap': gapOf(s), 'script:F03:counted': onSill(s)}, keep: null})

/* ─────────── PACKET OPEN · F06: peel the seam slowly, then turn each sticker and sort doubles from new ─────────── */
export type Sticker = {id: number; double: boolean; turned: boolean; sorted: 'page' | 'doubles' | null; at?: number}
export type Packet = {act: 'packet-open'; t: number; level: number; seam: number; peelFrom: Pt | null; peelT: number; torn: boolean; open: boolean; stickers: Sticker[]; held: number | null; wrong: number; forced: boolean; done: boolean}
export const PACKET = {tearSpeed: 1.6, limitS: 45} as const
/** where sticker j of n lies on the table (four: the first round's spacing) */
export const stickerX = (j: number, n: number): number => (n <= 4 ? 0.2 + j * 0.2 : 0.12 + j * (0.76 / (n - 1)))
export function packet(seed: number, level = 0): Packet {
  const r = seeded(seed)
  return {act: 'packet-open', t: 0, level, seam: 0, peelFrom: null, peelT: 0, torn: false, open: false, stickers: Array.from({length: level >= 1 ? 5 : 4}, (_, i) => ({id: i, double: r() < 0.4, turned: false, sorted: null})), held: null, wrong: 0, forced: false, done: false}
}
function packetInput(s: Packet, i: ActInput): ActCue[] {
  if (s.done) return []
  if (!s.open) {
    if (i.k === 'down') { s.peelFrom = i.p; s.peelT = i.t; return [] }
    if (i.k === 'move' && s.peelFrom) {
      const dx = i.p.x - s.peelFrom.x, sp = Math.abs(dx) / Math.max(0.016, (i.t - s.peelT) / 1000)
      // the faster the peel, the nearer the tear (a harder packet on a life that opens them clean)
      if (sp > PACKET.tearSpeed - 0.2 * s.level) s.torn = true
      s.seam = Math.min(1, s.seam + Math.abs(dx) / 0.6); s.peelFrom = i.p; s.peelT = i.t
      if (s.seam >= 0.9) { s.open = true; return [s.torn ? 'page' : 'sticker', 'reveal'] }
      return s.torn ? ['page'] : []
    }
    if (i.k === 'up') s.peelFrom = null
    return []
  }
  // turn a sticker with a tap on it; drag it left (doubles) or right (the page)
  const n = s.stickers.length
  const at = s.stickers.findIndex((k, j) => !k.sorted && Math.abs(i.p.x - stickerX(j, n)) < 0.09 && Math.abs(i.p.y - 0.45) < 0.15)
  if (i.k === 'down') { s.held = at >= 0 ? at : null; return [] }
  if (i.k === 'up' && s.held !== null) {
    const k = s.stickers[s.held]!, j = s.held
    s.held = null
    if (!k.turned) { k.turned = true; k.at = s.t; return ['sticker'] }
    const dx = i.p.x - stickerX(j, n)
    if (Math.abs(dx) < 0.1) return []
    return sort(s, k, dx < 0 ? 'doubles' : 'page')
  }
  return []
}
function sort(s: Packet, k: Sticker, to: 'page' | 'doubles'): ActCue[] {
  k.sorted = to; const ok = (to === 'doubles') === k.double; if (!ok) s.wrong++
  if (s.stickers.every(x => x.sorted)) { s.done = true; return ['keep'] }
  return ok ? [to === 'page' ? 'sticker' : 'coins'] : ['bounce']
}
/** the tap way: the seam opens slowly by itself; each tap turns the next sticker and puts it where it belongs */
function packetTap(s: Packet): ActCue[] {
  if (!s.open) { s.seam = Math.min(1, s.seam + 0.34); if (s.seam >= 0.9) { s.open = true; return ['sticker', 'reveal'] } return ['page'] }
  const k = s.stickers.find(x => !x.sorted)
  if (!k) return []
  if (!k.turned) { k.turned = true; k.at = s.t; return ['sticker'] }
  return sort(s, k, k.double ? 'doubles' : 'page')
}
const packetStep = (s: Packet, dt: number): ActCue[] => { s.t += dt; if (s.t >= PACKET.limitS && !s.done) { s.open = true; s.forced = true; for (const k of s.stickers) if (!k.sorted) { k.turned = true; sort(s, k, k.double ? 'doubles' : 'page') } } return [] }
const packetResult = (s: Packet): ActResult => ({
  grade: !s.torn && s.wrong === 0 && !s.forced ? 'clean' : 'part',
  flags: {'script:F06:opened': s.torn ? 'torn' : 'careful', 'script:F06:new': s.stickers.filter(k => !k.double).length, 'script:F06:doubles': s.stickers.filter(k => k.double).length},
  keep: null,
})

/* ─────────── TERRACE ECHO · F09: the end calls a rhythm, he answers it in the gap ─────────── */
export type Echo = {act: 'terrace-echo'; t: number; level: number; rounds: number; round: number; pattern: number[]; answers: number[]; inTime: number; carried: number; phase: 'call' | 'answer' | 'rest'; phaseT: number; last: 'in' | 'out' | null; done: boolean}
export const ECHO = {rounds: 3, beatS: 0.5, window: 0.16, restS: 0.9} as const
const PATTERNS = [[0, 1, 2], [0, 1, 1.5, 2], [0, 0.5, 1, 2, 2.5], [0, 0.5, 1, 1.5, 2, 2.5]] as const
/** a life that has answered the end before is called a longer chant at the end */
export const echo = (level = 0): Echo => ({act: 'terrace-echo', t: 0, level, rounds: ECHO.rounds + (level >= 1 ? 1 : 0), round: 0, pattern: [...PATTERNS[0]], answers: [], inTime: 0, carried: 0, phase: 'call', phaseT: 0, last: null, done: false})
const callLen = (s: Echo) => (s.pattern[s.pattern.length - 1]! + 1) * ECHO.beatS
const echoWindow = (s: Echo) => ECHO.window - 0.02 * s.level
function echoStep(s: Echo, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], before = s.phaseT
  s.t += dt; s.phaseT += dt
  if (s.phase === 'call') {
    for (const b of s.pattern) if (before < b * ECHO.beatS && s.phaseT >= b * ECHO.beatS) ev.push('clap')
    if (s.phaseT >= callLen(s)) { s.phase = 'answer'; s.phaseT = 0; s.answers = [] }
  } else if (s.phase === 'answer') {
    if (s.phaseT >= callLen(s)) { const hit = scoreRound(s); s.phase = 'rest'; s.phaseT = 0; ev.push(hit ? 'crowd-roar' : 'crowd-murmur') }
  } else if (s.phaseT >= ECHO.restS) {
    s.round++
    if (s.round >= s.rounds) s.done = true
    else { s.pattern = [...PATTERNS[s.round]!]; s.phase = 'call'; s.phaseT = 0 }
  }
  return ev
}
function scoreRound(s: Echo): boolean {
  const w = echoWindow(s)
  const hit = s.pattern.every(b => s.answers.some(a => Math.abs(a - b * ECHO.beatS) <= w)) && s.answers.length <= s.pattern.length + 1
  if (hit) s.inTime++
  return hit
}
/** every clap of his answers at once: on a beat of the call it rings, off it, it thuds */
const echoClap = (s: Echo): ActCue[] => {
  if (s.phase !== 'answer' || s.done) return []
  s.answers.push(s.phaseT)
  const on = s.pattern.some(b => Math.abs(s.phaseT - b * ECHO.beatS) <= echoWindow(s))
  s.last = on ? 'in' : 'out'
  return on ? ['clap'] : ['bounce']
}
const echoInput = (s: Echo, i: ActInput): ActCue[] => (i.k === 'down' ? echoClap(s) : [])
/** the tap way: sing along — he holds the banner up and the end carries him (no timing asked; the round counts as half) */
const echoTap = (s: Echo): ActCue[] => { if (s.phase === 'answer' && !s.answers.length) { s.answers = s.pattern.map(b => b * ECHO.beatS); s.carried++ } return ['clap'] }
const echoResult = (s: Echo): ActResult => ({grade: s.inTime - s.carried >= 2 ? 'clean' : 'part', flags: {'script:F09:echo': s.inTime}, keep: null})

/* ─────────── LAST BUS · F11: a finger down the timetable to the last one still to leave tonight ─────────── */
export type Board = {act: 'last-bus'; t: number; level: number; now: number; rows: number[]; cancelled: number | null; finger: number | null; picked: number | null; tries: number; doneAt: number | null; done: boolean}
/** `minuteS`: the station clock moves a minute every few seconds while he reads (the rising beat) */
export const BOARD = {limitS: 40, minuteS: 4} as const
/** departure minutes after midnight-ish (late evening to past one); `now` sits between two of them */
export function board(seed: number, level = 0): Board {
  const r = seeded(seed), rows: number[] = []
  let m = 21 * 60 + Math.floor(r() * 20)
  for (let i = 0; i < 8; i++) { rows.push(m); m += 15 + Math.floor(r() * 25) }
  // a life that read it right before finds the last one struck off tonight (the one before it is the last)
  return {act: 'last-bus', t: 0, level, now: rows[6]! - 5 - Math.floor(r() * 5) - (level >= 1 ? 15 : 0), rows, cancelled: level >= 1 ? rows.length - 1 : null, finger: null, picked: null, tries: 0, doneAt: null, done: false}
}
/** the row that still leaves tonight and is the last: the right answer */
export const lastLeft = (s: Board): number => (s.cancelled === s.rows.length - 1 ? s.rows.length - 2 : s.rows.length - 1)
export const rowAt = (y: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor((y - 0.15) / (0.75 / n))))
/** the clock on the board: it walks on while he reads */
export const boardNow = (s: Board): number => s.now + Math.floor(s.t / BOARD.minuteS)
function boardInput(s: Board, i: ActInput): ActCue[] {
  if (s.done) return []
  const was = s.finger
  s.finger = rowAt(i.p.y, s.rows.length)
  if (i.k !== 'up') return i.k === 'down' || was !== s.finger ? ['page'] : []
  return pick(s, s.finger)
}
function pick(s: Board, row: number): ActCue[] {
  s.tries++; s.picked = row
  if (row === lastLeft(s) || s.tries >= 3) { s.done = true; s.doneAt = s.t; return row === lastLeft(s) ? ['bus', 'objective'] : ['gauge-down'] }
  return ['bounce']
}
/** the tap way: each tap moves the finger one row down; the row with the night's last bus glows when he stops on it */
const boardTap = (s: Board): ActCue[] => { s.finger = s.finger === null ? 0 : s.finger + 1; if (s.finger >= lastLeft(s)) return pick(s, lastLeft(s)); return ['page'] }
const boardStep = (s: Board, dt: number): ActCue[] => { const was = boardNow(s); s.t += dt; if (s.t >= BOARD.limitS && !s.done) { s.done = true; s.picked = null } return !s.done && boardNow(s) !== was ? ['tick'] : [] }
const boardResult = (s: Board): ActResult => ({grade: s.picked === lastLeft(s) && s.tries === 1 ? 'clean' : 'part', flags: {'script:F11:timetable': s.picked === lastLeft(s) ? 'read' : 'guessed'}, keep: null})

/* ─────────── the one interface the card and the host use ─────────── */
export type ActState = Radio | Kick | Drawer | Coins | Packet | Echo | Board | ExtraState
export function newAct(id: ActId, o: {seed: number; mode?: 'pass' | 'shoot'; v?: string; /** 0..2 (`actLevel`): a light curve across a life's repeats */ level?: number}): ActState {
  const x = variantDef(id, o.v) ?? extraDef(id); if (x) return x.start(o)
  const L = Math.max(0, Math.min(2, Math.floor(o.level ?? 0)))
  switch (id) {
    case 'radio-dial': return radio(o.seed, L)
    case 'first-touch': return kick(o.mode ?? 'pass', L)
    case 'drawer-pull': return drawer(o.seed, L)
    case 'coin-count': return coins(o.seed, L)
    case 'packet-open': return packet(o.seed, L)
    case 'terrace-echo': return echo(L)
    case 'last-bus': return board(o.seed, L)
  }
  throw new Error(`ACT_UNKNOWN: ${id}`)
}
export function actStep(s: ActState, dt: number): ActCue[] {
  if (isExtra(s)) return defOf(s).step(s, dt)
  switch (s.act) { case 'radio-dial': return radioStep(s, dt); case 'first-touch': return kickStep(s, dt); case 'drawer-pull': return drawerStep(s, dt); case 'coin-count': return coinsStep(s, dt); case 'packet-open': return packetStep(s, dt); case 'terrace-echo': return echoStep(s, dt); case 'last-bus': return boardStep(s, dt) }
}
export function actInput(s: ActState, i: ActInput): ActCue[] {
  if (isExtra(s)) return defOf(s).input(s, i)
  switch (s.act) { case 'radio-dial': return radioInput(s, i); case 'first-touch': return kickInput(s, i); case 'drawer-pull': return drawerInput(s, i); case 'coin-count': return coinsInput(s, i); case 'packet-open': return packetInput(s, i); case 'terrace-echo': return echoInput(s, i); case 'last-bus': return boardInput(s, i) }
}
/** the TAP way of every act (`at`: where he tapped, used by the kick only) */
export function actTap(s: ActState, at: Pt = {x: 0.5, y: 0.2}): ActCue[] {
  if (isExtra(s)) return defOf(s).tap(s, at)
  switch (s.act) { case 'radio-dial': return radioTap(s); case 'first-touch': return kickTap(s, at); case 'drawer-pull': return drawerTap(s); case 'coin-count': return coinsTap(s); case 'packet-open': return packetTap(s); case 'terrace-echo': return echoTap(s); case 'last-bus': return boardTap(s) }
}
export const actDone = (s: ActState): boolean => s.done
/** what the act left: its own result, with its tier */
export const actResult = (s: ActState): ActResult => ({...baseResult(s), tier: actTier(s)})
function baseResult(s: ActState): ActResult {
  if (isExtra(s)) return defOf(s).result(s)
  switch (s.act) { case 'radio-dial': return radioResult(s); case 'first-touch': return kickResult(s); case 'drawer-pull': return drawerResult(s); case 'coin-count': return coinsResult(s); case 'packet-open': return packetResult(s); case 'terrace-echo': return echoResult(s); case 'last-bus': return boardResult(s) }
}
/** the goal line and the in-scene hint of the moment (`story.act.<act>.goal|hint[.<phase>]`); the hint shows after a stall */
/** what somebody in the scene is saying now, if anything (a words key) */
export function actBark(s: ActState): string | null {
  if (!isExtra(s) || !s.bk) return null
  return s.t - s.bk.t < BARK_S ? s.bk.key : null
}
export function actWords(s: ActState): {goal: string; hint: string} {
  if (isExtra(s)) return defOf(s).words(s)
  const k = `story.act.${s.act}`
  if (s.act === 'packet-open') return {goal: `${k}.goal.${s.open ? 'sort' : 'peel'}`, hint: `${k}.hint.${s.open ? 'sort' : 'peel'}`}
  if (s.act === 'terrace-echo') return {goal: `${k}.goal.${s.phase}`, hint: `${k}.hint`}
  if (s.act === 'first-touch') return {goal: `${k}.goal.${s.mode}`, hint: `${k}.hint.${s.mode}`}
  if (s.act === 'radio-dial' && s.mumHolds) return {goal: `${k}.goal`, hint: `${k}.hint.mum`}
  if (s.act === 'radio-dial' && s.auto) return {goal: `${k}.goal`, hint: `${k}.hint.auto`}
  return {goal: `${k}.goal`, hint: `${k}.hint`}
}
/** 0..1: how far along the one goal is (the meter on the card, the visual cue for every sound) */
export function actMeter(s: ActState): number {
  if (isExtra(s)) return defOf(s).meter(s)
  switch (s.act) {
    case 'radio-dial': return s.signal
    case 'first-touch': return s.tries / KICK.tries
    case 'drawer-pull': return 1 - s.stuck
    case 'coin-count': return s.coins.filter(c => c.onSill).length / real(s).length
    case 'packet-open': return s.open ? 0.5 + 0.5 * s.stickers.filter(k => k.sorted).length / s.stickers.length : s.seam * 0.5
    case 'terrace-echo': return Math.min(1, (s.round + (s.phase === 'rest' ? 1 : 0)) / s.rounds)
    case 'last-bus': return s.finger === null ? 0 : (s.finger + 1) / s.rows.length
  }
}
/** seconds after which the in-scene hint shows if nothing has moved on */
export const HINT_AFTER_S = 8
/** what an act's result changes in the life: its flags, a keep when it makes one, and the act's own grade */
export const actEffects = (mission: string, r: ActResult) => [...Object.entries(r.flags).map(([flag, v]) => ({flag, v})), {flag: `act:${mission}`, v: r.grade}, ...(r.tier ? [{flag: `act-tier:${mission}`, v: r.tier}] : []), ...(r.keep ? [{keep: r.keep}] : [])]

/* ─────────── the light curve, the clock and the three grades ─────────── */
/**
 * How hard this life plays its next act: 0 the first time, 1 after a few clean ones, 2 for a life that keeps them
 * clean (a light curve across repeats; the act's seed already varies the table). Reads the `act:<mission>` grades.
 */
export function actLevel(flags: Readonly<Record<string, unknown>>): number {
  const grades = Object.entries(flags).filter(([k]) => k.startsWith('act:') && !k.includes(':', 4))
  const clean = grades.filter(([, v]) => v === 'clean').length, scrappy = grades.length - clean
  return Math.max(0, Math.min(2, Math.floor((clean - scrappy * 0.5) / 3)))
}
/** seconds the act still has (the card's last-seconds pulse), or null when it runs on a rhythm instead of a clock */
export function actLeft(s: ActState): number | null {
  if (s.done) return null
  if (isExtra(s)) { const d = defOf(s); return d.limit ? d.limit(s) - s.t : null }
  switch (s.act) {
    case 'radio-dial': return RADIO.limitS - s.t
    case 'first-touch': return KICK.limitS - s.t
    case 'drawer-pull': return DRAWER.limitS - s.t
    case 'coin-count': return COINS.limitS - s.t
    case 'packet-open': return PACKET.limitS - s.t
    case 'terrace-echo': return null
    case 'last-bus': return BOARD.limitS - s.t
  }
}
/**
 * Clean, scrappy or missed. Clean is the act's own clean grade; scrappy is done, but with slips or with help; missed
 * is the clock or the tries running out short of the goal. Never a punishment: the story goes on either way.
 */
export function actTier(s: ActState): Tier {
  const r = baseResult(s)
  if (r.grade === 'clean') return 'clean'
  if (isExtra(s)) { const d = defOf(s); return d.tier ? d.tier(s) : d.meter(s) >= 0.5 ? 'scrappy' : 'missed' }
  switch (s.act) {
    case 'radio-dial': return s.held >= RADIO.holdS ? 'scrappy' : 'missed'
    case 'first-touch': return s.hits > 0 ? 'scrappy' : 'missed'
    case 'drawer-pull': return s.forced ? 'missed' : 'scrappy'
    case 'coin-count': return s.forced ? 'missed' : 'scrappy'
    case 'packet-open': return s.forced ? 'missed' : 'scrappy'
    case 'terrace-echo': return s.inTime >= 1 ? 'scrappy' : 'missed'
    case 'last-bus': return s.picked === lastLeft(s) ? 'scrappy' : 'missed'
  }
}
