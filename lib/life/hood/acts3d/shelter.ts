/**
 * LIFE · the acts in the street — THE SHIFT AT THE SHELTER (shelter-shift; mini-games wave 4): a dog who does not know him
 * yet, in the corner of a yard. There is no button for trust. CREEP toward him with a slow finger, and when he goes stiff take
 * the finger off the glass: he stops, looks away, and lets the dog breathe. Close enough, hold the hand still and let HIM come.
 * Then the brush, with the coat, from the neck back; he turns his head if you go the wrong way and leans on you where it is
 * good. And out through the gate together, the two of them, at any pace he likes.
 *
 *   max     years later: the same yard, and an old dog who knows the step (HoodHost asks for it at thirty-five).
 *
 * How a dog is met is how people who do this say it is done: side on, low, slow, no staring, he comes to you, and stop when
 * the tail goes under. Nothing here is won by speed.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type L3, type Stars} from './types'

export const SHELTER_SHIFT = 'shelter-shift' as unknown as ActId
export const PEN = {/** how high his back is: the brush runs along it, it does not hang over him */ back: 0.53, dogU: -0.62, dogV: 3.55, near: 0.98, calm: 0.62, creep: 2.7, holdS: 2.4, still: 0.035, limitS: 85, brush: {u: 0.46, y0: 0.24, y1: 0.68, slow: 0.22, fast: 2.1, need: 1}, outV: -1.1, zones: [0.18, -0.02, -0.26]} as const
export type DogDoes = 'lying' | 'sit' | 'look' | 'idle' | 'walk' | 'trot' | 'yawn'
export type PawS = Act3dState & {kind: 'paw'; v: 'first' | 'max'; phase: 'near' | 'hand' | 'brush' | 'out' | 'end'; phaseT: number; at: {u: number; v: number}; dog: {u: number; v: number; face: number; does: DogDoes; speed: number}; fear: number; trust: number
  finger: {x: number; y: number; at: number; x0: number; y0: number} | null; pace: number; stiff: number; stiffIn: number; spooked: number; held: number; clean: number; zone: number; zoneK: number; rough: number; stroke: {p: L3; at: number; len: number} | null; /** where the brush is, along him from his middle (plus: his head) */ brush: L3; /** the tap way: a stroke on its way, 1 to 0 */ glide: number; hair: number; lead: number; call: ActCall | null; next: () => number}

export function pawStart(o: {act: PawS['act']; seed: number; level: number; v?: string}): PawS {
  const max = o.v === 'max', next = seeded(o.seed)
  return {act: o.act, kind: 'paw', v: max ? 'max' : 'first', t: 0, done: false, lv: o.level, limit: PEN.limitS, assist: false, fx: [], seed: o.seed, phase: 'near', phaseT: 0, at: {u: 0.1, v: 0}, dog: {u: PEN.dogU, v: PEN.dogV, face: 2.6, does: 'lying', speed: 0}, fear: max ? 0 : 0.25, trust: max ? 0.5 : 0, finger: null, pace: 0, stiff: 0, stiffIn: 2.4 + next() * 1.4, spooked: 0, held: 0, clean: 0, zone: 0, zoneK: 0, rough: 0, stroke: null, brush: {u: 0.3, y: 0.66, v: 0}, glide: 0, hair: 0, lead: 0, call: null, next}
}
const say = (s: PawS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
const go = (s: PawS, p: PawS['phase']) => { s.phase = p; s.phaseT = 0; s.finger = null; s.pace = 0; s.stroke = null }
export const gapTo = (s: PawS): number => Math.hypot(s.at.u - s.dog.u, s.at.v - s.dog.v)
/** what the body of a dog says before he says anything */
export const body = (s: PawS): 'easy' | 'unsure' | 'stiff' => (s.stiff > 0 || s.fear > 0.62 ? 'stiff' : s.fear > 0.3 ? 'unsure' : 'easy')

export function pawStep(s: PawS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], d = s.dog; s.t += dt; s.phaseT += dt; s.hair = Math.max(0, s.hair - dt * 2); d.speed = 0
  if (s.phase === 'near') {
    const max = s.v === 'max'
    // he knows the step: he is up before you are half way
    if (max) { if (s.phaseT > 1.1) { const g = gapTo(s); d.does = g > PEN.near ? 'trot' : 'sit'; if (g > PEN.near) { const w = Math.min(g - PEN.near + 0.02, 1.7 * dt), du = s.at.u - d.u, dv = s.at.v - d.v; d.u += (du / g) * w; d.v += (dv / g) * w; d.speed = 1.7; d.face = Math.atan2(-du, dv) } else { say(s, 'knows', true); ev.push('bark', 'keep'); s.trust = 1; go(s, 'hand') } } else d.does = s.phaseT > 0.4 ? 'look' : 'lying'; return ev }
    s.pace *= Math.exp(-dt * (s.finger ? 5 : 9)); const move = Math.min(1.7, s.pace)
    if (move > 0.02) { const g = gapTo(s), w = move * dt; if (g > PEN.near * 0.9) { s.at.u += ((d.u - s.at.u + 0.35) / g) * w * 0.5; s.at.v += ((d.v - s.at.v) / g) * w } }
    // he goes stiff: nothing moves now, or it is one step too many
    if (s.stiff > 0) { s.stiff -= dt; if (s.stiff <= 0) { s.stiffIn = 2.1 + s.next() * 2 - 0.25 * s.lv; if (move < 0.12) { s.trust = clamp(s.trust + 0.14); ev.push('sniff') } } } else { s.stiffIn -= dt; if (s.stiffIn <= 0) { s.stiff = 1.25 + 0.15 * s.lv; ev.push('tick') } }
    const calm = PEN.calm - 0.05 * s.lv, over = Math.max(0, move - (s.stiff > 0 ? 0.08 : calm)); s.fear = clamp(s.fear + over * (s.stiff > 0 ? 2.1 : 1.15) * dt - (move < 0.08 ? 0.42 : over ? 0 : 0.07) * dt)
    d.does = s.stiff > 0 ? 'look' : s.fear > 0.45 ? 'sit' : 'lying'; const look = Math.atan2(-(s.at.u - d.u), s.at.v - d.v); d.face += (lerp(2.6, look, s.stiff > 0 ? 1 : 0.45) - d.face) * Math.min(1, dt * 4)
    if (s.fear >= 1) { s.spooked++; s.fear = 0.45; s.stiff = 0; s.stiffIn = 2.6; s.pace = 0; s.finger = null; s.at.v = Math.max(0, s.at.v - 1.1); say(s, 'toofast', false); ev.push('bark', 'bounce') }
    if (gapTo(s) <= PEN.near + 0.02) { go(s, 'hand'); ev.push('objective') }
  } else if (s.phase === 'hand') {
    const max = s.v === 'max'; d.does = max ? 'sit' : s.held > 0.5 ? 'idle' : 'sit'; d.face += (Math.atan2(-(s.at.u - d.u), s.at.v - d.v) - d.face) * Math.min(1, dt * 5)
    // the hand is still and he comes to it; a hand that moves is a hand he leaves
    if (s.finger) s.held += dt * (max ? 1.8 : 1); else s.held = Math.max(0, s.held - dt * 0.8)
    if (s.held >= PEN.holdS) { s.trust = clamp(s.trust + 0.3); say(s, max ? 'max' : 'hello', true); ev.push('sniff', 'keep'); go(s, 'brush') } else if (Math.floor(s.held / 0.8) > Math.floor((s.held - dt) / 0.8) && s.finger) ev.push('sniff')
  } else if (s.phase === 'brush') {
    if (s.glide > 0) { s.glide = Math.max(0, s.glide - dt / 0.42); s.brush = {u: PEN.zones[s.zone]! + 0.36 * (s.glide - 0.5), y: 0.66, v: d.v} }
    d.does = 'idle'; d.face = lerp(d.face, -Math.PI / 2, Math.min(1, dt * 4)); if (s.clean >= 1) { say(s, 'shines', true); ev.push('keep', 'bark'); go(s, 'out') }
    if (s.phaseT > 32) go(s, 'out')
  } else if (s.phase === 'out') {
    if (s.lead < 1) { s.lead = Math.min(1, s.lead + dt * 1.6); if (s.lead >= 1) ev.push('coins') }
    s.pace *= Math.exp(-dt * 2.2); const v = Math.min(2.2, s.pace), walk = v > 0.08; if (s.at.v > PEN.outV) s.at.v -= v * dt; s.at.u += (0.42 - s.at.u) * Math.min(1, dt * 2)
    const tv = s.at.v - 0.18, tu = s.at.u - 0.72, du = tu - d.u, dv = tv - d.v, g = Math.hypot(du, dv), w = Math.min(g, 2.6 * dt); if (g > 0.04) { d.u += (du / g) * w; d.v += (dv / g) * w; d.speed = w / Math.max(1e-4, dt) } d.face += (Math.atan2(Math.sin(Math.PI - d.face), Math.cos(Math.PI - d.face))) * Math.min(1, dt * 5); d.does = walk || d.speed > 0.5 ? (d.speed > 1.4 ? 'trot' : 'walk') : 'idle'
    if (s.at.v <= PEN.outV || s.phaseT > 14) { go(s, 'end'); say(s, 'walk', true); ev.push('door', 'clap'); burst(s, 'confetti', {u: 0, y: 1.4, v: s.at.v}, 14) }
  } else { d.does = 'sit'; if (s.phaseT > 2.1) { s.done = true; ev.push('objective') } }
  if (s.t >= s.limit && s.phase !== 'end') { go(s, 'end'); ev.push('objective') }
  return ev
}
/** one length of the brush along him: `len` metres toward the tail (minus: against the coat), and how fast */
export function brushed(s: PawS, u: number, len: number, speed: number): ActCue[] {
  const B = PEN.brush
  if (len < -0.09 || speed > B.fast) { s.rough++; s.fear = clamp(s.fear + 0.2); s.trust = clamp(s.trust - 0.06); say(s, len < 0 ? 'against' : 'rough', false); return ['bounce'] }
  if (len < 0.1) return []
  const good = Math.abs(u - PEN.zones[s.zone]!) < 0.17; s.fear = Math.max(0, s.fear - 0.06); s.hair = 1
  s.clean = clamp(s.clean + len * (good ? 0.3 : 0.12)); s.zoneK += len * (good ? 1 : 0.2); burst(s, 'dust', {u: u - len / 2, y: 0.6, v: s.dog.v}, 6)
  if (s.zoneK > 1.05) { s.zoneK = 0; s.zone = (s.zone + 1) % PEN.zones.length; s.trust = clamp(s.trust + 0.12); return ['brush', 'sniff'] }
  return ['brush']
}
export function pawInput(s: PawS, touch: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aim: L3 | null}): ActCue[] {
  // (the finger lands in the yard; the brush lives on him, wherever he is standing)
  const i = {...touch, aim: touch.aim ? {u: clamp(touch.aim.u - s.dog.u, -0.6, 0.55), y: clamp(touch.aim.y, PEN.brush.y0, PEN.brush.y1 + 0.06), v: s.dog.v} : null}
  if (s.done || s.phase === 'end') return []
  if (i.k === 'down') { s.finger = {...i.p, at: i.t, x0: i.p.x, y0: i.p.y}; if (s.phase === 'brush' && i.aim) { s.stroke = {p: {...i.aim}, at: i.t, len: 0}; s.brush = {...i.aim} } return [] }
  const f = s.finger; if (!f) return []
  const ms = Math.max(8, i.t - f.at), dy = f.y - i.p.y
  if (i.k === 'up') { s.finger = null; const k = s.stroke; s.stroke = null; return s.phase === 'brush' && k ? brushed(s, k.p.u, k.p.u - s.brush.u, Math.abs(k.p.u - s.brush.u) / Math.max(0.05, (i.t - k.at) / 1000)) : [] }
  if (s.phase === 'near') { const v = (Math.max(0, dy) * PEN.creep) / (ms / 1000); s.pace += (v - s.pace) * Math.min(1, ms / 90) }
  else if (s.phase === 'hand') { if (Math.hypot(i.p.x - f.x0, i.p.y - f.y0) > PEN.still * 2.2) { s.held = Math.max(0, s.held - 0.5); f.x0 = i.p.x; f.y0 = i.p.y; f.at = i.t; f.x = i.p.x; f.y = i.p.y; if (s.v === 'first') { s.fear = clamp(s.fear + 0.08); say(s, 'still', false); return ['bounce'] } } }
  else if (s.phase === 'brush') { if (i.aim) s.brush = {...i.aim}
    // a stroke that has gone the length of him is a stroke, whether or not the finger is lifted
    const k = s.stroke; if (k && k.p.u - s.brush.u > 0.3) { const len = k.p.u - s.brush.u, sp = len / Math.max(0.05, (i.t - k.at) / 1000), u = k.p.u; s.stroke = null; return brushed(s, u - 0.1, len, sp) } }
  else if (s.phase === 'out') s.pace += ((Math.abs(dy) * 4.2) / (ms / 1000) - s.pace) * Math.min(1, ms / 110)
  f.x = i.p.x; f.y = i.p.y; f.at = i.t; return []
}
/** the tap way: one slow step (and none while he is stiff), the hand held out, one length of the brush, a few steps out */
export function pawTap(s: PawS): ActCue[] {
  if (s.done || s.phase === 'end') return []
  s.assist = true
  if (s.phase === 'near') { if (s.stiff > 0) { s.fear = clamp(s.fear + 0.22); return ['tick'] } s.pace = 0.6; s.at.v += 0.2; return ['step'] }
  if (s.phase === 'hand') { s.held += 0.85; return ['sniff'] }
  if (s.phase === 'brush') { s.glide = 1; return brushed(s, PEN.zones[s.zone]!, 0.3, 0.8) }
  s.pace = 1.6; return ['step']
}
export const pawStars = (s: PawS): Stars => capped(s, (s.phase !== 'end' && !s.done ? 0 : s.clean >= 1 && s.spooked === 0 && s.rough < 3 ? 3 : s.clean >= 0.7 && s.spooked < 3 ? 2 : s.clean > 0.2 || s.trust > 0.3 ? 1 : 0) as Stars)

export const PAW_DEF: Act3dDef<PawS> = {
  kind: 'paw', start: o => pawStart(o), step: pawStep, input: pawInput, tap: pawTap, stars: pawStars,
  result: s => resultOf(pawStars(s), {'shelter:trust': Math.round(s.trust * 100), ...(pawStars(s) ? (s.v === 'max' ? {'shelter:max': true} : {'crew:day:care': true}) : {}), 'crew:shelter:gentle': s.spooked === 0}),
  words: s => ({goal: `story.act3d.paw.goal.${s.phase === 'near' ? (s.v === 'max' ? 'max' : body(s) === 'stiff' ? 'stop' : 'near') : s.phase}`, hint: 'story.act3d.paw.hint'}),
  say: s => (s.t < 3 ? {key: `story.act3d.paw.say.${s.v}`, who: 'neighbour'} : s.phase === 'end' ? {key: `story.act3d.paw.say.end.${s.v}`, who: 'hero'} : null),
  meter: s => clamp(s.phase === 'near' ? (0.35 * (s.at.v / (PEN.dogV - PEN.near))) : s.phase === 'hand' ? 0.35 + 0.15 * (s.held / PEN.holdS) : s.phase === 'brush' ? 0.5 + 0.35 * s.clean : s.phase === 'out' ? 0.85 + 0.15 * clamp(1 - (s.at.v - PEN.outV) / 3.6) : 1),
  plane: s => (s.phase === 'brush' ? {n: {u: 0, y: 0, v: 1}, d: s.dog.v} : null), score: () => 0, clock: s => (s.v === 'max' ? 17 * 60 + 20 : 9 * 60 + 10),
  scene: s => ({k: 'paw', v: s.v, phase: s.phase, dog: {...s.dog}, body: body(s), fear: s.fear, trust: s.trust, held: clamp(s.held / PEN.holdS), clean: s.clean, zone: s.phase === 'brush' ? {u: s.dog.u + PEN.zones[s.zone]!, y: 0.5} : null, brush: s.phase === 'brush' ? {...s.brush, u: s.dog.u + s.brush.u} : null, hair: s.hair, lead: s.phase === 'out' || s.phase === 'end' ? s.lead : 0}),
  hero: s => { const b = s.phase === 'brush', out = s.phase === 'out' || s.phase === 'end', d = s.dog, hand = s.phase === 'hand', f = Math.atan2(-(d.u - s.at.u), d.v - s.at.v), k = clamp(s.held / PEN.holdS)
    return b ? {at: {u: d.u + 0.06, y: 0, v: d.v + 0.52}, face: Math.PI, pose: {speed: 0, crouch: 1, knees: true, lookDown: 0.45, mood: s.clean > 0.4 ? 'laugh' : 'smile', grip: 0.9, reachR: {u: d.u + Math.min(0.34, s.brush.u), y: PEN.back + 0.06, v: d.v + 0.04}, /* the other hand lies open on his shoulders */ reachL: {u: d.u + (s.brush.u > 0.08 ? -0.2 : 0.2), y: PEN.back + 0.02, v: d.v + 0.1}, flat: 'l'}}
      : out ? {at: {u: s.at.u, y: 0, v: s.at.v}, face: Math.PI, pose: {speed: Math.min(1.7, s.pace) > 0.1 ? Math.max(0.9, Math.min(1.7, s.pace)) : 0, mood: 'smile', grip: 0.9, reachR: {u: s.at.u - 0.3, y: 0.82, v: s.at.v - 0.12}}}
      // side on, low, his eyes somewhere else while the dog makes up his mind
      : {at: {u: s.at.u, y: 0, v: s.at.v}, face: s.phase === 'near' && s.pace < 0.08 && s.t > 0.6 ? f + 0.75 : f + 0.22, pose: {speed: s.pace > 0.1 ? Math.min(1, s.pace) : 0, crouch: hand ? 1 : s.pace > 0.1 ? 0.35 : 0.8, knees: hand, lookDown: 0.4, mood: 'warm', ...(hand ? {reachR: {u: lerp(s.at.u, d.u, 0.52), y: 0.42 + 0.04 * k, v: lerp(s.at.v, d.v, 0.52)}} : {})}} },
  cast: () => [],
  cam: (s, aspect) => { const tall = aspect < 1, d = s.dog
    if (s.phase === 'brush') return {at: {u: d.u + 0.12, y: 1.2, v: d.v - (tall ? 2.55 : 1.8)}, look: {u: d.u + 0.02, y: 0.64, v: d.v + 0.2}, fov: tall ? 50 : 40, rate: 3}
    if (s.phase === 'hand') return {at: {u: Math.min(2.15, (s.at.u + d.u) / 2 + 2.25), y: 1.05, v: (s.at.v + d.v) / 2 - 0.25}, look: {u: (s.at.u + d.u) / 2, y: 0.55, v: (s.at.v + d.v) / 2}, fov: tall ? 58 : 42, rate: 3}
    if (s.phase === 'end') return {at: {u: 0.1, y: 1.15, v: Math.min(s.at.v, 2.4) - (tall ? 4.1 : 3.3)}, look: {u: 0.02, y: tall ? 0.55 : 0.8, v: s.at.v}, fov: tall ? 52 : 40, rate: 3} // (whole, over the card)
    if (s.phase === 'out') return {at: {u: 0.1, y: 0.95, v: Math.min(s.at.v, 2.4) - 2.9}, look: {u: 0.02, y: 0.78, v: s.at.v}, fov: tall ? 52 : 40, rate: 3}
    // (from the side: the two of them are always in one picture, whatever his height)
    const near = clamp(s.at.v / (PEN.dogV - PEN.near))
    return {at: {u: Math.min(2.1, s.at.u + 1.1 + 0.9 * near), y: 1.62 - 0.3 * near, v: s.at.v - 2.35 + 1.3 * near}, look: {u: lerp(s.at.u, d.u, 0.5) - (tall ? 0.42 - 0.18 * near : 0.1), y: 0.6, v: lerp(s.at.v, d.v, 0.62)}, fov: tall ? 60 : 44, rate: 3} },
}
