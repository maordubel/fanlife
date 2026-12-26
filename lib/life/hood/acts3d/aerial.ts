/**
 * LIFE · the acts in the street — THE VOICE IN THE RAIN (`first-voice`, the first mission of a life). A kitchen at the end of
 * an afternoon. The match is on the radio and the radio is losing it, so a boy of six stands on a chair at the window and
 * holds the aerial, because his is the arm that is free. The finger IS his arm: slide, and the wire goes with it; rest, and he
 * holds it there; let go, and the arm comes down. Where the voice lives is never drawn on the glass. It is heard, it is seen
 * on the dial, and above all it is seen on Dad, who has his ear on the set and only one hand to point with.
 *
 *   find    the first catch: anywhere near is warm, and then the man is in the kitchen with them
 *   follow  the voice walks (the wind, a bus under the window), and the match goes on in pieces
 *   name    the man on the radio shouts a name, and it is gone. Did it go in? The voice has jumped as far as his arm goes
 *   goal    he found it: the end of the sentence, and the whole house in the air
 *   street  he did not: the goal comes in at the window, from every other kitchen in the street. It is a goal all the same
 *
 * The name is the archive's (the match the radio carries: `lib/clubs/life/radio-match.ts`); a club whose record does not name
 * the scorer hears "he's through". Pure and deterministic: `rush-render/acts/aerial.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dState, type ArenaActor, type ArenaCam, type ArenaPose, type L3, type Stars, type Touch3} from './types'

export const AERIAL_ID = 'first-voice'
/** `one`: the record names who scored; `two`: it names two, and they came close together; `any`: nobody is named */
export type AerialV = 'any' | 'one' | 'two'
type Phase = 'find' | 'follow' | 'name' | 'goal' | 'street'
export type AerialS = Act3dState & {kind: 'aerial'; v: AerialV; aspect: number; phase: Phase; /** seconds in this phase */ pt: number
  /** where the wire is and where his arm is going, −1 … 1 across the glass (right is right) and up */ x: number; y: number; tx: number; ty: number
  /** where the voice is now, and where it is walking to */ sx: number; sy: number; px: number; py: number
  /** the finger */ hand: boolean; last: {x: number; y: number}; key: {x: number; y: number}; held: boolean
  /** 0 … 1 how well it is heard, since when it has been in, how much of the match has come through, how much was lost */ sig: number; inT: number; heard: number; lost: number
  /** the bus under the window: when it passes, and whether it has */ bus: number; bused: boolean; /** seconds it took him to bring the voice back */ back: number; arm: number; call: ActCall | null; line: number; next: () => number}
export type AerialScene = {k: 'aerial'; v: AerialV; phase: Phase; pt: number; hand: L3; tip: L3; lean: number; sig: number; /** the needle on the dial, 0 … 1 */ dial: number; shake: number; bus: number; heard: number}

export const AER = {/** left alone this long, his father lifts his arm for him */ helped: 9, /** the voice is in within this, and is felt from this far */ on: 0.3, warm: 1.25, /** the first catch, the match in pieces, the cut */ catch: 0.9, need: 7.5, followMax: 24, back: 0.65, lostMax: 14, end: 4.6, streetEnd: 5.4, limit: 70} as const
export const TABLE_Y = 0.745, CHAIR_Y = 0.46
const p3 = (u: number, y: number, v: number): L3 => ({u, y, v})
const mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k))
const smooth = (k: number): number => { const x = clamp(k); return x * x * (3 - 2 * x) }
/** he stands on the chair at the window; the set is on the table, his father over it, his mother by the counter */
const BOY = p3(-0.22, CHAIR_Y, -0.66), SET = p3(0.12, TABLE_Y, 0.42), DAD = p3(0.3, 0, -0.06), MUM = p3(0.72, 0, -0.62)
/** his fist round the wire: the lens looks at him from the kitchen, so the glass's right is −u */
export const fist = (s: Pick<AerialS, 'x' | 'y'>): L3 => p3(BOY.u - 0.2 - 0.2 * s.x, 1.64 + 0.21 * s.y - 0.05 * s.x * s.x, BOY.v + 0.2)
export const tipOf = (s: Pick<AerialS, 'x' | 'y'>): L3 => { const f = fist(s); return p3(f.u - 0.13 * s.x, f.y + 0.4, f.v - 0.03) }

function start(o: {act: Act3dState['act']; seed: number; level: number; v?: string}): AerialS {
  const next = seeded(o.seed * 131 + 17), v: AerialV = o.v === 'one' || o.v === 'two' ? o.v : 'any'
  // the first place is always up and to one side of where his arm starts: near enough to find in a breath
  const side = next() < 0.5 ? -1 : 1, sx = 0.5 * side, sy = 0.35
  return {act: o.act, kind: 'aerial', t: 0, done: false, lv: o.level, limit: AER.limit, assist: false, fx: [], seed: o.seed, v, aspect: 390 / 844, phase: 'find', pt: 0, x: 0, y: -0.7, tx: 0, ty: -0.7, sx, sy, px: sx, py: sy,
    hand: false, last: {x: 0.5, y: 0.5}, key: {x: 0, y: 0}, held: false, sig: 0, inT: 0, heard: 0, lost: 0, bus: 9 + 3 * next(), bused: false, back: 0, arm: 0, call: null, line: 0, next}
}
const go = (s: AerialS, phase: Phase): void => { s.phase = phase; s.pt = 0; s.inT = 0 }
const say = (s: AerialS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.aerial.${key}`, at: s.t, good} }
export const playing = (s: AerialS): boolean => s.phase === 'find' || s.phase === 'follow' || s.phase === 'name'
const off = (s: AerialS): number => Math.hypot(s.x - s.sx, s.y - s.sy)
export const isIn = (s: AerialS): boolean => off(s) < AER.on * (1 - 0.08 * s.lv)

function step(s: AerialS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt
  if (!playing(s)) {
    s.sig += ((s.phase === 'goal' ? 1 : 0.2) - s.sig) * Math.min(1, dt * 5)
    if (s.phase === 'street' && s.pt - dt < 0.9 && s.pt >= 0.9) { say(s, 'street', true); ev.push('crowd-roar') }
    if (s.pt > (s.phase === 'goal' ? AER.end : AER.streetEnd)) { s.done = true; ev.push('objective') }
    return ev
  }
  // his arm: it goes where the finger goes, it holds while the finger rests, it comes down when nobody asks it to stay up
  if (s.key.x || s.key.y) { s.tx = clamp(s.tx + s.key.x * dt * 1.25, -1, 1); s.ty = clamp(s.ty + s.key.y * dt * 1.25, -1, 1) }
  if (!s.hand && !s.held && !s.assist) s.ty = Math.max(-0.8, s.ty - dt * 0.32)
  // a child who only looks: after a while his father takes the wrist and lifts it there, so the voice is found and the scene goes on
  if (s.phase === 'find' && s.pt > AER.helped && !s.hand && !s.held) { const h = Math.min(1, dt * 1.6); s.tx += (s.px - s.tx) * h; s.ty += (s.py - s.ty) * h }
  s.arm = clamp(s.arm + dt * (s.y > 0.45 ? 0.07 : -0.12)); const w = Math.min(1, dt * 9); s.x += (s.tx - s.x) * w; s.y += (s.ty - s.y) * w
  // the voice walks
  if (s.phase === 'follow') { const k = 0.34 + 0.05 * s.lv, a = s.pt * k + s.seed % 6; s.px = 0.62 * Math.sin(a * 1.7 + 0.6); s.py = 0.28 + 0.5 * Math.sin(a * 1.13 + 2)
    if (!s.bused && s.t > s.bus && s.heard > 2.4) { s.bused = true; s.bus = s.t; ev.push('gear-slow'); say(s, 'bus', false) }
    if (s.bused && s.t - s.bus < 1.6) { s.px = -s.px; s.py = -0.25 } }
  const m = Math.min(1, dt * (s.phase === 'name' ? 9 : 1.9)); s.sx += (s.px - s.sx) * m; s.sy += (s.py - s.sy) * m
  const inside = isIn(s), was = s.inT > 0; s.sig += ((inside ? 1 : 0.62 * clamp(1 - (off(s) - AER.on) / AER.warm)) - s.sig) * Math.min(1, dt * 8)
  if (inside) { if (!was) { ev.push('tune'); s.line++ } s.inT += dt; s.heard += dt } else { if (was && s.inT > 0.5) ev.push('static'); s.inT = 0; if (s.phase !== 'find') s.lost += dt }
  if (s.phase === 'find' && s.inT >= AER.catch) { go(s, 'follow'); s.heard = 0; s.line = 0; say(s, 'in', true); ev.push('crowd-murmur') }
  else if (s.phase === 'follow' && ((s.heard >= AER.need && s.inT > 0.5) || s.pt > AER.followMax)) {
    // the name, and nothing after it: the voice is gone to the far corner of what his arm can reach
    go(s, 'name'); s.px = s.x > 0 ? -0.86 : 0.86; s.py = s.y > 0.2 ? -0.05 : 0.84; s.sx = s.px; s.sy = s.py; ev.push('static') }
  else if (s.phase === 'name') { s.back += dt
    if (s.pt > 1.2 && s.inT >= AER.back) { go(s, 'goal'); say(s, 'goal', true); ev.push('crowd-roar', 'clap'); burst(s, 'confetti', p3(BOY.u, 2.2, -0.2), 18) }
    else if (s.pt > AER.lostMax) go(s, 'street') }
  return ev
}
function input(s: AerialS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || !playing(s)) { s.hand = false; return [] }
  if (i.k === 'up') { s.hand = false; return [] }
  if (i.k === 'down') { s.hand = true; s.last = {...i.p}; s.tx = s.x; s.ty = Math.max(s.ty, s.y); return ['click'] }
  if (!s.hand) return []
  // a thumb's width of the glass is a hand's width of his arm, wherever on the glass it rests
  s.tx = clamp(s.tx + (i.p.x - s.last.x) * (s.aspect < 1 ? 3 : 5), -1, 1); s.ty = clamp(s.ty - (i.p.y - s.last.y) * 4.4, -1, 1); s.last = {...i.p}
  return []
}
/** the tap way: Dad reaches up and moves his wrist, a good half of what is missing each press */
function tap(s: AerialS): ActCue[] {
  if (s.done || !playing(s)) return []
  s.assist = true; s.tx = clamp(lerp(s.tx, s.px, 0.75), -1, 1); s.ty = clamp(lerp(s.ty, s.py, 0.75), -1, 1); return ['tick']
}
export const aerialStars = (s: AerialS): Stars => capped(s, (s.phase === 'goal' ? (s.back < 6.5 && s.lost - s.back < 9 ? 3 : 2) : s.phase === 'street' ? 1 : 0) as Stars)

/* ─── the picture ─── */
function hero(s: AerialS): ArenaActor {
  const f = fist(s), up = s.phase === 'goal' && s.pt > 0.25, out = s.phase === 'street' && s.pt > 0.9
  const pose: ArenaPose & {lookY?: number} = {speed: 0, grip: 0.95, reachR: f, lean: 0.03, lookDown: -0.32 - 0.12 * s.y, lookY: -0.25 * s.x, effort: clamp(0.35 + 0.5 * s.arm), mood: s.phase === 'name' ? 'worried' : s.sig > 0.8 ? 'smile' : 'neutral'}
  if (up || out) { pose.mood = 'laugh'; pose.celebrate = up; pose.lookDown = 0.18; pose.lookY = 0.5; if (up) /* the wire stays in his fist, over everybody (it stood in the air beside him, 25.12.2026) */ pose.reachR = {/* out beside him and up, wherever he found the voice: the wire stood across his own face (26.12.2026) */ u: lerp(f.u, BOY.u - 0.34, smooth(s.pt / 0.6)), y: lerp(f.y, 1.86, smooth(s.pt / 0.6)) + 0.03 * Math.sin(s.pt * 9), v: f.v} }
  return {at: BOY, face: up || out ? 0.55 * -1 : 0.12 * s.x, pose}
}
/** Dad with his ear on the set, and the one hand that says where: the coach's line without a word on it */
function cast(s: AerialS): (ArenaActor & {who: string})[] {
  const goal = s.phase === 'goal' && s.pt > 0.2, out = s.phase === 'street' && s.pt > 1.1, rough = !goal && !out && s.sig < 0.72, h = smooth((0.75 - s.sig) / 0.4), dx = clamp((s.sx - s.x) * 1.6, -1, 1), dy = clamp((s.sy - s.y) * 1.6, -1, 1)
  // a hand on each side of the set, and each points only to its own side: his right is at the left of the glass, for he looks at us
  const far = 1 - smooth((dx + 0.3) / 0.6), up = 1.34 + 0.27 * dy
  const right = mix(p3(0.47, TABLE_Y + 0.03, 0.4), p3(DAD.u + 0.33 + 0.16 * clamp(-dx), up, 0.24), h * far), left = mix(p3(-0.12, TABLE_Y + 0.03, 0.36), /* below the boy's face, who stands behind it at the window (26.12.2026: his father's hand was over his mouth) */ p3(DAD.u - 0.36 - 0.2 * clamp(dx), up - 0.24, 0.22), h * (1 - far))
  const dad: ArenaActor = {at: DAD, /* after the shout he turns to the boy at the window, the arm on that side round him */ face: goal && s.pt > 2.6 ? 1.3 : goal || out ? -0.6 : -0.12, pose: {speed: 0, lean: goal ? 0 : out ? 0.02 : 0.2 - 0.1 * h, lookDown: goal || out ? -0.12 : 0.42 - 0.4 * h, mood: goal || out ? 'laugh' : s.phase === 'name' ? 'worried' : rough ? 'neutral' : 'smile', celebrate: goal && s.pt < 2.6, grip: 0.3, flat: goal || out ? false : h < 0.35 ? true : far > 0.5 ? 'l' : 'r',
    ...(goal ? (s.pt > 2.6 ? {reachL: p3(-0.08, 1.36, -0.56)} : {}) : {reachR: right, reachL: left})} as ArenaPose}
  const mum: ArenaActor = {at: MUM, face: goal || out ? -0.35 : -0.5, pose: {speed: 0, mood: goal || out ? 'laugh' : s.phase === 'name' ? 'surprised' : 'warm', celebrate: goal && s.pt > 0.5 && s.pt < 2.9, lookDown: goal ? -0.1 : 0.12, lean: s.phase === 'name' ? 0.1 : 0.03}}
  return [{who: 'dad', ...dad}, {who: 'mum', ...mum}]
}
const scene = (s: AerialS): AerialScene => ({k: 'aerial', v: s.v, phase: s.phase, pt: s.pt, hand: fist(s), tip: tipOf(s), lean: s.x, sig: s.sig, dial: clamp(0.5 + 0.42 * (s.sx - s.x) * (1 - s.sig)), shake: s.arm * (s.hand || s.held ? 1 : 0.4), bus: s.bused && s.t - s.bus < 1.9 ? Math.sin((Math.PI * (s.t - s.bus)) / 1.9) : 0, heard: clamp(s.heard / AER.need)})
/** three people round one voice: the longer it is lost the nearer the lens comes, and it goes back to give them room to jump */
export function aerialCam(s: AerialS, aspect: number): ArenaCam {
  const tall = aspect < 1, near = s.phase === 'name' ? smooth(s.pt / 3) : 0, wide = s.phase === 'goal' || s.phase === 'street' ? smooth(s.pt / 1.2) : 0, rumble = s.bused && s.t - s.bus < 1.6 ? 0.006 * Math.sin(s.t * 47) : 0
  // (on a phone he stands close behind the table: the set is in his lap, and the cloth fills the foot of the picture)
  return {at: p3(0.04 - 0.07 * near, 1.6 + rumble, (tall ? 2.42 : 2.7) - 0.16 * near + 0.12 * wide), look: p3(0.04 - 0.09 * near, (tall ? 1.42 : 1.4) + 0.05 * near, -0.4), fov: (tall ? 58 : 45) - 3 * near + 1.5 * wide, rate: 2.6}
}

/* ─── its film ─── */
const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
const entry = (): FilmShot[] => [
  // the set by itself, its small lit window, and Dad's hand on it; then up the wire to who is holding the other end
  shot(1.7, [p3(0.0, 1.0, 1.62), p3(0.12, 0.84, 0.4), 40], [p3(0.05, 0.97, 1.36), p3(0.13, 0.85, 0.4), 36], 'static'),
  shot(1.9, [p3(0.1, 1.0, 1.35), p3(-0.12, 1.15, -0.5), 40], [p3(-0.04, 1.3, 1.5), p3(-0.38, 1.62, -0.6), 38], 'step')]
function exit(s: AerialS, _hero: L3, good: boolean): FilmShot[] {
  const c = aerialCam(s, 0.46)
  return good ? [shot(7, [c.at, c.look, c.fov], [p3(0.02, 1.5, 2.35), p3(-0.02, 1.34, -0.4), 40])] : [shot(7, [c.at, c.look, c.fov], [p3(-0.05, 1.55, 2.75), p3(0.02, 1.5, -1.4), 42])]
}

const K = 'story.act3d.aerial'
/** what is heard, and what Dad says between: he says where, the man on the radio says what */
function line(s: AerialS): {key: string; who: string} | null {
  if (s.done) return null
  const nm = s.v === 'any' ? '' : `.${s.v}`
  if (s.phase === 'goal') return s.pt < 2.4 ? {key: `${K}.say.goal${nm}`, who: 'radio'} : {key: `${K}.say.did`, who: 'dad'}
  if (s.phase === 'street') return s.pt < 0.9 ? {key: `${K}.say.gone`, who: 'dad'} : s.pt < 3.2 ? {key: `${K}.say.street`, who: 'street'} : {key: `${K}.say.heard-it`, who: 'dad'}
  if (s.phase === 'name') { if (s.pt < 1.7) return {key: `${K}.say.name${s.v === 'any' ? '' : '.one'}`, who: 'radio'}; if (s.pt < 3.4) return {key: `${K}.say.no`, who: 'dad'} }
  if (s.phase === 'follow' && s.sig > 0.8) return s.inT > 0.25 ? {key: `${K}.say.play.${Math.min(4, Math.max(0, s.line))}`, who: 'radio'} : null
  if (s.sig > 0.66) return s.phase === 'name' ? {key: `${K}.say.there`, who: 'dad'} : null
  if (s.t < 2.2) return {key: `${K}.say.first`, who: 'dad'}
  const dx = s.sx - s.x, dy = s.sy - s.y
  return {key: `${K}.say.${Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 'up' : 'down') : dx > 0 ? 'right' : 'left'}`, who: 'dad'}
}

const WORDS: PlugWords = {
  'story.act.first-voice.title': 'The voice in the rain',
  'story.act.first-voice.cut.1': 'The whole match is in there',
  'story.act.first-voice.cut.1.one': '{rDay}. The whole match is in there',
  'story.act.first-voice.cut.1.two': '{rDay}. The whole match is in there',
  'story.act.first-voice.cut.2': 'Yours is the only free arm',
  'story.act.first-voice.story.goal': 'You held a wire over your head, and the goal came down it into the kitchen.',
  'story.act.first-voice.story.street': 'The goal came in at the window, from every kitchen in the street but yours.',
  'story.act3d.do.first-voice': 'Find him, and don’t lose him',
  'story.act3d.how.aerial': 'Slide: your arm goes with your finger. Dad shows you where.',
  'story.act3d.tap.aerial': 'Dad moves your wrist',
  'story.act3d.score.aerial': 'of the match heard',
  'story.act3d.stat.aerial.goal': 'Seconds without the voice: {n}',
  'story.act3d.stat.aerial.street': 'The street told you first',
  [`${K}.goal.find`]: 'Find the voice',
  [`${K}.goal.follow`]: 'Stay with it',
  [`${K}.goal.name`]: 'Did it go in? Find him!',
  [`${K}.goal.done`]: 'Goal!',
  [`${K}.hint`]: 'Watch Dad’s hand.',
  [`${K}.ctl.left`]: 'Left', [`${K}.ctl.right`]: 'Right', [`${K}.ctl.up`]: 'Higher', [`${K}.ctl.down`]: 'Lower',
  [`${K}.say.first`]: '“Slowly. He’s in there somewhere.”',
  [`${K}.say.left`]: '“Left!”',
  [`${K}.say.right`]: '“Right!”',
  [`${K}.say.up`]: '“Higher!”',
  [`${K}.say.down`]: '“Lower, lower.”',
  [`${K}.say.there`]: '“There! Don’t move!”',
  [`${K}.say.no`]: '“No! Who? Did it go in?”',
  [`${K}.say.play.0`]: '“…and welcome, if you’ve only just found us…”',
  [`${K}.say.play.1`]: '“…no, it’s gone out. On we go…”',
  [`${K}.say.play.2`]: '“…I can’t hear myself in here…”',
  [`${K}.say.play.3`]: '“…and again they come, listen to that noise…”',
  [`${K}.say.play.4`]: '“…here, here it comes…”',
  [`${K}.say.name`]: '“…he’s through! He shoots, and it’s…”',
  [`${K}.say.name.one`]: '“…{rName}! {rName}, and it’s…”',
  [`${K}.say.goal`]: '“…in the net! Goal! GOAL!”',
  [`${K}.say.goal.one`]: '“…in the net! {rName}! GOAL!”',
  [`${K}.say.goal.two`]: '“…{rName}! And now {rName2} as well! TWO!”',
  [`${K}.say.did`]: '“You brought us that. You did.”',
  [`${K}.say.gone`]: '“He’s gone. We’ll never know…”',
  [`${K}.say.street`]: '“GOOOAL!”',
  [`${K}.say.heard-it`]: '“Hear that? That’s ours. The whole street!”',
  'story.act3d.call.aerial.in': 'Got him!',
  'story.act3d.call.aerial.bus': 'The bus!',
  'story.act3d.call.aerial.goal': 'GOAL!',
  'story.act3d.call.aerial.street': 'Listen!',
  'story.act.cue.aerial-slide': 'Slide your finger: your arm follows',
  'story.act.cue.aerial-hold': 'Hold him there',
  'story.act.cue.aerial-rest': 'Keep your finger down, or your arm drops',
  'story.act.cue.aerial-far': 'He jumped. Go wide',
}

export const AERIAL_PLUG = plug<AerialS>({
  id: AERIAL_ID, kind: 'aerial', home: 'home', family: 'record', calm: true, track: 'against-the-concrete-wall', demo: 1.5, words: WORDS, cancel: s => { s.hand = s.held = false; s.key = {x: 0, y: 0} },
  guide: ['Take it', 'Slide: his arm goes with your finger. Keep it down: he holds.', 'Slide anywhere and the aerial goes with you. Dad’s hand shows where the voice is. Rest your finger to hold it there; lift it and his arm comes down.'],
  controls: [{id: 'left', label: `${K}.ctl.left`, hold: true, keys: ['ArrowLeft', 'a']}, {id: 'up', label: `${K}.ctl.up`, hold: true, keys: ['ArrowUp', 'w']}, {id: 'down', label: `${K}.ctl.down`, hold: true, keys: ['ArrowDown', 's']}, {id: 'right', label: `${K}.ctl.right`, hold: true, keys: ['ArrowRight', 'd']}],
  shows: s => playing(s),
  press: (s, id, on) => { if (!playing(s)) return []; /* with the buttons he keeps his arm up by himself */ s.held = true
    if (id === 'left' || id === 'right') s.key.x = on ? (id === 'left' ? -1 : 1) : 0; else s.key.y = on ? (id === 'down' ? -1 : 1) : 0; return on ? ['click'] : [] },
  cue: (s, L) => !playing(s) ? {line: ''} : s.phase === 'name' ? (s.pt > 1.6 && s.pt < 5 ? {line: L('aerial-far'), hot: true} : {line: ''}) : s.t < 6 && s.phase === 'find' && !isIn(s) ? {line: L('aerial-slide')} : isIn(s) && s.phase === 'find' ? {line: L('aerial-hold'), hot: true} : !s.hand && !s.held && !s.assist && s.y < 0 ? {line: L('aerial-rest')} : {line: ''},
  stat: s => ({key: `story.act3d.stat.aerial.${s.phase === 'street' ? 'street' : 'goal'}`, vars: {n: String(Math.round(s.back))}}),
  entry, exit,
  // the owner's own transistor while it is lost (the drawn hiss is muted for good), the ground itself when it is found
  air: (s, phase) => phase !== 'play' ? {name: 'radio-open', level: 0.12} : s.phase === 'goal' ? {name: 'crowd-real-murmur', level: 0.5} : s.sig > 0.72 ? {name: 'crowd-real-murmur', level: 0.12 + 0.3 * s.sig} : {name: 'radio-open', level: 0.1 + 0.22 * (1 - s.sig)},
  mouth: who => (who === 'dad' ? 1.86 : who === 'mum' ? 1.75 : 1.3),
  def: {
    kind: 'aerial', start, step, input, tap, stars: aerialStars,
    result: s => { const n = aerialStars(s); return resultOf(n, {'script:OPEN:station': s.phase === 'street' ? 'hiss' : n === 3 ? 'clear' : 'with-mum', 'script:first-voice:end': s.phase === 'street' ? 'street' : 'goal', 'script:first-voice:back': Math.round(s.back)}) },
    words: s => ({goal: `${K}.goal.${playing(s) ? s.phase : 'done'}`, hint: `${K}.hint`}),
    say: line, meter: s => (s.phase === 'find' ? 0.12 * clamp(s.inT / AER.catch) : s.phase === 'follow' ? 0.12 + 0.68 * clamp(s.heard / AER.need) : s.phase === 'name' ? 0.8 + 0.2 * clamp(s.inT / AER.back) : 1), plane: () => null, scene, hero, cast, cam: aerialCam, score: s => Math.round(100 * clamp(s.heard / AER.need)), clock: () => 17 * 60 + 50,
  },
})
