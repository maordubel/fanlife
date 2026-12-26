/**
 * LIFE · the acts in the street — DRIVING HIS FATHER (drive-dad; mini-games wave 6): thirty six, his father's last away, and
 * the seat beside the driver is the old man's. The thumb is a FOOT: push it up a little and the car goes, draw it back and
 * it slows, and everything is in the little. There is a glass of tea between the two of them. When the car rides soft the
 * tea is still and he talks; when it is jerked the tea goes over and the story stops in the middle, and he does not start
 * that one again. On the way there is a station he asks for. Stop there, and he tells the one he never told. Drive on, and
 * they are in their places before the teams come out. Nobody says which is right.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const DRIVE_DAD = 'drive-dad' as unknown as ActId
/** metres a second, metres; the glass; when a glass goes over; how long he takes to tell one */
export const RIDE = {vMax: 21, cruise: 13, gas: 4.6, brake: 9.5, drag: 0.16, spill: 1, calm: 0.62, tell: 6.4, way: 660, station: 392, bay: 5, stay: 3.4, limitS: 86, onTimeS: 66, pull: 0.2} as const
export type Bend = {k: 'light' | 'hump' | 'lorry'; at: number; /** a light: when it turned, how long it stays */ red: number; for: number; done: boolean}
export type RideS = Act3dState & {kind: 'ride'; phase: 'drive' | 'stop' | 'end'; phaseT: number; x: number; v: number; a: number; foot: number; touch: {y: number; from: number} | null; tea: number; teaV: number; full: number; spills: number; road: Bend[]; lorry: {x: number; v: number; brake: number} | null; tale: {n: number; got: number} | null; heard: number[]; cut: number[]; quiet: number; asked: boolean; station: 'ahead' | 'stopped' | 'passed'; horn: number; ran: number; lampT: number; call: ActCall | null; hush: number; next: () => number}

export function rideStart(o: {act: RideS['act']; seed: number; level: number}): RideS {
  const next = seeded(o.seed), j = () => (next() - 0.5) * 14
  return {act: o.act, kind: 'ride', t: 0, done: false, lv: o.level, limit: RIDE.limitS, assist: false, fx: [], seed: o.seed, phase: 'drive', phaseT: 0, x: 0, v: 0, a: 0, foot: 0, touch: null, tea: 0, teaV: 0, full: 1, spills: 0,
    road: [{k: 'light', at: 120 + j(), red: 0, for: 2.6, done: false}, {k: 'hump', at: 208 + j(), red: 0, for: 0, done: false}, {k: 'lorry', at: 262 + j(), red: 0, for: 0, done: false}, {k: 'light', at: 474 + j(), red: 0, for: 3, done: false}, {k: 'hump', at: 548 + j(), red: 0, for: 0, done: false}],
    lorry: null, tale: null, heard: [], cut: [], quiet: 1.4, asked: false, station: 'ahead', horn: 0, ran: 0, lampT: 0, call: null, hush: 0, next}
}
const say = (s: RideS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
/** the next thing on the road that asks for a foot off, and how far it is */
export const ahead = (s: RideS): {k: Bend['k'] | 'station'; d: number; red: boolean} | null => {
  const list: {k: Bend['k'] | 'station'; d: number; red: boolean}[] = s.road.filter(b => !b.done && b.k !== 'lorry' && b.at > s.x - 1).map(b => ({k: b.k, d: b.at - s.x, red: b.k === 'light' && b.red > 0 && s.t - b.red < b.for + (s.v > 0.4 ? 1.5 : 0)}))
  if (s.lorry) list.push({k: 'lorry', d: s.lorry.x - s.x, red: s.lorry.brake > 0.2}); if (s.station === 'ahead') list.push({k: 'station', d: RIDE.station - s.x, red: false})
  return list.sort((a, b) => a.d - b.d)[0] ?? null
}
const LAST = 4, STATION = 3
/** which story he is on: the station's own only there, the last one only on the last stretch */
const nextTale = (s: RideS): number | null => { const used = [...s.heard, ...s.cut]; if (s.phase === 'stop') return used.includes(STATION) ? null : STATION; if (s.x > RIDE.station + 40 && !used.includes(LAST) && used.filter(n => n < 3).length >= 3) return LAST; return [0, 1, 2].find(n => !used.includes(n)) ?? (s.x > RIDE.station + 40 && !used.includes(LAST) ? LAST : null) }

export function rideStep(s: RideS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.phaseT += dt; s.hush = Math.max(0, s.hush - dt)
  if (s.phase === 'end') { s.v += (0 - s.v) * Math.min(1, dt * 1.6); s.x += s.v * dt; if (s.phaseT > 3.2) { s.done = true; ev.push('objective') } return ev }
  // the foot: what the thumb asks for, and what a car makes of it
  const was = s.a, want = s.phase === 'stop' ? -1 : s.foot, push = want > 0 ? RIDE.gas * want * (1 - s.v / (RIDE.vMax + 1)) : RIDE.brake * want * (s.v > 0.05 ? 1 : 0); s.a += (push - RIDE.drag * s.v * (want > 0.05 ? 0.35 : 1) - s.a) * Math.min(1, dt * 9)
  s.v = clamp(s.v + s.a * dt, 0, RIDE.vMax); if (s.v === 0 && s.a < 0) s.a = 0; s.x += s.v * dt
  // the tea: it wants to stay where it was
  let kick = 0
  for (const b of s.road) { if (b.done) continue; const d = b.at - s.x
    if (b.k === 'light') { if (!b.red && d < 46 + 6 * s.lv) { b.red = s.t; ev.push('tick') } if (b.red && s.t - b.red > b.for && s.v < 0.5 && d > 0) { b.done = true; say(s, 'ride.green', true); ev.push('step') } else if (b.red && s.t - b.red > b.for + 3.5) b.done = true; if (d <= 0 && !b.done) { b.done = true; if (s.t - b.red < b.for + 1.5) { s.ran++; say(s, 'ranred', false); ev.push('horn'); kick = 4 } } }
    if (b.k === 'hump' && d <= 0) { b.done = true; kick = s.v > 7 ? (s.v - 5) * 0.55 : 0.6; ev.push('bounce'); if (s.v <= 7) say(s, 'softhump', true) }
    if (b.k === 'lorry' && d <= 60) { b.done = true; s.lorry = {x: s.x + 42, v: Math.max(9, s.v), brake: 0}; ev.push('horn') } }
  // a lorry with melons that has its own ideas, and turns off in the end
  if (s.lorry) { const L = s.lorry, k = s.x - (RIDE.station - 130), slow = Math.sin(s.t * 0.9) > 0.35; L.brake += ((slow ? 1 : 0) - L.brake) * Math.min(1, dt * 5); L.v += ((slow ? 5.5 : 12) - L.v) * Math.min(1, dt * 1.1); L.x += L.v * dt; const gap = L.x - s.x; if (gap < 5.5) { s.x = L.x - 5.5; if (s.v > L.v + 1.5) { kick = 5; say(s, 'close', false); ev.push('horn') } s.v = Math.min(s.v, L.v) } if (k > 78 || L.x > RIDE.station - 26) { s.lorry = null; ev.push('horn') } }
  s.teaV += (-(s.a - was) / Math.max(1e-3, dt) * 0.1 - s.a * 2.2 + kick * (s.next() < 0.5 ? -9 : 9) - s.tea * 30 - s.teaV * 3.1) * dt; s.tea = clamp(s.tea + s.teaV * dt * 3.2, -1.3, 1.3)
  if (Math.abs(s.tea) >= RIDE.spill && s.hush <= 0) { s.spills++; s.full = Math.max(0.35, s.full - 0.13); s.hush = 2.6; s.tea *= 0.6; s.teaV = 0; ev.push('bounce'); if (s.tale) { s.cut.push(s.tale.n); s.tale = null; s.quiet = 3.2; say(s, 'ride.cut', false); ev.push('crowd-groan') } else say(s, 'tea', false) }
  // when it is quiet he talks; one story at a time, to the end or not at all
  if (s.phase === 'stop' || s.v > 4) { if (s.tale) { if (Math.abs(s.tea) < RIDE.calm) s.tale.got += dt; if (s.tale.got >= RIDE.tell) { s.heard.push(s.tale.n); s.tale = null; s.quiet = 1.5; say(s, 'told', true); ev.push('keep') } } else { s.quiet -= dt; const n = s.quiet <= 0 && s.hush <= 0 ? nextTale(s) : null; if (n !== null) { s.tale = {n, got: 0}; ev.push('page') } } }
  // the station he asks for
  if (s.station === 'ahead') { const d = RIDE.station - s.x; if (!s.asked && d < 118) { s.asked = true; ev.push('objective') } if (Math.abs(d) < RIDE.bay && s.v < 0.35 && s.phase === 'drive') { s.station = 'stopped'; s.phase = 'stop'; s.phaseT = 0; s.v = 0; s.foot = 0; s.touch = null; if (s.tale) { s.tale = null } s.quiet = 0.5; say(s, 'station', true); ev.push('door', 'objective') } else if (d < -RIDE.bay) { s.station = 'passed'; say(s, 'passedit', false); ev.push('tick') } }
  if (s.phase === 'stop' && s.phaseT > RIDE.stay && !s.tale && s.heard.includes(STATION)) { s.phase = 'drive'; s.phaseT = 0; ev.push('door') }
  // whoever crawls is told so
  const x = ahead(s); if (s.phase === 'drive' && s.v < 3.5 && s.t > 5 && !(x && x.d < 26)) { s.horn += dt; if (s.horn > 3) { s.horn = 0; say(s, 'honk', false); ev.push('horn') } } else s.horn = 0
  if (s.x >= RIDE.way || s.t >= s.limit) { s.phase = 'end'; s.phaseT = 0; s.tale = null; const on = s.t <= RIDE.onTimeS && s.x >= RIDE.way; say(s, on ? 'ontime' : 'ride.late', on); ev.push('objective', 'crowd-murmur') }
  return ev
}
export function rideInput(s: RideS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}}): ActCue[] {
  if (s.done || s.phase !== 'drive') return []
  // off the glass: he rolls. The foot starts where the thumb lands
  if (i.k === 'up') { s.touch = null; s.foot = 0; return [] }
  if (i.k === 'down') { s.touch = {y: i.p.y, from: 0}; return ['tick'] }
  if (s.touch) s.foot = clamp((s.touch.y - i.p.y) / RIDE.pull, -1, 1)
  return []
}
/** what a soft foot would do now (the tap way, the tests) */
export function softFoot(s: RideS): number {
  const x = ahead(s); let v: number = RIDE.cruise, d = 999
  if (x) { d = x.d; if (x.k === 'light' && (x.red || d < 70)) v = x.red ? Math.sqrt(Math.max(0, 2 * 2.3 * (d - 4))) : 11; else if (x.k === 'hump') v = Math.min(v, Math.sqrt(38 + Math.max(0, d) * 4)); else if (x.k === 'lorry') v = clamp((d - 11) * 0.8, 0, RIDE.cruise); else if (x.k === 'station') v = Math.min(v, Math.sqrt(Math.max(0, 2 * 2.1 * (d - 0.5)))) }
  return clamp((v - s.v) * 0.32, x && d < 9 && v < 1 ? -0.5 : -0.42, 0.55)
}
export function rideTap(s: RideS): ActCue[] { if (s.done || s.phase !== 'drive') return []; s.assist = true; s.foot = softFoot(s); return ['step'] }
export const rideFoot = (s: RideS, foot: number): ActCue[] => { s.foot = foot; return foot ? ['tick'] : [] }
export const rideStars = (s: RideS): Stars => capped(s, (s.phase !== 'end' && !s.done ? 0 : s.heard.length >= 4 ? 3 : s.heard.length >= 2 ? 2 : s.heard.length ? 1 : 0) as Stars)

const LEFT = -0.4
export const RIDE_DEF: Act3dDef<RideS> = {
  kind: 'ride', start: o => rideStart(o), step: (s, dt) => { if (s.assist && s.phase === 'drive') s.foot += (softFoot(s) - s.foot) * Math.min(1, dt * 5); return rideStep(s, dt) }, input: rideInput, tap: rideTap, stars: rideStars,
  result: s => resultOf(rideStars(s), {'act:ride:tales': s.heard.length, 'act:ride:tea': Math.round(s.full * 100), ...(s.station === 'stopped' ? {'ride:station': true} : {'ride:drove-on': true}), ...(s.t <= RIDE.onTimeS ? {'ride:on-time': true} : {}), ...Object.fromEntries(s.heard.map(n => [`ride:tale:${n + 1}`, true]))}),
  words: s => { const x = ahead(s); return {goal: `story.act3d.ride.goal.${s.phase === 'end' ? 'done' : s.phase === 'stop' ? 'stop' : s.asked && s.station === 'ahead' ? 'station' : x?.red ? 'brake' : x?.k === 'hump' && x.d < 40 ? 'hump' : !s.foot && s.v < 2 ? 'go' : 'soft'}`, hint: 'story.act3d.ride.hint'} },
  say: s => (s.phase === 'end' ? {key: `story.act3d.ride.say.end.${s.heard.length >= 3 ? 'much' : 'little'}`, who: 'dad'} : s.hush > 1 ? {key: `story.act3d.ride.say.${s.spills > 1 ? 'spill.again' : 'spill'}`, who: 'dad'} : s.asked && s.station === 'ahead' && RIDE.station - s.x > 70 ? {key: 'story.act3d.ride.say.station', who: 'dad'} : s.tale ? {key: `story.act3d.ride.tale.${s.tale.n + 1}.${s.tale.got < RIDE.tell * 0.5 ? 'a' : 'b'}`, who: 'dad'} : s.t < 3 ? {key: 'story.act3d.ride.say.first', who: 'dad'} : null),
  meter: s => clamp(s.x / RIDE.way), plane: () => null, score: s => s.heard.length, clock: () => 16 * 60 + 50,
  scene: s => ({k: 'ride', phase: s.phase, x: s.x, v: s.v, a: s.a, foot: s.foot, held: !!s.touch, tea: s.tea, full: s.full, calm: Math.abs(s.tea) < RIDE.calm, road: s.road.filter(b => b.k !== 'lorry').map(b => ({k: b.k as 'light' | 'hump', d: b.at - s.x, red: b.k === 'light' && b.red > 0 && !b.done})), lorry: s.lorry ? {d: s.lorry.x - s.x, brake: s.lorry.brake} : null, station: RIDE.station - s.x, home: RIDE.way - s.x, tale: s.tale ? clamp(s.tale.got / RIDE.tell) : null}),
  hero: s => { const n = clamp(-s.a * 0.022, -0.1, 0.16), turn = 0.03 * Math.sin(s.x * 0.05), grip = (d: number): L3 => ({u: LEFT + d * 0.17, y: 0.99 + d * turn, v: 0.5}), talk = s.tale && s.tale.got > 1 && s.v < 12
    return {at: {u: LEFT, y: 0.16, v: 0}, face: s.phase === 'end' || s.phase === 'stop' ? -0.6 : talk ? -0.12 : 0, pose: {speed: 0, sit: true, lean: s.phase === 'end' ? -0.02 : 0.03 + n, grip: 0.95, mood: s.phase === 'end' ? 'smile' : s.hush > 1 ? 'worried' : s.tale ? 'smile' : 'neutral', ...(/* home: one hand is left on the wheel, and his face is up and turned to his father (it was bowed behind the rim, 26.12.2026) */ s.phase === 'end' ? {lookDown: -0.3, reachL: {u: LEFT - 0.15, y: 0.9, v: 0.42}} : {reachL: grip(-1), reachR: grip(1)})}} },
  cast: s => { const n = clamp(-s.a * 0.026, -0.12, 0.2), told = !!s.tale; return [{who: 'dad', at: {u: 0.4, y: 0.16, v: 0}, face: s.phase === 'end' ? 0.5 : told ? 0.42 : 0.08, pose: {speed: 0, sit: true, lean: 0.02 + n, mood: s.hush > 1 ? 'surprised' : told ? 'warm' : 'neutral', lookDown: told ? 0 : 0.05, ...(told && Math.floor(s.tale!.got * 0.7) % 2 ? {reachL: {u: 0.16, y: 1.12, v: 0.34}} : {})}}] },
  cam: (s, aspect) => { const tall = aspect < 1, n = lerp(0, 0.1, clamp(-s.a / 8))
    if (s.phase === 'end' || s.phase === 'stop') return {at: {u: -0.5, y: 1.86, v: tall ? 2.55 : 2.1}, look: {u: 0.02, y: tall ? 0.98 : 1.1, v: 0}, fov: tall ? 60 : 44, rate: 2}
    return {at: {u: 0.03, y: 1.95 - n * 0.4, v: -2.1 + n}, look: {u: 0.02, y: 0.98 - n, v: 1.7}, fov: tall ? 62 : 46, rate: 5} },
}
