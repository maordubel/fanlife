/**
 * LIFE · the acts in the street — ONE EAR (`one-ear`, their Saturday; court of 28.12.2026). His own match is on, at the same
 * hour as his child's, and he has a wire in one ear. The whole glass is one gaze: PULL DOWN and the wire comes out of his ear
 * and he sees them; let go, and it climbs back, and the whole ground is in there. Before every kick the child looks along the
 * line. Found is looking when the head comes round: nobody waves.
 *
 *   ear    four looks. Before two of them the voice in the wire climbs, and breaks off in the middle: only who stays hears the end
 *   side   (`go-to-theirs`) no wire: the finger walks him along the line, level with the run, and the look falls where they are
 *
 *   run    they play, and somewhere they stop the ball · tell   the shoulders begin to turn · eyes   they look for him
 *   deed   what they do then. Whoever looked sees it, whoever did not hears about it from the others · half   the half-time whistle
 *
 * A look he missed costs nobody anything: they play on, and something wonderful happens that he only hears of. The voice names
 * no club, no player and no score. Pure and deterministic; `rush-render/acts/ear.ts` draws it.
 */
import type {ActCue} from '../acts/acts'
import type {SfxName} from '../sfx'
import type {FilmShot} from './film'
import {plug, type PlugWords} from './plug'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'

export const EAR_ID = 'one-ear'
type V = 'ear' | 'side'
type P2 = {u: number; v: number}
type Phase = 'run' | 'tell' | 'eyes' | 'deed' | 'half'
export const EAR = {looks: 4, run: [2.6, 2.7, 2.4, 2.6], far: [3.2, 3.5, 3.3, 3.5], /** the shoulders turn, and then the eyes stay */ tell: 1.5, eyes: [1.35, 1.5, 1.2, 1.45], deed: 2.6, half: 3.2,
  /** how long he has to stay with them for them to have found him (a glance on its way up and down is not a look); on the side line, how near he has to stand */ need: 0.7, near: 0.95,
  /** the looks the voice climbs before, and when the end of the sentence is said (seconds after the eyes are there) */ climbs: [1, 3], said: 0.38,
  /** the wire climbs back into his ear: under a finger, by itself, and what a rising voice adds to each */ slip: [0.09, 0.5], tug: [0.5, 0.75], /** a finger's way down the glass, whole */ pull: 0.36,
  walk: 2.9, reach: 4.1} as const
/** where they stop the ball and look for him, and where each deed leaves them */
const STOPS: Record<V, readonly P2[]> = {ear: [{u: 0.95, v: 3.8}, {u: 1.55, v: 4.8}, {u: 0.8, v: 3.4}, {u: 1.3, v: 4.2}], side: [{u: 2.3, v: 3.3}, {u: -2.2, v: 3.7}, {u: 2.7, v: 3.1}, {u: -1.9, v: 3.6}]}
const FIRST: Record<V, P2> = {ear: {u: -0.5, v: 5.2}, side: {u: -0.4, v: 4.4}}
export const GOAL = {u: -5.5, v: 4.1} as const
const DEEDS = ['pass', 'turn', 'legs', 'goal'] as const

export type EarS = Act3dState & {kind: 'ear'; v: V; aspect: number; phase: Phase; pt: number; i: number; still: boolean; clk: number
  /** 0 his eyes are on them, 1 the wire is in his ear and he is in the other ground */ w: number; down: boolean; at: {x: number; y: number}; btn: number; touched: boolean; first: number
  /** (`side`) where he stands on the line, and where he is going */ u: number; want: number; go: number
  /** the help holds the gaze (or walks him) now; `assist` stays once it was asked for, and only keeps the third star */ auto: boolean; /** he was looking when it went in */ saw: boolean; held: number; found: boolean[]; heard: number; tried: number; /** when the end of a sentence reached him */ said: number; nudge: number; watched: number; of: number; swing: number}
export type EarScene = {k: 'ear'; v: V; phase: Phase; pt: number; i: number; w: number; climb: number; ball: L3; look: number; got: number; clk: number; still: boolean; done: boolean}

const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }, near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d)
/** the way from one to another, the way `face` is counted (0 is +v, positive turns toward −u) */
const toward = (a: P2, b: P2) => Math.atan2(-(b.u - a.u), b.v - a.v), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), turned = (a: number, b: number, k: number) => a + wrap(b - a) * k
const lerp2 = (a: P2, b: P2, k: number): P2 => ({u: lerp(a.u, b.u, k), v: lerp(a.v, b.v, k)})
/** no two Saturdays are played to the same beat */
export const runS = (s: Pick<EarS, 'v' | 'i' | 'seed'>) => (s.v === 'ear' ? EAR.run : EAR.far)[s.i]! + 0.7 * (seeded(s.seed * 7 + s.i * 131 + 5)() - 0.5)
export const eyesS = (s: Pick<EarS, 'i' | 'lv'>) => EAR.eyes[s.i]! - 0.06 * s.lv
const climbs = (s: Pick<EarS, 'v' | 'i'>) => s.v === 'ear' && (EAR.climbs as readonly number[]).includes(s.i)

function start(o: {act: EarS['act']; seed: number; level: number; v?: string; still?: boolean}): EarS {
  const r = seeded(o.seed), v: V = o.v === 'side' ? 'side' : 'ear'
  return {act: o.act, kind: 'ear', t: 0, done: false, lv: o.level, limit: 1e9, assist: false, fx: [], seed: o.seed, v, aspect: 0.46, phase: 'run', pt: 0, i: 0, still: !!o.still, clk: r() * 5,
    w: v === 'ear' ? 0.62 : 0, down: false, at: {x: 0.5, y: 0.5}, btn: 0, touched: false, first: 0, u: 0, want: 0, go: 0, auto: false, saw: false, held: 0, found: [], heard: 0, tried: 0, said: -9, nudge: 0, watched: 0, of: 0, swing: r() < 0.5 ? -1 : 1}
}

/* ─── the match of the small ones: where everybody is, from the moment alone ─── */
type Play = {kid: P2; face: number; ball: L3; /** a friend, one of the others, and theirs in goal */ pals: readonly {at: P2; face: number; kick?: boolean; joy?: boolean}[]; kick: boolean; joy: boolean}
const stop = (s: Pick<EarS, 'v'>, i: number): P2 => STOPS[s.v][i]!
/** where the deed leaves them */
function after(s: Pick<EarS, 'v'>, i: number): P2 { if (i < 0) return FIRST[s.v]; const a = stop(s, i); return i === 0 ? {u: a.u - 0.5, v: a.v + 1.2} : i === 1 ? {u: a.u - 1.1 * (s.v === 'side' ? -1 : 1), v: a.v + 0.5} : i === 2 ? {u: a.u - 1.7, v: a.v + 1.0} : {u: a.u - 1.0, v: a.v + 0.4} }
const KEEPER = {u: GOAL.u + 0.5, v: GOAL.v}
export function playOf(s: Pick<EarS, 'v' | 'i' | 'phase' | 'pt' | 'clk' | 'seed'>): Play {
  const i = s.i, A = stop(s, i), B = after(s, i - 1), dir = Math.sign(A.u - B.u) || 1
  const mate = {u: A.u - 1.9, v: A.v + 1.3}, foe = {u: A.u + 1.45, v: A.v + 1.0}, keeper = {at: {u: KEEPER.u, v: KEEPER.v + 0.4 * Math.sin(s.clk * 0.9)}, face: -Math.PI / 2}
  if (s.phase === 'run') {
    const k = clamp(s.pt / runS(s)), at = (q: number): P2 => { const m = lerp2(B, A, smooth(q)), f = i && s.v === 'side' ? 0.55 * Math.sin(Math.PI * clamp(q / 0.42)) : 0; return {u: m.u - dir * f, v: m.v + (s.v === 'side' ? 0.35 : 0.22) * Math.sin(Math.PI * 2 * q)} }
    const kid = at(k), nxt = at(Math.min(1, k + 0.03)), prv = at(Math.max(0, k - 0.03)), face = toward(prv, nxt), fwd = {u: -Math.sin(face), v: Math.cos(face)}, push = 0.36 + 0.24 * Math.abs(Math.sin(s.pt * 3.1)) * (1 - smooth((k - 0.8) / 0.2))
    // (the others are where the last deed left them, and come along)
    const last = i ? playOf({v: s.v, i: i - 1, phase: 'deed', pt: EAR.deed, clk: s.clk, seed: s.seed}) : null, pm = last ? last.pals[0]!.at : {u: B.u - 1.2, v: B.v + 0.9}, pf = last ? last.pals[1]!.at : {u: B.u + 1.2, v: B.v + 1.0}, back = last ? smooth(s.pt / 1) : 1, foot = {u: kid.u + fwd.u * push, v: kid.v + fwd.v * push}, b = last ? lerp2(last.ball, foot, back) : foot, e = smooth(k * 1.05 - 0.05)
    const m = lerp2(pm, mate, e), f = lerp2(pf, foe, e)
    return {kid, face, ball: p3(b.u, 0.11, b.v), pals: [{at: m, face: e > 0.97 ? toward(m, kid) : toward(pm, mate)}, {at: f, face: toward(f, kid)}, keeper], kick: false, joy: false}
  }
  // he is at the stop: the ball under his foot, side on to the line
  const side = toward(A, {u: A.u + dir, v: A.v + 0.35}), me = {u: 0, v: 0}, ready = {u: A.u + dir * 0.02 - 0.2, v: A.v + 0.24}
  if (s.phase === 'tell' || s.phase === 'eyes') {
    const k = s.phase === 'eyes' ? 1 : smooth((s.pt - 0.35) / (EAR.tell - 0.35)), to = toward(A, {u: s.v === 'side' ? A.u : me.u, v: 0})
    return {kid: A, face: turned(side, to, 0.55 * k), ball: p3(ready.u, 0.11, ready.v), pals: [{at: mate, face: toward(mate, A)}, {at: foe, face: toward(foe, A)}, keeper], kick: false, joy: false}
  }
  const t = s.phase === 'half' ? EAR.deed : s.pt, D = DEEDS[i]!, E = after(s, i), face0 = turned(side, toward(A, {u: A.u, v: 0}), 0.55)
  if (D === 'pass') {
    // the outside of the foot, without looking, and then he goes
    const k = clamp((t - 0.3) / 0.7), g = smooth((t - 0.8) / 1.6), way = {u: mate.u - 1.1 * smooth((t - 1) / 1.5), v: mate.v + 0.4 * smooth((t - 1) / 1.5)}, kid = lerp2(A, E, g), b = k < 1 ? lerp2(ready, mate, k) : lerp2(mate, {u: way.u - 0.35, v: way.v + 0.1}, smooth((t - 1) / 0.35))
    return {kid, face: g > 0.02 && g < 0.98 ? turned(toward(A, mate), toward(A, E), smooth(g * 4)) : turned(face0, toward(A, mate), smooth(t / 0.3)), ball: p3(b.u, 0.11, b.v), pals: [{at: way, face: k < 1 ? toward(mate, A) : toward(mate, {u: mate.u - 1.1, v: mate.v + 0.4})}, {at: lerp2(foe, {u: E.u + 0.95, v: E.v + 0.7}, g), face: toward(foe, E)}, keeper], kick: t < 0.55, joy: false}
  }
  if (D === 'turn') {
    // the other one comes in, and there is nobody there any more
    const spin = smooth((t - 0.35) / 0.85), g = smooth((t - 0.9) / 1.5), kid = lerp2(A, E, g), face = g > 0.02 ? turned(face0, toward(A, E), smooth(g * 3)) : face0 + Math.PI * 2 * spin, past = lerp2(foe, {u: A.u - 0.75, v: A.v + 0.75}, smooth(t / 0.9)), f = {u: -Math.sin(face), v: Math.cos(face)}, d = 0.3
    return {kid, face, ball: ((b: P2) => p3(b.u, 0.11, b.v))(lerp2(ready, {u: kid.u + f.u * d, v: kid.v + f.v * d}, smooth(t / 0.35))), pals: [{at: mate, face: toward(mate, kid)}, {at: t < 1.6 ? past : lerp2(past, {u: E.u + 0.95, v: E.v + 0.7}, smooth((t - 1.6) / 1)), face: t < 0.9 ? toward(foe, {u: A.u - 0.75, v: A.v + 0.75}) : toward(past, kid)}, keeper], kick: false, joy: false}
  }
  if (D === 'legs') {
    // between his legs, round him, and there it is again
    const wall = lerp2(foe, {u: A.u - 0.8, v: A.v + 0.42}, smooth(t / 0.7)), k = clamp((t - 0.6) / 0.95), g = smooth((t - 0.72) / 1.5), kid = {u: lerp(A.u, E.u, g), v: lerp(A.v, E.v, g) - 0.8 * Math.sin(Math.PI * clamp(g * 1.15))}, b = k <= 0 ? ready : lerp2(ready, {u: E.u - 0.3, v: E.v + 0.12}, k)
    return {kid, face: g > 0.02 && g < 0.98 ? toward(kid, {u: E.u - 0.5, v: E.v - 0.2}) : g >= 0.98 ? toward(A, E) : turned(face0, toward(A, wall), smooth(t / 0.5)), ball: p3(b.u, 0.11, b.v), pals: [{at: lerp2(mate, {u: mate.u - 1.1, v: mate.v + 0.3}, g), face: g > 0.05 && g < 0.95 ? toward(mate, {u: mate.u - 1.1, v: mate.v + 0.3}) : toward(mate, kid)}, {at: wall, face: t > 1.3 ? turned(toward(wall, A), toward(wall, E), smooth((t - 1.3) / 0.5)) : toward(wall, A)}, keeper], kick: t > 0.5 && t < 0.8, joy: false}
  }
  // and the kick itself
  const from = ready, far = {u: GOAL.u - 0.95, v: GOAL.v - 1.0}, k = clamp((t - 0.45) / 0.75), g = smooth((t - 0.9) / 1.4), kid = lerp2(A, E, g), b = lerp2(from, far, k), y = k < 1 ? 0.11 + 0.95 * Math.sin(Math.PI * Math.min(1, k * 0.8)) : Math.max(0.11, 0.65 - 2.2 * (t - 1.2) ** 2), joy = t > 1.15
  return {kid, face: joy ? turned(toward(A, GOAL), toward(E, me), smooth((t - 1.5) / 0.8)) : turned(face0, toward(A, GOAL), smooth(t / 0.4)), ball: p3(b.u, y, b.v), pals: [{at: lerp2(mate, {u: E.u - 0.85, v: E.v + 0.35}, smooth((t - 1.2) / 1.1)), face: toward(mate, E), joy}, {at: foe, face: toward(foe, GOAL)}, {/* (he goes the wrong way) */ at: {u: KEEPER.u, v: keeper.at.v + 0.55 * smooth((k - 0.3) / 0.5)}, face: -Math.PI / 2}], kick: t > 0.25 && t < 0.65, joy}
}

/* ─── the hand ─── */
function input(s: EarS, i: Touch3): ActCue[] {
  if (i.aspect) s.aspect = i.aspect
  if (s.done || s.phase === 'half') { s.down = false; return [] }
  if (i.k === 'down') { s.down = true; s.auto = false; s.touched = true; s.btn = 0; s.go = 0; s.at = {...i.p}; s.want = s.u; return ['flap'] }
  if (i.k === 'up') { s.down = false; if (s.v === 'side') s.want = s.u; return [] }
  if (!s.down) return []
  const dx = i.p.x - s.at.x, dy = i.p.y - s.at.y; s.at = {...i.p}
  if (s.v === 'side') { s.want = clamp(s.want + dx * (s.aspect < 1 ? 8.5 : 11), Math.max(-EAR.reach, s.u - 1.6), Math.min(EAR.reach, s.u + 1.6)); return [] }
  return pull(s, dy / EAR.pull)
}
const pull = (s: EarS, by: number): ActCue[] => { const was = s.w; s.w = clamp(s.w - by); if (was > 0.5 && s.w <= 0.5 && !s.first) s.first = s.t; return was > 0.5 && s.w <= 0.5 ? ['tick'] : [] }
/** the way without drawing: he looks up by himself when they look for him, and nobody hears the end of anything. A finger or a key takes it back */
const tap = (s: EarS): ActCue[] => { if (s.done || s.phase === 'half') return []; s.assist = s.auto = true; s.touched = true; s.down = false; s.btn = 0; s.go = 0; s.nudge = 0; return ['flap'] }
/** by the button: one press takes the wire out, and it climbs again as it does under a finger; on the line he walks while it is held */
function press(s: EarS, id: string, on: boolean): ActCue[] {
  // (the keyboard has all three of them in both versions)
  if (s.done || s.phase === 'half' || (id === 'eyes') !== (s.v === 'ear')) return []; s.touched = true; s.auto = false
  if (id === 'eyes') { s.btn = on ? 1 : 0; return on ? ['flap'] : [] }
  s.go = on ? (id === 'left' ? -1 : 1) : 0; if (!on) s.want = s.u; return on ? ['step'] : []
}
/** he looks at them now (on the line: he is level with them) */
export const looking = (s: EarS): boolean => (s.v === 'side' ? Math.abs(s.u - playOf(s).kid.u) < EAR.near : s.w < 0.5)
/** 0 … 1: how far the voice has climbed */
export const climbing = (s: EarS): number => (!climbs(s) ? 0 : s.phase === 'tell' ? 0.35 + 0.65 * smooth(s.pt / EAR.tell) : s.phase === 'eyes' ? (s.pt < EAR.said ? 1 : clamp(1 - (s.pt - EAR.said) / 1.2)) : 0)

function step(s: EarS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.pt += dt; s.clk += dt; const live = s.phase !== 'half', was = s.w
  if (s.v === 'ear') {
    if (!live) s.w = near(s.w, 0, dt * 1.6)
    else if (s.auto) s.w = near(s.w, s.phase === 'eyes' || s.phase === 'tell' || (s.phase === 'deed' && s.found[s.i]) ? 0 : 0.75, dt * 2.2)
    else {
      const holds = s.down || s.btn > 0, c = climbing(s) * (s.pt < EAR.said || s.phase === 'tell' ? 1 : 0)
      s.w = clamp(s.w + dt * (EAR.slip[holds ? 0 : 1] + c * EAR.tug[holds ? 0 : 1] * (1 + 0.1 * s.lv)))
      // a press is one pull: the whole way in a third of a second, and then the wire climbs under it
      if (s.btn > 0) { const k = Math.min(dt / 0.34, s.btn); s.btn = Math.max(1e-6, s.btn - k); if (s.btn > 1e-5) ev.push(...pull(s, k)) }
      if (s.nudge > 0) { s.nudge -= dt; s.w = near(s.w, 0.06, dt * 3) }
    }
    if (was <= 0.5 && s.w > 0.5 && live) ev.push('knob')
  } else if (live) {
    const kid = playOf(s).kid.u; if (s.auto) s.want = kid; else if (s.go) s.want = clamp(s.u + s.go, -EAR.reach, EAR.reach)
    s.u = near(s.u, s.want, dt * EAR.walk * (s.auto ? 0.95 : 1))
  }
  if (live) { s.of += dt; if (looking(s)) s.watched += dt }
  if (s.phase === 'run') { if (s.pt >= runS(s)) { go(s, 'tell'); if (climbs(s) && s.w > 0.5) ev.push('crowd-murmur') } else if (Math.floor(s.pt * 1.55) !== Math.floor((s.pt - dt) * 1.55) && s.w < 0.6) ev.push('bounce') }
  else if (s.phase === 'tell') { if (s.pt >= EAR.tell) { go(s, 'eyes'); s.held = 0 } }
  else if (s.phase === 'eyes') {
    if (!s.found[s.i]) { s.held = looking(s) ? s.held + dt : Math.max(0, s.held - dt * 4); if (s.held >= EAR.need) { s.found[s.i] = true; ev.push(`note-${2 + s.i * 2}` as ActCue) } }
    // the end of the sentence: to whoever is still in there
    if (climbs(s) && s.pt >= EAR.said && s.pt - dt < EAR.said) { s.tried++; if (s.w > 0.5) { s.heard++; s.said = s.t; ev.push('crowd-groan') } }
    if (s.pt >= eyesS(s)) { s.found[s.i] = !!s.found[s.i]; go(s, 'deed') }
  } else if (s.phase === 'deed') {
    const at = [0.3, 0.9, 0.6, 0.45][s.i]!; if (s.pt >= at && s.pt - dt < at) ev.push('kick')
    // whoever stands on the line with nothing in his ear sees it go in wherever he is on it
    if (s.i === 3 && s.pt >= 1.2 && s.pt - dt < 1.2) s.saw = s.v === 'side' || looking(s)
    const oh = [1.0, 1.1, 1.3, 1.25][s.i]!; if (s.pt >= oh && s.pt - dt < oh) ev.push(s.i === 3 ? 'crowd-roar' : 'clap')
    // once, the first time he missed one: her elbow
    if (s.v === 'ear' && !s.auto && !s.found[s.i] && s.i < 3 && !s.found.slice(0, s.i).includes(false) && s.pt >= 1.5 && s.pt - dt < 1.5) { s.nudge = 1.1; ev.push('step') }
    if (s.pt >= EAR.deed) { if (s.i >= EAR.looks - 1) { go(s, 'half'); s.down = false; s.btn = 0; s.go = 0; ev.push('whistle') } else { s.i++; go(s, 'run') } }
  } else if (s.pt >= EAR.half) { s.done = true; ev.push('objective') }
  return ev
}
const go = (s: EarS, p: Phase) => { s.phase = p; s.pt = 0 }
export const foundN = (s: Pick<EarS, 'found'>): number => s.found.filter(Boolean).length
/** every look answered (`both`: and he heard how one of the sentences ended; `level`: on the line without a wire), all but one, half of them, or hardly any */
export const howWatched = (s: EarS): 'both' | 'all' | 'level' | 'most' | 'some' | 'few' => { const n = foundN(s); return n >= EAR.looks ? (s.v === 'side' ? 'level' : s.heard ? 'both' : 'all') : n === 3 ? 'most' : n === 2 ? 'some' : 'few' }
const few = (s: EarS) => foundN(s) < 2
export const earStars = (s: EarS): Stars => capped(s, (s.phase !== 'half' ? 0 : !s.touched ? 0 : {both: 3, all: 3, level: 3, most: 2, some: 2, few: 1}[howWatched(s)]) as Stars)

/* ─── the picture ─── */
/** the lens stands at his left shoulder and does not move: it turns from his ear to them, and what he does not look at goes soft */
// (a step to the side of his shoulder while he watches; a little nearer to it with the wire in, so that the small one stays in the corner of the picture)
const LENS = p3(-1.0, 1.62, -0.95), BY_EAR = p3(-0.87, 1.62, -0.95)
const EARVIEW = p3(0.64, 1.5, 1.57)
const ahead = (from: L3, to: L3, d: number): L3 => { const q = {u: to.u - from.u, y: to.y - from.y, v: to.v - from.v}, n = Math.hypot(q.u, q.y, q.v) || 1; return p3(from.u + (q.u / n) * d, from.y + (q.y / n) * d, from.v + (q.v / n) * d) }
export function earCam(s: EarS, aspect: number): ArenaCam {
  const tall = aspect < 1, q = playOf(s), shoots = s.phase === 'deed' && s.i === 3 ? smooth((s.pt - 0.42) / 0.3) * (1 - smooth((s.pt - 1.5) / 0.45)) : 0, home = came(s)
  // (from beside him, not from behind: his back was over the very child he looks at)
  if (s.v === 'side') { const mid = lerp(lerp(s.u + 1.3, q.kid.u, 0.5), s.u + 0.45, home); return {at: p3(s.u - 1.9, 2.05, -3.4), look: p3(lerp(mid, q.ball.u + 0.6, shoots), 0.85, lerp(3, q.ball.v, shoots)), fov: (tall ? 55 : 36) - 6 * shoots - 6 * home, rate: 6} }
  const w = smooth(s.w), at = lerp2(lerp2(q.kid, q.ball, shoots), {u: HOME.u + 0.1, v: HOME.v}, home), kid = p3(at.u, lerp(0.72, 0.95, home), at.v), from = p3(lerp(LENS.u, BY_EAR.u, w), LENS.y, LENS.v), a = ahead(from, kid, 3), b = ahead(from, EARVIEW, 3), c = climbing(s) * w
  return {at: from, look: p3(lerp(a.u, b.u, w), lerp(a.y, b.y, w), lerp(a.v, b.v, w)), fov: lerp((tall ? 33 : 25) + 5 * shoots + 17 * home, (tall ? 58 : 40) - 3 * c, w), rate: 12}
}
/** the ear on the lens's side, and where the hand with the wire rests while he watches: low by his belt, under the glass (it came in from the edge like nobody's) */
export const EAR_AT = p3(-0.1, 1.63, 0.03)
const CHEST = p3(-0.16, 0.86, 0.17), SET = p3(0.13, 1.16, 0.27)
/** where the small one stands at half-time, after the run to the line */
const HOME = {u: -0.5, v: 1.1}
const came = (s: EarS) => (s.phase === 'half' ? smooth((s.pt - 0.15) / 1.7) : 0)
function hero(s: EarS): ArenaActor {
  const q = playOf(s), half = s.phase === 'half', k = came(s), hu = s.u
  const kid = half ? lerp2(q.kid, {u: hu + HOME.u, v: HOME.v}, k) : q.kid, eye = clamp(wrap(toward({u: hu, v: 0}, kid)), -1, 1), w = smooth(s.w), v = s.v === 'side' && !half ? s.want - s.u : 0, walks = Math.abs(v) > 0.06
  const mood = half ? (few(s) ? 'surprised' as const : 'laugh' as const) : s.phase === 'deed' && s.found[s.i] && s.pt > 0.9 ? 'smile' as const : climbing(s) > 0.4 && s.w > 0.5 ? 'worried' as const : 'neutral' as const
  const face = walks ? -Math.sign(v) * 1.15 : 0
  return {at: p3(hu, 0, 0), face, pose: {speed: walks ? Math.min(EAR.walk, 1.2 + Math.abs(v) * 2) : 0, mood, lean: half ? 0.1 * k : 0.02, lookDown: half ? 0.42 * k : lerp(0.14, 0.05 + 0.1 * climbing(s), w), lookY: walks ? clamp(eye - face, -1.1, 1.1) : lerp(eye, -0.22, w),
    ...(s.v === 'ear' ? {grip: 0.55, reachL: p3(lerp(CHEST.u, EAR_AT.u, w), lerp(CHEST.y, EAR_AT.y, w), lerp(CHEST.v, EAR_AT.v, w) + 0.1 * Math.sin(Math.PI * w)), reachR: SET} : {})}}
}
/** how fast somebody goes, from where he is a moment later */
const pace = (s: EarS, of: (p: Play) => P2): number => { const a = of(playOf(s)), b = of(playOf({...s, pt: s.pt + 0.05})); return Math.min(3.6, Math.hypot(a.u - b.u, a.v - b.v) / 0.05) }
const hands = (p: {at: P2; face: number; joy?: boolean}, i: number, v: number): Partial<ArenaActor['pose']> => {
  if (i === 2) return {reachR: p3(p.at.u + 0.3, 0.68, p.at.v - 0.24), reachL: p3(p.at.u + 0.3, 0.68, p.at.v + 0.24)}
  if (p.joy || v > 0.15) return {}
  const c = Math.cos(p.face), n = Math.sin(p.face), at = (side: number, f: number) => p3(p.at.u - side * c - f * n, 0.64, p.at.v - side * n + f * c); return {reachL: at(0.2, 0.04), reachR: at(-0.2, 0.07)}
}
function cast(s: EarS): (ArenaActor & {who: string})[] {
  const q = playOf(s), half = s.phase === 'half', k = came(s), home = {u: s.u + HOME.u, v: HOME.v}, at = half ? lerp2(q.kid, home, k) : q.kid, over = half && k > 0.97
  const looks = s.phase === 'eyes' ? 1 : s.phase === 'tell' ? smooth((s.pt - 0.15) / 0.9) : s.phase === 'deed' ? 1 - smooth(s.pt / 0.3) : 0, me = toward(at, {u: s.v === 'side' ? s.u : 0, v: 0}), face = half ? turned(q.face, toward(at, {u: s.u, v: 0}), smooth(s.pt / 0.35)) : q.face
  const seen = !!s.found[s.i], out: (ArenaActor & {who: string})[] = [{who: 'kid', at: p3(at.u, 0, at.v), face, pose: {speed: half ? (over ? 0 : 2.6) : pace(s, p => p.kid), gesture: q.kick ? 'kick' : null, celebrate: q.joy && !half, joy: 0.8, effort: 0.3, panting: over,
    mood: half ? 'laugh' : looks > 0.6 && seen ? 'smile' : q.joy ? 'laugh' : 'neutral', lookDown: half ? -0.36 * k : looks > 0.02 ? -0.12 * looks : s.phase === 'run' ? 0.18 : 0.08, ...(looks > 0.02 && !half ? {lookY: clamp(wrap(me - face) * looks, -1.15, 1.15)} : {})}}]
  q.pals.forEach((p, i) => out.push({who: `small:${i}`, at: p3(p.at.u, 0, p.at.v), face: p.face, pose: {speed: half ? 0 : pace(s, x => x.pals[i]!.at), mood: p.joy ? 'laugh' : 'neutral', celebrate: !!p.joy && !half, joy: 0.7, crouch: i === 2 ? 0.25 : 0, /* in goal: both hands out in front of him; the others wait with their arms down */ ...hands(p, i, half ? 0 : pace(s, x => x.pals[i]!.at))}}))
  // Batya, on his other side; her elbow is the only thing that ever takes the wire out for him
  const at0 = s.v === 'side' ? {u: 5.1, v: -0.1} : {u: 0.86, v: 0.12}, n = s.nudge > 0 ? Math.sin(Math.PI * clamp(1.1 - s.nudge)) : 0
  out.push({who: 'neighbour', at: p3(at0.u, 0, at0.v), face: s.nudge > 0 ? 0.7 : half ? 0.35 : toward(at0, q.kid) * 0.7, pose: {speed: 0, mood: q.joy || half ? 'laugh' : 'warm', celebrate: q.joy && !half, ...(n > 0.05 ? {reachR: p3(lerp(0.6, 0.24, n), 1.12, 0.16)} : {})}})
  return out
}
const scene = (s: EarS): EarScene => { const q = playOf(s); return {k: 'ear', v: s.v, phase: s.phase, pt: s.pt, i: s.i, w: s.v === 'ear' ? smooth(s.w) : 0, climb: climbing(s), ball: q.ball, look: s.phase === 'eyes' ? 1 : 0, got: clamp(s.held / EAR.need) * (s.phase === 'eyes' ? 1 : 0), clk: s.clk, still: s.still, done: s.done} }

const shot = (sec: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s: sec, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
function entry(s: EarS): FilmShot[] {
  const c = earCam(s, s.aspect), tall = s.aspect < 1, kid = playOf(s).kid
  return [
    // a small pitch in a winter morning, from low on the line: boots, breath, a shirt a size too big
    shot(1.9, [p3(-2.3, 0.75, 1.6), p3(kid.u + 0.3, 0.75, kid.v), tall ? 50 : 34], [p3(-1.7, 0.85, 1.9), p3(kid.u + 0.4, 0.75, kid.v), tall ? 47 : 32], 'whistle'),
    // him, from the pitch: beside her, with (or without) a wire in his ear
    shot(1.9, [p3(-0.6, 1.5, 3.3), p3(0.44, 1.36, 0), tall ? 46 : 31], [p3(-0.5, 1.52, 2.95), p3(0.42, 1.4, 0), tall ? 46 : 31], s.v === 'ear' ? 'knob' : 'step'),
    shot(1.7, [p3(-1.05, 1.9, -1.9), p3(0.4, 1.2, 2.2), tall ? 54 : 38], [c.at, c.look, c.fov], 'crowd-murmur'),
  ]
}
function exit(s: EarS, h: L3, good: boolean): FilmShot[] {
  const tall = s.aspect < 1, u = h.u
  // seen: over the small one's shoulder, up at his face. Not seen: over his, down at theirs, looking at the wire
  return good ? [shot(6, [p3(u - 1.6, 1.18, 2.1), p3(u + 0.02, 1.32, 0.2), tall ? 46 : 31], [p3(u - 1.45, 1.2, 1.95), p3(u + 0.02, 1.34, 0.2), tall ? 44 : 30])]
    : [shot(6, [p3(u - 1.05, 1.5, -0.85), p3(u - 0.38, 1.03, 1.0), tall ? 48 : 33], [p3(u - 0.95, 1.46, -0.7), p3(u - 0.38, 1.02, 1.0), tall ? 46 : 32])]
}

const K = 'story.act3d.ear'
const WORDS: PlugWords = {
  'story.act.one-ear.title': 'One ear',
  'story.act.one-ear.cut.1': 'Their match',
  'story.act.one-ear.cut.2': 'Yours is on at the same hour',
  'story.act.one-ear.cut.3': 'They keep looking for you',
  'story.act.one-ear.story.both': 'One ear there, both eyes here. Nobody else on that line managed it.',
  'story.act.one-ear.story.all': 'Half-time. Every time they looked along the line, you were looking back.',
  'story.act.one-ear.story.most': 'Half-time. Nearly every time they looked, you were looking back.',
  'story.act.one-ear.story.some': 'Half-time. Twice they looked and there you were. Twice the others had to tell you.',
  'story.act.one-ear.story.few': 'Half-time. The others told you what they did. There’s a second half.',
  'story.act.one-ear.story.level': 'Half-time. Wherever they ran, you were already standing there.',
  // the same line, without a wire: he only walks it
  'story.act.one-ear.title.side': 'Along the line',
  'story.act.one-ear.cut.2.side': 'Nothing in your ears today',
  'story.act.one-ear.touch.side': 'Slide to walk the line. Be level with them when they look.',
  'story.act.one-ear.detail.side': 'Slide and you walk along the line. They stop the ball before every kick and look straight across: be standing there.',
  'story.act3d.do.one-ear.side': 'Be there when they look',
  'story.act3d.how.ear.side': 'Slide to walk the line. Be level with them when they look.',
  'story.act3d.tap.ear.side': 'Walk it for me',
  'story.act3d.do.one-ear': 'Be looking when they look',
  'story.act3d.how.ear': 'Pull down to watch them. Let go, and the voice in your ear takes you.',
  'story.act3d.tap.ear': 'Watch them for me',
  'story.act3d.score.ear': 'looks answered',
  'story.act3d.stat.ear.eyes': 'Your eyes on them: {n} seconds of {of}',
  'story.act3d.stat.ear.level': 'Level with them: {n} seconds of {of}',
  [`${K}.goal.watch`]: 'Eyes on them', [`${K}.goal.look`]: 'They’re looking for you', [`${K}.goal.walk`]: 'Stay level with them', [`${K}.goal.half`]: 'Half-time',
  [`${K}.hint`]: 'Their shoulders turn before their eyes do.',
  [`${K}.ctl.eyes`]: 'Eyes on them', [`${K}.ctl.left`]: 'Left', [`${K}.ctl.right`]: 'Right',
  [`${K}.say.air.0`]: '“…nobody in here has sat down yet…”',
  [`${K}.say.air.2`]: '“…still no end to it. Listen to them…”',
  [`${K}.say.climb.1`]: '“…he’s through, he’s round him, he’s…”',
  [`${K}.say.climb.3`]: '“…it drops for him, he hits, it’s…”',
  [`${K}.say.said.1`]: '“…over! Over the bar!”',
  [`${K}.say.said.3`]: '“…off the post! How did that stay out?”',
  [`${K}.say.miss.0`]: '“Did you see that pass?”',
  [`${K}.say.miss.1`]: '“Where did that turn come from?”',
  [`${K}.say.miss.2`]: '“Right through his legs!”',
  [`${K}.say.miss.3`]: '“It’s in! Did you see it?”',
  [`${K}.say.elbow`]: '“The radio won’t look for you.”',
  [`${K}.say.half.seen`]: '“I looked. You were looking.”',
  [`${K}.say.half.goal`]: '“You saw it go in! I saw you!”',
  [`${K}.say.half.told`]: '“It went in! Did they tell you?”',
  [`${K}.say.half.few`]: '“So who’s winning?”',
  'story.act.cue.ear-pull': 'Pull down: eyes on them', 'story.act.cue.ear-now': 'They’re looking for you', 'story.act.cue.ear-walk': 'Slide: walk along with them', 'story.act.cue.ear-level': 'Get level with them',
}
/** the voice in the wire (nobody else hears it), the line of parents, her, and at the end the small one */
function say(s: EarS): {key: string; who: string} | null {
  if (s.phase === 'half') { if (s.pt < 1.5) return null; const h = howWatched(s); return {key: `${K}.say.half.${h === 'few' && !s.saw ? 'few' : h === 'few' || h === 'some' || h === 'most' ? (s.saw ? 'goal' : 'told') : 'seen'}`, who: 'kid'} }
  if (s.nudge > 0 || (s.phase === 'run' && s.nudge < 0 && s.pt < 1.1 && s.i && !s.found[s.i - 1] && !s.found.slice(0, s.i - 1).includes(false))) return {key: `${K}.say.elbow`, who: 'batya'}
  if (s.v === 'ear' && s.t - s.said < 1.15) return {key: `${K}.say.said.${s.i}`, who: 'radio'}
  // (nobody tells him what he is looking at)
  if (s.phase === 'deed' && !s.found[s.i] && !(s.v === 'ear' && s.w < 0.5)) return s.pt > [1.0, 1.0, 1.25, 1.25][s.i]! ? {key: `${K}.say.miss.${s.i}`, who: 'parents'} : null
  if (s.v !== 'ear' || s.w <= 0.5) return null
  if (climbs(s) && (s.phase === 'tell' || (s.phase === 'eyes' && s.pt < EAR.said))) return {key: `${K}.say.climb.${s.i}`, who: 'radio'}
  return s.phase === 'run' && !climbs(s) && s.pt > 0.7 ? {key: `${K}.say.air.${s.i}`, who: 'radio'} : null
}
const goal = (s: EarS): string => (s.phase === 'half' ? 'half' : s.phase === 'eyes' ? 'look' : s.v === 'side' ? 'walk' : 'watch')

export const EAR_PLUG = plug<EarS>({
  id: EAR_ID, kind: 'ear', home: 'street', family: 'record', calm: true, track: 'maps-of-copper-and-clay', demo: 1e9, words: WORDS, cancel: s => { s.down = false; s.btn = 0; s.go = 0; s.want = s.u },
  guide: ['Watch', 'Pull down to watch them. Let go, and the voice in your ear takes you.', 'Pull down and the wire leaves your ear. Before every kick they look for you: be looking. Sometimes the voice breaks off just then. Stay for the end, or look up.'],
  controls: [{id: 'left', label: `${K}.ctl.left`, hold: true, keys: ['ArrowLeft', 'a']}, {id: 'eyes', label: `${K}.ctl.eyes`, hold: true, keys: ['ArrowDown', ' ', 'Enter']}, {id: 'right', label: `${K}.ctl.right`, hold: true, keys: ['ArrowRight', 'd']}],
  shows: (s, id) => s.phase !== 'half' && (id === 'eyes') === (s.v === 'ear'),
  press, value: (s, id) => (id === 'eyes' ? 1 - s.w : null),
  cue: (s, L) => s.phase === 'half' ? {line: ''} : s.v === 'side' ? (s.auto ? {line: ''} : !s.touched || s.t < 2.4 ? {line: L('ear-walk')} : (s.phase === 'tell' || s.phase === 'eyes') && !looking(s) ? {line: L('ear-level'), hot: true} : {line: ''})
    : s.auto ? {line: ''} : !s.first ? {line: L('ear-pull')} : s.phase === 'eyes' && s.w > 0.5 && !climbs(s) ? {line: L('ear-now'), hot: true} : {line: ''},
  count: () => null,
  stat: s => ({key: `story.act3d.stat.ear.${s.v === 'side' ? 'level' : 'eyes'}`, vars: {n: String(Math.round(s.watched)), of: String(Math.round(s.of))}}),
  entry, exit,
  // the big ground is as loud as it is near his ear, and louder when the voice climbs; the small one has only what is kicked and shouted in it
  air: (s, phase) => (s.v === 'side' ? null : phase !== 'play' ? {name: 'crowd-real-murmur', level: 0.1} : {name: 'crowd-real-murmur', level: 0.03 + (0.3 + 0.3 * climbing(s)) * s.w * s.w}),
  mouth: who => (who === 'kid' ? 1.5 : 1.9),
  def: {
    kind: 'ear', start, step, input, tap, stars: earStars,
    result: s => resultOf(earStars(s), s.phase !== 'half' ? {} : {'act:ear:watched': howWatched(s)}),
    words: s => ({goal: `${K}.goal.${goal(s)}`, hint: `${K}.hint`}),
    say, meter: s => clamp((s.i + (s.phase === 'run' ? 0.1 : s.phase === 'tell' ? 0.4 : s.phase === 'eyes' ? 0.6 : 0.9)) / EAR.looks), plane: () => null, scene, hero: s => hero(s), cast: s => cast(s), cam: earCam, score: s => foundN(s), clock: () => 8 * 60 + 30,
  },
})
