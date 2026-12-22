/**
 * LIFE · the hood — THE PLAY GLASS (owner round, 30.11.2026; rule life-play-ways): one small machine that hosts every
 * way a mission is PLAYED, so the game (`HoodHost`) and the test's playthrough run the very same thing. Pure.
 *
 * It wraps what already exists and adds nothing of its own: the walk beside somebody (`pace.ts`), the steady hand
 * (`hold.ts`), three at the wall (the aim of `ambient.ts`), the dial (`tune.ts`), the count on three (`display.ts`),
 * an eye for a shirt (`shirtEye.ts`) and the away list (`trip.ts`). The host feeds it time, his thumb and, for a pace,
 * where he is; it answers with what happened and, at the end, `clean` or `part` (never a failure, never a clock).
 * Leaving a glass unplayed is a partial; only a skill with nothing to play tonight (no shirts on file) is `skipped`.
 */
import {AIM} from './ambient'
import {DISPLAY, countNow, displayAim, displayPress, displayStart, displayStep, type Display} from './display'
import {HOLD, holdProgress, holdSet, holdStart, holdStep, type Hold} from './hold'
import {PACE, canHand, paceArrive, paceClean, pacePress, paceStart, paceStep, type Pace, type PaceWho} from './pace'
import type {ShirtEye} from './shirtEye'
import {SEATS, tripEnd, waysOpen, type Seat, type Way} from './trip'
import {TUNE, tuneAt, tunePress, tuneStart, tuneZone, type Tune} from './tune'
import type {PlaceId} from './types'
import {PRESS, pressBot, pressPhase, pressStart, pressStep, type Press} from './press'
import {companionGap, companionStart, companionStep, crossingAt, crossingsBetween, type Companion} from './companion'

export type GlassSkill = 'pace' | 'hold' | 'aim' | 'tune' | 'eye' | 'count' | 'trip'
export type GlassResult = 'clean' | 'part' | 'skipped'
/** what a play row of the challenge table asks for (the same shape, kept here so this file stands alone) */
export type GlassAsk = {skill: GlassSkill; at: PlaceId; who?: string; slow?: boolean; points?: PlaceId[]; shots?: number; need?: number; /** a pace whose last stretch is the crowd at the gate (press.ts) */ press?: boolean}
export type GlassCtx = {/** this week's shirt and three seasons, or null when the club has too few on file */ eye?: ShirtEye | null; bonds?: Readonly<Record<string, number | undefined>>; money?: number; /** a pace: where the one who walks with him sets off from */ from?: {x: number; z: number}}
/** how his feet count on a pace: walking is their speed, running is leaving them behind */
export const GLASS = {moving: 0.3, pointNear: 16, arrive: 8, shots: 3, need: 2, gap: 0.45, tuneGiveUp: 4, /** seconds he may wait at the place for the one he lost before they catch him up there (audit 14.12: a lost Dad behind a wall stalled the way in) */ catchUp: 10} as const

type Base = {ask: GlassAsk; /** seconds on the glass */ t: number; /** the last press */ last: number; result: GlassResult | null}
export type Glass = Base & (
  | {skill: 'pace'; p: Pace; /** the one who walks with him, in the street */ c: Companion; d0: number | null; dPrev: number; /** the level's crossings on this way */ nCross: number; pointed: PlaceId[]; /** seconds he has waited at the place while they were lost */ waited?: number; /** Dad's hand in the crowd (press.ts); null until the crowd closes in */ press?: Press | null; /** his thumb is down on it */ thumb?: boolean; /** the way he last walked */ dir?: {x: number; z: number}}
  | {skill: 'hold'; h: Hold}
  | {skill: 'aim'; taken: number; made: number}
  | {skill: 'tune'; u: Tune}
  | {skill: 'count'; d: Display}
  | {skill: 'eye'; eye: ShirtEye | null}
  | {skill: 'trip'; ways: Way[]; way: Way | null; money: number})
export type GlassEvent = {k: 'lag' | 'lost' | 'found' | 'hand' | 'rushed' | 'point' | 'shared' | 'drop' | 'shot-in' | 'shot-out' | 'static' | 'count' | 'way' | 'end' | 'crowd' | 'swell' | 'push' | 'slip' | 'clear'; n?: number; result?: GlassResult}

export const paceWhoOf = (a: GlassAsk): PaceWho => a.who === 'child' ? 'child' : a.slow ? 'old' : 'dad'

export function glassStart(ask: GlassAsk, ctx: GlassCtx = {}): Glass {
  const b: Base = {ask, t: 0, last: -9, result: null}
  switch (ask.skill) {
    case 'pace': return {...b, skill: 'pace', p: paceStart(paceWhoOf(ask)), c: companionStart(ctx.from ?? {x: 0, z: 0}), d0: null, dPrev: 0, nCross: 0, pointed: []}
    case 'hold': return {...b, skill: 'hold', h: holdStart()}
    case 'aim': return {...b, skill: 'aim', taken: 0, made: 0}
    case 'tune': return {...b, skill: 'tune', u: tuneStart(0)}
    case 'count': return {...b, skill: 'count', d: displayStart(0)}
    case 'eye': return {...b, skill: 'eye', eye: ctx.eye ?? null, result: ctx.eye ? null : 'skipped'}
    case 'trip': return {...b, skill: 'trip', ways: waysOpen(ctx.bonds ?? {}), way: null, money: ctx.money ?? 0}
  }
}
const unit = (x: number, z: number): {x: number; z: number} => { const l = Math.hypot(x, z) || 1; return {x: x / l, z: z / l} }
const end = (g: Glass, result: GlassResult, ev: GlassEvent[]): Glass => { ev.push({k: 'end', result}); return {...g, result} }

/** where he is on a pace: the host's street, or the test's */
export type GlassWalk = {x: number; z: number; sprinting: boolean; places: readonly {id: string; x: number; z: number; r: number}[]; /** the level's crossings (z of each) */ crossings?: readonly number[]; /** ground a person can stand on (the crowd never carries Dad into a wall) */ open?: (x: number, z: number) => boolean}

/** time passing (and, on a pace, his feet) */
export function glassStep(g0: Glass, dt: number, walk?: GlassWalk): {g: Glass; ev: GlassEvent[]} {
  const ev: GlassEvent[] = []; if (g0.result) return {g: g0, ev}
  const g = {...g0, t: g0.t + dt} as Glass
  if (g.skill === 'pace') {
    const place = walk?.places.find(q => q.id === g.ask.at)
    if (!walk || !place) return {g, ev}
    const d = Math.hypot(place.x - walk.x, place.z - walk.z)
    const cross = walk.crossings ?? []
    // with nowhere said to set off from, they are at his shoulder
    if (g.d0 === null) return {g: {...g, d0: d, dPrev: d, nCross: crossingsBetween(walk.z, place.z, cross), c: g.c.x === 0 && g.c.z === 0 ? companionStart({x: walk.x + 1, z: walk.z + 1}) : g.c}, ev}
    // the two of them in the street: they walk his way at their own speed, and the gap is what lies between them
    let c = companionStep(g.c, dt, walk, g.p.who, g.p.away)
    // the crowd at the gate (press.ts): it closes in on the last stretch, never in a crossing and never while they are apart
    const mx = g.c.mx === null ? 0 : walk.x - g.c.mx, mz = g.c.mx === null ? 0 : walk.z - g.c.mz
    const was = g.dir ?? unit(place.x - walk.x, place.z - walk.z), stepped = Math.hypot(mx, mz) / dt > GLASS.moving
    const u = unit(mx, mz), dir = stepped ? unit(was.x + (u.x - was.x) * Math.min(1, dt * 4), was.z + (u.z - was.z) * Math.min(1, dt * 4)) : was
    let press = g.press ?? (g.ask.press && d < PRESS.from && d > GLASS.arrive && !g.p.away && !g.p.crossing && companionGap(c, walk) < PACE.near ? pressStart() : null)
    let away0 = g.p
    if (press && !(press.over && press.k < 0.01)) {
      const s = pressStep(press, dt, {held: !!g.thumb && companionGap(c, walk) < PACE.near, dir, together: companionGap(c, walk) < PACE.near})
      for (const e of s.ev) ev.push({k: e.k, n: s.p.wave})
      // parted: Dad is carried on ahead, with the crowd, and stands there with his arm up until the boy is beside him
      if (s.p.gone) { const go = Math.min(PRESS.sweep * dt, press.gone ? press.sweep : 0); const x = c.x + s.p.dx * go, z = c.z + s.p.dz * go, ok = !walk.open || walk.open(x, z)
        c = {...g.c, mx: walk.x, mz: walk.z, ...(ok ? {x, z} : {}), heading: Math.atan2(s.p.dx, s.p.dz), speed: ok ? go / dt : 0, trail: []}
        if (!press.gone) away0 = {...g.p, away: true, lost: g.p.lost + 1} }
      // hand in hand he is at his side, not a step behind it (the side with room to stand)
      else if (!s.p.over) { const at = [1, -1].map(q => ({x: walk.x - dir.z * PRESS.beside * q, z: walk.z + dir.x * PRESS.beside * q})), to = at.find(q => !walk.open || walk.open(q.x, q.z)) ?? c, q = Math.min(1, dt * 4)
        c = {...c, x: c.x + (to.x - c.x) * q, z: c.z + (to.z - c.z) * q, heading: Math.atan2(dir.x, dir.z), trail: []} }
      press = s.p
    }
    const inPress = !!press && !press.over
    const speed = Math.abs(g.dPrev - d) / dt < GLASS.moving ? 0 : 1
    const crossing = !inPress && crossingAt(walk.z, cross)
    const near = (g.ask.points ?? []).find(id => !g.pointed.includes(id) && walk.places.some(q => q.id === id && Math.hypot(q.x - walk.x, q.z - walk.z) < GLASS.pointNear))
    const r = paceStep(away0, dt, {speed, crossing, point: !!near, gap: press?.gone ? Math.max(PACE.near, companionGap(c, walk)) : companionGap(c, walk)})
    for (const e of r.ev) if (e.k !== 'arrived') ev.push({k: e.k, n: 'n' in e ? e.n : undefined})
    let n: Glass = {...g, p: r.p, c, press, dir, dPrev: d, pointed: near ? [...g.pointed, near] : g.pointed}
    if (d < GLASS.arrive && !r.p.away) { const a = paceArrive(r.p); n = end({...n, p: a.p}, paceClean(a.p) ? 'clean' : 'part', ev) }
    // he is there and they are lost behind him: he waits; after a while they catch him up at the place (never a dead end)
    else if (d < GLASS.arrive && r.p.away) {
      const waited = (g.waited ?? 0) + dt
      if (waited >= GLASS.catchUp) { ev.push({k: 'found'}); const a = paceArrive({...r.p, away: false}); n = end({...n, p: a.p, waited}, 'part', ev) }
      else n = {...n, waited}
    }
    return {g: n, ev}
  }
  if (g.skill === 'hold') {
    const r = holdStep(g.h, dt); let n: Glass = {...g, h: r.h}
    for (const e of r.ev) { if (e.k === 'drop') ev.push({k: 'drop', n: e.n}); else n = end(n, e.up && e.drops === 0 ? 'clean' : 'part', ev) }
    return {g: n, ev}
  }
  if (g.skill === 'count') {
    const r = displayStep(g.d, g.t); let n: Glass = {...g, d: r.d}
    for (const e of r.ev) { if (e.k === 'count') ev.push({k: 'count', n: e.n}); else n = end(n, e.how === 'clean' ? 'clean' : 'part', ev) }
    return {g: n, ev}
  }
  return {g, ev}
}

/** the mark on the skill bar, −1 … 1, and how wide the posts are (aim, the dial, the count); null for the others */
export function glassBar(g: Glass): {aim: number; zone: number} | null {
  if (g.result) return null
  if (g.skill === 'aim') return {aim: Math.cos(g.t * AIM.speed), zone: AIM.zone}
  if (g.skill === 'tune') return {aim: tuneAt(g.u, g.t), zone: tuneZone(g.u)}
  if (g.skill === 'count') return {aim: displayAim(g.d, g.t), zone: DISPLAY.zone}
  return null
}

/** the one press: the hand, the shot, the dial, the lift */
export function glassPress(g: Glass): {g: Glass; ev: GlassEvent[]} {
  const ev: GlassEvent[] = []; if (g.result || g.t - g.last < GLASS.gap) return {g, ev}
  if (g.skill === 'pace') { const r = pacePress(g.p); for (const e of r.ev) if (e.k === 'hand') ev.push({k: 'hand', n: e.n}); return {g: r.ev.length ? {...g, p: r.p, last: g.t} : g, ev} }
  if (g.skill === 'aim') {
    const bar = glassBar(g)!, hit = Math.abs(bar.aim) < bar.zone, taken = g.taken + 1, made = g.made + (hit ? 1 : 0)
    ev.push({k: hit ? 'shot-in' : 'shot-out', n: taken})
    const n: Glass = {...g, taken, made, last: g.t}
    return {g: taken >= (g.ask.shots ?? GLASS.shots) ? end(n, made >= (g.ask.need ?? GLASS.need) ? 'clean' : 'part', ev) : n, ev}
  }
  if (g.skill === 'tune') {
    const r = tunePress(g.u, g.t)
    if (r.in) return {g: end({...g, last: g.t}, g.u.misses < TUNE.help ? 'clean' : 'part', ev), ev}
    ev.push({k: 'static', n: r.tune.misses})
    const n: Glass = {...g, u: r.tune, last: g.t}
    return {g: r.tune.misses >= GLASS.tuneGiveUp ? end(n, 'part', ev) : n, ev}
  }
  if (g.skill === 'count') {
    const r = displayPress(g.d, g.t); let n: Glass = {...g, d: r.d, last: g.t}
    for (const e of r.ev) if (e.k === 'lift') n = end(n, e.how === 'clean' ? 'clean' : 'part', ev)
    return {g: n, ev}
  }
  return {g, ev}
}
/** Dad's hand in the crowd, for the picture: how close the crowd stands, whether the hands are joined, whether Dad is calling */
export type PressView = {k: number; held: boolean; gone: boolean; push: boolean; who: string; at: {x: number; z: number}; dir: {x: number; z: number}}
export const glassPressView = (g: Glass | null): PressView | null => g && g.skill === 'pace' && g.press && !g.result && g.press.k > 0.01 ? {k: g.press.k, held: g.press.held, gone: g.press.gone, push: pressPhase(g.press) === 'push' && !g.press.over, who: g.ask.who ?? 'dad', at: {x: g.c.x, z: g.c.z}, dir: g.dir ?? {x: 0, z: -1}} : null
/** the one who walks with him, as the stage draws somebody walking (the sim's own escort shape), or null */
export const glassEsc = (g: Glass | null): {x: number; z: number; heading: number; speed: number; lost: boolean} | null => g && g.skill === 'pace' && !g.result && g.d0 !== null ? {x: g.c.x, z: g.c.z, heading: g.c.heading, speed: g.c.speed, lost: g.p.away} : null
/** thumb down or up (the steady hand) */
export const glassHold = (g: Glass, down: boolean): Glass => g.skill === 'pace' ? (!!g.thumb !== down ? {...g, thumb: down} : g) : g.skill === 'hold' && !g.result && g.h.down !== down ? {...g, h: holdSet(g.h, down)} : g
/** a choice: the season of the shirt, or the way and then the seat */
export function glassPick(g: Glass, i: number): {g: Glass; ev: GlassEvent[]} {
  const ev: GlassEvent[] = []; if (g.result) return {g, ev}
  if (g.skill === 'eye' && g.eye && i >= 0 && i < g.eye.options.length) return {g: end(g, i === g.eye.right ? 'clean' : 'part', ev), ev}
  if (g.skill === 'trip') {
    if (g.way === null) { const way = g.ways[i]; if (!way) return {g, ev}; ev.push({k: 'way'}); return {g: {...g, way}, ev} }
    const seat = SEATS[i]; if (!seat) return {g, ev}
    return {g: end(g, tripClean(g.way, seat, g.money) ? 'clean' : 'part', ev), ev}
  }
  return {g, ev}
}
/** a planned trip: he can pay for what he chose, and he did not leave his mate on the kerb */
export const tripClean = (way: Way, seat: Seat, money: number): boolean => { const e = tripEnd(way, seat, money); return e.kept && !e.owes }
/** he walks away from it, or the mission ends with it open: a walk ends as it stands, anything else is a partial */
export function glassLeave(g: Glass): GlassResult {
  if (g.result) return g.result
  if (g.skill === 'pace') return paceClean(g.p) && !g.p.away ? 'clean' : 'part'
  return 'part'
}

/** what the glass shows that only changes now and then (the host re-renders on a new `glassSig`) */
export type GlassView = {
  skill: GlassSkill
  /** shots taken and to take, the count said aloud, corners dropped, static found */
  n: number; of: number
  /** a pace: where they are walking to */
  at: PlaceId
  state: 'ok' | 'lag' | 'away' | 'cross' | 'point' | 'held' | 'calm' | 'swell' | 'push' | 'gone'
  /** Dad's hand in the crowd is up: the button is held, not pressed (press.ts) */ press: boolean; grip: boolean
  canPress: boolean
  eye: ShirtEye | null
  trip: {ways: Way[]; way: Way | null} | null
}
export function glassView(g: Glass): GlassView {
  const v: GlassView = {skill: g.skill, n: 0, of: 0, at: g.ask.at, state: 'ok', canPress: true, eye: null, trip: null, press: false, grip: false}
  if (g.skill === 'pace' && g.press && !g.press.over) return {...v, press: true, grip: g.press.held, state: pressPhase(g.press), canPress: !g.press.gone, n: g.press.wave + 1, of: PRESS.waves}
  if (g.skill === 'pace') return {...v, state: g.p.away ? 'away' : g.p.crossing ? (g.p.hand ? 'held' : 'cross') : g.p.pointFor > 0 ? 'point' : g.p.lagging ? 'lag' : 'ok', canPress: canHand(g.p), n: g.p.held, of: g.nCross}
  if (g.skill === 'hold') return {...v, n: g.h.drops, of: HOLD.maxDrops}
  if (g.skill === 'aim') return {...v, n: g.taken, of: g.ask.shots ?? GLASS.shots}
  if (g.skill === 'tune') return {...v, n: g.u.misses, of: GLASS.tuneGiveUp}
  if (g.skill === 'count') return {...v, n: g.d.said, of: DISPLAY.on}
  if (g.skill === 'eye') return {...v, canPress: false, eye: g.eye}
  return {...v, canPress: false, trip: {ways: g.ways, way: g.way}}
}
export const glassSig = (g: Glass): string => { const v = glassView(g); return `${v.skill}:${v.n}:${v.of}:${v.state}:${v.canPress}:${v.trip?.way ?? ''}:${v.press}:${v.grip}:${g.result ?? ''}` }
/** what moves every frame: `m` the meter (−1 … 1: the sheet; 0 … 1: the gap), `p` how far along (0 … 1) */
export function glassMeter(g: Glass): {m: number; p: number; ok: boolean} {
  if (g.skill === 'hold') return {m: g.h.x, p: holdProgress(g.h), ok: Math.abs(g.h.x) <= HOLD.band}
  if (g.skill === 'pace' && g.press && !g.press.over) return {m: g.press.grip, p: g.press.k, ok: !g.press.gone && g.press.grip > 0.25}
  if (g.skill === 'pace') return {m: Math.min(1, g.p.gap / PACE.lost), p: g.d0 ? Math.max(0, Math.min(1, 1 - g.dPrev / g.d0)) : 0, ok: g.p.gap <= PACE.far && !g.p.away}
  return {m: 0, p: 0, ok: true}
}

/** the words the glass prints for a view (keys of `words.ts`): the component prints these and nothing else */
export function glassWords(v: GlassView): {title: string; hint: string; status: {key: string; vars?: Record<string, string>} | null; btn: string | null; picks: string[]} {
  const nOf = {key: 'hood.play.n', vars: {n: String(v.n), of: String(v.of)}}
  switch (v.skill) {
    case 'pace': if (v.press) return {title: 'hood.play.press.title', hint: `hood.play.press.${v.state}`, status: null, btn: 'hood.play.press.btn', picks: []}
      return {title: 'hood.play.pace.title', hint: `hood.play.pace.${v.state}`, status: v.of ? {key: 'hood.play.pace.n', vars: {n: String(v.n), of: String(v.of)}} : null, btn: 'hood.play.pace.btn', picks: []}
    case 'hold': return {title: 'hood.play.hold.title', hint: 'hood.play.hold.hint', status: v.n ? {key: 'hood.play.hold.n', vars: {n: String(v.n), of: String(v.of)}} : null, btn: 'hood.play.hold.btn', picks: []}
    case 'aim': return {title: 'hood.play.aim.title', hint: 'hood.play.aim.hint', status: nOf, btn: 'hood.play.aim.btn', picks: []}
    case 'tune': return {title: 'hood.play.tune.title', hint: v.n >= TUNE.help ? 'hood.play.tune.wide' : 'hood.play.tune.hint', status: null, btn: 'hood.play.tune.btn', picks: []}
    case 'count': return {title: 'hood.play.count.title', hint: 'hood.play.count.hint', status: v.n ? {key: `hood.display.count.${v.n}`} : null, btn: 'hood.play.count.btn', picks: []}
    case 'eye': return {title: 'hood.eye.title', hint: 'hood.eye.say', status: null, btn: null, picks: []}
    case 'trip': { const t = v.trip!
      return t.way === null ? {title: 'hood.trip.title', hint: 'hood.play.trip.hint', status: null, btn: null, picks: t.ways.map(x => `hood.play.trip.way.${x}`)}
        : {title: `hood.trip.seat.title.${t.way}`, hint: `hood.trip.seat.say.${t.way}`, status: null, btn: null, picks: SEATS.map(x => `hood.trip.seat.${t.way}.${x}`)} }
  }
}
/** what the host says when something happens on the glass (a banner), or null when the bar already said it */
export const glassEventWord = (e: GlassEvent): string | null => e.k === 'end' ? `hood.play.end.${e.result === 'part' ? 'part' : 'clean'}` : e.k === 'count' ? `hood.display.count.${e.n}` : e.k === 'way' || e.k === 'swell' || e.k === 'push' ? null : `hood.play.ev.${e.k}`
/** every key the glass can print (the words test holds them to the table) */
export function glassKeys(): string[] {
  const out = new Set<string>(['hood.play.leave', 'hood.play.pace.goal'])
  const base: GlassView = {skill: 'pace', n: 1, of: 3, at: 'ground', state: 'ok', canPress: true, eye: null, trip: null, press: false, grip: false}
  const views: GlassView[] = [
    ...(['ok', 'lag', 'away', 'cross', 'point', 'held'] as const).map(state => ({...base, state})),
    ...(['calm', 'swell', 'push', 'gone'] as const).map(state => ({...base, press: true, state})),
    ...(['hold', 'aim', 'tune', 'count', 'eye'] as const).flatMap(skill => [1, 2, 3].map(n => ({...base, skill, n}))),
    {...base, skill: 'trip', trip: {ways: ['coach', 'train', 'lift'], way: null}}, ...(['coach', 'train', 'lift'] as const).map(way => ({...base, skill: 'trip' as const, trip: {ways: [way], way}})),
  ]
  for (const v of views) { const k = glassWords(v); for (const x of [k.title, k.hint, k.status?.key, k.btn, ...k.picks]) if (x) out.add(x) }
  for (const k of ['lag', 'lost', 'found', 'hand', 'rushed', 'point', 'shared', 'drop', 'shot-in', 'shot-out', 'static', 'crowd', 'slip', 'clear'] as const) out.add(`hood.play.ev.${k}`)
  out.add('hood.play.end.clean'); out.add('hood.play.end.part')
  return [...out]
}

/**
 * The TEST's thumb, never the game's: what a careful player does on the glass (walks their pace and waits for them,
 * takes the hand, stops where they point, keeps it level, presses between the posts, knows the shirt, plans a trip
 * he can pay for) and what a careless one does (runs on, lets go, presses off the mark, guesses, takes the seat).
 */
export type GlassThumb = {press: boolean; hold: boolean; pick: number | null; walk: 'walk' | 'stop' | 'run' | null}
export function glassBot(g: Glass, careless = false): GlassThumb {
  const t: GlassThumb = {press: false, hold: false, pick: null, walk: null}
  if (g.result) return t
  if (g.skill === 'pace' && g.press && !g.press.over) return careless ? {...t, walk: 'walk'} : {...t, hold: pressBot(g.press), walk: 'walk'}
  if (g.skill === 'pace') return careless ? {...t, walk: 'run'} : {...t, press: canHand(g.p), walk: g.p.pointFor > 0 || g.p.gap > PACE.near * 0.7 || (g.p.crossing && !g.p.hand && !canHand(g.p)) ? 'stop' : 'walk'}
  if (g.skill === 'hold') return {...t, hold: !careless && g.h.x > 0}
  if (g.skill === 'eye') return {...t, pick: g.eye ? (careless ? (g.eye.right + 1) % g.eye.options.length : g.eye.right) : null}
  if (g.skill === 'trip') {
    if (g.way === null) { const cheap = g.ways.map((w, i) => ({i, ok: tripClean(w, 'late', g.money)})); return {...t, pick: careless ? 0 : (cheap.find(x => x.ok)?.i ?? 0)} }
    return {...t, pick: SEATS.indexOf(careless ? 'take' : 'late')}
  }
  const bar = glassBar(g)!
  if (careless) return {...t, press: g.skill === 'count' ? true : Math.abs(bar.aim) > 0.8}
  if (g.skill === 'count') return {...t, press: countNow(g.d, g.t) === DISPLAY.on && Math.abs(bar.aim) < bar.zone * 0.6}
  return {...t, press: Math.abs(bar.aim) < bar.zone * 0.5}
}
/** a whole glass played by the test's thumb on a straight street (the unit tests; the playthrough plays it in the hood) */
export function playBot(ask: GlassAsk, careless = false, ctx: GlassCtx = {}, dt = 1 / 60): GlassResult {
  let g = glassStart(ask, ctx)
  const places = [{id: ask.at as string, x: 0, z: 0, r: 6}, ...(ask.points ?? []).map((id, i) => ({id: id as string, x: 10, z: 75 + i * 50, r: 6}))], crossings = [150, 100, 50]
  let z = 200
  if (g.skill === 'pace') g = {...g, c: companionStart(ctx.from ?? {x: 1, z: 201})}
  for (let t = 0; t < 240 && !g.result; t += dt) {
    const b = glassBot(g, careless)
    if (b.pick !== null) { g = glassPick(g, b.pick).g; continue }
    if (b.press) g = glassPress(g).g
    g = glassHold(g, b.hold)
    if (g.skill === 'pace' && g.d0 !== null) z = Math.max(0, z - (b.walk === 'run' ? 6 : b.walk === 'walk' ? 3 : 0) * dt)
    g = glassStep(g, dt, {x: 0, z, sprinting: b.walk === 'run', places, crossings}).g
  }
  return g.result ?? glassLeave(g)
}

/** what a key does on a glass: a number picks, nothing else. Escape is the game's pause and never leaves a glass (leaving is its own button: a way left is recorded as partly done) */
export const glassKey = (code: string, picks: number): {pick: number} | null => { const m = /^Digit([1-9])$/.exec(code), i = m ? Number(m[1]) - 1 : -1; return i >= 0 && i < picks ? {pick: i} : null }
