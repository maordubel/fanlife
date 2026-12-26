/**
 * LIFE · the acts in the street — THE BALL BACK (ball-back; mini-games wave 4): the boy on the line, eight years old, and a
 * ball that has just gone out. In front of him three of ours are moving and two of theirs are on them; for two seconds one of
 * them is alone, and he lifts his arm. STRETCH back and to the side and the way the ball will fly is drawn on the evening;
 * let go, and it is in his hands, or it is not. Quick, and the other side is still turning round. Exact, and he need not
 * move. A good one is a chance; three in a row and the whole end is up. The last one is a goal, and he is the one person in
 * the ground who does not see it: he is already looking for the other ball (a true story, of another boy, in another town).
 *
 *   gate    outside the wall of the practice ground: it came over, and three of the team stand on their steps behind it, seen
 *           from the waist up, and ask for it with both arms. A steward walks along the wall. Only the man he has just passed
 *           is free: it goes behind his back, or it comes back down to him. Nobody scores here: the last one is a thank you.
 *           (owner, 25.12.2026: "the picture had nothing to do with the game". The steps were higher than the wall, so whoever
 *           waited for the ball could not be seen, and somebody had drawn a goal on the wall to shoot at.)
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const BALL_BACK = 'ball-back' as unknown as ActId
/** the line, the part of the pitch they move in, how long one of them is alone, and what counts as in his hands */
export const TOSS = {line: 1, v0: 3.4, v1: 9.6, uMax: 2.7, freeS: 2.7, gapS: 0.8, quick: 2.6, near: 0.62, reach: 1.25, limitS: 54, balls: 9, hands: {u: 0.02, y: 1.18, v: 0.34}, g: 9.8, wallV: 4.2, wallY: 2.3, stepY: 1.5, stepV: 4.92, /** the steward's walk under the wall, what he stands at its end before he turns, and how long a man is behind his back */ beat: {v: 3.75, uMax: 1.72, standS: 0.75, speed: 0.8, run: 3, freeS: 2}} as const
export type Man = {u: number; v: number; y: number; tu: number; tv: number; ours: boolean; run: number; /** which of ours he keeps close to */ on: number}
export type TossS = Act3dState & {kind: 'toss'; v: 'pitch' | 'gate'; men: Man[]; free: number; freeAt: number; phase: 'in' | 'held' | 'fly' | 'after' | 'end'; phaseT: number; heldAt: number; draw: {x: number; y: number; aspect: number} | null; pull: {u: number; v: number} | null
  ball: L3; flight: {from: L3; to: L3; T: number; t0: number; up: number; short: boolean; /** it left his hands while the steward could see where it goes */ seen: boolean} | null; got: number | null; given: number; good: number; exact: number; quickN: number; chain: number; best: number; lost: number; roar: number; goal: boolean; call: ActCall | null; inFrom: L3; /** the man under the wall, and whether it came down to him */ guard: {u: number; dir: 1 | -1; /** at the end of his walk: how long he has stood there */ stood: number} | null; took: boolean; next: () => number}

export function tossStart(o: {act: TossS['act']; seed: number; level: number; v?: string}): TossS {
  const next = seeded(o.seed), gate = o.v === 'gate', men: Man[] = (gate ? [-1.5, 0, 1.5] : [-1.7, 0.4, 1.9, -0.6, 1.3]).map((u, i) => { const v = gate ? TOSS.stepV : 5 + ((i * 1.7) % 3.6); return {u, v, y: gate ? TOSS.stepY : 0, tu: u, tv: v, ours: gate || i < 3, run: 0, on: i - 3} })
  return {act: o.act, kind: 'toss', v: gate ? 'gate' : 'pitch', t: 0, done: false, lv: o.level, limit: TOSS.limitS, assist: false, fx: [], seed: o.seed, men, free: 0, freeAt: -9, phase: 'in', phaseT: 0, heldAt: 0, draw: null, pull: null, ball: {u: -2, y: 0.12, v: 4}, flight: null, got: null, given: 0, good: 0, exact: 0, quickN: 0, chain: 0, best: 0, lost: 0, roar: 0, goal: false, call: null, inFrom: {u: -1.6, y: 0.12, v: gate ? 3.2 : 4.4}, guard: gate ? {u: -TOSS.beat.uMax, dir: 1, stood: 0} : null, took: false, next}
}
const say = (s: TossS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const go = (s: TossS, p: TossS['phase']) => { s.phase = p; s.phaseT = 0 }
const lifeOf = (s: TossS): number => (s.v === 'gate' ? TOSS.beat.freeS - 0.1 * s.lv : TOSS.freeS - 0.22 * s.lv)
/** how much of his two seconds is left (0: he is marked, or it is nobody's; at the wall: he is not the one just passed) */
export const alone = (s: TossS, i: number): number => (i !== s.free || !s.men[i]!.ours || s.took ? 0 : clamp(1 - (s.t - s.freeAt) / lifeOf(s)))
export const lastBall = (s: TossS): boolean => s.t > s.limit - 11 || s.given >= TOSS.balls - 1

/** where a pull sends it: the finger goes back, it goes forward; to the side, it goes the other way */
export function aimOf(s: TossS, dx: number, dy: number): {u: number; v: number} {
  const gate = s.v === 'gate', p = clamp(dy / 0.3, 0, 1.15); return {u: clamp((-dx / 0.42) * (gate ? 2.4 : 3.2) * (0.55 + 0.45 * p), -3.4, 3.4), v: gate ? 2.6 + 3.9 * p : TOSS.line + 1.2 + 8.4 * p}
}
/** the way it goes from his hands to there: up and down, one arc (the dots on the glass and the ball itself) */
export function arc(s: TossS, to: {u: number; v: number}): {from: L3; to: L3; T: number; up: number; short: boolean} {
  const from = TOSS.hands, gate = s.v === 'gate', d = Math.hypot(to.u - from.u, to.v - from.v), T = gate ? 0.95 : 0.34 + d * 0.062, y1 = gate ? TOSS.stepY + 1.5 : 1.0
  // over the wall or against it
  const k = (TOSS.wallV - from.v) / Math.max(0.1, to.v - from.v), up = (TOSS.g * T * T) / 8, yAt = lerp(from.y, y1, k) + 4 * up * k * (1 - k), short = gate && (k > 1 || yAt < TOSS.wallY)
  return {from: {...from}, to: {u: to.u, y: y1, v: to.v}, T, up, short}
}
export const onArc = (a: {from: L3; to: L3; up: number}, k: number): L3 => ({u: lerp(a.from.u, a.to.u, k), y: lerp(a.from.y, a.to.y, k) + 4 * a.up * k * (1 - k), v: lerp(a.from.v, a.to.v, k)})

/** the steward's round: whoever he has just passed is behind his back, until he turns. A ball he saw he goes after */
function patrol(s: TossS, dt: number): void {
  const g = s.guard; if (!g) return
  const B = TOSS.beat, after = s.flight?.seen ? s.flight.to.u : s.took && s.phase === 'after' ? s.ball.u : null
  if (after !== null) { g.u += clamp(after - g.u, -B.run * dt, B.run * dt); return }
  if (s.phase === 'end') return
  const was = g.u; g.u = clamp(g.u + g.dir * (B.speed + 0.05 * s.lv) * dt, -B.uMax, B.uMax)
  s.men.forEach((m, i) => { if ((was - m.u) * g.dir < 0 && (g.u - m.u) * g.dir >= 0) { s.free = i; s.freeAt = s.t } })
  if (g.u * g.dir >= B.uMax && (g.stood += dt) > B.standS) { g.dir = g.dir > 0 ? -1 : 1; g.stood = 0; s.freeAt = -9 }
}
function loose(s: TossS): void { // one of ours shakes him off
  if (s.v === 'gate') return
  const ours = s.men.map((m, i) => (m.ours ? i : -1)).filter(i => i >= 0 && i !== s.free); s.free = ours[Math.floor(s.next() * ours.length)]!; s.freeAt = s.t
  const m = s.men[s.free]!; m.tu = clamp(-m.u * 0.6 + (s.next() - 0.5) * 3.4, -TOSS.uMax, TOSS.uMax); m.tv = TOSS.v0 + 0.4 + s.next() * (TOSS.v1 - TOSS.v0 - 1.4)
}
export function tossStep(s: TossS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.phaseT += dt; s.roar += ((s.phase === 'end' && s.goal ? 1 : s.phase === 'after' && s.got !== null ? 0.35 + 0.18 * s.chain : 0.1 + 0.08 * s.chain) - s.roar) * Math.min(1, dt * 2.6)
  const life = lifeOf(s); patrol(s, dt)
  if (s.v === 'pitch' && s.phase !== 'end' && s.t - s.freeAt > life + TOSS.gapS) { loose(s); if (s.phase === 'held') ev.push('step') }
  if (s.v === 'pitch') for (const [i, m] of s.men.entries()) {
    if (!m.ours) { const f = s.men[m.on]!, late = m.on === s.free ? alone(s, m.on) : 0, off = 0.86 + 2.3 * late, a = m.on === 0 ? -0.6 : 0.7; m.tu = f.u + Math.sin(a) * off; m.tv = f.v + Math.cos(a) * off * 0.8 }
    else if (i !== s.free && Math.hypot(m.tu - m.u, m.tv - m.v) < 0.25) { m.tu = clamp(m.u + (s.next() - 0.5) * 2.4, -TOSS.uMax, TOSS.uMax); m.tv = clamp(m.v + (s.next() - 0.5) * 2.4, TOSS.v0, TOSS.v1) }
    const du = m.tu - m.u, dv = m.tv - m.v, d = Math.hypot(du, dv), sp = m.ours ? (i === s.free ? 1.9 + 0.15 * s.lv : 0.9) : 2.7, w = Math.min(d, sp * dt); if (d > 0.02) { m.u += (du / d) * w; m.v += (dv / d) * w } m.run = d > 0.06 ? sp : 0
    // two men are never in one place: whoever comes second stops an arm short, and three of ours do not stand in one heap (26.12.2026)
    for (const o of s.men) if (o !== m) { const x = m.u - o.u, z = m.v - o.v, near = Math.hypot(x, z), room = m.ours && o.ours ? 1.9 : 1.15 /* (four of them stood chest to chest, 26.12.2026) */; if (near < room) { const push = Math.min(room - near, (near < 0.8 ? 6 : 1.1) * dt), n = near || 1; m.u += ((near ? x : 1) / n) * push; m.v += (z / n) * push } }
  }
  if (s.phase === 'in') { const k = clamp(s.phaseT / 0.75), a = s.inFrom; s.ball = {u: lerp(a.u, 0, k), y: k >= 1 ? 1.18 : 0.12 + Math.abs(Math.sin(k * 9)) * 0.45 * (1 - k) + (k > 0.8 ? (k - 0.8) * 5 : 0), v: lerp(a.v, TOSS.hands.v, k)}; if (k >= 1) { go(s, 'held'); s.heldAt = s.t; ev.push('bounce'); if (s.t - s.freeAt > life * 0.5) loose(s) } }
  if (s.phase === 'held') s.ball = {...TOSS.hands, y: TOSS.hands.y + (s.pull ? 0.34 : 0), v: TOSS.hands.v - (s.pull ? 0.22 : 0)}
  if (s.phase === 'fly' && s.flight) { const f = s.flight, k = (s.t - f.t0) / f.T
    if (f.short && k > 0.42) { s.ball = {u: f.to.u * 0.42, y: 0.12, v: 3.2}; s.flight = null; s.chain = 0; s.lost++; say(s, 'wall', false); ev.push('bounce'); s.got = null; go(s, 'after') }
    else if (k >= 1) { s.ball = {...f.to}; s.flight = null; ev.push(...land(s, f.to, f.seen)) } else s.ball = onArc(f, k) }
  if (s.phase === 'after') { // it goes on without him
    // nobody up there put a hand out while he was looking: down it comes, into his
    if (s.took && s.guard) { const k = clamp(s.phaseT / 0.7), a = s.inFrom; s.ball = {u: lerp(a.u, s.guard.u, k), y: lerp(a.y, 1.15, k) + 2.8 * k * (1 - k), v: lerp(a.v, TOSS.beat.v - 0.32, k)} }
    if (s.got !== null && s.v === 'pitch') { const m = s.men[s.got]!, k = clamp((s.phaseT - 0.25) / 0.8); s.ball = {u: lerp(m.u, m.u > 0 ? 7 : -7, k * k), y: k > 0 ? 0.12 : 1, v: lerp(m.v, 13, k)} } else if (s.got !== null) { const m = s.men[s.got]!; s.ball = {u: m.u, y: m.y + 1.5, v: m.v - 0.25} }
    if (s.goal && s.phaseT > 1.15) { const gate = s.v === 'gate'; go(s, 'end'); say(s, gate ? 'thanks' : 'goalback', true); ev.push(...(gate ? ['clap' as const, 'crowd-murmur' as const] : ['crowd-roar' as const, 'horn' as const])); if (!gate) burst(s, 'confetti', {u: 0, y: 2.4, v: 3}, 30) }
    else if (!s.goal && s.phaseT > 1.25) { if (s.t >= s.limit || s.given >= TOSS.balls) { go(s, 'end'); ev.push(s.v === 'gate' ? 'clap' : 'whistle') } else { const u = (s.next() - 0.5) * 3.6, v = 3.4 + s.next() * 2; s.inFrom = s.took && s.guard ? {u: s.guard.u, y: 0.12, v: 3.1} : {u, y: 0.12, v: s.v === 'gate' ? 2.9 : v}; s.got = null; s.took = false; go(s, 'in'); ev.push('kick') } } }
  if (s.phase === 'held' && s.t >= s.limit + 5) { go(s, 'end'); ev.push(s.v === 'gate' ? 'clap' : 'whistle') }
  // whoever caught the last one holds it before his chest: at the height it came down to it hid his face (26.12.2026)
  if (s.phase === 'end' && s.v === 'gate' && s.got !== null) { const m = s.men[s.got]!, k = clamp(s.phaseT / 0.4); s.ball = {u: m.u, y: m.y + lerp(1.5, 1.12, k), v: m.v - lerp(0.25, 0.3, k)} }
  if (s.phase === 'end' && s.phaseT > 2.2) { s.done = true; ev.push('objective') }
  return ev
}
function land(s: TossS, p: L3, seen: boolean): ActCue[] {
  s.given++; let at = -1, best = 9; s.men.forEach((m, i) => { const d = Math.hypot(m.u - p.u, (m.v - p.v) * (s.v === 'gate' ? 0.8 : 1)); if (d < best) { best = d; at = i } })
  const m = s.men[at]!, open = s.v === 'gate' ? !seen : alone(s, at) > 0
  go(s, 'after')
  if (seen) { s.got = null; s.took = true; s.inFrom = {...p}; s.chain = 0; s.lost++; say(s, 'steward', false); return ['bounce', 'crowd-groan'] }
  if (best > TOSS.reach || !m.ours || (!open && s.v === 'pitch' && s.next() > 0.3)) { s.got = null; s.chain = 0; s.lost++; say(s, !m.ours ? 'theirs' : best > TOSS.reach ? 'nobody' : 'marked', false); return ['crowd-groan'] }
  const exact = best < TOSS.near, quick = s.t - s.heldAt < TOSS.quick + 0.5
  s.got = at; s.good++; if (exact) s.exact++; if (quick) s.quickN++; s.chain = open ? s.chain + 1 : 0; s.best = Math.max(s.best, s.chain); burst(s, 'spark', {u: m.u, y: m.y + 1.1, v: m.v}, 8)
  s.goal = lastBall(s) && open && s.good >= 3; say(s, exact && quick ? 'quick' : exact ? 'exact' : 'gothim', true)
  return ['clap', ...(s.chain >= 2 ? ['crowd-murmur' as const] : [])]
}
export function throwTo(s: TossS, to: {u: number; v: number}): ActCue[] { if (s.phase !== 'held') return []; const a = arc(s, to), at = s.men.reduce((b, m, i) => (Math.abs(m.u - to.u) < Math.abs(s.men[b]!.u - to.u) ? i : b), 0); s.flight = {...a, t0: s.t, seen: s.v === 'gate' && !a.short && alone(s, at) <= 0}; s.pull = null; s.draw = null; go(s, 'fly'); return ['flick'] }
export function tossInput(s: TossS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; aspect?: number}): ActCue[] {
  if (s.done || s.phase === 'end') return []
  if (i.k === 'down') { s.draw = {...i.p, aspect: i.aspect ?? 0.5}; return s.phase === 'held' ? ['tick'] : [] }
  const d = s.draw; if (!d) return []
  const dx = (i.p.x - d.x) * (d.aspect < 1 ? 1 : d.aspect), dy = i.p.y - d.y
  if (i.k === 'move') { s.pull = dy > 0.02 && s.phase === 'held' ? aimOf(s, dx, dy) : null; return [] }
  const to = s.phase === 'held' && dy > 0.05 ? aimOf(s, dx, dy) : null; s.pull = null; s.draw = null; return to ? throwTo(s, to) : []
}
/** the tap way: to the one who is alone, near enough; when nobody is, he waits */
export function tossTap(s: TossS): ActCue[] {
  if (s.done || s.phase !== 'held') return []
  s.assist = true; if (alone(s, s.free) < 0.15) return ['tick']
  const m = s.men[s.free]!, T = 0.75, d = Math.hypot(m.tu - m.u, m.tv - m.v), k = d ? Math.min(1, (1.9 * T) / d) : 0; return throwTo(s, {u: lerp(m.u, m.tu, k) + (s.next() - 0.5) * 0.7, v: lerp(m.v, m.tv, k)})
}
export const tossStars = (s: TossS): Stars => capped(s, (s.good >= 6 && s.lost <= 1 && s.exact >= 3 ? 3 : s.good >= 4 && s.good > s.lost ? 2 : s.good >= 2 ? 1 : 0) as Stars)

export const TOSS_DEF: Act3dDef<TossS> = {
  kind: 'toss', start: o => tossStart(o), step: tossStep, input: tossInput, tap: tossTap, stars: tossStars,
  result: s => resultOf(tossStars(s), {'act:ball:good': s.good, 'act:ball:goal': s.goal && s.v === 'pitch', 'crew:ball:quick': s.quickN}),
  words: s => ({goal: `story.act3d.toss.goal.${s.phase === 'end' ? (s.v === 'gate' ? 'gate.end' : s.goal ? 'goal' : 'done') : s.v === 'gate' ? (alone(s, s.free) > 0 ? 'gate' : 'gate.wait') : alone(s, s.free) > 0 ? 'free' : 'wait'}`, hint: `story.act3d.toss.hint${s.v === 'gate' ? '.gate' : ''}`}),
  say: s => (s.t < 2.6 ? {key: `story.act3d.toss.say.${s.v}`, who: 'neighbour'} : s.took && s.phase === 'after' ? {key: 'story.act3d.toss.say.steward', who: 'steward'} : null),
  meter: s => clamp(s.t / s.limit), plane: () => null, score: s => s.good, clock: s => (s.v === 'gate' ? 16 * 60 + 30 : 17 * 60 + 20),
  scene: s => { const a = s.pull ? arc(s, s.pull) : null; return {k: 'toss', v: s.v, ball: {...s.ball}, roar: s.roar, men: s.men.map((m, i) => ({u: m.u, v: m.v, y: m.y, ours: m.ours, alone: alone(s, i)})), path: a ? Array.from({length: 11}, (_, i) => onArc(a, (i + 1) / 11)) : [], land: a ? {...a.to} : null, bad: !!a?.short, goal: s.phase === 'end' && s.goal} },
  hero: s => { const up = !!s.pull, k = s.phase === 'fly' ? clamp((s.t - (s.flight?.t0 ?? s.t)) / 0.25) : 0, b = s.ball, hold = s.phase === 'held' || (s.phase === 'in' && s.phaseT > 0.55), end = s.phase === 'end', back = end && s.goal && s.v === 'pitch', over = end && s.v === 'gate'
    // at the goal he has his back to it: there is another ball by the boards
    return {at: {u: back ? 1.15 : 0, y: 0, v: back ? -0.7 : 0}, face: back ? Math.PI * 0.86 : over && s.phaseT > 1.5 ? -Math.PI * 0.84 * clamp((s.phaseT - 1.5) / 0.6) : s.pull ? -Math.atan2(s.pull.u, s.pull.v) * 0.8 : 0, pose: {speed: 0, lean: up ? -0.16 : k > 0 && k < 1 ? 0.22 : 0, effort: up ? 0.5 : 0, mood: back ? 'surprised' : over ? 'laugh' : end ? 'smile' : 'neutral', gesture: over && s.phaseT < 1.6 ? 'wave' : null, crouch: back && s.phaseT < 0.9 ? 0.7 : 0, celebrate: back && s.phaseT > 1.1,
      ...(hold ? {grip: 0.4, reachR: {u: b.u + 0.12, y: b.y, v: b.v - 0.02}, reachL: {u: b.u - 0.12, y: b.y, v: b.v - 0.02}} : k > 0 && k < 1 ? {reachR: {u: 0.14, y: 1.45, v: 0.5}, reachL: {u: -0.14, y: 1.45, v: 0.5}} : {})}} },
  cast: s => { const gate = s.v === 'gate', out: (ArenaActor & {who: string})[] = s.men.map((m, i) => { const wave = alone(s, i) > 0.1, moving = m.run > 0, got = s.got === i && s.phase === 'after', end = s.phase === 'end'
    // at the wall they face him, and what they do with their arms is the whole game: both up, high and wide, he throws to this one
    // (that is seen over the top of a wall and on a small glass, where one waving hand is not); the others lean and wait
    const face = moving && !wave ? -Math.atan2(m.tu - m.u, m.tv - m.v) : Math.PI + Math.atan2(-m.u, m.v) * 0.6, sway = 0.09 * Math.sin(s.t * 7 + i), up = (o: number, y: number, v: number) => ({reachR: {u: m.u - o, y: m.y + y, v: m.v + v}, reachL: {u: m.u + o, y: m.y + y, v: m.v + v}})
    const keeps = gate && end && s.got === i
    const arms: Partial<ArenaActor['pose']> = keeps ? {grip: 0.4, ...up(0.12, 1.12, -0.3)} : got ? {grip: 0.4, ...up(0.12, 1.5, -0.27)} : end ? {} : wave && gate ? up(0.36 + sway, 1.94, -0.1) : gate ? up(0.3, 1.02, -0.3) : {}
    return {who: `play:${i}`, at: {u: m.u, y: m.y, v: m.v}, face, pose: {speed: m.run, effort: moving ? 0.4 : 0, lean: gate && !wave && !got && !end ? 0.14 : 0, gesture: (wave && !got && !gate) || (gate && end && i === 1 && !keeps) ? 'wave' : null, mood: got || (gate && end) ? 'laugh' : wave ? 'smile' : 'neutral', celebrate: end && (s.goal || (gate && s.good > 1)) && m.ours && !(gate && (i === 1 || keeps)), ...arms, /* whoever marks a man stands low, his arms wide */ ...(!m.ours && !moving && s.phase !== 'end' ? {crouch: 0.3, lean: 0.12, reachR: {u: m.u + 0.5, y: m.y + 1.08, v: m.v - 0.2}, reachL: {u: m.u - 0.5, y: m.y + 1.08, v: m.v - 0.2}} : {})}} })
    // the man under the wall: his back is the whole game. With the ball in his arms he looks at the one who threw it
    const g = s.guard; if (g) { const has = s.took && s.phase === 'after' && s.phaseT > 0.55, chase = !!s.flight?.seen || (s.took && !has), b = s.ball, to = s.flight?.seen ? s.flight.to.u : b.u, moves = s.phase !== 'end' && !has && (chase ? Math.abs(to - g.u) > 0.05 : !g.stood), walks = moves || !!g.stood, dir = chase ? Math.sign(to - g.u) || 1 : g.dir
      out.push({who: 'steward', at: {u: g.u, y: 0, v: TOSS.beat.v}, face: walks ? (-Math.PI / 2) * dir : Math.PI, pose: {speed: moves ? (chase ? TOSS.beat.run : TOSS.beat.speed) : 0, mood: has ? 'proud' : 'neutral', ...(has ? {grip: 0.4, reachR: {u: b.u - 0.12, y: b.y, v: b.v + 0.02}, reachL: {u: b.u + 0.12, y: b.y, v: b.v + 0.02}} : {})}}) }
    return out },
  cam: (s, aspect) => { const tall = aspect < 1, a = s.pull?.u ?? 0
    if (s.phase === 'end' && s.v === 'gate') return {at: {u: 1.05, y: 1.3, v: -2.2}, look: {u: -0.05, y: 1.95, v: 4.2}, fov: tall ? 58 : 44, rate: 3}
    if (s.phase === 'end') return s.goal ? {at: {u: 1.5, y: 1.35, v: -3.1}, look: {u: 0.75, y: 1.45, v: 2.2}, fov: tall ? 56 : 42, rate: 3} : {at: {u: 1.1, y: 1.5, v: 2.7}, look: {u: 0, y: 1.05, v: 0}, fov: tall ? 50 : 38, rate: 3}
    return s.v === 'gate' ? {at: {u: 0.42 + a * 0.08, y: 1.85, v: -2.9}, look: {u: 0.05 + a * 0.2, y: 1.95, v: 4.2}, fov: tall ? 56 : 44, rate: 4} : {at: {u: 0.5 + a * 0.12, y: 2.75, v: -3.0}, look: {u: a * 0.35, y: 0.9, v: 5.6}, fov: tall ? 60 : 46, rate: 4} },
}
