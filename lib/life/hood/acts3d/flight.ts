/**
 * LIFE · the acts in the street — RUN FOR IT (run-for-it). The run to the bus (run.ts) is a race with a timetable; this
 * one is with people: they are after him, he is after them, or he is leading somebody away. He runs by himself and the
 * finger only answers what comes: aside is the lane, up is a jump, down is a slide. Every swipe is taken while the finger
 * is still moving, and none is lost: a slide is cut by a jump, a jump by a slide, a second jump in the air hangs a little,
 * and one that comes as he lands is kept (120 ms). A thing touched 80 ms too early still counts.
 *
 * There is no bar. Who is near, how near, and what his hand is doing is the meter: it is told by the bodies, and at one
 * point of every stretch the picture turns and looks at him from the front. A stumble costs metres. The first hand on the
 * collar can be torn loose; the second is a scene.
 *
 * Between the stretches the way comes to three arches, and he always goes through one: his lane is his choice, so a fork
 * needs no gesture of its own. Eight stories, each with one verb more (`WAYS`, `own`):
 *   yards         down and keep the finger: he takes the sheet with him; let go and it is in their faces
 *   their-street  hold still: he turns the shirt inside out as he runs, once; seen from the front
 *   catch·market  flick a friend: he closes that side, and what they are after has one way less
 *   bait          hold: he slows, ties the lace, lets them see him. Too far and they turn back, too near and they have him
 *   crowd         hugs: aside twice and he is out, hold and he hugs back; the arch with the sign in it is the way
 *   sound         hold: he stops and listens. Two arches drum, and only his own drum has a ring rattling in it
 *   retell        the same moves on a table; hold after one and it grows, and somebody else comes in from the corridor
 *
 * Pure: a seed, no clock of its own. Everything ahead is laid from the seed a stretch at a time (`lay`), in phrases of
 * three or four and then a rest; a row that must be gone round always leaves a lane (the test walks every seed).
 */
import type {ActCue} from '../acts/acts'
import type {FilmShot} from './film'
import {plug} from './plug'
import {glassOf} from './project'
import {burst, capped, clamp, fxAlive, lerp, resultOf, seeded, type Act3dState, type ActCall, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export type FlightV = 'yards' | 'their-street' | 'catch' | 'market' | 'bait' | 'crowd' | 'sound' | 'retell'
type Move = 'left' | 'right' | 'up' | 'down'
/** what it takes to get past a thing: over it, under it, or round it */
type Need = 'up' | 'down' | 'side'
export type ThingK = 'fence' | 'crates' | 'tyres' | 'bin' | 'cart' | 'car' | 'sheet' | 'awning' | 'plank' | 'dog' | 'table' | 'gap' | 'hug'
type Thing = {id: number; v: number; k: ThingK; need: Need; lanes: readonly number[]; done: boolean; hit: boolean; at: number}
/** what is in an arch: nothing, whoever cuts him off, a short cut, one of the three ways, a sign, his drum or another, nobody */
export type Arm = 'clear' | 'bad' | 'short' | 'up' | 'stalls' | 'road' | 'sign' | 'true' | 'decoy' | 'still'
type Out = 'sheet' | 'basket' | 'stood' | 'half-scarf' | 'step' | 'silent' | 'right-way' | 'seam' | 'whole' | 'headless' | 'seen' | 'bench' | 'money' | 'part' | 'closed' | 'melons'
  | 'sea' | 'home' | 'doors' | 'ten-steps' | 'pledge' | 'turned-back' | 'limp' | 'pita' | 'megaphone' | 'told' | 'bought' | 'swapped' | 'decoy' | 'exact' | 'lion' | 'mate' | 'bell'
type Say = {key: string; who: string; at: number}
type Thumb = {p: {x: number; y: number}; id: number; dir: Move | null; last: number; friend: 0 | 1 | null}

export type FlightS = Act3dState & {kind: 'flight'; v: FlightV; /** no sea within a run of here (the last choice offers a door on either side) */ inland: boolean; phase: 'run' | 'last' | 'end'; pt: number; out: Out | null
  /** metres behind him, where this stretch began, which stretch, and which way it goes */
  d: number; from: number; seg: number; way: Arm; base: number; speed: number
  lane: number; u: number; hop: number; high: number; hung: boolean; duck: number; stumble: number; moveAt: number; moved: Move | null; wall: number
  /** a second jump that came as he was landing; the thing he has touched and may still answer */
  buf: {m: Move; until: number} | null; due: {id: number; until: number} | null
  things: Thing[]; fork: {v: number; arms: readonly Arm[]} | null; looks: {a: number; b: number}[]; n: number
  /** metres to whoever matters: behind him (yards, their-street, bait) or ahead of him (the rest) */
  gap: number; grab: number; torn: boolean; blind: number; pack: number; men: number; far: number
  /** the one verb more: what is on the glass, for how long it has been still, and what it has done */
  thumb: Thumb | null; still: number; btn: boolean; helped: number; own: number
  sheet: number; thrown: number; turn: number; lace: number; hug: {t: number; shake: number; warm: number; who: number} | null; warm: number; boost: number
  sent: [number, number]; prey: {u: number; to: number; next: number; hand: number}; found: number; listen: number; heard: number; beat: number; rings: {lane: number; t: number; rattle: boolean}[]; rattleAt: number
  kids: number; big: number; lions: number; papers: {v: number; lane: number; good: boolean; got: boolean}[]; picked: number
  /** the friend who knows these yards */ pal: number
  trips: number; near: number; wrong: number; auto: number; learnt: Record<Move | 'own', number>; barked: number; cutAt: number; front: boolean; call: ActCall | null; bark: Say | null}
export type Prop = {k: 'dead-end' | 'basket' | 'bus' | 'bench' | 'car' | 'lorry' | 'table' | 'drum' | 'pier' | 'arches' | 'scarf' | 'paper' | 'bag' | 'megaphone' | 'room' | 'cape' | 'pole' | 'envelope' | 'pita'; at: L3; yaw?: number; size?: number; lit?: boolean}
export type FlightScene = {k: 'flight'; v: FlightV; d: number; seg: number; base: number; phase: 'run' | 'last' | 'end'; front: boolean
  things: readonly {id: number; k: ThingK; v: number; lanes: readonly number[]; hit: boolean; /** seconds since he passed it, or -1 */ gone: number; now: boolean}[]
  arch: {v: number; arms: readonly Arm[]; heard: number} | null; rings: readonly {u: number; v: number; r: number; k: number; rattle: boolean}[]
  sheet: number; thrown: number; turn: number; lace: boolean; prey: L3 | null; papers: readonly {at: L3; good: boolean; roll: number}[]; props: readonly Prop[]; kids: number; joy: number; /** how much of a lion there is */ lion: number; watch: number; ask: {u: number; y: number; v: number} | null}

const SHORT = {fence: 'up', crates: 'up', tyres: 'up', dog: 'up', car: 'up', table: 'up', gap: 'up', sheet: 'down', awning: 'down', plank: 'down', bin: 'side', cart: 'side', hug: 'side'} as const satisfies Record<ThingK, Need>
type Way = {/** metres of every stretch */ segs: readonly number[]; pace: readonly [number, number]; /** seconds between two things, first and last */ step: readonly [number, number]; gap: number; up: readonly ThingK[]; down: readonly ThingK[]; side: readonly ThingK[]; arms: readonly Arm[]; looks: readonly number[]; last: number; clock: number}
/** the eight stories: how long, how fast, what lies in the way, and the hour */
export const WAYS: Record<FlightV, Way> = {
  yards: {segs: [54, 58, 60], pace: [4.5, 5.6], step: [1, 0.76], gap: 4, up: ['fence', 'crates', 'fence'], down: ['sheet', 'sheet'], side: ['bin', 'crates'], arms: ['short', 'clear', 'bad'], looks: [0, 1], last: 4.4, clock: 17 * 60 + 25},
  'their-street': {segs: [56, 60, 56], pace: [4.3, 5.2], step: [1.08, 0.86], gap: 4.4, up: ['crates', 'tyres'], down: ['plank'], side: ['bin', 'cart'], arms: ['short', 'clear', 'bad'], looks: [], last: 9.4, clock: 17 * 60 + 10},
  catch: {segs: [52, 56, 62], pace: [4.6, 5.6], step: [1, 0.78], gap: 11, up: ['fence', 'crates'], down: ['sheet'], side: ['bin'], arms: ['up', 'stalls', 'road'], looks: [0], last: 5.4, clock: 8 * 60},
  market: {segs: [58, 62, 70], pace: [5, 6.1], step: [0.98, 0.74], gap: 11, up: ['crates', 'tyres'], down: ['awning', 'plank'], side: ['cart', 'bin'], arms: ['up', 'stalls', 'road'], looks: [0], last: 5.4, clock: 12 * 60 + 20},
  bait: {segs: [58, 60, 62], pace: [5, 6], step: [1.02, 0.78], gap: 4.6, up: ['crates', 'table', 'tyres'], down: ['plank', 'awning'], side: ['bin', 'cart'], arms: ['clear', 'bad', 'clear'], looks: [0, 1, 2], last: 4.6, clock: 23 * 60 + 30},
  crowd: {segs: [46, 48, 48, 46], pace: [4.4, 5.2], step: [1.06, 0.86], gap: 10, up: ['car', 'crates'], down: ['plank'], side: ['hug', 'hug', 'hug'], arms: ['sign', 'still', 'still'], looks: [1, 2], last: 4, clock: 22 * 60 + 15},
  sound: {segs: [46, 48, 48, 46], pace: [4.6, 5.4], step: [1.02, 0.82], gap: 10, up: ['crates', 'tyres'], down: ['plank', 'awning'], side: ['cart', 'bin'], arms: ['true', 'decoy', 'still'], looks: [], last: 5, clock: 19 * 60 + 10},
  retell: {segs: [48, 52, 54], pace: [4.4, 5.2], step: [1.5, 1.24], gap: 0, up: ['fence', 'crates'], down: ['sheet'], side: ['bin', 'cart'], arms: [], looks: [0, 1], last: 4.4, clock: 10 * 60 + 5},
}
export const FLIGHT = {lane: 1.4, table: 0.36, hop: 0.6, duck: 0.62, buffer: 0.12, grace: 0.08, swipe: 0.042, still: 0.26, grab: 1.25, collar: 0.35, end: 3.3, shirt: 1.5, tie: 0.8, far: 10, roof: 1.9, back: 3.7} as const
const isV = (v: string | undefined): v is FlightV => !!v && v in WAYS
const total = (v: FlightV): number => WAYS[v].segs.reduce((a, b) => a + b, 0)
const paceAt = (v: FlightV, d: number): number => { const [a, b] = WAYS[v].pace; return lerp(a, b, clamp(d / total(v))) }
/** is it he who is hunted, or somebody he is after */
const hunted = (v: FlightV): boolean => v === 'yards' || v === 'their-street' || v === 'bait'
const after = (v: FlightV): v is 'catch' | 'market' => v === 'catch' || v === 'market'
const laneU = (s: Pick<FlightS, 'v'>, l: number): number => (l - 1) * (s.v === 'retell' ? FLIGHT.table : FLIGHT.lane)
const wob = (i: number): number => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const K = 'story.act3d.flight.'

/* ─── what is laid ahead of him ─── */

/** one stretch: phrases of three or four, a rest, a surprise at the end of the second; then three arches (or the end of it) */
function lay(s: FlightS): void {
  const W = WAYS[s.v], len = W.segs[s.seg]!, end = s.from + len, r = seeded(s.seed * 31 + s.seg * 977 + W.segs.length * 13 + s.v.length), one = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length) % a.length]!
  const up = s.way === 'up' ? (['gap', 'crates', 'gap'] as const) : W.up, down = W.down, side = s.way === 'stalls' ? (['cart', 'bin'] as const) : W.side
  // the four phrases: a leap, a weave, a dive, a mix; between the stalls it is mostly a weave
  const rhythm: readonly (readonly Need[])[] = s.way === 'stalls' ? [['side', 'side', 'up', 'side'], ['side', 'down', 'side']] : s.way === 'up' ? [['up', 'down', 'up'], ['up', 'up', 'down', 'up']] : s.v === 'crowd' ? [['side', 'up', 'side'], ['side', 'side', 'down'], ['up', 'side', 'side']] : [['up', 'up', 'side'], ['side', 'side', 'up'], ['down', 'up', 'down'], ['up', 'down', 'side', 'up']]
  let v = s.from + (s.seg ? 7.5 : 10), free = 1, phrase = 0
  for (;;) {
    const beats = one(rhythm), room = paceAt(s.v, v) * lerp(W.step[0], W.step[1], clamp(v / total(s.v)))
    for (const [i, need] of beats.entries()) {
      if (v > end - 7) break
      // the surprise: under a line the moment he lands, or a dog behind an open gate
      const jolt = phrase === 1 && i === beats.length - 1, k: ThingK = jolt && s.v !== 'retell' && (s.v === 'yards' || s.v === 'bait') ? 'dog' : one(need === 'up' ? up : need === 'down' ? down : side), what = SHORT[k]
      const n = what === 'side' ? one([0, 1, 2].filter(l => l !== free)) : free
      const lanes = what !== 'side' ? (what === 'up' && k !== 'fence' && k !== 'gap' && k !== 'car' && r() < 0.35 ? [0, 1, 2].filter(l => l !== one([0, 2])) : [0, 1, 2]) : r() < 0.6 + 0.1 * s.lv ? [0, 1, 2].filter(l => l !== n) : [free]
      if (what === 'side') free = n
      s.things.push({id: s.n++, v, k, need: what, lanes, done: false, hit: false, at: -9})
      if (jolt && v < end - 11) { v += room * 0.86; s.things.push({id: s.n++, v, k: one(down), need: 'down', lanes: [0, 1, 2], done: false, hit: false, at: -9}) }
      v += room
    }
    phrase++
    if (v > end - 7) break
    // the rest: a breath, or the picture turns and looks at him and at what is behind him
    if (phrase === 1 && W.looks.includes(s.seg)) { const a = v - room * 0.55, pace = paceAt(s.v, v); s.looks.push({a, b: a + pace * 1.7}); v = a + pace * 2.9 } else v += room * 0.75
  }
  s.fork = s.seg < W.segs.length - 1 && W.arms.length ? {v: end, arms: shuffled(W.arms, r)} : null
}
const shuffled = <T>(a: readonly T[], r: () => number): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)) % (i + 1); [b[i], b[j]] = [b[j]!, b[i]!] } return b }

function start(o: {act: FlightS['act']; seed: number; level: number; v?: string; coast?: boolean}): FlightS {
  const v: FlightV = isV(o.v) ? o.v : 'yards'
  const s: FlightS = {act: o.act, kind: 'flight', t: 0, done: false, lv: o.level, limit: 120, assist: false, fx: [], seed: o.seed, v, inland: o.coast === false, phase: 'run', pt: 0, out: null, d: 0, from: 0, seg: 0, way: 'clear', base: 0, speed: 0,
    lane: 1, u: 0, hop: 0, high: 0.8, hung: false, duck: 0, stumble: 0, moveAt: -9, moved: null, wall: 0, buf: null, due: null, things: [], fork: null, looks: [], n: 0,
    gap: WAYS[v].gap, grab: 0, torn: false, blind: 0, pack: v === 'their-street' ? 2 : 3, men: 3, far: 0, thumb: null, still: 0, btn: false, helped: 0, own: 0,
    sheet: 0, thrown: -9, turn: 0, lace: 0, hug: null, warm: 0, boost: 0, sent: [-99, -99], prey: {u: 0, to: 0, next: 2, hand: 0}, found: 0, listen: 0, heard: 0, beat: 0, rings: [], rattleAt: 0,
    kids: 5, big: 0, lions: 0, papers: [], picked: 0, pal: 1, trips: 0, near: 0, wrong: 0, auto: 0, learnt: {left: 0, right: 0, up: 0, down: 0, own: 0}, barked: -1, cutAt: -9, front: v === 'their-street', call: null, bark: null}
  lay(s); say(s, 'go'); return s
}

const call = (s: FlightS, key: string, good: boolean): void => { s.call = {key: `story.act3d.call.flight-${key}`, at: s.t, good} }
/** who speaks at a moment of each story */
const VOICE: Record<FlightV, Record<'go' | 'trip' | 'look' | 'last', string>> = {
  yards: {go: 'mate', trip: 'big', look: 'big', last: 'her'}, 'their-street': {go: 'boy:7', trip: 'big', look: 'big', last: 'boy:7'}, catch: {go: 'mate', trip: 'boy:8', look: 'mate', last: 'mate'}, market: {go: 'mate', trip: 'man:3', look: 'mate', last: 'mate'},
  bait: {go: 'guard:0', trip: 'guard:1', look: 'guard:2', last: 'guard:0'}, crowd: {go: 'man:0', trip: 'man:0', look: 'man:1', last: 'hero'}, sound: {go: 'hero', trip: 'hero', look: 'hero', last: 'guard:0'}, retell: {go: 'mate', trip: 'mate', look: 'boy:1', last: 'boy:1'},
}
const say = (s: FlightS, what: 'go' | 'trip' | 'look' | 'last'): void => { s.bark = {key: `${K}say.${s.v}.${what}`, who: VOICE[s.v][what], at: s.t} }
const cut = (s: FlightS): void => { s.cutAt = s.t }

/* ─── the finger ─── */

const laneNow = (s: FlightS): number => clamp(Math.round(s.u / (s.v === 'retell' ? FLIGHT.table : FLIGHT.lane)) + 1, 0, 2)
const nextThing = (s: FlightS): Thing | undefined => s.things.find(x => !x.done)
/** seconds until he is at it */
const until = (s: FlightS, v: number): number => (v - s.d) / Math.max(1, paceAt(s.v, s.d))
/** a verb is on: the finger is down and still, or the button is */
const verb = (s: FlightS): boolean => s.btn || s.helped > 0 || (!!s.thumb && s.thumb.friend === null && s.still >= FLIGHT.still)

function move(s: FlightS, m: Move): ActCue[] {
  if (s.phase === 'end' || s.done) return []
  s.learnt[m]++
  if (s.phase === 'last') return lastMove(s, m)
  // a hand on his collar: any way at all tears him loose, once
  if (s.grab > 0) { s.grab = 0; s.torn = true; s.gap = 2; s.stumble = 0; call(s, 'loose', true); burst(s, 'dust', {u: s.u, y: 1, v: -0.2}, 10); return ['brush', 'clap'] }
  if (s.hug) { if (m === 'left' || m === 'right') { s.hug.shake++; return ['brush'] } return ['tick'] }
  s.moveAt = s.t; s.moved = m
  if (m === 'left' || m === 'right') {
    const to = s.lane + ((m === 'right') === !s.front ? 1 : -1)
    // against the wall there is no lane: his shoulder brushes it, and he and the finger both know it
    if (to < 0 || to > 2) { s.wall = to < 0 ? -1 : 1; return ['brush'] }
    s.lane = to; return answer(s, ['step'])
  }
  if (m === 'up') {
    if (s.hop > 0) { if (s.hop < FLIGHT.buffer) s.buf = {m, until: s.t + FLIGHT.buffer * 2}; else if (!s.hung) { s.hung = true; s.hop += FLIGHT.buffer } return ['tick'] }
    const x = nextThing(s); s.duck = 0; s.hop = FLIGHT.hop; s.hung = false; s.high = x?.k === 'car' && until(s, x.v) < 0.8 ? 1.62 : 0.8; return answer(s, ['step'])
  }
  s.hop = 0; s.duck = FLIGHT.duck; return answer(s, ['brush'])
}
/** a thing he had already touched, answered in time after all */
function answer(s: FlightS, cues: ActCue[]): ActCue[] { const x = s.due && s.things.find(q => q.id === s.due!.id); if (x && !x.done && passes(s, x)) { s.due = null; return [...cues, ...past(s, x)] } return cues }

/** where a friend stands beside the way, and so where on the glass he can be flicked */
const friendAt = (s: FlightS, side: 0 | 1): L3 => { const k = clamp((s.t - s.sent[side]) / 0.7), on = s.t - s.sent[side] < 3.4 ? k : 1 - clamp((s.t - s.sent[side] - 3.4) / 0.9), d = side ? 1 : -1; return {u: clamp(s.u * 0.7 + d * 1.95, -2.2, 2.2), y: 0, v: lerp(5.2, s.gap + 1.1, on)} }
const canSend = (s: FlightS, side: 0 | 1): boolean => after(s.v) && s.phase === 'run' && s.t - s.sent[side] > 5.5
function send(s: FlightS, side: 0 | 1): ActCue[] {
  if (!canSend(s, side)) return ['tick']
  s.sent[side] = s.t; s.learnt.own++; s.own++
  const d = side ? 1 : -1, there = Math.sign(s.prey.to) === d || s.prey.to === 0
  s.gap = Math.max(floorOf(s), s.gap - (there ? 1.3 : 0.8)); s.prey.to = s.t - s.sent[side ? 0 : 1] < 4.4 ? 0 : -d * FLIGHT.lane; s.prey.next = s.t + 2.6; call(s, 'side', true)
  return ['whistle', 'step']
}

function input(s: FlightS, i: Touch3): ActCue[] {
  const id = i.id ?? 0, asp = i.aspect ?? 0.46
  if (s.thumb && s.thumb.id !== id) return []
  if (i.k === 'up') { if (!s.thumb) return []; s.thumb = null; s.still = 0; return letGo(s) }
  if (i.k === 'down' || !s.thumb) {
    // the finger comes down on a friend: the flick is his
    let friend: 0 | 1 | null = null
    if (after(s.v) && s.phase === 'run') for (const w of [0, 1] as const) { const f = friendAt(s, w), g = glassOf(cam(s, asp), asp, {...f, y: 0.9}); if (g.front && Math.hypot((g.x - i.p.x) * asp, g.y - i.p.y) < 0.085) friend = w }
    s.thumb = {p: {...i.p}, id, dir: null, last: i.t, friend}; s.still = 0; return []
  }
  const h = s.thumb, dx = (i.p.x - h.p.x) * asp, dy = i.p.y - h.p.y, far = Math.hypot(dx, dy)
  if (h.friend !== null) { if (far < FLIGHT.swipe) return []; const w = h.friend; h.friend = null; h.p = {...i.p}; h.last = i.t; h.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down'; return send(s, w) }
  const dir: Move = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down'
  // one long stroke is one move: while it goes on the same way the anchor slides with it; a stop or a turn arms it again
  if (h.dir === dir && far > 0.004 && i.t - h.last < 110) { h.p = {...i.p}; h.last = i.t; s.still = 0; return [] }
  if (far < FLIGHT.swipe) return []
  h.p = {...i.p}; h.dir = dir; h.last = i.t; s.still = 0
  return move(s, dir)
}
/** the finger goes up: whatever the verb held is let go on purpose */
function letGo(s: FlightS): ActCue[] {
  if (s.sheet > 0 && s.phase === 'run') { s.sheet = 0; s.thrown = s.t; s.blind = 1.3; s.gap = Math.min(6, s.gap + 1.7); s.own++; s.learnt.own++; call(s, 'sheet', true); return ['brush', 'clap'] }
  return []
}
const cancel = (s: FlightS): void => { s.thumb = null; s.still = 0; s.btn = false }

/* ─── what happens to him ─── */

function passes(s: FlightS, x: Thing): boolean { return !x.lanes.includes(x.need === 'side' ? s.lane : laneNow(s)) || (x.need === 'up' ? s.hop > 0 : x.need === 'down' ? s.duck > 0 : false) }
/** past it: a metre to the good, and how close it was */
function past(s: FlightS, x: Thing): ActCue[] {
  x.done = true; x.at = s.t; const close = s.t - s.moveAt < 0.2 && x.lanes.length > 0, ev: ActCue[] = []
  if (s.auto > 0) s.auto--
  if (x.k === 'sheet' && s.v === 'yards' && s.duck > 0 && (s.thumb || s.btn || s.helped > 0) && !s.sheet) { s.sheet = 1; ev.push('page') }
  if (hunted(s.v)) s.gap = s.v === 'bait' ? s.gap + 0.12 : Math.min(6, s.gap + (close ? 0.4 : 0.16)); else if (s.v === 'retell') s.kids = Math.min(16, s.kids + (close ? 0.6 : 0.45)); else s.gap = Math.max(floorOf(s), s.gap - (s.way === 'up' ? 0.62 : close ? 0.5 : 0.36))
  if (!close) return ev
  s.near++; burst(s, x.need === 'down' ? 'dust' : 'spark', {u: s.u, y: x.need === 'down' ? 1.1 : 0.35, v: 0.1}, 7)
  if (s.near % 3 === 1) call(s, x.k === 'dog' ? 'jaw' : 'near', true)
  return [...ev, x.k === 'dog' ? 'bark' : 'tick']
}
/** whoever he is after is let nearer a stretch at a time, and caught only in the last */
const floorOf = (s: FlightS): number => (after(s.v) ? (s.seg === 0 ? 5.2 : s.seg === 1 || s.d < s.from + WAYS[s.v].segs[2]! * 0.5 ? 2.6 : 1) : 2.4)
function trip(s: FlightS, x: Thing): ActCue[] {
  x.done = x.hit = true; x.at = s.t; s.due = null; if (s.auto > 0) s.auto--
  if (x.k === 'hug') { s.hug = {t: 0, shake: 0, warm: 0, who: x.id % 2}; s.hop = s.duck = 0; if (s.warm + s.trips === 0) say(s, 'go'); return ['clap'] }
  s.trips++; s.stumble = 0.75; s.sheet = 0; burst(s, 'dust', {u: s.u, y: 0.3, v: 0.3}, 14); call(s, 'trip', false); if (s.trips % 3 === 1) say(s, 'trip')
  if (s.v === 'retell') s.kids = Math.max(0, s.kids - 1.1)
  else if (!hunted(s.v)) { s.gap = Math.min(14, s.gap + 1.1); if (s.way === 'up') { s.way = 'road'; s.gap = Math.min(14, s.gap + 0.8) } } else s.gap -= 1.5
  return ['bounce']
}
/** through an arch: what was in it */
function through(s: FlightS): ActCue[] {
  const f = s.fork!, arm = f.arms[laneNow(s)]!, ev: ActCue[] = ['door']
  s.from = f.v; s.seg++; s.way = arm; s.fork = null; s.rings = []; s.listen = 0; s.heard = 0; s.rattleAt = 0; cut(s)
  const good = arm === 'short' || arm === 'sign' || arm === 'true'
  if (arm === 'short') s.gap = Math.min(6, s.gap + 1.2)
  if (arm === 'bad') { s.gap -= 1.6; s.wrong++; call(s, 'cut-off', false); say(s, 'trip'); ev.push('gauge-down') }
  if (arm === 'sign') { s.found++; s.gap = Math.max(2.4, s.gap - 2.2) }
  if (arm === 'true') { s.found++; s.gap = Math.max(2.4, s.gap - 2) }
  if (arm === 'still') { s.wrong++; s.gap = Math.min(14, s.gap + 2); call(s, s.v === 'sound' ? 'quiet' : 'lost', false); ev.push('gauge-down') }
  if (arm === 'decoy') { s.wrong++; s.gap = Math.min(14, s.gap + 2.4); call(s, 'other-drum', false); ev.push('gauge-down') }
  if (good) { call(s, arm === 'short' ? 'short' : arm === 'sign' ? 'sign' : 'ours', true); ev.push('reveal') }
  if (arm === 'up') call(s, 'over', true)
  if (s.v === 'their-street') s.front = true
  if (s.seg === 1) say(s, 'look')
  lay(s); return ev
}
function finish(s: FlightS, out: Out): ActCue[] {
  s.phase = 'end'; s.pt = 0; s.out = out; s.hop = s.duck = 0; s.front = false; s.thumb = null; s.hug = null; s.rings = []; cut(s); s.bark = {key: `${K}say.out.${out}`, who: SAYS[out], at: s.t + 0.5}; s.call = null
  return [LOST.has(out) ? 'crowd-groan' : out === 'megaphone' || out === 'lion' || out === 'step' ? 'crowd-roar' : 'keep']
}
/** the way is over: he stands before what it led to */
function arrive(s: FlightS): ActCue[] {
  if (after(s.v)) return s.gap < 4.6 ? spill(s) : finish(s, s.v === 'catch' ? 'bench' : 'melons')
  if (s.v === 'sound' && s.found < 2) return finish(s, 'decoy')
  if (s.v === 'retell' && s.kids < 1.5) return finish(s, 'bell')
  s.phase = 'last'; s.pt = 0; s.things = []; s.hop = s.duck = 0; s.sheet = 0; s.hug = null; s.lane = 1; s.still = 0; s.moved = null; cut(s); say(s, 'last'); return ['reveal']
}
/** he has it: the bag bursts, the paper tears, and it is all over the lanes */
function spill(s: FlightS): ActCue[] {
  // six children who close both sides and touch nobody: he hands it over himself
  if (s.v === 'market' && Math.max(s.t - s.sent[0], s.t - s.sent[1]) < 5 && Math.abs(s.sent[0] - s.sent[1]) < 1.6) return finish(s, 'closed')
  const r = seeded(s.seed * 17 + 5), good = [2 + Math.floor(r() * 2), 6 + Math.floor(r() * 3)]
  s.phase = 'last'; s.pt = 0; s.things = []; s.fork = null; s.looks = []; s.way = 'road'; s.papers = []; let l = s.lane
  for (let i = 0; i < 11; i++) { if (good.includes(i)) l = (l + 1 + Math.floor(r() * 2)) % 3; const at = good.includes(i) ? l : Math.floor(r() * 3) % 3; s.papers.push({v: s.d + 5 + i * 1.75, lane: at, good: good.includes(i), got: false}) }
  call(s, 'burst', true); say(s, 'last'); burst(s, 'confetti', {u: s.prey.u, y: 1.2, v: 1.4}, 24); return ['objective', 'page']
}

function lastMove(s: FlightS, m: Move): ActCue[] {
  if (after(s.v)) { if (m === 'left' || m === 'right') { s.lane = clamp(s.lane + (m === 'right' ? 1 : -1), 0, 2); return ['step'] } return ['tick'] }
  if (s.v === 'their-street') { if (m === 'up' && s.hop <= 0) { if (Math.abs(stepV(s) - 0.4) < 1.25) return finish(s, 'step'); s.hop = FLIGHT.hop; return ['step'] } return ['tick'] }
  if (s.pt < 0.35) return ['tick']
  const aside = m === 'left' || m === 'right'
  switch (s.v) {
    case 'yards': return finish(s, m === 'up' ? 'basket' : aside ? 'sheet' : 'stood')
    case 'bait': return finish(s, m === 'left' && !s.inland ? 'sea' : aside ? 'home' : m === 'up' ? 'doors' : 'ten-steps')
    case 'crowd': return finish(s, m === 'up' ? 'megaphone' : followed(s))
    case 'sound': return finish(s, m === 'up' ? 'bought' : aside ? 'swapped' : 'told')
    default: return finish(s, aside ? 'mate' : ownStory(s))
  }
}
const followed = (s: FlightS): Out => (s.found >= 2 ? 'limp' : 'pita')
const ownStory = (s: FlightS): Out => (s.lions > 0 ? 'lion' : 'exact')
/** where the back step of the bus is, once it comes past them all */
const stepV = (s: FlightS): number => -11 + (s.pt - 0.8) * 4.3 - 1.7 * Math.max(0, Math.min(s.pt, 5) - 2.6)

function lastStep(s: FlightS, dt: number): ActCue[] {
  const over = s.pt >= WAYS[s.v].last, held = verb(s)
  if (after(s.v)) {
    s.speed = 3.9; s.d += s.speed * dt; s.u += (laneU(s, s.lane) - s.u) * Math.min(1, dt * 12); const ev: ActCue[] = []
    if (s.auto > 0) { const p = s.papers.find(q => q.good && !q.got && q.v > s.d); if (p) s.lane = p.lane }
    for (const p of s.papers) if (!p.got && Math.abs(p.v - s.d) < 0.3 && Math.abs(laneU(s, p.lane) - s.u) < 0.55) { p.got = true; if (p.good) { s.picked++; burst(s, 'spark', {u: s.u, y: 0.9, v: 0.2}, 10); call(s, s.v === 'catch' ? 'page' : 'note', true); ev.push('sticker') } else ev.push('page') }
    if (over) return [...ev, ...finish(s, s.v === 'catch' ? (s.picked > 1 ? 'whole' : s.picked ? 'headless' : 'seen') : s.picked > 1 ? 'money' : 'part')]
    return ev
  }
  if (s.v === 'their-street') {
    const walk = s.pt > 5.4; s.speed = lerp(s.speed, walk ? 1.25 : paceAt(s.v, s.d), Math.min(1, dt * 3)); s.d += s.speed * dt; s.u += (laneU(s, 1) - s.u) * Math.min(1, dt * 6)
    if (s.auto > 0 && Math.abs(stepV(s) - 0.4) < 0.5) return finish(s, 'step')
    // the bus has gone. In the shirt they all know he is theirs; inside out he is one more who is walking
    if (walk && s.turn < 1) return finish(s, 'seam')
    if (walk) { s.big = held ? s.big + dt : 0; if (s.big > 0.9) return finish(s, 'right-way') }
    return over ? finish(s, 'silent') : []
  }
  s.speed = 0; s.big = held && s.pt > 0.5 ? s.big + dt : 0
  if (!over && s.big < 0.5) return []
  return finish(s, s.v === 'yards' ? 'stood' : s.v === 'bait' ? 'ten-steps' : s.v === 'crowd' ? followed(s) : s.v === 'sound' ? 'told' : ownStory(s))
}

/** the one verb more, while it is on (the friends' is a flick: `send`; the sheet's is a letting go: `letGo`) */
function ownStep(s: FlightS, dt: number): ActCue[] {
  const on = verb(s) && !s.hug && s.grab <= 0, ev: ActCue[] = []
  if (s.v === 'their-street' && on && s.turn < 1) { s.turn = Math.min(1, s.turn + dt / FLIGHT.shirt); if (s.turn >= 1) { s.own = clamp(s.d / total(s.v), 0.01, 1); s.learnt.own += 2; s.gap = Math.min(6.5, s.gap + 1); call(s, 'turned', true); say(s, 'look'); ev.push('reveal') } }
  if (s.v === 'bait') {
    if (s.d > 26 && s.lace === 0) s.lace = 0.01
    if (s.lace > 0) s.lace += dt
    if (on) { s.own += dt; if (s.lace > 0 && s.own > FLIGHT.tie) { s.lace = -14; s.learnt.own += 2; call(s, 'tied', true); ev.push('click') } } else s.own = 0
    if (s.lace < 0) s.lace = Math.min(0, s.lace + dt)
    if (s.lace > 7.5) { s.lace = 0.01; s.trips++; s.stumble = 0.8; s.gap -= 1.4; call(s, 'lace', false); burst(s, 'dust', {u: s.u, y: 0.2, v: 0.2}, 10); ev.push('bounce') }
  }
  if (s.v === 'sound') { s.listen = clamp(s.listen + (on ? dt / 0.45 : -dt / 0.3)); if (on && s.fork && s.fork.v - s.d < 34) { const was = s.heard; s.heard += dt; if (was < 0.9 && s.heard >= 0.9) { s.own++; s.learnt.own += 2; call(s, 'heard', true); ev.push('reveal') } } }
  if (s.v === 'retell') {
    // the longer he hangs there, the bigger yesterday gets: one child, another, and then a lion
    if (on && s.moved && s.big < 1.35) { const was = s.big; s.big += dt; if (s.moved === 'up') s.hop = Math.max(s.hop, 0.3); if (s.moved === 'down') s.duck = Math.max(s.duck, 0.2)
      if (Math.floor(was / 0.4) < Math.floor(s.big / 0.4)) { s.kids = Math.min(16, s.kids + 1); s.own++; s.learnt.own++; ev.push('clap') }
      if (was < 1.2 && s.big >= 1.2) { s.lions++; s.kids = Math.min(16, s.kids + 2); call(s, 'lion', true); burst(s, 'chalk', {u: 0, y: 1.8, v: 1.6}, 16); ev.push('crowd-roar') } }
    if (!on) s.big = 0
  }
  return ev
}

/** arms round his neck: out of them, or into them */
function hugStep(s: FlightS, dt: number): ActCue[] {
  const h = s.hug!; h.t += dt; s.speed = 0; s.gap = Math.min(14, s.gap + 0.55 * dt)
  if (verb(s)) h.warm += dt
  if (h.shake >= 2) { s.hug = null; s.stumble = 0; call(s, 'slipped', true); return ['step'] }
  if (h.warm > 1.1) { s.hug = null; s.warm++; s.learnt.own += 2; s.boost = 2.4; s.gap = Math.max(2.4, s.gap - 0.9); call(s, 'hug', true); burst(s, 'confetti', {u: s.u, y: 1.7, v: 0.3}, 18); return ['crowd-roar'] }
  if (h.t > 2.8) { s.hug = null; s.wrong++; return ['step'] }
  return []
}

function step(s: FlightS, dt: number): ActCue[] {
  if (s.done) return []
  s.t += dt; s.pt += dt; s.helped = Math.max(0, s.helped - dt); if (s.thumb) s.still += dt
  s.fx = fxAlive(s); const was = s.d
  if (s.phase === 'end') { if (s.pt >= FLIGHT.end) s.done = true; return [] }
  if (s.phase === 'last') s.base += (0 - s.base) * Math.min(1, dt * 7)
  const ev = s.phase === 'last' ? lastStep(s, dt) : runStep(s, dt)
  // what flew up stays where it flew up: the street goes past under him
  if (s.v !== 'retell') for (const f of s.fx) f.at.v -= s.d - was
  return ev
}

function runStep(s: FlightS, dt: number): ActCue[] {
  const ev: ActCue[] = [], W = WAYS[s.v]
  s.hop = Math.max(0, s.hop - dt); s.duck = Math.max(0, s.duck - dt); s.stumble = Math.max(0, s.stumble - dt); s.blind = Math.max(0, s.blind - dt); s.boost = Math.max(0, s.boost - dt); s.wall *= Math.max(0, 1 - dt * 7)
  if (s.buf && s.hop <= 0) { const m = s.buf.m, ok = s.t <= s.buf.until; s.buf = null; if (ok) ev.push(...move(s, m)) }
  if (s.grab > 0) { s.grab -= dt; if (s.assist && s.auto > 0 && s.grab < 0.8) ev.push(...move(s, 'up')); else if (s.grab <= 0) return [...ev, ...finish(s, CAUGHT[s.v] ?? 'half-scarf')] }
  if (s.hug) return [...ev, ...hugStep(s, dt)]
  helpStep(s, ev); ev.push(...ownStep(s, dt))
  const on = verb(s), slow = s.grab > 0 ? 0.6 : s.stumble > 0 ? 0.5 : s.v === 'their-street' && on && s.turn < 1 ? 0.72 : s.v === 'bait' && on ? 0.32 : s.v === 'sound' ? 1 - 0.97 * s.listen : 1
  s.speed += (paceAt(s.v, s.d) * slow * (s.boost > 0 ? 1.18 : 1) * Math.min(1, 0.45 + s.t * 0.7) - s.speed) * Math.min(1, dt * 9)
  s.d += s.speed * dt; s.u += (laneU(s, s.lane) - s.u) * Math.min(1, dt * 13); s.base += ((s.way === 'up' && !(s.fork && s.fork.v - s.d < 5.5) ? FLIGHT.roof : 0) - s.base) * Math.min(1, dt * 7)
  // what he has come to
  for (const x of s.things) {
    if (x.done || x.v > s.d + 0.12) continue
    if (passes(s, x)) { ev.push(...past(s, x)); continue }
    if (s.due?.id !== x.id) { s.due = {id: x.id, until: s.t + FLIGHT.grace}; continue }
    if (s.t >= s.due.until) ev.push(...trip(s, x))
  }
  const dog = nextThing(s); if (dog?.k === 'dog' && s.barked !== dog.id && dog.v - s.d < 6.5) { s.barked = dog.id; ev.push('bark') }
  if (s.things.length > 22) s.things = s.things.filter(x => x.v > s.d - 9)
  // in their street the lens runs ahead of him, and at a corner it goes behind him: he and the thumb have to see what is in the arches
  if (s.v === 'their-street' && s.front && s.fork && (s.fork.v - s.d < 8 || (s.fork.v - s.d < 15 && until(s, nextThing(s)?.v ?? s.fork.v) > 0.7))) { s.front = false; cut(s) }
  // the picture turns at a rest, and turns back before the next thing
  if (s.v !== 'their-street') { const look = s.looks.some(l => s.d >= l.a && s.d < l.b) && !s.hug; if (look !== s.front) { s.front = look; cut(s); if (look) say(s, s.seg || s.v !== 'yards' ? 'look' : 'trip') } }
  ev.push(...gapStep(s, dt)); if (s.phase !== 'run') return ev
  if (s.v === 'sound') ev.push(...drumStep(s))
  if (s.fork && s.d >= s.fork.v) ev.push(...through(s))
  else if (!s.fork && s.d >= s.from + W.segs[s.seg]!) { if (s.seg < W.segs.length - 1) { s.from += W.segs[s.seg]!; s.seg++; lay(s) } else ev.push(...arrive(s)) }
  palStep(s, dt); return ev
}

const CAUGHT: Partial<Record<FlightV, Out>> = {yards: 'half-scarf', 'their-street': 'seam', bait: 'pledge'}
/** who is near, and what they do about it */
function gapStep(s: FlightS, dt: number): ActCue[] {
  const on = verb(s)
  if (s.v === 'retell') return s.kids <= 0 && s.d > total(s.v) * 0.3 ? finish(s, 'bell') : []
  if (after(s.v)) {
    s.gap = Math.min(14, s.gap + 0.1 * dt)
    if (s.t >= s.prey.next) { const r = wob(s.seed + Math.floor(s.t * 3)), shut = [s.t - s.sent[0] < 3.4, s.t - s.sent[1] < 3.4]; s.prey.to = r < 0.33 ? 0 : (r < 0.66 ? !shut[0] : shut[1] && !shut[0]) ? -FLIGHT.lane : shut[1] ? 0 : FLIGHT.lane; s.prey.next = s.t + 1.7 + wob(s.seed * 3 + s.n) * 1.2; s.prey.hand = (s.prey.hand + 1) % 2 }
    s.prey.u += (s.prey.to - s.prey.u) * Math.min(1, dt * 3.4)
    return s.seg > 1 && s.gap <= 1.15 ? spill(s) : []
  }
  if (!hunted(s.v)) { s.gap = Math.min(14, s.gap + (s.v === 'sound' ? 0.5 * s.listen : 0.04) * dt); return [] }
  if (s.v === 'their-street') {
    // in the shirt there are more of them at every corner; inside out they look for somebody else
    if (s.turn >= 1) { s.gap = Math.min(6.5, s.gap + 0.2 * dt); s.pack = Math.max(1.6, s.pack - 0.22 * dt) } else { s.gap -= (0.09 + (on ? 0.5 : 0)) * dt; s.pack = Math.min(5, s.pack + 0.16 * dt) }
  } else if (s.v === 'bait') {
    s.gap += (on ? -2.5 : s.stumble > 0 ? 0 : 0.6) * dt
    // he is no use to anybody out of sight: one by one they turn round, and there is a house behind them
    if (s.gap > FLIGHT.far) { s.far += dt; if (s.far > 2.2) { s.far = 0; s.men--; s.gap = 8; s.wrong++; call(s, 'back', false); if (s.men <= 0) return finish(s, 'turned-back'); return ['gauge-down'] } } else s.far = Math.max(0, s.far - dt)
  } else s.gap = Math.min(6, s.gap - (s.blind > 0 ? 0 : 0.045) * dt)
  if (s.gap > FLIGHT.collar || s.grab > 0) return []
  s.gap = FLIGHT.collar
  if (s.torn) return finish(s, CAUGHT[s.v]!)
  s.grab = FLIGHT.grab; s.stumble = 0; call(s, 'collar', false); return ['gauge-down']
}
/** the drums of the arches ahead, one after the other; only his own rattles after the stroke */
function drumStep(s: FlightS): ActCue[] {
  const ev: ActCue[] = []; s.rings = s.rings.filter(r => s.t - r.t < 1.3)
  if (s.rattleAt && s.t >= s.rattleAt) { s.rattleAt = 0; ev.push('coins') }
  if (!s.fork || s.t < s.beat) return ev
  const live = [0, 1, 2].filter(l => s.fork!.arms[l] !== 'still'), l = live[Math.round(s.t / 0.78) % live.length]!, ours = s.fork.arms[l] === 'true'
  s.beat = s.t + 0.78; s.rings.push({lane: l, t: s.t, rattle: ours}); if (ours) s.rattleAt = s.t + 0.13; return [...ev, 'drum']
}
/** the friend ahead of him knows these yards: he is always in the lane that is open */
function palStep(s: FlightS, dt: number): void {
  const at = s.d + 3.2, x = s.things.find(q => q.v > at - 0.4 && q.v < at + 5 && q.need === 'side'), want = x ? [0, 1, 2].filter(l => !x.lanes.includes(l)).sort((a, b) => Math.abs(laneU(s, a) - s.pal) - Math.abs(laneU(s, b) - s.pal))[0]! : s.fork && s.fork.v - at < 7 ? Math.max(0, s.fork.arms.indexOf('short')) : s.lane === 0 ? 1 : 0
  s.pal += clamp(laneU(s, want) - s.pal, -dt * 4.5, dt * 4.5)
}

/* ─── the assist: the next right thing, done for him ─── */

const best = (s: FlightS): number => { const a = s.fork!.arms; return Math.max(0, a.findIndex(x => x === 'short' || x === 'sign' || x === 'true' || x === 'up')) }
const freeLane = (s: FlightS, x: Thing): number => [0, 1, 2].filter(l => !x.lanes.includes(l)).sort((a, b) => Math.abs(a - s.lane) - Math.abs(b - s.lane))[0] ?? s.lane
function helpStep(s: FlightS, ev: ActCue[]): void {
  if (s.auto <= 0 || s.grab > 0) return
  const x = nextThing(s), k = x ? until(s, x.v) : 9
  if (x && x.need === 'side' && k < 1.1 && x.lanes.includes(s.lane)) { s.lane = freeLane(s, x); s.moveAt = s.t - 0.3; ev.push('step') }
  else if (x && x.need === 'up' && k < 0.3 && s.hop <= 0) { ev.push(...move(s, 'up')); s.moveAt = s.t - 0.3 }
  else if (x && x.need === 'down' && k < 0.3 && s.duck <= 0) { ev.push(...move(s, 'down')); s.moveAt = s.t - 0.3 }
  if (s.fork && until(s, s.fork.v) < 1 && (!x || x.v > s.fork.v)) s.lane = best(s)
}
function tap(s: FlightS): ActCue[] {
  if (s.done || s.phase === 'end') return []
  s.assist = true; s.auto = 3
  if (s.phase === 'last') return after(s.v) || s.v === 'their-street' ? [] : s.pt > 1.1 ? lastMove(s, s.v === 'crowd' ? 'left' : 'up') : []
  if (s.grab > 0) return move(s, 'up')
  if (s.hug) return move(s, 'left')
  const x = nextThing(s), calm = !x || until(s, x.v) > 1
  if (s.sheet > 0) return letGo(s)
  if (s.v === 'their-street' && s.turn < 1 && s.d > 30) s.helped = FLIGHT.shirt + 0.1
  if (s.v === 'bait' && (s.gap > 7 || (s.lace > 3 && s.gap > 4))) s.helped = 1
  if (s.v === 'sound' && s.fork && s.heard < 1 && s.fork.v - s.d < 20 && calm) s.helped = 1.5
  if (after(s.v)) for (const w of [0, 1] as const) if (canSend(s, w)) return send(s, w)
  return ['tick']
}

/* ─── the bodies ─── */

const hopK = (s: FlightS): number => { const k = clamp(1 - s.hop / FLIGHT.hop); return s.hop > 0 ? 4 * k * (1 - k) : 0 }
const P = (u: number, y: number, v: number): L3 => ({u, y, v})
const A = (at: L3, face: number, pose: ArenaPose): ArenaActor => ({at, face, pose})
type Cast = ArenaActor & {who: string}
const C = (who: string, at: L3, face: number, pose: ArenaPose): Cast => ({who, at, face, pose})
const HOME = Math.PI

function hero(s: FlightS): ArenaActor {
  if (s.phase === 'end') return endOf(s).hero
  if (s.phase === 'last' && !after(s.v) && s.v !== 'their-street') return lastHero(s)
  const y = s.base + s.high * hopK(s), air = s.hop > 0, table = s.v === 'retell', on = verb(s), lean = clamp((laneU(s, s.lane) - s.u) * 0.5, -0.45, 0.45)
  const pose: ArenaPose = {speed: s.speed, effort: clamp(0.35 + s.d / total(s.v) * 0.5), lean: 0.14, mood: hunted(s.v) && s.gap < 1.6 ? 'worried' : table || s.v === 'crowd' ? 'smile' : 'neutral', dive: lean * 0.55 + s.wall * 0.12}
  if (table) { pose.speed = 3.4; pose.mood = 'laugh'; pose.joy = 1 }
  if (s.stumble > 0) { pose.lean = 0.62 * Math.sin(Math.PI * clamp(s.stumble / 0.75)); pose.mood = 'surprised'; pose.dive = 0.2 * Math.sin(s.stumble * 9) }
  if (air) { pose.crouch = 0.45; pose.lean = 0.1; if (table && s.big > 0.3) { pose.celebrate = true; pose.crouch = 0.8 } }
  if (s.duck > 0) { pose.crouch = 1; pose.lean = -0.42; pose.speed = 2 }
  if (s.grab > 0) { pose.lean = -0.25; pose.mood = 'surprised'; pose.dive = 0.18 * Math.sin(s.t * 22) }
  if (s.hug) { pose.speed = 0; pose.lean = 0.06; pose.mood = s.hug.warm > 0.2 ? 'laugh' : 'surprised'; pose.dive = 0.16 * Math.sin(s.hug.shake * 2.4 + s.t * 9) * (s.hug.shake ? 1 : 0.3); if (s.hug.warm > 0.2) pose.celebrate = true }
  if (s.v === 'their-street' && on && s.turn < 1) { pose.gesture = 'lift'; pose.lookDown = 0.4 }
  if (s.v === 'bait' && on && !air && !s.duck) { pose.speed = 0; pose.knees = true; pose.lookDown = 0.6; pose.lean = 0.42; pose.reachR = P(s.u + 0.1, s.base + 0.34, 0.4); pose.reachL = P(s.u - 0.06, s.base + 0.32, 0.42) }
  if (s.v === 'sound' && s.listen > 0.3) { pose.speed = 0; pose.lean = 0.05; pose.panting = true; pose.gesture = null; pose.reachR = P(s.u + 0.16, 1.62, 0.02); pose.mood = 'neutral' }
  if (s.phase === 'last' && s.v === 'their-street' && s.pt > 5.4) { pose.effort = 0.1; pose.lean = 0; pose.mood = 'neutral'; if (s.big > 0) pose.gesture = 'lift' }
  return A(P(s.u, y, 0), s.v === 'bait' && on ? -0.35 : 0, pose)
}

/** the lens's own place across the way: a body never stands in it */
const lensU = (s: FlightS): number => s.u * (s.v === 'retell' ? 0.4 : 0.7)
const clear = (s: FlightS, u: number, v: number): number => { if (s.front || Math.abs(v + FLIGHT.back) > 1.3) return clamp(u, -2.25, 2.25); const c = lensU(s), d = Math.sign(u - c) || 1; return clamp(c + d * Math.max(0.98, Math.abs(u - c)), -2.35, 2.35) }
/** they take the same fence he did, a moment later */
const theirHop = (s: FlightS, v: number): {y: number; duck: boolean} => { const x = s.things.find(q => q.done && Math.abs(q.v - s.d - v) < 1.1), k = x ? 1 - Math.abs(x.v - s.d - v) / 1.1 : 0; return {y: s.base + (x?.need === 'up' || x?.k === 'awning' || x?.k === 'plank' ? 0.72 * (1 - (1 - k) ** 2) : 0), duck: x?.k === 'sheet' && k > 0.3} }
const PACK: Partial<Record<FlightV, readonly string[]>> = {yards: ['big', 'boy:9', 'boy:7'], 'their-street': ['big', 'boy:7', 'boy:9', 'boy:8', 'boy:6'], bait: ['guard:0', 'guard:1', 'guard:2']}
const FAN = [[-0.95, 0], [1.05, 0.85], [-1.5, 1.9], [1.7, 2.6], [-0.4, 3.3]] as const
function pack(s: FlightS): Cast[] {
  const who = PACK[s.v]!, n = s.v === 'their-street' ? Math.min(who.length, Math.floor(s.pack)) : s.v === 'bait' ? s.men : who.length
  return who.slice(0, n).map((w, i) => {
    const [du, dv] = FAN[i]!, lost = s.v === 'their-street' && s.turn >= 1, v = -(Math.max(s.gap, 0.3) + 0.45 + dv * (s.grab > 0 ? 0.6 : 1) + 0.12 * Math.sin(s.t * 1.7 + i * 2)), j = theirHop(s, v), near = i === 0 && s.gap < 1.5 && s.blind <= 0, u = clear(s, (near ? s.u + du * 0.62 : s.u * 0.55 + du) + 0.14 * Math.sin(s.t * 1.3 + i * 2.2), v)
    const pose: ArenaPose = {speed: s.speed + 0.4, effort: 0.8, lean: 0.2, mood: s.blind > 0 ? 'surprised' : lost ? 'surprised' : 'neutral', crouch: j.duck ? 0.9 : j.y > s.base + 0.1 ? 0.4 : 0}
    if (near) { /* an arm's length toward his collar, and no further than an arm is */ const to = P(s.u - 0.05, s.base + 1.15, s.grab > 0 ? -0.1 : -0.28), far = Math.hypot(to.u - u, to.v - v), q = Math.min(1, 0.58 / Math.max(far, 0.01)); pose.reachR = P(lerp(u, to.u, q), to.y, lerp(v, to.v, q)); pose.grip = s.grab > 0 ? 1 : 0.2; pose.lean = 0.34 }
    if (s.blind > 0) { pose.reachR = P(u + 0.12, 1.5, v + 0.2); pose.reachL = P(u - 0.12, 1.5, v + 0.2); pose.lean = -0.1; pose.dive = 0.2 * Math.sin(s.t * 12 + i) }
    if (lost && i > 0) pose.lookDown = -0.1
    return C(w, P(u, j.y, v), lost ? 0.5 * Math.sin(s.t * 1.8 + i) : 0, pose)
  })
}

function cast(s: FlightS): Cast[] {
  if (s.phase === 'end') return endOf(s).cast
  if (s.phase === 'last' && !after(s.v) && s.v !== 'their-street') return lastCast(s)
  if (s.v === 'their-street' && s.phase === 'last' && s.pt > 5.2) return PACK['their-street']!.slice(0, 4).map((w, i) => C(w, walker(i, s.pt), 0.18 * Math.sin(s.t + i * 2), {speed: 1.3, mood: 'neutral', panting: i < 2, lookDown: i === 3 ? 0.4 : 0}))
  if (hunted(s.v)) { const all = pack(s); if (s.v !== 'yards') return all; const j = theirHop(s, 3.2), up = s.things.find(x => Math.abs(x.v - s.d - 3.2) < 0.9); return [C('mate', P(s.pal, up?.need === 'up' ? 0.7 : j.y, 3.2), 0.25 * Math.sin(s.t * 0.8), {speed: s.speed, effort: 0.7, lean: 0.12, mood: 'laugh', crouch: up?.need === 'down' ? 1 : up?.need === 'up' ? 0.4 : 0}), ...all] }
  if (after(s.v)) {
    const who = s.v === 'catch' ? (s.prey.hand ? 'boy:5' : 'boy:8') : 'man:3', other = s.v === 'catch' ? (s.prey.hand ? 'boy:8' : 'boy:5') : null, v = s.gap + 0.8, run: ArenaPose = {speed: s.speed + 0.3, effort: 0.8, lean: 0.16}, gone = s.phase === 'last', out: Cast[] = []
    if (!gone) out.push(C(who, P(s.prey.u, s.base, v), 0.35 * Math.sin(s.t * 1.1), {...run, mood: s.gap < 3 ? 'worried' : 'laugh', ...(s.v === 'catch' ? {reachR: P(s.prey.u + 0.24, s.base + 1.56, v + 0.1), grip: 1} : {reachL: P(s.prey.u - 0.3, s.base + 0.72, v), grip: 1})}))
    if (!gone && other) out.push(C(other, P(clamp(-s.prey.u * 0.9 + 0.5, -2, 2), s.base, v + 1.3), 0.3, {...run, mood: 'laugh', gesture: 'wave'}))
    for (const w of [0, 1] as const) { const f = friendAt(s, w), on = s.t - s.sent[w] < 3.4; out.push(C(w ? 'boy:1' : 'mate', {...f, y: s.base, v: gone ? 3 + w : f.v}, 0, {...run, mood: 'smile', gesture: on ? 'wave' : null})) }
    return out
  }
  if (s.v === 'crowd') { const limp = Math.abs(Math.sin(s.t * 3.1)), out = [C('mate', P(1.1 * Math.sin(s.d * 0.07), 0, s.gap), 0, {speed: 1.7, dive: 0.16 * limp, lean: 0.1, mood: 'neutral'})]
    const near = s.hug ? null : s.things.find(x => x.k === 'hug' && !x.done && x.v - s.d < 13), who = s.hug ? s.hug.who : near ? near.id % 2 : 0
    if (s.hug) out.push(C(`man:${who}`, P(s.u + 0.12, 0, 0.52), HOME, {speed: 0, mood: 'laugh', joy: 1, lean: 0.12, reachR: P(s.u - 0.22, 1.3, -0.12), reachL: P(s.u + 0.26, 1.35, -0.12)})); else if (near) out.push(C(`man:${who}`, P(laneU(s, near.lanes[0]!), 0, near.v - s.d), HOME, {speed: 0, mood: 'laugh', joy: 1, celebrate: true}))
    return out }
  if (s.v === 'retell') return room(s)
  return []
}
/** the four who walk with him down their last street */
const walker = (i: number, pt: number): L3 => { const [u, v] = ([[-0.95, -0.7], [1, -0.35], [-1.35, -2], [1.25, -1.9]] as const)[i]!, k = 1 - clamp((pt - 5.2) / 1.2); return P(u, 0, v - 3 * k) }
/** how many of the class are at his feet when it ends: the number on the card is the number in the picture (the bell leaves him one) */
export const classOf = (s: Pick<FlightS, 'out' | 'kids'>): number => (s.out === 'bell' ? 1 : Math.round(s.kids))
/** the friend on the next table, who was there; the rest of them are the class (drawn by the picture) */
const room = (s: FlightS): Cast[] => [/* (near enough to be a boy at the edge of the glass: at 1.35 he was an arm without one, 26.12.2026) */ C('mate', P(-1.0, 0, 0.35), -0.9, {speed: 0, mood: s.big > 0.8 ? 'surprised' : 'laugh'}), C('boy:1', P(1.0, 0, 0.55), 0.9, {speed: 0, mood: 'laugh', joy: s.kids / 16, celebrate: s.big > 1.2})]

/* ─── before the end, and the ends: every one a picture of its own ─── */

function lastHero(s: FlightS): ArenaActor {
  const look = s.pt > 1.9, breath: ArenaPose = {speed: 0, panting: true, mood: 'worried'}
  if (s.v === 'yards' || s.v === 'bait') return A(P(0, 0, 0), look ? HOME - 0.5 : 0, breath)
  if (s.v === 'retell') return A(P(0, 0, 0), 0.4 * Math.sin(s.pt), {speed: 0, mood: 'proud', panting: true, lookDown: 0.15})
  return A(P(0, 0, 0), s.v === 'sound' ? 0 : 0.35 * Math.sin(s.pt * 1.6), {speed: 0, panting: true, mood: s.v === 'sound' ? 'neutral' : 'surprised'})
}
function lastCast(s: FlightS): Cast[] {
  const k = clamp(s.pt / 3.2)
  if (s.v === 'yards') return [C('mate', P(0.85, 0, 0.35), s.pt > 1.9 ? HOME : 0, {speed: 0, panting: true, mood: 'worried'}), C('her', P(-1.52, 2.86, 1.82), -2.45, {speed: 0, mood: 'smile', lookDown: 0.5, lean: 0.24, reachR: P(-1.2, 3.84, 1.4), reachL: P(-1.2, 4.04, 1.4), grip: 1}), ...PACK.yards!.map((w, i) => C(w, P([-0.55, 0.75, 1.75][i]!, 0, -5.4 + 2 * k - i * 0.5), 0, {speed: k < 1 ? 1.4 : 0, panting: i > 0, mood: 'neutral'}))]
  if (s.v === 'bait') return PACK.bait!.slice(0, s.men).map((w, i) => C(w, P([-0.7, 0.8, 1.7][i]!, 0, -6.6 + 2.4 * k - i * 0.6), 0, {speed: k < 1 ? 1.5 : 0, panting: true, mood: 'neutral'}))
  if (s.v === 'crowd') return [C('mate', P(1.3, 0, 5.2 + s.pt * 0.6), 0, {speed: 1.2, dive: 0.15 * Math.abs(Math.sin(s.t * 3.1)), mood: 'neutral'}), C('man:0', P(-1.5, 0, 1.6), HOME - 0.6, {speed: 0, mood: 'laugh', celebrate: true})]
  if (s.v === 'sound') return [C('guard:0', P(0, 0, 2.5), HOME, {speed: 0, mood: 'neutral', reachR: P(0.18, 1.02, 1.9)})]
  return room(s)
}

const CUTS: Partial<Record<Out, number>> = {basket: 1.5, 'half-scarf': 1.3}
type End = {hero: ArenaActor; cast: Cast[]; cam: readonly [number, number, number, number, number, number, number]; props?: Prop[]}
function endOf(s: FlightS): End {
  const t = s.phase === 'end' ? s.pt : 0, k = clamp(t / FLIGHT.end), e = 1 - (1 - clamp(t / 1.6)) ** 2, late = t > (CUTS[s.out!] ?? 9), big3 = (at: (i: number) => L3, face: number, pose: ArenaPose): Cast[] => PACK.yards!.map((w, i) => C(w, at(i), face, pose)), boy = (u: number, v: number, face: number, pose: ArenaPose): Cast => C('mate', P(u, 0, v), face, pose)
  switch (s.out) {
    // out of the washing on the other side, in somebody's sheet
    case 'sheet': return {hero: A(P(0, 0, 2.4 * (1 - e)), HOME, {speed: 3.6 * (1 - e) + 0.4, mood: 'laugh', joy: 1, celebrate: k > 0.45}), cast: [boy(0.95, 0.5 + 2.8 * (1 - e), HOME, {speed: 3.6 * (1 - e), mood: 'laugh', gesture: k > 0.5 ? 'point' : null})], cam: [0.5, 1.25, -4.4 + 0.4 * k, 0.25, 0.85, 0.4, 44], props: [{k: 'cape', at: P(0, 0, 2.4 * (1 - e))}]}
    // up in her basket, over their heads
    case 'basket': { const y = 0.35 + 2 * e; return {hero: A(P(-1.35, y + 0.04, 1.5), 2.5, {speed: 0, knees: true, mood: k > 0.5 ? 'laugh' : 'surprised', reachR: P(-1.35 - 0.27, y + 0.84, 1.5), reachL: P(-1.35 + 0.27, y + 0.84, 1.5), grip: 1}), cast: [C('her', P(-1.66, 2.86, 1.9), -2.45, {speed: 0, mood: 'laugh', lookDown: 0.4, lean: 0.24 - 0.14 * e, reachR: P(-1.35, 3.84, 1.5), reachL: P(-1.35, 4.04, 1.5), grip: 1}), ...big3(i => P([-0.2, 0.75, 1.45][i]!, 0, -0.1 - i * 0.35), 0.6, {speed: 0, mood: 'surprised', lookDown: -0.45})], cam: late ? [-0.2, 1.7, -1.9, -1.55, 2.6, 1.7, 46] : [1.7, 1.15, -2.8, -0.9, 1.7, 1.4, 58], props: [{k: 'dead-end', at: P(0, 0, 2.7)}, {k: 'basket', at: P(-1.35, y, 1.5)}]} }
    // he turned round, and somebody stood beside him with a shaking knee
    case 'stood': return {hero: A(P(0, 0, 0.9), HOME, {speed: 0, mood: 'neutral', panting: t < 1.4, lean: -0.02}), cast: [boy(0.72, 1, HOME, {speed: 0, mood: 'worried', crouch: 0.06 + 0.05 * Math.sin(s.t * 26)}), ...big3(i => P([-0.35, 0.9, -1.35][i]!, 0, -1.6 - i * 0.35 - 0.5 * e), 0, {speed: 0, mood: k > 0.6 ? 'surprised' : 'neutral', lookDown: 0.1})], cam: [-1.25, 1.35, 2.35, 0.35, 0.95, -0.9, 60], props: [{k: 'dead-end', at: P(0, 0, 2.7)}]}
    // the scarf between two hands, and the sound it makes
    case 'half-scarf': { const w = late ? 0.42 : 0.2, pull = late ? 0 : 0.05 * Math.sin(s.t * 18); return {hero: A(P(-0.72 - (late ? 0.18 : 0), 0, 0), -Math.PI / 2, {speed: 0, lean: late ? 0 : -0.24, mood: late ? 'worried' : 'surprised', lookDown: late ? 0.5 : 0, reachR: P(-w + pull, 0.95, 0), reachL: P(-w - 0.12 + pull, 0.92, 0.05), grip: 1}), cast: [C('big', P(0.78 + (late ? 0.15 : 0), 0, 0), Math.PI / 2, {speed: 0, lean: late ? 0 : -0.2, mood: late ? 'neutral' : 'worried', lookDown: late ? 0.55 : 0, reachR: P(w + 0.1 + pull, 1, 0), reachL: P(w + pull, 0.98, 0.05), grip: 1}), C('boy:9', P(1.5, 0, 0.9), 2.2, {speed: 0, mood: 'neutral'}), boy(-1.5, 0.8, -2.2, {speed: 0, mood: 'worried'})], cam: late ? [0.2, 1.25, -2.4, 0.1, 0.95, 0, 48] : [0, 1.3, -3.2, 0, 0.92, 0, 52], props: late ? [{k: 'scarf', at: P(-0.44, 0.86, 0.02), size: 0.24, yaw: 1}, {k: 'scarf', at: P(0.46, 0.92, 0.02), size: 0.24, yaw: 1}] : [{k: 'scarf', at: P(pull, 0.97, 0.02), size: 0.46}]} }

    // the back step of a bus that is already moving
    case 'step': { const v = 0.4 + 2.2 * e + 2.4 * k; return {hero: A(P(1.55, 0.42, v), HOME - 0.35, {speed: 0, mood: 'laugh', joy: 1, reachR: P(1.86, 1.4, v + 0.05), grip: 1, gesture: null, reachL: k > 0.5 ? P(1.15, 1.6, v - 0.15) : null}), cast: PACK['their-street']!.slice(0, 4).map((w, i) => C(w, P([-0.9, 0.2, -1.6, 1.3][i]!, 0, -0.9 - i * 0.55 + 0.8 * e), 0, {speed: 3.6 * (1 - e), panting: true, mood: 'surprised'})), cam: [-0.5, 1.45, -4.2, 0.9, 1.05, 1.2 + k, 54], props: [{k: 'bus', at: P(2.75, 0, v + 4.3)}]} }
    case 'silent': return {hero: A(P(0, 0, 0), 0, {speed: 1.2, mood: 'neutral', lookDown: 0.12}), cast: PACK['their-street']!.slice(0, 4).map((w, i) => C(w, walker(i, 9), i === 0 && k > 0.5 ? -0.5 : 0, {speed: 1.2, mood: 'neutral'})), cam: [0.35, 1.2, 3.1 - 0.7 * k, 0, 1, -0.4, 44]}
    // seams in, colours out, in the middle of their street; and even they slow down
    case 'right-way': return {hero: A(P(0, 0, 0), 0, {speed: 0, mood: 'proud', joy: 1, gesture: e < 0.6 ? 'lift' : null, celebrate: e >= 0.6}), cast: PACK['their-street']!.slice(0, 4).map((w, i) => C(w, P([-1, 1.05, -1.5, 1.7][i]!, 0, -1.5 - i * 0.35), 0, {speed: 0, mood: 'surprised'})), cam: [-0.3, 1.05, 3.4 - 0.5 * k, 0, 1, -0.5, 44]}
    // a seam gives, and he is on the pavement; a hand puts him back on his feet
    case 'seam': return {hero: A(P(-0.35, 0, 0), -1.2, {speed: 0, crouch: 1 - 0.95 * e, knees: e < 0.4, mood: 'worried', lookDown: 0.4 * (1 - e), reachR: P(0.1, 0.95, 0.05)}), cast: [C('big', P(0.5, 0, 0.12), 1.3, {speed: 0, lean: 0.4 * (1 - e), mood: 'neutral', reachR: P(0.08, 0.95, 0.05), grip: 1}), ...['boy:7', 'boy:9'].map((w, i) => C(w, P(1.3 + i * 0.5, 0, 0.9 + i * 0.4), 1.9, {speed: 0, mood: 'neutral'}))], cam: [-1.2, 1.05, -2.9, 0.1, 0.8, 0.1, 50]}

    case 'whole': return {hero: A(P(-0.3, 0, 0), HOME, {speed: 0, mood: 'laugh', joy: 1, reachR: P(-0.5, 0.92, -0.3), reachL: P(-0.1, 0.92, -0.3), grip: 1, lookDown: k < 0.6 ? 0.35 : 0}), cast: [boy(0.4, 0.05, HOME + 0.3, {speed: 0, mood: 'laugh', gesture: 'point'}), C('boy:1', P(-1.05, 0, 0.35), HOME - 0.4, {speed: 0, mood: 'smile', lean: 0.15})], cam: [0.35, 1.2, -2.7 + 0.3 * k, 0, 1.02, 0, 46], props: [{k: 'paper', at: P(-0.3, 0.93, -0.33), size: 0.62}]}
    // the page is his, and he has no head in it
    case 'headless': return {hero: A(P(-0.25, 0, 0), HOME - 0.2, {speed: 0, mood: k > 0.5 ? 'laugh' : 'surprised', reachR: P(-0.41, 0.92, -0.28), reachL: P(-0.09, 0.92, -0.28), grip: 1, lookDown: 0.4 * (1 - k)}), cast: [boy(0.55, 0.1, HOME + 0.5, {speed: 0, mood: 'laugh', lean: 0.35, lookDown: 0.3})], cam: [-0.5, 1.2, -2.5, 0.05, 1, 0, 46], props: [{k: 'paper', at: P(-0.25, 0.93, -0.31), size: 0.5}]}
    // the big one is at the gate with the picture in his hand, and he let him look
    case 'seen': return {hero: A(P(-0.55, 0, -0.2), -0.25, {speed: 0, mood: 'neutral', panting: t < 1.2}), cast: [C('big', P(0.35, 0, 1.15), HOME + 0.45, {speed: 0, mood: k > 0.55 ? 'surprised' : 'neutral', lookDown: k > 0.55 ? 0 : 0.55, reachR: P(0.14, 1.12, 0.82), reachL: P(0.5, 1.12, 0.82), grip: 1})], cam: [-1.35, 1.35, -2.5, 0.05, 1.05, 0.5, 50], props: [{k: 'arches', at: P(0, 0, 3.4)}, {k: 'paper', at: P(0.32, 1.13, 0.79), size: 0.58}]}
    case 'bench': return {hero: A(P(-0.42, 0, 0.6), HOME, {speed: 0, sit: true, mood: 'worried', lookDown: 0.45 - 0.45 * e}), cast: [C('big', P(0.42, 0, 0.6), HOME + (k > 0.55 ? 0.6 : 0), {speed: 0, sit: true, mood: 'neutral', lookDown: 0.4 - 0.4 * e})], cam: [0, 1.05, -2.6 + 0.3 * k, 0, 0.8, 0.6, 46], props: [{k: 'arches', at: P(0, 0, 1.6), lit: true}, {k: 'bench', at: P(0, 0, 0.62)}]}

    case 'money': case 'part': { const all = s.out === 'money'; return {hero: A(P(-0.25, 0, 0), HOME, {speed: 0, mood: all ? 'laugh' : 'smile', panting: true, reachR: P(-0.39, 0.98, -0.3), reachL: P(-0.1, 0.98, -0.3), grip: 1, lookDown: all && k > 0.5 ? 0 : 0.35}), cast: [boy(0.55, 0.1, HOME + 0.45, {speed: 0, mood: all ? 'laugh' : 'warm', celebrate: all && k > 0.45, lean: 0.1}), C('boy:1', P(-1.1, 0, 0.55), HOME - 0.5, {speed: 0, crouch: 0.9, lookDown: 0.6, mood: 'neutral', reachR: P(-1, 0.1, 0.2)})], cam: [0.4, 1.35, -2.9, 0, 1.05, 0, 48], props: [{k: 'envelope', at: P(-0.25, 0.98, -0.33)}, {k: 'bag', at: P(0.95, 0.2, 0.9), yaw: 0.6}]} }
    // both ends of the alley closed, and nobody lays a hand on anybody
    case 'closed': return {hero: A(P(-0.35, 0, 0.1), -0.1, {speed: 0, mood: 'neutral', panting: t < 1.2, reachR: k > 0.45 ? P(-0.1, 0.95, 0.75) : null, grip: k > 0.6 ? 1 : 0}), cast: [C('man:3', P(0.1, 0, 1.6), HOME, {speed: 0, mood: 'worried', panting: true, reachR: P(0, 0.95 - 0.2 * (1 - e), 1.0), grip: 1, lookDown: 0.3}), boy(0.95, 0.2, 0.35, {speed: 0, mood: 'neutral'}), C('boy:1', P(-1.45, 0, 0.55), -0.6, {speed: 0, mood: 'neutral'}), C('boy:5', P(1.75, 0, 0.85), 0.9, {speed: 0, mood: 'neutral'})], cam: [-1.2, 1.75, -2.9, 0.1, 1, 0.9, 54], props: [{k: 'dead-end', at: P(0, 0, 2.7)}, {k: 'bag', at: P(0, 0.86 - 0.2 * (1 - e), 0.98)}]}
    // the coach left at the time it said; a lorry of melons was going the same way
    case 'melons': { const b = 0.03 * Math.sin(s.t * 5.2); return {hero: A(P(-0.45, 1.5 + b, 1.2), HOME, {speed: 0, sit: true, mood: 'smile'}), cast: [boy(0.45, 1.2, HOME, {speed: 0, sit: true, mood: 'laugh', gesture: k > 0.5 ? 'point' : null})].map(c => ({...c, at: P(0.45, 1.5 + b, 1.2)})), cam: [0.5, 2.1, -3.9 - 0.5 * k, 0, 1.75, 1, 46], props: [{k: 'lorry', at: P(0, b, 0.6)}]} }

    // up to the neck, and they are looking further out
    case 'sea': return {hero: A(P(0, -0.12 - 0.06 * Math.sin(s.t * 1.2), 0.4), HOME - 0.3, {speed: 0, mood: 'worried', lookDown: 0.05}), cast: PACK.bait!.slice(0, s.men).map((w, i) => C(w, P([0.4, 1.5, -0.9][i]!, 1.95, 7 + i * 0.3), HOME - 0.3 + i * 0.3, {speed: 0, mood: 'neutral', panting: true, gesture: i === 1 ? 'point' : null})), cam: [-0.9, 1.75, -2.2, 0.35, 1.75, 2.4, 50], props: [{k: 'pier', at: P(0, 0, 6)}]}
    // a lit door, and an old man who does not move out of it
    case 'home': return {hero: A(P(-0.75, 0, 0.7), HOME - 0.35, {speed: 0, panting: true, mood: 'neutral'}), cast: [C('elder', P(0, 0, 1.4), HOME, {speed: 0, mood: 'neutral'}), ...PACK.bait!.slice(0, s.men).map((w, i) => C(w, P([0.7, 1.45, -0.5][i]!, 0, -1.7 - i * 0.4 - 1.2 * k), k > 0.5 ? 1.2 : 0, {speed: k > 0.5 ? 0.7 : 0, mood: 'neutral', lookDown: 0.45}))], cam: [-1.55, 1.65, -3.6, 0, 1.2, 0.6, 58], props: [{k: 'arches', at: P(0, 0, 2.4), lit: true}]}
    // seven doors, seven people in vests, and one with a broom
    case 'doors': return {hero: A(P(0, 0, 0.6), HOME, {speed: 0, panting: true, mood: 'surprised'}), cast: [C('elder', P(-1.4, 0, 1.7 - 0.6 * e), HOME, {speed: 0, mood: 'neutral', reachR: P(-1.15, 1, 0.9), grip: 1}), C('man:3', P(1.4, 0, 1.8 - 0.6 * e), HOME, {speed: 0, mood: 'neutral'}), C('man:4', P(0.15, 0, 2.1 - 0.5 * e), HOME, {speed: 0, mood: 'neutral', panting: false}), ...PACK.bait!.slice(0, Math.min(2, s.men)).map((w, i) => C(w, P([-0.75, 1][i]!, 0, -1.9 - 1.4 * k), 0, {speed: 0, mood: 'surprised', lean: -0.1}))], cam: [0.15, 1.95, -5.2, 0, 1.15, 0.8, 52], props: [{k: 'arches', at: P(0, 0, 2.6), lit: true}, {k: 'pole', at: P(-1.12, 0, 0.88)}]}
    // ten steps, then none. A pulled shirt, and two words
    case 'ten-steps': return {hero: A(P(0, 0, 0.35 + 0.3 * Math.sin(Math.PI * clamp((t - 0.6) / 0.8))), HOME, {speed: 0, mood: 'neutral', lean: -0.2 * Math.sin(Math.PI * clamp((t - 0.6) / 0.8))}), cast: PACK.bait!.slice(0, s.men).map((w, i) => C(w, P([-0.1, 1.1, -1.25][i]!, 0, -0.75 - i * 0.55 - 0.8 * clamp((t - 1.8) / 1.2)), t > 1.8 && i ? 0.9 : 0, {speed: t > 1.8 ? 0.8 : 0, mood: 'neutral', ...(i === 0 && t < 1.4 ? {reachR: P(0.05, 1.25, 0.12), grip: 1} : {})})), cam: [1.45, 1.55, 2.2, -0.1, 1.2, -0.4, 52]}
    // he keeps the scarf until there is an answer
    case 'pledge': return {hero: A(P(-0.55, 0, 0.15), -0.7, {speed: 0, panting: true, mood: 'worried'}), cast: [C('guard:0', P(0.4, 0, 0.7), 2.3, {speed: 0, mood: 'neutral', lookDown: 0.4, reachR: P(0.18, 1.12, 0.38), reachL: P(0.42, 1.12, 0.3), grip: 1}), ...PACK.bait!.slice(1, s.men).map((w, i) => C(w, P(1.25 + 0.6 * i, 0, 1.2), 2, {speed: 0, panting: true, mood: 'neutral'}))], cam: [-1.4, 1.6, -2.4, 0.15, 1.15, 0.4, 50], props: [{k: 'scarf', at: P(0.3, 1.06, 0.33), size: 0.34}]}
    // nobody is following him. They went back to where they were
    case 'turned-back': return {hero: A(P(-0.2, 0, 0), HOME, {speed: 0, panting: true, mood: 'worried'}), cast: PACK.bait!.map((w, i) => C(w, P([-0.5, 0.6, 1.4][i]!, 0, -6 - i * 0.6 - 3.4 * k), HOME, {speed: 1.4, mood: 'neutral'})), cam: [0.75, 1.75, 2.7, 0.1, 1.2, -4, 50]}

    case 'limp': { /* he stops, he turns round, and the two of them are in it with their faces: it ended on two backs (review, 26.12.2026) */ const come = clamp(k / 0.32), him = clamp(k / 0.2), met = 1 - (1 - clamp((k - 0.3) / 0.16)) ** 2, round = 1 - (1 - clamp((k - 0.2) / 0.18)) ** 2
      return {hero: A(P(-0.44 + 0.02 * come, 0, -0.7 + 1.6 * come), lerp(0, -2.35, met), {speed: come < 1 ? 1.4 : 0, mood: k < 0.4 ? 'surprised' : 'warm', panting: k < 0.55}), cast: [C('mate', P(0.42, 0, 0.75 + 0.4 * him), lerp(0, 2.75, round), {speed: him < 1 ? 1.1 : 0, dive: him < 1 ? 0.14 * Math.abs(Math.sin(s.t * 3.1)) : 0, mood: k > 0.55 ? 'laugh' : 'neutral'})], cam: [-0.12, 1.45, -2.5 + 0.15 * k, 0, 1.12, 1, 50], props: [{k: 'arches', at: P(0, 0, 3.6), lit: true}]} }
    // the loudest night there is, and he is on a bench by himself with his supper
    case 'pita': return {hero: A(P(-0.45, 0, 0.6 + 0.6 * (1 - e)), HOME, {speed: 0, sit: e > 0.75, mood: 'warm', panting: t < 1, ...(e > 0.97 ? {reachL: P(-0.3, 0.98, 0.24), grip: 0.55} : {})}), cast: [C('big', P(0.42, 0, 0.6), HOME + 0.25, {speed: 0, sit: true, mood: k > 0.6 ? 'smile' : 'neutral', reachR: P(0.3, k > 0.6 ? 0.98 : 1.1, 0.24), grip: 0.55, lookDown: k > 0.6 ? 0.05 : 0.2})], cam: [-0.3, 1.15, -2.8, 0, 0.85, 0.6, 46], props: [{k: 'bench', at: P(0, 0, 0.62)}, /* half a pita each: it was a newspaper held over his mouth (26.12.2026) */ {k: 'pita', at: P(0.3, k > 0.6 ? 1.02 : 1.14, 0.2)}, ...(e > 0.97 ? [{k: 'pita' as const, at: P(-0.3, 1.02, 0.2)}] : [])]}
    case 'megaphone': return {hero: A(P(0, 1.42, 0.6), HOME, {speed: 0, mood: 'proud', joy: 1, reachR: P(0.05, 2.98, 0.28), grip: 1, celebrate: false, reachL: P(-0.5, 3.1, 0.35)}), cast: [C('man:0', P(-1.35, 0, -0.5), 0.2, {speed: 0, mood: 'laugh', celebrate: true}), C('man:1', P(1.4, 0, -0.3), -0.2, {speed: 0, mood: 'laugh', celebrate: true})], cam: [0.6, 1.35, -4.4, 0, 2, 0.6, 56], props: [{k: 'car', at: P(0, 0, 0.6), yaw: Math.PI / 2}, {k: 'megaphone', at: P(0.04, 3, 0.2)}]}

    case 'told': case 'bought': case 'swapped': { const told = s.out === 'told', give = told ? k : s.out === 'swapped' ? 1 - k : 0; return {hero: A(P(0, 0, 0.55), 0, {speed: 0, sit: s.out === 'bought', mood: told ? 'neutral' : 'warm', reachR: P(0.16, 0.98, 1), reachL: P(-0.16, 0.98, 1)}), cast: [C('guard:0', P(0.1, 0, 2.35), HOME, {speed: 0, sit: s.out === 'bought', mood: k > 0.5 ? 'warm' : 'neutral', lookDown: 0.35, reachR: P(-0.12, 1, 1.85 - 0.25 * give), reachL: P(0.3, 1, 1.85 - 0.25 * give)})], cam: /* over his shoulder, and the man across the table looks at us: he was out of the picture (26.12.2026) */ [0.75, 1.6, -1.3, -0.13, 1.05, 1.5, 56], props: [{k: 'table', at: P(0, 0, 1.45)}, {k: 'drum', at: P(0.05, 1.08, 1.6 - 0.3 * give)}, ...(s.out === 'swapped' ? [{k: 'drum' as const, at: P(0.55, 1.08, 1.25 + 0.4 * k)}] : [])]} }
    // the right size, the right skin, and nothing rattles in it
    case 'decoy': return {hero: A(P(-0.45, 0, 0.6), -0.3, {speed: 0, mood: 'worried', lookDown: 0.4, reachR: P(-0.12, 1.12, 1.25)}), cast: [boy(0.7, 0.75, 0.5, {speed: 0, mood: 'warm', lookDown: 0.35, lean: 0.15})], cam: [1.2, 1.55, 3.6, 0, 1, 0.9, 48], props: [{k: 'table', at: P(0, 0, 1.45)}, {k: 'drum', at: P(0, 1.08, 1.45)}]}

    case 'mate': return {hero: A(P(-0.0, 0, 0), 1.9, {speed: 0, mood: 'warm', lean: 0.03}), cast: [boy(-1.2, 0.35, -2.7, {speed: 0, mood: 'laugh', joy: 1, reachR: P(-1.6, 1.45, 0), reachL: P(-0.85, 1.45, 0)}), C('boy:1', P(1.35, 0, 0.55), 0.8, {speed: 0, mood: 'laugh'})], cam: [0.3, 1.45, -3.4, -0.6, 1, 0.3, 54]}
    case 'bell': return {hero: A(P(0, 0, 0), 1.95 * clamp((k - 0.3) / 0.25), {speed: 0, mood: k > 0.55 ? 'smile' : 'worried', lookDown: 0.3 * (1 - k)}), cast: [boy(-1.15, 0.35, -1.75, {speed: 0, mood: 'warm'})], cam: [0.3, 1.6, -3.7 - 0.4 * k, -0.55, 0.95, 0.4, 52]}
    /* he turns round to us, and they are all behind him: it was his back (26.12.2026) */ case 'lion': return {hero: A(P(0, 0, 0), about(k), {speed: 0, mood: 'laugh', joy: 1, celebrate: true, lean: -0.05}), cast: room(s).map(c => ({...c, pose: {speed: 0, mood: c.who === 'mate' ? 'surprised' as const : 'laugh' as const, celebrate: c.who !== 'mate'}})), cam: [-0.5, 1.55, -3.5, 0, 1, 1, 56]}
    default: return {hero: A(P(0, 0, 0), about(k), {speed: 0, mood: k > 0.4 ? 'smile' : 'proud'}), cast: s.v === 'retell' ? room(s).map(c => ({...c, pose: {speed: 0, mood: 'warm' as const}})) : [], cam: s.v === 'retell' ? /* him, and the boy on the table who heard it */ [0.9, 1.5, -4.2, -0.5, 1, 0.6, 52] : [0.7, 1.4, -3.1 + 0.3 * k, -0.1, 0.95, 0.8, 52]}
  }
}
/** from the ones he told it to, round to whoever looks */
const about = (k: number): number => { const q = clamp((k - 0.25) / 0.2); return (HOME - 0.3) * q * q * (3 - 2 * q) }
/** an end he did not choose; and who has the last word in each */
const LOST = new Set<Out>(['half-scarf', 'seam', 'bench', 'melons', 'pledge', 'turned-back', 'decoy', 'bell'])
const HALF = new Set<Out>(['headless', 'seen', 'part', 'pita'])
const SAYS: Record<Out, string> = {sheet: 'mate', basket: 'her', stood: 'big', 'half-scarf': 'big', step: 'boy:7', silent: 'boy:7', 'right-way': 'big', seam: 'big', whole: 'mate', headless: 'mate', seen: 'big', bench: 'big', money: 'mate', part: 'mate', closed: 'man:3', melons: 'mate',
  sea: 'guard:1', home: 'elder', doors: 'elder', 'ten-steps': 'guard:0', pledge: 'guard:0', 'turned-back': 'hero', limp: 'hero', pita: 'big', megaphone: 'man:0', told: 'guard:0', bought: 'guard:0', swapped: 'guard:0', decoy: 'mate', exact: 'boy:1', lion: 'boy:1', mate: 'mate', bell: 'mate'}

/* ─── the lens ─── */

const lens = (c: End['cam'], rate: number, aspect: number): ArenaCam => ({at: P(c[0], c[1], c[2]), look: P(c[3], c[4], c[5]), fov: c[6] * (aspect < 0.8 ? 1.12 : 0.84), rate})
function cam(s: FlightS, aspect: number): ArenaCam {
  const tall = aspect < 0.8, rate = s.t - s.cutAt < 0.1 ? 1000 : 7
  if (s.phase === 'end') return lens(endOf(s).cam, rate, aspect)
  if (s.phase === 'last') switch (s.v) {
    case 'yards': return lens(s.pt < 1.9 ? [0.95, 1.55, -3.1, -0.75, 1.75, 2.2, 60] : [0.1, 1.45, 2.35, 0.3, 0.95, -2.6, 62], s.pt < 1.9 || s.pt > 2 ? rate : 1000, aspect)
    case 'bait': return lens(s.pt < 1.9 ? [0, 1.8, -3.9, 0, 1.3, 3, 60] : [0.7, 1.65, 2.5, 0.2, 1.1, -3, 58], s.pt < 1.9 || s.pt > 2 ? rate : 1000, aspect)
    case 'crowd': return lens([-0.5, 1.75, -3.5, 0.5, 1.3, 3, 58], rate, aspect)
    case 'sound': return lens([1.05, 1.6, -2.1, 0, 1.05, 1.9, 56], rate, aspect)
    case 'retell': return lens([0.8, 1.45, -3.2, -0.1, 0.8, 1.4, 58], rate, aspect)
    case 'their-street': return lens(s.pt > 5.4 ? [0.4, 1.3, 3.7, 0, 0.95, -0.8, 50] : [-0.7, 1.7, 5.4, 0.55, 0.9, -1.2, 58], s.pt > 5.4 && s.pt < 5.5 ? 1000 : rate, aspect)
    default: break
  }
  if (s.v === 'retell') return s.front ? lens([0.35, 0.75, 3.4, 0, 0.85, 0, 54], rate, aspect) : lens([lensU(s) + 0.35, 1.75, -3.4, 0, 0.75, 1.8, 60], rate, aspect)
  // from the front in their street: further off and higher, so that what he runs into comes into the picture before he does
  if (s.v === 'their-street' && s.front) return {at: P(s.u * 0.4, 3, 8.4), look: P(s.u * 0.3, 0.75, -1.6), fov: tall ? 56 : 42, rate}
  if (s.front) return {at: P(s.u * 0.6 + 0.35, s.base + 1.7, 4.3), look: P(s.u * 0.7, s.base + 0.85, -1.6), fov: tall ? 56 : 42, rate}
  const c = lensU(s), stop = s.v === 'sound' ? 0.35 * s.listen : 0
  return {at: P(c, s.base * 0.92 + 1.85 + stop, -FLIGHT.back - 0.25 * clamp((s.speed - 4) / 2) - stop), look: P(c * 0.85, s.base * 0.95 + 0.9 + stop, 4.2), fov: (tall ? 63 : 48) + 3 * clamp((s.speed - 4.4) / 2), rate}
}

/* ─── its film ─── */

const shot = (s: number, a: readonly number[], b: readonly number[], cue?: FilmShot['cue']): FilmShot => { const v = (q: readonly number[]) => ({at: P(q[0]!, q[1]!, q[2]!), look: P(q[3]!, q[4]!, q[5]!), fov: q[6]!}); return {s, a: v(a), b: v(b), ...(cue ? {cue} : {})} }
/** three cuts each: who is behind him (or what is ahead), his own face, and the way */
function entry(s: FlightS): FilmShot[] {
  const him = shot(1.6, [0.55, 1.1, 2.5, 0, 0.98, 0, 40], [0.4, 1.12, 2.15, 0, 1, 0, 37], 'step'), way = shot(1.8, [0.9, 0.5, -2.6, 0, 0.9, 6, 50], [0.4, 1.35, -3.3, 0, 0.95, 5, 56])
  switch (s.v) {
    case 'yards': return [/* past his elbow: the three of them, coming. (it stood square behind his belt, and all that was seen was a shirt with no head) */ shot(1.8, [-0.78, 0.6, 1.3, 0.45, 0.95, -5, 55], [-0.7, 0.66, 0.9, 0.4, 0.95, -5, 51], 'crowd-hush'), him, way]
    case 'their-street': return [him, shot(1.8, [1.3, 1.5, 4.6, 0, 0.9, -4, 44], [0.8, 1.7, 5.4, 0, 0.85, -4, 42], 'heart'), way]
    case 'bait': return [shot(1.8, [0.5, 1.2, 1.9, -0.2, 1.2, -5, 42], [0.35, 1.25, 1.5, -0.2, 1.2, -5, 38], 'crowd-hush'), him, way]
    case 'catch': case 'market': return [shot(1.8, [-0.6, 0.8, 7.4, 0, 1.2, 12, 44], [-0.4, 0.95, 8, 0, 1.2, 12, 38], 'page'), him, way]
    case 'crowd': return [shot(1.8, [0.4, 2.6, -4.5, 0, 1.2, 8, 54], [0.2, 2.2, -4, 0, 1.1, 8, 48], 'crowd-roar'), him, way]
    case 'sound': return [shot(1.8, [0.2, 0.5, 2.4, 0, 1.1, 12, 44], [0.1, 0.7, 3, 0, 1.1, 14, 38], 'drum'), him, way]
    default: return [shot(1.8, [0.4, 0.7, 4.4, 0, 0.85, 0, 44], [0.25, 0.8, 3.9, 0, 0.9, 0, 40], 'crowd-murmur'), him, shot(1.8, [1.1, 1.2, -2.8, 0, 0.7, 3, 52], [0.7, 1.6, -3.3, 0, 0.7, 2.5, 58])]
  }
}
/** after the last touch: a little nearer to whoever is in it when it went well; when it did not, slowly away from them */
function exit(s: FlightS, _hero: L3, good: boolean): FilmShot[] {
  const c = endOf(s).cam, a = [...c] as number[], far = Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]), k = good ? (s.v === 'sound' ? /* the man across the table is the one who answers: nearer, he was out of it */ -0.04 : s.v === 'retell' ? /* the boy on the table is in it with him: nearer, he went to the edge */ 0.03 : Math.min(0.2, Math.max(0, 1 - 1.4 / far))) : -0.22
  const b = [lerp(c[0], c[3], k), Math.max(0.5, lerp(c[1], c[4], k) + (good ? 0.12 : 0.3)), lerp(c[2], c[5], k), c[3], c[4] + (good ? 0.06 : 0), c[5], c[6] * (good ? 0.94 : 1.04)]
  return [shot(good ? 4.5 : 6, a, b)]
}

/* ─── what the renderer is told ─── */

function scene(s: FlightS): FlightScene {
  const table = s.v === 'retell', end = s.phase === 'end' ? endOf(s) : null, near = nextThing(s)?.id, props: Prop[] = [...(end?.props ?? [])]
  if (s.phase === 'last') {
    if (s.v === 'yards') props.push({k: 'dead-end', at: P(0, 0, 2.7)}, {k: 'basket', at: P(-1.2, lerp(2.7, 0.35, clamp(s.pt / 1.4)), 1.4)})
    if (s.v === 'bait') props.push({k: 'arches', at: P(0, 0, 5)}); if (s.v === 'crowd') props.push({k: 'car', at: P(-1.1, 0, 2.6), yaw: 0.5}, {k: 'megaphone', at: P(-1.1, 1.5, 2.4)})
    if (s.v === 'sound') props.push({k: 'table', at: P(0, 0, 1.45)}, {k: 'drum', at: P(0, 1.08, 1.5)})
    if (s.v === 'their-street') props.push({k: 'bus', at: P(2.75, 0, stepV(s) + 4.3)})
  }
  if (table) props.push({k: 'room', at: P(0, 0, 0)})
  return {k: 'flight', v: s.v, d: table ? 0 : s.d, seg: s.seg, base: s.base, phase: s.phase, front: s.front,
    things: s.phase === 'end' ? [] : s.things.filter(x => x.v > s.d - 6 && x.v < s.d + (table ? 7 : 40)).map(x => ({id: x.id, k: x.k, v: x.v - s.d, lanes: x.lanes, hit: x.hit, gone: x.done ? s.t - x.at : -1, now: x.id === near && until(s, x.v) < 1.15})),
    arch: s.fork && s.phase === 'run' && s.fork.v - s.d < 48 ? {v: s.fork.v - s.d, arms: s.fork.arms, heard: s.heard} : null,
    rings: s.fork ? s.rings.map(r => ({u: laneU(s, r.lane), v: s.fork!.v - s.d - 0.6, r: 0.5 + 2.6 * (s.t - r.t), k: (1 - (s.t - r.t) / 1.3) * (0.4 + 0.6 * s.listen), rattle: r.rattle && s.listen > 0.35})) : [],
    sheet: s.sheet, thrown: s.t - s.thrown, turn: s.turn, lace: s.lace > 0, prey: after(s.v) && s.phase === 'run' ? P(s.prey.u, s.base, s.gap + 0.8) : null,
    papers: s.phase === 'last' && after(s.v) ? s.papers.filter(p => !p.got && p.v > s.d - 3).map((p, i) => ({at: P(laneU(s, p.lane), 0.12 + Math.max(0, 1.7 - s.pt * (0.7 + 0.1 * (i % 4))) + 0.05 * Math.sin(s.t * 3 + i), p.v - s.d), good: p.good, roll: s.t * 1.3 + i})) : [],
    props, kids: s.out ? classOf(s) : s.kids, joy: s.v === 'retell' ? clamp(s.big / 1.2 + (s.stumble > 0 ? 0.4 : 0.15)) : s.v === 'crowd' ? 1 : 0, lion: s.out === 'lion' ? 1 : clamp((s.big - 0.95) / 0.25) * (s.v === 'retell' && s.phase === 'run' ? 1 : 0), watch: s.v === 'their-street' ? 1 - s.turn : 0,
    ask: s.phase === 'last' && s.v === 'their-street' && Math.abs(stepV(s) - 0.4) < 2.4 ? P(1.55, 0.5, stepV(s)) : null}
}

/* ─── the numbers, the line, the words ─── */

function stars(s: FlightS): Stars {
  if (!s.out || LOST.has(s.out)) return s.out === 'decoy' ? 1 : 0
  const miss = s.trips + s.wrong * 1.5 + (s.torn ? 1 : 0), late = (s.v === 'their-street' && (s.turn < 1 || s.own > 0.75)) || (after(s.v) && s.own === 0) ? 1 : 0
  const n = (miss <= 2.5 ? 3 : miss <= 7 ? 2 : 1) - late
  return capped(s, Math.max(1, HALF.has(s.out) ? Math.min(2, n) : n) as Stars)
}
const flagsOf = (s: FlightS): Record<string, string | number | boolean> => {
  const f = (k: string) => `script:run-for-it:${k}`, out = {[f('end')]: s.out ?? 'gone'}
  switch (s.v) {
    case 'yards': return {...out, [f('collar')]: s.torn, [f('sheets')]: s.own}
    case 'their-street': return {...out, [f('turned')]: s.turn < 1 ? 'never' : s.own < 0.5 ? 'early' : 'late', [f('collar')]: s.torn}
    case 'catch': case 'market': return {...out, [f('picked')]: s.picked, [f('friends')]: s.own}
    case 'bait': return {...out, [f('men')]: s.men}
    case 'crowd': return {...out, [f('hugs')]: s.warm, [f('signs')]: s.found}
    case 'sound': return {...out, [f('arches')]: s.found}
    default: return {...out, [f('lions')]: s.lions, [f('class')]: classOf(s)}
  }
}
const goalOf = (s: FlightS): string => `${K}goal.${s.v}${s.phase === 'run' ? '' : '.last'}`

function cueOf(s: FlightS): {key: string; hot?: boolean} {
  if (s.phase === 'end') return {key: ''}
  if (s.phase === 'last') return s.v === 'their-street' ? {key: s.pt > 5.4 ? 'flight-back' : 'flight-step', hot: s.pt > 2.2 && s.pt < 5.4} : {key: after(s.v) ? 'flight-pages' : s.v === 'bait' && s.inland ? 'flight-last-inland' : `flight-last-${s.v}`, hot: true}
  if (s.grab > 0) return {key: 'flight-grab', hot: true}
  if (s.hug) return {key: 'flight-hug', hot: true}
  if (s.sheet > 0 && s.learnt.own < 2) return {key: 'flight-throw', hot: true}
  if (s.v === 'bait' && s.gap > 7.5) return {key: 'flight-far', hot: true}
  if (s.v === 'bait' && s.lace > 0 && s.learnt.own < 4) return {key: 'flight-lace', hot: s.lace > 4}
  const x = nextThing(s), k = x ? until(s, x.v) : 9
  if (s.fork && until(s, s.fork.v) < 3.4 && k > 1.2 && s.seg < 2) return {key: s.v === 'sound' ? (s.learnt.own < 3 ? 'flight-listen' : 'flight-ring') : s.v === 'crowd' ? 'flight-sign' : after(s.v) ? 'flight-ways' : 'flight-arch'}
  if (x && k < 1.5) { const m = x.need === 'side' ? 'left' : x.need; if ((x.need === 'side' ? s.learnt.left + s.learnt.right : s.learnt[m]) < 2 && (x.need !== 'side' || x.lanes.includes(s.lane))) return {key: x.k === 'sheet' && s.v === 'yards' && s.learnt.down ? 'flight-sheet' : `flight-${x.need}`, hot: k < 0.8} }
  if (s.v === 'their-street' && s.turn < 1 && s.d > 14) return {key: 'flight-shirt', hot: s.gap < 2.4}
  if (after(s.v) && s.learnt.own < 2 && s.t > 4) return {key: 'flight-friend'}
  if (s.v === 'retell' && s.learnt.own < 2 && s.t > 4) return {key: 'flight-bigger'}
  return {key: ''}
}
/** the verb's button, when there is something for it to do */
const OWN: Partial<Record<FlightV, string>> = {yards: 'take', 'their-street': 'shirt', bait: 'lace', crowd: 'hug', sound: 'listen', retell: 'bigger'}
const shows = (s: FlightS, id: string): boolean => {
  if (s.phase === 'end') return false
  if (id === 'friend-l' || id === 'friend-r') return after(s.v) && s.phase === 'run'
  if (id === 'left' || id === 'right' || id === 'up' || id === 'down') return s.phase === 'run' || !(id === 'down' || (s.v === 'their-street' && id !== 'up') || (after(s.v) && id === 'up'))
  return OWN[s.v] === id && !(id === 'shirt' && s.turn >= 1 && s.phase === 'run')
}
function press(s: FlightS, id: string, on: boolean): ActCue[] {
  if (id === 'left' || id === 'right' || id === 'up' || id === 'down') return on ? move(s, id) : []
  if (id === 'friend-l' || id === 'friend-r') return on ? send(s, id === 'friend-l' ? 0 : 1) : []
  if (OWN[s.v] !== id) return []
  s.btn = on; return on ? [] : letGo(s)
}
const verbButton = (id: string, keys: readonly string[] = [' ']) => ({id, label: `${K}ctl.${id}`, hold: true, keys})

export const FLIGHT_ID = 'run-for-it'
export const FLIGHT_PLUG = plug<FlightS>({
  id: FLIGHT_ID, kind: 'flight', home: 'street', family: 'run',
  controls: [{id: 'left', label: `${K}ctl.left`, keys: ['ArrowLeft', 'a']}, {id: 'up', label: `${K}ctl.up`, keys: ['ArrowUp', 'w']}, {id: 'down', label: `${K}ctl.down`, keys: ['ArrowDown', 's']}, {id: 'right', label: `${K}ctl.right`, keys: ['ArrowRight', 'd']},
    ...['take', 'shirt', 'lace', 'hug', 'listen', 'bigger'].map(x => verbButton(x)), {id: 'friend-l', label: `${K}ctl.friend-l`, keys: ['q']}, {id: 'friend-r', label: `${K}ctl.friend-r`, keys: ['e']}],
  shows, press, cancel, value: (s, id) => (id === 'shirt' ? s.turn : id === 'bigger' ? clamp(s.big / 1.2) : id === 'listen' ? s.listen : null),
  cue: (s, L) => { const c = cueOf(s); return {line: c.key ? L(c.key) : '', ...(c.hot ? {hot: true} : {})} }, calm: true,
  stat: s => ({key: `story.act3d.stat.flight.${s.v === 'retell' ? 'class' : s.trips ? 'trips' : 'clean'}`, vars: {n: String(s.v === 'retell' ? classOf(s) : s.trips), near: String(s.near)}}),
  none: s => !!s.out && LOST.has(s.out),
  entry, exit, track: 'cobblestone-pursuit',
  air: (s, phase) => (s.v === 'crowd' ? {name: phase === 'result' ? 'crowd-real-after' : 'crowd-real-final', level: 0.5} : s.v === 'retell' ? {name: 'crowd-real-murmur', level: 0.16} : s.v === 'market' || s.v === 'catch' ? {name: 'amb-park', level: 0.35} : null),
  demo: 0.8, mouth: who => (who === 'her' ? 1.8 : who.startsWith('guard') || who.startsWith('man') || who === 'elder' ? 2.05 : who === 'big' ? 1.85 : 1.6),
  guide: ['Run', 'Swipe aside, up, down', 'He runs by himself. Swipe aside to change lane, up to jump, down to slide. Each run has one thing more, and it tells you when.'],
  words: {
    'story.act.run-for-it.title': 'Run for it',
    'story.act.run-for-it.title.yards': 'Run for it', 'story.act.run-for-it.title.their-street': 'The wrong shirt', 'story.act.run-for-it.title.catch': 'The photo', 'story.act.run-for-it.title.market': 'The bag', 'story.act.run-for-it.title.bait': 'Not that way', 'story.act.run-for-it.title.crowd': 'A happy city', 'story.act.run-for-it.title.sound': 'After the drum',
    'story.act.run-for-it.title.retell': 'As it happened', 'story.act.run-for-it.cut.1': 'The ball is gone', 'story.act.run-for-it.cut.2': 'Three of them. Big', 'story.act.run-for-it.cut.3': 'You know these yards',
    'story.act.run-for-it.cut.1.their-street': 'Look what you’re wearing', 'story.act.run-for-it.cut.2.their-street': 'They already have', 'story.act.run-for-it.cut.3.their-street': 'Six streets to the bus', 'story.act.run-for-it.cut.1.catch': 'It’s you in the paper', 'story.act.run-for-it.cut.2.catch': 'And they have it', 'story.act.run-for-it.cut.3.catch': 'Before the bell',
    'story.act.run-for-it.cut.1.market': 'Your money is in that bag', 'story.act.run-for-it.cut.2.market': 'The tickets are not', 'story.act.run-for-it.cut.3.market': 'He knows the market. You?', 'story.act.run-for-it.cut.1.bait': 'They guard the storeroom', 'story.act.run-for-it.cut.2.bait': 'They need somebody to follow', 'story.act.run-for-it.cut.3.bait': 'Let it be you',
    'story.act.run-for-it.cut.1.crowd': 'Everybody is outside', 'story.act.run-for-it.cut.2.crowd': 'One of them limps', 'story.act.run-for-it.cut.3.crowd': 'You know that walk', 'story.act.run-for-it.cut.1.sound': 'Somebody is playing it', 'story.act.run-for-it.cut.2.sound': 'Yours has a coin inside', 'story.act.run-for-it.cut.3.sound': 'Nobody else knows that',
    'story.act.run-for-it.cut.1.retell': 'They weren’t there', 'story.act.run-for-it.cut.2.retell': 'You were', 'story.act.run-for-it.cut.3.retell': 'So get on the table',
    'story.act3d.do.run-for-it': 'Get away through the yards',
    'story.act3d.do.run-for-it.yards': 'Get away through the yards', 'story.act3d.do.run-for-it.their-street': 'Get out of their street', 'story.act3d.do.run-for-it.catch': 'Get the paper back', 'story.act3d.do.run-for-it.market': 'Catch the man with the bag', 'story.act3d.do.run-for-it.bait': 'Lead them away', 'story.act3d.do.run-for-it.crowd': 'Follow the man who limps',
    'story.act3d.do.run-for-it.sound': 'Follow the drum', 'story.act3d.do.run-for-it.retell': 'Show them how it was',
    'story.act3d.how.flight': 'He runs by himself. Swipe aside, up, down.', 'story.act3d.tap.flight': 'Tap: he does the next thing right', 'story.act3d.score.flight': 'close ones',
    'story.act3d.stat.flight.clean': 'Not one stumble', 'story.act3d.stat.flight.trips': 'Stumbles: {n}', 'story.act3d.stat.flight.class': 'Children who stayed to hear: {n}',
    'story.act3d.flight.goal.yards': 'Don’t let them reach you',
    'story.act3d.flight.goal.yards.last': 'A wall. Now what?',
    'story.act3d.flight.goal.their-street': 'Out of their street',
    'story.act3d.flight.goal.their-street.last': 'The bus is moving',
    'story.act3d.flight.goal.catch': 'Close on the paper',
    'story.act3d.flight.goal.catch.last': 'It’s all over the ground',
    'story.act3d.flight.goal.market': 'Close on the bag',
    'story.act3d.flight.goal.market.last': 'The bag burst',
    'story.act3d.flight.goal.bait': 'Close enough to follow',
    'story.act3d.flight.goal.bait.last': 'Far enough. Where to?',
    'story.act3d.flight.goal.crowd': 'Keep him in sight',
    'story.act3d.flight.goal.crowd.last': 'There he goes',
    'story.act3d.flight.goal.sound': 'Where is it coming from?',
    'story.act3d.flight.goal.sound.last': 'That’s your drum',
    'story.act3d.flight.goal.retell': 'Make them see it',
    'story.act3d.flight.goal.retell.last': 'And how did it end?',
    'story.act3d.flight.hint.yards': 'Under a sheet, keep your finger down. Let go and it flies at them.', 'story.act3d.flight.hint.their-street': 'Hold still, once, and the shirt goes inside out. It costs a few metres.', 'story.act3d.flight.hint.catch': 'Flick a friend and he closes that side.', 'story.act3d.flight.hint.market': 'Flick a friend and he closes that side. Two at once, and there’s no way out.',
    'story.act3d.flight.hint.bait': 'Too far and they turn back. Hold, and he stops to tie his lace.', 'story.act3d.flight.hint.crowd': 'Two swipes out of a hug. Or hold, and hug back.', 'story.act3d.flight.hint.sound': 'Hold still to listen. Yours has a second, small ring.', 'story.act3d.flight.hint.retell': 'Keep your finger down and yesterday gets bigger.',
    'story.act3d.flight.ctl.left': 'Left', 'story.act3d.flight.ctl.up': 'Jump', 'story.act3d.flight.ctl.down': 'Slide', 'story.act3d.flight.ctl.right': 'Right', 'story.act3d.flight.ctl.take': 'Take the sheet', 'story.act3d.flight.ctl.shirt': 'Turn the shirt', 'story.act3d.flight.ctl.lace': 'Tie the lace', 'story.act3d.flight.ctl.hug': 'Hug back',
    'story.act3d.flight.ctl.listen': 'Listen', 'story.act3d.flight.ctl.bigger': 'Bigger', 'story.act3d.flight.ctl.friend-l': 'Friend, left', 'story.act3d.flight.ctl.friend-r': 'Friend, right',
    'story.act.cue.flight-back': 'He’s one of them now. Or hold, and turn it back', 'story.act.cue.flight-step': 'The back step. Up, when it passes', 'story.act.cue.flight-pages': 'Two of them matter', 'story.act.cue.flight-last-yards': 'Up: her basket. Aside: the sheet. Hold: turn round', 'story.act.cue.flight-last-bait': 'Left: the sea. Right: a door. Up: shout. Hold: stay', 'story.act.cue.flight-last-inland': 'Aside: a door. Up: shout. Hold: stay',
    'story.act.cue.flight-last-crowd': 'Up: the megaphone. Aside: after him', 'story.act.cue.flight-last-sound': 'Hold: tell him. Up: buy it. Aside: swap', 'story.act.cue.flight-last-retell': 'Aside: his turn. Hold: finish it yourself', 'story.act.cue.flight-grab': 'Any way at all. Pull!', 'story.act.cue.flight-hug': 'Shake it off, or hold and hug back',
    'story.act.cue.flight-throw': 'Let go, and it flies', 'story.act.cue.flight-far': 'You’re losing them. Hold', 'story.act.cue.flight-lace': 'The lace. Hold to tie it', 'story.act.cue.flight-listen': 'Hold still and listen', 'story.act.cue.flight-ring': 'Which one rattles?', 'story.act.cue.flight-sign': 'Which way did he go?', 'story.act.cue.flight-ways': 'Over, between, or the road',
    'story.act.cue.flight-arch': 'Aim for the light', 'story.act.cue.flight-sheet': 'Down, and keep your finger there', 'story.act.cue.flight-side': 'Swipe aside', 'story.act.cue.flight-up': 'Swipe up', 'story.act.cue.flight-down': 'Swipe down', 'story.act.cue.flight-shirt': 'Hold: turn the shirt inside out', 'story.act.cue.flight-friend': 'Flick a friend to close a side',
    'story.act.cue.flight-bigger': 'Keep it down, and it grows',
    'story.act3d.call.flight-loose': 'Loose!', 'story.act3d.call.flight-side': 'He’s got that side', 'story.act3d.call.flight-sheet': 'Right on them', 'story.act3d.call.flight-near': 'That close', 'story.act3d.call.flight-jaw': 'Teeth!', 'story.act3d.call.flight-trip': 'Ow', 'story.act3d.call.flight-cut-off': 'They knew that one', 'story.act3d.call.flight-quiet': 'Quiet here',
    'story.act3d.call.flight-lost': 'Not that way', 'story.act3d.call.flight-other-drum': 'Not yours', 'story.act3d.call.flight-short': 'Short cut', 'story.act3d.call.flight-sign': 'He was here', 'story.act3d.call.flight-ours': 'It rattles!', 'story.act3d.call.flight-over': 'Up on the awnings', 'story.act3d.call.flight-burst': 'Everywhere!',
    'story.act3d.call.flight-page': 'That’s a piece of it', 'story.act3d.call.flight-note': 'That one’s yours', 'story.act3d.call.flight-turned': 'Inside out', 'story.act3d.call.flight-tied': 'Tied', 'story.act3d.call.flight-lace': 'The lace!', 'story.act3d.call.flight-heard': 'That one', 'story.act3d.call.flight-lion': 'A lion?!', 'story.act3d.call.flight-slipped': 'Out',
    'story.act3d.call.flight-hug': 'Same to you', 'story.act3d.call.flight-back': 'One turned back', 'story.act3d.call.flight-collar': 'Your collar!',
    'story.act3d.flight.say.yards.go': '“Right! Right!”', 'story.act3d.flight.say.yards.trip': '“He’s down! Come on!”', 'story.act3d.flight.say.yards.look': '“Not that way, you two!”', 'story.act3d.flight.say.yards.last': '“I’ve got a basket up here.”', 'story.act3d.flight.say.their-street.go': '“Hey. What’s that shirt?”', 'story.act3d.flight.say.their-street.trip': '“Easy, he’s only little!”',
    'story.act3d.flight.say.their-street.look': '“Where did the shirt go?”', 'story.act3d.flight.say.their-street.last': '“Your bus. Run!”', 'story.act3d.flight.say.catch.go': '“They’ve got the paper!”', 'story.act3d.flight.say.catch.trip': '“Here! Over here!”', 'story.act3d.flight.say.catch.look': '“I’ll go round!”', 'story.act3d.flight.say.catch.last': '“Get the pieces!”',
    'story.act3d.flight.say.market.go': '“That’s him. With the bag!”', 'story.act3d.flight.say.market.trip': '“Excuse me! Sorry!”', 'story.act3d.flight.say.market.look': '“Awnings! Go over!”', 'story.act3d.flight.say.market.last': '“Ours are the old ones!”', 'story.act3d.flight.say.bait.go': '“That’s him. Come on.”', 'story.act3d.flight.say.bait.trip': '“Wait. I’m not a boy.”',
    'story.act3d.flight.say.bait.look': '“Why does he keep stopping?”', 'story.act3d.flight.say.bait.last': '“Finished running?”', 'story.act3d.flight.say.crowd.go': '“Come here, brother!”', 'story.act3d.flight.say.crowd.trip': '“Tonight you’re dancing!”', 'story.act3d.flight.say.crowd.look': '“Somebody limping? That way.”', 'story.act3d.flight.say.crowd.last': '“Wait. Is that you?”',
    'story.act3d.flight.say.sound.go': '“That’s ours. I’d know it anywhere.”', 'story.act3d.flight.say.sound.trip': '“Not now. Not now.”', 'story.act3d.flight.say.sound.look': '“Quiet a second.”', 'story.act3d.flight.say.sound.last': '“Collection.”', 'story.act3d.flight.say.retell.go': '“Tell them! From the start!”', 'story.act3d.flight.say.retell.trip': '“That’s not how it was!”',
    'story.act3d.flight.say.retell.look': '“And then? And then?”', 'story.act3d.flight.say.retell.last': '“Prove it!”', 'story.act3d.flight.say.out.sheet': '“It worked. They’re fighting a sheet!”', 'story.act3d.flight.say.out.basket': '“Thirty kilos? I always said he doesn’t eat.”', 'story.act3d.flight.say.out.stood': '“All right. Your ball’s by the gate.”',
    'story.act3d.flight.say.out.half-scarf': '“I didn’t mean to tear it.”', 'story.act3d.flight.say.out.step': '“Next time wear a coat!”', 'story.act3d.flight.say.out.silent': '“You’re not from here.”', 'story.act3d.flight.say.out.right-way': '“He’s mad. Let him through.”', 'story.act3d.flight.say.out.seam': '“Get up. My mother can sew that.”',
    'story.act3d.flight.say.out.whole': '“Look at your face!”', 'story.act3d.flight.say.out.headless': '“That’s your knee. I’m sure of it.”', 'story.act3d.flight.say.out.seen': '“That’s you? You were there?”', 'story.act3d.flight.say.out.bench': '“I got told off as well.”', 'story.act3d.flight.say.out.money': '“All of it. Count it again.”',
    'story.act3d.flight.say.out.part': '“It’s enough for one of us.”', 'story.act3d.flight.say.out.closed': '“Here. Take it. I’ve got children too.”', 'story.act3d.flight.say.out.melons': '“At least there’s something to eat.”', 'story.act3d.flight.say.out.sea': '“Is he... swimming?”', 'story.act3d.flight.say.out.home': '“He’s in my house now. Good night.”',
    'story.act3d.flight.say.out.doors': '“Who’s shouting? What’s going on?”', 'story.act3d.flight.say.out.ten-steps': '“Go home.”', 'story.act3d.flight.say.out.pledge': '“The scarf stays here until you answer.”', 'story.act3d.flight.say.out.turned-back': '“No. No, this way. This way!”', 'story.act3d.flight.say.out.limp': '“Your leg still hurts in winter?”',
    'story.act3d.flight.say.out.pita': '“Sit. You’re blocking the noise.”', 'story.act3d.flight.say.out.megaphone': '“Quiet! He wants to say something!”', 'story.act3d.flight.say.out.told': '“Take it. Quick, before I regret.”', 'story.act3d.flight.say.out.bought': '“Sit down. We’ll talk price.”', 'story.act3d.flight.say.out.swapped': '“Mine sounds better anyway.”',
    'story.act3d.flight.say.out.decoy': '“It’s a nice drum. It isn’t ours.”', 'story.act3d.flight.say.out.exact': '“So that’s what happened.”', 'story.act3d.flight.say.out.lion': '“I saw it too! The lion!”', 'story.act3d.flight.say.out.mate': '“And then I ran the other way!”', 'story.act3d.flight.say.out.bell': '“I believed you.”',
    'story.act.run-for-it.story.gone': 'He was still running.', 'story.act.run-for-it.story.sheet': 'A sheet, three big ones inside it, and nobody saw which way you went.', 'story.act.run-for-it.story.basket': 'You left the yards by basket. She’ll tell it for years, and every year you’ll weigh less.', 'story.act.run-for-it.story.stood': 'You turned round. Your friend’s knee was shaking, and he stood there anyway.',
    'story.act.run-for-it.story.half-scarf': 'Half a scarf in your hand and half in his. Both of you heard it tear.', 'story.act.run-for-it.story.step': 'You caught the back step of a bus that had already gone. One of them waved.', 'story.act.run-for-it.story.silent': 'They walked you to the end of the street. Nobody said a word, and nobody touched you.',
    'story.act.run-for-it.story.right-way': 'You turned it back to the right side, in the middle of their street.', 'story.act.run-for-it.story.seam': 'A seam went. The hand that pulled it also picked you up.', 'story.act.run-for-it.story.whole': 'The page is yours, with your face on it. Tonight it goes on the wall.', 'story.act.run-for-it.story.headless': 'You got the page back without your head. You know whose knee it is.',
    'story.act.run-for-it.story.seen': 'He has the picture. He looked at it, and then at you, for quite a while.', 'story.act.run-for-it.story.bench': 'Two on one bench outside the office. By the end you’d told him all of it.', 'story.act.run-for-it.story.money': 'It’s all back, to the last coin. The bag stays in the market.', 'story.act.run-for-it.story.part': 'Some of it came back. Somebody will have to listen on the radio.',
    'story.act.run-for-it.story.closed': 'You closed both sides and touched nobody. He held the bag out himself.', 'story.act.run-for-it.story.melons': 'No money, no tickets, no coach. You got there on top of the melons.', 'story.act.run-for-it.story.sea': 'You went in up to your neck. They stood on the pier looking much too far out.',
    'story.act.run-for-it.story.home': 'He opened the door and stood in it. He never asked what you’d done.', 'story.act.run-for-it.story.doors': 'You shouted, and the whole street came out in its vests.', 'story.act.run-for-it.story.ten-steps': 'Ten steps, and then none. He let go of your shirt before you asked.', 'story.act.run-for-it.story.pledge': 'They kept your scarf, as a pledge. While they went through your pockets, nobody looked the other way.',
    'story.act.run-for-it.story.turned-back': 'You were too fast. When you looked round they were already on their way back.', 'story.act.run-for-it.story.limp': 'Behind the last arch it was him. He waited for you to say it first.', 'story.act.run-for-it.story.pita': 'You lost him. You found a bench, half a pita, and somebody who also wasn’t dancing.',
    'story.act.run-for-it.story.megaphone': 'You said a name from the roof of a car. In the back row somebody took his hat off.', 'story.act.run-for-it.story.told': 'You told him where the coin came from. He gave it back and asked for nothing.', 'story.act.run-for-it.story.bought': 'You paid for your own drum. He counted the money twice and you let him.',
    'story.act.run-for-it.story.swapped': 'One drum for another. Only yours has something to say on the way home.', 'story.act.run-for-it.story.decoy': 'The same size, the same skin. You shook it, and nothing rattled.', 'story.act.run-for-it.story.exact': 'You told it as it was. Nobody laughed at the end, and that was better.', 'story.act.run-for-it.story.lion': 'From today there was a lion in the yards. Two of them swear they saw it.',
    'story.act.run-for-it.story.mate': 'You stopped, and let him tell his half. It was the better half.', 'story.act.run-for-it.story.bell': 'They went out one by one. One stayed, because he was there.',
  },
  def: {
    kind: 'flight', start, step, input, tap, stars, result: s => resultOf(stars(s), flagsOf(s)), words: s => ({goal: goalOf(s), hint: `${K}hint.${s.v}`}),
    say: s => (s.bark && s.t >= s.bark.at && s.t - s.bark.at < 2.6 ? {key: s.bark.key, who: s.bark.who} : null),
    meter: s => clamp((s.d / total(s.v)) * 0.92 + (s.phase === 'end' ? 0.08 : 0)), plane: () => null, scene, hero, cast, cam, clock: s => WAYS[s.v].clock, score: s => s.near,
  },
})
