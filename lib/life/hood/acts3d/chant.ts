/**
 * LIFE · the acts in the street — THE CHANT (terrace-echo): he leads the end with his own arms. He stands on the track with
 * his back to us and the whole end in front of him, sitting. The finger is his hands: pulled up, the people in front of it
 * get up with it, man by man; carried across, the next part gets up too. When all of them are standing he HOLDS them, the
 * drum rolls and they shake; and when he lets go, they roar. Three things and no beat to hit: raise, hold, let go.
 * There is no meter: how much of the end is on its feet is the meter, and how loud it is is what he hears.
 *
 * (Owner, 23.12.2026, on the version before it: "I did not understand it, and it is just a tapping game".)
 */
import type {ActCue} from '../acts/acts'
import {burst, capped, clamp, resultOf, seeded, type ActCall, type ArenaActor, type Act3dDef, type Act3dState, type Stars} from './types'

/** the parts of the end as he faces it: 0 left, 1 the middle, 2 right */
export type Part = 0 | 1 | 2
export type ChantS = Act3dState & {kind: 'chant'; /** the end asked him to lead it (on the track, in front of all of them); else he is one of the row and starts it from there */ lead: boolean
  round: number; rounds: number; phase: 'raise' | 'hold' | 'rest'; phaseT: number
  /** his hands on the glass now, where they began, and how high they are (0..1); null when they are down */
  hand: {x: number; from: number; h: number} | null; /** where his arms were last, for the body */ arm: number; lean: number
  /** how far each part is on its feet (0..1) */
  lift: [number, number, number]; /** the part that sits down again first tonight, from the second song */ tired: Part | null
  touched: boolean; /** songs the whole end sang, and the ones he held until the drum */ inTime: number; loud: number; roar: number; streak: number; call: ActCall | null; next: () => number}
/** `reach`: how wide his hands gather, in the first song and later; `pull`: how fast they get up; `fall`: how fast they sit again (first song, last song);
 *  `drag`: the share of the glass that is his arms all the way up; `full`: standing; `peak`: the drum's roll; `tire`: after it his arms give; `patience`: a song's length */
export const CHANT = {rounds: 3, reach: [0.6, 0.2] as const, pull: 4.2, fall: [0.05, 0.17] as const, drop: 0.55, drag: 0.3, full: 0.8, lost: 0.5, peak: 1.2, tire: 3.4, patience: 18, restS: 2.3} as const
const AT = [0.18, 0.5, 0.82] as const
/** his place in the row, one step up among them (set.ts → END) */
export const IN_ROW = {u: 0, y: 1.4, v: 5.74} as const

export function chantStart(o: {level: number; act: ChantS['act']; seed: number; lead?: boolean}): ChantS {
  const next = seeded(o.seed)
  return {act: o.act, kind: 'chant', lead: !!o.lead, t: 0, done: false, lv: o.level, limit: 0, assist: false, fx: [], seed: o.seed, round: 0, rounds: CHANT.rounds + (o.level >= 1 ? 1 : 0), phase: 'raise', phaseT: 0,
    hand: null, arm: 0, lean: 0, lift: [0, 0, 0], tired: null, touched: false, inTime: 0, loud: 0, roar: 0.1, streak: 0, call: null, next}
}
const along = (s: Pick<ChantS, 'round' | 'rounds'>): number => s.round / Math.max(1, s.rounds - 1)
/** how much of a part his hands reach: in the first song all of the end, after it only the part in front of them */
export const reachOf = (s: Pick<ChantS, 'round'>, x: number, part: Part): number => { const d = (x - AT[part]) / CHANT.reach[s.round === 0 ? 0 : 1]; return Math.exp(-d * d) }
export const allUp = (s: Pick<ChantS, 'lift'>): boolean => s.lift.every(l => l >= CHANT.full)
/** the part still sitting when the others are up: the picture calls him to it */
export const waiting = (s: ChantS): Part | null => { if (s.phase !== 'raise' || !s.touched || s.done) return null
  const low = s.lift.indexOf(Math.min(...s.lift)) as Part; return s.lift[low]! < CHANT.full && s.lift.some(l => l >= 0.6) ? low : null }
/** the drum has rolled: now they roar for him */
export const ripe = (s: Pick<ChantS, 'phase' | 'phaseT'>): boolean => s.phase === 'hold' && s.phaseT >= CHANT.peak

/** the song is over: the whole end roared, or it died */
function rest(s: ChantS, sang: boolean): ActCue[] {
  const loud = ripe(s)
  s.phase = 'rest'; s.phaseT = 0; s.hand = null
  if (!sang) { s.streak = 0; s.roar = 0.1; s.call = {key: 'story.act3d.call.mixed', at: s.t, good: false}; return ['crowd-murmur'] }
  s.inTime++; s.streak++; if (loud) s.loud++
  s.roar = loud ? 1 : 0.55; s.lift = [1, 1, 1]
  s.call = {key: loud ? 'story.act3d.call.loud' : 'story.act3d.call.early', at: s.t, good: loud}
  if (loud) for (const u of [-3.4, 0, 3.4]) burst(s, 'confetti', {u, y: 4.6, v: 8}, 20)
  return ['crowd-roar']
}
export function chantStep(s: ChantS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], was = s.phaseT
  s.t += dt; s.phaseT += dt
  s.arm += ((s.hand?.h ?? 0) - s.arm) * Math.min(1, dt * 14); s.lean += ((s.hand ? s.hand.x - 0.5 : 0) - s.lean) * Math.min(1, dt * 10)
  if (s.phase === 'raise') {
    const fall = CHANT.fall[0] + (CHANT.fall[1] - CHANT.fall[0]) * along(s)
    for (const k of [0, 1, 2] as const) {
      const by = s.hand ? reachOf(s, s.hand.x, k) : 0, up = s.hand?.h ?? 0
      if (by > 0.2 && up > s.lift[k]) s.lift[k] = Math.min(up, s.lift[k] + CHANT.pull * by * dt * (0.35 + up))
      else if (by < 0.6 || !s.hand) s.lift[k] = Math.max(0, s.lift[k] - (s.hand ? fall : CHANT.drop) * (s.tired === k ? 1.6 : 1) * dt)
    }
    s.roar = 0.1 + 0.45 * (s.lift[0] + s.lift[1] + s.lift[2]) / 3
    if (s.hand && allUp(s)) { s.phase = 'hold'; s.phaseT = 0; ev.push('reveal') }
    // nobody is hurried into the first one; a song he leaves dies on its own
    else if (s.phaseT > CHANT.patience * (s.touched ? 1 : 1.5)) ev.push(...rest(s, false))
  } else if (s.phase === 'hold') {
    // they shake, the drum rolls faster, and then it stops: let go
    s.roar = 0.55 + 0.3 * clamp(s.phaseT / CHANT.peak); s.lift = s.lift.map(l => Math.min(1, l + dt * 0.5)) as ChantS['lift']
    for (const b of [0.3, 0.55, 0.75, 0.92, 1.06]) if (was < b && s.phaseT >= b) ev.push('clap')
    if (was < CHANT.peak && s.phaseT >= CHANT.peak) ev.push('whistle')
    // held too long: his arms give, and one part is down again
    if (s.phaseT > CHANT.tire) { s.phase = 'raise'; s.phaseT = CHANT.patience * 0.4; s.hand = null; s.lift[Math.floor(s.next() * 3) as Part] = CHANT.lost; ev.push('crowd-murmur') }
  } else {
    if (s.phaseT > 0.9) s.lift = s.lift.map(l => Math.max(0, l - 0.75 * dt)) as ChantS['lift']
    if (s.phaseT >= CHANT.restS) {
      s.round++
      if (s.round >= s.rounds) { s.done = true; s.lift = s.inTime ? [1, 1, 1] : [0, 0, 0]; ev.push('objective') }
      else { s.phase = 'raise'; s.phaseT = 0; s.tired = Math.floor(s.next() * 3) as Part; s.roar = 0.1 }
    }
  }
  return ev
}

/** he lets go: a whole end on its feet roars; anything less only sits down again, and nothing is lost */
export function letGo(s: ChantS): ActCue[] {
  if (s.done || !s.hand) return []
  s.hand = null
  return s.phase === 'hold' ? rest(s, true) : []
}
export function chantInput(s: ChantS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}}): ActCue[] {
  if (s.done || s.phase === 'rest') return []
  if (i.k === 'up') return letGo(s)
  if (i.k === 'down' || !s.hand) { s.hand = {x: i.p.x, from: i.p.y, h: 0}; s.touched = true; return ['tick'] }
  // a hand that goes lower than it began takes its beginning with it, so up is always up
  s.hand.from = Math.max(s.hand.from, i.p.y); s.hand.x = i.p.x; s.hand.h = clamp((s.hand.from - i.p.y) / CHANT.drag)
  return []
}
/** the keys and the big buttons: one part gets up at a time; when all of them stand, the same press lets them go */
export function lead(s: ChantS, part: Part): ActCue[] {
  if (s.done || s.phase === 'rest') return []
  s.touched = true
  if (s.phase === 'hold') return ripe(s) ? letGo(s) : []
  s.hand = {x: AT[part], from: 0.8, h: 1}; s.lift[part] = Math.min(1, s.lift[part] + 0.5)
  return ['clap']
}
/** the tap way: the part that sits lowest, until they all stand (it counts, at most two stars) */
export function chantTap(s: ChantS): ActCue[] { s.assist = true; return lead(s, s.lift.indexOf(Math.min(...s.lift)) as Part) }
export const chantStars = (s: ChantS): Stars => capped(s, (s.inTime >= s.rounds && s.loud >= s.rounds - 1 ? 3 : s.inTime >= s.rounds - 1 ? 2 : s.inTime >= 1 ? 1 : 0) as Stars)
/** where the ghost of a finger is while nobody has touched it: up the middle, and from the second song across the end as well */
export const ghostHand = (s: ChantS): {x: number; y: number} | null => { if (s.hand || s.phase !== 'raise' || (s.touched && s.phaseT < 4)) return null
  const k = (s.phaseT * 0.6) % 1.3, up = clamp(k / 0.6); return {x: s.round === 0 ? 0.5 : 0.22 + 0.56 * clamp((k - 0.5) / 0.6), y: 0.72 - 0.34 * up} }

/** in the row he faces the pitch (and us): the same hands, seen from in front */
function rowHero(s: ChantS): ArenaActor {
  const won = (s.phase === 'rest' && s.roar > 0.3 && s.phaseT > 0.05) || (s.done && s.inTime > 0), a = s.arm, l = s.lean, y = IN_ROW.y
  return {at: {...IN_ROW}, face: Math.PI + l * 0.5, pose: {speed: 0, celebrate: won, joy: 0.4 + 0.6 * s.roar, mood: s.roar > 0.6 ? 'laugh' : 'smile', crouch: 0,
    ...(!won && a > 0.03 ? {reachR: {u: -0.36 + l * 0.6, y: y + 0.95 + 0.98 * a, v: IN_ROW.v - 0.42 + 0.12 * a}, reachL: {u: 0.36 + l * 0.6, y: y + 0.95 + 0.98 * a, v: IN_ROW.v - 0.42 + 0.12 * a}} : {})}}
}

/** the ones he stands among, near enough to be seen as people: real bodies on their own steps (stage.ts makes them), who come in one by one */
const BESIDE = [{u: 0.98, step: 0, at: 0.35}, {u: -0.5, step: 1, at: 0.2}, {u: 0.44, step: 1, at: 0.5}, {u: 1.4, step: 1, at: 0.7}, {u: -1.5, step: 1, at: 0.62}, {u: 0.02, step: 2, at: 0.4}] as const
function rowFans(s: ChantS): (ArenaActor & {who: string})[] {
  return BESIDE.map((b, i) => { const in_ = s.lift[1] > b.at, hop = in_ ? Math.abs(Math.sin(s.t * 7 + i * 1.3)) * 0.1 * Math.max(0.4, s.roar) : 0
    return {who: `row:${i}`, at: {u: b.u, y: IN_ROW.y + b.step * 0.4 + hop, v: IN_ROW.v + b.step * 0.8}, face: Math.PI + (i % 2 ? 0.1 : -0.1), pose: {speed: 0, celebrate: in_, joy: in_ ? 0.6 + 0.4 * s.roar : 0.1, mood: in_ ? 'laugh' : 'warm'}} })
}

export const CHANT_DEF: Act3dDef<ChantS> = {
  kind: 'chant',
  start: o => chantStart({level: o.level, act: o.act, seed: o.seed, lead: o.v === 'lead'}),
  step: chantStep,
  input: chantInput,
  tap: chantTap,
  stars: chantStars,
  result: s => { const st = chantStars(s); return resultOf(st, {'script:F09:echo': s.inTime}) },
  words: s => ({goal: `story.act3d.chant.goal.${s.done ? 'done' : s.phase === 'hold' && ripe(s) ? 'now' : s.phase}`, hint: 'story.act3d.chant.hint'}),
  meter: s => clamp((s.round + (s.phase === 'rest' ? 1 : 0)) / s.rounds),
  plane: () => null,
  score: s => s.streak,
  scene: s => ({k: 'chant', row: !s.lead, lift: [...s.lift], roar: s.roar, call: false, wait: waiting(s), drum: s.phase === 'hold' ? clamp(0.4 + 0.6 * Math.abs(Math.sin(s.phaseT * (8 + 6 * s.phaseT)))) : 0}),
  // his arms are the finger: they go up with it and toward the part he calls; when he lets go both are thrown up
  hero: s => { if (!s.lead) return rowHero(s)
    const won = (s.phase === 'rest' && s.roar > 0.3 && s.phaseT > 0.05) || (s.done && s.inTime > 0), a = s.arm, l = s.lean
    return {at: {u: 0, y: 0, v: 0}, face: s.done && s.inTime > 0 ? Math.PI - 0.12 /* they sing it alone now: he turns his back on them and looks at us */ : -l * 0.7, pose: {speed: 0, celebrate: won, gesture: null, joy: 0.4 + 0.6 * s.roar, mood: s.roar > 0.6 ? 'laugh' : 'smile', scarfUp: false, crouch: !won && s.phase === 'raise' ? 0.12 * (1 - a) : 0,
      ...(!won && a > 0.03 ? {reachR: {u: 0.36 + l * 0.7, y: 0.95 + 0.98 * a, v: 0.42 - 0.12 * a}, reachL: {u: -0.36 + l * 0.7, y: 0.95 + 0.98 * a, v: 0.42 - 0.12 * a}} : {})}} },
  cast: s => { if (!s.lead) return [...rowFans(s), {who: 'mate', at: {...IN_ROW, u: -0.95}, face: Math.PI - 0.12, pose: {speed: 0, celebrate: s.lift[1] > 0.5, joy: s.roar, mood: s.roar > 0.5 ? 'laugh' : 'smile'}}]
    const hit = s.phase === 'hold' && !ripe(s) ? Math.abs(Math.sin(s.phaseT * 9)) : 0
    return [{who: 'mate', at: {u: 1.35, y: 0, v: 1.1}, face: -0.05, pose: {speed: 0, effort: hit, joy: s.done && !s.inTime ? 1 : s.roar, mood: s.done && !s.inTime ? 'laugh' : 'smile', grip: 1, reachR: {u: 1.5, y: 1.0 + 0.4 * (1 - hit), v: 1.5}, reachL: {u: 1.18, y: 1.4 - 0.35 * (1 - hit), v: 1.5}}}] },
  // the lens rises with them
  cam: (s, aspect) => { const up = (s.lift[0] + s.lift[1] + s.lift[2]) / 3, tall = aspect < 1
    // in the row: in front of him, his face and the people round him; it backs off as they join, until the whole end is in it
    if (!s.lead) return {at: {u: tall ? 0.25 : 0.7, y: 2.75 + 0.35 * up, v: IN_ROW.v - (tall ? 4.1 : 3.9) - 1.9 * up}, look: {u: 0, y: 2.75 + 0.35 * up, v: IN_ROW.v + 0.6}, fov: (tall ? 58 : 46) + 4 * s.roar, rate: 3}
    return {at: {u: aspect < 1 ? -0.35 : -1, y: (aspect < 1 ? 2.35 : 2.2) - 0.35 * up, v: aspect < 1 ? -5.1 : -4.4}, look: {u: 0, y: (aspect < 1 ? 1.75 : 2.4) + 0.5 * up, v: 9}, fov: (aspect < 1 ? 62 : 48) + 4 * s.roar, rate: 6}},
}
