/**
 * LIFE · the acts in the street — THE NIGHT ON THE ROOF (roof-run; the approved script, chapter 5, `docs/life/direction/
 * universal`): seven years old, minute seventy of an away match, a whole building round one radio, and the lightning takes
 * the aerial down in the middle of a word. The only one still standing is two roofs away, in the rain.
 *
 *   climb   hand over hand up the iron ladder: one side of the glass, then the other. In a gust he holds on, or he slips.
 *   run     HOLD to run, slide to steer, LET GO at the edge to jump. The lightning is the only lamp: what it shows for a
 *           moment has to be remembered in the dark that follows.
 *   the big one stands on the second roof and wants a coin from every flat. Owe him, tell him a father is waiting to hear
 *           it too, or go past him along the wall. All three go on, and all three are remembered.
 *   line    he is the aerial: the arm up, the thumb on the place where the voice is, and the place moves. The arm tires.
 *           Two boys can hold one cable, and he can also let go and run down to hear it himself.
 *
 * Nobody falls. A short jump ends on a pipe, and the one who pulls him up is the big one, who writes it down. No opponent, no
 * score and no name is said here: he is the only one in the building who cannot hear it, and reads it off their windows.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const ROOF_RUN = 'roof-run' as unknown as ActId
export type Deal = 'owe' | 'word' | 'past'
export type Line = 'held' | 'shared' | 'left' | 'lost'
/** metres and seconds. The ladder; the three roofs and what is between them; a run and a jump; where the big one and the aerial stand; the last minutes */
export const ROOF = {
  tall: 4.2, rung: 0.42, slip: 0.84, ladderV: -0.34, /** the rung his lower hand starts on (the picture's own: −4.9 + 5 × 0.42), and where the iron is */ rungs: -2.8, railV: -0.18,
  roofs: [{v0: 0, v1: 13}, {v0: 15.3, v1: 29.5}, {v0: 32.3, v1: 45}] as const, half: 1.85,
  max: 5.4, acc: 7, brake: 9, air: 0.72, hop: 0.95, grab: 0.45, late: 0.28,
  bigV: 24.6, reach: 1.15, near: 3.6, aerial: {u: 1.35, v: 41.2}, stand: 40.2,
  lineS: 30, arm: 13, rest: 6, news: 17, on: 0.36, touch: 0.24, hangS: 3, limitS: 100,
} as const
/** what stands in the way on the roofs: the tank and its drum, a low vent (from a seed: which side) */
export type Thing = {k: 'tank' | 'vent'; u: number; v: number; hu: number; hv: number}
export type RoofS = Act3dState & {kind: 'roof'; phase: 'climb' | 'run' | 'hang' | 'line' | 'end'; pt: number
  /** the ladder: how high (from −tall to 0), which hand goes next (0: either), how often he slipped; the gusts */
  y: number; toY: number; hand: -1 | 0 | 1; slips: number; gusts: readonly number[]
  u: number; v: number; want: number; speed: number; held: boolean; from: {x: number; u: number} | null; air: number; airFrom: number; stumble: number; things: readonly Thing[]
  strikes: number[]; hung: number; hangV: number
  big: {u: number; v: number; at: 'waits' | 'aside' | 'behind' | 'comes' | 'here'}; deal: Deal | null; dealAt: number; /** when he came to a stand before him */ stood: number | null
  /** the line: where the voice is, where his thumb is (both 0..1 of the glass), how clear it is, how long it was; the arm; who holds */
  spot: {x: number; y: number}; thumb: {x: number; y: number} | null; clear: number; got: number; run: number; tired: number; drop: number; swap: number; swapped: boolean; news: 'heard' | 'missed' | null; hole: boolean; out: Line | null
  auto: number; bark: {key: string; at: number; who: 'big' | 'hero' | 'neighbour'} | null; call: ActCall | null}

export function roofStart(o: {act: RoofS['act']; seed: number; level: number}): RoofS {
  const r = seeded(o.seed), side = () => (r() < 0.5 ? -1 : 1), a = side(), b = side()
  const strikes: number[] = [0.6]; while (strikes[strikes.length - 1]! < 130) strikes.push(strikes[strikes.length - 1]! + 1.7 + 1.1 * r() + 0.15 * o.level)
  return {act: o.act, kind: 'roof', t: 0, done: false, lv: o.level, limit: ROOF.limitS, assist: false, fx: [], seed: o.seed, phase: 'climb', pt: 0,
    y: -ROOF.tall, toY: -ROOF.tall, hand: 0, slips: 0, gusts: [2.6 + r() * 0.5, 6.4 + r() * 0.8, 10.6 + r(), 15 + r(), 20 + r(), 26 + r()],
    u: 0, v: 0.35, want: 0, speed: 0, held: false, from: null, air: 0, airFrom: 0, stumble: 0,
    things: [{k: 'tank', u: 0.8 * a, v: 6.6, hu: 0.72, hv: 0.6}, {k: 'vent', u: -1.1 * a, v: 10, hu: 0.42, hv: 0.42}, {k: 'tank', u: 0.8 * b, v: 19.4, hu: 0.72, hv: 0.6}, {k: 'vent', u: -0.9 * b, v: 35.4, hu: 0.42, hv: 0.42}],
    strikes, hung: 0, hangV: 0, big: {u: 0, v: ROOF.bigV, at: 'waits'}, deal: null, dealAt: -9, stood: null,
    spot: {x: 0.5, y: 0.45}, thumb: null, clear: 0, got: 0, run: 0, tired: 0, drop: 0, swap: 0, swapped: false, news: null, hole: false, out: null, auto: 0, bark: null, call: null}
}
const call = (s: RoofS, key: string, good = false): void => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const say = (s: RoofS, key: string, who: 'big' | 'hero' | 'neighbour' = 'big'): void => { s.bark = {key: `story.act3d.roof.say.${key}`, at: s.t, who} }

/** the lamp: 1 as it strikes, a second flicker behind it, then the dark (never quite none) */
export function flashAt(s: Pick<RoofS, 'strikes' | 't'>): number { let k = 0; for (const x of s.strikes) { const d = s.t - x; if (d < 0) break; if (d < 0.9) k = Math.max(k, Math.exp(-d * 5.2), d > 0.16 ? 0.72 * Math.exp(-(d - 0.16) * 4.2) : 0) } return k }
/** the wind: 0 none, up to 0.5 it is coming (hear it), 1 it blows */
export function gustAt(s: Pick<RoofS, 'gusts' | 't' | 'phase'>): number { if (s.phase !== 'climb') return 0; for (const g of s.gusts) { const d = s.t - g; if (d > -0.85 && d <= 0) return 0.5 * (1 + d / 0.85); if (d > 0 && d < 1.15) return 1 } return 0 }
/** the roof under him (null: nothing is) */
export const roofAt = (v: number): number | null => { const i = ROOF.roofs.findIndex(r => v >= r.v0 && v <= r.v1); return i < 0 ? null : i }
/** the edge he is running at, and how far it is */
export const edgeAhead = (s: Pick<RoofS, 'v'>): number | null => { const i = roofAt(s.v); return i === null || i > 1 ? null : ROOF.roofs[i]!.v1 - s.v }
/** the last stretch from which a jump at this speed gets there */
export const jumpNow = (s: Pick<RoofS, 'v' | 'speed'>): boolean => { const i = roofAt(s.v); return i !== null && i < 2 && s.v + s.speed * ROOF.air >= ROOF.roofs[i + 1]!.v0 - ROOF.grab }
/** he is standing in front of the big one, and nothing has been said yet */
export const atToll = (s: Pick<RoofS, 'phase' | 'big' | 'v' | 'deal' | 'air'>): boolean => s.phase === 'run' && !s.deal && s.big.at === 'waits' && s.big.v - s.v < ROOF.near && s.v < s.big.v
/** the arm shakes, and there is somebody to give it to for a minute */
export const canSwap = (s: Pick<RoofS, 'phase' | 'tired' | 'swapped' | 'big' | 'swap'>): boolean => s.phase === 'line' && !s.swapped && s.swap <= 0 && s.big.at === 'here' && s.tired > 0.4
/** he may let go of it all and go down to hear it, once there is something to hear */
export const canLeave = (s: Pick<RoofS, 'phase' | 'pt'>): boolean => s.phase === 'line' && s.pt > ROOF.news + 1.5

export function settle(s: RoofS, how: Deal): ActCue[] {
  if (s.deal || s.phase === 'end') return []
  // a run held by a button that has just gone from the glass is let go; a thumb still down still runs him
  s.held = !!s.from; s.deal = how; s.dealAt = s.t; s.big.at = how === 'past' ? 'behind' : 'aside'; say(s, how); call(s, `roof.${how}`, true); return [how === 'owe' ? 'page' : how === 'word' ? 'keep' : 'clap']
}
/** past him, from a run or from standing: along the top of the wall, on the side he has left open */
export function goPast(s: RoofS): ActCue[] {
  if (!atToll(s) || s.air > 0) return []
  s.stumble = 0; s.speed = Math.max(3.6, s.speed); s.air = ROOF.air; s.airFrom = s.v; s.want = (s.big.u > 0 ? -1 : 1) * (ROOF.half - 0.2)
  return [...settle(s, 'past'), 'kick']
}
export function giveIt(s: RoofS): ActCue[] { if (!canSwap(s)) return []; s.swapped = true; s.swap = ROOF.rest; s.thumb = null; say(s, 'mine'); return ['keep'] }
export function leaveIt(s: RoofS): ActCue[] { if (!canLeave(s)) return []; return finish(s, 'left') }
function finish(s: RoofS, how: Line): ActCue[] { s.out = how; s.phase = 'end'; s.pt = 0; s.thumb = null; s.held = false; call(s, `roof.${how}`, how === 'held' || how === 'shared'); return how === 'lost' ? ['gauge-down', 'crowd-groan'] : how === 'left' ? ['step', 'door'] : ['whistle', 'clap', 'objective'] }

/** one hand up */
export function reachUp(s: RoofS, side: -1 | 1): ActCue[] {
  if (s.phase !== 'climb' || s.stumble > 0) return []
  if (gustAt(s) >= 1) { s.toY = Math.max(-ROOF.tall, s.toY - ROOF.slip); s.slips++; s.stumble = 0.6; s.hand = 0; call(s, 'roof.slip'); burst(s, 'dust', {u: 0, y: s.y + 1, v: 0}, 6); return ['bounce'] }
  if (s.hand && side !== s.hand) return ['tick']
  s.hand = side === 1 ? -1 : 1; s.toY = s.toY + ROOF.rung > -0.01 ? 0 : s.toY + ROOF.rung; return ['step']
}
/** letting go: over the edge, or just a jump. Before the big one it only stops him: what he does there is his to say */
export function leap(s: RoofS): ActCue[] {
  if (s.phase !== 'run' || s.air > 0 || s.stumble > 0 || s.speed < 1.4 || atToll(s)) return []
  s.air = ROOF.air; s.airFrom = s.v
  return ['kick']
}

function runStep(s: RoofS, dt: number): ActCue[] {
  const ev: ActCue[] = [], was = s.v
  s.stumble = Math.max(0, s.stumble - dt)
  if (s.assist) steer(s)
  // hold is a run, let go and he comes to a stop on the wet; in the air nothing changes
  if (s.air <= 0) s.speed = s.stumble > 0 ? Math.max(0, s.speed - 14 * dt) : s.held ? Math.min(ROOF.max, s.speed + ROOF.acc * dt) : Math.max(0, s.speed - ROOF.brake * dt)
  s.u += (clamp(s.want, -ROOF.half + 0.15, ROOF.half - 0.15) - s.u) * Math.min(1, dt * (s.air > 0 ? 5 : 7)); s.v += s.speed * dt
  // a tank is taller than a jump: he comes down in front of it. A vent he clears
  if (s.air > 0) for (const o of s.things) if (o.k === 'tank' && Math.abs(o.v - s.v) < o.hv + 0.22 && Math.abs(o.u - s.u) < o.hu + 0.2 && s.v < o.v) { s.v = o.v - o.hv - 0.24; s.speed = 0; s.air = Math.min(s.air, dt); if (s.stumble <= 0) { s.stumble = 0.5; call(s, 'trip'); ev.push('bounce') } }
  if (s.air > 0) { s.air -= dt; if (s.air <= 0) { s.air = 0; if (roofAt(s.v) === null) { const next = ROOF.roofs.find(r => r.v0 > s.v); if (next && next.v0 - s.v <= ROOF.grab) { s.v = next.v0 + 0.1; s.stumble = 0.35; call(s, 'roof.just', true); ev.push('bounce') } else if (next) return ev.concat(slipOff(s, next.v0)) } else { ev.push('step'); burst(s, 'dust', {u: s.u, y: 0.05, v: s.v}, 7) } } }
  else {
    const i = ROOF.roofs.findIndex((r, n) => was <= r.v1 && n < 2 && s.v > r.v1)
    // nothing under him: standing still he stops at the edge; a foot late is still a jump; later than that is a pipe
    if (i >= 0 && !s.held && s.speed < 2.2) { s.v = ROOF.roofs[i]!.v1 - 0.02; s.speed = 0 }
    else if (roofAt(s.v) === null) { const next = ROOF.roofs.find(r => r.v0 > s.v)!, edge = ROOF.roofs[ROOF.roofs.indexOf(next) - 1]!.v1; if (s.v - edge > ROOF.late) return ev.concat(slipOff(s, next.v0)) }
    for (const o of s.things) if (Math.abs(o.v - s.v) < o.hv + 0.22 && Math.abs(o.u - s.u) < o.hu + 0.2 && s.v < o.v) { s.v = o.v - o.hv - 0.24; if (s.speed > 2.4 && s.stumble <= 0) { s.stumble = 0.5; call(s, 'trip'); burst(s, 'dust', {u: s.u, y: 0.6, v: s.v + 0.3}, 9); ev.push('bounce') } s.speed = Math.min(s.speed, 1.2) }
  }
  s.v = Math.max(0.2, s.v)
  ev.push(...bigStep(s, dt))
  // between two flashes (never more than three peaks of light in one second), from the last roof: the ground, and a hole in its fence (the next chapter goes through it)
  if (!s.hole && s.air <= 0 && s.v > ROOF.roofs[2].v0 && !s.strikes.some(x => x > s.t - 1 && x < s.t + 0.5)) s.strikes = [...s.strikes.filter(x => x <= s.t), s.t + 0.12, ...s.strikes.filter(x => x > s.t + 1.4)]
  if (!s.hole && s.v > ROOF.roofs[2].v0 && flashAt(s) > 0.55) { s.hole = true; say(s, 'hole', 'hero') }
  if (s.v >= ROOF.stand && s.air <= 0) { s.v = ROOF.stand; s.speed = 0; s.held = false; s.from = null; s.phase = 'line'; s.pt = 0; s.want = 0; say(s, 'neighbour', 'neighbour'); ev.push('reveal') }
  return ev
}
/** the one on the second roof: in the way, aside, behind him, and in the end beside him */
function bigStep(s: RoofS, dt: number): ActCue[] {
  const b = s.big, to = (u: number, v: number, pace: number) => { b.u += clamp(u - b.u, -pace * dt, pace * dt); b.v += clamp(v - b.v, -pace * dt, pace * dt) }
  if (b.at === 'waits') {
    to(s.big.v - s.v < 6 ? clamp(s.u, -1.2, 1.2) : 0, ROOF.bigV, 2)
    if (atToll(s)) {
      if (s.stood === null) s.stood = s.t
      if (!s.bark || s.t - s.bark.at > 7) say(s, 'toll')
      const gap = b.v - s.v
      if (s.air > 0 && gap < ROOF.reach) return settle(s, 'past')
      if (s.air <= 0 && gap < ROOF.reach) { s.v = b.v - ROOF.reach; if (s.speed > 2) { call(s, 'roof.blocked'); s.speed = 0; return ['bounce'] } s.speed = 0 }
    }
  } else if (b.at === 'aside') { if (s.v < b.v + 2 && s.t - s.dealAt < 5) to(1.55 * (s.u > 0 ? -1 : 1), ROOF.bigV + 0.5, 2.4); else b.at = 'comes' }
  else if (b.at === 'behind') { if (s.t - s.dealAt > 1.4) b.at = 'comes' }
  else if (b.at === 'comes') {
    // he comes after him on his own time: he knows every roof here, and jumps while nobody is looking
    const v = Math.min(ROOF.stand - 0.1, Math.max(b.v, Math.min(s.v - 3, b.v + 4 * dt))), over = roofAt(v) === null; b.v = over ? ROOF.roofs.find(r => r.v0 > v)!.v0 + 0.1 : s.phase === 'line' ? Math.min(ROOF.stand - 0.1, b.v + 3.4 * dt) : v
    if (roofAt(b.v) === null) b.v = ROOF.roofs.find(r => r.v0 > b.v)!.v0 + 0.1
    b.u += ((s.phase === 'line' ? 0.68 : -1) - b.u) * Math.min(1, dt * 2); if (s.phase === 'line' && b.v >= ROOF.stand - 0.2) b.at = 'here'
  }
  return []
}
function slipOff(s: RoofS, edge: number): ActCue[] { s.phase = 'hang'; s.pt = 0; s.hung++; s.hangV = edge; s.v = edge - 0.3; s.air = 0; s.speed = 0; s.held = false; s.from = null; call(s, 'roof.hang'); say(s, 'hang'); return ['gauge-down', 'heart' as ActCue] }
function hangStep(s: RoofS, dt: number): ActCue[] {
  const b = s.big; b.u += (s.u + 0.35 - b.u) * Math.min(1, dt * 5); b.v += (s.hangV + 0.42 - b.v) * Math.min(1, dt * 4.5)
  if (s.pt < ROOF.hangS) return []
  // he is up, and there is a line in the notebook with his name on it
  s.phase = 'run'; s.pt = 0; s.v = s.hangV + 0.9; s.u = clamp(s.u - 0.5, -1.2, 1.2); s.want = s.u; s.stumble = 0.35; b.at = 'comes'; if (!s.deal) { s.deal = 'owe'; s.dealAt = s.t } say(s, 'pulled'); return ['keep']
}
/** where the voice is: it wanders, and a gust throws it */
export const spotAt = (t: number, seed: number, lv: number): {x: number; y: number} => { const k = 1 + 0.12 * lv + 0.018 * t, a = seed % 7; return {x: 0.5 + 0.2 * Math.sin(t * 0.52 * k + a) + 0.08 * Math.sin(t * 1.31 * k + a * 2), y: 0.44 + 0.1 * Math.sin(t * 0.43 * k + 1 + a) + 0.045 * Math.sin(t * 1.07 * k)} }
function lineStep(s: RoofS, dt: number): ActCue[] {
  const ev: ActCue[] = []; bigStep(s, dt); s.spot = spotAt(s.pt, s.seed, s.lv); s.drop = Math.max(0, s.drop - dt); s.u += (-0.1 - s.u) * Math.min(1, dt * 2.5)
  if (s.assist && s.auto > 0) { s.auto -= dt; s.thumb = {x: s.spot.x + 0.04, y: s.spot.y}; if (s.auto <= 0) s.thumb = null }
  let to = 0
  if (s.swap > 0) { s.swap -= dt; to = 0.82; s.tired = Math.max(0, s.tired - dt / 5); if (s.swap <= 0) say(s, 'yours') }
  else if (s.thumb && s.drop <= 0) {
    to = clamp(1 - Math.hypot(s.thumb.x - s.spot.x, (s.thumb.y - s.spot.y) * 1.25) / ROOF.touch); s.tired = Math.min(1, s.tired + dt / ROOF.arm)
    if (s.tired >= 1) { s.drop = 1.5; s.tired = 0.55; s.thumb = null; s.auto = 0; call(s, 'roof.arm'); ev.push('gauge-down') }
  } else s.tired = Math.max(0, s.tired - dt / 5)
  if (canSwap(s) && s.tired > 0.55 && (!s.bark || s.t - s.bark.at > 5)) say(s, 'give')
  s.clear += (to - s.clear) * Math.min(1, dt * (to > s.clear ? 7 : 4.5)); const on = s.clear > ROOF.on
  if (on) { s.got += dt; s.run += dt; if (s.run - dt < 0.05) ev.push('tune') } else { if (s.run > 1.6) { call(s, 'roof.oy'); ev.push('crowd-groan') } else if (s.run > 0) ev.push('static'); s.run = 0 }
  // something happens there; in here he only sees what it does to them
  if (!s.news && s.pt >= ROOF.news) { s.news = on ? 'heard' : 'missed'; call(s, on ? 'roof.roar' : 'roof.what', on); if (on) burst(s, 'spark', {u: 0, y: 1.9, v: ROOF.stand}, 12); ev.push(on ? 'crowd-roar' : 'crowd-murmur') }
  if (s.pt >= ROOF.lineS) return ev.concat(finish(s, s.got / ROOF.lineS < 0.25 ? 'lost' : s.swapped ? 'shared' : 'held'))
  return ev
}
export function roofStep(s: RoofS, dt: number): ActCue[] {
  if (s.done) return []
  s.t += dt; s.pt += dt; const thunder = s.strikes.some(x => x > s.t - dt && x <= s.t), ev: ActCue[] = thunder ? ['tick'] : []
  if (s.phase === 'climb') {
    s.stumble = Math.max(0, s.stumble - dt); s.y += clamp(s.toY - s.y, -5 * dt, 2.9 * dt); if (gustAt(s) > 0 && gustAt(s) - 0.6 * dt <= 0) ev.push('static')
    if (s.y >= -0.02 && s.toY >= 0) { s.phase = 'run'; s.pt = 0; s.y = 0; ev.push('reveal') }
  } else if (s.phase === 'run') ev.push(...runStep(s, dt))
  else if (s.phase === 'hang') ev.push(...hangStep(s, dt))
  else if (s.phase === 'line') ev.push(...lineStep(s, dt))
  else { bigStep(s, dt); if (s.pt > 3.2) { s.done = true; ev.push('objective') } }
  if (s.t >= s.limit && s.phase !== 'end' && s.phase !== 'line') ev.push(...finish(s, 'lost'))
  return ev
}
/** the act played for him: it runs, goes round what stands there and jumps in time; before the big one it stops and waits for his answer */
function steer(s: RoofS): void {
  if (s.stumble > 0 || s.air > 0) return
  if (atToll(s)) { s.want = 0; s.held = s.big.v - s.v > 2; return }
  const o = s.things.find(x => x.v > s.v && x.v - s.v < 4.5); s.want = o ? (o.u > 0 ? -1.15 : 1.15) : s.big.at === 'aside' && s.big.v > s.v ? -Math.sign(s.big.u) * 0.7 : 0
  const e = edgeAhead(s); if (e !== null && e < 0.55 && s.speed > 4) { s.held = false; leap(s); s.held = true } else s.held = true
}
export function roofInput(s: RoofS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}}): ActCue[] {
  if (s.done || s.phase === 'end') return []
  if (s.phase === 'climb') return i.k === 'down' ? reachUp(s, i.p.x < 0.5 ? -1 : 1) : []
  if (s.phase === 'line') { if (s.swap > 0) return []; s.thumb = i.k === 'up' ? null : {x: i.p.x, y: i.p.y}; return i.k === 'down' ? ['tick'] : [] }
  if (s.phase === 'hang') { s.from = null; s.held = false; return [] }
  if (i.k === 'down') { s.from = {x: i.p.x, u: s.u}; s.held = true; s.want = s.u; return ['step'] }
  if (!s.from) return []
  if (i.k === 'move') { s.want = clamp(s.from.u + (i.p.x - s.from.x) * 7, -ROOF.half, ROOF.half); return [] }
  s.from = null; s.held = false; return leap(s)
}
export function roofTap(s: RoofS): ActCue[] {
  if (s.done || s.phase === 'end') return []
  s.assist = true
  // a player with this one button only must get through too: long after he has heard him out, pressing again is owing
  if (atToll(s)) return s.stood !== null && s.t - s.stood > 5 ? settle(s, 'owe') : ['step']
  if (s.phase === 'climb') return gustAt(s) > 0.3 ? [] : reachUp(s, s.hand || 1)
  if (s.phase === 'line') { if (canSwap(s)) return giveIt(s); s.auto = 1.6; return ['tick'] }
  return ['step']
}
/** the keys: a run held and let go, a step across */
export const roofRun = (s: RoofS, on: boolean): ActCue[] => { if (s.phase === 'climb') return on ? reachUp(s, s.hand || 1) : []; if (s.phase === 'line') { s.thumb = on ? {...s.spot} : null; return [] } if (s.phase !== 'run') return []; s.held = on; return on ? ['step'] : leap(s) }
export const roofSide = (s: RoofS, d: -1 | 1): ActCue[] => { if (s.phase === 'climb') return reachUp(s, d); if (s.phase === 'line') { if (s.thumb) s.thumb.x = clamp(s.thumb.x + 0.08 * d); return [] } s.want = clamp(s.want + 0.75 * d, -ROOF.half, ROOF.half); return ['step'] }

export const heardOf = (s: Pick<RoofS, 'got'>): number => clamp(s.got / ROOF.lineS)
export const roofStars = (s: RoofS): Stars => capped(s, (!s.out || s.out === 'lost' ? 0 : s.out === 'left' ? (heardOf(s) >= 0.35 ? 2 : 1) : heardOf(s) >= 0.62 && !s.hung ? 3 : heardOf(s) >= 0.42 ? 2 : 1) as Stars)

const HANG_Y = -1.62, still = (s: RoofS): boolean => s.phase === 'line' || s.phase === 'end'
const airY = (s: RoofS): number => (s.air > 0 ? 4 * ROOF.hop * (s.air / ROOF.air) * (1 - s.air / ROOF.air) : 0)
const hangY = (s: RoofS): number => (s.pt < 0.35 ? lerp(-0.3, HANG_Y, s.pt / 0.35) : s.pt > ROOF.hangS - 0.7 ? lerp(HANG_Y, 0, clamp((s.pt - ROOF.hangS + 0.7) / 0.7)) : HANG_Y)
/** the end of the cable, over his head (or over the big one's) */
/** the rung a hand is on: each hand owns every second rung of the ladder that is drawn, stays on it while his body goes up past it, and lets go only to take the next but one */
export const rungOf = (s: Pick<RoofS, 'y'>, d: number): L3 => {
  const p = (s.y + ROOF.tall) / ROOF.rung + (d > 0 ? 0 : 1), pair = Math.floor(p / 2), on = clamp((p / 2 - pair - 0.62) / 0.38), k = on * on * (3 - 2 * on)
  const y = ROOF.rungs + ROOF.rung * (2 * (pair + k) - (d > 0 ? 0 : 1)), over = clamp((y - 0.14) / 0.42)
  // past the last rung the two rails bend over the wall, and that is what he takes
  return {u: lerp(0.15, 0.27, over) * d, y: Math.min(y, 0.84), v: lerp(ROOF.railV - 0.09 * Math.sin(Math.PI * on), -0.06, over)}
}
export const cableAt = (s: RoofS): L3 => { const by = s.swap > 0, at = by ? s.big : s, q = s.thumb ?? {x: 0.5, y: 0.6}, up = by || (s.phase === 'line' && !!s.thumb); return {u: at.u + 0.2 + (up ? (q.x - 0.5) * 0.5 : 0.08), y: (by ? 2.0 : 1.55) * (up ? 1 : 0.55) + (up ? (0.5 - q.y) * 0.3 : 0), v: at.v + (up ? 0.12 : 0.24)} }

export const ROOF_DEF: Act3dDef<RoofS> = {
  kind: 'roof', start: o => roofStart(o), step: roofStep, input: roofInput, tap: roofTap, stars: roofStars,
  result: s => resultOf(roofStars(s), {'roof:line': s.out ?? 'lost', ...(s.deal ? {'roof:deal': s.deal} : {}), ...(s.hung ? {'roof:hung': true} : {}), ...(s.news === 'heard' ? {'roof:heard': true} : {}), ...(s.slips > 1 ? {'roof:knee': true} : {}), ...(s.hole ? {'roof:saw-hole': true} : {})}),
  words: s => {
    const e = edgeAhead(s), g = s.phase === 'climb' ? (gustAt(s) > 0 ? 'gust' : 'climb') : s.phase === 'hang' ? 'hang' : s.phase === 'end' ? 'done' : s.phase === 'line' ? (s.swap > 0 ? 'his' : s.drop > 0 ? 'drop' : !s.thumb ? 'take' : canSwap(s) ? 'shake' : 'hold')
      : atToll(s) ? 'toll' : !s.held && s.speed < 0.5 ? 'run' : e !== null && e < 4 ? 'edge' : 'dark'
    return {goal: `story.act3d.roof.goal.${g}`, hint: 'story.act3d.roof.hint'} },
  say: s => (s.bark && s.t - s.bark.at < (s.bark.key.endsWith('toll') ? 3.4 : 2.6) ? {key: s.bark.key, who: s.bark.who} : null),
  meter: s => (s.phase === 'climb' ? 0.2 * clamp(1 + s.y / ROOF.tall) : still(s) ? 0.55 + 0.45 * heardOf(s) : 0.2 + 0.35 * clamp(s.v / ROOF.stand)),
  plane: () => null, score: s => Math.round(100 * heardOf(s)), clock: () => 19 * 60 + 40,
  scene: s => ({k: 'roof', phase: s.phase, pt: s.pt, flash: flashAt(s), gust: gustAt(s), things: s.things, hint: s.phase === 'run' && s.held && s.air <= 0 && jumpNow(s), toll: atToll(s), clear: s.clear, news: s.news === 'heard' ? s.pt - ROOF.news : null, cable: still(s) ? cableAt(s) : null, holds: s.phase === 'line' && (s.swap > 0 || !!s.thumb), out: s.out}),
  hero: s => {
    if (s.phase === 'climb') { const up = (d: number): L3 => rungOf(s, d), g = gustAt(s)
      return {at: {u: 0.02 * Math.sin(s.t * 9) * g, /* a boy of seven stands a little higher on it, or his hand closes under the rung */ y: s.y + 0.14 * clamp(-s.y / 0.4), v: ROOF.ladderV}, face: 0, pose: {speed: s.toY - s.y > 0.03 ? 0.7 : 0, effort: 0.6, lookDown: s.stumble > 0 ? 0.6 : -0.35, crouch: g >= 1 ? 0.3 : 0.05, reachR: up(1), reachL: up(-1), grip: 1, mood: g > 0 || s.stumble > 0 ? 'worried' : 'neutral'}} }
    if (s.phase === 'hang') { const e = (d: number): L3 => ({u: s.u + 0.17 * d, y: 0.02, v: s.hangV + 0.05}); return {at: {u: s.u, y: hangY(s), v: s.pt > ROOF.hangS - 0.7 ? lerp(s.hangV - 0.24, s.hangV + 0.6, clamp((s.pt - ROOF.hangS + 0.7) / 0.7)) : s.hangV - 0.24}, face: 0, pose: {speed: 0, lookDown: s.pt < 1.4 ? 0.5 : -0.5, reachR: e(1), reachL: e(-1), grip: 1, mood: 'worried', effort: 1}} }
    if (still(s)) { const c = cableAt(s), mine = s.swap <= 0 && s.phase === 'line', won = s.phase === 'end' && (s.out === 'held' || s.out === 'shared'), gone = s.out === 'left' && s.pt > 0.5
      return {at: {u: s.u, y: 0, v: s.v - (gone ? Math.min(6, (s.pt - 0.5) * 3) : 0)}, face: gone ? Math.PI : 0.08, pose: {speed: gone ? 3 : 0, lookDown: s.phase === 'end' && !won ? 0.4 : -0.2, lean: mine && s.thumb ? -0.04 - 0.03 * s.tired * Math.sin(s.t * 23) : 0, mood: won ? 'proud' : s.news === 'heard' && s.pt - ROOF.news < 2.5 ? 'proud' : s.clear > ROOF.on ? 'smile' : 'worried', grip: 1, ...(mine ? {reachR: c} : {}), panting: s.pt < 3 && s.phase === 'line'}} }
    return {at: {u: s.u, y: airY(s), v: s.v}, face: 0, pose: {speed: s.stumble > 0 ? 0.8 : s.speed, effort: s.speed / ROOF.max, crouch: s.air > 0 ? 0.25 : 0, lean: s.air > 0 ? 0.12 : 0, lookDown: s.air > 0 ? 0.2 : 0, mood: atToll(s) ? 'worried' : 'neutral'}} },
  cast: s => {
    const b = s.big, out: (ArenaActor & {who: string})[] = []
    const pull = s.phase === 'hang', hold = s.phase === 'line' && s.swap > 0, d = s.t - s.dealAt, shown = b.at !== 'comes' || s.phase === 'line' || s.v - b.v < 9
    if (!shown) return out
    const grabs = s.deal === 'past' && d < 0.9
    out.push({who: 'big', at: {u: b.u, y: 0, v: b.v}, face: pull ? Math.PI : b.at === 'waits' ? Math.PI : b.at === 'aside' ? (b.u > 0 ? 1.9 : -1.9) : b.at === 'here' ? /* and at the end he turns to the one who held it */ (s.phase === 'end' && s.out !== 'left' && s.out !== 'lost' ? -0.25 : 0.35) : 0,
      pose: {speed: b.at === 'comes' ? 3.2 : 0, crouch: pull ? 0.55 : 0, lookDown: pull ? 0.7 : s.deal === 'owe' && d < 2.6 ? 0.5 : 0, mood: s.deal === 'word' || (s.phase === 'end' && s.out !== 'left' && s.out !== 'lost') ? 'warm' : 'neutral', grip: 0.8,
        ...(pull ? {reachR: {u: s.u + 0.16, y: Math.max(0, hangY(s) + 1.5), v: s.hangV}} : hold ? {reachR: cableAt(s)} : grabs ? {reachR: {u: s.u, y: 1.2, v: s.v}} : atToll(s) ? {reachR: {u: b.u + 0.1, y: 1.12, v: b.v - 0.55}} : {})}}); return out },
  cam: (s, aspect) => { const tall = aspect < 1, f = flashAt(s)
    if (s.phase === 'climb') { const down = s.stumble > 0 ? 1 : 0; return {at: {u: 0.95, y: s.y + 2.35 + 0.5 * down, v: -1.95}, look: {u: 0.02, y: s.y + 1.25 - 1.9 * down, v: -0.2}, fov: tall ? 62 : 46, rate: 5} }
    if (s.phase === 'hang') { const k = clamp(s.pt / 0.6); return {at: {u: s.u + 1.25, y: lerp(1.5, 0.5, k), v: s.hangV - 2.15}, look: {u: s.u + 0.1, y: lerp(0.2, -0.05, k), v: s.hangV}, fov: tall ? 68 : 56, rate: 6} }
    if (s.phase === 'end') return {at: {u: 0.8, y: 1.6, v: s.v - 3.4}, look: {u: 0.1, y: 2.5, v: s.v + 8}, fov: tall ? 62 : 48, rate: 2}
    if (s.phase === 'line') { const k = clamp(s.pt / 4); return {at: {u: lerp(0.7, 0.62, k), y: lerp(1.75, 1.35, k), v: s.v - lerp(3.9, 3.0, k)}, look: {u: 0.12, y: lerp(1.7, 2.35, k), v: s.v + 7}, fov: tall ? 60 : 46, rate: 3} }
    const k = clamp(s.speed / ROOF.max), toll = atToll(s)
    return {at: {u: s.u * 0.88 + (toll ? 0.75 : 0.3), y: (tall ? 2.55 : 2.1) - 0.3 * k + 0.35 * airY(s), v: s.v - (tall ? 4.4 : 3.9) + 0.5 * k}, look: {u: s.u * 0.7 + 0.1, y: (tall ? 0.75 : 1.0) + 0.2 * airY(s), v: s.v + 5}, fov: (tall ? 62 : 50) + 11 * k + 1.5 * f, rate: 8} },
}
