/**
 * LIFE · the acts in the street — TURN AND TAKE (turn-and-take): the old place comes apart one bolt at a time, and is put
 * together again somewhere else. The thumb is the spanner: it goes round a rusty bolt, slowly while it squeals, quickly once
 * it gives; the thing drops into the same finger and is carried, never lifted, to whoever waits for it.
 *
 *   down  the last light in the old place. Five things and a van that takes three: every one of them is somebody, and what
 *         he took is what the story keeps (`THINGS`, `thingFlag`)
 *   up    the night before the new one opens: the same places on another wall, the things he saved (`savedMode`) and, where
 *         he saved nothing, a pot, a lid, a broomstick. What is fixed while it swings hangs crooked for good
 *   leak  a founder's door: water in the corridor. The bolts are clamps on a pipe, and the water on the floor is the clock
 *
 * Nothing here is timed on the glass: the light on the wall, the water at his knees, the morning. The state is plain data and
 * the seed decides everything that could have been otherwise.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {plug} from './plug'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const TURN_ID = 'turn-and-take'
/** what can be taken from the old place and put up in the new one: one list for both chapters */
export const THINGS = ['seat', 'clock', 'bell', 'rail', 'board'] as const
export type ThingId = typeof THINGS[number]
export type JobId = ThingId | 'elbow' | 'joint' | 'valve' | 'bucket' | 'panel'
/** the flag that says he took it (chapter 19 writes it, chapter 20 reads it) */
export const thingFlag = (t: ThingId): string => `script:${TURN_ID}:${t}`
/** the start option (`mode`) that hands what he saved to the night it is put up */
export const savedMode = (flags: Readonly<Record<string, unknown>>): string => THINGS.filter(t => flags[thingFlag(t)] === true).join(',')

type Variant = 'down' | 'up' | 'leak'
type Phase = 'pick' | 'walk' | 'turn' | 'hold' | 'carry' | 'fell' | 'give' | 'palm' | 'end'
type Move = 'turn' | 'hold' | 'carry'
type Out = 'full' | 'some' | 'empty' | 'dad' | 'plank' | 'floor' | 'dry' | 'hand' | 'yard'
type Spot = {at: L3; bolts: readonly L3[]; /** the bolts are in the floor, not in the wall */ floor?: true; /** two places in the van, and two people */ heavy?: true; /** half of it, from hand to hand */ half: number}
const p3 = (u: number, y: number, v: number): L3 => ({u, y, v})
/** metres, revolutions, seconds */
export const TURN = {wall: 2.5, room: 3, need: 2.1, rust: 0.36, stiff: 0.62, bite: 0.64, slipAt: 2.4, arm: 0.155, grace: 0.45, straight: 0.075, dry: 0.55, press: 5, let: 1.5, dark: 4.6, end: 3.4} as const
/** where each thing is bolted: the same places in the old place and in the new one */
const ease = (x: number): number => { const k = clamp(x); return k * k * (3 - 2 * k) }
export const SPOT: Readonly<Record<JobId, Spot>> = {
  clock: {at: p3(0, 1.86, 2.42), bolts: [p3(0, 1.58, 2.44)], half: 0.2},
  bell: {at: p3(1.75, 1.5, 2.3), bolts: [p3(1.75, 1.74, 2.42)], half: 0.13},
  rail: {at: p3(0.9, 0.94, 2.38), bolts: [p3(0.36, 1.03, 2.36), p3(0.36, 0.85, 2.36)], heavy: true, half: 0.5},
  seat: {at: p3(0.72, 0.46, 1.98), bolts: [p3(0.56, 0.3, 1.8), p3(0.88, 0.3, 1.8)], half: 0.24},
  board: {at: p3(1.42, 0.09, 1.5), bolts: [p3(1.18, 0.122, 1.5), p3(1.66, 0.122, 1.5)], floor: true, half: 0.36},
  elbow: {at: p3(0.05, 1.62, 2.34), bolts: [p3(0.05, 1.62, 2.26)], half: 0.1}, joint: {at: p3(1.7, 1.24, 2.34), bolts: [p3(1.7, 1.24, 2.26)], half: 0.1}, valve: {at: p3(0.72, 0.62, 2.34), bolts: [p3(0.72, 0.62, 2.26)], half: 0.12},
  bucket: {at: p3(0.05, 0.2, 1.72), bolts: [], half: 0.2}, panel: {at: p3(1.02, 1.98, 2.1), bolts: [p3(0.86, 1.8, 2.31)], heavy: true, half: 0.42},
}
/** where the friend stands with his arms out, and where he who brings it stands before him */
const PAL = {u: -0.95, v: 1.15} as const, GIVE = {u: -0.28, v: 1.05} as const
/** the old man, or the child: beside the wall, out of the way of every lens */
const OLD = {u: 2.4, v: 1.95} as const

export type Job = {id: JobId; /** saved, or made of what there was */ own: boolean; plan: readonly Move[]; k: number; state: 'on' | 'hand' | 'away' | 'up' | 'wait'; turned: number[]; need: number; stiff: boolean; tilt: number; /** a leak: when it opens, how fast it fills */ opens: number; rate: number}
type Finger = {x: number; y: number; t: number}
export type TurnS = Act3dState & {
  kind: 'turn'; v: Variant; phase: Phase; pt: number; jobs: Job[]; i: number; sel: number; b: number
  him: {u: number; v: number; face: number; speed: number}; pal: {u: number; v: number; speed: number}
  finger: Finger | null; /** a hand that does not have to be held (the tap, the buttons, a finger the system took) */ easy: boolean; head: number | null; mark: Finger | null; slack: number
  ang: number; speed: number; squeal: number; slipT: number; wrong: number
  go: {fu: number; fv: number; tu: number; tv: number; k: number; k0: number; want: number; x0: number | null; span: number} | null
  sway: number; swayV: number; ready: number; liftY: number | null
  load: number; falls: number; slips: number; turns: number; carried: number; fellT: number; bellT: number; underT: number; darkT: number; darkAt: number; water: number; high: number; held: number; loose: number; warned: boolean
  out: Out | null; call: ActCall | null
}
export type TurnScene = {
  k: 'turn'; v: Variant; phase: Phase; /** what is left of the light (1 … 0) */ light: number; dark: boolean; water: number
  jobs: readonly {id: JobId; own: boolean; state: Job['state']; at: L3; yaw: number; tilt: number; turned: readonly number[]; open: number; mark: 'sel' | 'free' | 'full' | null}[]
  /** the bolt under the spanner */
  bolt: {at: L3; floor: boolean; ang: number; done: number; hard: boolean; slip: number; way: 1 | -1; on: boolean} | null
  swing: number; under: number; palm: number | null; morning: number; crowd: boolean
}

const rnd = (n: () => number, a: number, b: number): number => a + (b - a) * n()
const shuffled = <T,>(list: readonly T[], n: () => number): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(n() * (i + 1)); [a[i], a[k]] = [a[k]!, a[i]!] } return a }
export const weightOf = (id: JobId): number => (SPOT[id].heavy ? 2 : 1)

export function turnStart(o: {act: ActId; seed: number; level: number; mode?: string; v?: string}): TurnS {
  const next = seeded(o.seed * 7919 + 13), v: Variant = o.v === 'up' || o.v === 'leak' ? o.v : 'down'
  const job = (id: JobId, plan: readonly Move[], x: Partial<Job> = {}): Job => ({id, own: true, plan, k: 0, state: 'on', turned: SPOT[id].bolts.map(() => 0), need: TURN.need, stiff: false, tilt: 0, opens: 0, rate: 0, ...x})
  let jobs: Job[]
  if (v === 'down') { const hard = Math.floor(next() * 3); jobs = THINGS.map((id, i) => job(id, SPOT[id].heavy ? ['turn', 'hold', 'carry'] : ['turn', 'carry'], {stiff: i === hard, need: TURN.need + (i === hard ? 0.5 : 0)})) }
  else if (v === 'up') {
    // what he saved; a life that did not say gets three the seed picked, the way a van would have held them
    const said = o.mode === undefined ? null : THINGS.filter(t => o.mode!.split(',').includes(t)), list: ThingId[] = []
    if (!said) for (const t of shuffled(THINGS, next)) if (list.reduce((n, x) => n + weightOf(x), 0) + weightOf(t) <= TURN.room) list.push(t)
    const own = said ?? list; jobs = [...shuffled(THINGS.filter(t => t !== 'seat'), next), 'seat' as const].map(id => job(id, SPOT[id].heavy && own.includes(id) ? ['hold', 'carry', 'turn'] : ['carry', 'turn'], {own: own.includes(id), state: 'wait'})) }
  else { const at = shuffled([0, 0, 6], next), rate = shuffled([0.015, 0.021, 0.015], next)
    jobs = [...(['elbow', 'joint', 'valve'] as const).map((id, i) => job(id, ['turn'], {opens: at[i]!, rate: rate[i]! * (1 + 0.1 * o.level)})), job('panel', ['hold', 'turn'], {opens: 11, rate: 0.012 * (1 + 0.1 * o.level)}), job('bucket', ['carry'])] }
  return {act: o.act, kind: 'turn', t: 0, done: false, lv: o.level, limit: v === 'down' ? 48 - 3 * o.level : v === 'up' ? 100 : 90, assist: false, fx: [], seed: o.seed, v, phase: 'pick', pt: 0, jobs, i: -1, sel: 0, b: 0,
    him: {u: 0, v: 0, face: 0, speed: 0}, pal: {...PAL, speed: 0}, finger: null, easy: false, head: null, mark: null, slack: 0, ang: rnd(next, 0.2, 0.9), speed: 0, squeal: 0, slipT: 0, wrong: 0, go: null, sway: 0, swayV: 0, ready: -1, liftY: null,
    load: 0, falls: 0, slips: 0, turns: 0, carried: 0, fellT: -9, bellT: -9, underT: -9, darkT: -9, darkAt: 1 + Math.floor(next() * 3), water: 0, high: 0, held: 0, loose: 0, warned: false, out: null, call: null}
}

/* ─── what is what ─── */
const say = (s: TurnS, key: string, good: boolean) => { s.call = {key: `story.act3d.turn.call.${key}`, at: s.t, good} }
const cur = (s: TurnS): Job | null => s.jobs[s.i] ?? null
const move = (s: TurnS): Move | null => { const j = cur(s); return j ? j.plan[j.k] ?? null : null }
/** it is held: by the finger, or for him */
const held = (s: TurnS): boolean => !!s.finger || s.easy
/** the way this bolt goes on the glass: round to the left lets go, round to the right bites */
const way = (s: TurnS): 1 | -1 => (s.v === 'down' ? -1 : 1)
const isLeak = (j: Job): boolean => j.rate > 0
const open = (s: TurnS, j: Job): boolean => isLeak(j) && j.state === 'on' && s.t >= j.opens
/** what he may go to now (at night: what his friend holds out to him, once he is back to hold it) */
export const free = (s: TurnS, j: Job): boolean => (s.v === 'down' ? j.state === 'on' && s.load + weightOf(j.id) <= TURN.room : s.v === 'up' ? s.pal.u < PAL.u + 0.05 && j === s.jobs.find(x => x.state === 'wait') : isLeak(j) ? open(s, j) : s.water > 0.12)
/** the part of the thread that fights: the rust at its start when it is let go, the bite at its end when it is closed */
const hardAt = (s: TurnS, j: Job, p: number): boolean => (s.v === 'down' ? p < (j.stiff ? TURN.stiff : TURN.rust) : p > TURN.bite)
const standAt = (id: JobId, b: number): {u: number; v: number} => { const q = SPOT[id], x = q.bolts[b] ?? q.at; return {u: x.u - 0.34, v: x.v - (q.floor ? 0.5 : 0.62)} }
const low = (y: number): boolean => y < 0.75

/* ─── from one thing to the next ─── */
function begin(s: TurnS, i: number): ActCue[] {
  const j = s.jobs[i]; if (!j || !free(s, j)) return []
  s.i = i; s.sel = i; j.k = 0; s.b = 0; s.phase = 'walk'; s.pt = 0; s.head = null; s.mark = null; s.go = null; s.sway = 0; s.swayV = 0
  return ['step']
}
/** the next thing this job asks of him */
function enter(s: TurnS): ActCue[] {
  const m = move(s), j = cur(s)!; s.pt = 0; s.speed = 0; s.head = null; s.mark = null; s.slack = 0
  if (!m) return settled(s, j)
  if (m === 'turn') { s.phase = 'turn'; s.b = 0; s.squeal = 0; return ['click'] }
  if (m === 'hold') { s.phase = 'hold'; s.ready = -1; s.liftY = null; return ['tick'] }
  // carried: to the friend, or from him to its own place
  const to = s.v === 'up' ? standAt(j.id, 0) : GIVE; s.phase = 'carry'; j.state = 'hand'
  s.go = {fu: s.him.u, fv: s.him.v, tu: to.u, tv: to.v, k: 0, k0: 0, want: 0, x0: null, span: 0.3}; if (s.finger) grab(s, s.finger.x)
  return ['flick']
}
/** which side of the glass he who waits (or its place) is on */
const toward = (s: TurnS): 1 | -1 => (s.v === 'up' ? 1 : -1)
/** the finger takes hold of it here: how much glass the rest of the way is worth */
function grab(s: TurnS, x: number) { const g = s.go; if (!g) return; g.x0 = x; g.k0 = g.want; g.span = clamp((toward(s) > 0 ? 1 - x : x) - 0.06, 0.12, 0.34) }
const advance = (s: TurnS): ActCue[] => { cur(s)!.k++; return enter(s) }
function settled(s: TurnS, j: Job): ActCue[] {
  s.phase = 'give'; s.pt = 0; s.go = null
  if (s.v === 'down') { j.state = 'away'; s.load += weightOf(j.id); s.carried++; if (j.id === 'board') { s.underT = s.t; say(s, 'under', true); return ['door', 'page'] } return ['door', 'keep'] }
  if (s.v === 'up') { j.state = 'up'; const ok = Math.abs(j.tilt) <= TURN.straight; say(s, ok ? 'straight' : 'crooked', ok); return ok ? ['stamp', 'keep'] : ['stamp', 'bounce'] }
  if (!isLeak(j)) { s.water = Math.max(0, s.water - 0.13); s.carried++; j.k = 0; return ['dip', 'coins'] }
  // the last one to close, with too much water behind it: the thread shears and what is left is his hand
  const last = s.jobs.every(x => !isLeak(x) || x === j || x.state === 'up')
  if (last && s.water >= TURN.dry) { s.phase = 'palm'; s.held = 0; s.loose = 0; say(s, 'gone', false); return ['bounce', 'knife'] }
  j.state = 'up'; say(s, 'dry', true); if (last) return ['stamp', 'keep']
  // what cannot come out here comes out there
  const asleep = s.jobs.filter(x => isLeak(x) && x.state === 'on' && s.t < x.opens).sort((a, b) => a.opens - b.opens)[0]
  for (const x of s.jobs) if (isLeak(x) && x.state === 'on') x.rate *= 1.12
  if (asleep) asleep.opens = Math.min(asleep.opens, s.t + 0.9); return ['stamp', 'gauge-up']
}
/** where it lies before two of them lift it: at its own place, or by the pile */
const restAt = (s: TurnS, j: Job): L3 => (s.v === 'up' ? p3(GIVE.u + 0.56, 0.42, GIVE.v + 0.34) : SPOT[j.id].at)
function fall(s: TurnS): ActCue[] {
  const j = cur(s)!; s.falls++; s.fellT = s.t; s.slack = 0; say(s, 'drop', false); burst(s, 'dust', {...handAt(s, j), y: 0.08}, 14)
  // the end of the heavy one goes back down where it was; the rest lie at his feet
  if (s.phase === 'hold') { s.ready = -1; s.liftY = null; s.mark = null; s.pt = 0 } else { s.phase = 'fell'; s.pt = 0 }
  if (j.id === 'bell') s.bellT = s.t
  return ['bounce', 'stamp', 'crowd-murmur']
}
function finish(s: TurnS, out: Out): ActCue[] {
  // what is in his hands when the light goes, goes with him
  if (s.v === 'down' && out !== 'full') { const j = cur(s); if (j && j.state === 'hand' && s.load + weightOf(j.id) <= TURN.room) { j.state = 'away'; s.load += weightOf(j.id) } out = s.load >= TURN.room ? 'full' : s.load ? 'some' : 'empty' }
  s.out = out; s.phase = 'end'; s.pt = 0; s.go = null; s.i = -1; s.finger = null; s.speed = 0
  const good = out === 'full' || out === 'dad' || out === 'plank' || out === 'dry' || out === 'hand'
  if (s.v === 'down') say(s, out === 'full' ? 'full' : 'night', good); else if (s.v === 'up' && good) say(s, 'open', true)
  return good ? ['objective', s.v === 'up' ? 'crowd-roar' : 'keep'] : ['gauge-down']
}
/** nothing left to do here, or the next one */
function onward(s: TurnS): ActCue[] {
  s.i = -1; s.pt = 0; s.phase = 'pick'; s.mark = s.finger ? {...s.finger} : null
  if (s.v === 'up' && s.jobs.every(j => j.state === 'up')) return finish(s, s.jobs.find(j => j.id === 'seat')!.own ? 'dad' : 'plank')
  if (s.v === 'leak' && s.jobs.every(j => !isLeak(j) || j.state === 'up')) return finish(s, 'dry')
  if (s.v === 'down' && !s.jobs.some(j => free(s, j))) return finish(s, 'full')
  if (!s.jobs[s.sel] || !free(s, s.jobs[s.sel]!)) s.sel = Math.max(0, s.jobs.findIndex(j => free(s, j)))
  return []
}

/* ─── the spanner ─── */
/** the finger has gone this much of a circle (revolutions, + is clockwise on the glass) */
function spin(s: TurnS, rev: number, slow = false): ActCue[] {
  const j = cur(s)!, was = j.turned[s.b]!, good = rev * way(s); if (s.slipT > 0) return []
  s.ang += rev * Math.PI * 2
  if (good <= 0) { s.wrong -= good; if (s.wrong > 0.7) { s.wrong = 0; say(s, 'wrong', false); return ['tick'] } return [] }
  s.wrong = Math.max(0, s.wrong - good); const hard = hardAt(s, j, was), ev: ActCue[] = []
  // the first bite of a thing that hangs is where it stays: as straight as it hung that moment
  if (s.v === 'up' && s.b === 0 && was === 0) { j.tilt = Math.abs(s.sway) < 0.02 ? 0 : clamp(s.sway, -0.3, 0.3); s.sway = j.tilt; s.swayV = 0 }
  if (hard && !slow && s.speed > TURN.slipAt - 0.1 * s.lv) { s.slipT = 0.5; s.slips++; s.speed = 0; say(s, 'slip', false); burst(s, 'spark', SPOT[j.id].bolts[s.b]!, 9); return ['stamp-miss', 'knife'] }
  const now = Math.min(1, was + (good * (hard ? 0.6 : 1)) / j.need); j.turned[s.b] = now; s.squeal += good
  if (s.squeal >= 1 / 6) { s.squeal %= 1 / 6; ev.push(hard ? 'gear-slow' : s.speed > 1.6 ? 'gear-fast' : 'gear-fine') }
  if (hard && s.v === 'down' && !hardAt(s, j, now)) { ev.push('knife', 'clap'); burst(s, 'dust', SPOT[j.id].bolts[s.b]!, 10); if (s.turns === 0 || j.stiff) say(s, 'free', true); if (j.id === 'bell') { s.bellT = s.t; say(s, 'bell', true); ev.push('bell') } }
  if (now < 1) return ev
  s.turns++; s.head = null; s.squeal = 0; ev.push('click', 'clap')
  if (s.b + 1 < j.turned.length) { s.b++; s.pt = 0; say(s, s.v === 'down' ? 'off' : 'tight', true); return ev }
  if (s.v !== 'leak') say(s, s.v === 'down' ? 'off' : 'tight', true)
  return [...ev, ...advance(s)]
}
/** together, on three */
function heave(s: TurnS): ActCue[] { say(s, 'together', true); s.pt = 0; return ['clap', ...advance(s)] }

/* ─── the clock of it ─── */
const near = (a: number, b: number, d: number): number => (Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d)
function walkTo(p: {u: number; v: number; speed: number}, to: {u: number; v: number}, pace: number, dt: number): boolean {
  const du = to.u - p.u, dv = to.v - p.v, d = Math.hypot(du, dv), n = Math.min(d, pace * dt); if (d > 1e-6) { p.u += (du / d) * n; p.v += (dv / d) * n }
  p.speed = d > 0.02 ? pace : 0; return d - n < 0.01
}
/** past him, in front of him: never through him */
const round = (s: TurnS, to: {u: number; v: number}): {u: number; v: number} => ((s.pal.u - s.him.u) * (to.u - s.him.u) < 0 ? {u: s.him.u + Math.sign(to.u - s.him.u) * 0.3, v: s.him.v - 0.8} : to)
export function turnStep(s: TurnS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt; s.slipT = Math.max(0, s.slipT - dt); s.speed *= Math.exp(-dt * 2.2)
  if (s.phase === 'end') { s.him.speed = 0; s.pal.speed = 0; if (s.pt > TURN.end) s.done = true; return ev }
  // the water, the light, the morning: whichever this place has
  if (s.v === 'leak') { const was = s.water; for (const j of s.jobs) { if (open(s, j)) { s.water += j.rate * dt; if (s.t - dt < j.opens && j.opens > 0) { say(s, 'woke', false); ev.push('bounce') } } }
    if (s.phase === 'palm') s.water += (held(s) ? 0.004 : 0.09) * dt; s.water = clamp(s.water); s.high = Math.max(s.high, s.water); if (Math.floor(was * 5) < Math.floor(s.water * 5)) ev.push('gauge-down'); if (s.water >= 1) return [...ev, ...finish(s, 'yard')] }
  if (s.t >= s.limit) return [...ev, ...finish(s, s.v === 'down' ? 'some' : s.v === 'up' ? 'floor' : 'yard')]
  if (s.v === 'down' && !s.warned && s.t > s.limit * 0.72) { s.warned = true; ev.push('tick') }
  const j = cur(s), g = s.go, face = near(s.him.face, faceOf(s), dt * 5); s.him.face = face
  // the friend: at his mark, or on his way to the other end of the heavy one
  const heavy = !!j && !!SPOT[j.id].heavy && j.own && j.plan.includes('hold'), beside = heavy && j ? {u: (s.v !== 'up' && s.phase === 'hold' ? SPOT[j.id].bolts[0]!.u : s.him.u) + 1.12, v: s.him.v + 0.04} : null
  if (beside && s.phase === 'hold') { if (walkTo(s.pal, round(s, beside), 2, dt) && Math.abs(s.pal.u - beside.u) < 0.02 && s.ready < 0 && held(s)) { s.ready = s.pt; s.liftY = null; ev.push('objective') } }
  else if (beside && s.phase === 'carry') { s.pal.u = beside.u; s.pal.v = beside.v; s.pal.speed = s.him.speed }
  else if (beside && s.phase === 'turn' && j!.k > j!.plan.indexOf('hold')) s.pal.speed = 0
  else walkTo(s.pal, round(s, PAL), 1.9, dt)
  // what hangs from his hands swings with every start and stop
  if (s.phase === 'carry' || (s.phase === 'turn' && s.v === 'up' && !(j?.turned[0]))) { s.swayV += (-27 * (s.sway + s.him.speed * 0.09 * toward(s)) - 2.2 * s.swayV) * dt; s.sway += s.swayV * dt }
  if (s.phase === 'pick') s.him.speed = 0
  else if (s.phase === 'walk' && j) { const to = move(s) === 'turn' || (s.v === 'leak' && move(s) === 'hold') ? standAt(j.id, 0) : s.v === 'up' ? GIVE : {u: SPOT[j.id].at.u + 0.4, v: SPOT[j.id].at.v - 0.42}; if (walkTo(s.him, to, 2.3, dt)) { s.him.speed = 0; ev.push(...enter(s)) } }
  else if (s.phase === 'turn' && j) { walkTo(s.him, standAt(j.id, s.b), 0.9, dt); if (s.v === 'up' && s.darkT < 0 && s.jobs.indexOf(j) >= s.darkAt && j.turned[0]! > 0.2) { s.darkT = s.t; say(s, 'dark', false); ev.push('gauge-down', 'click') } }
  else if ((s.phase === 'hold' || s.phase === 'carry') && !held(s)) { s.him.speed = 0; s.slack += dt; if (s.slack > (s.carried || s.falls ? TURN.grace : TURN.grace * 2)) ev.push(...fall(s)) }
  else if (s.phase === 'carry' && j && g) {
    s.slack = 0; const d = Math.hypot(g.tu - g.fu, g.tv - g.fv) || 1, pace = heavy ? 1.05 : 1.7, was = g.k, vel = s.him.speed; g.k = Math.min(1, was + clamp((s.easy ? 1 : g.want) - was, 0, (pace * dt) / d))
    s.him.u = lerp(g.fu, g.tu, g.k); s.him.v = lerp(g.fv, g.tv, g.k); s.him.speed = near(vel, ((g.k - was) * d) / dt, dt * 9); if (Math.floor(was * d * 1.6) < Math.floor(g.k * d * 1.6)) ev.push('step')
    if (g.k >= 1) { s.him.speed = 0; ev.push(...advance(s)) } }
  else if (s.phase === 'give' && s.pt > (s.v === 'down' && j?.id === 'board' ? 1.3 : 0.7)) ev.push(...onward(s))
  else if (s.phase === 'palm') { if (held(s)) { s.held += dt; s.loose = 0; if (Math.floor(s.held) > Math.floor(s.held - dt)) ev.push('tick'); if (s.easy && s.slack > 0) { s.slack -= dt; if (s.slack <= 0) s.easy = false } if (s.held >= TURN.press) ev.push(...finish(s, 'hand')) } else { s.loose += dt; if (s.loose > TURN.let + (s.held ? 0 : 1.5)) ev.push(...finish(s, 'yard')) } }
  return ev
}

/* ─── the finger ─── */
const wrap = (a: number): number => (a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a)
/** where a thing is seen on the wall's plane, from the eye that chooses (the board on the floor is nearer than the wall) */
function seenAt(s: TurnS, j: Job, aspect: number): L3 { const e = CHOOSE(aspect).at, a = s.v === 'up' ? {u: PAL.u + 0.42, y: 1.08, v: PAL.v} : SPOT[j.id].at, k = (TURN.wall - e.v) / (a.v - e.v); return {u: e.u + (a.u - e.u) * k, y: e.y + (a.y - e.y) * k, v: TURN.wall} }
function choose(s: TurnS, i: Touch3, reach: number): ActCue[] {
  if (s.v === 'up') return begin(s, s.jobs.findIndex(j => free(s, j)))
  if (!i.aim) return i.k === 'down' ? begin(s, s.sel) : []
  let best = -1, d = reach
  s.jobs.forEach((j, n) => { if (!free(s, j)) return; const q = seenAt(s, j, i.aspect ?? 0.46), x = Math.hypot(q.u - i.aim!.u, q.y - i.aim!.y); if (x < d) { d = x; best = n } })
  return best < 0 ? [] : begin(s, best)
}
export function turnInput(s: TurnS, i: Touch3): ActCue[] {
  if (s.done || s.phase === 'end') return []
  const q: Finger = {x: i.p.x, y: i.p.y, t: i.t}, a = i.aspect ?? 0.46
  if (i.k === 'up') { s.finger = null; s.head = null; s.mark = null; if (s.go) s.go.x0 = null; return [] }
  if (i.k === 'down') {
    s.finger = q; s.easy = false; s.mark = q; s.head = null; s.slack = 0
    if (s.phase === 'pick') return choose(s, i, 0.75)
    if (s.phase === 'fell') { s.phase = 'carry'; s.pt = 0; grab(s, q.x); return ['flick'] }
    if (s.phase === 'carry') grab(s, q.x)
    // the spanner goes to where the finger is, seen from the middle of the glass
    if (s.phase === 'turn') s.ang = Math.atan2(q.y - 0.5, (q.x - 0.5) * a)
    return ['tick'] }
  if (!s.finger) return []
  s.finger = q; const m = s.mark ??= q
  if (s.phase === 'pick') return Math.hypot((q.x - m.x) * a, q.y - m.y) > 0.05 ? choose(s, i, 0.3) : []
  if (s.phase === 'carry' && s.go) { const g = s.go; if (g.x0 === null) grab(s, q.x); const on = (q.x - g.x0!) * toward(s)
    // never back towards where it came from, and the edge of the glass is not the end of the way
    if (on < 0) { g.x0 = q.x; g.k0 = g.want } else g.want = (toward(s) > 0 ? q.x : 1 - q.x) > 0.94 ? 1 : clamp(g.k0 + (on / g.span) * (1 - g.k0)); return [] }
  if (s.phase === 'hold') { if (s.ready < 0) return []; s.liftY = Math.max(s.liftY ?? q.y, q.y); return s.liftY - q.y > 0.085 ? heave(s) : [] }
  if (s.phase !== 'turn') return []
  // round and round, anywhere on the glass and at any size: what counts is how far the finger's own way has turned
  const dx = (q.x - m.x) * a, dy = q.y - m.y; if (Math.hypot(dx, dy) < 0.012) return []
  const h = Math.atan2(dy, dx), was = s.head, dt = Math.max(1, q.t - m.t) / 1000; s.head = h; s.mark = q
  if (was === null) return []
  const d = wrap(h - was); if (Math.abs(d) > 2) return []
  const rev = d / (Math.PI * 2); s.speed += (Math.min(6, Math.abs(rev) / dt) - s.speed) * 0.25
  return spin(s, rev)
}

/** the right next thing, once: a quarter turn, a pair of hands, a walk (the tap, and the button) */
function doNext(s: TurnS): ActCue[] {
  if (s.done || s.phase === 'end') return []
  s.easy = true; s.finger = null
  switch (s.phase) {
    case 'pick': { const j = s.jobs[s.sel]; return begin(s, j && free(s, j) ? s.sel : s.jobs.findIndex(x => free(s, x))) }
    case 'turn': { if (s.v === 'up' && s.b === 0 && !cur(s)!.turned[0] && Math.abs(s.sway) + Math.abs(s.swayV) * 0.2 > 0.05) { s.sway *= 0.35; s.swayV *= 0.35; return ['tick'] } const hard = hardAt(s, cur(s)!, cur(s)!.turned[s.b]!); return spin(s, way(s) * (hard ? 0.25 : 0.5), true) }
    case 'hold': return s.ready >= 0 ? heave(s) : ['tick']
    case 'fell': s.phase = 'carry'; s.pt = 0; return ['flick']
    case 'palm': s.slack = 1.3; return ['tick']
    default: return ['tick']
  }
}
/** the tap way takes the fullest leak and the van's own order; the choosing is still his to make by touch */
export function turnTap(s: TurnS): ActCue[] {
  s.assist = true
  if (s.phase === 'pick' && s.v === 'leak') { const worst = s.jobs.filter(j => isLeak(j) && free(s, j)).sort((a, b) => b.rate - a.rate)[0]; s.sel = worst ? s.jobs.indexOf(worst) : s.sel; if (!worst) return ['tick'] }
  return doNext(s)
}
function another(s: TurnS): ActCue[] { if (s.phase !== 'pick') return []; for (let k = 1; k <= s.jobs.length; k++) { const n = (s.sel + k) % s.jobs.length; if (free(s, s.jobs[n]!)) { s.sel = n; return ['tick'] } } return [] }

const straightN = (s: TurnS): number => s.jobs.filter(j => j.state === 'up' && Math.abs(j.tilt) <= TURN.straight).length
const upN = (s: TurnS): number => s.jobs.filter(j => j.state === 'up').length
export function turnStars(s: TurnS): Stars {
  const n: Stars = s.v === 'down' ? (s.load >= TURN.room ? (s.falls === 0 && s.slips <= 1 ? 3 : 2) : s.load ? 1 : 0)
    : s.v === 'up' ? (upN(s) >= 5 ? (straightN(s) >= 4 && s.falls === 0 ? 3 : 2) : upN(s) >= 3 ? 1 : 0)
      : s.out === 'dry' ? (s.falls === 0 && s.slips <= 1 ? 3 : 2) : s.out === 'hand' ? 2 : upN(s) >= 2 ? 1 : 0
  return capped(s, n)
}

/* ─── the bodies ─── */
const fwd = (f: number): {u: number; v: number} => ({u: -Math.sin(f), v: Math.cos(f)})
const LEFT = 1.05, RIGHT = -1.05
function faceOf(s: TurnS): number { const j = cur(s); switch (s.phase) {
  case 'walk': return j && standAt(j.id, 0).u < s.him.u ? 0.7 : -0.5
  case 'turn': return -0.28
  case 'carry': case 'fell': return j && SPOT[j.id].heavy && j.own ? 0 : s.v === 'up' ? RIGHT : LEFT
  case 'give': return s.v === 'down' || (j && !isLeak(j) && s.v === 'leak') ? LEFT : -0.1
  default: return s.i < 0 ? -0.35 : 0 } }
/** where the thing is while it is his */
function handAt(s: TurnS, j: Job): L3 {
  const q = SPOT[j.id], h = s.him, f = fwd(h.face), heavy = q.heavy && j.own
  if (s.phase === 'fell') return p3(h.u + f.u * 0.5, j.id === 'seat' ? 0.2 : 0.08, h.v + f.v * 0.5)
  if (heavy) return p3(h.u + 0.56, 0.92, h.v + 0.34)
  return p3(h.u + f.u * 0.4, 1.02, h.v + f.v * 0.4)
}
/** where his fist is: on the far end of the spanner (the engine puts the hollow of the hand there, human/arms.ts) */
export function fistAt(b: L3, ang: number, floor: boolean): L3 { const c = Math.cos(ang) * TURN.arm, q = Math.sin(ang) * TURN.arm; return floor ? p3(b.u + c, b.y + 0.05, b.v - q) : p3(b.u + c, b.y - q, b.v - 0.06) }
function heroNow(s: TurnS): ArenaActor {
  const h = s.him, j = cur(s), at = p3(h.u, 0, h.v), q = j ? SPOT[j.id] : null, pose: ArenaPose = {speed: h.speed, mood: 'neutral'}
  const both = (c: L3, half: number, f: number): ArenaPose => ({reachR: p3(c.u + Math.cos(f) * half, c.y, c.v + Math.sin(f) * half), reachL: p3(c.u - Math.cos(f) * half, c.y, c.v - Math.sin(f) * half), grip: 0.9})
  // (his shoulder goes round with the handle: an arm is not long enough to bring its far side round from where he stands)
  if (s.phase === 'turn' && j && q) { const b = q.bolts[s.b]!, knee = low(b.y), near = {u: h.u + TURN.arm * (0.5 + 0.66 * Math.cos(s.ang)), v: h.v + (knee ? 0.24 : 0.2)}; return {at: p3(near.u, 0, near.v), face: h.face, pose: {...pose, knees: knee, crouch: !knee && b.y < 1.02 ? 0.4 : 0, lean: knee ? 0.34 : 0.08, lookDown: knee ? 0.6 : b.y > 1.5 ? -0.15 : 0.3, effort: hardAt(s, j, j.turned[s.b]!) ? 0.75 : 0.25, grip: 1, mood: s.slipT > 0 ? 'surprised' : 'neutral', reachR: fistAt(b, s.ang, !!q.floor), reachL: q.floor ? p3(b.u - 0.24, b.y + 0.06, b.v + 0.1) : knee ? null /* on his knee, where a hand lies by itself */ : p3(b.u - 0.2, b.y + 0.09, b.v - 0.1)}} }
  if (s.phase === 'hold' && j) { const c = restAt(s, j), over = c.y > 1.5; return {at, face: 0, pose: {...pose, effort: s.ready >= 0 ? 0.7 : 0.5, crouch: over ? 0 : 0.35, lookDown: over ? -0.4 : 0.2, mood: s.ready >= 0 ? 'neutral' : 'worried', ...both(p3(h.u + 0.18, c.y - (over ? 0.06 : 0.02), c.v - 0.08), 0.17, 0)}} }
  if (s.phase === 'carry' && j && q) { const c = handAt(s, j), heavy = !!q.heavy && j.own; return {at, face: h.face, pose: {...pose, effort: heavy ? 0.7 : 0.2, lean: heavy ? 0.06 : 0, lookDown: 0.1, ...(heavy ? both(p3(h.u + 0.16, c.y, c.v), 0.16, 0) : both(c, Math.min(0.24, q.half), h.face))}} }
  if (s.phase === 'fell') return {at, face: h.face, pose: {...pose, crouch: 0.3 * clamp(s.pt / 0.4), lookDown: 0.7, mood: 'surprised'}}
  if (s.phase === 'give' && j) return {at, face: h.face, pose: {...pose, mood: s.v === 'up' && Math.abs(j.tilt) > TURN.straight ? 'worried' : 'smile', lookDown: 0.1, ...(s.v === 'up' || isLeak(j) ? {gesture: null} : {reachR: p3(h.u - 0.3, 1.08, h.v + 0.12)})}}
  if (s.phase === 'palm' && j && q) return {at, face: -0.2, pose: {...pose, effort: held(s) ? 0.8 : 0.2, mood: 'worried', lookDown: low(q.at.y) ? 0.5 : 0, knees: low(q.at.y), ...(held(s) ? {reachR: p3(q.at.u, q.at.y, q.at.v - 0.14), reachL: p3(q.at.u - 0.14, q.at.y + 0.04, q.at.v - 0.12), grip: 0.4} : {})}}
  // the wall is up: he steps from before it to beside it and turns round, so the last picture has it, whoever sat down, and his face (it had his back and nothing else, 26.12.2026)
  if (s.phase === 'end' && s.v === 'up' && (s.out === 'plank' || s.out === 'dad')) { const k = ease(s.pt / 0.9), t = ease((s.pt - 0.7) / 0.7); return {at: p3(lerp(at.u, 0.06, k), 0, lerp(at.v, 1.5, k)), face: lerp(lerp(h.face, -1.3, k), -2.85, t), pose: {speed: s.pt < 0.85 ? 1 : 0, mood: 'proud', celebrate: s.pt > 1.5}} }
  if (s.phase === 'end') return {at, face: s.v === 'down' ? (s.out === 'empty' ? 0.2 : LEFT) : s.out === 'hand' ? -0.2 : s.v === 'leak' ? /* from the pipe round to whoever looks: the last picture has his face in it */ lerp(-0.5, -2.7, ease((s.pt - 0.5) / 0.7)) : -0.5, pose: {speed: 0, mood: s.out === 'full' || s.out === 'dad' || s.out === 'plank' || s.out === 'dry' ? 'proud' : s.out === 'hand' ? 'laugh' : 'worried', lookDown: s.out === 'empty' || s.out === 'yard' ? 0.45 : 0, ...(s.out === 'hand' ? {reachR: p3(h.u + 0.34, 1.28, h.v + 0.44), grip: 0.4} : {}), celebrate: s.out === 'plank' && s.pt > 0.6}}
  return {at, face: h.face, pose: {...pose, mood: s.t - s.fellT < 1.6 ? 'surprised' : 'neutral'}}
}
function castNow(s: TurnS): (ArenaActor & {who: string})[] {
  const j = cur(s), q = j ? SPOT[j.id] : null, heard = s.t - s.fellT < 1.7, rang = s.t - s.bellT < 1.6, helps = s.phase === 'hold' || s.phase === 'carry' || (s.phase === 'turn' && !!j && j.k > 0 && j.plan.includes('hold')), heavy = !!q?.heavy && !!j?.own && helps, hang = q && s.phase === 'turn' ? q.at : j ? restAt(s, j) : p3(0, 0, 0), P = s.pal, home = Math.hypot(P.u - PAL.u, P.v - PAL.v) < 0.1, end = s.phase === 'end'
  const wants = home && !end && ((s.v === 'down' && s.phase === 'carry') || (s.v === 'leak' && j?.id === 'bucket' && s.phase === 'carry')), offers = home && s.v === 'up' && !end && (s.phase === 'pick' || s.phase === 'walk') && s.jobs.some(x => x.state === 'wait')
  const pal: ArenaPose = {speed: P.speed, mood: heard ? 'surprised' : s.out === 'empty' || s.out === 'floor' || s.out === 'yard' ? 'worried' : wants || s.phase === 'give' ? 'warm' : 'neutral', ...(heavy && !P.speed && s.phase !== 'carry' ? {effort: 0.6, crouch: hang.y > 1.5 || s.phase === 'turn' ? 0 : 0.35, reachR: p3(P.u - 0.02, hang.y - 0.03, hang.v - 0.08), reachL: p3(P.u - 0.34, hang.y - 0.03, hang.v - 0.08), grip: 0.9} : heavy && s.phase === 'carry' ? {effort: 0.6, reachR: p3(P.u + 0.02, 0.92, s.him.v + 0.34), reachL: p3(P.u - 0.3, 0.92, s.him.v + 0.34), grip: 0.9} : wants ? {reachR: p3(PAL.u + 0.4, 1.02, PAL.v - 0.2), reachL: p3(PAL.u + 0.42, 1.02, PAL.v + 0.14)} : offers ? {reachR: p3(PAL.u + 0.38, 1.04, PAL.v - 0.18), reachL: p3(PAL.u + 0.42, 1.04, PAL.v + 0.14), grip: 0.8} : {})}
  const out: (ArenaActor & {who: string})[] = [{who: 'mate', at: p3(P.u, 0, P.v), face: heavy && !P.speed ? 0 : P.speed && !home ? (heavy ? -1.4 : 1.4) : end ? (s.v === 'down' ? -2.4 : -1.2) : -1.75, pose: pal}]
  // he comes in beside him for the last picture (the one with the wall in it)
  if (end && (s.out === 'plank' || s.out === 'dad')) { const k = ease((s.pt - 0.2) / 0.9); Object.assign(out[0]!, {at: p3(lerp(P.u, -0.5, k), 0, lerp(P.v, 1.5, k)), face: lerp(-1.2, -3.3, ease((s.pt - 0.9) / 0.7)), pose: {speed: s.pt < 1.1 ? 1 : 0, mood: 'laugh'}}) }
  // the old man who has not left since yesterday: he looks at whatever is being taken, and he goes where the clock goes
  if (s.v !== 'up') { const took = s.jobs.some(x => x.id === 'clock' && x.state === 'away'), k = took ? clamp((s.pt - 0.2) / 2.2) : 0, gone = end && s.v === 'down' && took
    out.push({who: 'guard:1', at: gone ? p3(lerp(OLD.u, -0.1, k), 0, lerp(OLD.v, 0.5, k)) : p3(OLD.u, 0, OLD.v), face: gone && k < 1 ? 1.35 : end && s.v === 'down' && !took ? 0.9 : 1.15 + (rang ? -0.7 : 0), pose: {speed: gone && k < 1 ? 1 : 0, mood: rang || (s.v === 'leak' && end && s.out !== 'yard') ? 'smile' : heard ? 'surprised' : 'neutral', lean: 0.05, lookDown: end && !took ? -0.2 : 0}}) }
  if (s.v === 'up') { const sits = end && s.out === 'plank', seat = SPOT.seat.at; out.push({who: 'kid', at: sits ? p3(seat.u, 0, seat.v - 0.16) : p3(OLD.u, 0, OLD.v + 0.1), face: sits ? Math.PI : 1.25, pose: {speed: 0, sit: sits, mood: heard ? 'laugh' : s.t - s.darkT < 1.5 ? 'surprised' : 'smile', celebrate: end && s.out === 'dad'}})
    if (end && s.out === 'dad') { const k = clamp(s.pt / 1.3); out.push({who: 'dad', at: p3(lerp(2.1, seat.u, k), 0, lerp(0.7, seat.v - 0.16, k)), face: k < 1 ? 0.8 : Math.PI, pose: {speed: k < 1 ? 1 : 0, sit: k >= 1, mood: k < 1 ? 'neutral' : 'warm'}}) } }
  return out
}

/* ─── the lens ─── */
/** all of it at once: him on the left with his friend, everything that could be chosen on the right */
function CHOOSE(aspect: number): ArenaCam { const tall = aspect < 1; return {at: p3(0.72, 2.15, tall ? -4.7 : -3.3), look: p3(0.72, 1.12, TURN.wall), fov: tall ? 60 : 46, rate: 3.2} }
/** the way from one pair of hands to the other */
const ROAD = (aspect: number, far: boolean): ArenaCam => { const tall = aspect < 1, u = far ? 0.36 : 0.12; return {at: p3(u, 1.75, tall ? (far ? -5 : -4.3) : -2.9), look: p3(u, 0.98, 1.6), fov: tall ? 60 : 46, rate: 3.6} }
/** the bolt, his fist, and the light behind them */
export function closeOn(id: JobId, b: number, aspect: number): ArenaCam { const q = SPOT[id], x = q.bolts[b] ?? q.at, tall = aspect < 1, z = tall ? 1 : 0.8
  return q.floor ? {at: p3(x.u + 0.3, x.y + 0.86 * z, x.v - 0.44 * z), look: x, fov: 52, rate: 4.2} : {at: p3(x.u + 0.42, x.y + (low(x.y) ? 0.4 : id === 'panel' ? -0.12 : 0.16), x.v - 0.95 * z), look: {...x, u: x.u + 0.05}, fov: tall ? 53 : 44, rate: 4.2} }
function camNow(s: TurnS, aspect: number): ArenaCam {
  const j = cur(s), m = move(s), tall = aspect < 1
  if (s.phase === 'end') return s.v === 'down' ? {at: p3(1.5, 1.5, -3.6), look: p3(-0.5, 1.15, 1.2), fov: tall ? 58 : 44, rate: 2} : s.v === 'up' ? {at: p3(0.3, 1.45, -2.5), look: p3(0.75, 0.95, 2), fov: tall ? 58 : 44, rate: 2} : {at: p3(-0.6, 1.5, -2.6), look: p3(0.8, 0.95, 2), fov: tall ? 58 : 44, rate: 2}
  if (!j) return s.v === 'up' ? ROAD(aspect, true) : CHOOSE(aspect)
  // he is let walk there first: the lens goes in when he kneels to it
  if (s.phase === 'walk' && m === 'turn') { const to = standAt(j.id, 0), near = closeOn(j.id, 0, aspect); return Math.hypot(to.u - s.him.u, to.v - s.him.v) > 0.5 || [s.him, ...castNow(s).map(x => x.at)].some(b => Math.hypot(b.u - near.at.u, b.v - near.at.v) < 0.6) ? CHOOSE(aspect) : near }
  if (s.phase === 'turn') return closeOn(j.id, s.b, aspect)
  if ((s.phase === 'hold' || s.phase === 'walk') && m === 'hold' && s.v !== 'up') { const c = SPOT[j.id].at; return clearOf({at: p3(c.u + 0.1, 1.6, tall ? -1.6 : -0.8), look: p3(c.u, 1.12, c.v), fov: tall ? 60 : 48, rate: 3}, s) }
  if (s.phase === 'palm') { const c = SPOT[j.id].at; return {at: p3(c.u + 0.8, c.y + 0.35, c.v - 1.7), look: p3(c.u - 0.1, c.y + 0.05, c.v - 0.2), fov: tall ? 56 : 44, rate: 2.4} }
  if (s.phase === 'give' && (s.v === 'up' || isLeak(j))) { const c = SPOT[j.id].at; return {at: p3(c.u + 0.25, Math.max(1.2, c.y + 0.1), c.v - 2.3), look: p3(c.u, c.y + 0.05, c.v), fov: tall ? 58 : 44, rate: 3} }
  return clearOf(ROAD(aspect, s.v === 'up'), s)
}
/** the lens steps back from whoever walks through the place it stands in */
function clearOf(c: ArenaCam, s: TurnS): ArenaCam { let back = 0; for (const b of [s.him, ...castNow(s).map(x => x.at)]) if (Math.abs(b.u - c.at.u) < 0.8) back = Math.max(back, c.at.v - (b.v - 0.9)); return back > 0 ? {...c, at: {...c.at, v: c.at.v - back}} : c }

/* ─── the picture's own numbers ─── */
const lightOf = (s: TurnS): number => clamp(1 - s.t / s.limit)
const morningOf = (s: TurnS): number => (s.v === 'up' ? (s.phase === 'end' ? 1 : clamp(0.8 * Math.max(upN(s) / 5, s.t / s.limit))) : 0)
function sceneNow(s: TurnS): TurnScene {
  const j = cur(s), q = j ? SPOT[j.id] : null
  return {k: 'turn', v: s.v, phase: s.phase, light: lightOf(s), dark: s.t - s.darkT < TURN.dark && s.phase !== 'end', water: s.water,
    jobs: s.jobs.map((x, n) => { const p = SPOT[x.id], mine = x === j, offered = s.v === 'up' && x.state === 'wait' && (mine || (s.i < 0 && free(s, x))), hand = x.state === 'hand', placed = hand && s.phase === 'turn', c = placed || (hand && s.phase === 'give') ? p.at : hand ? handAt(s, x) : offered ? (p.heavy && x.own ? restAt(s, x) : p3(PAL.u + 0.44, 1.04, PAL.v)) : p.at
      return {id: x.id, own: x.own, state: offered ? 'hand' : x.state, at: {...c}, yaw: hand && !placed && !(p.heavy && x.own) ? s.him.face : 0, tilt: x.id === 'panel' ? (x.state === 'up' || (mine && x.k > 0) ? 0 : 0.3) : mine && hand ? (placed && x.turned[0] ? x.tilt : s.sway) : x.tilt, turned: [...x.turned], open: open(s, x) || (s.phase === 'palm' && mine) ? clamp((s.phase === 'palm' && mine ? (held(s) ? 0.25 : 1.6) : x.rate / 0.013), 0, 1.6) : 0,
        mark: s.phase !== 'pick' ? null : !free(s, x) ? (s.v === 'down' && x.state === 'on' ? 'full' : null) : n === s.sel ? 'sel' : 'free'} }),
    bolt: j && q && s.phase === 'turn' ? {at: {...q.bolts[s.b]!}, floor: !!q.floor, ang: s.ang, done: j.turned[s.b]!, hard: hardAt(s, j, j.turned[s.b]!), slip: s.slipT, way: way(s), on: !!s.finger || s.easy} : null,
    swing: Math.max(0, 1 - (s.t - s.bellT) / 2.2), under: s.underT > 0 ? clamp((s.t - s.underT) / 0.5) : 0, palm: s.phase === 'palm' ? clamp(s.held / TURN.press) : null, morning: morningOf(s), crowd: s.phase === 'end' && s.v === 'up' && s.out !== 'floor'}
}
function goalKey(s: TurnS): string { switch (s.phase) { case 'end': return 'done'; case 'palm': return 'palm'; case 'fell': return 'fell'; case 'hold': return s.ready >= 0 ? 'lift' : 'wait'; default: break }
  const m = s.phase === 'pick' ? null : move(s); return m === 'turn' ? (s.v === 'down' ? 'loosen' : 'tighten') : m === 'hold' ? 'wait' : m === 'carry' ? (s.v === 'down' ? 'carry' : s.v === 'up' ? 'set' : 'bucket') : s.v === 'down' ? 'pick' : s.v === 'up' ? 'offer' : 'drip' }
function sayNow(s: TurnS): {key: string; who: string} | null {
  const L = (key: string, who = 'mate') => ({key: `story.act3d.turn.say.${key}`, who}), j = cur(s)
  if (s.phase === 'end') { if (s.pt < 0.5 || !s.out) return null; const took = s.jobs.some(x => x.id === 'clock' && x.state === 'away'); return s.out === 'full' ? L(took ? 'end.clock' : 'end.full', 'guard:1') : L(`end.${s.out}`, s.out === 'dad' ? 'dad' : s.out === 'plank' ? 'kid' : s.out === 'dry' ? 'guard:1' : 'mate') }
  if (s.t - s.fellT < 2.2 && s.fellT > 0) return s.v === 'up' ? L('fell.up', 'kid') : L('fell')
  if (s.phase === 'palm') return L('sheared')
  if (s.t - s.darkT < 2.4 && s.darkT > 0) return L('dark')
  if (s.phase === 'hold') return L(s.ready >= 0 ? 'ready' : 'wait')
  if (s.t < 3.2) return L(`start.${s.v}`)
  if (s.v === 'down' && s.phase === 'pick' && s.carried > 0 && s.jobs.some(x => x.id === 'clock' && free(s, x))) return L('ask', 'guard:1')
  if (s.v === 'down' && s.warned && s.t < s.limit * 0.72 + 2.6) return L('dusk')
  if (!j) return s.v === 'up' ? L(s.jobs.find(x => x.state === 'wait')?.own === false ? `made.${s.jobs.find(x => x.state === 'wait')!.id}` : 'home') : s.v === 'leak' && s.water > 0.5 ? L('high') : null
  if (s.phase === 'give') return s.v === 'down' ? L(j.id === 'board' ? 'under' : 'got') : s.v === 'up' ? L(Math.abs(j.tilt) > TURN.straight ? 'crooked' : 'straight') : isLeak(j) ? null : L('bucket')
  // whose it was, by whoever remembers it; then only his own hands
  if (s.v === 'down' && s.phase === 'walk') return L(`whose.${j.id}`, j.id === 'clock' ? 'guard:1' : 'mate')
  if (s.v === 'up' && s.phase === 'carry' && !j.own) return L(`made.${j.id}`)
  return null
}
/** one line, and only until he has done it once */
function cueNow(s: TurnS, L: (key: string, vars?: Record<string, string>) => string): {line: string; hot?: boolean; value?: number} {
  const j = cur(s), line = (k: string, hot = false, value?: number) => ({line: L('turn-' + k), hot, ...(value === undefined ? {} : {value})}), quiet = {line: ''}
  switch (s.phase) {
    case 'pick': return s.carried + upN(s) > 0 ? quiet : line(s.v === 'up' ? 'offer' : 'pick')
    case 'walk': case 'turn': { if (!j || move(s) !== 'turn') return quiet; const still = s.v === 'up' && s.b === 0 && !j.turned[0] && Math.abs(s.sway) > TURN.straight; return still ? line('still') : s.turns > 1 && s.pt < 5 ? quiet : line(s.v === 'down' ? 'loosen' : 'tighten') }
    case 'hold': return s.ready >= 0 ? line('lift', true) : line('wait')
    case 'carry': return s.carried + upN(s) > 0 && s.slack === 0 ? quiet : line(s.v === 'up' ? 'set' : 'carry', s.slack > 0)
    case 'fell': return line('fell', true)
    case 'palm': return line('palm', !held(s), clamp(s.held / TURN.press))
    default: return quiet
  }
}

export const TURN_PLUG = plug<TurnS>({
  id: TURN_ID, kind: 'turn', home: 'ground', family: 'hands', calm: true, track: 'maps-of-copper-and-clay', demo: 0.5,
  controls: [{id: 'next', label: 'story.act3d.turn.ctl.next', keys: ['ArrowRight', 'ArrowLeft', 'd', 'a']}, {id: 'do', label: 'story.act3d.turn.ctl.do', keys: [' ', 'Enter']}],
  shows: (s, id) => (id === 'next' ? s.phase === 'pick' && s.jobs.filter(j => free(s, j)).length > 1 : s.phase !== 'end'),
  press: (s, id, on) => (!on || s.done ? [] : id === 'next' ? another(s) : id === 'do' ? doNext(s) : []),
  value: (s, id) => (id === 'do' && s.phase === 'turn' ? cur(s)?.turned[s.b] ?? null : id === 'do' && s.phase === 'palm' ? clamp(s.held / TURN.press) : null),
  // a call, the pause: what he held is held for him until he touches it again
  cancel: s => { s.finger = null; s.head = null; s.mark = null; s.easy = true; s.slack = s.phase === 'palm' ? 1.3 : 0; if (s.go) s.go.want = s.go.k },
  cue: cueNow, count: s => (s.v === 'down' ? {n: s.load, of: TURN.room} : s.v === 'up' ? {n: upN(s), of: 5} : {n: upN(s), of: 4}),
  stat: s => (s.v === 'down' ? {key: 'story.act3d.stat.turn', vars: {n: String(s.load)}} : s.v === 'up' ? {key: 'story.act3d.stat.turn.up', vars: {n: String(straightN(s))}} : {key: 'story.act3d.stat.turn.leak', vars: {n: String(Math.round(s.high * 42))}}),
  none: s => s.out === 'empty' || (s.out === 'floor' && upN(s) < 3) || (s.out === 'yard' && upN(s) < 2),
  entry: s => (s.v === 'up' ? [
    // the wall with nothing on it; the pile that came out of the van; his eye along the line
    {s: 1.8, a: {at: p3(2.3, 0.5, -1.6), look: p3(0.7, 1.3, 2.5), fov: 48}, b: {at: p3(1.9, 0.75, -1.2), look: p3(0.7, 1.35, 2.5), fov: 46}, cue: 'click'},
    {s: 1.8, a: {at: p3(-0.35, 1.2, -1.2), look: p3(-1.1, 0.75, 1.5), fov: 44}, b: {at: p3(-0.55, 1.15, -0.7), look: p3(-1.05, 0.9, 1.4), fov: 40}, cue: 'page'},
    {s: 1.8, a: {at: p3(1.3, 1.5, 2), look: p3(0, 1.45, 0), fov: 40}, b: {at: p3(1.05, 1.55, 1.75), look: p3(0, 1.5, 0), fov: 34}, cue: 'tick'}]
  : s.v === 'leak' ? [
    // from the water up; his face, looking for it; and there it is, all of it
    {s: 1.8, a: {at: p3(1.7, 0.26, -1.3), look: p3(0.6, 0.5, 2.4), fov: 50}, b: {at: p3(1.4, 0.4, -0.7), look: p3(0.6, 0.9, 2.4), fov: 46}, cue: 'bounce'},
    {s: 1.8, a: {at: p3(0.75, 1.55, 1.9), look: p3(0, 1.5, 0), fov: 38}, b: {at: p3(0.55, 1.6, 1.65), look: p3(0, 1.55, 0), fov: 34}, cue: 'heart'},
    {s: 1.8, a: {at: p3(0.1, 1.3, -0.6), look: p3(0.1, 1.6, 2.4), fov: 42}, b: {at: p3(1.5, 1.2, -0.8), look: p3(1.4, 1.2, 2.4), fov: 46}, cue: 'gauge-down'}]
  : [
    // the whole old end with the light going off it; the van with its mouth open; the rust
    {s: 1.9, a: {at: p3(-2.6, 0.7, -5.2), look: p3(1, 2.4, 6), fov: 54}, b: {at: p3(-1.9, 1.5, -5.8), look: p3(0.8, 2.6, 6), fov: 56}, cue: 'crowd-hush'},
    {s: 1.8, a: {at: p3(0.9, 1.1, -2.2), look: p3(-1.7, 0.95, 0.9), fov: 46}, b: {at: p3(0.6, 1.2, -1.7), look: p3(-1.6, 1, 0.9), fov: 42}, cue: 'door'},
    {s: 1.8, a: {at: p3(1.1, 1.05, 0.9), look: p3(0.36, 0.95, 2.36), fov: 34}, b: {at: p3(0.55, 1.6, 1.3), look: p3(0, 1.72, 2.42), fov: 36}, cue: 'gear-slow'}]),
  exit: (s, hero, good) => (s.v === 'up' ? (good
    // whoever sat down, from the height of whoever sits; and then the whole wall they made
    ? [{s: 9, /* one picture: he steps out of the lens, and behind him somebody sits on what they put up */ a: {at: p3(0.3, 1.4, -3.3), look: p3(0.24, 0.95, 1.8), fov: 54}, b: {at: p3(0.26, 1.45, -3.7), look: p3(0.24, 0.95, 1.8), fov: 54}}]
    : [{s: 8, a: {at: p3(1.9, 0.6, -1.4), look: p3(0.2, 1.1, 2.3), fov: 48}, b: {at: p3(2.4, 0.9, -2.6), look: p3(0.3, 1.2, 2.3), fov: 52}}])
  : s.v === 'leak' ? (good
    ? [{s: 8, a: {at: p3(hero.u - 0.36, 1.34, hero.v - 3.35), look: p3(hero.u - 0.66, 1.05, hero.v + 0.5), fov: 56}, b: {at: p3(hero.u - 0.4, 1.3, hero.v - 3.5), look: p3(hero.u - 0.64, 1.05, hero.v + 0.5), fov: 56}}]
    // the water won, and he is the one who stands in it: the picture was a wet wall and a sleeve (review, 26.12.2026)
    : [{s: 8, a: {at: p3(hero.u - 0.3, 1.5, hero.v - 3.1), look: p3(hero.u - 0.45, 0.9, hero.v + 0.5), fov: 56}, b: {at: p3(hero.u - 0.36, 1.75, hero.v - 3.9), look: p3(hero.u - 0.45, 0.8, hero.v + 0.5), fov: 56}}])
  : good
    // the two of them over what they took, and then away until the wall they took it from is in it (a chair without anybody was the picture, 25.12.2026)
    ? [{s: 8, a: {at: p3(-2.0, 1.5, -2.4), look: p3(-0.45, 1.05, 0.95), fov: 48}, b: {at: p3(-1.9, 1.75, -3.8), look: p3(-0.42, 1.1, 1.3), fov: 50}}]
    : [{s: 8, a: {at: p3(-1.3, 1.6, -1.8), look: p3(0.9, 1.2, 2.5), fov: 46}, b: {at: p3(-2.2, 2.2, -4.4), look: p3(0.9, 1.4, 3), fov: 50}}]),
  air: (s, phase) => (s.v === 'down' ? (phase === 'result' ? {name: 'crowd-real-after', level: 0.12} : {name: 'amb-park', level: 0.16}) : s.v === 'up' ? (phase === 'result' && s.out !== 'floor' ? {name: 'crowd-real-murmur', level: 0.22} : null) : phase === 'result' && s.out !== 'yard' ? {name: 'crowd-real-murmur', level: 0.18} : null),
  mouth: who => (who === 'kid' ? 1.4 : who === 'dad' ? 1.6 : 1.95),
  guide: ['Turn', 'Circle the bolt till it gives. Finger still down, carry it.', 'Slow where it is rusty, quick once it is free. What you let go of falls, and everybody hears. The heavy one waits for more hands. A tap is a quarter turn.'],
  words: {
  'story.act.turn-and-take.title': 'Take it with you', 'story.act.turn-and-take.title.up': 'The night before', 'story.act.turn-and-take.title.leak': 'Water coming in', 'story.act.turn-and-take.cut.1': 'The old place, one last time',
  'story.act.turn-and-take.cut.2': 'The van takes three', 'story.act.turn-and-take.cut.3': '“Whose comes first?”', 'story.act.turn-and-take.cut.1.up': 'Tomorrow we open', 'story.act.turn-and-take.cut.2.up': 'This is what we saved',
  'story.act.turn-and-take.cut.3.up': '“Is it straight?”', 'story.act.turn-and-take.cut.1.leak': 'A pipe went. Match tonight', 'story.act.turn-and-take.cut.2.leak': '“Where’s it coming from?”', 'story.act.turn-and-take.cut.3.leak': '“Everywhere.”',
  'story.act.turn-and-take.story.full': 'The van is full and the light is gone. What stayed on the wall stays there.', 'story.act.turn-and-take.story.some': 'It got dark before the van was full. You took what you could carry.',
  'story.act.turn-and-take.story.empty': 'The van went home empty. Nobody said a word on the way.', 'story.act.turn-and-take.story.dad': 'Dad pushed the old seat with one hand. It held. Then he sat down.',
  'story.act.turn-and-take.story.plank': 'A plank on two tins, and the small one got there first. Best seat in the place.', 'story.act.turn-and-take.story.floor': 'Morning got there first. You opened with half a wall, sitting on the floor.',
  'story.act.turn-and-take.story.dry': 'The floor is wet, the pipe is not. They play here tonight.', 'story.act.turn-and-take.story.hand': 'The bolt was gone, so it was your hand. You heard the whole match from there.',
  'story.act.turn-and-take.story.yard': 'Too much water. The match moved to the yard, under the lights of the cars.', 'story.act3d.do.turn-and-take': 'Save three before dark', 'story.act3d.do.turn-and-take.up': 'Put the place together',
  'story.act3d.do.turn-and-take.leak': 'Stop the water by hand', 'story.act3d.how.turn': 'Circle the bolt. Then carry, finger still down', 'story.act3d.tap.turn': 'A quarter turn', 'story.act3d.stat.turn': '{n} of 3 in the van',
  'story.act3d.stat.turn.up': '{n} of 5 hang straight', 'story.act3d.stat.turn.leak': 'Water up to {n} cm', 'story.act3d.turn.goal.pick': 'Choose what to save', 'story.act3d.turn.goal.offer': 'Take it from him', 'story.act3d.turn.goal.drip': 'Get to a leak',
  'story.act3d.turn.goal.loosen': 'Loosen the bolt', 'story.act3d.turn.goal.tighten': 'Tighten the bolt', 'story.act3d.turn.goal.wait': 'Hold it till he comes', 'story.act3d.turn.goal.lift': 'Up, together', 'story.act3d.turn.goal.carry': 'Take it to the van',
  'story.act3d.turn.goal.set': 'Take it to its place', 'story.act3d.turn.goal.bucket': 'Pass him the bucket', 'story.act3d.turn.goal.fell': 'Pick it up', 'story.act3d.turn.goal.palm': 'Hand on the pipe. Stay', 'story.act3d.turn.goal.done': 'That’s it',
  'story.act3d.turn.hint': 'Slow on the rust. Lift your finger and it falls.', 'story.act3d.turn.ctl.next': 'Another one', 'story.act3d.turn.ctl.do': 'Do it', 'story.act3d.turn.say.start.down': '“Three. The van won’t take more.”',
  'story.act3d.turn.say.start.up': '“This one first.”', 'story.act3d.turn.say.start.leak': '“Shut one and the next one wakes up.”', 'story.act3d.turn.say.whose.seat': '“Your dad’s seat. Everybody knows.”',
  'story.act3d.turn.say.whose.clock': '“Ten minutes slow. Don’t you dare fix it.”', 'story.act3d.turn.say.whose.bell': '“She rang it for every goal. Even theirs.”', 'story.act3d.turn.say.whose.rail': '“We all leaned on that one. It’s heavy.”',
  'story.act3d.turn.say.whose.board': '“The step you always tripped on.”', 'story.act3d.turn.say.made.seat': '“A plank and two tins. It’s a seat.”', 'story.act3d.turn.say.made.clock': '“A pot lid. Right twice a day.”',
  'story.act3d.turn.say.made.bell': '“Mum’s pot. She knows. Nearly.”', 'story.act3d.turn.say.made.rail': '“A broomstick. Don’t lean on it.”', 'story.act3d.turn.say.made.board': '“Half a door. Now it’s a step.”',
  'story.act3d.turn.say.home': '“Back where it was.”', 'story.act3d.turn.say.got': '“Got it.”', 'story.act3d.turn.say.under': '“Something was under it. With a rubber band.”', 'story.act3d.turn.say.ask': '“I go where the clock goes.”',
  'story.act3d.turn.say.fell': '“The whole street heard that.”', 'story.act3d.turn.say.fell.up': '“Again!”', 'story.act3d.turn.say.wait': '“Not alone. I’m coming.”', 'story.act3d.turn.say.ready': '“On three.”',
  'story.act3d.turn.say.stiff': '“That bolt was here before us.”', 'story.act3d.turn.say.dusk': '“Last one. I can hardly see you.”', 'story.act3d.turn.say.crooked': '“Crooked. It was always crooked.”',
  'story.act3d.turn.say.straight': '“Straight. Who taught you?”', 'story.act3d.turn.say.dark': '“Nobody move.”', 'story.act3d.turn.say.bucket': '“Give it here. Go back.”', 'story.act3d.turn.say.high': '“It’s over my shoes.”',
  'story.act3d.turn.say.sheared': '“The thread’s gone. Use your hand.”', 'story.act3d.turn.say.end.full': '“Go. I’ll stay with it a bit.”', 'story.act3d.turn.say.end.clock': '“Come on. We’re late, me and the clock.”',
  'story.act3d.turn.say.end.some': '“It’s something.”', 'story.act3d.turn.say.end.empty': '“Say something.”', 'story.act3d.turn.say.end.dad': '“We’ll see if it holds.”', 'story.act3d.turn.say.end.plank': '“I’m first!”',
  'story.act3d.turn.say.end.floor': '“We’ll finish it after.”', 'story.act3d.turn.say.end.dry': '“It’ll dry by kick-off. Nearly.”', 'story.act3d.turn.say.end.hand': '“I’ll shout you the score.”', 'story.act3d.turn.say.end.yard': '“Bring the cars round.”',
  'story.act3d.turn.call.slip': 'It slipped', 'story.act3d.turn.call.free': 'It gives', 'story.act3d.turn.call.off': 'It’s out', 'story.act3d.turn.call.tight': 'Tight', 'story.act3d.turn.call.drop': 'Clang', 'story.act3d.turn.call.wrong': 'The other way',
  'story.act3d.turn.call.under': 'Something under it', 'story.act3d.turn.call.woke': 'Another one', 'story.act3d.turn.call.dark': 'The lights went', 'story.act3d.turn.call.bell': 'It still rings', 'story.act3d.turn.call.gone': 'It broke off',
  'story.act3d.turn.call.full': 'That’s three', 'story.act3d.turn.call.together': 'Together', 'story.act3d.turn.call.dry': 'It stopped', 'story.act3d.turn.call.straight': 'Straight', 'story.act3d.turn.call.crooked': 'Crooked',
  'story.act3d.turn.call.night': 'It’s dark', 'story.act3d.turn.call.open': 'We’re open', 'story.act.cue.turn-pick': 'Touch the one you want', 'story.act.cue.turn-offer': 'Touch it and drag it right', 'story.act.cue.turn-loosen': 'Circle to the left, slowly',
  'story.act.cue.turn-tighten': 'Circle to the right', 'story.act.cue.turn-carry': 'Finger down. Drag it left', 'story.act.cue.turn-set': 'Finger down. Drag it right', 'story.act.cue.turn-wait': 'Keep holding. He’s coming', 'story.act.cue.turn-lift': 'Now, up',
  'story.act.cue.turn-still': 'Let it hang still first', 'story.act.cue.turn-palm': 'Press and stay', 'story.act.cue.turn-fell': 'Touch it. Pick it up',  },
  def: {
    kind: 'turn', start: turnStart, step: turnStep, input: turnInput, tap: turnTap, stars: turnStars,
    // the first one is how it ended (the story's own line); after it, in the old place, one for each thing he took
    result: s => resultOf(turnStars(s), {[`script:${TURN_ID}:${s.v}`]: s.out ?? 'none', ...(s.v === 'down' ? {...Object.fromEntries(s.jobs.filter(j => j.state === 'away').map(j => [thingFlag(j.id as ThingId), true])), ...(s.jobs.some(j => j.id === 'clock' && j.state === 'away') ? {[`script:${TURN_ID}:old-man`]: true} : {})} : s.v === 'up' ? {[`script:${TURN_ID}:straight`]: straightN(s), [`script:${TURN_ID}:made`]: s.jobs.filter(j => !j.own && j.state === 'up').length} : {[`script:${TURN_ID}:shut`]: upN(s)}), [`script:${TURN_ID}:dropped`]: s.falls}),
    words: s => ({goal: `story.act3d.turn.goal.${goalKey(s)}`, hint: 'story.act3d.turn.hint'}), say: sayNow,
    meter: s => clamp(s.v === 'down' ? s.load / TURN.room : upN(s) / (s.v === 'up' ? 5 : 4)), plane: s => (s.phase === 'pick' ? {n: p3(0, 0, 1), d: TURN.wall} : null), score: s => (s.v === 'down' ? s.load : upN(s)),
    scene: sceneNow, hero: heroNow, cast: castNow, cam: camNow,
    // the last hour of a day, the last hour of a night, a grey afternoon
    clock: s => (s.v === 'down' ? 17 * 60 + 12 + 92 * (1 - lightOf(s)) : s.v === 'up' ? 5 * 60 + 75 * morningOf(s) : 17 * 60 + 55),
  },
})
