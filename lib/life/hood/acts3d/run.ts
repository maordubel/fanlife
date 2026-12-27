/**
 * LIFE · the acts in the street — THE RUN (last-bus, four-journeys; the side round "Last Bus" lives here since mini-games
 * wave 1): the bus is at the stop up the road and its doors are open. HOLD to sprint and it costs him breath; let go and
 * he gets it back at a jog; empty, he has to walk it off. A quick tap is one stride. Swipe left or right to change lane
 * round the bins and the prams, swipe up to hop a low one. The alleys (the chalk arrows) are a quicker line.
 *
 * He does not run alone: a friend is on his heels and gets a stitch half way. Go on and you have a seat; go back for him
 * and you run it out together, his arm over your shoulder, slower and with your breath back. Neither is the wrong one.
 * The doors shut on their time, and there are three ways it ends: early, banging on the door, or another way there.
 *
 * Two of them have no bus. `street`: race you to the corner, a chalk line across the road, and nothing waits at the end but
 * him; he may still pull up with a stitch, and a race left for a friend is remembered as such. `leave`: he runs because he
 * wants to be gone, alone; half way somebody behind him cries out, and from there the road is empty and there is no sound. No button
 * and no line says so: the first tap after it turns him round, or the swipe down that fetched a friend. Not hearing it is an
 * answer too, and neither end has a mark out of three.
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type RunScene, type Stars} from './types'

export type Obstacle = {v: number; lane: number; kind: 'bin' | 'bench' | 'pram'; hit: boolean}
/** what is at the end of the road: a bus and its time, a chalk line and a friend, or nothing (he is leaving) */
export type RunWay = 'bus' | 'street' | 'leave'
export type RunS = Act3dState & {kind: 'run'; way: RunWay
  v: number; speed: number; lane: number; u: number; hop: number; taps: number[]; stumble: number
  obstacles: Obstacle[]; alleys: {v0: number; v1: number; lane: number}[]; inAlley: boolean; usedAlley: number
  /** what he has left to sprint with (0..1), and whether he ran it dry and is walking it off */
  breath: number; held: boolean; winded: boolean; downT: number
  /** the friend behind him: running, stopped with a stitch, fetched (they run together) or left to come on his own */
  pal: {v: number; u: number; state: 'run' | 'stitch' | 'with' | 'left'; at: number; fetch: boolean}
  /** who crossed the chalk line first (`street`), or how leaving ended (`leave`) */
  end: 'first' | 'together' | 'second' | 'gone' | 'back' | null; palIn: boolean
  bark: {key: string; at: number} | null; call: ActCall | null
  depart: number; busV: number; made: 'early' | 'door' | null; swipe: {p: {x: number; y: number}; t: number; moved?: boolean} | null; next: () => number}
/** metres and seconds. `stop`: where the bus waits; `depart`: when its doors close; `catch`: how fast it may be going and still stop for a bang on the door */
export const RUN = {stop: 70, lanes: [-1.5, 0, 1.5] as const, jog: 3, max: 6.8, tapAdd: 0.62, decay: 1.5, depart: 18.5, catch: 3.2, busAcc: 0.85, hopS: 0.55, limitS: 34, burn: 0.15, rest: 0.1, tapBurn: 0.02, wind: 0.32, hold: 0.16,
  /** the friend: how fast he keeps up, where the stitch gets him, how long he is in reach, and the pace of the two together */
  pal: {pace: 4.6, stitch: 24, call: 6, pair: 5.4, near: 0.9}, alleyBoost: 1.4, obstacleEvery: 7.5, busLen: 10, busU: 3.6,
  /** the race: his pace and how the two pull at each other; `cry`: where he hears it */ race: {pace: 5.0, pull: 0.22}, cry: 34} as const

export function runStart(o: {seed: number; level: number; act: RunS['act']; v?: string}): RunS {
  const way: RunWay = o.v === 'street' || o.v === 'leave' ? o.v : 'bus'
  const r = seeded(o.seed), obstacles: Obstacle[] = []
  // a thing on the pavement every few metres, never two lanes shut at once, never in an alley while it is open
  for (let v = 9; v < RUN.stop - 6; v += RUN.obstacleEvery * (0.75 + r() * 0.5)) {
    const lane = Math.floor(r() * 3) % 3, kind = (['bin', 'bench', 'pram'] as const)[Math.floor(r() * 3) % 3]!
    obstacles.push({v, lane, kind, hit: false})
    if (o.level >= 1 && r() < 0.45) obstacles.push({v: v + 0.2, lane: (lane + 1 + Math.floor(r() * 2)) % 3, kind: 'bin', hit: false})
  }
  // two alleys: a quicker line on the outside lane for a stretch (no obstacles in it)
  const alleys = [{v0: 16, v1: 30, lane: 0}, {v0: 40, v1: 54, lane: 2}]
  // (leaving: from the cry on there is nothing on the road but him)
  if (way === 'leave') alleys.pop()
  const clear = obstacles.filter(ob => (way !== 'leave' || ob.v < RUN.cry - 6) && !alleys.some(a => ob.lane === a.lane && ob.v > a.v0 - 1 && ob.v < a.v1 + 1))
  // the friend: on his heels to a bus, beside him on the line in a race (and he does not always get his stitch), not there when he leaves alone
  const pal: RunS['pal'] = way === 'street' ? {v: 0.12, u: 0.72, state: 'run', at: r() < 0.6 ? 38 + 8 * r() : 1e9, fetch: false} : {v: -1.2, u: -1.25, state: way === 'leave' ? 'left' : 'run', at: 0, fetch: false}
  return {act: o.act, kind: 'run', way, end: null, palIn: false, t: 0, done: false, lv: o.level, limit: RUN.limitS, assist: false, fx: [], seed: o.seed,
    v: 0, speed: RUN.jog, lane: 1, u: 0, hop: 0, taps: [], stumble: 0, obstacles: clear, alleys, inAlley: false, usedAlley: 0,
    breath: 1, held: false, winded: false, downT: 0, pal, bark: null, call: null,
    depart: way === 'bus' ? RUN.depart - 1.2 * o.level : 1e9, busV: RUN.stop, made: null, swipe: null, next: r}
}

/** how far the bus has gone since its doors shut (it pulls away slowly, then goes) */
export const busMoved = (s: Pick<RunS, 't' | 'depart'>): number => { const k = Math.max(0, s.t - s.depart); return 0.5 * RUN.busAcc * k * k }
export const busSpeed = (s: Pick<RunS, 't' | 'depart'>): number => RUN.busAcc * Math.max(0, s.t - s.depart)
/** the open alley at his metre (on its lane), or null */
export const alleyAt = (s: Pick<RunS, 'alleys'>, v: number): RunS['alleys'][number] | null => s.alleys.find(a => v >= a.v0 && v <= a.v1) ?? null

export function runStep(s: RunS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []
  s.t += dt
  const pal = s.pal
  // going back for him: the road the other way, and nothing on it (he has just run it)
  if (pal.fetch && pal.state === 'stitch') {
    s.speed = Math.min(RUN.max * 0.85, s.speed + 9 * dt); s.lane = 1; s.u += (0 - s.u) * Math.min(1, dt * 6)
    s.v = Math.max(pal.v + RUN.pal.near * 0.6, s.v - s.speed * dt); s.breath = Math.min(1, s.breath + RUN.rest * dt)
    if (s.v <= pal.v + RUN.pal.near) { pal.state = 'with'; pal.fetch = false; s.breath = Math.max(s.breath, 0.75); s.winded = false; s.speed = RUN.jog; say(s, 'with'); call(s, 'with', true); burst(s, 'spark', {u: s.u, y: 1.2, v: s.v}, 10); ev.push('clap') }
    return ev.concat(palStep(s, dt), endStep(s))
  }
  if (s.end === 'back') return backStep(s, dt)
  // pace: hold to sprint and it burns breath; a tap is one stride; let go and he jogs it back (the tap way runs for him)
  const pressing = s.held || (!!s.swipe && s.t - s.downT > RUN.hold)
  const top = pal.state === 'with' ? RUN.pal.pair : RUN.max
  if (s.breath <= 0 && !s.winded) { s.winded = true; if (s.way !== 'leave') say(s, 'breath'); ev.push('gauge-down') }
  if (s.winded && s.breath >= RUN.wind) s.winded = false
  if (s.assist) { s.speed = top * 0.86 }
  else if (pressing && !s.winded) { s.speed = Math.min(top, s.speed + 8 * dt); s.breath = Math.max(0, s.breath - RUN.burn * (pal.state === 'with' ? 0.7 : 1) * dt) }
  else { const floor = s.winded ? RUN.jog * 0.75 : RUN.jog; s.speed = Math.max(floor, s.speed - (s.winded ? 6 : RUN.decay) * dt); if (s.speed <= RUN.jog + 0.4) s.breath = Math.min(1, s.breath + RUN.rest * dt) }
  s.stumble = Math.max(0, s.stumble - dt)
  const al = alleyAt(s, s.v), boost = al && al.lane === s.lane ? RUN.alleyBoost : 1
  if (boost > 1 && !s.inAlley) { s.inAlley = true; s.usedAlley++; call(s, 'alley', true); ev.push('reveal') }
  if (boost === 1) s.inAlley = false
  // the tap way steers round what is in front by itself
  if (s.assist) { const ahead = s.obstacles.find(o => !o.hit && o.v > s.v && o.v - s.v < 3.5 && o.lane === s.lane); if (ahead) s.lane = [0, 1, 2].find(l => !s.obstacles.some(o => !o.hit && o.lane === l && Math.abs(o.v - ahead.v) < 1.2))! ?? s.lane; const a2 = alleyAt(s, s.v + 2); if (a2) s.lane = a2.lane }
  const pace = s.speed * boost * (s.stumble > 0 ? 0.35 : 1)
  s.v += pace * dt
  s.u += (RUN.lanes[s.lane]! - s.u) * Math.min(1, dt * 10)
  s.hop = Math.max(0, s.hop - dt)
  // what is in his lane: a hop clears a bin; anything else, or a bin not hopped, trips him
  for (const o of s.obstacles) {
    if (o.hit || Math.abs(o.v - s.v) > 0.45 || Math.abs(RUN.lanes[o.lane]! - s.u) > 0.75) continue
    if (o.kind === 'bin' && s.hop > 0) continue
    o.hit = true; call(s, 'trip'); s.stumble = 0.7; s.speed = RUN.jog; burst(s, 'dust', {u: RUN.lanes[o.lane]!, y: 0.3, v: o.v}, 12); ev.push('bounce')
  }
  return ev.concat(palStep(s, dt), endStep(s))
}

const call = (s: RunS, key: string, good = false): void => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const say = (s: RunS, key: string): void => { s.bark = {key: `story.act3d.run.say.${key}`, at: s.t} }
/** the friend on his heels: he keeps up until the stitch, waits for a word, then comes on his own way or beside him */
function palStep(s: RunS, dt: number): ActCue[] {
  const p = s.pal
  if (s.way === 'leave') return []
  // beside him on the side he is on already: he never runs through him, unless the kerb leaves no room there
  const sd = s.u > 0.6 ? -1 : s.u < -0.6 ? 1 : p.u < s.u ? -1 : 1, side = s.u + 1.15 * sd
  if (p.state === 'run' && s.way === 'street') {
    // he races: quicker when he is behind, laughing over his shoulder when he is in front
    if (!s.palIn) { p.v += Math.max(3.4, RUN.race.pace + 0.3 * s.lv + Math.max(-1.1, Math.min(1.1, (s.v - p.v) * RUN.race.pull)) + 0.35 * Math.sin(s.t * 0.9 + s.seed)) * dt; p.u += (side - p.u) * Math.min(1, dt * 3) }
    if (!s.palIn && p.v >= RUN.stop) { s.palIn = true; if (!s.end) say(s, 'won'); return ['step'] }
    if (p.v >= p.at) { p.state = 'stitch'; p.at = s.t; say(s, 'stitch'); return ['step'] }
  } else if (p.state === 'run') {
    p.v = Math.min(s.v - 1.3, p.v + Math.min(RUN.pal.pace, s.speed + 0.4) * dt); p.u += (side - p.u) * Math.min(1, dt * 4)
    if (p.v >= RUN.pal.stitch || (s.v > RUN.pal.stitch + 6 && s.v < RUN.stop - 14)) { p.state = 'stitch'; p.at = s.t; say(s, 'stitch'); return ['step'] }
  } else if (p.state === 'stitch') {
    // the tap way goes back for him: nobody is left behind by a button that plays for you
    if (s.assist && !p.fetch && s.t - p.at > 0.6) p.fetch = true
    if (!p.fetch && s.t - p.at > RUN.pal.call) { p.state = 'left'; say(s, 'on') }
  } else if (p.state === 'with') { p.v = s.v - 0.05; p.u += (side - p.u) * Math.min(1, dt * 8) } else p.v += 1.4 * dt
  return []
}
/** the end of the road, whichever it is */
function endStep(s: RunS): ActCue[] {
  if (s.way === 'bus') return busStep(s)
  if (s.way === 'leave') {
    if (!s.bark && s.v >= RUN.cry) { say(s, 'cry'); s.obstacles = []; return ['gauge-down'] }
    if (s.v < RUN.stop) return []
    s.end = 'gone'; s.done = true; return ['gauge-down']
  }
  if (s.v < RUN.stop && s.t < s.limit) return []
  const both = s.pal.state === 'with'
  s.end = both ? 'together' : s.palIn ? 'second' : 'first'; s.made = 'early'; s.done = true; call(s, both ? 'made' : s.palIn ? 'second' : 'first', !s.palIn); say(s, both ? 'line' : s.palIn ? 'won' : 'lost')
  if (!s.palIn) burst(s, 'chalk', {u: s.u, y: 0.4, v: RUN.stop}, 18)
  return ['objective', both ? 'clap' : 'step']
}
/** he heard it, and he is running back: nothing on the road, and nothing to do but run */
function backStep(s: RunS, dt: number): ActCue[] {
  s.speed = Math.min(RUN.max, s.speed + 9 * dt); s.lane = 1; s.u -= s.u * Math.min(1, dt * 6); s.v = Math.max(0.6, s.v - s.speed * dt)
  if (s.v > 0.61) return []
  s.done = true; s.made = 'early'; return ['objective']
}
/** he can still hear it: from the cry on, until the street is behind him (the first tap after it, or the swipe down; nothing on the glass says so) */
export const canTurn = (s: Pick<RunS, 'way' | 'bark' | 'end' | 'done'>): boolean => s.way === 'leave' && !!s.bark && !s.end && !s.done

/** can he still turn round for him? (the button is there only while it is true) */
export const canFetch = (s: Pick<RunS, 'pal' | 'done'>): boolean => !s.done && s.pal.state === 'stitch' && !s.pal.fetch
export function fetchPal(s: RunS): ActCue[] { if (canTurn(s)) { s.end = 'back'; s.held = false; s.swipe = null; return ['step'] } if (!canFetch(s)) return []; s.pal.fetch = true; s.held = false; s.swipe = null; say(s, 'back'); return ['step'] }
/** the sprint button, held and let go */
export function runHold(s: RunS, on: boolean): ActCue[] { if (s.done) return []; s.held = on; return on ? ['step'] : [] }

/** the bus and its doors, and how the run ends */
function busStep(s: RunS): ActCue[] {
  const ev: ActCue[] = []
  // the bus: at the stop until its doors shut, then away
  const was = s.busV
  s.busV = RUN.stop + busMoved(s)
  if (was === RUN.stop && s.busV > RUN.stop) ev.push('bus')
  // he is at the doors (the back of the bus is `busLen` behind its front)
  const doors = s.busV - RUN.busLen * 0.35
  if (s.v >= doors - 0.4) {
    if (s.t < s.depart) { s.made = 'early'; s.done = true; call(s, 'made', true); burst(s, 'confetti', {u: RUN.busU - 1, y: 1.6, v: doors}, 22); ev.push('objective', 'crowd-roar') }
    else if (busSpeed(s) <= RUN.catch) { s.made = 'door'; s.done = true; call(s, 'made', true); burst(s, 'spark', {u: RUN.busU - 1, y: 1.4, v: doors}, 16); ev.push('door', 'objective') }
  }
  if (!s.done && (s.t >= s.limit || (s.t > s.depart && busSpeed(s) > RUN.catch && s.v < doors - 0.4))) { s.done = true; ev.push('gauge-down') }
  return ev
}

/** held is a sprint, a tap is a stride; a swipe changes lane (left, right) or hops (up) */
export function runInput(s: RunS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number}): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.swipe = {p: i.p, t: i.t}; s.downT = s.t; return [] }
  if (!s.swipe) return []
  // the finger may stay down: a lane, a jump or the way back answers the moment it is swiped, and he keeps sprinting
  if (i.k === 'move') { const mx = i.p.x - s.swipe.p.x, my = i.p.y - s.swipe.p.y; if (Math.hypot(mx, my) < 0.09) return []; s.swipe = {...s.swipe, p: i.p, moved: true}; return turn(s, mx, my) }
  if (s.swipe.moved) { s.swipe = null; return [] }
  const dx = i.p.x - s.swipe.p.x, dy = i.p.y - s.swipe.p.y, long = s.t - s.downT > RUN.hold; s.swipe = null
  if (Math.hypot(dx, dy) < 0.05) return long ? [] : canTurn(s) && s.downT >= s.bark!.at ? fetchPal(s) : stride(s, i.t)
  return turn(s, dx, dy)
}
/** across is a lane, up a jump, down back for the friend */
function turn(s: RunS, dx: number, dy: number): ActCue[] {
  if (Math.abs(dx) > Math.abs(dy)) { const l = clamp(s.lane + (dx > 0 ? 1 : -1), 0, 2); if (l === s.lane) return []; s.lane = l; return ['step'] }
  // down is back: he turns round for the friend who stopped
  if (dy > 0) return fetchPal(s)
  if (dy < 0) { s.hop = RUN.hopS; return ['kick'] }
  return []
}
/** a stride: quicker taps are a quicker run (the last few taps' rhythm), up to his top speed */
export function stride(s: RunS, tMs: number): ActCue[] {
  if (s.winded) return ['bounce']
  s.breath = Math.max(0, s.breath - RUN.tapBurn)
  s.taps.push(tMs); if (s.taps.length > 6) s.taps.shift()
  s.speed = Math.min(s.pal.state === 'with' ? RUN.pal.pair : RUN.max, s.speed + RUN.tapAdd)
  return ['step']
}
/** the tap way: he runs on his own (a little under full pace) and steers himself round the bins */
export function runTap(s: RunS): ActCue[] { if (s.done) return []; if (canTurn(s)) return fetchPal(s); s.assist = true; return ['step'] }

export const runStars = (s: RunS): Stars => capped(s, (s.way === 'leave' ? (s.end === 'back' ? 3 : 1) : s.way === 'street' ? (s.end === 'together' ? 3 : s.end === 'first' ? (s.pal.state === 'left' ? 2 : 3) : s.end ? 2 : 0) : s.made ? (s.pal.state === 'with' ? 3 : s.made === 'early' ? (s.depart - s.t >= 3 ? 3 : 2) : 2) : s.pal.state === 'with' || s.v >= RUN.stop * 0.6 ? 1 : 0) as Stars)

export const RUN_DEF: Act3dDef<RunS> = {
  kind: 'run',
  start: o => runStart({seed: o.seed, level: o.level, act: o.act, v: o.v}),
  step: runStep,
  input: runInput,
  tap: runTap,
  stars: runStars,
  result: s => {
    // the friend is kept beside the card's own keys (`crew:`): read back years later (story/remember.ts)
    const st = runStars(s), pal: Record<string, boolean> = s.pal.state === 'with' ? {'crew:run:back': true} : {}
    if (s.way === 'leave') return resultOf(st, {'act:run:leave': s.end === 'back' ? 'back' : 'gone'})
    if (s.way === 'street') return resultOf(st, {'act:four-journeys:route': 'made', 'act:four-journeys:stops': 5, 'act:run:race': s.end ?? 'second', ...pal})
    if ((s.act as string) === 'four-journeys') return resultOf(st, {'act:four-journeys:route': s.made ? 'made' : 'late', 'act:four-journeys:stops': s.made ? 5 : 1 + Math.min(3, Math.floor((s.v / RUN.stop) * 4)), ...pal})
    return resultOf(st, {'script:F11:timetable': s.made ? 'read' : 'guessed', ...pal})
  },
  words: s => ({goal: `story.act3d.run.goal.${s.way === 'leave' ? 'leave' : s.way === 'street' && s.done ? s.end : s.done ? (s.made ? 'made' : 'gone') : s.t >= s.depart ? 'door' : s.pal.fetch ? 'back' : s.winded ? 'breath' : canFetch(s) ? 'pal'  : alleyAt(s, s.v + 4) ? 'alley' : s.way === 'street' ? 'race' : 'run'}`, hint: 'story.act3d.run.hint'}),
  meter: s => clamp(s.v / RUN.stop),
  say: s => (s.bark && s.t - s.bark.at < 2.6 ? {key: s.bark.key, who: s.way === 'leave' ? 'off' : 'mate'} : null),
  plane: () => null,
  score: s => Math.max(0, Math.round(RUN.stop - s.v)),
  scene: s => ({k: 'run', lanes: RUN.lanes, obstacles: (/* the last picture is his and the friend's: nothing left in the road stands behind their legs */ s.done ? [] : s.obstacles).map(o => ({at: {u: RUN.lanes[o.lane]!, y: 0, v: o.v}, kind: o.kind, hit: o.hit})),
    alleys: s.alleys.map(a => ({v0: a.v0, v1: a.v1, u: RUN.lanes[a.lane]!, open: true})), stop: RUN.stop,
    bus: s.way !== 'bus' ? null : {v: s.busV, u: RUN.busU, leaving: s.t >= s.depart, doors: s.t < s.depart || s.made === 'door'}, finish: s.way === 'bus' ? RUN.stop - RUN.busLen * 0.35 : s.way === 'street' ? RUN.stop : null} satisfies RunScene),
  hero: s => ({at: {u: s.u, y: s.hop > 0 ? Math.sin((1 - s.hop / RUN.hopS) * Math.PI) * 0.45 : 0, v: s.v}, face: s.pal.fetch || s.end === 'back' ? Math.PI : 0, pose: s.way === 'street' && !s.t ? {speed: 0, lean: 0.05, mood: 'smile'} : s.way === 'leave' && s.done ? {speed: 0, crouch: s.end === 'back' ? 0.5 : 0, lookDown: s.end === 'back' ? 0.6 : 0.3, panting: true, mood: 'worried'} : s.done && s.end === 'second' ? {speed: 0, crouch: 0.3, panting: true, mood: 'laugh'} : s.done
    ? {speed: 0, celebrate: !!s.made, knees: !s.made, panting: true, mood: s.made ? 'proud' : 'worried'}
    : {speed: s.stumble > 0 ? 1.5 : s.speed, effort: s.speed / RUN.max, panting: s.winded || s.breath < 0.35, lookDown: s.winded ? 0.5 : 0, mood: s.pal.state === 'with' ? 'smile' : 'worried'}}),
  cast: s => { const p = s.pal
    if (s.way === 'leave') return []
    // (on the line, before anybody has said go: he is leaning over it already)
    return [{who: 'mate', at: {u: p.u, y: 0, v: p.v}, face: 0, pose: s.way === 'street' && !s.t ? {speed: 0, lean: 0.42, effort: 0.5, mood: 'laugh'} : s.done && p.state === 'with' ? {speed: 0, celebrate: !!s.made, panting: true, mood: s.made ? 'laugh' : 'smile'}
      : s.palIn ? {speed: 0, celebrate: !!s.done, panting: true, mood: 'laugh'} : p.state === 'stitch' ? {speed: 0, crouch: 0.35, lookDown: 0.6, panting: true, mood: 'worried'} : {speed: p.state === 'with' ? s.speed : p.state === 'left' ? 1.4 : Math.min(RUN.pal.pace, s.speed), effort: 0.8, panting: true, mood: 'neutral'}}] },
  // (a phone is narrow: on an outside lane at half his step he was half off the glass, 26.12.2026)
  cam: (s, aspect) => { const k = clamp((s.speed - RUN.jog) / (RUN.max - RUN.jog)); const tall = aspect < 1, on = tall ? 0.8 : 0.55; return {at: {u: s.u * on + 0.35, y: (tall ? 2.5 : 2.1) - 0.35 * k, v: s.v - (tall ? 4.9 : 4.2) + 0.5 * k - (s.pal.fetch || s.end === 'back' ? 3 : 0)}, look: {u: s.u * (on - 0.05) + 0.2, y: tall ? 1.15 : 1.35, v: s.v + 7}, fov: (tall ? 62 : 50) + 15 * k, rate: 9} },
}
