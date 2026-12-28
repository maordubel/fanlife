/**
 * LIFE · the acts in the street — LONGER THAN YOU (`longer-than-you`, the end of the first errand of a life). The batteries
 * are in, the door is open on the street, and the scarf is his father's: it is longer than he is. So nobody ties anything.
 * Dad goes down on his knees and holds one end, and the boy turns. One finger is the boy: draw it across and he turns with
 * it, let go and he spins on, lay it down and his feet are on the floor again. The cloth between the two of them is the whole
 * board: every time round there is less of it, and the last of it wants to come in slowly.
 *
 *   wind    he turns, the scarf goes round, Dad counts
 *   face    once round, and he is before his father: who lays the cloth straight, looks at him, and lets him go again
 *   loose   he came to the end of it like a top: Dad opens his hand, and he spins himself half out of it again, laughing
 *   on      twice round, and he is standing: Dad lays the end on his chest, and the street goes up
 *
 * The cloth is laid, never pulled: it lies on his coat and on his shoulders, under the chin, with slack in it at every
 * moment, and it is the hand that gives way, not the boy (rule life-mini-games-hand). Never lost: what is left of it Dad
 * winds himself. Pure and deterministic: `rush-render/acts/wind.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {burst, capped, clamp, lerp, resultOf, type ActCall, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const WIND_ID = 'longer-than-you'
type Phase = 'wind' | 'face' | 'loose' | 'on'
const TAU = Math.PI * 2
export const WIND = {/** times round him */ turns: 2, /** the fastest he can turn, rad a second */ top: 3.9, /** how fast is still a boy who can stop (the last of the cloth) */ soft: 2.2, /** a slide across the glass is this much of him */ gain: TAU * 0.5, /** what the floor takes off him in a second */ rub: 0.85, /** a foot down */ foot: 9,
  /** they come out: what the clean one is measured by */ kickoff: 16, /** left alone this long, his father turns him by the shoulder */ helped: 5.5, /** and winds the rest himself */ limit: 40, face: 1.3, loose: 1.5, end: 4.6} as const
export type WindS = Act3dState & {kind: 'wind'; aspect: number; phase: Phase; pt: number
  /** how far he has turned from where he stood, toward his father first, and how fast */ yaw: number; om: number
  /** the finger, where it was, and when it last moved him */ hand: boolean; last: {x: number; t: number}; still: number; key: number; idle: number
  /** times he came to the end of it too fast  */ slips: number; /** times round that are his (the first ends face to face) */ n: 0 | 1; /** when he last leaned the wrong way */ wrong: number; /** when he was wound */ at: number; came: boolean; call: ActCall | null}
export type WindScene = {k: 'wind'; phase: Phase; pt: number; yaw: number; /** 0 … 1 of the way round and round */ done: number; om: number; /** the end his father holds, and how much of it he holds (0: it has slipped) */ hand: L3; held: number; /** 0 … 1 the end laid on his chest */ tuck: number; came: number; hint: number}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v})
/** how far before a stop he is told to slow down, rad */
const BRAKE = 3
const smooth = (k: number): number => { const x = clamp(k); return x * x * (3 - 2 * x) }
const mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
/** he stands on the mat, his father on his knees a cloth's length off him, a little nearer the door; REST: he faces the room, half to his father */
export const BOY = p3(0.3, 0, 0.12), REST = 0.42
const DAD = p3(-0.42, 0, -0.16), KNEE = p3(-0.27, 0.57, 0.17), /** a boy's shoulder, where his hand rests when it is on */ SHOULDER = p3(BOY.u - 0.16, 0.87, BOY.v - 0.02)
/** the little table by the wall, and the radio on it */
export const TABLE = p3(-1.12, 0.72, -0.75)
export const FULL = WIND.turns * TAU
/** where the first time round ends: face to face with his father (the rest of the way is the same turn again, and he looks at the room) */
export const FACE = TAU + 1.5
/** where he has to be on his feet next */
export const nextStop = (s: Pick<WindS, 'n'>): number => (s.n ? FULL : FACE)
export const doneOf = (s: Pick<WindS, 'yaw'>): number => clamp(s.yaw / FULL)

function start(o: {act: Act3dState['act']; seed: number; level: number; v?: string}): WindS {
  return {act: o.act, kind: 'wind', t: 0, done: false, lv: o.level, limit: WIND.limit, assist: false, fx: [], seed: o.seed, aspect: 390 / 844, phase: 'wind', pt: 0, yaw: 0, om: 0, hand: false, last: {x: 0.5, t: 0}, still: 0, key: 0, idle: 0, slips: 0, n: 0, wrong: -9, at: 0, came: false, call: null}
}
const go = (s: WindS, phase: Phase): void => { s.phase = phase; s.pt = 0 }
const call = (s: WindS, key: string, good: boolean): void => { s.call = {key: `story.act3d.call.wind.${key}`, at: s.t, good} }

function step(s: WindS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt
  if (!s.came && s.t >= WIND.kickoff) { s.came = true; ev.push('crowd-roar') }
  if (s.phase === 'on') {
    // his feet are found: he comes round to face the room, by whatever is left of the turn
    s.om = 0; s.yaw += (FULL - s.yaw) * Math.min(1, dt * 6)
    if (s.pt - dt < 1.5 && s.pt >= 1.5) { ev.push('crowd-roar', 'clap'); s.came = true; burst(s, 'confetti', p3(0, 2.1, -1.7), 14) }
    if (s.pt > WIND.end) { s.done = true; ev.push('objective') }
    return ev
  }
  if (s.phase === 'loose') {
    // the end is out of his father's hand: he goes on round by himself, and one time of it comes off him
    const k0 = smooth((s.pt - dt) / WIND.loose), k1 = smooth(s.pt / WIND.loose); s.yaw -= TAU * (k1 - k0); s.om = -TAU * (k1 - k0) / Math.max(dt, 1e-3)
    if (s.pt >= WIND.loose) { s.om = 0; s.idle = 0; go(s, 'wind') }
    return ev
  }
  if (s.phase === 'face') {
    // the first time round is his: he stands before his father, who lays the cloth straight and looks at him
    s.om = 0; s.yaw += (FACE - s.yaw) * Math.min(1, dt * 7); if (s.pt >= WIND.face) { s.n = 1; s.idle = s.assist ? WIND.helped - 1 : 0; go(s, 'wind') }
    return ev
  }
  // nobody touches it: his father has him by the shoulder and turns him, and late enough he winds the rest himself
  // (a finger that lies there, or goes the wrong way, is nobody turning; once his father has him he brings him all the way to the stop)
  const led = s.idle > WIND.helped || s.t > WIND.limit - 6
  s.idle = s.key > 0 || (!led && s.om > 0.6 && s.yaw > 0.4) ? 0 : s.idle + dt
  if (led) { s.assist = true; s.om += (Math.min(2.6, Math.max(0.8, nextStop(s) - s.yaw)) - s.om) * Math.min(1, dt * 4) }
  if (s.key) s.om += (s.key * 3.4 - s.om) * Math.min(1, dt * 3.2)
  // a finger that lies still is a foot on the floor
  if (led) s.still += dt
  else if (s.hand) { s.still += dt; if (s.still > 0.07) s.om *= Math.exp(-WIND.foot * dt) } else if (!s.key) s.om *= Math.exp(-WIND.rub * dt)
  s.om = clamp(s.om, -WIND.top, WIND.top)
  const was = s.yaw; s.yaw += s.om * dt
  // the other way it only comes off him: it holds him softly, and gives him back
  if (s.yaw < -0.3) { s.wrong = s.t; s.om += (-s.yaw - 0.3) * 60 * dt; s.om *= Math.exp(-9 * dt); s.yaw = Math.max(-0.75, s.yaw) }
  const now = Math.max(0, s.yaw), stop = nextStop(s), last = stop === FULL
  const stand = (): void => { if (last) { s.at = s.t; go(s, 'on'); call(s, '2', true); ev.push('keep') } else { go(s, 'face'); call(s, '1', true); ev.push('tick') } }
  if (now >= stop && was < stop) {
    // he comes in on his feet, or he comes in like a top and the hand gives way (it has learnt him a little, each time)
    if (s.om > WIND.soft * (1 - 0.1 * s.lv) * (1 + 0.35 * s.slips) && !s.assist) { s.slips++; s.yaw = stop; go(s, 'loose'); call(s, 'loose', false); ev.push('flick' as ActCue) }
    else { s.yaw = stop; stand() }
  }
  // near enough, and standing: it is his
  else if (now > stop - 0.5 && Math.abs(s.om) < 0.35 && !s.key && s.still + (s.hand ? 0 : 1) > 0.15) stand()
  return ev
}
function input(s: WindS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || i.k === 'up') { s.hand = false; return [] }
  // (a finger that is on the glass stays his through a word of his father's: what it does counts again the moment he may turn)
  if (i.k === 'down') { s.hand = true; s.last = {x: i.p.x, t: s.t}; s.still = 0; return s.phase === 'wind' ? ['click'] : [] }
  if (!s.hand) return []
  if (s.phase !== 'wind') { s.last = {x: i.p.x, t: s.t}; return [] }
  let dx = i.p.x - s.last.x; if (Math.abs(dx) < 0.002) return []
  // a finger on its way back for the next slide takes little of it off him, so a circle or a rub turns him as a slide does
  if (dx > 0) s.idle = 0; else { if (s.idle > WIND.helped) { s.last = {x: i.p.x, t: s.t}; return [] } dx *= 0.2 }
  const grip = dx < 0 && s.yaw > 0.4 ? 0.05 : 0.55
  // he turns by as much as the finger goes, and what it had when it left him is what he spins on
  const T = Math.max(0.012, s.t - s.last.t), want = (dx * WIND.gain * (s.aspect < 1 ? 1 : 1.7)) / T
  s.om += (clamp(want, -WIND.top, WIND.top) - s.om) * grip; s.last = {x: i.p.x, t: s.t}; s.still = 0
  return []
}
/** the tap way: Dad takes him by the shoulder, half a turn at a press */
function tap(s: WindS): ActCue[] {
  if (s.done || s.phase !== 'wind') return []
  s.assist = true; s.om = Math.min(2.4, 0.5 + 0.8 * (nextStop(s) - s.yaw)); return ['step' as ActCue]
}
export const windStars = (s: WindS): Stars => capped(s, (s.phase !== 'on' ? 0 : s.assist ? 1 : s.slips === 0 && s.at < WIND.kickoff ? 3 : s.slips <= 1 ? 2 : 1) as Stars)

/* ─── the picture ─── */
export const yawNow = (s: WindS): number => REST + s.yaw
/** his chest, where the end is laid */
const CHEST = p3(BOY.u - 0.07, 0.7, BOY.v + 0.17)
/** the two fists that hold the end: they come to him as the cloth goes round him (he is never drawn to them) */
export function handOf(s: WindS): L3 {
  const k = doneOf(s), far = p3(-0.2, 0.8, 0.16), near = p3(0.0, 0.86, 0.24), hold = mix(far, near, smooth((k - 0.45) / 0.55))
  if (s.phase === 'loose') return mix(hold, p3(-0.17, 0.94, 0.2), smooth(s.pt / 0.3) * (1 - smooth((s.pt - 1) / 0.5)))
  if (s.phase === 'on') return mix(near, CHEST, smooth(s.pt / 0.8))
  return {...hold, y: hold.y + 0.02 * Math.sin(s.t * 2.1)}
}
function hero(s: WindS): ArenaActor {
  const w = Math.abs(s.om), on = s.phase === 'on', loose = s.phase === 'loose', giddy = loose ? 1 : clamp((w - 2.4) / 1.5)
  // his arms come up off his sides as he turns, a child on ice (never lower than a hand reaches with a straight back: at half a
  // metre a taller body folded forty degrees to get there, 28.12.2026)
  const y = yawNow(s), wing = clamp((w - 0.7) / 2), arm = (side: 1 | -1): L3 | null => (wing <= 0 ? null : p3(BOY.u - side * Math.cos(y) * lerp(0.22, 0.34, wing) - Math.sin(y) * 0.05, lerp(0.72, 0.8, wing), BOY.v - side * Math.sin(y) * lerp(0.22, 0.34, wing) + Math.cos(y) * 0.05))
  const pose: ArenaPose & {lookY?: number} = {reachL: arm(1), reachR: arm(-1), grip: 0.05, speed: on ? 0 : clamp(w * 0.3, 0, 1.1), lean: 0.07 * giddy * Math.sin(s.t * 7), mood: loose || giddy > 0.3 || (on && s.pt > 1.5) ? 'laugh' : on ? 'proud' : 'smile', lookDown: on ? (s.pt < 1.1 ? 0.32 : -0.06) : doneOf(s) < 0.1 && w < 0.4 ? 0.24 : 0, celebrate: on && s.pt > 1.7 && s.pt < 3.5}
  return {at: loose ? p3(BOY.u + 0.06 * Math.sin(s.pt * 5), 0, BOY.v + 0.05 * Math.sin(s.pt * 7)) : BOY, face: yawNow(s) + (on ? 0.25 * smooth((s.pt - 0.9) / 0.6) : 0), pose}
}
/** Dad on his knees, both hands on the end; three of the street go by the open door in the colours, and stop when it goes up */
function cast(s: WindS): (ArenaActor & {who: string})[] {
  const h = handOf(s), on = s.phase === 'on', near = s.phase === 'face' ? smooth(s.pt / 0.35) * (1 - smooth((s.pt - 0.95) / 0.35)) : 0, loose = s.phase === 'loose', free = on && s.pt > 1
  const pose: ArenaPose = {speed: 0, knees: true, lean: 0.1, lookDown: on && s.pt < 1.1 ? 0.2 : 0.06, mood: loose || (on && s.pt > 1.5) ? 'laugh' : on ? 'proud' : doneOf(s) > 0.5 ? 'smile' : 'warm', grip: loose ? 0.1 : 0.85,
    // one fist on the cloth, the other hand flat on his own knee
    reachL: near > 0 ? mix(KNEE, SHOULDER, near) : KNEE, reachR: free ? SHOULDER : h, flat: near > 0.3 ? undefined : free ? true : 'l'}
  const out: (ArenaActor & {who: string})[] = [{who: 'dad', at: DAD, face: -0.98, pose}]
  for (let i = 0; i < 3; i++) {
    const up = on && s.pt > 1.5, u = 3.1 - ((s.t * (0.82 + 0.1 * i) + 2.2 * i) % 6.4), stop = up ? 1 : 0
    out.push({who: `man:${i}`, at: p3(up ? lerp(u, [-0.55, 0.1, 0.75][i]!, smooth((s.pt - 1.5) / 0.9)) : u, 0, -3.5 - 0.5 * i), face: up ? 0.1 * (i - 1) : 1.57, pose: {speed: up ? 0 : 1.3, celebrate: !!stop, mood: up ? 'laugh' : 'smile'}})
  }
  return out
}
const scene = (s: WindS): WindScene => ({k: 'wind', phase: s.phase, pt: s.pt, yaw: s.yaw, done: doneOf(s), om: s.om, hand: handOf(s), held: s.phase === 'loose' ? 1 - Math.sin(Math.PI * clamp(s.pt / WIND.loose)) : 1, tuck: s.phase === 'on' ? smooth(s.pt / 0.9) : 0, came: s.came ? 1 : clamp(s.t / WIND.kickoff) * 0.55, hint: s.phase === 'wind' && (doneOf(s) < 0.12 || (s.n === 1 && s.yaw < FACE + 0.8)) && !s.hand && s.idle > 0.5 ? smooth((s.idle - 0.5) / 0.4) : 0})
/** the two of them and the door between them; it comes a hand nearer with each turn, and leans with him when he spins */
export function windCam(s: WindS, aspect: number): ArenaCam {
  const tall = aspect < 1, k = doneOf(s), on = s.phase === 'on' ? smooth(s.pt / 1.4) : 0, sway = 0.035 * clamp(s.om / WIND.top, -1, 1)
  return {at: p3(0.02 + 0.06 * k + 0.02 * on + sway, 1.22, (tall ? 3.0 : 2.6) - 0.1 * k - 0.1 * on), look: p3(0.03 + 0.05 * k + 0.02 * on + sway * 0.5, tall ? 0.86 : 0.82, -0.05), fov: (tall ? 46 : 38) - 2 * on, rate: 3}
}

/* ─── its film ─── */
const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
const entry = (): FilmShot[] => [
  // the street through the open door, all of it going one way; then down to what hangs between two hands
  shot(1.8, [p3(-0.1, 1.35, 1.0), p3(0.05, 1.25, -3.4), 44], [p3(-0.05, 1.3, 1.5), p3(0.02, 1.15, -3.2), 42], 'crowd-murmur'),
  shot(1.9, [p3(0.05, 0.62, 1.55), p3(-0.02, 0.5, 0.15), 38], [p3(-0.02, 1.02, 2.3), p3(0.06, 0.86, 0.05), 42], 'step')]
function exit(s: WindS, _hero: L3, good: boolean): FilmShot[] {
  const c = windCam(s, 0.46)
  return [shot(7, [c.at, c.look, c.fov], good ? [p3(0.02, 1.1, 2.1), p3(0.02, 0.92, 0), 42] : [p3(0.05, 1.15, 2.5), p3(0, 0.88, 0), 44])]
}

const K = 'story.act3d.wind'
function line(s: WindS): {key: string; who: string} | null {
  if (s.done) return null
  if (s.phase === 'on') return s.pt < 1.5 ? {key: `${K}.say.on`, who: 'dad'} : s.pt < 2.7 ? {key: `${K}.say.street`, who: 'street'} : {key: `${K}.say.long`, who: 'hero'}
  if (s.phase === 'loose') return {key: `${K}.say.loose`, who: 'dad'}
  if (s.phase === 'face') return {key: `${K}.say.once`, who: 'dad'}
  const k = doneOf(s)
  if (s.t - s.wrong < 1.6) return {key: `${K}.say.other`, who: 'dad'}
  if (k < 0.12) return s.t < 3.6 || s.idle > 2 ? {key: `${K}.say.turn`, who: 'dad'} : null
  if (nextStop(s) - s.yaw < BRAKE && s.om > WIND.soft * 0.8) return {key: `${K}.say.slow`, who: 'dad'}
  if (s.idle > 1.6) return {key: `${K}.say.more`, who: 'dad'}
  return null
}

const WORDS: PlugWords = {
  'story.act.longer-than-you.title': 'Longer than you',
  'story.act.longer-than-you.cut.1': 'The whole street, one way',
  'story.act.longer-than-you.cut.2': 'Longer than you are',
  'story.act.longer-than-you.story.clean': 'Twice round, and it stayed on you.',
  'story.act.longer-than-you.story.giddy': 'You spun yourself out of it, and he wound you back in, laughing.',
  'story.act.longer-than-you.story.dad': 'He held one end and turned you by the shoulder, twice round.',
  'story.act3d.do.longer-than-you': 'Spin into Dad’s scarf',
  'story.act3d.how.wind': 'Slide toward Dad: you turn. Rest your finger: you stop.',
  'story.act3d.tap.wind': 'Dad turns you by the shoulder',
  'story.act3d.score.wind': 'of the scarf round you',
  'story.act3d.stat.wind.clean': 'Twice round in {n} seconds',
  'story.act3d.stat.wind.slips': 'Times you spun out of it: {n}',
  [`${K}.goal.wind`]: 'Twice round',
  [`${K}.goal.done`]: 'It’s on!',
  [`${K}.hint`]: 'Come in slowly at the end.',
  [`${K}.ctl.left`]: 'Turn left', [`${K}.ctl.right`]: 'Turn right', [`${K}.ctl.stop`]: 'Stop',
  [`${K}.say.turn`]: '“I’ve got this end. Now spin!”',
  [`${K}.say.once`]: '“That’s once. And again!”',
  [`${K}.say.slow`]: '“Slowly now, slowly…”',
  [`${K}.say.more`]: '“Go on, there’s more of it.”',
  [`${K}.say.other`]: '“This way. Toward me!”',
  [`${K}.say.loose`]: '“Whoa! You’re a spinning top!”',
  [`${K}.say.on`]: '“Twice. Now it’s yours.”',
  [`${K}.say.street`]: '“They’re coming out!”',
  [`${K}.say.long`]: '“It’s longer than me!”',
  'story.act3d.call.wind.1': 'Once!',
  'story.act3d.call.wind.2': 'Twice!',
  'story.act3d.call.wind.loose': 'Whoa!',
  'story.act.cue.wind-slide': 'Slide toward Dad',
  'story.act.cue.wind-stop': 'Rest your finger to stop',
}

export const WIND_PLUG = plug<WindS>({
  id: WIND_ID, kind: 'wind', home: 'home', family: 'record', calm: true, track: 'steps-to-the-terrace', demo: 2, words: WORDS, cancel: s => { s.hand = false; s.key = 0 },
  guide: ['Spin', 'Slide toward Dad and spin into the scarf. Rest your finger to stop.', 'Dad holds one end. Slide toward him and you turn, and the scarf goes round you. Come in slowly at the end of it: too fast, and it slips out of his hand.'],
  controls: [{id: 'left', label: `${K}.ctl.left`, hold: true, keys: ['ArrowLeft', 'a']}, {id: 'stop', label: `${K}.ctl.stop`, keys: ['ArrowDown', 's', ' ']}, {id: 'right', label: `${K}.ctl.right`, hold: true, keys: ['ArrowRight', 'd']}],
  shows: s => s.phase !== 'on',
  press: (s, id, on) => { if (s.phase !== 'wind') { s.key = 0; return [] } if (id === 'stop') { if (on) { s.key = 0; s.om *= 0.15 } return on ? ['click'] : [] }
    s.key = on ? (id === 'right' ? 1 : -1) : 0; return on ? ['click'] : [] },
  cue: (s, L) => s.phase !== 'wind' ? {line: ''} : doneOf(s) < 0.12 ? {line: L('wind-slide')} : nextStop(s) - s.yaw < BRAKE && s.om > WIND.soft ? {line: L('wind-stop'), hot: true} : {line: ''},
  stat: s => (s.slips ? {key: 'story.act3d.stat.wind.slips', vars: {n: String(s.slips)}} : {key: 'story.act3d.stat.wind.clean', vars: {n: String(Math.round(s.at))}}),
  entry, exit,
  air: (s, phase) => phase !== 'play' ? {name: 'crowd-real-murmur', level: 0.1} : {name: 'crowd-real-murmur', level: s.phase === 'on' && s.pt > 1.5 ? 0.6 : 0.1 + 0.25 * clamp(s.t / WIND.kickoff)},
  mouth: who => (who === 'dad' ? 1.32 : who === 'hero' ? 1.24 : 1.9),
  def: {
    kind: 'wind', start, step, input, tap, stars: windStars,
    result: s => resultOf(windStars(s), {'script:first-noise:scarf': s.assist ? 'dad' : s.slips ? 'giddy' : 'clean'}),
    words: s => ({goal: `${K}.goal.${s.phase === 'on' ? 'done' : 'wind'}`, hint: `${K}.hint`}),
    say: line, meter: doneOf, plane: () => null, scene, hero, cast, cam: windCam, score: s => Math.round(100 * doneOf(s)), clock: () => 16 * 60 + 40,
  },
})
