/**
 * LIFE · the acts in the street — THE CONVOY (owner, 23.12.2026: the motorcycle parade, rebuilt, and the short cut through
 * the market). His thumb is the throttle: up the glass is faster, down is slower, to the side is where he rides; a tap is
 * the horn. He is not racing anybody. Everything that counts is behind him: the gaps open when he pulls away hard, a light
 * cuts the column in two, a bend taken fast throws the last ones wide, and the horn with a slow hand brings them back.
 * On the way more of them wait at the kerb and join a column that passes slowly enough to be joined.
 *
 *   parade  the road to the ground: lights, bends, riders at the kerb
 *   market  the main road is shut: his mate says the way once (left at the fruit, right at the bottles), then it is up to
 *           him, with the last ones on the edge of their nerves: every jerk of the hand costs one of them
 *
 * Everything is told in the leader's own frame (he is always at the origin), so the road comes to him.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type Act3dDef, type Act3dState, type ActCall, type ArenaActor, type ArenaCam, type ConvoyScene, type L3, type Stars, type Touch3} from './types'

export const CONVOY_RIDE = 'convoy-ride' as unknown as ActId
export type Rider = {s: number; x: number; v: number; who: number; state: 'kerb' | 'in' | 'lost' | 'home'; lean: number; slot: number; nerve: number; boost: number}
export type Bend = {a: number; b: number; k: number}
export type Light = {s: number; off: number; go: number; stop: number}
export type Fork = {s: number; mark: 'fruit' | 'bottles' | 'tyres'; way: -1 | 1; took: -1 | 0 | 1}
export type Thing = {s: number; x: number; k: 'car' | 'cart'; hit: boolean}
export type ConvoyS = Act3dState & {
  market: boolean; len: number; s: number; x: number; v: number; want: number; wantX: number; hand: {x: number; y: number; t: number; far: number; v0: number; x0: number} | null
  bends: readonly Bend[]; lights: readonly Light[]; forks: Fork[]; things: Thing[]; riders: Rider[]; horn: number; horns: number; most: number; lost: number; wrong: number; bump: number; jerk: number; over: number; keys: string[]; call: ActCall | null; said: number; bark: {key: string; at: number} | null
}
export const RIDE = {max: 13, easy: 7, gap: 3.1, lost: 15, join: 7.6, half: 2.7, lens: 34, parade: 520, market: 250, limit: 88, bendV: 8.2, cross: 7, horn: 5, tile: 8} as const

export function convoyStart(o: {act?: ActId; seed: number; level?: number; v?: string}): ConvoyS {
  const market = o.v === 'market', lv = o.level ?? 0, r = seeded(o.seed * 13 + 5), len = market ? RIDE.market : RIDE.parade, flip = r() < 0.5 ? -1 : 1
  const bends: Bend[] = market ? [] : [{a: 92, b: 124, k: 0.021 * flip}, {a: 218, b: 256, k: -0.024 * flip}, {a: 372, b: 404, k: 0.026 * flip}]
  const lights: Light[] = market ? [] : [{s: 74, off: r() * 3, go: 8.5 - lv, stop: 6}, {s: 196, off: 3 + r() * 4, go: 8 - lv, stop: 6.5}, {s: 334, off: 1 + r() * 5, go: 7.5 - lv, stop: 7}]
  const marks = (['fruit', 'bottles', 'tyres'] as const).map(m => ({m, k: r()})).sort((a, b) => a.k - b.k).map(x => x.m), ways = [r() < 0.5 ? -1 : 1, r() < 0.5 ? -1 : 1, 0] as (-1 | 0 | 1)[]; ways[2] = ways[0] === ways[1] ? (-ways[0]! as -1 | 1) : r() < 0.5 ? -1 : 1
  const forks: Fork[] = market ? [70, 134, 198].map((s, i) => ({s, mark: marks[i]!, way: ways[i] as -1 | 1, took: 0})) : []
  if (market) forks.forEach(f => bends.push({a: f.s + 6, b: f.s + 30, k: -0.05 * f.way}))
  // what stands in the road: a van unloading, a hand cart; never where the column has to stop or choose
  const things: Thing[] = []
  for (let s = 40; s < len - 40; s += market ? 32 : 46) { const at = s + r() * 8; if (lights.some(l => Math.abs(l.s - at) < 20) || forks.some(f => at > f.s - 16 && at < f.s + 14)) continue; things.push({s: at, x: (r() < 0.5 ? -1 : 1) * 1.55, k: market || r() < 0.4 ? 'cart' : 'car', hit: false}) }
  const start = market ? 8 : 4, kerb = market ? 0 : 7, riders: Rider[] = Array.from({length: start + kerb}, (_, i) => i < start
    ? {s: -RIDE.gap * (Math.floor(i / 2) + 1) + (i % 2 ? -0.9 : 0), x: i % 2 ? 0.8 : -0.8, v: 0, who: i, state: 'in' as const, lean: 0, slot: i, nerve: market ? 0.15 * r() + 0.04 * i : 0, boost: 0}
    : {s: 34 + ((i - start) * (len - 130)) / kerb + r() * 14, x: (i % 2 ? 1 : -1) * (RIDE.half + 0.75), v: 0, who: i, state: 'kerb' as const, lean: 0, slot: -1, nerve: 0, boost: 0})
  return {act: o.act ?? CONVOY_RIDE, kind: 'convoy', t: 0, done: false, lv, limit: market ? 62 : RIDE.limit, assist: false, fx: [], seed: o.seed,
    market, len, s: 0, x: 0, v: 0, want: 0, wantX: 0, hand: null, bends, lights, forks, things, riders, horn: -9, horns: 0, most: start, lost: 0, wrong: 0, bump: -9, jerk: 0, over: 0, keys: [], call: null, said: -1, bark: null}
}
export const red = (l: Light, t: number): boolean => (t + l.off) % (l.go + l.stop) >= l.go
export const together = (s: ConvoyS): Rider[] => s.riders.filter(r => r.state === 'in')
const turnAt = (s: ConvoyS, d: number) => s.bends.find(b => d > b.a && d < b.b)?.k ?? 0
export function horn(s: ConvoyS): ActCue[] {
  if (s.done || s.over || s.t - s.horn < 0.6) return []
  s.horn = s.t; s.horns++
  // whoever hears it: the lost ones come after him, the ones at the kerb look up
  for (const r of s.riders) if (r.state === 'lost' && s.s - r.s < 95) { r.state = 'in'; r.boost = RIDE.horn; s.bark = {key: 'story.act3d.convoy.say.back', at: s.t} }
  if (s.market) for (const r of together(s)) r.nerve = Math.max(0, r.nerve - 0.1)
  reslot(s); return ['beep']
}
const reslot = (s: ConvoyS) => together(s).sort((a, b) => b.s - a.s).forEach((r, i) => { r.slot = i })

export function convoyStep(s: ConvoyS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt
  if (s.over) { s.v = Math.max(0, s.v - 7 * dt); s.s += s.v * dt; ride(s, dt); if (s.t - s.over > 2.2) s.done = true; return ev }
  /* the hand */
  if (s.assist) pilot(s)
  else if (s.keys.length) { const k = (a: string) => s.keys.includes(a); s.want = clamp(s.want + ((k('gas') ? 1 : 0) - (k('brake') ? 1.6 : 0)) * 5.5 * dt, 0, RIDE.max); s.wantX = clamp(s.wantX + ((k('right') ? 1 : 0) - (k('left') ? 1 : 0)) * 3.4 * dt, -RIDE.half + 0.5, RIDE.half - 0.5) }
  const a = clamp((s.want - s.v) * 2.4, -9, 4.6), was = s.v; s.v = Math.max(0, s.v + a * dt); if (s.t - s.bump < 0.9) s.v = Math.min(s.v, 3.5)
  s.jerk = lerp(s.jerk, Math.abs(s.v - was) / dt, Math.min(1, dt * 4))
  const from = s.s; s.s += s.v * dt
  s.x += clamp((s.wantX - s.x) * 3.2, -3.4, 3.4) * Math.min(1, s.v / 2.5) * dt
  /* what stands in the road */
  for (const q of s.things) if (!q.hit && Math.abs(q.s - s.s) < 1.3 && Math.abs(q.x - s.x) < 0.95) { q.hit = true; s.bump = s.t; s.v = Math.min(s.v, 2.5); burst(s, 'spark', {u: (q.x - s.x) / 2, y: 0.5, v: 0.8}, 12); ev.push('bounce'); for (const r of together(s)) r.nerve += 0.22 }
  /* a fork: the stall stands in the middle, and he goes round it on the side he believes */
  for (const f of s.forks) if (from < f.s && s.s >= f.s) { f.took = s.x < 0 ? -1 : 1
    if (f.took === f.way) { s.call = {key: 'story.act3d.call.right', at: s.t, good: true}; ev.push('keep') }
    else { s.wrong++; s.call = {key: 'story.act3d.call.deadend', at: s.t, good: false}; ev.push('bounce'); s.v = 0; s.want = Math.min(s.want, 3); s.t += 4; for (const r of together(s)) r.nerve += 0.3; s.wantX = 0; f.took = f.way } }
  if (s.market && s.said < 2 && s.t > 1.2 + 2.1 * (s.said + 1)) { s.said++; const f = s.forks[s.said]!; s.bark = {key: `story.act3d.convoy.say.${f.mark}.${f.way < 0 ? 'left' : 'right'}`, at: s.t} }
  /* the horn at the kerb and the ones who fall in */
  for (const r of s.riders) if (r.state === 'kerb') { const d = s.s - r.s; if (d > 2 && d < 14 && s.v < RIDE.join) { r.state = 'in'; r.boost = 2.5; reslot(s); ev.push('keep'); s.bark = {key: `story.act3d.convoy.say.join${r.who % 3}`, at: s.t} } }
  ride(s, dt)
  /* the ones who are too far behind, and the ones who have had enough */
  for (const r of together(s)) {
    const gap = s.s - r.s - RIDE.gap * (Math.floor(r.slot / 2) + 1)
    if (r.boost <= 0 && gap > RIDE.lost) { r.state = 'lost'; s.lost++; s.call = {key: 'story.act3d.call.lost', at: s.t, good: false}; ev.push('gauge-down'); reslot(s) }
    if (s.market) { r.nerve = clamp(r.nerve + (s.jerk > 3.1 ? 0.24 : s.jerk < 1.6 ? -0.05 : 0) * dt); if (r.nerve >= 1) { r.state = 'lost'; r.nerve = 0.5; s.lost++; s.call = {key: 'story.act3d.call.lost', at: s.t, good: false}; ev.push('gauge-down'); reslot(s) } }
  }
  s.most = Math.max(s.most, together(s).length)
  if (s.s >= s.len || (s.limit > 0 && s.t >= s.limit)) { const good = s.s >= s.len && together(s).length > 0; s.over = s.t; s.call = {key: good ? 'story.act3d.call.arrived' : 'story.act3d.call.late', at: s.t, good}; ev.push(good ? 'crowd-roar' : 'bounce', 'objective') }
  return ev
}
/** the column: each one holds his place behind the leader, off to one side of the one in front, and no faster than he dares */
function ride(s: ConvoyS, dt: number): void {
  for (const r of s.riders) {
    if (r.state === 'kerb') continue
    r.boost = Math.max(0, r.boost - dt)
    const row = Math.floor(r.slot / 2) + 1, to = s.s - RIDE.gap * row - (r.slot % 2 ? 0.9 : 0), gap = to - r.s, k = turnAt(s, r.s)
    let v = r.state === 'lost' ? 0 : clamp(s.v + gap * 0.75, 0, RIDE.max + (r.boost > 0 ? 6 : 0.6 - 0.05 * r.slot))
    // a light: whoever has not crossed it when it turns stops there
    if (r.state === 'in' && r.boost <= 0) for (const l of s.lights) if (r.s < l.s && l.s - r.s < 7 && red(l, s.t) && s.s > l.s) v = Math.min(v, Math.max(0, (l.s - r.s - 1) * 1.4))
    // a bend: over his pace he goes wide and has to come down
    const wide = Math.abs(k) > 0 && r.v > RIDE.bendV + 0.6 ? 1 : 0; if (wide && !s.market) v = Math.min(v, RIDE.bendV - 1.2)
    r.v += clamp((v - r.v) * 3, -8, r.boost > 0 ? 8 : 3.4) * dt; r.s += r.v * dt; // (at the gate they pull up in their places, never into the wheel in front)
    const close = s.over ? RIDE.gap * 0.7 * row + (r.slot % 2 ? 0.6 : 0) : 1.6; if (r.state === 'in' && r.s > s.s - close) { r.s = s.s - close; if (s.over) r.v = Math.min(r.v, s.v) }
    const side = (r.slot % 2 ? 0.8 : -0.8) + clamp(xAt(s, r.s) * 0.8, -1.2, 1.2) + (wide ? -Math.sign(k) * -0.9 : 0), tx = r.state === 'lost' ? Math.sign(r.x || 1) * (RIDE.half + 0.5) : side, dx = clamp((tx - r.x) * 2.2, -2.2, 2.2)
    r.x += dx * dt * Math.min(1, r.v / 2 + (r.state === 'lost' ? 0.6 : 0)); r.lean = lerp(r.lean, clamp(k * r.v * 1.6 + dx * -0.08, -0.45, 0.45), Math.min(1, dt * 5))
  }
}
/** the line he rode there (they follow his wheel, not him): it closes on where he is now over the column's length */
const xAt = (s: ConvoyS, d: number): number => s.x * clamp(1 - (s.s - d) / 26)

/** the tap way: a steady hand that knows the way, waits at the lights and sounds the horn */
function pilot(s: ConvoyS): void {
  const tail = Math.max(0, ...together(s).map(r => s.s - r.s - RIDE.gap * (Math.floor(r.slot / 2) + 1))), kerb = s.riders.some(r => r.state === 'kerb' && r.s - s.s < 16 && s.s - r.s < 14)
  const l = s.lights.find(x => x.s > s.s && x.s - s.s < 22), cut = !!l && red(l, s.t + (l.s - s.s) / Math.max(3, s.v)), f = s.forks.find(x => x.s > s.s && x.s - s.s < 26)
  const to = tail > 7 ? 2.5 : cut ? 1.2 : turnAt(s, s.s + 6) && !s.market ? 7.4 : kerb ? 6.6 : s.market ? 6 : 9.4
  s.want = lerp(s.want, to, 0.06)
  const q = s.things.find(x => x.s > s.s - 2 && x.s - s.s < 16); s.wantX = f ? f.way * 1.5 : q ? -Math.sign(q.x) * 1.1 : 0
  if (s.riders.some(r => r.state === 'lost')) horn(s)
}
export function convoyInput(s: ConvoyS, i: Touch3): ActCue[] {
  if (s.done || s.over) return []
  if (i.k === 'down') { s.hand = {x: i.p.x, y: i.p.y, t: i.t, far: 0, v0: s.want, x0: s.wantX}; return [] }
  const h = s.hand; if (!h) return []
  h.far = Math.max(h.far, Math.hypot(i.p.x - h.x, i.p.y - h.y))
  // from where the thumb went down: a hand's height of glass is the whole throttle, its width the whole road
  if (h.far > 0.02) { s.want = clamp(h.v0 + (h.y - i.p.y) * 34, 0, RIDE.max); s.wantX = clamp(h.x0 + (i.p.x - h.x) * 8.5, -RIDE.half + 0.5, RIDE.half - 0.5) }
  if (i.k === 'up') { s.hand = null; if (i.t - h.t < 280 && h.far < 0.03) return horn(s) }
  return []
}
export function convoyKey(s: ConvoyS, id: string, on: boolean): ActCue[] { if (id === 'horn') return on ? horn(s) : []; s.keys = on ? [...s.keys.filter(k => k !== id), id] : s.keys.filter(k => k !== id); return [] }
export function convoyTap(s: ConvoyS): ActCue[] { s.assist = true; return ['tick'] }
/** the most that could have come: the ones he set out with and the ones at the kerb */
export const couldCome = (s: ConvoyS): number => s.riders.length
export const arrived = (s: ConvoyS): number => together(s).length
export function convoyStars(s: ConvoyS): Stars {
  if (!s.over || s.s < s.len) return 0
  const k = arrived(s) / couldCome(s); return capped(s, (k >= 0.8 && !s.wrong ? 3 : k >= 0.5 ? 2 : arrived(s) ? 1 : 0) as Stars)
}

/* ─── the picture: everything from where he sits ─── */
type At = {u: number; v: number; h: number}
/** the road's middle as he sees it from the saddle, every two metres, ahead and behind (h: its heading against his) */
export function roadOf(s: ConvoyS): (d: number) => At {
  const N = 2, B = 26, F = 72, pts: At[] = new Array(B + F + 1); pts[B] = {u: 0, v: 0, h: 0}
  // heading grows to −u for a positive bend, as a local yaw does
  for (let i = B + 1; i <= B + F; i++) { const p = pts[i - 1]!, h = p.h + turnAt(s, s.s + (i - B - 0.5) * N) * N; pts[i] = {u: p.u - Math.sin((p.h + h) / 2) * N, v: p.v + Math.cos((p.h + h) / 2) * N, h} }
  for (let i = B - 1; i >= 0; i--) { const p = pts[i + 1]!, h = p.h - turnAt(s, s.s + (i - B + 0.5) * N) * N; pts[i] = {u: p.u + Math.sin((p.h + h) / 2) * N, v: p.v - Math.cos((p.h + h) / 2) * N, h} }
  return d => { const x = clamp((d - s.s) / N + B, 0, B + F - 0.001), i = Math.floor(x), k = x - i, a = pts[i]!, b = pts[i + 1]!; return {u: lerp(a.u, b.u, k), v: lerp(a.v, b.v, k), h: lerp(a.h, b.h, k)} }
}
const off = (p: At, x: number, y = 0): L3 => ({u: p.u + Math.cos(p.h) * x, y, v: p.v + Math.sin(p.h) * x})
const SEAT = 0.2
/** the two grips of the scooter's bars, from where he sits (measured on `street/scooter`) */
const BAR = {u: 0.31, y: 0.975, v: 0.47} as const
export function convoyHero(s: ConvoyS): ArenaActor {
  const lean = heroLean(s), hands = (r: number): L3 => ({u: s.x + r, y: BAR.y, v: BAR.v})
  return {at: {u: s.x, y: SEAT, v: 0}, face: 0, pose: {speed: 0, sit: true, grip: 1, lean: 0.06 + clamp(-s.jerk * 0.004, -0.05, 0), reachR: hands(BAR.u), reachL: hands(-BAR.u), mood: s.over ? 'laugh' : s.t - s.bump < 1 ? 'surprised' : 'smile', joy: 0.7, dive: lean * 0.6}}
}
const heroLean = (s: ConvoyS) => clamp(turnAt(s, s.s) * s.v * -1.6 + (s.wantX - s.x) * 0.12, -0.4, 0.4)
export function convoyCast(s: ConvoyS): (ArenaActor & {who: string})[] {
  // his mate rides first behind him: a real body, the rest are the column's own (instanced)
  const m = s.riders[0]!, road = roadOf(s); if (m.state !== 'in') return []
  const p = road(m.s), at = off(p, m.x, SEAT), h = (r: number): L3 => ({u: at.u + Math.cos(p.h) * r - Math.sin(p.h) * BAR.v, y: BAR.y, v: at.v + Math.sin(p.h) * r + Math.cos(p.h) * BAR.v})
  return [{who: 'mate', at, face: p.h, pose: {speed: 0, sit: true, grip: 1, reachR: h(BAR.u), reachL: h(-BAR.u), mood: 'laugh', joy: 1}}]
}
export function convoyScene(s: ConvoyS): ConvoyScene {
  const road = roadOf(s), T = RIDE.tile, first = Math.ceil((s.s - 40) / T), near = (d: number) => d > s.s - 44 && d < s.s + 130
  const put = (d: number, x: number, y = 0) => { const p = road(d); return {at: off(p, x, y), face: p.h} }
  return {k: 'convoy', market: s.market, speed: s.v, travelled: s.s, horn: clamp(1 - (s.t - s.horn) / 0.5), hero: {lean: heroLean(s)},
    tiles: Array.from({length: 22}, (_, i) => { const n = first + i, p = road(n * T); return {u: p.u, v: p.v, yaw: p.h, side: n} }).filter((_, i) => i < 21),
    riders: s.riders.filter(r => r.s > s.s - 44 && r.s < s.s + 110).map(r => { const p = road(r.s); return {at: off(p, r.x), face: p.h + (r.state === 'kerb' ? -Math.sign(r.x) * -0.5 : 0), lean: r.lean, who: r.who, lost: r.state === 'lost', wait: r.state === 'kerb'} }),
    lights: s.lights.filter(l => near(l.s)).map(l => ({...put(l.s, RIDE.half + 1), red: red(l, s.t)})),
    things: [...s.things.filter(q => near(q.s)).map(q => ({k: q.k, ...put(q.s, q.x)})), ...s.forks.filter(f => near(f.s)).map(f => ({k: f.mark, ...put(f.s + 1.2, 0)}))],
    gate: near(s.len) ? put(s.len + 9, 0) : null}
}
export function convoyCam(s: ConvoyS, aspect: number): ArenaCam {
  const tall = aspect < 1, end = s.over ? clamp((s.t - s.over) / 1.6) : 0, back = s.market ? 0.84 : 1
  // high behind the last of them: the whole column is in the glass, and the gaps are what he reads
  return {at: {u: s.x * 0.25, y: (tall ? 9.6 : 7.4) * back + end * 2, v: (tall ? -17.5 : -17) * back - end * 4}, look: {u: s.x * 0.3, y: 0.3, v: tall ? 2 : 1.5}, fov: tall ? 50 : 44, rate: 4}
}
export const CONVOY_DEF: Act3dDef<ConvoyS> = {
  kind: 'convoy', start: convoyStart, step: convoyStep, input: convoyInput, tap: convoyTap, stars: convoyStars,
  result: s => { const st = convoyStars(s); return s.over ? resultOf(st, {'act:convoy-ride:came': st === 0 ? 'none' : arrived(s) === couldCome(s) ? 'all' : 'some', ...(st ? {'crew:day:convoy': true, 'ultras:convoy': arrived(s) + 1} : {}), ...(s.market && st ? {'crew:day:market': true} : {})}) : resultOf(0, {}) },
  words: s => ({goal: `story.act3d.convoy.goal.${s.market ? 'market' : 'parade'}`, hint: 'story.act3d.convoy.hint'}),
  say: s => (s.bark && s.t - s.bark.at < 2 ? {key: s.bark.key, who: 'mate'} : s.t < 3 && !s.market ? {key: 'story.act3d.convoy.say.first', who: 'mate'} : null),
  meter: s => clamp(s.s / s.len), plane: () => null, score: s => arrived(s) + 1,
  clock: s => (s.market ? 17 * 60 + 20 : 18 * 60 + 5), scene: convoyScene, hero: convoyHero, cast: convoyCast, cam: convoyCam,
}
