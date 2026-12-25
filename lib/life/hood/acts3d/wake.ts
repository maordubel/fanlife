/**
 * LIFE · the acts in the street — THREE IN THE MORNING (owner, 23.12.2026: the night before the derby, at their hotel).
 * Whispers, then a minute of noise. First the clock: it counts down where he can see it, then his mate puts it away and
 * the last seconds are in his head: his finger is down, and he lifts it at three. Then two thumbs: the left is the drum,
 * the right is the horn, and each gets hot if it is all he uses; up the glass is a rocket, and there are five. Every
 * window that lights is what he came for. Nobody tells him when it is enough: the blue light starts somewhere behind the
 * corner, it comes faster than he thinks, and a swipe down is everybody in the van.
 *
 * Grown people only (`WAKE_AGE`), legal rockets into the sky, nobody touched; and it never changes tomorrow's match.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type Act3dDef, type Act3dState, type ActCall, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3, type WakeScene} from './types'

export const DERBY_EVE = 'derby-eve' as unknown as ActId
export const WAKE_AGE = 18
export const HOTEL = {cols: 5, rows: 7, v: 17, w: 2.05, h: 2.6, sill: 3.4} as const
export const ROOMS = HOTEL.cols * HOTEL.rows
export const NOISE = {shown: 3, dark: 3, drum: 0.3, horn: 0.38, heatDrum: 0.17, heatHorn: 0.24, cool: 0.36, jam: 1.6, rocket: 2.5, rockets: 5, blueS: 9, combo: 0.75} as const
type Gear = {heat: number; jam: number; at: number}
export type WakePhase = 'count' | 'noise' | 'gone' | 'caught'
export type WakeS = Act3dState & {phase: WakePhase; pt: number; off: number | null; order: readonly number[]; rooms: number; drum: Gear; horn: Gear; last: 'drum' | 'horn' | null; streak: number; rockets: {t0: number; u: number; hue: 0 | 1 | 2}[]; blueAt: number; granny: number; press: Record<number, {p: {x: number; y: number}; sent: boolean}>; pressed: boolean; call: ActCall | null; lit: number[]; full: boolean}

export function wakeStart(o: {act?: ActId; seed: number; level?: number}): WakeS {
  const r = seeded(o.seed * 23 + 1), order = Array.from({length: ROOMS}, (_, i) => ({i, k: r()})).sort((a, b) => a.k - b.k).map(x => x.i), lv = o.level ?? 0, g = (): Gear => ({heat: 0, jam: 0, at: -9})
  return {act: o.act ?? DERBY_EVE, kind: 'wake', t: 0, done: false, lv, limit: 0, assist: false, fx: [], seed: o.seed, phase: 'count', pt: 0, off: null, order, rooms: 0, drum: g(), horn: g(), last: null, streak: 0, rockets: [], blueAt: 15 + r() * 8 - lv * 1.5, granny: order[Math.floor(r() * 5) + 4]!, press: {}, pressed: false, call: null, lit: new Array(ROOMS).fill(0), full: false}
}
export const ZERO = NOISE.shown + NOISE.dark
/** the seconds the clock shows (null: his mate has put it away) */
export const clockOf = (s: WakeS): number | null => (s.phase === 'count' && s.pt < NOISE.shown ? Math.ceil(ZERO - s.pt) : null)
export const roomsLit = (s: WakeS): number => Math.min(ROOMS, Math.floor(s.rooms))
export const blueOf = (s: WakeS): number => (s.phase === 'count' ? 0 : s.phase === 'caught' ? 1 : clamp((s.pt - s.blueAt) / NOISE.blueS))
const to = (s: WakeS, p: WakePhase) => { s.phase = p; s.pt = 0 }
export function release(s: WakeS): ActCue[] {
  if (s.phase !== 'count') return []
  s.off = s.pt - ZERO; const good = Math.abs(s.off) < 0.35 || s.assist; to(s, 'noise'); s.rooms = good ? 4 : 0
  // started early or late: the porter was at the door, and somebody has already called
  if (!good) s.blueAt -= Math.min(4, 1 + Math.abs(s.off) * 1.5)
  s.call = {key: good ? 'story.act3d.call.three' : s.off < 0 ? 'story.act3d.call.early3' : 'story.act3d.call.late3', at: s.t, good}; return good ? ['drum', 'horn', 'keep'] : ['drum']
}
export function hit(s: WakeS, g: 'drum' | 'horn'): ActCue[] {
  if (s.phase !== 'noise') return []
  const it = s[g]; if (it.jam > 0) return ['tick']
  // the two together, one after the other, are what fills a street
  const turn = s.last !== null && s.last !== g && s.t - s[s.last].at < NOISE.combo; s.streak = turn ? s.streak + 1 : 0
  it.at = s.t; s.last = g; it.heat += g === 'drum' ? NOISE.heatDrum : NOISE.heatHorn; s.rooms += (g === 'drum' ? NOISE.drum : NOISE.horn) * (turn ? 1 + Math.min(4, s.streak) * 0.12 : 0.4)
  if (it.heat >= 1) { it.jam = NOISE.jam; it.heat = 0.5; s.streak = 0; return ['bounce'] }
  return [g]
}
export function rocket(s: WakeS): ActCue[] { if (s.phase !== 'noise' || s.rockets.length >= NOISE.rockets || (s.rockets.length && s.t - s.rockets[s.rockets.length - 1]!.t0 < 0.8)) return []; const n = s.rockets.length; s.rockets.push({t0: s.t, u: [-2.4, 2.2, -0.6, 3.4, -3.6][n]!, hue: (n % 3) as 0 | 1 | 2}); return ['rocket'] }
export function scram(s: WakeS): ActCue[] { if (s.phase !== 'noise' || s.pt < 1) return []; to(s, 'gone'); s.call = {key: 'story.act3d.call.gone', at: s.t, good: true}; return ['door', 'objective'] }

export function wakeStep(s: WakeS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; const was = s.pt; s.t += dt; s.pt += dt
  if (s.phase === 'count') { if (s.pt < NOISE.shown && Math.floor(s.pt) !== Math.floor(was)) ev.push('tick'); if (s.pt > ZERO + 1.6 || (s.assist && s.pt >= ZERO)) ev.push(...release(s)); return ev }
  if (s.assist && s.phase === 'noise') { const next = s.last === 'drum' ? 'horn' : 'drum'; if (s.t - Math.max(s.drum.at, s.horn.at) > 0.42) ev.push(...hit(s, next)); if (blueOf(s) > 0.6 || roomsLit(s) >= ROOMS) ev.push(...scram(s)) }
  for (const g of [s.drum, s.horn]) { g.jam = Math.max(0, g.jam - dt); g.heat = Math.max(0, g.heat - NOISE.cool * dt) }
  if (s.phase === 'noise') {
    const n = roomsLit(s)
    for (const r of s.rockets) if (r.t0 + 1 <= s.t && r.t0 + 1 > s.t - dt) { s.rooms += NOISE.rocket; burst(s, 'spark', {u: r.u, y: 19, v: 13}, 26) }
    // the noise stops, and they turn over and go back to sleep
    if (s.t - Math.max(s.drum.at, s.horn.at) > 1.6) s.rooms = Math.max(0, s.rooms - 1.1 * dt)
    s.rooms = Math.min(ROOMS, s.rooms)
    if (n < ROOMS && roomsLit(s) >= ROOMS && !s.full) { s.full = true; s.call = {key: 'story.act3d.call.awake', at: s.t, good: true}; ev.push('crowd-roar') }
    if (blueOf(s) >= 1) { to(s, 'caught'); s.call = {key: 'story.act3d.call.police', at: s.t, good: false}; ev.push('bounce', 'objective') }
  }
  s.order.forEach((room, i) => { const on = i < roomsLit(s) ? 1 : 0; s.lit[room] = s.lit[room]! + (on - s.lit[room]!) * Math.min(1, dt * 9) })
  if ((s.phase === 'gone' || s.phase === 'caught') && s.pt > 2.6) s.done = true
  return ev
}
export function wakeInput(s: WakeS, i: Touch3): ActCue[] {
  if (s.done) return []
  const id = i.id ?? 0
  if (s.phase === 'count') { if (i.k === 'down') { s.pressed = true; return ['tick'] } if (i.k === 'up' && s.pressed) { s.pressed = false; return s.pt > 1 ? release(s) : [] } return [] }
  if (i.k === 'down') { s.press[id] = {p: i.p, sent: false}; return [] }
  const p = s.press[id]; if (!p) return []
  const dy = i.p.y - p.p.y
  if (!p.sent && Math.abs(dy) > 0.1) { p.sent = true; return dy < 0 ? rocket(s) : scram(s) }
  if (i.k === 'up') { delete s.press[id]; if (!p.sent) return hit(s, p.p.x < 0.5 ? 'drum' : 'horn') }
  return []
}
export function wakeKey(s: WakeS, id: string): ActCue[] { return s.phase === 'count' ? (s.pt > 1 ? release(s) : []) : id === 'drum' || id === 'horn' ? hit(s, id) : id === 'rocket' ? rocket(s) : id === 'leave' ? scram(s) : [] }
export function wakeTap(s: WakeS): ActCue[] { s.assist = true; return ['tick'] }
export function wakeStars(s: WakeS): Stars {
  if (s.phase !== 'gone' && s.phase !== 'caught') return 0
  if (s.phase === 'caught') return 0
  const k = roomsLit(s) / ROOMS; return capped(s, (k >= 0.8 ? 3 : k >= 0.45 ? 2 : k > 0.1 ? 1 : 0) as Stars)
}
/* ─── the picture ─── */
const pulse = (s: WakeS, at: number, k = 0.24) => clamp(1 - (s.t - at) / k)
const VAN: L3 = {u: 3.2, y: 0, v: -3.4}
export function wakeHero(s: WakeS): ArenaActor {
  const d = pulse(s, s.drum.at), h = pulse(s, s.horn.at, 0.5)
  if (s.phase === 'gone') { const k = clamp(s.pt / 1.7); return {at: {u: lerp(0, VAN.u - 1.2, k), y: 0, v: lerp(0, VAN.v + 0.6, k)}, face: k < 1 ? -2.4 : -1.6, pose: {speed: k < 1 ? 3 : 0, mood: 'laugh', joy: 1}} }
  if (s.phase === 'caught') return {at: {u: 0, y: 0, v: 0}, face: 0, pose: {speed: 0, mood: 'worried', panting: true, celebrate: false}}
  const wait = s.phase === 'count'
  return {at: {u: 0, y: 0, v: 0}, face: 0, pose: {speed: 0, mood: wait ? 'neutral' : 'laugh', joy: wait ? 0 : 1, crouch: wait ? 0.3 : 0, grip: 1, reachL: {u: -0.12, y: 1.17 - 0.18 * d, v: 0.44}, reachR: wait ? {u: 0.24, y: 1.08, v: 0.34} : {u: 0.3, y: lerp(1.35, 1.95, h), v: lerp(0.36, 0.28, h)}}}
}
export function wakeCast(s: WakeS): (ArenaActor & {who: string})[] {
  const wait = s.phase === 'count', go = s.phase === 'gone' ? clamp(s.pt / 1.7) : 0, run = go > 0 && go < 1, fire = s.rockets.length ? pulse(s, s.rockets[s.rockets.length - 1]!.t0, 0.9) : 0
  // (one behind the other at the van's door, never all on one spot)
  const one = (who: string, u: number, v: number, pose: ArenaActor['pose'], face = 0, last = 0) => ({who, at: {u: lerp(u, VAN.u - 1 + 0.25 * last, go), y: 0, v: lerp(v, VAN.v + 1.2 + 0.6 * last, go)}, face: run ? -2.4 : face, pose: run ? {speed: 3, mood: 'laugh' as const, joy: 1} : pose})
  // his mate has the clock, and then the rockets; the other two are the voices
  return [one('mate', 1.45, 1.1, wait ? {speed: 0, crouch: 0.4, mood: 'neutral', lookDown: 0.5, ...(clockOf(s) !== null ? {grip: 1, reachR: {u: 1.3, y: 1.1, v: 1.5}, reachL: {u: 1.55, y: 1.1, v: 1.5}} : {})} : {speed: 0, mood: 'laugh', joy: 1, crouch: 0.6 * fire, lookDown: 0.5 * fire}, 0.2),
    one('row:1', -1.5, 0.7, wait ? {speed: 0, crouch: 0.5, mood: 'neutral'} : {speed: 0, joy: 1, mood: 'laugh', celebrate: s.phase === 'noise'}, -0.1, 1), one('row:2', -2.4, 1.5, wait ? {speed: 0, crouch: 0.5, mood: 'neutral'} : {speed: 0, joy: 1, mood: 'laugh', scarfUp: s.phase === 'noise'}, -0.15, 2)]
}
export function wakeScene(s: WakeS): WakeScene {
  return {k: 'wake', lit: s.lit, blue: blueOf(s), drum: pulse(s, s.drum.at), horn: pulse(s, s.horn.at, 0.5), bus: s.phase === 'gone', granny: s.lit[s.granny]! > 0.5 ? 1 : 0,
    rockets: s.rockets.filter(r => s.t - r.t0 < 2.6).map(r => { const k = clamp(s.t - r.t0); return {at: {u: r.u * k + 1.9 * (1 - k), y: 0.4 + 18.6 * (1 - (1 - k) ** 2), v: 2.4 + 10.6 * k}, k: s.t - r.t0, hue: r.hue} })}
}
export function wakeCam(s: WakeS, aspect: number): ArenaCam {
  const tall = aspect < 1
  if (s.phase === 'count') return {at: {u: 0.8, y: 1.6, v: tall ? -3.3 : -3.6}, look: {u: 0.45, y: 1.5, v: 4}, fov: tall ? 56 : 46, rate: 3}
  if (s.phase === 'gone') return {at: {u: -1.5, y: 2.2, v: 5.5}, look: {u: 2, y: 1.2, v: -3}, fov: tall ? 60 : 48, rate: 3}
  const shake = pulse(s, s.drum.at, 0.16) * 0.05
  return {at: {u: 0, y: 2.1 + shake, v: tall ? -6.4 : -7.5}, look: {u: 0, y: tall ? 6.7 : 6, v: HOTEL.v}, fov: tall ? 66 : 58, rate: 5}
}
export const WAKE_DEF: Act3dDef<WakeS> = {
  kind: 'wake', start: wakeStart, step: wakeStep, input: wakeInput, tap: wakeTap, stars: wakeStars,
  result: s => { const st = wakeStars(s); return s.phase === 'gone' || s.phase === 'caught' ? resultOf(st, {'act:derby-eve:hotel': s.phase === 'caught' ? 'caught' : st >= 2 ? 'awake' : 'asleep', ...(st ? {'crew:day:eve': true} : {})}) : resultOf(0, {}) },
  words: s => ({goal: `story.act3d.wake.goal.${s.phase === 'count' ? 'count' : blueOf(s) > 0 ? 'leave' : 'noise'}`, hint: 'story.act3d.wake.hint'}),
  say: s => (s.phase === 'count' ? {key: s.pt < NOISE.shown ? 'story.act3d.wake.say.count' : 'story.act3d.wake.say.head', who: 'mate'} : s.phase === 'noise' && s.lit[s.granny]! > 0.5 && s.pt < 12 && s.pt > 4 && s.pt < 7 ? {key: 'story.act3d.wake.say.granny', who: 'hero'} : s.phase === 'noise' && blueOf(s) > 0.15 && blueOf(s) < 0.5 ? {key: 'story.act3d.wake.say.blue', who: 'mate'} : null),
  meter: s => (s.phase === 'count' ? 0.02 : roomsLit(s) / ROOMS), plane: () => null, score: s => roomsLit(s), clock: () => 3 * 60, scene: wakeScene, hero: wakeHero, cast: wakeCast, cam: wakeCam,
}
