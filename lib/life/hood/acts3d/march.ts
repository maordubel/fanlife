/**
 * LIFE · the acts in the street — THE WALK UP (owner, 23.12.2026: the march, and the people really walk behind him). His
 * thumb is the drum: the street walks at the speed he beats it. A steady slow hand keeps them close and loud, and a loud
 * street pulls people out of the side roads; a hurried hand stretches it until the back cannot hear him; no hand at all
 * and everybody stands, which is what a red light asks for. A finger held down is his palm in the air: quiet, past the
 * hospital. The number that reaches the gate is the number standing beside him in the end.
 *
 *   dad    he is eight: the drum is somebody else's, and he claps with it, his other hand in his father's. No fire here.
 *          Half way the drum and his father's hand stop: he keeps it alone, and on his ninth clap they come back in on HIS beat
 *   crew   the beat is his (from `the-road` on)
 *   fire   the same, grown (`FIRE_AGE`): one moment to light them, and they burn fourteen seconds: they should reach the gate
 *
 * The people are places in a column, never a flock: each walks to his own, so nobody can be stuck.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {capped, clamp, lerp, resultOf, seeded, type Act3dDef, type Act3dState, type ActCall, type ArenaActor, type ArenaCam, type L3, type MarchScene, type Stars, type Touch3} from './types'

export const MARCH_WALK = 'march-walk' as unknown as ActId
export const FIRE_AGE = 18
export type MarchWay = 'dad' | 'crew' | 'fire'
export type Walker = {t0: number; side: 1 | -1; shirt: number; seed: number; left: number}
export type MarchS = Act3dState & {
  way: MarchWay; along: number; len: number; v: number; beats: number[]; beatAt: number; tight: number; loud: number; people: Walker[]; most: number
  /** the side roads he has passed, the crossing and its light, the hospital's stretch */
  roads: readonly number[]; passed: number; cross: number; redFor: number; crossed: number | null; ward: readonly [number, number]; woke: number; hushed: boolean
  press: {s: number; p: {x: number; y: number}; held: boolean} | null; key: boolean; lit: number | null; over: number; call: ActCall | null; bark: {key: string; at: number} | null
  /** eight years old: how many claps fell with the drum */
  drumT: number; hits: number; misses: number; last: number
  /** his father has stopped to listen: since when, how many claps he has kept alone, and when they came back in */
  solo: {at: number; n: number; back: number | null} | null
}
/** a walking beat: seconds between two strikes */
export const WALK = {slow: 0.95, fast: 0.52, sweet: 0.7, pace: 1.55, stop: 1.25, len: 92, burn: 14, start: 8, group: 8, limit: 105, red: 5.5, cross: 28, ward: [50, 62] as const, gate: 7, dadBeat: 0.72, window: 0.17, /** the ninth is not his alone; `wait`: how long his father listens to nothing */ solo: 9, wait: 11} as const

export function marchStart(o: {act?: ActId; seed: number; level?: number; v?: string}): MarchS {
  const r = seeded(o.seed * 17 + 9), way: MarchWay = o.v === 'dad' ? 'dad' : o.v === 'fire' ? 'fire' : 'crew', dad = way === 'dad', shift = (r() - 0.5) * 5
  const person = (t0: number, i: number): Walker => ({t0, side: i % 2 ? 1 : -1, shirt: Math.floor(r() * 8), seed: r(), left: 0})
  return {act: o.act ?? MARCH_WALK, kind: 'march', t: 0, done: false, lv: o.level ?? 0, limit: WALK.limit, assist: false, fx: [], seed: o.seed, way, along: 0, len: dad ? 62 : WALK.len, v: 0, beats: [], beatAt: -9, tight: 1, loud: 0.2,
    people: Array.from({length: dad ? 22 : WALK.start}, (_, i) => person(-9, i)), most: 0, roads: dad ? [14, 34] : [15, 42, 72], passed: 0, cross: dad ? 1e9 : WALK.cross + shift, redFor: WALK.red + (o.level ?? 0) * 0.7, crossed: null, ward: dad ? [1e9, 1e9] : [WALK.ward[0] + shift, WALK.ward[1] + shift], woke: 0, hushed: false,
    press: null, key: false, lit: null, over: 0, call: null, bark: null, drumT: 1.2, hits: 0, misses: 0, last: -9, solo: null}
}
const here = (s: MarchS): Walker[] => s.people.filter(p => !p.left)
export const walking = (s: MarchS): number => here(s).length
/** the seconds between his strikes now (null: he has stopped) */
export function gapOf(s: MarchS): number | null { const b = s.beats; if (!b.length || s.t - b[b.length - 1]! > WALK.stop) return null; if (b.length < 2) return WALK.sweet; const n = b.slice(-4); return Math.max((n[n.length - 1]! - n[0]!) / (n.length - 1), s.t - n[n.length - 1]!) }
export const paceOf = (gap: number | null): number => (gap === null ? 0 : clamp(WALK.pace * (WALK.sweet / gap), 0.9, 3.4))
export const hushing = (s: MarchS): boolean => s.key || (!!s.press?.held)
export const inWard = (s: MarchS): boolean => s.along > s.ward[0] && s.along < s.ward[1]
export const isRed = (s: MarchS): boolean => s.crossed === null && s.along > s.cross - 9 && s.along < s.cross
const quiet = (s: MarchS, a: number) => a > s.ward[0] - 1 && a < s.ward[1]
const say = (s: MarchS, key: string) => { s.bark = {key: `story.act3d.march.say.${key}`, at: s.t} }

/** nobody claps but him */
export const alone = (s: Pick<MarchS, 'solo'>): boolean => !!s.solo && s.solo.back === null
/** they come back in, and the drum takes its time from his hands */
function together(s: MarchS): ActCue[] { s.solo!.back = s.t; s.drumT = s.t + WALK.dadBeat; s.loud = clamp(s.loud + 0.3); return ['clap', 'crowd-roar'] }

export function strike(s: MarchS): ActCue[] {
  if (s.done || s.over) return []
  s.beatAt = s.t
  if (s.way === 'dad') {
    // with the drum: how far from a strike of it; alone: how even it is with his own last clap
    const mine = alone(s), to = (s.drumT - s.t) % WALK.dadBeat, off = mine ? (s.solo!.n ? Math.abs(s.t - s.last - WALK.dadBeat) : 0) : Math.min(to, WALK.dadBeat - to), ok = off < WALK.window || s.assist; s.last = s.t
    if (mine && ++s.solo!.n >= WALK.solo) { s.hits++; return together(s) }
    if (ok) { s.hits++; s.loud = clamp(s.loud + 0.06) } else { s.misses++; s.loud = clamp(s.loud - 0.05) } return ok ? ['clap'] : ['tick']
  }
  s.beats.push(s.t); if (s.beats.length > 8) s.beats.shift()
  if (inWard(s) && !s.assist) { s.woke++; s.loud = clamp(s.loud - 0.12); if (s.woke === 3) { s.call = {key: 'story.act3d.call.woke', at: s.t, good: false}; leave(s, 5) } }
  return ['drum']
}
export function lightUp(s: MarchS): ActCue[] { if (s.way !== 'fire' || s.lit !== null || s.over || s.done) return []; s.lit = s.t; s.call = {key: 'story.act3d.call.fire', at: s.t, good: true}; return ['gauge-up'] }
const leave = (s: MarchS, n: number) => { for (const p of here(s).slice(-n)) p.left = s.t }
const join = (s: MarchS, n: number) => { const r = seeded(s.seed * 31 + s.people.length); for (let i = 0; i < n && here(s).length < 56; i++) s.people.push({t0: s.t + i * 0.18, side: r() < 0.5 ? -1 : 1, shirt: Math.floor(r() * 8), seed: r(), left: 0}) }

export function marchStep(s: MarchS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt
  if (s.press && !s.press.held && s.t - s.press.s > 0.26) s.press.held = true
  if (s.over) { s.v = Math.max(0, s.v - 1.6 * dt); s.along += s.v * dt; if (s.t - s.over > 2.6) s.done = true; return ev }
  if (s.assist) pilot(s, ev)
  const dad = s.way === 'dad', gap = gapOf(s), hush = hushing(s)
  /* how fast the street goes, and what that does to it */
  if (dad) {
    if (!s.solo && s.along >= s.len / 2 && !s.over) { s.solo = {at: s.t, n: 0, back: null}; say(s, 'listen') }
    // he waits for it; if nothing comes he begins again himself
    if (alone(s) && s.t - s.solo!.at > WALK.wait) ev.push(...together(s))
    while (s.t >= s.drumT) { s.drumT += WALK.dadBeat; if (!alone(s)) ev.push('drum') }
    if (s.t - s.last > 2.2) s.loud = clamp(s.loud - 0.05 * dt)
  }
  const target = dad ? 1.35 : hush && !isRed(s) ? 1.5 : paceOf(gap)
  s.v += clamp((target - s.v) * 3, -2.6, 2) * dt; s.along += Math.max(0, s.v) * dt
  const good = dad ? s.loud > 0.4 : gap !== null && gap >= WALK.fast && gap <= WALK.slow
  s.tight = clamp(s.tight + (s.v > 2.1 ? -0.16 : s.v < 0.3 ? 0.2 : 0.1) * dt)
  if (!dad) s.loud = clamp(s.loud + (hush ? -0.3 : good ? 0.085 : gap === null ? (isRed(s) ? -0.03 : -0.16) : -0.06) * dt)
  if (!dad && s.v > 2.1 && s.tight < 0.35 && Math.floor(s.t * 1.2) !== Math.floor((s.t - dt) * 1.2)) { leave(s, 1); ev.push('gauge-down') }
  /* the side roads: a street that sings gets bigger */
  const next = s.roads[s.passed]
  if (next !== undefined && s.along > next) { s.passed++; const n = Math.round(WALK.group * clamp(0.15 + s.loud * 0.75 + s.tight * 0.35 - 0.1)) + (s.lit !== null ? 2 : 0); join(s, n); if (n >= 5 && !alone(s)) { say(s, `more${s.passed % 2}`); ev.push('keep') } }
  /* the crossing: he has to let the street stand until it turns */
  if (s.crossed === null && s.along >= s.cross - 9 && s.redFor > 0) { if (s.redFor === WALK.red + s.lv * 0.7) say(s, 'red'); if (s.v < 0.45) s.redFor -= dt; else if (s.along >= s.cross) { s.crossed = s.t; leave(s, 7); s.tight = Math.min(s.tight, 0.4); s.call = {key: 'story.act3d.call.cut', at: s.t, good: false}; ev.push('bounce') } if (s.redFor <= 0) { s.crossed = s.t; s.tight = 1; s.call = {key: 'story.act3d.call.green', at: s.t, good: true}; ev.push('keep') } }
  /* past the hospital */
  if (!dad && !s.hushed && s.along > s.ward[0] - 5) { s.hushed = true; say(s, 'hush') }
  if (!dad && s.along > s.ward[1] && s.along - s.v * dt <= s.ward[1] && s.woke < 3) { s.call = {key: 'story.act3d.call.quiet', at: s.t, good: true}; s.loud = clamp(s.loud + 0.3); ev.push('keep') }
  s.most = Math.max(s.most, walking(s))
  if (s.along >= s.len || s.t >= s.limit) { s.over = s.t; const ok = s.along >= s.len; if (ok && fireAtGate(s)) join(s, 4); s.call = {key: ok ? 'story.act3d.call.gate' : 'story.act3d.call.late', at: s.t, good: ok}; /* they roar only when he brought them in */ if (!ok) ev.push('bounce'); else if (marchStars(s) >= 2) ev.push('crowd-roar'); ev.push('objective') }
  return ev
}
export const fireAtGate = (s: MarchS): boolean => s.lit !== null && (s.over || s.t) - s.lit < WALK.burn
function pilot(s: MarchS, ev: ActCue[]): void {
  s.key = s.way !== 'dad' && s.along > s.ward[0] - 1.5 && s.along < s.ward[1]
  if (s.way === 'dad') { if (s.t - s.beatAt > WALK.dadBeat) ev.push(...strike(s)); return }
  if (s.key || (isRed(s) && s.redFor > 0)) return
  if (s.t - s.beatAt >= WALK.sweet) ev.push(...strike(s))
  if (s.along > s.len - 13) ev.push(...lightUp(s))
}
export function marchInput(s: MarchS, i: Touch3): ActCue[] {
  if (s.done || s.over) return []
  if (i.k === 'down') { s.press = {s: s.t, p: i.p, held: false}; return s.way === 'dad' ? strike(s) : [] }
  const p = s.press; if (!p) return []
  if (i.k === 'move') { if (s.way === 'fire' && p.p.y - i.p.y > 0.12) { s.press = null; return lightUp(s) } return [] }
  s.press = null
  // the strike is where the finger leaves (a finger that stays is the open palm); it is dated when it came down
  if (p.held || s.way === 'dad') return []
  const ev = strike(s); if (s.beats.length) s.beats[s.beats.length - 1] = p.s; return ev
}
export function marchKey(s: MarchS, id: string, on: boolean): ActCue[] { if (id === 'hush') { s.key = on; return [] } return !on ? [] : id === 'light' ? lightUp(s) : strike(s) }
export function marchTap(s: MarchS): ActCue[] { s.assist = true; return ['tick'] }
export function marchStars(s: MarchS): Stars {
  if (!s.over || s.along < s.len) return 0
  if (s.way === 'dad') { const k = s.hits / Math.max(1, s.hits + s.misses); return capped(s, (s.hits < 6 ? 1 : k > 0.72 && s.hits > 24 ? 3 : 2) as Stars) }
  const n = walking(s); return capped(s, (n >= 24 ? (s.way === 'fire' && !fireAtGate(s) ? 2 : 3) : n >= 13 ? 2 : n >= 4 ? 1 : 0) as Stars)
}

/* ─── the picture ─── */
const spot = (s: MarchS, i: number, p: Walker): L3 => {
  const wide = s.way === 'dad' ? 5 : 5, row = Math.floor(i / wide), col = (i % wide) - (wide - 1) / 2, loose = 1 + (1 - s.tight) * 1.5
  const to = {u: col * 0.98 + (p.seed - 0.5) * 0.34, y: 0, v: -1.7 - row * 1.05 * loose - (Math.abs(col) * 0.18 + p.seed * 0.3)}
  const k = clamp((s.t - p.t0) / 3), e = k * k * (3 - 2 * k), gone = p.left ? clamp((s.t - p.left) / 2.5) : 0
  return {u: lerp(p.side * 7.5, to.u, e) + p.side * gone * 7, y: 0, v: lerp(to.v - 1, to.v, e) - gone * 5}
}
const beatK = (s: MarchS) => clamp(1 - (s.t - s.beatAt) / 0.26)
/** they came with him: arms go up at the gate only when there is a march behind him */
const glad = (s: MarchS): boolean => !!s.over && marchStars(s) >= 2
export function marchHero(s: MarchS): ArenaActor {
  const b = beatK(s), end = !!s.over, up = hushing(s), solo = alone(s), dad = s.way === 'dad', held = s.lit !== null && s.t - s.lit < WALK.burn
  if (dad) return {at: {u: 0.2, y: 0, v: 0}, face: 0, pose: {speed: s.v, mood: solo ? 'neutral' : glad(s) || s.loud > 0.55 ? 'laugh' : 'smile', joy: solo ? 0 : s.loud, celebrate: glad(s), ...(end ? {} : {grip: 0.8, joins: {hand: 'l' as const, over: false}, reachL: {u: -0.24, y: 0.88, v: 0.06}, reachR: {u: 0.5 - 0.2 * b, y: 1.05 + 0.12 * b, v: 0.34}})}}
  const hit = {u: 0.16, y: 1.16 - 0.17 * b, v: 0.46}
  return {at: {u: 0, y: 0, v: 0}, face: 0, pose: {speed: s.v, mood: end ? (glad(s) ? 'laugh' : 'worried') : up ? 'neutral' : s.loud > 0.5 ? 'laugh' : 'smile', joy: s.loud, grip: 1, celebrate: glad(s) && s.way !== 'fire',
    ...(end && s.way !== 'fire' ? {} : {reachR: up ? {u: 0.34, y: 2.02, v: 0.12} : held ? {u: 0.42, y: 2.08, v: 0.1} : hit, reachL: held && !up ? {u: 0.1, y: 1.14 - 0.15 * b, v: 0.44} : {u: -0.2, y: 1.12, v: 0.42}})}}
}
export function marchCast(s: MarchS): (ArenaActor & {who: string})[] {
  const end = !!s.over, solo = alone(s), sing = hushing(s) || inWard(s) || solo ? 0 : s.loud
  // his free hand claps on the drum; when it stops he looks down, and listens
  const k = clamp(1 - (WALK.dadBeat - (s.drumT - s.t)) / 0.26)
  if (s.way === 'dad') return [{who: 'dad', at: {u: -0.5, y: 0, v: 0.02}, face: 0, pose: {speed: s.v, mood: !solo && s.loud > 0.4 ? 'laugh' : 'smile', joy: sing, lookDown: solo ? 0.45 : 0, ...(end ? {celebrate: glad(s)} : {grip: 0.8, joins: {hand: 'r' as const, over: true}, reachR: {u: -0.24, y: 0.88, v: 0.06}, ...(solo ? {} : {reachL: {u: -0.8 + 0.2 * k, y: 1.18 + 0.1 * k, v: 0.36}})})}}]
  return [{who: 'mate', at: {u: -1.05, y: 0, v: -0.35}, face: 0, pose: {speed: s.v, mood: sing > 0.4 ? 'laugh' : 'smile', joy: sing, celebrate: glad(s)}}, {who: 'row:1', at: {u: 1.1, y: 0, v: -0.55}, face: 0, pose: {speed: s.v, mood: 'smile', joy: sing, celebrate: glad(s), scarfUp: !end && sing > 0.6}}]
}
export function marchScene(s: MarchS): MarchScene {
  let i = 0; const burn = s.lit === null ? 0 : clamp(1 - Math.max(0, s.t - s.lit - WALK.burn + 2) / 2) * clamp((s.t - s.lit) / 0.4), hush = hushing(s) || inWard(s) || alone(s)
  const crowd = s.people.filter(p => !p.left || s.t - p.left < 2.5).map(p => { const n = p.left ? i : i++; return {at: spot(s, n, p), who: Math.floor(p.seed * 9), up: !hush && (s.loud > 0.55 ? p.seed < s.loud : !!s.over), k: hush ? 0 : clamp(s.loud * (0.6 + p.seed)), shirt: p.shirt} })
  const signs: {k: 'red' | 'green' | 'hush' | 'gate'; v: number}[] = [{k: s.crossed === null ? 'red' : 'green', v: s.cross - s.along}, {k: 'hush', v: s.ward[0] - s.along}, {k: 'gate', v: s.len + 5 - s.along}]
  return {k: 'march', along: s.along, crowd, signs: signs.filter(x => x.v > -45 && x.v < 60), flares: burn > 0 ? [{at: {u: 0.42, y: 2.1, v: 0.1}, lit: burn}, ...[3, 9, 16].filter(n => n < crowd.length).map(n => ({at: {...crowd[n]!.at, y: 2.15}, lit: burn}))] : [], beat: beatK(s), loud: s.loud, drum: s.way !== 'dad'}
}
export function marchCam(s: MarchS, aspect: number): ArenaCam {
  const tall = aspect < 1, end = s.over ? clamp((s.t - s.over) / 2) : 0, small = s.way === 'dad'
  // (the lens stays on the street's side of the gate: past it, its beam is across his face)
  // in front of him, walking backwards: his face, and the street growing behind it
  return small ? {at: {u: 0.9, y: lerp(1.55, 2.2, end), v: lerp(3.9, 4.2, end)}, look: {u: -0.15, y: 1.05, v: -2}, fov: tall ? 54 : 42, rate: 3} : {at: {u: lerp(0.8, 0.45, end), y: lerp(3.1, 2.9, end), v: lerp(tall ? 5.6 : 5.4, 4.2, end)}, look: {u: 0, y: lerp(0.5, 0.75, end), v: -2.6}, fov: tall ? 54 : 42, rate: 3}
}
export const MARCH_DEF: Act3dDef<MarchS> = {
  kind: 'march', start: marchStart, step: marchStep, input: marchInput, tap: marchTap, stars: marchStars,
  result: s => { const st = marchStars(s); return s.over ? resultOf(st, {'act:march-walk:street': st === 3 ? 'full' : st ? 'some' : 'none', ...(st && s.way !== 'dad' ? {'crew:day:march': true, 'ultras:march': walking(s) + 1} : {})}) : resultOf(0, {}) },
  words: s => ({goal: `story.act3d.march.goal.${alone(s) ? 'alone' : s.way === 'dad' ? 'dad' : isRed(s) ? 'red' : inWard(s) ? 'hush' : s.way === 'fire' && s.lit === null && s.along > s.len - 26 ? 'fire' : 'walk'}`, hint: `story.act3d.march.hint${s.way === 'dad' ? '.dad' : ''}`}),
  say: s => (s.bark && s.t - s.bark.at < 2.2 ? {key: s.bark.key, who: s.way === 'dad' ? 'dad' : 'mate'} : s.t < 2.6 ? {key: `story.act3d.march.say.${s.way === 'dad' ? 'dad' : 'first'}`, who: s.way === 'dad' ? 'dad' : 'mate'} : null),
  meter: s => clamp(s.along / s.len), plane: () => null, score: s => (s.way === 'dad' ? s.hits : walking(s) + 1), clock: s => (s.way === 'dad' ? 16 * 60 + 10 : 18 * 60 + 25),
  scene: marchScene, hero: marchHero, cast: marchCast, cam: marchCam,
}
