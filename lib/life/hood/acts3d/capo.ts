/**
 * LIFE · the acts in the street — THE ONE WITH HIS BACK TO THE PITCH (capo-lead; wave 3). The megaphone is his. He stands on
 * the box at the front of the end and faces them: he will not see the match, only their faces. Three blocks, and a song that
 * dies in one while he looks at another. TURN to the one that is going (a finger across the glass, or his own ear: it fades
 * on its own side), HOLD the megaphone to call, and LET GO on the drum: they answer him. A call that lands on the drum lifts
 * the whole block; one off it only wakes a few. Then there is a goal behind his back. He learns it from them.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type Stars} from './types'

export const CAPO_LEAD = 'capo-lead' as unknown as ActId
/** `beat`: the drum, slower first; `window`: how near it a call lands (s); `min`: a breath is needed; `turn`: glass to radians; `goal`: when it happens behind him; `last`: the last song, all three together */
export const CAPO = {limitS: 52, beat: [1.02, 0.86] as const, window: 0.2, min: 0.38, turn: 2.5, wide: 0.72, goalT: 25, goalS: 5.5, lastS: 9, fall: [0.045, 0.085] as const, answer: 0.42, weak: 0.12, spill: 0.12} as const
/** where the three of them are, as he looks (his own angle; + is to his left, the act's −u) */
export const FACES = [0.72, 0, -0.72] as const
export type Block3 = 0 | 1 | 2
export type CapoS = Act3dState & {kind: 'capo'; look: number; to: number; drag: {x: number; from: number; at: number; moved: boolean} | null; /** the megaphone is up since … */ callT: number | null; beat: number; beats: number
  voice: [number, number, number]; answer: {block: Block3; at: number; good: boolean} | null; fair: number; loud: number; landed: number; off: number; streak: number; goal: number | null; call: ActCall | null; tiredOf: Block3; next: () => number}

export function capoStart(o: {act: CapoS['act']; seed: number; level: number}): CapoS {
  const next = seeded(o.seed)
  return {act: o.act, kind: 'capo', t: 0, done: false, lv: o.level, limit: CAPO.limitS, assist: false, fx: [], seed: o.seed, look: 0, to: 0, drag: null, callT: null, beat: 0, beats: 0, voice: [0.62, 0.55, 0.62], answer: null, fair: 0, loud: 0, landed: 0, off: 0, streak: 0, goal: null, call: null, tiredOf: next() > 0.5 ? 0 : 2, next}
}
export const beatS = (s: Pick<CapoS, 't' | 'lv'>): number => (CAPO.beat[0] + (CAPO.beat[1] - CAPO.beat[0]) * clamp(s.t / CAPO.limitS)) * (1 - 0.05 * s.lv)
/** the block in front of him, or null while he looks between two */
export const facing = (s: Pick<CapoS, 'look'>): Block3 => { let b: Block3 = 1, d = 9; FACES.forEach((f, i) => { const q = Math.abs(f - s.look); if (q < d) { d = q; b = i as Block3 } }); return b }
export const weakest = (s: Pick<CapoS, 'voice'>): Block3 => s.voice.indexOf(Math.min(...s.voice)) as Block3
/** how loud the end is */
export const loudness = (s: Pick<CapoS, 'voice'>): number => (s.voice[0] + s.voice[1] + s.voice[2]) / 3
/** seconds from the nearest drum */
export const offDrum = (s: Pick<CapoS, 'beat' | 't' | 'lv'>): number => Math.min(s.beat, 1 - s.beat) * beatS(s)
export const lastSong = (s: Pick<CapoS, 't' | 'limit'>): boolean => s.limit - s.t <= CAPO.lastS

export function capoStep(s: CapoS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.look += (s.to - s.look) * Math.min(1, dt * 10)
  const was = s.beat; s.beat = (s.beat + dt / beatS(s)) % 1; if (s.beat < was) { s.beats++; ev.push('drum'); if (s.beats % 7 === 0) s.tiredOf = Math.floor(s.next() * 3) as Block3 }
  // a goal, behind him: they all go up at once, and for a moment nobody needs him
  if (s.goal === null && s.t > CAPO.goalT) { s.goal = s.t; s.callT = null; ev.push('crowd-roar'); s.call = {key: 'story.act3d.call.goalback', at: s.t, good: true}; for (const u of [-3.6, 0, 3.6]) burst(s, 'confetti', {u, y: 4.6, v: 8}, 18) }
  const party = s.goal !== null && s.t - s.goal < CAPO.goalS
  const fall = (CAPO.fall[0] + (CAPO.fall[1] - CAPO.fall[0]) * clamp(s.t / CAPO.limitS)) * (1 + 0.15 * s.lv)
  for (const b of [0, 1, 2] as const) s.voice[b] = party ? Math.min(1, s.voice[b] + dt * 2.4) : Math.max(0.04, s.voice[b] - fall * (s.tiredOf === b ? 1.9 : 1) * (s.answer?.block === b && s.t - s.answer.at < 1 ? 0 : 1) * dt)
  // after the party they have all sat down to breathe: the hardest minute of it
  if (s.goal !== null && !party && was > s.beat && s.t - s.goal < CAPO.goalS + 1.1) for (const b of [0, 1, 2] as const) s.voice[b] = Math.min(s.voice[b], 0.46 - 0.08 * b)
  s.fair += dt; s.loud += loudness(s) * dt
  if (s.callT !== null && s.t - s.callT > 1.9) { s.callT = null; s.off++; s.streak = 0; ev.push('bounce') }
  if (s.t >= s.limit) { s.done = true; const l = loudness(s); ev.push(l > 0.6 ? 'crowd-roar' : 'crowd-murmur', 'objective'); if (l > 0.6) for (const u of [-3.4, 0, 3.4]) burst(s, 'confetti', {u, y: 4.8, v: 8}, 22) }
  return ev
}
/** the call ends: on the drum, the block answers him; off it, a few do */
export function release(s: CapoS, window: number = CAPO.window - 0.02 * s.lv): ActCue[] {
  if (s.done || s.callT === null) return []
  const long = s.t - s.callT, b = facing(s); s.callT = null
  if (long < 0.12) return []
  const good = long >= CAPO.min && offDrum(s) <= window
  s.answer = {block: b, at: s.t, good}
  s.voice[b] = Math.min(1, s.voice[b] + (good ? CAPO.answer + 0.04 * Math.min(3, s.streak) : CAPO.weak))
  if (good) { for (const o of [0, 1, 2] as const) if (Math.abs(o - b) === 1) s.voice[o] = Math.min(1, s.voice[o] + CAPO.spill); s.landed++; s.streak++; return s.streak >= 3 ? ['crowd-roar'] : ['clap'] }
  s.off++; s.streak = 0; return ['crowd-murmur']
}
export function capoInput(s: CapoS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number}): ActCue[] {
  if (s.done) return []
  if (i.k === 'down') { s.drag = {x: i.p.x, from: s.to, at: s.t, moved: false}; s.callT = s.t; return ['tick'] }
  if (!s.drag) return []
  // across the glass he turns, and a turning head does not call; the thumb that stays put is on the megaphone
  const dx = i.p.x - s.drag.x; if (!s.drag.moved && Math.abs(dx) > 0.07) { s.drag.moved = true; s.callT = null }
  if (s.drag.moved) s.to = clamp(s.drag.from + dx * CAPO.turn, -CAPO.wide - 0.12, CAPO.wide + 0.12)
  if (i.k === 'up') { const m = s.drag.moved; s.drag = null; if (m) { s.to = FACES[facing({look: s.to})]; return ['tick'] } return release(s) }
  return []
}
export const turnTo = (s: CapoS, d: 1 | -1): ActCue[] => { if (s.done) return []; const b = clamp(facing({look: s.to}) + d, 0, 2); s.to = FACES[b as Block3]; s.callT = null; return ['tick'] }
export const lift = (s: CapoS, on: boolean): ActCue[] => { if (s.done) return []; if (on) { s.callT = s.t; return ['tick'] } return release(s) }
/** the tap way: he turns to the weakest and calls it (most of a beat counts) */
export function capoTap(s: CapoS): ActCue[] { if (s.done) return []; s.assist = true; const b = weakest(s); s.to = s.look = FACES[b]; s.callT = s.t - CAPO.min; return release(s, 0.34) }
export const capoStars = (s: CapoS): Stars => { const l = s.fair ? s.loud / s.fair : 0; return capped(s, (l >= 0.62 && loudness(s) >= 0.55 ? 3 : l >= 0.5 ? 2 : l >= 0.36 ? 1 : 0) as Stars) }

export const CAPO_DEF: Act3dDef<CapoS> = {
  kind: 'capo', start: o => capoStart(o), step: capoStep, input: capoInput, tap: capoTap, stars: capoStars,
  result: s => { const st = capoStars(s); return resultOf(st, {'script:F09:echo': st, 'crew:capo:landed': s.landed}) },
  words: s => ({goal: `story.act3d.capo.goal.${s.done ? 'done' : s.goal !== null && s.t - s.goal < CAPO.goalS ? 'goal' : lastSong(s) ? 'last' : facing(s) !== weakest(s) && s.voice[weakest(s)] < 0.4 ? 'turn' : 'call'}`, hint: 'story.act3d.capo.hint'}),
  say: s => (s.t < 3.2 ? {key: 'story.act3d.capo.say.start', who: 'mate'} : s.goal !== null && s.t - s.goal > 1.3 && s.t - s.goal < 4.6 ? {key: 'story.act3d.capo.say.goal', who: 'mate'} : null),
  meter: loudness, plane: () => null, score: s => s.streak,
  scene: s => ({k: 'capo', lift: [...s.voice], roar: clamp(loudness(s) + (s.goal !== null && s.t - s.goal < CAPO.goalS ? 0.4 : 0)), look: s.look, face: facing(s), beat: s.beat, near: clamp(1 - offDrum(s) / 0.45), window: CAPO.window / beatS(s), call: s.callT === null ? 0 : clamp((s.t - s.callT) / CAPO.min), answer: s.answer && s.t - s.answer.at < 0.9 ? {block: s.answer.block, k: (s.t - s.answer.at) / 0.9, good: s.answer.good} : null}),
  hero: s => { const up = s.callT !== null, a = s.look, c = Math.cos(a), q = Math.sin(a), at = (r: number, f: number) => ({u: r * c - f * q, v: r * q + f * c})
    const R = up ? at(0.05, 0.34) : at(0.3, 0.3), L = up ? at(-0.2, 0.3) : at(-0.42, 0.34), party = s.goal !== null && s.t - s.goal < CAPO.goalS
    return {at: {u: 0, y: 0.45, v: 0.4}, face: a, pose: {speed: 0, celebrate: s.done && capoStars(s) >= 2, mood: party ? 'surprised' : loudness(s) > 0.6 ? 'laugh' : 'neutral', joy: loudness(s), effort: up ? 0.8 : 0.2, grip: 1, ...(s.done ? {} : {reachR: {u: R.u, y: 0.45 + (up ? 1.5 : 1.12), v: 0.4 + R.v}, reachL: {u: L.u, y: 0.45 + (up ? 1.62 : 1.0 + 0.25 * (1 - Math.min(1, s.beat * 3))), v: 0.4 + L.v}})}} },
  cast: s => { const hit = Math.max(0, 1 - Math.min(s.beat, 1 - s.beat) / 0.16); return [{who: 'mate', at: {u: 1.5, y: 0, v: 1.2}, face: -0.05, pose: {speed: 0, effort: hit, joy: loudness(s), mood: 'smile', grip: 1, reachR: {u: 1.66, y: 1.0 + 0.4 * (1 - hit), v: 1.6}, reachL: {u: 1.34, y: 1.3, v: 1.6}}}] },
  // behind his shoulder, and it turns with his head
  cam: (s, aspect) => { const a = s.look, tall = aspect < 1, r = tall ? 3.9 : 3.5, off = tall ? 0.55 : 0.9, c = Math.cos(a), q = Math.sin(a)
    return {at: {u: q * r + off * c, y: tall ? 2.75 : 2.6, v: 0.4 - c * r + off * q}, look: {u: -q * 9, y: tall ? 2.9 : 3.0, v: 0.4 + c * 9}, fov: (tall ? 60 : 48) + 4 * loudness(s), rate: 9} },
}
