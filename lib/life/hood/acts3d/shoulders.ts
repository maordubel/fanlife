/**
 * LIFE · the acts in the street — ON HIS SHOULDERS (on-shoulders; mini-games wave 6): thirty four, and the small one's first
 * match. The terrace is full of backs. The low half of the glass is his shoulders: SLIDE them to where there is a gap
 * between the heads. The high half is the pitch: a child looks at everything but the ball, so POINT, and the small head
 * follows the arm. But an arm that points is an arm that does not hold a leg: he begins to tip, and whoever tips grabs what
 * is nearest, which is his father's eyes. What he saw from up there is what he tells at the table, and not one word more.
 *
 * Nothing is said of the score, and nobody says a goal: the whole end went up, and he was above it, or he was not.
 * Nothing is counted that he did not see. A man who drops his tray counts as much as a corner: to him it was the match.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const ON_SHOULDERS = 'on-shoulders' as unknown as ActId
export type Sight = 'walkout' | 'keeper' | 'tray' | 'corner' | 'miss' | 'roar'
/** his eyes over the heads; the row of backs that hides the pitch; the touchline and the far side; how far he may step */
export const UP = {uMax: 1.5, eyeY: 1.98, rowV: 1.5, gap: 0.42, speed: 1.9, need: 1.25, limitS: 66, /** his thighs lie on the shoulders, under his father's chin (they were over his mouth, 26.12.2026) */ sitY: 1.09, far: 14, near: 5.5} as const
/** what there is to see, where on the pitch, and how long it lasts */
export const SIGHTS: readonly {k: Sight; at: number; lasts: number; u: number; v: number}[] = [
  {k: 'walkout', at: 4, lasts: 6.5, u: -3.6, v: 9}, {k: 'keeper', at: 13.5, lasts: 6, u: 3.2, v: 8}, {k: 'tray', at: 22.5, lasts: 5, u: -1.9, v: 2.7},
  {k: 'corner', at: 31, lasts: 6, u: 4.2, v: 10}, {k: 'miss', at: 40, lasts: 5, u: -2.4, v: 11}, {k: 'roar', at: 49.5, lasts: 6.5, u: 1.2, v: 12.5}]
/** a head in front of him: where it is, how it sways, and when its owner throws his arms up */
export type Back = {u: number; w: number; f: number; who: number; up: number}
export type UpS = Act3dState & {kind: 'up'; phase: 'watch' | 'end'; phaseT: number; u: number; want: number; vel: number; /** the small one: which way he tips (-1..1) and how fast */ tip: number; tipV: number; blind: number; grabs: number; look: number; lookAt: {u: number; v: number}; point: {u: number; v: number} | null; hold: boolean; backs: Back[]; n: number; seen: Sight[]; now: {k: Sight; t: number; got: number} | null; call: ActCall | null; roar: number; told: Sight | null; next: () => number}

export function upStart(o: {act: UpS['act']; seed: number; level: number}): UpS {
  const next = seeded(o.seed), backs: Back[] = []; for (let i = 0; i < 6; i++) backs.push({u: -2.25 + i * 0.9 + (next() - 0.5) * 0.12, w: 0.2 + 0.16 * next(), f: 0.35 + 0.3 * next(), who: i, up: 0})
  return {act: o.act, kind: 'up', t: 0, done: false, lv: o.level, limit: UP.limitS, assist: false, fx: [], seed: o.seed, phase: 'watch', phaseT: 0, u: 0, want: 0, vel: 0, tip: 0, tipV: 0, blind: 0, grabs: 0, look: -0.7, lookAt: {u: -2.5, v: 6}, point: null, hold: false, backs, n: 0, seen: [], now: null, call: null, roar: 0.2, told: null, next}
}
const say = (s: UpS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
export const sightOf = (s: UpS) => (s.now ? SIGHTS.find(x => x.k === s.now!.k)! : null)
export const backAt = (b: Back, t: number): number => b.u + b.w * Math.sin(t * b.f + b.who * 1.9)
/** the line from his eyes to a place on the pitch passes between the heads (1: wide open … 0: a head in it) */
export function open(s: UpS, to: {u: number; v: number}): number { const k = UP.rowV / Math.max(UP.rowV + 0.1, to.v), x = lerp(s.u, to.u, k); let d = 9; for (const b of s.backs) d = Math.min(d, Math.abs(backAt(b, s.t) - x) - (b.up > 0.5 ? 0.1 : 0)); return clamp((d - 0.2) / (UP.gap - 0.2)) }
/** is his arm (and so the small head) on what is happening */
export const shown = (s: UpS): boolean => { const x = sightOf(s); return !!x && Math.hypot(s.lookAt.u - x.u, (s.lookAt.v - x.v) * 0.45) < 1.35 }
export const sees = (s: UpS): boolean => !!s.now && s.blind <= 0 && (!!s.point || s.now.got > 0) && shown(s) && open(s, sightOf(s)!) > 0.35

export function upStep(s: UpS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.phaseT += dt; s.roar += ((s.now?.k === 'roar' && s.now.t > 1.2 ? 1 : s.now ? 0.55 : 0.22) - s.roar) * Math.min(1, dt * 2.2)
  if (s.phase === 'end') { if (s.phaseT > 3) { s.done = true; ev.push('objective') } return ev }
  // his feet: people let him by, but not at a run
  const was = s.vel, to = clamp(s.want, -UP.uMax, UP.uMax); s.vel += (clamp((to - s.u) * 4, -UP.speed, UP.speed) - s.vel) * Math.min(1, dt * 7); s.u += s.vel * dt
  // the small one is a weight on a stick: a jerk tips him, two hands steady him, one hand less so
  const jerk = (s.vel - was) / Math.max(1e-3, dt), free = !!s.point; s.tipV += (-jerk * 0.11 * (1 + 0.12 * s.lv) + (free ? s.tip * 2.6 + 0.35 * Math.sin(s.t * 1.7 + s.seed) : -s.tip * 9) - s.tipV * (free ? 1.1 : 4.4)) * dt; s.tip += s.tipV * dt
  if (s.blind > 0) { s.blind -= dt; s.tip *= 1 - Math.min(1, dt * 5); s.tipV *= 0.9; if (s.blind <= 0) ev.push('tick') }
  else if (Math.abs(s.tip) > 1) { s.tip = Math.sign(s.tip); s.tipV = 0; s.blind = 1.5; s.grabs++; s.point = null; say(s, 'eyes', false); ev.push('bounce') }
  // he looks where he is shown; left alone he looks at whatever is nice
  const idle = {u: 3 * Math.sin(s.t * 0.37 + 1), v: 4 + 3 * Math.sin(s.t * 0.23)}, w = s.point ?? (s.now && s.now.got > 0 ? s.lookAt : idle), q = Math.min(1, dt * (s.point ? 3.4 : 0.9)); s.lookAt = {u: s.lookAt.u + (w.u - s.lookAt.u) * q, v: s.lookAt.v + (w.v - s.lookAt.v) * q}; s.look = Math.atan2(s.lookAt.u - s.u, s.lookAt.v)
  for (const b of s.backs) b.up = clamp(b.up + (s.now?.k === 'roar' && s.now.t > 1.1 ? 3 : -2) * dt)
  // what happens, happens once
  const x = SIGHTS[s.n]; if (!s.now && x && s.t >= x.at) { s.now = {k: x.k, t: 0, got: 0}; ev.push(x.k === 'tray' ? 'roll' : x.k === 'roar' ? 'crowd-roar' : 'crowd-murmur') }
  if (s.now) { const f = SIGHTS[s.n]!; s.now.t += dt
    if (s.now.got < UP.need) { if (sees(s)) { s.now.got += dt; if (s.now.got >= UP.need) { s.seen.push(f.k); s.told = f.k; say(s, `saw.${f.k}`, true); ev.push('keep', f.k === 'roar' ? 'crowd-roar' : 'clap'); burst(s, 'confetti', {u: s.u, y: 2.3, v: 0.2}, f.k === 'roar' ? 26 : 8) } } else s.now.got = Math.max(0, s.now.got - dt * 0.35) }
    if (s.now.t >= f.lasts + (s.now.got > 0 && s.now.got < UP.need ? 0.8 : 0)) { if (s.now.got < UP.need) { say(s, f.k === 'roar' ? 'unseen.roar' : 'unseen', false); ev.push('crowd-groan') } s.now = null; s.n++; s.point = null } }
  if ((s.n >= SIGHTS.length || s.t >= s.limit) && s.phase === 'watch') { s.phase = 'end'; s.phaseT = 0; s.point = null; ev.push('objective', 'clap') }
  return ev
}
/** the low part of the glass is his shoulders, the rest of it is the pitch */
export const LOW = 0.6
export function upInput(s: UpS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; aim: L3 | null}): ActCue[] {
  if (s.done || s.phase === 'end') return []
  if (i.k === 'up') { s.hold = false; s.point = null; return [] }
  if (i.k === 'down') s.hold = i.p.y > LOW
  if (s.hold) { s.want = clamp((i.p.x - 0.5) * 3.9, -UP.uMax, UP.uMax); return [] }
  if (s.blind > 0 || !i.aim) return []
  const was = !!s.point; s.point = {u: clamp(i.aim.u, -7, 7), v: clamp(i.aim.v, 2, UP.far)}; return was ? [] : ['tick']
}
/** the tap way: he steps to the gap and points, one press a moment */
export function upTap(s: UpS): ActCue[] {
  if (s.done || s.phase === 'end' || s.blind > 0) return []
  s.assist = true; const x = sightOf(s); if (!x) { s.point = null; return ['tick'] }
  let best = s.u, b = -1; for (let u = -UP.uMax; u <= UP.uMax; u += 0.1) { const o = open({...s, u}, x) - Math.abs(u - s.u) * 0.08; if (o > b) { b = o; best = u } }
  s.want = best; s.point = {u: x.u, v: x.v}; s.tipV *= 0.3; s.tip *= 0.5; return ['step']
}
/** a step to one side, or an arm at what is happening (the keys) */
export const upStepSide = (s: UpS, by: number): ActCue[] => { s.want = clamp(s.want + by, -UP.uMax, UP.uMax); return ['step'] }
export const upPoint = (s: UpS, on: boolean): ActCue[] => { const x = sightOf(s); s.point = on && s.blind <= 0 ? (x ? {u: x.u, v: x.v} : {u: 0, v: 8}) : null; return on ? ['tick'] : [] }
export const upStars = (s: UpS): Stars => capped(s, (s.phase !== 'end' && !s.done ? 0 : s.seen.length >= 5 && s.seen.includes('roar') ? 3 : s.seen.length >= 3 ? 2 : s.seen.length ? 1 : 0) as Stars)

const HEAD = 1.75
/** how the boy is turned, and where his ankles hang from there: that is what is held (a man's hands stood in the air beside his boots, 25.12.2026) */
const kidFace = (s: UpS): number => (s.phase === 'end' ? Math.PI - 0.25 : -clamp(s.look, -1.1, 1.1) * 0.35)
const ankle = (s: UpS, d: number): L3 => { const f = kidFace(s); return {u: s.u - s.tip * 0.2 - Math.sin(f) * 0.345 + Math.cos(f) * d * 0.105, y: UP.sitY + 0.15, v: (s.phase === 'end' ? 0.06 : -0.06) + Math.cos(f) * 0.345 + Math.sin(f) * d * 0.105} }
export const UP_DEF: Act3dDef<UpS> = {
  kind: 'up', start: o => upStart(o), step: upStep, input: upInput, tap: upTap, stars: upStars,
  result: s => resultOf(upStars(s), {'act:up:saw': s.seen.length, ...(s.seen.includes('roar') ? {'shoulders:roar': true} : {'shoulders:missed-it': true}), ...(s.seen.includes('tray') ? {'shoulders:tray': true} : {}), ...(s.grabs > 1 ? {'shoulders:eyes': true} : {})}),
  words: s => { const x = sightOf(s); return {goal: `story.act3d.up.goal.${s.phase === 'end' ? 'done' : s.blind > 0 ? 'eyes' : x ? (open(s, x) <= 0.35 ? 'gap' : shown(s) ? 'hold' : `see.${x.k}`) : 'wait'}`, hint: 'story.act3d.up.hint'} },
  say: s => (s.phase === 'end' ? {key: `story.act3d.up.say.end.${s.seen.includes('roar') ? 'roar' : s.seen.includes('tray') ? 'tray' : 'none'}`, who: 'kid'} : s.blind > 0.3 ? {key: 'story.act3d.up.say.eyes', who: 'hero'} : s.t < 3 ? {key: 'story.act3d.up.say.first', who: 'dad'} : s.now && s.now.t < 1.8 ? {key: `story.act3d.up.say.${s.now.k}`, who: s.now.k === 'tray' ? 'kid' : 'dad'} : s.told && !s.now && s.call && s.t - s.call.at < 2.2 ? {key: `story.act3d.up.say.saw.${s.told}`, who: 'kid'} : null),
  meter: s => clamp((s.n + (s.now ? s.now.got / UP.need : 0)) / SIGHTS.length), plane: () => ({n: {u: 0, y: 1, v: 0}, d: 0}), score: s => s.seen.length, clock: () => 17 * 60 + 35,
  scene: s => { const x = sightOf(s); return {k: 'up', phase: s.phase, u: s.u, tip: s.tip, blind: s.blind > 0 ? clamp(s.blind / 0.25) * clamp((1.5 - s.blind) / 0.18) : 0, backs: s.backs.map(b => ({u: backAt(b, s.t), who: b.who, up: b.up})), sight: x ? {k: x.k, u: x.u, v: x.v, t: s.now!.t, got: clamp(s.now!.got / UP.need), open: open(s, x), shown: shown(s)} : null, point: s.point ? {...s.point} : null, look: {...s.lookAt}, roar: s.roar, seen: s.seen.length} },
  hero: s => { const end = s.phase === 'end', lean = s.tip * 0.1, aim = s.point, k = aim ? Math.atan2(aim.u - s.u, aim.v) : 0
    return {at: {u: s.u, y: 0, v: 0}, face: end ? Math.PI - 0.2 : clamp(-k * 0.4, -0.5, 0.5), pose: {speed: Math.abs(s.vel) > 0.25 ? Math.min(1.1, Math.abs(s.vel)) : 0, lean, mood: s.blind > 0 ? 'surprised' : s.now?.k === 'roar' && s.now.got > 0 ? 'laugh' : 'warm', grip: 0.7, lookDown: -0.1, reachL: ankle(s, -1), reachR: aim ? {u: s.u + 0.26 + Math.sin(k) * 0.44, y: 1.6, v: Math.cos(k) * 0.5} : ankle(s, 1)}} },
  cast: s => { const end = s.phase === 'end', goal = s.now?.k === 'roar' && s.now.got >= UP.need, out: (ArenaActor & {who: string})[] = []
    out.push({who: 'kid', at: {u: s.u - s.tip * 0.2, y: UP.sitY - 0.02 * Math.abs(s.tip), v: end ? 0.06 : -0.06}, face: kidFace(s), pose: {speed: 0, sit: true, lean: 0.06, mood: s.blind > 0 ? 'worried' : goal || end ? 'laugh' : s.now ? 'surprised' : 'smile', celebrate: goal, ...(goal ? {} : s.blind > 0 ? {reachL: {u: s.u - 0.06, y: 1.62, v: 0.16}, reachR: {u: s.u + 0.06, y: 1.62, v: 0.16}} : {flat: true, reachL: {u: s.u - 0.055 * (end ? -1 : 1), y: HEAD - 0.05, v: end ? -0.05 : 0.05}, reachR: {u: s.u + 0.055 * (end ? -1 : 1), y: HEAD - 0.05, v: end ? -0.05 : 0.05}})}})
    // the five in front of him are people: they sway, and throw their arms up at the wrong moment
    s.backs.forEach((b, i) => { if (i < 5) out.push({who: `row:${i}`, at: {u: backAt(b, s.t), y: 0, v: UP.rowV}, face: 0.1 * Math.sin(s.t * 0.7 + i * 2), pose: {speed: 0, mood: 'neutral', /* nobody behind the small one throws his arms up in the last picture: they read as his (26.12.2026) */ celebrate: b.up > 0.5 && !(end && Math.abs(backAt(b, s.t) - s.u) < 1.1)}}) })
    // his own father, beside him, on the one side the whole time (he used to change sides in one frame, and stood half out of the picture, 26.12.2026): he does not look at the pitch much
    out.push({who: 'dad', at: {u: s.u + (end ? 0.7 : 0.56), y: 0, v: end ? 0.12 : 0.42}, face: end ? Math.PI - 0.5 : s.now ? 0.15 : 0.7, pose: {speed: Math.abs(s.vel) > 0.4 ? 0.7 : 0, mood: 'warm', lookDown: -0.25, celebrate: goal}}); return out },
  cam: (s, aspect) => { const tall = aspect < 1
    if (s.phase === 'end') return {at: {u: s.u + 0.35, y: 1.72, v: tall ? -2.9 : -2.4}, look: {u: s.u + 0.3, y: 1.5, v: 0}, fov: tall ? 54 : 38, rate: 2.2}
    return {at: {u: s.u * 0.95 + 0.14, y: 2.42, v: -2.7}, look: {u: s.u * 0.85 + 0.12 + 0.1 * s.lookAt.u, y: 1.42, v: 4.6}, fov: tall ? 56 : 42, rate: 4} },
}
