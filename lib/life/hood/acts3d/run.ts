/**
 * LIFE · the acts in the street — THE RUN (last-bus, four-journeys): the bus is at the stop up the road, its doors are
 * open, and the clock on it is real. Tap to run (every tap a stride; the rhythm is the speed), swipe left or right to
 * change lane round the bins and the prams, swipe up to hop a low one. The alleys open a quicker line for a few
 * seconds (the chalk arrows): take one and the road is shorter. At zero the doors close and the bus pulls away; still
 * reachable for a few seconds if he is close enough to bang on the door.
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, resultOf, seeded, type Act3dDef, type Act3dState, type RunScene, type Stars} from './types'

export type Obstacle = {v: number; lane: number; kind: 'bin' | 'bench' | 'pram'; hit: boolean}
export type RunS = Act3dState & {kind: 'run'
  v: number; speed: number; lane: number; u: number; hop: number; taps: number[]; stumble: number
  obstacles: Obstacle[]; alleys: {v0: number; v1: number; lane: number}[]; inAlley: boolean; usedAlley: number
  depart: number; busV: number; made: 'early' | 'door' | null; swipe: {p: {x: number; y: number}; t: number} | null; next: () => number}
/** metres and seconds. `stop`: where the bus waits; `depart`: when its doors close; `catch`: how fast it may be going and still stop for a bang on the door */
export const RUN = {stop: 70, lanes: [-1.5, 0, 1.5] as const, jog: 3, max: 7.4, tapAdd: 0.62, decay: 1.5, depart: 21, catch: 3.2, busAcc: 0.85, hopS: 0.55, limitS: 32, alleyBoost: 1.4, obstacleEvery: 7.5, busLen: 10, busU: 3.6} as const

export function runStart(o: {seed: number; level: number; act: RunS['act']}): RunS {
  const r = seeded(o.seed), obstacles: Obstacle[] = []
  // a thing on the pavement every few metres, never two lanes shut at once, never in an alley while it is open
  for (let v = 9; v < RUN.stop - 6; v += RUN.obstacleEvery * (0.75 + r() * 0.5)) {
    const lane = Math.floor(r() * 3) % 3, kind = (['bin', 'bench', 'pram'] as const)[Math.floor(r() * 3) % 3]!
    obstacles.push({v, lane, kind, hit: false})
    if (o.level >= 1 && r() < 0.45) obstacles.push({v: v + 0.2, lane: (lane + 1 + Math.floor(r() * 2)) % 3, kind: 'bin', hit: false})
  }
  // two alleys: a quicker line on the outside lane for a stretch (no obstacles in it)
  const alleys = [{v0: 16, v1: 30, lane: 0}, {v0: 40, v1: 54, lane: 2}]
  const clear = obstacles.filter(ob => !alleys.some(a => ob.lane === a.lane && ob.v > a.v0 - 1 && ob.v < a.v1 + 1))
  return {act: o.act, kind: 'run', t: 0, done: false, lv: o.level, limit: RUN.limitS, assist: false, fx: [], seed: o.seed,
    v: 0, speed: RUN.jog, lane: 1, u: 0, hop: 0, taps: [], stumble: 0, obstacles: clear, alleys, inAlley: false, usedAlley: 0,
    depart: RUN.depart - 1.5 * o.level, busV: RUN.stop, made: null, swipe: null, next: r}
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
  // pace: each tap is a stride; with no taps he drops back to a jog (the tap way runs for him, a little under full pace)
  const floor = s.assist ? RUN.max * 0.82 : RUN.jog
  s.speed = s.assist ? floor : Math.max(floor, s.speed - RUN.decay * dt)
  s.stumble = Math.max(0, s.stumble - dt)
  const al = alleyAt(s, s.v), boost = al && al.lane === s.lane ? RUN.alleyBoost : 1
  if (boost > 1 && !s.inAlley) { s.inAlley = true; s.usedAlley++; ev.push('reveal') }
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
    o.hit = true; s.stumble = 0.7; s.speed = RUN.jog; burst(s, 'dust', {u: RUN.lanes[o.lane]!, y: 0.3, v: o.v}, 12); ev.push('bounce')
  }
  // the bus: at the stop until its doors shut, then away
  const was = s.busV
  s.busV = RUN.stop + busMoved(s)
  if (was === RUN.stop && s.busV > RUN.stop) ev.push('bus')
  // he is at the doors (the back of the bus is `busLen` behind its front)
  const doors = s.busV - RUN.busLen * 0.35
  if (s.v >= doors - 0.4) {
    if (s.t < s.depart) { s.made = 'early'; s.done = true; burst(s, 'confetti', {u: RUN.busU - 1, y: 1.6, v: doors}, 22); ev.push('objective', 'crowd-roar') }
    else if (busSpeed(s) <= RUN.catch) { s.made = 'door'; s.done = true; burst(s, 'spark', {u: RUN.busU - 1, y: 1.4, v: doors}, 16); ev.push('door', 'objective') }
  }
  if (!s.done && (s.t >= s.limit || (s.t > s.depart && busSpeed(s) > RUN.catch && s.v < doors - 0.4))) { s.done = true; ev.push('gauge-down') }
  return ev
}

/** a tap is a stride; a swipe changes lane (left, right) or hops (up) */
export function runInput(s: RunS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number}): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.swipe = {p: i.p, t: i.t}; return [] }
  if (i.k !== 'up' || !s.swipe) return []
  const dx = i.p.x - s.swipe.p.x, dy = i.p.y - s.swipe.p.y; s.swipe = null
  if (Math.hypot(dx, dy) < 0.05) return stride(s, i.t)
  if (Math.abs(dx) > Math.abs(dy)) { const l = clamp(s.lane + (dx > 0 ? 1 : -1), 0, 2); if (l === s.lane) return []; s.lane = l; return ['step'] }
  if (dy < 0) { s.hop = RUN.hopS; return ['kick'] }
  return []
}
/** a stride: quicker taps are a quicker run (the last few taps' rhythm), up to his top speed */
export function stride(s: RunS, tMs: number): ActCue[] {
  s.taps.push(tMs); if (s.taps.length > 6) s.taps.shift()
  s.speed = Math.min(RUN.max, s.speed + RUN.tapAdd)
  return ['step']
}
/** the tap way: he runs on his own (a little under full pace) and steers himself round the bins */
export function runTap(s: RunS): ActCue[] { if (s.done) return []; s.assist = true; return ['step'] }

export const runStars = (s: RunS): Stars => capped(s, (s.made === 'early' ? (s.depart - s.t >= 5 ? 3 : 2) : s.made === 'door' ? 1 : 0) as Stars)

export const RUN_DEF: Act3dDef<RunS> = {
  kind: 'run',
  start: o => runStart({seed: o.seed, level: o.level, act: o.act}),
  step: runStep,
  input: runInput,
  tap: runTap,
  stars: runStars,
  result: s => {
    const st = runStars(s)
    if ((s.act as string) === 'four-journeys') return resultOf(st, {'act:four-journeys:route': s.made ? 'made' : 'late', 'act:four-journeys:stops': s.made ? 5 : 1 + Math.min(3, Math.floor((s.v / RUN.stop) * 4))})
    return resultOf(st, {'script:F11:timetable': s.made ? 'read' : 'guessed'})
  },
  words: s => ({goal: `story.act3d.run.goal.${s.done ? (s.made ? 'made' : 'gone') : s.t >= s.depart ? 'door' : alleyAt(s, s.v + 4) ? 'alley' : 'run'}`, hint: 'story.act3d.run.hint'}),
  meter: s => clamp(s.v / RUN.stop),
  plane: () => null,
  score: s => Math.max(0, Math.round(RUN.stop - s.v)),
  scene: s => ({k: 'run', lanes: RUN.lanes, obstacles: s.obstacles.map(o => ({at: {u: RUN.lanes[o.lane]!, y: 0, v: o.v}, kind: o.kind, hit: o.hit})),
    alleys: s.alleys.map(a => ({v0: a.v0, v1: a.v1, u: RUN.lanes[a.lane]!, open: true})), stop: RUN.stop,
    bus: {v: s.busV, u: RUN.busU, leaving: s.t >= s.depart, doors: s.t < s.depart || s.made === 'door'}, finish: RUN.stop - RUN.busLen * 0.35} satisfies RunScene),
  hero: s => ({at: {u: s.u, y: s.hop > 0 ? Math.sin((1 - s.hop / RUN.hopS) * Math.PI) * 0.45 : 0, v: s.v}, face: 0, pose: s.done
    ? {speed: 0, celebrate: !!s.made, knees: !s.made, panting: true, mood: s.made ? 'proud' : 'worried'}
    : {speed: s.stumble > 0 ? 1.5 : s.speed, effort: s.speed / RUN.max, panting: s.t > 12, mood: 'worried'}}),
  cast: () => [],
  cam: (s, aspect) => { const k = clamp((s.speed - RUN.jog) / (RUN.max - RUN.jog)); return {at: {u: s.u * 0.4 + 0.4, y: aspect < 1 ? 3 : 2.6, v: s.v - (aspect < 1 ? 6 : 5.2) - k}, look: {u: s.u * 0.3, y: 1.3, v: s.v + 7}, fov: (aspect < 1 ? 64 : 52) + 8 * k, rate: 8} },
}
