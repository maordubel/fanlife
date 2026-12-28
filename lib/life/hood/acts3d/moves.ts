/**
 * LIFE · the acts in the street — GIVE AND GO (first-touch; mini-games wave 7): two of them against the whole yard. You see
 * the run before anyone, DRAW the pass round whoever stands in the way, and go; it comes back to you first time, the yard
 * slows down for as long as a ball takes to reach a foot, and you draw what happens to it. Five moves.
 *
 * What a finger draws is what the ball does. The boys in the way step to where they think it goes, so a straight line past
 * a waiting boy is his, and a line that bends round him is yours. He can also be waited out: he walks up and down.
 *
 * TO TWO (`v: 'two'`, the court by his home; owner, 26.12.2026: "to two is not a good game, make it a real graphic experience"):
 * the same moves with a score. A ball that is taken off you is a break: the boy who has it runs past you and it is theirs. A good
 * try that is saved or goes wide costs nothing, until the light goes (`TWO.free` moves), and then every lost ball counts. First to two.
 */
import type {ActCue} from '../acts/acts'
import {touchOn} from './project'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars} from './types'

export const MOVES = {goalV: 11.4, postU: 1.55, barY: 2, moves: 5, limitS: 110, pace: 9, shot: 12.5, run: 4.4, reach: 0.95, cut: 0.42, keeper: 2.5, hands: 0.46, waitS: 5.5, wide: 3.6} as const
type P2 = {u: number; v: number}
type Boy = P2 & {base: number; swing: number; rate: number; ph: number; went: number}
type Ball = {way: L3[]; len: number; t: number; T: number; to: L3}
export const TWO = {to: 2, free: 5, breakS: 2.3, scoreAt: 1.15, /** the court's own goal, on its own lines, with the lens under the other hoop's board and never behind it */ goalV: 9.4, back: 3} as const
export type MovesS = Act3dState & {kind: 'moves'; mode: 'shoot' | 'pass'; /** to two: what they have scored, and who of them is away with the ball */ two?: {them: number; run: number | null}; phase: 'set' | 'give' | 'out' | 'back' | 'go' | 'last' | 'after' | 'end'; pt: number; n: number; side: 1 | -1; me: P2 & {run: number}; mate: P2 & {run: number}; boys: Boy[]; keeper: {u: number; to: number | null}; ball: L3; roll: number; fly: Ball | null
  draw: {path: L3[]; t: number; moved: boolean} | null; goals: number; /** how many of them were the friend's, off his pass */ given: number; passes: number; log: boolean[]; how: string; call: ActCall | null; bark: {key: string; at: number} | null; kickAt: number; mateAt: number; slow: number; next: () => number}

export function movesStart(o: {act: MovesS['act']; seed: number; level: number; mode?: string; v?: string}): MovesS {
  const s: MovesS = {act: o.act, kind: 'moves', mode: o.mode === 'shoot' ? 'shoot' : 'pass', t: 0, done: false, lv: o.level, limit: MOVES.limitS, assist: false, fx: [], seed: o.seed, phase: 'set', pt: 0, n: 0, side: 1, me: {u: 0, v: 0, run: 0}, mate: {u: 1.5, v: 1.5, run: 0}, boys: [], keeper: {u: 0, to: null}, ball: {u: 0.24, y: 0.11, v: 0.45}, roll: 0, fly: null, draw: null, goals: 0, given: 0, passes: 0, log: [], how: '', call: null, bark: null, kickAt: -9, mateAt: -9, slow: 1, next: seeded(o.seed)}
  if (o.v === 'two') { s.two = {them: 0, run: null}; s.mode = 'shoot'; s.limit = MOVES.limitS * 2 }
  place(s); say(s, s.two ? 'to-two' : 'hello'); return s
}
const say = (s: MovesS, k: string) => { s.bark = {key: `story.act3d.moves.say.${k}`, at: s.t} }
const call = (s: MovesS, k: string, good: boolean) => { s.call = {key: `story.act3d.call.moves.${k}`, at: s.t, good} }
const go = (s: MovesS, p: MovesS['phase']) => { s.phase = p; s.pt = 0 }
const atFoot = (p: P2): L3 => ({u: p.u + 0.22, y: 0.11, v: p.v + 0.42})
/** where he runs to, and where the other one goes on to */
export const spotOf = (s: Pick<MovesS, 'side' | 'n'>): P2 => ({u: s.side * (1.75 + 0.15 * (s.n % 2)), v: 5.7 + 0.25 * (s.n % 3)})
/** how far off the goal is: the yard's jackets, or the court's own goal */
export const mouthV = (s: Pick<MovesS, 'two'>): number => (s.two ? TWO.goalV : MOVES.goalV)
const goOn = (s: Pick<MovesS, 'side'>): P2 => ({u: -s.side * 0.75, v: 5.2})
const farPost = (s: Pick<MovesS, 'side' | 'two'>): P2 => ({u: s.side * 0.75, v: s.two ? TWO.goalV - 1.4 : 9.2})
function place(s: MovesS): void {
  s.side = (s.n === 0 ? 1 : s.next() < 0.5 ? -1 : 1); const d = s.side, w = (b: number, v: number, swing: number, rate: number): Boy => ({u: b, v, base: b, swing, rate, ph: s.next() * 6, went: 0})
  // one boy in the way; then one waits for the return; then the two of them walk
  s.boys = [w(d * 0.95, 3.5, s.n === 0 ? 0.35 : 0.75, 1.1 + 0.12 * s.n + 0.1 * s.lv), ...(s.n >= 1 ? [w(-d * 0.15, 7.6, 0.7 + 0.1 * s.n, 0.9 + 0.12 * s.n)] : []), ...(s.n >= 3 ? [w(-d * 1.7, 4.4, 0.4, 1.2)] : [])]
  s.me = {u: 0, v: 0, run: 0}; s.mate = {u: d * 1.55, v: 1.7, run: 0}; s.keeper = {u: 0, to: null}; s.ball = atFoot(s.me); s.fly = null; s.draw = null; s.how = ''
}
/** a ball along a line: evenly spaced points of it, how long it is, and a lift if it goes at the goal */
export function wayOf(from: L3, path: readonly L3[], pace: number): Ball {
  const pts: L3[] = [from]; for (const p of path) { const z = pts[pts.length - 1]!; if (Math.hypot(p.u - z.u, p.v - z.v) > 0.12) pts.push(p) }
  if (pts.length < 2) pts.push({...from, v: from.v + 0.5})
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1]! + Math.hypot(pts[i]!.u - pts[i - 1]!.u, pts[i]!.v - pts[i - 1]!.v))
  const len = at[at.length - 1]!, N = 16, way: L3[] = []
  for (let i = 0; i <= N; i++) { const d = (len * i) / N; let j = 1; while (j < at.length - 1 && at[j]! < d) j++; const k = clamp((d - at[j - 1]!) / Math.max(1e-6, at[j]! - at[j - 1]!)); way.push({u: lerp(pts[j - 1]!.u, pts[j]!.u, k), y: 0, v: lerp(pts[j - 1]!.v, pts[j]!.v, k)}) }
  // a shaking finger is not a shaking ball
  const soft = way.map((p, i) => { if (i === 0 || i === N) return p; let u = 0, v = 0, w = 0; for (let q = -2; q <= 2; q++) { const x = way[clamp(i + q, 0, N)]!, g = 3 - Math.abs(q); u += x.u * g; v += x.v * g; w += g } return {u: u / w, y: 0, v: v / w} })
  const end = pts[pts.length - 1]!; soft.forEach((p, i) => { const k = i / N; p.y = lerp(from.y, Math.max(0.11, end.y), k) + 0.16 * Math.sin(Math.PI * k) })
  return {way: soft, len, t: 0, T: Math.max(0.18, len / pace), to: soft[N]!}
}
export function along(b: Ball, k: number): L3 { const x = clamp(k) * (b.way.length - 1), i = Math.min(b.way.length - 2, Math.floor(x)), f = x - i, p = b.way[i]!, q = b.way[i + 1]!; return {u: lerp(p.u, q.u, f), y: lerp(p.y, q.y, f), v: lerp(p.v, q.v, f)} }
const strike = (s: MovesS, path: readonly L3[], pace: number, mine: boolean) => { s.fly = wayOf(s.ball, path, pace); s.draw = null; if (mine) s.kickAt = s.t; else s.mateAt = s.t; for (const b of s.boys) b.went = 0 }
const lost = (s: MovesS, how: string, ev: ActCue[]) => { s.how = how; s.log.push(false); call(s, how, false); say(s, how === 'cut' ? 'cut' : how === 'saved' ? 'saved' : 'again'); ev.push(how === 'saved' ? 'crowd-groan' : 'bounce'); go(s, 'after')
  // to two: a ball that is taken is a break; a good try that failed is not, until the light goes
  if (s.two && (how === 'cut' || how === 'nobody' || how === 'slow' || s.n >= TWO.free)) { let k = 0; s.boys.forEach((b, i) => { if (Math.hypot(b.u - s.ball.u, b.v - s.ball.v) < Math.hypot(s.boys[k]!.u - s.ball.u, s.boys[k]!.v - s.ball.v)) k = i }); s.two.run = k } }
const tally = (s: MovesS, good: boolean) => { s.call = {key: `story.act3d.call.moves.two.${Math.min(TWO.to, s.goals)}-${Math.min(TWO.to, s.two!.them)}`, at: s.t, good} }
/** the game is over: the moves are played out, or somebody has two */
const overNow = (s: MovesS): boolean => s.two ? s.goals >= TWO.to || s.two.them >= TWO.to : s.n >= MOVES.moves
/** it went well: two of five, or the game to two won */
export const wentWell = (s: Pick<MovesS, 'goals'>): boolean => s.goals >= 2

/** the yard waits for a finger: slower while he looks, slower still while he draws */
export const slowOf = (s: Pick<MovesS, 'phase' | 'draw' | 'pt'>): number => (s.phase === 'give' ? (s.draw ? 0.3 : 0.75) : s.phase === 'go' ? (s.draw ? 0.2 : 0.3) : 1)
export function movesStep(s: MovesS, dt0: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.slow += (slowOf(s) - s.slow) * Math.min(1, dt0 * 12); const dt = dt0 * s.slow; s.t += dt0; s.pt += dt
  const run = (p: P2 & {run: number}, to: P2, sp: number) => { const du = to.u - p.u, dv = to.v - p.v, d = Math.hypot(du, dv), k = Math.min(1, (sp * dt) / (d || 1)); p.u += du * k; p.v += dv * k; p.run = d > 0.04 ? sp : 0 }
  const spot = spotOf(s), on = goOn(s), f = s.fly
  // the boys in the way: they walk their bit; when a ball goes, the nearest steps at it
  for (const b of s.boys) { const p = f && s.phase !== 'after' ? s.ball : null, near = p && Math.hypot(p.u - b.u, p.v - b.v) < 1.5 && p.v < b.v + 0.3
    if (near) { b.went += dt; b.u += clamp(p!.u - b.u, -1, 1) * Math.min(1, dt * (b.went > 0.1 ? 2.1 + 0.25 * s.lv : 0)); } else if (s.phase !== 'after' && s.phase !== 'end') { const w = b.base + Math.sin(b.ph) * b.swing; b.ph += dt * b.rate; b.u += (w - b.u) * Math.min(1, dt * 4) } }
  if (s.phase === 'set') { s.ball = atFoot(s.me); if (s.pt > (s.n ? 0.45 : 0.9)) { go(s, 'give'); ev.push('tick') } return ev }
  if (s.phase === 'give') { run(s.mate, {u: spot.u, v: spot.v - 0.9}, MOVES.run * 0.42); s.ball = atFoot(s.me); if (s.pt > MOVES.waitS) lost(s, 'slow', ev); return ev }
  if (s.phase === 'out' && f) {
    f.t += dt; const k = f.t / f.T; s.ball = along(f, k); run(s.me, on, MOVES.run * 0.85); run(s.mate, {u: f.to.u - 0.15, v: f.to.v - 0.2}, sprint(s.mate, f))
    if (cutBy(s)) { lost(s, 'cut', ev); return ev }
    if (k > 0.45 && Math.hypot(s.mate.u - s.ball.u, s.mate.v - s.ball.v) < MOVES.reach * 0.72) { s.passes++; ev.push('kick'); say(s, 'back'); call(s, 'give', true); strike(s, bend(s.ball, atFoot(on), s.boys), MOVES.pace * 0.82, false); go(s, 'back'); return ev }
    if (k >= 1) lost(s, 'nobody', ev)
    return ev
  }
  if (s.phase === 'back' && f) { f.t += dt; const k = f.t / f.T; run(s.me, on, MOVES.run * 1.15); run(s.mate, farPost(s), MOVES.run * 0.8); s.ball = along(f, k); if (k > 0.62) { go(s, 'go'); ev.push('reveal') } return ev }
  if (s.phase === 'go') { if (f && f.t < f.T) { f.t += dt; s.ball = along(f, f.t / f.T) } else s.ball = atFoot(s.me); run(s.me, on, MOVES.run * 1.15); run(s.mate, farPost(s), MOVES.run * 0.8); if (s.pt > 1.35) lost(s, 'slow', ev); return ev }
  if (s.phase === 'last' && f) {
    f.t += dt; const k = f.t / f.T; s.ball = along(f, k); run(s.mate, s.mode === 'pass' && s.how !== 'his' ? {u: f.to.u - 0.15, v: Math.min(f.to.v - 0.2, 10)} : farPost(s), s.mode === 'pass' && s.how !== 'his' ? sprint(s.mate, f) : MOVES.run)
    if (s.keeper.to !== null && f.t > 0.12) s.keeper.u += clamp(s.keeper.to - s.keeper.u, -hands(s) * dt, hands(s) * dt)
    if (cutBy(s)) { lost(s, 'cut', ev); return ev }
    if (s.mode === 'pass' && s.how !== 'his' && f.to.v < mouthV(s) - 0.5) {
      if (k > 0.4 && Math.hypot(s.mate.u - s.ball.u, s.mate.v - s.ball.v) < MOVES.reach * 0.75) { s.passes++; ev.push('kick'); s.how = 'his'; const to = s.keeper.u > s.mate.u * 0.5 ? -1.05 : 1.05; strike(s, [{u: to, y: 0.5, v: mouthV(s) + 0.05}], MOVES.shot, false); s.keeper.to = s.mate.u * 0.5; return ev }
      if (k >= 1) lost(s, 'nobody', ev)
      return ev
    }
    if (k >= 1) {
      const p = f.to
      if (p.v < mouthV(s) - 0.4) lost(s, 'nobody', ev)
      else if (Math.abs(p.u) > MOVES.postU - 0.1 || p.y > MOVES.barY) lost(s, 'wide', ev)
      else if (Math.abs(p.u - s.keeper.u) < MOVES.hands && s.how !== 'his') lost(s, 'saved', ev)
      else { s.goals++; if (s.how === 'his') s.given++; s.log.push(true); call(s, s.how === 'his' ? 'assist' : 'goal', true); say(s, s.how === 'his' ? 'his-goal' : 'goal'); s.how = s.how || 'goal'; burst(s, 'confetti', {u: p.u, y: 1, v: mouthV(s)}, 26); ev.push('crowd-roar'); go(s, 'after') }
    }
    return ev
  }
  if (s.phase === 'after') { const good = s.log[s.log.length - 1], away = s.two && s.two.run !== null ? s.boys[s.two.run] : undefined, long = s.two ? (away ? TWO.breakS : 1.9) : 1.45, was = s.pt - dt
    if (away) { const past = {u: s.me.u + (away.u < s.me.u ? -1.5 : 1.5), v: s.me.v - 5}, du = past.u - away.u, dv = past.v - away.v, d = Math.hypot(du, dv) || 1, k = Math.min(1, ((4.2 + 0.3 * s.lv) * dt) / d); away.u += du * k; away.v += dv * k; const w = Math.min(1, dt * 9), to = {u: away.u + (du / d) * 0.5, v: away.v + (dv / d) * 0.5}; s.ball = {u: s.ball.u + (to.u - s.ball.u) * w, y: Math.max(0.11, s.ball.y - 2 * dt), v: s.ball.v + (to.v - s.ball.v) * w} }
    if (s.two && was < TWO.scoreAt && s.pt >= TWO.scoreAt) { if (away) { s.two.them++; ev.push('crowd-groan') } if (away || good) tally(s, !!good) }
    if (f && !away) { f.t += dt; const over = f.t - f.T; if (good && over > 0) s.ball = {u: f.to.u, y: Math.max(0.11, f.to.y - 1.6 * over), v: mouthV(s) + Math.min(0.7, over * 3)}; else if (!good) s.ball = {u: s.ball.u + (s.side * 0.6) * dt, y: Math.max(0.11, s.ball.y - 2 * dt), v: s.ball.v - 0.5 * dt} } s.me.run = s.mate.run = 0
    if (s.pt > long) { s.n++; if (s.two) s.two.run = null; if (overNow(s) || s.t > s.limit) { go(s, 'end'); const good2 = wentWell(s); say(s, good2 ? 'done' : 'next-time'); ev.push('whistle', good2 ? 'crowd-roar' : 'objective') } else { place(s); go(s, 'set'); if (s.two && (s.goals === 1 || s.two.them === 1) && s.n >= TWO.free) say(s, 'dark'); else if (s.n === 1) say(s, 'two'); else if (s.n === 3) say(s, 'three') } } return ev }
  if (s.phase === 'end' && s.pt > 1.7) s.done = true
  return ev
}
/** how quickly the one in goal gets across: the first is a present */
const hands = (s: MovesS): number => (s.n === 0 ? 1.1 : MOVES.keeper + 0.18 * s.n + 0.25 * s.lv)
/** a friend runs as fast as the ball asks of him, up to all he has */
const sprint = (p: P2, f: Ball): number => clamp(Math.hypot(f.to.u - p.u, f.to.v - p.v) / Math.max(0.1, f.T * 0.8 - f.t), MOVES.run, 7.2)
/** somebody in the way has it */
const cutBy = (s: MovesS): boolean => s.ball.y < 1.1 && s.boys.some(b => Math.hypot(b.u - s.ball.u, b.v - s.ball.v) < MOVES.cut)
/** a line round whoever stands on the straight one (the friend's own passes, and the tap way) */
export function bend(from: L3, to: L3, boys: readonly P2[]): L3[] {
  let by = 0; const at = (k: number, o: number): L3 => { const du = to.u - from.u, dv = to.v - from.v, L = Math.hypot(du, dv) || 1, b = Math.sin(Math.PI * k) * o; return {u: lerp(from.u, to.u, k) + (dv / L) * b, y: lerp(from.y, to.y, k), v: lerp(from.v, to.v, k) - (du / L) * b} }
  const room = (o: number) => Math.min(9, ...boys.flatMap(b => Array.from({length: 13}, (_, i) => { const p = at(i / 12, o); return Math.hypot(p.u - b.u, p.v - b.v) })))
  let top = room(0); if (top < 1.15) for (const o of [0.5, -0.5, 0.9, -0.9, 1.3, -1.3]) { const r = room(o) - Math.abs(o) * 0.12; if (r > top) { top = r; by = o } }
  return Array.from({length: 9}, (_, i) => at((i + 1) / 9, by))
}
const mine = (s: MovesS) => s.phase === 'give' || s.phase === 'go'
/** the ball leaves along the line */
function send(s: MovesS, path: readonly L3[]): ActCue[] {
  const last = path[path.length - 1]; if (!last || last.v < s.ball.v + 0.6) { s.draw = null; return [] }
  if (s.phase === 'give') { strike(s, path, MOVES.pace, true); go(s, 'out') }
  else { const shot = last.v > mouthV(s) - 0.5; strike(s, path, shot ? MOVES.shot : MOVES.pace, true); s.how = ''; if (shot) { const w = s.fly!.way, a = w[5]!, o = w[0]!; s.keeper.to = clamp(a.u + ((a.u - o.u) / Math.max(0.3, a.v - o.v)) * (mouthV(s) - a.v) * 0.8, -1.25, 1.25) } go(s, 'last') }
  return ['kick']
}
/** the finger on the yard: the ground, and past the last of it the goal's own mouth */
export function onYard(s: MovesS, p: {x: number; y: number}, aspect: number): L3 | null {
  const cam = movesCam(s, aspect), g = touchOn(cam, aspect, p.x, p.y, {n: {u: 0, y: 1, v: 0}, d: 0.02}); if (g && g.v <= mouthV(s)) return {u: g.u, y: 0.11, v: g.v}
  const m = touchOn(cam, aspect, p.x, p.y, {n: {u: 0, y: 0, v: 1}, d: mouthV(s) + 0.05}); return m ? {u: m.u, y: clamp(m.y, 0.11, 2.4), v: mouthV(s) + 0.05} : null
}
export function movesInput(s: MovesS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aspect?: number}): ActCue[] {
  if (s.done || !mine(s)) { s.draw = null; return [] }
  const q = onYard(s, i.p, i.aspect ?? 0.5)
  if (i.k === 'down' || !s.draw) { if (i.k === 'up') return []; s.draw = {path: [], t: i.t, moved: false}; return [] }
  const d = s.draw, z = d.path[d.path.length - 1] ?? s.ball
  if (q && q.v > s.ball.v + 0.2 && Math.hypot(q.u - z.u, q.v - z.v) > 0.18) { d.path.push(q); d.moved = true; if (d.path.length > 60) d.path.splice(1, 1) }
  if (i.k !== 'up') return []
  if (!d.moved) { s.draw = null; return [] }
  return send(s, d.path)
}
/** the tap way: to him if the way is open now, and past the one in goal */
export function movesTap(s: MovesS): ActCue[] {
  if (!mine(s)) return []; s.assist = true
  if (s.phase === 'give') { const p = spotOf(s); return send(s, bend(s.ball, {u: p.u, y: 0.11, v: p.v}, s.boys)) }
  if (s.mode === 'pass') { const p = farPost(s); return send(s, bend(s.ball, {u: p.u, y: 0.11, v: p.v}, s.boys)) }
  // a shot that starts one way and ends the other
  const d = s.side * -1, to = {u: d * 1.1, y: 0.5, v: mouthV(s) + 0.05}, from = s.ball
  return send(s, Array.from({length: 9}, (_, i) => { const k = (i + 1) / 9; return {u: lerp(from.u, to.u, k) - d * 1.25 * Math.sin(Math.PI * k), y: lerp(from.y, to.y, k), v: lerp(from.v, to.v, k)} }))
}
export const movesStars = (s: MovesS): Stars => capped(s, (s.two ? (s.goals >= TWO.to ? (s.two.them === 0 ? 3 : 2) : s.goals > 0 ? 1 : 0) : s.goals >= 4 ? 3 : s.goals >= 2 ? 2 : s.goals >= 1 || s.passes >= 3 ? 1 : 0) as Stars)
export function movesCam(s: Pick<MovesS, 'phase' | 'me' | 'side' | 'n' | 'two'>, aspect: number): ArenaCam {
  const tall = aspect < 1, on = s.phase === 'back' || s.phase === 'go' || s.phase === 'last' || (s.phase === 'after' && s.me.v > 3.5), p = on ? goOn(s) : {u: 0, v: 0}
  return {at: {u: p.u * 0.55, y: tall ? 3.7 : 2.9, v: p.v - (s.two && !on ? TWO.back : tall ? 4.6 : 4)}, look: {u: p.u * 0.4 + (on ? 0 : s.side * 0.45), y: 0.3, v: p.v + (on ? 4.6 : 4)}, fov: (tall ? 56 : 44) + (s.two && !on ? 8 : 0), rate: on ? 4 : 6}
}
const since = (s: MovesS, at: number) => s.t - at
const toward = (a: P2, b: P2) => Math.atan2(-(b.u - a.u), b.v - a.v)

/** where his friend comes to stand at the end: on the side he is already on */
export const besideOf = (s: Pick<MovesS, 'me' | 'mate'>): number => (s.mate.u < s.me.u ? -0.78 : 0.78)
export const MOVES_DEF: Act3dDef<MovesS> = {
  kind: 'moves', start: o => movesStart(o), step: movesStep, input: movesInput, tap: movesTap, stars: movesStars,
  result: s => s.two ? resultOf(movesStars(s), {'court:end': s.goals >= TWO.to ? 'won' : s.two.them >= TWO.to ? 'lost' : 'left', 'court:us': s.goals, 'court:them': s.two.them}) : resultOf(movesStars(s), {'script:OPEN:first-touch': s.goals > 0 ? (s.given ? 'assist' : 'score') : 'recovered', 'script:OPEN:touches': s.goals}),
  words: s => ({goal: `story.act3d.moves.goal.${s.phase === 'give' ? 'give' : s.phase === 'go' ? (s.mode === 'pass' ? 'pass' : 'shoot') : s.phase === 'end' ? 'done' : 'watch'}`, hint: 'story.act3d.moves.hint'}),
  say: s => (s.bark && !s.draw && s.t - s.bark.at < 2.1 ? {key: s.bark.key, who: 'mate'} : null),
  meter: s => s.two ? clamp(s.goals / TWO.to) : clamp(s.n / MOVES.moves), plane: () => null, score: s => s.goals,
  scene: s => ({k: 'moves', ...(s.two ? {court: true as const} : {}), ball: {...s.ball}, path: s.draw && s.draw.path.length ? wayOf(s.ball, s.draw.path, MOVES.pace).way : [], spot: s.phase === 'give' ? {...spotOf(s), k: clamp(s.pt / MOVES.waitS)} : s.phase === 'go' && s.mode === 'pass' ? {...farPost(s), k: clamp(s.pt / 1.35)} : null, mine: mine(s), left: s.phase === 'go' ? clamp(1 - s.pt / 1.35) : s.phase === 'give' ? clamp(1 - s.pt / MOVES.waitS) : 1, goalV: mouthV(s), postU: MOVES.postU, net: s.phase === 'after' && !!s.log[s.log.length - 1] ? {u: s.fly?.to.u ?? 0, y: s.fly?.to.y ?? 0.5, k: clamp(1 - s.pt / 0.7)} : null}),
  hero: s => { const kick = since(s, s.kickAt) < 0.42, end = s.phase === 'end', good = wentWell(s), run = s.phase === 'out' || s.phase === 'back' || s.phase === 'go' ? s.me.run : 0
    return {at: {u: s.me.u, y: 0, v: s.me.v}, face: end ? (s.goals > 0 ? -Math.sign(besideOf(s)) : 1) * Math.PI * 0.87 : kick ? 0 : run ? toward(s.me, goOn(s)) * 0.8 : 0, pose: {speed: kick ? 0 : Math.min(3.6, run), gesture: kick ? 'kick' : null, lookDown: s.phase === 'give' && s.draw ? 0.25 : 0, effort: 0.5, celebrate: (end && good) || (s.phase === 'after' && !!s.log[s.log.length - 1] && s.pt > 0.2), mood: s.phase === 'after' ? (s.log[s.log.length - 1] ? 'laugh' : 'worried') : end ? (good ? 'laugh' : 'neutral') : 'neutral'}} },
  // he scored off his pass, or gave it: he runs in to him, and the two of them are the last picture (it was him alone, sliding out of it, 26.12.2026)
  cast: s => { const near = s.phase === 'end' && s.goals > 0 ? clamp(s.pt / 1.5) : 0, by = {u: s.me.u + besideOf(s), v: s.me.v + 0.12}, hug = near > 0 && near < 1, kick = since(s, s.mateAt) < 0.42, won = s.phase === 'after' && !!s.log[s.log.length - 1], out: (ArenaActor & {who: string})[] = [{who: 'mate', at: {u: lerp(s.mate.u, by.u, near), y: 0, v: lerp(s.mate.v, by.v, near)}, face: hug ? toward(s.mate, by) : s.phase === 'end' ? Math.PI - Math.sign(besideOf(s)) * 0.3 : kick ? (s.how === 'his' ? 0 : toward(s.mate, s.me)) : s.phase === 'give' || s.phase === 'set' ? toward(s.mate, spotOf(s)) * 0.7 : toward(s.mate, farPost(s)) * 0.7, pose: {speed: hug ? 3.6 : kick || near ? 0 : Math.min(3.6, s.mate.run), gesture: kick ? 'kick' : null, ...(s.phase === 'give' && !kick ? {/* a hand up for the ball: an arm that pointed ahead was hidden by his own body, and from behind he had one arm */ reachR: {u: s.mate.u + 0.3, y: 1.62, v: s.mate.v + 0.12}, grip: 0} : {}), effort: 0.5, celebrate: won || (s.phase === 'end' && s.goals >= 2 && !hug), mood: won || near > 0 ? 'laugh' : 'neutral'}}]
    // at the end the others walk back to their own goal: the biggest body in the last picture is his, never a defender's
    s.boys.forEach((b, i) => { const k = s.phase === 'end' ? clamp(s.pt / 1.6) : 0, back = {u: s.me.u + (b.u < s.me.u ? -1 : 1) * Math.max(1.1 + 0.4 * i, Math.abs(b.u - s.me.u)), v: Math.max(b.v, s.me.v + 2.2 + 0.5 * i)}, go2 = k > 0 && k < 1 && Math.hypot(back.u - b.u, back.v - b.v) > 0.3
      out.push({who: `boy:${i}`, at: {u: lerp(b.u, back.u, k), y: 0, v: lerp(b.v, back.v, k)}, face: s.two?.run === i && s.phase === 'after' ? toward(b, {u: s.me.u + (b.u < s.me.u ? -1.5 : 1.5), v: s.me.v - 5}) : go2 ? toward(b, back) : Math.PI + clamp((s.ball.u - b.u) * -0.25, -0.5, 0.5), pose: {speed: s.two?.run === i && s.phase === 'after' ? 3.6 : go2 ? 1.6 : s.phase === 'after' || s.phase === 'end' ? 0 : 0.7, crouch: s.phase === 'after' || s.phase === 'end' ? 0 : 0.28, effort: 0.3, celebrate: s.phase === 'after' && s.how === 'cut' && s.pt > 0.3, mood: won ? 'surprised' : 'neutral'}}) })
    const go2 = s.phase === 'last' && s.keeper.to !== null && (s.fly?.t ?? 0) > 0.15, d = Math.sign((s.keeper.to ?? 0) - 0) || 1
    out.push({who: 'boy:3', at: {u: s.keeper.u, y: 0, v: mouthV(s) - 0.15}, face: Math.PI, pose: {speed: 0, crouch: s.phase === 'end' ? 0 : 0.35, dive: go2 && Math.abs(s.keeper.to ?? 0) > 0.4 ? d * clamp(((s.fly?.t ?? 0) - 0.15) / 0.3) : 0, gesture: 'hold', mood: won ? 'worried' : 'neutral'}}); return out },
  cam: (s, aspect) => (s.phase === 'end' ? {at: {u: s.me.u + 0.6, y: 1.35, v: s.me.v - 3.9}, look: {u: s.me.u + (s.goals > 0 ? besideOf(s) / 2 : 0.1), y: 1.0, v: s.me.v}, fov: aspect < 1 ? 52 : 38, rate: 2.5} : movesCam(s, aspect)),
}
