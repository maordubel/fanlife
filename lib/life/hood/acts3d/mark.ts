/**
 * LIFE · the acts in the street — HOLD THE RESULT (hold-result; mini-games wave 5): fifteen, his own team, one goal up and
 * the last minutes. Their striker comes at him with the ball. The finger is his feet: SLIDE with him, stay between him and
 * the goal, and wait. A striker shows the ball when he pushes it too far in front of himself; that is when a leg goes in
 * (FLICK up), and not before. Too early, and he is gone past, and everybody saw. And there is the other way, the grown up
 * one: stand on the inside, walk him to the line, close the corner, and let a friend come and take it.
 *
 * And at the line six people stand round one wristwatch. Before his last attack the lens goes to them, and from there on
 * they count it out aloud from ten: whoever still stands in front of him at the last number has held it.
 *
 * Built the way defending is taught: delay first, side on, eyes on the ball and not on the feet, show him the line.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const HOLD_RESULT = 'hold-result' as unknown as ActId
export const MARK = {uMax: 3.1, line: 2.75, from: 11, box: 0.4, gap: 1.5, reach: 1.25, attacks: 4, limitS: 62, sideS: 1.15, passU: 0.95, speed: 3.6, /** the goal behind him, and the shot's flight */ goalV: -10, shotAt: 0.75, flyS: 0.55, /** the picture of the watch before the last attack, and how fast a crowd counts a second */ watchS: 2.3, count: 10, countS: 0.82} as const
/** where the one with the watch stands: off the line, between two cones; the five round him are the picture's (close.ts) */
export const WATCH = {u: 4.5, v: 4.3, wrist: {u: 4.22, y: 1.22, v: 4.28}} as const
export type MarkS = Act3dState & {kind: 'mark'; n: number; phase: 'come' | 'won' | 'past' | 'corner' | 'set' | 'end'; phaseT: number; at: {u: number; v: number}; want: number; run: number; him: {u: number; v: number; to: number; lean: number}; ball: L3; touch: number; /** how far in front of him the ball is, and whether it is there to be won */ open: number; every: number; feint: number; feintAt: number; pinned: number; lunge: number; wins: number; corners: number; lost: number; shots: number; goals: number; early: number; friend: {u: number; v: number}; draw: {x: number; y: number; t: number; u: number} | null; call: ActCall | null; roar: number; saved: boolean; /** where the shot starts and where it is going */ shot: {from: L3; to: L3} | null; /** when they began to count (null: not yet) */ countAt: number | null; next: () => number}

export function markStart(o: {act: MarkS['act']; seed: number; level: number}): MarkS {
  const next = seeded(o.seed), s: MarkS = {act: o.act, kind: 'mark', t: 0, done: false, lv: o.level, limit: MARK.limitS, assist: false, fx: [], seed: o.seed, n: 0, phase: 'set', phaseT: 0, at: {u: 0, v: 5.2}, want: 0, run: 0, him: {u: 0.6, v: MARK.from, to: 0, lean: 0}, ball: {u: 0, y: 0.11, v: 10}, touch: 0, open: 0, every: 1.5, feint: 0, feintAt: 1.6, pinned: 0, lunge: 0, wins: 0, corners: 0, lost: 0, shots: 0, goals: 0, early: 0, friend: {u: -2.6, v: 9}, draw: null, call: null, roar: 0, saved: false, shot: null, countAt: null, next}
  place(s); return s
}
const say = (s: MarkS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const go = (s: MarkS, p: MarkS['phase']) => { s.phase = p; s.phaseT = 0 }
function place(s: MarkS): void { const side = s.next() < 0.5 ? -1 : 1; s.him = {u: side * (0.5 + s.next()), v: MARK.from, to: 0, lean: 0}; s.at.v = 5.2; s.touch = 0; s.every = 1.55 - 0.12 * s.n - 0.08 * s.lv; s.feintAt = 1.3 + s.next(); s.feint = 0; s.pinned = 0; s.lunge = 0; s.open = 0; s.friend = {u: -side * 2.7, v: 10}; s.saved = false; s.shot = null }
const lastOne = (s: MarkS): boolean => s.n === MARK.attacks - 1
/** the number they are at, ten to one; 0 when it is over; null while nobody counts (a man who is through takes the voice away) */
export const counted = (s: MarkS): number | null => (s.countAt === null || s.phase === 'past' || s.phase === 'end' ? null : Math.max(0, MARK.count - Math.floor((s.t - s.countAt) / MARK.countS)))
/** the leg would find the ball now */
export const winnable = (s: MarkS): boolean => s.phase === 'come' && s.open > 0.5 && Math.hypot(s.ball.u - s.at.u, s.ball.v - s.at.v) < MARK.reach
/** he has him against the line and is on the inside of him */
export const pinning = (s: MarkS): boolean => s.phase === 'come' && Math.abs(s.him.u) > MARK.line - 0.5 && Math.abs(s.at.u) < Math.abs(s.him.u) - 0.12 && Math.sign(s.at.u || s.him.u) === Math.sign(s.him.u) && Math.abs(s.him.u - s.at.u) < 1.5

export function markStep(s: MarkS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], H = s.him; s.t += dt; s.phaseT += dt; s.lunge = Math.max(0, s.lunge - dt * 2.4); s.roar += ((s.phase === 'won' || s.phase === 'corner' || s.phase === 'end' ? 0.9 : 0.18) - s.roar) * Math.min(1, dt * 2)
  const was = s.at.u; s.at.u += clamp(s.want - s.at.u, -MARK.speed * dt, MARK.speed * dt); s.run = Math.abs(s.at.u - was) / Math.max(1e-4, dt)
  if (s.phase === 'set') { H.v = MARK.from; s.ball = {u: H.u, y: 0.11, v: H.v - 0.35}; if (lastOne(s) && s.countAt === null && s.phaseT > 0.5) s.countAt = s.t; tock(s, dt, ev); if (s.phaseT > (lastOne(s) ? MARK.watchS : s.n ? 0.7 : 1.3)) { go(s, 'come'); ev.push('whistle') } return ev }
  tock(s, dt, ev); const n = counted(s)
  // the last number, and he is still in front of him
  if (n === 0 && s.phase === 'come') { over(s, ev); return ev }
  if (s.phase === 'come') {
    // he looks for the open side: away from where the boy stands. Near the line there is no more of it
    const inside = Math.sign(H.u - s.at.u) || 1, room = MARK.uMax - 0.1, gap = H.v - s.at.v, tight = gap < MARK.gap + 0.9
    if (s.phaseT > s.feintAt && s.feint <= 0) { s.feint = 0.75; s.feintAt = s.phaseT + 1.7 + s.next() * 1.2 - 0.15 * s.lv; H.lean = -inside }
    s.feint = Math.max(0, s.feint - dt); if (s.feint <= 0) H.lean += (0 - H.lean) * Math.min(1, dt * 6)
    H.to = clamp(H.u + inside * (tight ? 1.5 : 0.7) + Math.sin(s.phaseT * 1.9 + s.n * 2) * 0.5, -room, room); H.u += clamp(H.to - H.u, -1.7 * dt, 1.7 * dt) * (s.feint > 0 ? 0.15 : 1)
    // toward goal, and the boy gives ground with him: slower the closer he stays in front
    const front = clamp(1 - Math.abs(s.at.u - H.u) / 1.15), v = lerp(3.3 + 0.25 * s.lv, 1.05 + 0.1 * s.n, tight ? front : 0.25); H.v -= v * dt; if (H.v - s.at.v < MARK.gap) s.at.v = H.v - MARK.gap
    // the ball: close, and then a push that is a little too long
    s.touch += dt; const k = (s.touch % s.every) / s.every, long = Math.floor(s.touch / s.every) % 2 === 1 || s.assist, out = Math.sin(Math.PI * clamp((k - 0.12) / 0.72)); s.open = long ? out : 0; if (long && k < dt / s.every) ev.push('kick')
    s.ball = {u: H.u + (s.feint > 0 ? 0 : (H.to - H.u) * 0.12), y: 0.11, v: H.v - 0.34 - out * (long ? 0.72 : 0.22)}
    // the corner is shut: a friend is on his way
    if (pinning(s)) { s.pinned += dt; if (s.pinned > MARK.sideS) { go(s, 'corner'); s.corners++; say(s, 'corner', true); ev.push('clap', 'keep'); s.friend = {u: H.u * 0.2, v: H.v + 1.6}; return ev } if (Math.floor(s.pinned * 3) > Math.floor((s.pinned - dt) * 3)) ev.push('tick') } else s.pinned = Math.max(0, s.pinned - dt * 1.5)
    // left alone too long, or all the way home: he goes past
    if ((tight && Math.abs(H.u - s.at.u) > MARK.passU && s.phaseT > 1.6 && s.pinned <= 0) || H.v < MARK.box + MARK.gap) { const home = H.v < MARK.box + MARK.gap && Math.abs(H.u - s.at.u) <= MARK.passU; if (home) { // still in front of him at the edge of the box: the shot is blocked
        s.wins++; go(s, 'won'); say(s, 'block', true); ev.push('kick', 'bounce', 'clap'); s.ball = {u: s.at.u, y: 0.5, v: s.at.v + 0.4} } else { s.lost++; go(s, 'past'); say(s, 'passed', false); ev.push('crowd-groan') } }
  } else if (s.phase === 'won') { const k = clamp(s.phaseT / 0.9); s.ball = {u: lerp(s.at.u, s.at.u > 0 ? 6 : -6, k), y: 0.11 + Math.sin(Math.PI * k) * 1.6, v: lerp(s.at.v + 0.5, 15, k)}; H.v += 0.4 * dt; if (s.phaseT > 1.9 && !n) after(s, ev) }
  else if (s.phase === 'corner') { const k = clamp(s.phaseT / 0.8), F = s.friend; if (k < 1) { F.u = lerp(F.u, H.u - Math.sign(H.u) * 0.75, Math.min(1, dt * 5)); F.v = lerp(F.v, H.v - 0.15, Math.min(1, dt * 5)) } else { F.u -= Math.sign(H.u) * 2.6 * dt; F.v += 1.3 * dt } s.ball = k < 1 ? {u: H.u, y: 0.11, v: H.v - 0.4} : {u: F.u - Math.sign(H.u) * 0.45, y: 0.11, v: F.v + 0.1}; if (k >= 1 && s.phaseT - dt < 0.8) ev.push('kick', 'crowd-murmur'); if (s.phaseT > 2.5 && !n) after(s, ev) }
  else if (s.phase === 'past') { H.v -= 4.4 * dt; H.u += (0 - H.u) * dt * 0.8; if (s.phaseT < MARK.shotAt) s.ball = {u: H.u, y: 0.11, v: H.v - 0.6}
    else { if (!s.shot) { s.shots++; s.saved = s.next() < (s.goals ? 1 : 0.62 - 0.1 * s.lv); if (!s.saved) s.goals++; ev.push('kick'); const side = H.u > 0 ? -1 : 1; s.shot = {from: {...s.ball}, to: s.saved ? {u: side * 1.25, y: 1.15, v: MARK.goalV + 0.75} : {u: side * 2.05, y: 1.45, v: MARK.goalV - 0.7}} }
      // it flies, and then it is in the net, or it comes back off his gloves
      const {from, to} = s.shot, k = (s.phaseT - MARK.shotAt) / MARK.flyS; s.ball = k <= 1 ? {u: lerp(from.u, to.u, k), y: lerp(from.y, to.y, k) + 0.35 * Math.sin(Math.PI * k), v: lerp(from.v, to.v, k)} : s.saved ? {u: to.u + Math.sign(to.u) * (k - 1) * 1.6, y: Math.max(0.11, to.y + 0.5 * (k - 1) - 1.1 * (k - 1) ** 2), v: to.v + (k - 1) * 0.9} : {u: to.u, y: Math.max(0.11, to.y - 1.5 * (k - 1) ** 2), v: to.v} }
    if (s.phaseT > 1.3 && s.phaseT - dt <= 1.3) { say(s, s.saved ? 'keeper' : 'conceded', s.saved); ev.push(s.saved ? 'clap' : 'crowd-groan') } if (s.phaseT > 2.6) after(s, ev) }
  else if (s.phaseT > 2.6) { s.done = true; ev.push('objective') }
  return ev
}
/** each number is a tick under the voice */
function tock(s: MarkS, dt: number, ev: ActCue[]): void { const n = counted(s); if (n && Math.floor((s.t - s.countAt!) / MARK.countS) !== Math.floor((s.t - dt - s.countAt!) / MARK.countS)) ev.push('tick') }
function after(s: MarkS, ev: ActCue[]): void { s.n++; if (s.n >= MARK.attacks || s.t >= s.limit) over(s, ev); else { place(s); go(s, 'set') } }
function over(s: MarkS, ev: ActCue[]): void { go(s, 'end'); const good = !s.goals; say(s, good ? 'fulltime' : 'fulltime.drawn', good); ev.push('whistle', good ? 'crowd-roar' : 'crowd-murmur'); if (good) burst(s, 'confetti', {u: s.at.u, y: 1.9, v: s.at.v}, 24) }
/** the leg goes in */
export function tackle(s: MarkS): ActCue[] {
  if (s.phase !== 'come' || s.lunge > 0) return []
  s.lunge = 1; if (Math.hypot(s.ball.u - s.at.u, s.ball.v - s.at.v) > 3.4) return ['step']
  if (winnable(s)) { s.wins++; go(s, 'won'); say(s, s.open > 0.86 ? 'clean' : 'nicked', true); burst(s, 'dust', {u: s.ball.u, y: 0.1, v: s.ball.v}, 14); return ['kick', 'clap', 'keep'] }
  s.early++; s.lost++; go(s, 'past'); say(s, 'tooearly', false); burst(s, 'dust', {u: s.at.u, y: 0.1, v: s.at.v + 0.5}, 10); return ['bounce', 'crowd-groan']
}
export function markInput(s: MarkS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aspect?: number}): ActCue[] {
  if (s.done || s.phase === 'end') return []
  if (i.k === 'down') { s.draw = {...i.p, t: i.t, u: s.at.u}; return [] }
  const d = s.draw; if (!d) return []
  // his feet go where the finger goes: a phone's width is the width of the pitch he has to cover
  s.want = clamp(d.u + (i.p.x - d.x) * 7.2 * Math.max(0.55, Math.min(1.6, i.aspect ?? 0.5)) / 0.55 * 0.9, -MARK.uMax, MARK.uMax)
  if (d.y - i.p.y > 0.085 && d.y - i.p.y > Math.abs(i.p.x - d.x) * 1.1 && i.t - d.t < 420) { s.draw = null; return tackle(s) }
  // (a slow finger is only sliding: the flick is counted from where it last rested)
  if (i.t - d.t > 260) { d.y = i.p.y; d.t = i.t; d.x = i.p.x; d.u = s.want }
  if (i.k === 'up') s.draw = null
  return []
}
/** the tap way: he slides by himself; the button is the leg, and it waits for the ball */
export function markTap(s: MarkS): ActCue[] {
  if (s.done || s.phase === 'end') return []
  s.assist = true; s.want = clamp(s.him.u * 0.92, -MARK.uMax, MARK.uMax); return winnable(s) ? tackle(s) : ['step']
}
/** a step to one side (the keys) */
export const sidestep = (s: MarkS, by: number): ActCue[] => { s.want = clamp(s.want + by, -MARK.uMax, MARK.uMax); return ['step'] }
export const markStars = (s: MarkS): Stars => capped(s, (s.phase !== 'end' && !s.done ? 0 : s.goals ? (s.wins + s.corners >= 2 ? 1 : 0) : s.lost === 0 ? 3 : s.lost <= 1 ? 2 : 1) as Stars)

export const MARK_DEF: Act3dDef<MarkS> = {
  kind: 'mark', start: o => markStart(o), step: (s, dt) => { if (s.assist && s.phase === 'come') s.want = clamp(s.him.u * 0.92, -MARK.uMax, MARK.uMax); return markStep(s, dt) }, input: markInput, tap: markTap, stars: markStars,
  result: s => resultOf(markStars(s), {'act:mark:won': s.wins, 'act:mark:corner': s.corners, ...(s.goals ? {'mark:conceded': true} : {'mark:held': true}), ...(s.corners ? {'mark:let-a-friend': true} : {})}),
  words: s => ({goal: `story.act3d.mark.goal.${s.phase === 'end' ? 'done' : s.phase === 'come' ? (winnable(s) ? 'now' : pinning(s) ? 'pin' : 'stay') : s.phase === 'past' ? 'past' : s.phase === 'set' ? 'set' : 'won'}`, hint: 'story.act3d.mark.hint'}),
  say: s => (s.phase === 'set' && s.n === 0 ? {key: 'story.act3d.mark.say.coach', who: 'mate'} : s.phase === 'set' && s.n === 2 ? {key: 'story.act3d.mark.say.two', who: 'row:0'} : counted(s) ? {key: `story.act3d.mark.say.count.${counted(s)}`, who: 'row:0'} : s.phase === 'corner' && s.phaseT > 1.35 ? {key: 'story.act3d.mark.say.mine', who: 'man:0'} : s.phase === 'end' ? {key: `story.act3d.mark.say.end.${s.goals ? 'drawn' : 'held'}`, who: 'man:0'} : null),
  meter: s => clamp((s.n + (s.phase === 'come' ? clamp(1 - (s.him.v - MARK.box) / MARK.from) : 0.9)) / MARK.attacks), plane: () => null, score: s => s.wins + s.corners, clock: () => 11 * 60 /* (the morning he plays: story/his-match.ts) */,
  scene: s => ({k: 'mark', phase: s.phase, ball: {...s.ball}, open: s.phase === 'come' ? s.open : 0, now: winnable(s), at: {...s.at}, him: {u: s.him.u, v: s.him.v}, pin: s.phase === 'come' ? clamp(s.pinned / MARK.sideS) : s.phase === 'corner' ? 1 : 0, roar: s.roar, goal: s.goals > 0}),
  hero: s => { const H = s.him, past = s.phase === 'past', end = s.phase === 'end', side = Math.sign(s.at.u - H.u) || 1, L = s.lunge > 0 && s.phase !== 'come' ? s.lunge : 0
    // side on, low, his eyes on the ball
    return {at: {u: s.at.u, y: 0, v: s.at.v + 0.35 * L}, face: end ? -0.35 : past ? Math.PI * clamp(s.phaseT * 1.6) : s.phase === 'come' ? side * 0.38 : 0, pose: {speed: past ? 2.6 : s.phase === 'come' ? Math.max(0.5, Math.min(2.4, s.run)) : 0, crouch: s.phase === 'come' ? 0.42 : 0, lookDown: s.phase === 'come' ? 0.35 : 0, effort: 0.5, gesture: L > 0.2 ? 'kick' : null, celebrate: end && !s.goals && s.phaseT > 0.4, mood: end ? (s.goals ? 'worried' : 'laugh') : past ? 'worried' : 'neutral', ...(s.phase === 'come' && s.lunge <= 0 ? {reachL: {u: s.at.u - 0.48, y: 0.98, v: s.at.v + 0.2}, reachR: {u: s.at.u + 0.48, y: 0.98, v: s.at.v + 0.2}} : {})}} },
  cast: s => { const H = s.him, F = s.friend, end = s.phase === 'end', off = clamp(s.phaseT / 0.9), out: (ArenaActor & {who: string})[] = [{who: 'man:3', at: /* when it is over he walks off behind him: he stood between the lens and the one it is about (26.12.2026) */ end ? {u: lerp(H.u, s.at.u + 1.7, off), y: 0, v: lerp(H.v, s.at.v - 2.1, off)} : {u: H.u, y: 0, v: H.v}, face: Math.PI + H.lean * 0.45, pose: {speed: s.phase === 'come' ? 2.2 : s.phase === 'past' ? 3.4 : end ? (off < 1 ? 2.4 : 0) : 0.9, lean: end ? 0 : 0.12, effort: 0.6, lookDown: end ? 0.45 : s.phase === 'come' && s.feint <= 0 ? 0.3 : 0, mood: end ? 'worried' : 'neutral', gesture: s.phase === 'past' && s.phaseT > 0.7 && s.phaseT < 1.1 ? 'kick' : null}}]
    out.push({who: 'man:0', at: {u: end ? s.at.u - 0.72 : F.u, y: 0, v: end ? s.at.v - 0.85 : s.phase === 'corner' ? F.v : Math.max(s.him.v + 2.2, F.v - 0.4)}, face: end ? 0.9 : s.phase === 'corner' && s.phaseT > 0.8 ? -Math.sign(s.him.u) * 1.1 : Math.PI, pose: {speed: s.phase === 'corner' ? (s.phaseT < 0.7 ? 3 : 2.8) : s.phase === 'come' ? 1.6 : end ? 0 : 0.9, effort: 0.4, celebrate: end && !s.goals, gesture: s.phase === 'corner' && s.phaseT > 0.55 && s.phaseT < 0.95 ? 'kick' : null, mood: end ? 'laugh' : 'neutral'}})
    // the one with the watch: his arm is up while they count, and in the air when it is over
    const n = counted(s); out.push({who: 'row:0', at: {u: WATCH.u, y: 0, v: WATCH.v}, face: Math.PI / 2, pose: {speed: 0, mood: end ? (s.goals ? 'worried' : 'laugh') : 'worried', celebrate: end && !s.goals, ...(n !== null || (s.phase === 'set' && lastOne(s)) ? {lookDown: 0.5, lean: 0.06, effort: 0.3, reachL: {...WATCH.wrist}} : {})}})
    // the last one there is: he goes the right way, and reaches it or does not
    if (s.phase === 'past') { const k = s.shot ? clamp((s.phaseT - MARK.shotAt - 0.08) / 0.42) : 0, d = Math.sign(s.shot?.to.u ?? 1) || 1, reach = s.shot ? {u: s.shot.to.u * (s.saved ? 0.98 : 0.8), y: s.saved ? s.shot.to.y : 0.95, v: MARK.goalV + 0.75} : null; out.push({who: 'man:4', at: {u: d * k * (s.saved ? 0.55 : 0.75), y: 0, v: MARK.goalV + 0.6}, face: 0, pose: {speed: 0, crouch: 0.35 * (1 - k), effort: 0.6, mood: 'neutral', ...(k > 0.05 ? {dive: d * k} : {}), ...(reach && k > 0.2 ? {reachL: reach, reachR: reach} : {})}}) }
    return out },
  cam: (s, aspect) => { const tall = aspect < 1
    if (s.phase === 'end') return {at: {u: s.at.u + 1.3, y: 1.45, v: s.at.v + 2.9}, look: {u: s.at.u - 0.3, y: 1.1, v: s.at.v + 0.2}, fov: tall ? 54 : 40, rate: 2.4}
    // six heads over one wrist
    if (s.phase === 'set' && lastOne(s) && s.phaseT < MARK.watchS - 0.45) return {at: {u: WATCH.u - (tall ? 2.6 : 2.3), y: 1.56, v: WATCH.v - 0.25}, look: {u: WATCH.u, y: 1.36, v: WATCH.v}, fov: tall ? 54 : 40, rate: 11}
    if (s.phase === 'past') return {at: {u: s.at.u * 0.7 + 0.8, y: 1.75, v: s.at.v + 1.9}, look: {u: 0, y: 0.95, v: MARK.goalV}, fov: tall ? 50 : 36, rate: 4.2}
    // behind him on the line between the two of them, so both are in it wherever the next one comes from (he was off the glass at every new ball, 25.12.2026);
    // and a step to the side of that line: straight behind him his own back hid the ball he is to stay in front of (26.12.2026)
    const lie = clamp((s.at.u - s.him.u) / Math.max(3.2, s.him.v - s.at.v + 1), -0.5, 0.5)
    return {at: {u: s.at.u + lie * 3.1 + 1.2, y: 2.7, v: s.at.v - 3.25}, look: {u: lerp(s.at.u, s.him.u, 0.5) - 0.12, y: 0.55, v: s.at.v + 2.4}, fov: tall ? 60 : 44, rate: 5} },
}
