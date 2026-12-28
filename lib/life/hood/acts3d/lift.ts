/**
 * LIFE · the acts in the street — OVER THE HATS (`over-the-hats`, the instant of the goal; owner, 28.12.2026). He is eight and
 * he stands among coats, so he sees none of it. It goes in, his father has him under the arms, and he is thrown up over every
 * hat in the end. The finger is the hold: while it lies on the glass he is in his father's hands, and when it LEAVES the glass
 * he flies. At the top of it everything stands still, and he looks for as long as he dares; he puts the finger back, and he is
 * caught.
 *
 *   hold    in his father's hands, face to face; the longer he is held the deeper the knees and the higher the throw
 *   air     up, the slow second at the top, and down. Where on the glass he let go is where he looks
 *   catch   his father has him. Always: a late finger only makes the next one lower
 *   end     three times up, and both of them out of breath
 *
 * What he sees up there his father does not: he looked at his son. So it is the one thing he can tell him, and the turn that
 * comes after asks for it (`script:MD08:seen`). Nobody is dropped and nobody is hurt. No name, no score. Pure and
 * deterministic: `rush-render/acts/lift.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {burst, capped, clamp, lerp, resultOf, type ActCall, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

export const LIFT_ID = 'over-the-hats'
/** what there is to see from up there: the ball still turning in the net, the one who scored it running the wrong way, the keeper
 *  who has sat down on his line, and two rows below a grown man in tears */
export type Sight = 'net' | 'scorer' | 'keeper' | 'man'
type Phase = 'hold' | 'air' | 'catch' | 'end'
export const LIFT = {throws: 3, /** how high his feet go, metres */ top: [1.0, 1.32, 1.66], /** a throw that nobody asked for, and the one after a late hand */ low: 0.82, /** where he hangs in his father's hands, and how far the knees take him down */ hang: 0.36, dip: 0.3, /** where the hands let go of him and where they take him again */ hands: 0.62, /** seconds of holding for a whole throw */ full: 0.7, /** his father counts to three and throws him himself */ count: 3, /** the fall of a held breath, not of a stone */ g: 6.2,
  /** at the top: how slowly time goes, and below which speed it does */ slow: 0.13, still: 0.95, /** what he has to look at it for */ need: 0.42, /** a hand that is this late is still there */ grace: 0.16, catch: 0.62, end: 5} as const
export type LiftS = Act3dState & {kind: 'lift'; aspect: number; phase: Phase; pt: number
  /** throws behind him; his feet over the step, and how fast */ n: number; y: number; vy: number
  /** the finger is down, and where on the glass it is (0 … 1) */ hand: boolean; x: number; /** how deep the knees are */ dip: number
  /** what he looks at in this throw, and for how long he has; the slow of now (0 … 1) */ look: Sight; seenFor: number; slow: number
  /** he put the finger down again before the hands had him; nobody let go for him */ back: boolean; own: boolean; wasLate: boolean
  /** all he saw, each with its seconds */ saw: {k: Sight; s: number}[]; clean: number; late: number; asked: number; /** the clock of everybody else: it is slow when his is */ w: number; /** how far the one who scored has run in this throw, metres */ run: number; call: ActCall | null}
export type LiftScene = {k: 'lift'; phase: Phase; pt: number; n: number; y: number; vy: number; slow: number; /** what he looks at now, and how much of it he has (0 … 1) */ look: Sight | null; got: number; /** the hold as it is drawn at the glass (0 … 1) */ dip: number; w: number; run: number; roar: number; air: number}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v})
const smooth = (k: number): number => { const x = clamp(k); return x * x * (3 - 2 * x) }
const ease = (a: number, b: number, k: number): number => lerp(a, b, smooth(k))
/** face to face, a man's forearm between them, both seen from the side; the pitch is behind the one and over the head of the other */
export const BOY = p3(-0.2, 0, 0), DAD = p3(0.28, 0, 0.05)
const MATE = p3(-0.57, 0, -0.5)
/** his armpits over his feet (a boy of eight), and his eyes */
const RIBS = 0.9, EYES = 1.16
/** the steps go down to the pitch: how far under his feet the grass is, and where each thing on it is */
export const GRASS = -1.4, STEP = 0.2
export const AT: Readonly<Record<Sight, L3>> = {net: p3(-0.35, GRASS + 0.5, 11.4), scorer: p3(-2.9, GRASS + 0.95, 7.4), keeper: p3(1.15, GRASS + 0.55, 10), man: p3(0.62, 1.0, 1.98)}
const ORDER: readonly Sight[] = ['net', 'scorer', 'keeper', 'man']

function start(o: {act: Act3dState['act']; seed: number; level: number; v?: string}): LiftS {
  return {act: o.act, kind: 'lift', t: 0, done: false, lv: o.level, limit: 40, assist: false, fx: [], seed: o.seed, aspect: 390 / 844, phase: 'hold', pt: 0, n: 0, y: LIFT.hang, vy: 0, hand: false, x: 0.5, dip: 0, look: 'net', seenFor: 0, slow: 0, back: false, own: false, wasLate: false, saw: [], clean: 0, late: 0, asked: 0, w: 0, run: 0, call: null}
}
const go = (s: LiftS, phase: Phase): void => { s.phase = phase; s.pt = 0 }
const call = (s: LiftS, key: string, good: boolean): void => { s.call = {key: `story.act3d.call.lift.${key}`, at: s.t, good} }
/** the left of the glass is the left of the pitch. Who looks to the same side again looks nearer, and then at what he has not seen */
export function sightFor(s: Pick<LiftS, 'x' | 'saw'>, own: boolean): Sight {
  const had = (k: Sight): boolean => s.saw.some(q => q.k === k), side: Sight = s.x < 0.36 ? 'scorer' : s.x > 0.66 ? 'keeper' : 'net'
  if (own && !had(side)) return side
  if (own && !had('man')) return 'man'
  return ORDER.find(k => !had(k)) ?? side
}
function up(s: LiftS, own: boolean, ev: ActCue[]): void {
  const full = own ? 0.82 + 0.18 * clamp(s.dip) : LIFT.low, top = lerp(LIFT.hands, LIFT.top[s.n]!, full * (s.wasLate ? LIFT.low : 1))
  s.look = sightFor(s, own); s.own = own; s.back = false; s.seenFor = 0; s.wasLate = false; s.run = 0; if (own) s.asked++
  s.vy = Math.sqrt(2 * LIFT.g * Math.max(0.05, top - s.y)); s.dip = 0; go(s, 'air'); ev.push('flick' as ActCue, s.n ? 'clap' : 'crowd-roar')
  burst(s, 'confetti', {u: 0.1, y: 1.9, v: 0.9}, 12 + 8 * s.n)
}
function caught(s: LiftS, ev: ActCue[]): void {
  const mine = s.back || !s.own; s.n++
  if (s.seenFor >= LIFT.need) s.saw.push({k: s.look, s: s.seenFor})
  if (s.own && mine) { s.clean++; call(s, 'caught', true) } else if (s.own) { s.late++; s.wasLate = true; call(s, 'late', true) }
  s.vy = 0; go(s, 'catch'); ev.push('step' as ActCue)
}

function step(s: LiftS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt; if (s.phase !== 'air') { s.w += dt; s.run += dt * 3 }
  if (s.phase === 'end') { if (s.pt > LIFT.end) { s.done = true; ev.push('objective') } return ev }
  if (s.phase === 'catch') {
    // his weight comes into the hands and the knees take it, and then he hangs there again
    s.slow = 0; const k = s.pt / LIFT.catch; s.y = LIFT.hands - (LIFT.hands - 0.12) * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.5) + (LIFT.hang - 0.12) * smooth((k - 0.55) / 0.45)
    if (s.pt >= LIFT.catch) { if (s.n >= LIFT.throws) { go(s, 'end'); ev.push('crowd-roar', 'keep') } else { go(s, 'hold'); s.dip = 0 } }
    return ev
  }
  if (s.phase === 'hold') {
    s.dip = s.hand ? Math.min(1, s.dip + dt / LIFT.full) : Math.max(0, s.dip - dt * 3)
    s.y += (LIFT.hang - LIFT.dip * smooth(s.dip) - s.y) * Math.min(1, dt * 14)
    // one, two… and nobody waits for ever at a goal: his father throws him
    if (s.pt >= LIFT.count - 0.4 * s.n) up(s, false, ev)
    return ev
  }
  // a finger that came back while he was still going up ends nothing yet: lifted again before the top, he looks; left there, he comes down
  if (s.own && s.hand && s.vy < LIFT.still) s.back = true
  // up, and everything stands still, for as long as he keeps his hand off
  const top = Math.abs(s.vy) < LIFT.still && s.y > LIFT.hands + 0.1 && !s.back, want = top ? 1 : 0; s.slow += (want - s.slow) * Math.min(1, dt * (want ? 12 : 9))
  const q = dt * lerp(1, LIFT.slow * (1 + 0.14 * s.lv), top ? Math.max(s.slow, 0.8) : s.slow * 0.6)
  s.w += q; s.run += q * 3
  if (top) { const was = s.seenFor; s.seenFor += dt; if (was < LIFT.need && s.seenFor >= LIFT.need) ev.push('sticker') }
  s.y += s.vy * q - 0.5 * LIFT.g * q * q; s.vy -= LIFT.g * q
  if (s.vy < 0 && s.y <= LIFT.hands) { s.y = LIFT.hands; caught(s, ev) }
  return ev
}
function input(s: LiftS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'end') { s.hand = false; return [] }
  if (i.k !== 'up') s.x = clamp(i.p.x)
  if (i.k === 'down') { s.hand = true; if (s.phase === 'air') { if (s.vy < LIFT.still) s.back = true; return ['tick'] }
    // a hand that is only just late is still there
    if (s.phase === 'catch' && s.wasLate && s.pt < LIFT.grace) { s.wasLate = false; s.late--; s.clean++; call(s, 'caught', true) }
    return s.phase === 'hold' ? ['click'] : [] }
  if (i.k === 'move') { if (!s.hand && s.phase === 'hold') s.hand = true; return [] }
  // it leaves the glass, and he flies
  const was = s.hand; s.hand = false; if (s.phase !== 'hold' || !was) return []
  const ev: ActCue[] = []; up(s, true, ev); return ev
}
/** the tap way: one press and he is thrown, the next and he is caught */
function tap(s: LiftS): ActCue[] {
  if (s.done || s.phase === 'end') return []
  s.assist = true; const ev: ActCue[] = []
  if (s.phase === 'hold') { s.dip = 0.6; up(s, true, ev) } else if (s.phase === 'air' && s.vy < LIFT.still) { s.back = true; ev.push('tick') }
  return ev
}
export const liftStars = (s: LiftS): Stars => capped(s, (s.phase !== 'end' ? 0 : s.asked >= LIFT.throws && !s.late && s.saw.length >= LIFT.throws ? 3 : s.asked && s.saw.length >= 2 ? 2 : 1) as Stars)
/** the one he looked at longest: that is what he tells */
export const toldOf = (s: Pick<LiftS, 'saw'>): Sight | null => s.saw.reduce<{k: Sight; s: number} | null>((a, b) => (!a || b.s > a.s + 0.05 ? b : a), null)?.k ?? null

/* ─── the picture ─── */
/** how far he is out of the hands (0 … 1) */
const airOf = (s: LiftS): number => (s.phase === 'air' ? smooth((s.y - LIFT.hands) / 0.22) : 0)
/** he turns to the pitch as he goes up, and back to his father as he comes down */
const turned = (s: LiftS): number => (s.phase === 'air' ? smooth((s.y - LIFT.hands - 0.02) / 0.3) : 0)
/** out of the hands he is thrown a little away from him, and his father takes half a step back to see him whole: an arm's length of air between them */
const apart = (s: LiftS): number => (s.phase === 'air' ? smooth((s.y - LIFT.hands) / 0.35) : 0)
const boyU = (s: LiftS): number => BOY.u - 0.14 * apart(s), dadU = (s: LiftS): number => DAD.u + 0.16 * apart(s) + (s.phase === 'end' ? 0.34 * smooth(s.pt / 0.8) : 0)
const scorerU = (s: LiftS): number => AT.scorer.u + 1.3 - Math.min(5, s.run)
const TO_DAD = -Math.PI / 2 - 0.22, TO_BOY = Math.PI / 2 + 0.3
const down = (s: LiftS): number => (s.phase === 'end' ? smooth(s.pt / 0.7) : 0)
function hero(s: LiftS): ArenaActor {
  const a = airOf(s), at = p3(boyU(s) - 0.08 * down(s), s.phase === 'end' ? lerp(s.y, 0, down(s)) : s.y, BOY.v), to = AT[s.look], face = lerp(TO_DAD, -0.95, turned(s))
  const fly = a > 0.35, end = s.phase === 'end'
  return {at, face: end ? TO_DAD - 0.35 * down(s) : face, pose: {speed: 0, celebrate: fly || (end && s.pt > 0.9 && s.pt < 2.6), lookDown: fly ? 0.12 : s.phase === 'hold' ? -0.12 : 0, mood: s.slow > 0.4 ? 'surprised' : 'laugh', panting: end,
    // in his father's hands his own lie on his father's arms
    ...(fly || end ? {} : {flat: true, reachL: p3(lerp(BOY.u, DAD.u, 0.5), at.y + 0.98, 0.17), reachR: p3(lerp(BOY.u, DAD.u, 0.5), at.y + 0.98, -0.16)})}}
}
/** a hand on each side of him under the arms; when he is over them they wait for him, open, where he will be */
export function handsOf(s: LiftS): {l: L3; r: L3} {
  const a = airOf(s), k = apart(s), y = lerp(Math.min(s.y, LIFT.hands) + RIBS, 1.6, k), wide = lerp(0.135, 0.2, a), u = lerp(BOY.u + 0.03, dadU(s) - 0.44, k)
  return {r: p3(u, y, BOY.v + wide), l: p3(u, y, BOY.v - wide)}
}
function cast(s: LiftS): (ArenaActor & {who: string})[] {
  const h = handsOf(s), end = s.phase === 'end', k = down(s), a = airOf(s), deep = s.phase === 'hold' ? smooth(s.dip) : s.phase === 'catch' ? Math.sin(Math.min(1, s.pt / LIFT.catch) * Math.PI) : 0
  const out: (ArenaActor & {who: string})[] = [{who: 'dad', at: p3(dadU(s), 0, DAD.v), face: TO_BOY, pose: end && s.pt > 0.55
    // laughing too hard to stand: down on one knee, his face where the boy's is
    ? {speed: 0, knees: true, lean: 0.06, mood: 'laugh', panting: true, flat: 'l', reachR: p3(BOY.u + 0.1, 0.94, 0.12), reachL: p3(dadU(s) - 0.12, 0.56, -0.2)}
    : {speed: 0, crouch: 0.42 * deep, lean: 0.1 * deep, lookDown: a > 0.3 ? -0.42 : 0.04, mood: a > 0.3 || s.n ? 'laugh' : 'warm', grip: a > 0.3 ? 0 : 0.15, reachR: end ? {...h.r, y: lerp(h.r.y, 0.9, k)} : h.r, reachL: end ? {...h.l, y: lerp(h.l.y, 0.9, k)} : h.l}}]
  // his mate, who has nobody to throw him: he jumps, and it is never enough
  const T = s.t * 5.2, hop = end ? 0 : 0.2 * Math.max(0, Math.sin(T)) * (s.slow > 0.3 ? 0.4 : 1), asks = s.phase === 'catch' || (s.phase === 'hold' && s.n > 0 && s.pt < 1.6) || (end && s.pt > 2.2)
  out.push({who: 'mate', at: p3(MATE.u, hop, MATE.v), face: -0.75, pose: {speed: 0, celebrate: !asks && !end, mood: asks ? 'surprised' : 'laugh', lookDown: -0.28}})
  // two rows down, a big man in a dark coat, turned away from everybody but the one who is over them all, a handkerchief at his eyes
  out.push({who: 'guard:0', at: p3(AT.man.u, -2 * STEP, AT.man.v), face: Math.PI - 0.3, pose: {speed: 0, mood: 'worried', lookDown: 0.2, grip: 0.7, reachR: p3(AT.man.u - 0.0, 1.17, AT.man.v - 0.2)}})
  // the one who scored it, and has no idea where he is running; two of his own who have not understood it yet; the keeper on his line
  out.push({who: 'play:0', at: p3(scorerU(s), GRASS, AT.scorer.v), face: Math.PI / 2 + 0.25, pose: {speed: s.slow > 0.4 ? 1.2 : 3.6, mood: 'laugh', celebrate: true}})
  for (const [i, u, v] of [[1, 0.9, 1.1], [2, 1.9, 0.2]] as const) out.push({who: `play:${i}`, at: p3(AT.scorer.u + u, GRASS, AT.scorer.v + v), face: Math.PI / 2 - 0.2, pose: {speed: 0, gesture: i === 1 ? 'wave' : null, celebrate: i === 2, mood: 'laugh'}})
  out.push({who: 'play:4', at: p3(AT.keeper.u, GRASS, AT.keeper.v), face: Math.PI - 0.1, pose: {speed: 0, knees: true, lookDown: 0.5, mood: 'worried', flat: true, reachR: p3(AT.keeper.u - 0.16, GRASS + 0.5, AT.keeper.v - 0.22), reachL: p3(AT.keeper.u + 0.16, GRASS + 0.5, AT.keeper.v - 0.22)}})
  return out
}
const scene = (s: LiftS): LiftScene => ({k: 'lift', phase: s.phase, pt: s.pt, n: s.n, y: s.y, vy: s.vy, slow: s.slow, look: s.phase === 'air' ? s.look : null, got: clamp(s.seenFor / LIFT.need), dip: s.dip, w: s.w, run: s.run, roar: s.phase === 'air' ? 1 - 0.75 * s.slow : 1, air: airOf(s)})
/** low among the coats; up with him, over the hats; and at the top it is his own eyes that look */
export function liftCam(s: LiftS, aspect: number): ArenaCam {
  const tall = aspect < 1, y = s.phase === 'end' ? lerp(s.y, 0, down(s)) : Math.max(0, s.y - 0.1), eyes = smooth((s.slow - 0.25) / 0.6), to = s.look === 'scorer' ? p3(scorerU(s) + 0.3, AT.scorer.y, AT.scorer.v) : AT[s.look], end = s.phase === 'end' ? smooth(s.pt / 1.2) : 0
  const a = {at: p3(0.08 * end, 0.94 + 0.92 * y, (tall ? -3.35 : -2.9)), look: p3(-0.04 + 0.12 * end, 1.14 + 0.72 * y - 0.12 * end, 0.2), fov: tall ? 50 : 40}
  const b = {at: p3(BOY.u + 0.22, s.y + EYES + 0.1, 0.4), look: to, fov: s.look === 'man' ? 36 : s.look === 'net' ? 19 : s.look === 'scorer' ? 28 : 22}
  const m = (p: L3, q: L3): L3 => p3(lerp(p.u, q.u, eyes), lerp(p.y, q.y, eyes), lerp(p.v, q.v, eyes))
  return {at: m(a.at, b.at), look: m(a.look, b.look), fov: lerp(a.fov, tall ? b.fov * 1.25 : b.fov, eyes), rate: s.phase === 'air' ? 12 : 5}
}

/* ─── its film ─── */
const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
const entry = (): FilmShot[] => [
  // what a boy of eight sees of a match; and then two hands
  shot(1.9, [p3(-0.12, 1.04, 0.3), p3(-0.12, 1.24, 2.4), 60], [p3(-0.08, 1.08, 0.42), p3(-0.06, 1.42, 2.4), 56], 'crowd-murmur'),
  shot(1.7, [p3(0.05, 1.42, -1.75), p3(0.04, 1.22, 0), 40], [p3(0.1, 1.34, -2.5), p3(0.02, 1.2, 0), 46], 'crowd-roar')]
function exit(s: LiftS, _hero: L3, good: boolean): FilmShot[] {
  const c = liftCam(s, 0.46)
  return [shot(7, [c.at, c.look, c.fov], [p3(0.12, 1.12, good ? -2.75 : -3), p3(0.09, 0.98, 0), 46])]
}

const K = 'story.act3d.lift'
function line(s: LiftS): {key: string; who: string} | null {
  if (s.done) return null
  if (s.phase === 'end') return s.pt < 2.1 ? {key: `${K}.say.end`, who: 'dad'} : {key: `${K}.say.tell`, who: 'mate'}
  if (s.phase === 'air') return s.slow > 0.35 ? {key: `${K}.say.${s.look}`, who: 'hero'} : null
  // between two throws somebody speaks, and nobody says a thing twice
  if (s.phase === 'catch' || (s.n && s.pt < 0.9)) return s.wasLate ? (s.late === 1 ? {key: `${K}.say.late`, who: 'dad'} : null) : s.n < LIFT.throws ? {key: `${K}.say.what.${s.n}`, who: 'mate'} : null
  return s.n > 1 ? null : {key: s.n ? `${K}.say.again` : `${K}.say.hold`, who: 'dad'}
}

const WORDS: PlugWords = {
  'story.act.over-the-hats.title': 'Over the hats',
  'story.act.over-the-hats.cut.1': 'All you see is coats',
  'story.act.over-the-hats.cut.2': 'Dad has got you',
  'story.act.over-the-hats.story.clean': 'Three times up, and you saw what he did not.',
  'story.act.over-the-hats.story.late': 'You stayed up too long to come down, and he had you every time.',
  'story.act.over-the-hats.story.dad': 'He counted to three, and up you went.',
  'story.act.over-the-hats.story.sky': 'Three times up, and all you saw was sky.',
  'story.act3d.do.over-the-hats': 'Fly over the hats',
  'story.act3d.how.lift': 'Lift your finger: you fly. Put it back: Dad has you.',
  'story.act3d.tap.lift': 'One tap: up. One more: Dad has you.',
  'story.act3d.score.lift': 'times over the hats',
  'story.act3d.stat.lift.saw': 'Things you saw from up there: {n}',
  'story.act3d.stat.lift.none': 'All you saw was sky',
  [`${K}.goal.hold`]: 'Up!', [`${K}.goal.air`]: 'Look!', [`${K}.goal.done`]: 'You saw it!', [`${K}.goal.flew`]: 'You flew!',
  [`${K}.hint`]: 'Where you let go is where you look.',
  [`${K}.ctl.hold`]: 'Hold, and let go',
  [`${K}.say.hold`]: '“It’s in! Let go, I’ve got you!”',
  [`${K}.say.again`]: '“Again? Higher!”',
  [`${K}.say.late`]: '“Got you. I’ve always got you.”',
  [`${K}.say.net`]: 'The ball is still spinning.',
  [`${K}.say.scorer`]: 'He’s running the wrong way!',
  [`${K}.say.keeper`]: 'The keeper just sat down.',
  [`${K}.say.man`]: 'That big man is crying.',
  [`${K}.say.what.1`]: '“What? What was it?”',
  [`${K}.say.what.2`]: '“What is it? Tell me!”',
  [`${K}.say.end`]: '“Wait… wait… I can’t breathe!”',
  [`${K}.say.tell`]: '“So what did you see?!”',
  'story.act3d.call.lift.caught': 'Got you!',
  'story.act3d.call.lift.late': 'Phew!',
  'story.act.cue.lift-press': 'Put a finger down',
  'story.act.cue.lift-go': 'Lift your finger: up!',
  'story.act.cue.lift-look': 'Finger off: look!',
  'story.act.cue.lift-back': 'Finger back!',
}

export const LIFT_PLUG = plug<LiftS>({
  id: LIFT_ID, kind: 'lift', home: 'ground', family: 'hands', calm: true, track: 'steps-to-the-terrace', demo: 1.1, words: WORDS, cancel: s => { s.hand = false },
  guide: ['Fly', 'Lift your finger and Dad throws you up. Put it back and he has you.', 'While your finger is down, Dad holds you. Lift it and you fly. At the top, look as long as you dare; put your finger back and he catches you. He always does.'],
  controls: [{id: 'hold', label: `${K}.ctl.hold`, hold: true, keys: [' ', 'ArrowUp', 'w']}],
  shows: s => s.phase !== 'end',
  press: (s, _id, on) => input(s, {k: on ? 'down' : 'up', p: {x: s.n === 0 ? 0.5 : s.n === 1 ? 0.2 : 0.8, y: 0.8}, t: s.t * 1000, aim: null, aspect: s.aspect}),
  value: s => (s.phase === 'hold' ? s.dip : null),
  cue: (s, L) => s.phase === 'hold' ? {line: L(s.hand ? 'lift-go' : 'lift-press'), hot: s.hand && s.dip > 0.6} : s.phase === 'air' && s.own && s.hand && s.vy > LIFT.still ? {line: L('lift-look')} : s.phase === 'air' && s.own && !s.back && !s.hand && s.vy < 0 && s.seenFor > LIFT.need ? {line: L('lift-back'), hot: true} : {line: ''},
  count: s => ({n: s.n, of: LIFT.throws}),
  stat: s => (s.saw.length ? {key: 'story.act3d.stat.lift.saw', vars: {n: String(s.saw.length)}} : {key: 'story.act3d.stat.lift.none', vars: {n: '0'}}),
  entry, exit,
  // at the top of it there is no noise at all, and then all of it
  air: (s, phase) => phase !== 'play' ? {name: phase === 'result' ? 'crowd-real-after' : 'crowd-real-build', level: 0.4} : {name: 'crowd-real-build', level: 0.55 * (1 - 0.93 * s.slow)},
  mouth: (who, s) => (who === 'dad' ? (s?.phase === 'end' && s.pt > 0.6 ? 1.32 : 1.95) : who === 'hero' ? 1.42 : 1.5),
  def: {
    kind: 'lift', start, step, input, tap, stars: liftStars,
    // (one who went before he was thrown once has nothing to tell and nothing to remember)
    result: s => { const k = toldOf(s); return resultOf(liftStars(s), !s.n ? {} : {'act:lift:how': !k ? 'sky' : !s.asked ? 'dad' : s.late ? 'late' : 'clean', 'script:MD08:seen': k ?? 'dad'}) },
    words: s => ({goal: `${K}.goal.${s.phase === 'end' ? (s.saw.length ? 'done' : 'flew') : s.phase === 'air' ? 'air' : 'hold'}`, hint: `${K}.hint`}),
    say: line, meter: s => clamp((s.n + (s.phase === 'air' ? 0.5 : 0)) / LIFT.throws), plane: () => null, scene, hero, cast, cam: liftCam, score: s => s.n, clock: () => 16 * 60 + 50,
  },
})
