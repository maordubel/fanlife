/**
 * LIFE · the acts in the street — DAD'S HAND (dads-hand; mini-games wave 5): the way out of the ground, eight years old, in
 * a sea of coats. The finger IS the hand: it holds the two hands together, and where it goes they go. People come the other
 * way: on the left of them, on the right, and somebody small who runs straight through the middle, under the two hands. When nobody comes he
 * talks, and what he says is only heard by whoever is close enough. The hand can slip. It can also be let go of, for a
 * moment, because there is something to see. Then there is one rule, his own: STAY WHERE YOU ARE and put your hand up. He
 * finds you. He always finds you, and he remembers it longer than you do.
 *
 *   old     forty years later (m22, Dad's pace): the same street, and now it is his hand that is held. Nothing is dodged
 *           faster than he walks; at three places he stops to breathe, and the one thing to do is not to pull.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const DADS_HAND = 'dads-hand' as unknown as ActId
/** the hands' place between the two, how far they can be taken, how near the finger has to be, and the way home */
export const HAND = {v: 0.5, /** where a grown man's straight arm and a boy's bent one meet */ y: 0.9, /** as high as a boy of eight reaches his father's hand (at 1.42 his fist hung under it, 26.12.2026) */ yUp: 1.35, uMax: 0.58, near: 0.17, home: 34, far: 13, limitS: 75, wide: 0.27, lowY: 1.2, /** how much of the two of them goes with the hands */ with: 0.92, /** how far off the middle a grown one walks */ pass: 0.5, seeEvery: 2.3, seeFor: 1.25, breathS: 3.4} as const
/** somebody coming the other way: down the left of them, the right, or a small one straight through the middle */
export type Comer = {id: number; k: 'left' | 'right' | 'small'; v: number; who: number; done: boolean; hit: boolean}
export type HandS = Act3dState & {kind: 'hand'; v: 'first' | 'old'; phase: 'walk' | 'lost' | 'found' | 'end'; phaseT: number; along: number; speed: number; hand: {u: number; y: number}; finger: {u: number; y: number} | null; grip: number; let: number; /** it was opened, not pulled apart */ chose: number; slips: number
  comers: Comer[]; nextAt: number; made: number; told: number; /** what he is saying now, and since when */ tale: {n: number; at: number; heard: number} | null; tales: number; pull: number; stop: {at: number; left: number; k: number} | null; stops: number; up: number; seen: number; seeT: number; dad: {u: number; v: number}; call: ActCall | null; passed: number; bumps: number; next: () => number}

/** where along the way he talks (nobody comes just then), and where the old one stops */
const TALES = [5.5, 15.5, 26.5] as const, STOPS = [7.5, 17.5, 27] as const
export function handStart(o: {act: HandS['act']; seed: number; level: number; v?: string}): HandS {
  return {act: o.act, kind: 'hand', v: o.v === 'old' ? 'old' : 'first', t: 0, done: false, lv: o.level, limit: HAND.limitS, assist: false, fx: [], seed: o.seed, phase: 'walk', phaseT: 0, along: 0, speed: 0, hand: {u: 0, y: HAND.y}, finger: null, grip: 1, let: 0, chose: 0, slips: 0,
    comers: [], nextAt: 2.6, made: 0, told: 0, tale: null, tales: 0, pull: 0, stop: null, stops: 0, up: 0, seen: 0, seeT: 0, dad: {u: -0.34, v: 0.78}, call: null, passed: 0, bumps: 0, next: seeded(o.seed)}
}
const say = (s: HandS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const go = (s: HandS, p: HandS['phase']) => { s.phase = p; s.phaseT = 0 }
export const onHand = (s: HandS): boolean => !!s.finger && Math.hypot(s.finger.u - s.hand.u, s.finger.y - s.hand.y) < HAND.near * 1.7
/** what is about to come between them (null: nobody; he can listen) */
export const coming = (s: HandS): Comer | null => s.comers.filter(c => !c.done && c.v > HAND.v - 0.15).sort((a, b) => a.v - b.v)[0] ?? null
/** the hands are out of his way: to the other side, or over a small head */
export const clearOf = (s: HandS, c: Comer): boolean => (c.k === 'small' ? s.hand.y > HAND.lowY : c.k === 'left' ? s.hand.u > HAND.wide * 0.55 : s.hand.u < -HAND.wide * 0.55)
/** his look, going over the heads: when it comes your way (0..1) */
export const looking = (s: HandS): number => { const t = s.seeT % HAND.seeEvery, a = HAND.seeEvery - HAND.seeFor; return s.phase !== 'lost' || t < a ? 0 : clamp(Math.min((t - a) / 0.2, (HAND.seeEvery - t) / 0.2)) }

export function handStep(s: HandS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], old = s.v === 'old'; s.t += dt; s.phaseT += dt; s.pull = Math.max(0, s.pull - dt * 2.2)
  if (s.phase === 'walk') {
    // the hands go where the finger goes, as far as two arms allow
    const f = s.finger, tu = f ? clamp(f.u, -HAND.uMax, HAND.uMax) : 0, ty = f ? clamp(f.y, 0.9, HAND.yUp) : HAND.y, q = Math.min(1, dt * (old ? 5 : 8)), du = (tu - s.hand.u) * q, dy = (ty - s.hand.y) * q
    s.hand.u += du; s.hand.y += dy
    // the pace is his. The old one is pulled along by a hand that will not keep still
    const breath = !!s.stop, tug = old ? Math.hypot(du, dy) / Math.max(1e-3, dt) : 0, want = breath ? 0 : old ? 0.78 : 1.18 + 0.1 * s.lv + 0.12 * clamp(s.along / HAND.home)
    s.speed += (want - s.speed) * Math.min(1, dt * 3); s.along += s.speed * dt
    if (f) { s.let = 0; s.grip = clamp(s.grip + dt * 0.22) } else { s.let += dt; if (s.let > 0.35) s.grip = clamp(s.grip - dt * (old ? 0.35 : 0.75)) }
    // he stops to breathe: a hand that pulls now is a hand that does not see him
    if (old && !breath && s.stops < STOPS.length && s.along >= STOPS[s.stops]!) { s.stop = {at: s.t, left: HAND.breathS, k: s.stops}; s.stops++; s.comers = s.comers.filter(c => c.v < 0.6); say(s, 'breath', true); ev.push('tick') }
    if (s.stop) { if (tug > 0.42) { s.grip = clamp(s.grip - dt * 1.1); s.pull = 1 } else { s.stop.left -= dt; if (Math.floor(s.stop.left) !== Math.floor(s.stop.left + dt)) ev.push('tick') } if (s.stop.left <= 0) { s.stop = null; s.tales++; say(s, 'breathed', true); ev.push('keep') } }
    // a quiet stretch: he says something. Close, and it is heard to the end
    const at = TALES[s.told]; if (!old && at !== undefined && !s.tale && s.along >= at) { s.tale = {n: s.told, at: s.t, heard: 0}; s.told++; s.nextAt = Math.max(s.nextAt, s.along + 4.6) }
    if (s.tale) { if (f && s.grip > 0.45) s.tale.heard += dt; if (s.t - s.tale.at > 3.2) { if (s.tale.heard > 2.2) { s.tales++; say(s, 'heard', true); ev.push('keep') } s.tale = null } }
    // the next one: never one on the heels of the other, more of them near the gate
    const k = clamp(s.along / HAND.home), gap = lerp(old ? 4.6 : 3.5, old ? 3.8 : 2.15, k) - 0.18 * s.lv
    if (!s.stop && s.along >= s.nextAt && s.along < HAND.home - 5 && !(old && STOPS.some(x => x > s.along && x - s.along < 5.5))) { const r = s.next(), last = s.comers[s.comers.length - 1]?.k, kinds = (s.made < 2 ? ['left', 'right'] : ['left', 'right', 'small']) as Comer['k'][], pick = kinds.filter(x => x !== last); s.comers.push({id: s.made, k: pick[Math.floor(r * pick.length)]!, v: HAND.far, who: s.made % 4, done: false, hit: false}); s.made++; s.nextAt = s.along + gap * (0.9 + 0.25 * s.next()) }
    for (const c of s.comers) { c.v -= (s.speed + (old ? 0.75 : 1.25)) * dt
      if (!c.done && c.v < HAND.v + 0.12) { c.done = true
        if (clearOf(s, c)) { s.passed++; s.grip = clamp(s.grip + 0.08); if (c.k === 'small') { say(s, 'over', true); ev.push('clap') } else ev.push('step') }
        else { c.hit = true; s.bumps++; s.grip = clamp(s.grip - (old ? 0.24 : 0.36)); s.pull = 1; say(s, old ? 'easy' : 'hold', false); ev.push('bounce') } } }
    s.comers = s.comers.filter(c => c.v > -3)
    if (s.grip <= 0) {
      if (old) { s.grip = 0.6; s.bumps++; s.stop ??= {at: s.t, left: 1.6, k: 2}; say(s, 'wait', false); ev.push('crowd-groan') }
      else { s.slips++; s.chose += s.let > 0.35 ? 1 : 0; s.finger = null; s.tale = null; s.comers = []; s.dad = {u: -1.5 + 0.8 * s.next(), v: 8.4}; s.up = 0; s.seen = 0; s.seeT = 0; go(s, 'lost'); say(s, s.let > 0.35 ? 'letgo' : 'handgone', false); ev.push('tick', 'crowd-murmur') } }
    if (s.along >= HAND.home) { go(s, 'end'); say(s, old ? 'handhome.old' : 'handhome', true); ev.push('objective', 'keep'); burst(s, 'confetti', {u: 0, y: 1.8, v: 1.4}, 16) }
  } else if (s.phase === 'lost') {
    // nobody he knows. He stands, and puts his hand up
    s.speed = 0; s.seeT += dt; const f = s.finger, high = f ? clamp((f.y - 1.0) / 0.45) : 0; s.up += (high - s.up) * Math.min(1, dt * 9)
    const look = looking(s); if (look > 0.5 && s.up > 0.6) { s.seen += dt; if (s.seen > 0.35) { go(s, 'found'); say(s, 'found', true); ev.push('objective', 'tick') } }
    if (look > 0.5 && looking({...s, seeT: s.seeT - dt}) <= 0.5) ev.push('tick')
    if (s.phaseT > 15) { go(s, 'found'); say(s, 'found', true); ev.push('objective') }
  } else if (s.phase === 'found') {
    // he comes through all of them in a straight line
    const k = clamp(s.phaseT / 1.5), e = k * k * (3 - 2 * k); s.up += ((k < 0.7 ? 1 : 0) - s.up) * Math.min(1, dt * 6); s.dad = {u: lerp(s.dad.u, -0.34, e * 0.16), v: lerp(s.dad.v, 0.8, e * 0.16)}
    if (s.phaseT > 2.5) { s.dad = {u: -0.34, v: 0.78}; s.grip = 0.85; s.let = 0; s.finger = null; s.hand = {u: 0, y: HAND.y}; s.nextAt = s.along + 3.6; go(s, 'walk'); ev.push('keep') }
  } else if (s.phaseT > 2.4) { s.done = true; ev.push('objective') }
  if (s.phase !== 'end' && s.t >= s.limit) { go(s, 'end'); ev.push('objective') }
  return ev
}
export function handInput(s: HandS, i: {k: 'down' | 'move' | 'up'; aim: L3 | null}): ActCue[] {
  if (s.done || s.phase === 'end') return []
  if (i.k === 'up') { s.finger = null; return [] }
  if (!i.aim) return []
  const was = !!s.finger; s.finger = {u: i.aim.u, y: i.aim.y}; return was ? [] : ['tick']
}
/** the tap way: held for him, and one press moves the hands out of the way of whoever is next (or puts the hand up) */
export function handTap(s: HandS): ActCue[] {
  if (s.done || s.phase === 'end' || s.phase === 'found') return []
  s.assist = true
  if (s.phase === 'lost') { s.finger = {u: 0, y: 1.6}; return ['tick'] }
  const c = coming(s); s.finger = c && !s.stop ? {u: c.k === 'left' ? 0.4 : c.k === 'right' ? -0.4 : 0, y: c.k === 'small' ? HAND.yUp : HAND.y} : {u: s.hand.u, y: s.hand.y}; return ['step']
}
export const handStars = (s: HandS): Stars => capped(s, (s.phase !== 'end' && !s.done ? 0 : s.along < HAND.home * 0.55 ? 1 : s.v === 'old' ? (s.bumps <= 1 && s.tales >= 3 ? 3 : s.bumps <= 4 ? 2 : 1) : s.slips === 0 && s.tales >= 2 ? 3 : s.slips <= 1 ? 2 : 1) as Stars)

export const HAND_DEF: Act3dDef<HandS> = {
  kind: 'hand', start: o => handStart(o), step: handStep, input: handInput, tap: handTap, stars: handStars,
  result: s => resultOf(handStars(s), {'act:hand:tales': s.tales, 'act:hand:lost': s.slips, ...(s.v === 'old' ? {'hand:held-his': true} : s.slips ? {'hand:lost': true, ...(s.chose ? {'hand:let-go': true} : {})} : {'hand:kept': true})}),
  words: s => { const c = coming(s), near = c && c.v < 7.5 ? c.k : null; return {goal: `story.act3d.hand.goal.${s.phase === 'end' ? 'done' : s.phase === 'found' ? 'found' : s.phase === 'lost' ? (s.up > 0.6 ? 'seen' : 'lost') : s.stop ? 'still' : !s.finger && s.t > 1.4 ? 'take' : near ? near : s.v === 'old' ? 'old' : 'walk'}`, hint: `story.act3d.hand.hint${s.phase === 'lost' ? '.lost' : ''}`} },
  say: s => (s.phase === 'end' ? {key: `story.act3d.hand.say.end.${s.v}`, who: 'dad'} : s.phase === 'found' && s.phaseT > 0.9 ? {key: `story.act3d.hand.say.found${s.chose ? '.let' : ''}`, who: 'dad'} : s.t < 2.6 ? {key: `story.act3d.hand.say.${s.v}`, who: 'dad'} : s.tale ? {key: `story.act3d.hand.tale.${s.tale.n + 1}`, who: 'dad'} : s.stop && s.t - s.stop.at > 0.7 ? {key: `story.act3d.hand.old.${s.stop.k + 1}`, who: 'dad'} : null),
  meter: s => clamp(s.along / HAND.home), plane: () => ({n: {u: 0, y: 0, v: 1}, d: HAND.v}), score: s => s.tales, clock: s => (s.v === 'old' ? 21 * 60 + 40 : 19 * 60 + 5),
  scene: s => ({k: 'hand', v: s.v, phase: s.phase, along: s.along, speed: s.speed, hand: s.phase === 'walk' || s.phase === 'end' ? {u: s.hand.u, y: s.hand.y, v: HAND.v} : null, grip: s.grip, held: !!s.finger, pull: s.pull, comers: s.comers.map(c => ({k: c.k, v: c.v, who: c.who, id: c.id})), next: (c => (c && c.v < 7.5 ? {k: c.k, near: clamp(1 - (c.v - HAND.v) / 7)} : null))(s.phase === 'walk' ? coming(s) : null), up: s.up, look: looking(s), dad: {...s.dad}, still: s.stop ? clamp(1 - s.stop.left / HAND.breathS) : null}),
  hero: s => { const old = s.v === 'old', walk = s.phase === 'walk', h = s.hand, side = h.u * HAND.with, lift = clamp((h.y - HAND.y) / (HAND.yUp - HAND.y))
    // small beside him, or beside him and holding him up
    const at = old ? {u: -0.31 + side, y: 0, v: 0.43} : {u: 0.33 - 0.07 * lift + side, y: 0, v: 0.3 + 0.08 * lift}
    if (s.phase === 'lost' || s.phase === 'found') return {at: {u: 0.12, y: 0, v: 0.3}, face: s.phase === 'found' ? 0.1 : 0.5 * Math.sin(s.t * 0.9), pose: {speed: 0, mood: s.phase === 'found' ? 'smile' : 'worried', ...(s.up > 0.06 ? {reachR: {u: 0.2, y: lerp(0.8, 1.75, s.up), v: 0.42}} : {})}}
    const joint: L3 = {u: h.u, y: h.y, v: HAND.v}
    return {at, face: s.phase === 'end' ? (old ? -0.5 : 0.5) : 0, pose: {speed: walk ? s.speed : 0, mood: s.tale || s.phase === 'end' ? 'smile' : s.pull > 0.4 ? 'worried' : 'neutral', lookDown: old ? 0.15 : -0.2 - 0.25 * s.pull, lean: 0.3 * s.pull, grip: 0.8, ...(old ? {reachR: joint, joins: {hand: 'r' as const, over: true}} : {reachL: joint, joins: {hand: 'l' as const, over: false}})}} },
  cast: s => { const old = s.v === 'old', out: (ArenaActor & {who: string})[] = [], h = s.hand, side = h.u * HAND.with, joint: L3 = {u: h.u, y: h.y, v: HAND.v}, with2 = s.phase === 'walk' || s.phase === 'end'
    const d = with2 ? (old ? {u: 0.32 + side, v: 0.42} : {u: -0.32 + side, v: 0.44}) : s.dad, close = d.v < 1.6
    out.push({who: 'dad', at: {u: d.u, y: 0, v: d.v}, face: with2 ? (s.phase === 'end' ? (old ? 0.5 : -0.5) : s.tale ? -0.25 : 0) : s.phase === 'lost' ? Math.PI + (1 - looking(s)) * 1.3 * Math.sin(s.seeT * 1.4 + 0.6) : Math.PI, pose: {speed: with2 ? s.speed : s.phase === 'found' && !close ? 1.9 : 0, mood: s.phase === 'lost' ? 'worried' : s.tale || s.phase === 'end' ? 'warm' : 'neutral', lookDown: s.tale || (s.phase === 'end' && !old) ? 0.35 : s.phase === 'found' && close ? 0.5 : 0, ...(old && s.stop && s.phase === 'walk' ? {panting: true, lean: 0.16} : {}), ...(s.phase === 'lost' && looking(s) > 0.5 && s.up > 0.4 ? {gesture: 'wave' as const} : {}), grip: 0.8, ...(with2 ? (old ? {reachL: joint, joins: {hand: 'l' as const, over: false}} : {reachR: joint, joins: {hand: 'r' as const, over: true}}) : s.phase === 'found' && close ? {reachR: {u: 0.1, y: 0.95, v: 0.5}} : {})}})
    // whoever is nearest is a real body; behind them the crowd is the crowd's
    for (const c of s.comers.filter(x => x.k !== 'small' && x.v < 9).slice(0, 2)) out.push({who: `guard:${c.id % 3}`, at: {u: (c.k === 'left' ? -1 : 1) * HAND.pass, y: 0, v: c.v}, face: Math.PI, pose: {speed: old ? 0.8 : 1.25, mood: 'neutral', lookDown: 0.1}})
    const small = s.comers.find(c => c.k === 'small' && c.v < 9); if (small) out.push({who: 'kid', at: {u: 0, y: 0, v: small.v}, face: Math.PI, pose: {speed: 1.6, mood: 'laugh'}})
    return out },
  cam: (s, aspect) => { const tall = aspect < 1, old = s.v === 'old', high = old ? 0.28 : 0
    if (s.phase === 'lost') return {at: {u: 0.75, y: 1.02, v: -1.75}, look: {u: -0.25, y: 1.35, v: 5}, fov: tall ? 60 : 44, rate: 3}
    if (s.phase === 'found') return {at: {u: 1.5, y: 1.15, v: -1.35}, look: {u: -0.05, y: 1.0, v: 0.8}, fov: tall ? 54 : 40, rate: 2.4}
    if (s.phase === 'end') return {at: {u: 0.1, y: 1.1, v: 4.2}, look: {u: 0, y: 1.15 + high, v: 0.5}, fov: tall ? 50 : 36, rate: 2}
    return {at: {u: 0.1 + 0.4 * s.hand.u, y: 1.55 + high, v: -2.15}, look: {u: 0.25 * s.hand.u, y: 1.0 + high * 0.6, v: 1.3}, fov: tall ? 58 : 44, rate: 4} },
}
