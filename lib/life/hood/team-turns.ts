/**
 * LIFE · the hood — HIS OWN MATCH, SEEN (rules life-the-turn-is-seen, life-football-is-the-spine; 28.12.2026). At fifteen he is on
 * the other side of the rail for one morning: the bench, the first ball that comes to him, the same run again, the forward he has
 * to stop, the shirt that is not his. Each of the five asked him something about a match nobody could see. Pure.
 */
import type {Film, FilmActor, FilmCam, FilmPose, Geo, Shot, V} from './film'
import {add, at3, ease, faceTo, flow, mix, tallOf} from './triumph'

export type TeamTurnId = 'turn-bench' | 'turn-first' | 'turn-again' | 'turn-stop' | 'turn-loan' | 'turn-folder'
export const TEAM_TURN_IDS: readonly TeamTurnId[] = ['turn-bench', 'turn-first', 'turn-again', 'turn-stop', 'turn-loan', 'turn-folder']
/** how far ahead of him each needs ground (metres) */
export const TEAM_ROOM: Readonly<Record<TeamTurnId, number>> = {'turn-bench': 3.9, 'turn-first': 3.5, 'turn-again': 4.2, 'turn-stop': 3.3, 'turn-loan': 1.6, 'turn-folder': 1.6}

type More = FilmActor & {who: string}
const BALL_R = 0.11
export const COACH = 1.8
/** a place of theirs: `d` ahead of him, `a` to the lens's side */
export const spot = (g: Geo, d: number, a: number): V => add(add(g.H, g.d, d), g.a, a)
/** over his shoulder: `b` behind him, `s` to the lens's side, at `y` of his height, on `at` */
export const eye = (g: Geo, b: number, s: number, y: number, at: V, ly: number, fov: number): FilmCam => { const p = spot(g, -b, s); return {x: p.x, y: y * tallOf(g), z: p.z, lx: at.x, ly, lz: at.z, fov: g.tall ? fov : fov - 15} }
/** what a hand is on: `out` before him, `r` to his right, `y` up */
export const hand = (p: V, face: number, out: number, r: number, y: number) => { const f = {x: Math.sin(face), z: Math.cos(face)}; return at3(add(add(p, f, out), {x: -f.z, z: f.x}, r), y) }
export const ballAt = (p: V, up = 0) => ({id: 'ball' as const, up: 0, at: at3(p, BALL_R + up)})

/* ── a boy down by the far side, and a man who looks along the bench ── */
export const DOWN = (g: Geo): V => spot(g, 3.6, 0.1)
export const COACH_BENCH = (g: Geo): V => spot(g, 2.1, 0.98)
const hurt = (g: Geo, k: number): More => { const p = DOWN(g), f = faceTo(p, g.H) + 0.5, rock = 0.03 * Math.sin(k * 8); return {who: 'boy:2', ...p, face: f, pose: {mood: 'worried', kneel: 1, bend: 0.3, lookDown: 0.5, handR: hand(p, f, 0.26 + rock, 0.06, 0.36), handL: hand(p, f, 0.28 + rock, -0.05, 0.28), grip: 0.6}} }
const helper = (g: Geo): More => { const p = spot(g, 3.75, -0.62); return {who: 'boy:3', ...p, face: faceTo(p, DOWN(g)), pose: {mood: 'worried', bend: 0.34, look: at3(DOWN(g), 0.7), handR: at3(DOWN(g), 0.98)}} }
const coach = (g: Geo, p: V, face: number, pose: FilmPose): FilmActor => ({...p, face, pose: {mood: 'neutral', ...pose}})
const BENCH: readonly Shot[] = [
  {dur: 2.6, glide: true, cue: 'whistle', caption: 'sp.md20-bench.turn.1', at: (k, g) => { const C = COACH_BENCH(g)
    return {cam: eye(g, mix(1.4, 1.25, ease(k)), 0.52, 1.05, add(DOWN(g), g.a, 0.25), 0.72, 56), hero: {...g.H, face: faceTo(g.H, DOWN(g)), pose: {mood: 'surprised', look: at3(DOWN(g), 0.6)}}, other: coach(g, C, faceTo(C, DOWN(g)), {look: at3(DOWN(g), 0.6)}), more: [hurt(g, k), helper(g)]} }},
  {dur: 2.4, glide: true, caption: 'sp.md20-bench.turn.2', at: (k, g) => { const C = COACH_BENCH(g), e = ease(k / 0.45), away = spot(g, -0.6, -3.4), sweep = ease((k - 0.35) / 0.65), on = {x: mix(away.x, g.H.x, sweep * 0.55), z: mix(away.z, g.H.z, sweep * 0.55)}, f0 = faceTo(C, DOWN(g)), f1 = faceTo(C, {x: mix(away.x, g.H.x, 0.5), z: mix(away.z, g.H.z, 0.5)})
    return {cam: eye(g, mix(1.25, 0.95, e), mix(0.52, 0.42, e), mix(1.05, 1.0, e), {x: mix(DOWN(g).x + g.a.x * 0.25, C.x, e), z: mix(DOWN(g).z + g.a.z * 0.25, C.z, e)}, mix(0.72, 1.38, e), mix(56, 48, e)),
      hero: {...g.H, face: turned(faceTo(g.H, DOWN(g)), faceTo(g.H, C), e), pose: {mood: 'neutral', look: at3(C, 1.6)}}, other: coach(g, C, turned(f0, f1, e), {look: at3(on, 1.45)}), more: [hurt(g, k), helper(g)]} }},
  {dur: 2, glide: true, caption: 'sp.md20-bench.turn.3', at: (k, g) => { const C = COACH_BENCH(g), away = spot(g, -0.6, -3.4), mid = {x: mix(away.x, g.H.x, 0.55), z: mix(away.z, g.H.z, 0.55)}, e = ease(k / 0.4)
    return {cam: eye(g, mix(0.95, 0.72, ease(k)), 0.42, 1.0, C, 1.38, mix(48, 44, ease(k))), hero: {...g.H, face: faceTo(g.H, C), pose: {mood: 'surprised', look: at3(C, 1.62)}},
      other: coach(g, C, turned(faceTo(C, {x: mix(away.x, g.H.x, 0.5), z: mix(away.z, g.H.z, 0.5)}), faceTo(C, g.H), e), {look: at3({x: mix(mid.x, g.H.x, e), z: mix(mid.z, g.H.z, e)}, 0.93 * tallOf(g))}), more: [hurt(g, k), helper(g)]} }},
]
export function turned(a: number, b: number, k: number): number { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k }

/* ── it comes to him again, faster; and what he does with it is being written down ── */
export const PASSER = (g: Geo): V => spot(g, 3.4, 0.05)
export const COACH_LINE = (g: Geo): V => spot(g, 1.75, 1.05)
/** the notebook, open in his left hand, and what the right one does to it */
export const writes = (g: Geo, face: number, t: number, look: number): FilmPose => { const C = COACH_LINE(g); return {handL: hand(C, face, 0.31, -0.07, 1.16), handR: hand(C, face, 0.3, 0.03 + 0.02 * Math.sin(t * 14), 1.19 + 0.008 * Math.sin(t * 19)), pinch: 0.8, grip: 0.4, look: look > 0.5 ? at3(g.H, 0.9 * tallOf(g)) : hand(C, face, 0.34, 0, 1.12)} }
export const AT_FOOT = (g: Geo): V => spot(g, 0.36, 0.04)
const passer = (g: Geo, k: number): More => { const p = PASSER(g); return {who: 'boy:2', ...p, face: faceTo(p, g.H), pose: {mood: 'neutral', bend: 0.24 * ease(k / 0.24) * (1 - ease((k - 0.34) / 0.3)), look: at3(g.H, 0.5)}} }
const FIRST: readonly Shot[] = [
  {dur: 2.6, glide: true, marks: [{at: 0.72, cue: 'bounce'}, {at: 1.62, cue: 'bounce'}], caption: 'sp.md21-first-touch.turn.1', at: (k, g) => { const q = ease((k - 0.27) / 0.36), a = add(PASSER(g), g.d, -0.34), b = AT_FOOT(g), C = COACH_LINE(g)
    return {thing: ballAt({x: mix(a.x, b.x, q), z: mix(a.z, b.z, q)}, 0.1 * Math.abs(Math.sin(q * Math.PI * 3)) * (1 - q)), cam: eye(g, 1.5, 0.5, 1.04, spot(g, 2.4, 0.12), 0.55, 58), hero: {...g.H, face: faceTo(g.H, PASSER(g)), pose: {mood: 'surprised', bend: 0.2, look: at3({x: mix(a.x, b.x, q), z: mix(a.z, b.z, q)}, 0.2)}},
      other: coach(g, C, faceTo(C, g.H), {look: at3(g.H, 0.6)}), more: [passer(g, k)]} }},
  {dur: 2.7, glide: true, cue: 'page', caption: 'sp.md21-first-touch.turn.2', at: (k, g) => { const C = COACH_LINE(g), f = faceTo(C, g.H), e = ease(k / 0.5), up = ease((k - 0.62) / 0.2)
    return {thing: {id: 'slip', up: 0, of: 'other'}, cam: eye(g, mix(1.5, 0.95, e), mix(0.5, 0.36, e), mix(1.04, 1.0, e), {x: mix(spot(g, 2.4, 0.12).x, C.x, e), z: mix(spot(g, 2.4, 0.12).z, C.z, e)}, mix(0.55, 1.3, e), mix(58, 48, e)),
      hero: {...g.H, face: turned(faceTo(g.H, PASSER(g)), faceTo(g.H, C), 0.45 * e), pose: {mood: 'neutral', bend: 0.2 * (1 - e), look: at3(C, 1.4)}}, other: coach(g, C, f, writes(g, f, k * 2.7, up)), more: [passer(g, 1)]} }},
]

/* ── the friend comes back for more ── */
export const RUNNER = (g: Geo): V => spot(g, 2.0, 0.5)
export const FAR_BOY = (g: Geo): V => spot(g, 4.0, -0.5)
const farBoy = (g: Geo): More => { const p = FAR_BOY(g); return {who: 'boy:3', ...p, face: faceTo(p, g.H), pose: {mood: 'neutral', look: at3(g.H, 1.3)}} }
const AGAIN: readonly Shot[] = [
  {dur: 2.4, glide: true, caption: 'sp.md22-three-passes.turn.1', at: (k, g) => { const q = Math.min(1, k / 0.72), p = {x: mix(spot(g, 3.5, 0.72).x, RUNNER(g).x, ease(q)), z: mix(spot(g, 3.5, 0.72).z, RUNNER(g).z, ease(q))}, f = faceTo(p, g.H), T = tallOf(g)
    return {thing: ballAt(AT_FOOT(g)), cam: eye(g, 1.4, 0.36, 1.05, RUNNER(g), 1.05, 56), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: 'smile', panting: true, look: at3(p, 0.92 * T)}}, other: {...p, face: f, pose: {speed: q < 1 ? 1.6 : 0, mood: 'laugh', panting: true, speak: k > 0.4 && k < 0.8 ? 0.7 : 0, look: at3(g.H, 0.92 * T), handR: hand(p, f, 0.3, 0.2, mix(0.7, 1.02, ease(k / 0.5)) * T), palm: true}}, more: [farBoy(g)]} }},
  // and he shows where, with a whole arm
  {dur: 2.5, glide: true, caption: 'sp.md22-three-passes.turn.2', at: (k, g) => { const p = RUNNER(g), f = faceTo(p, g.H), T = tallOf(g), e = ease(k / 0.45), to = spot(g, 4.2, 1.5), u = {x: to.x - p.x, z: to.z - p.z}, n = Math.hypot(u.x, u.z), arm = add(p, {x: u.x / n, z: u.z / n}, 0.58), was = hand(p, f, 0.3, 0.2, 1.02 * T)
    return {thing: ballAt(AT_FOOT(g)), cam: eye(g, mix(1.4, 1.05, ease(k)), mix(0.36, 0.3, ease(k)), 1.05, p, mix(1.05, 1.15, ease(k)), mix(56, 52, ease(k))), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: 'smile', panting: true, look: at3(p, 0.92 * T)}},
      other: {...p, face: f, pose: {mood: 'laugh', speak: k > 0.12 && k < 0.45 ? 0.7 : 0, look: k > 0.3 && k < 0.7 ? at3(to, 0.9 * T) : at3(g.H, 0.92 * T), handR: at3({x: mix(was.x, arm.x, e), z: mix(was.z, arm.z, e)}, mix(1.02, 0.9, e) * T), palm: true}}, more: [farBoy(g)]} }},
]

/* ── the last job: he comes at him with the ball ── */
export const FORWARD = (g: Geo): V => spot(g, 1.62, 0.18)
export const HIS_BALL = (g: Geo): V => spot(g, 0.98, 0.26)
const STOP: readonly Shot[] = [
  {dur: 2.6, glide: true, marks: [{at: 0.5, cue: 'bounce'}, {at: 1.5, cue: 'bounce'}], caption: 'sp.md23-defend.turn.1', at: (k, g) => { const q = ease(k / 0.85), p = spot(g, mix(3.2, 1.62, q), 0.18 - 0.34 * Math.sin(q * Math.PI)), dip = ease((k - 0.45) / 0.25), f = faceTo(p, g.H), T = tallOf(g), b = {x: mix(add(p, g.d, -0.5).x, HIS_BALL(g).x, ease((k - 0.6) / 0.4)), z: mix(add(p, g.d, -0.5).z, HIS_BALL(g).z, ease((k - 0.6) / 0.4))}
    return {thing: ballAt(b), cam: eye(g, 1.35, 0.6, 1.0, spot(g, 1.7, 0.1), 0.86, 58), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: 'worried', bend: 0.22, look: at3(p, 0.6)}}, other: {...p, face: f + 0.3 * dip, pose: {speed: k < 0.85 ? 1.5 : 0, mood: 'smile', bend: 0.24 * dip, look: at3(g.H, 0.8 * T)}}} }},
  {dur: 2.5, glide: true, caption: 'sp.md23-defend.turn.2', at: (k, g) => { const e = ease(k), p = FORWARD(g), T = tallOf(g), at = {x: mix(spot(g, 1.7, 0.1).x, HIS_BALL(g).x, e), z: mix(spot(g, 1.7, 0.1).z, HIS_BALL(g).z, e)}
    return {thing: ballAt(HIS_BALL(g)), cam: eye(g, mix(1.35, 1.5, e), mix(0.6, 0.66, e), mix(1.0, 0.72, e), at, mix(0.86, 0.5, e), mix(58, 56, e)), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: 'neutral', bend: 0.24, look: at3(HIS_BALL(g), 0.15)}}, other: {...p, face: faceTo(p, g.H) + 0.3, pose: {mood: 'smile', bend: 0.24, look: at3(g.H, 0.8 * T)}}} }},
]

/* ── the shirt is in his hands, and the bag is open ── */
export const KITMAN = (g: Geo): V => spot(g, 1.2, 0.12)
export const shirtHeld = (g: Geo, y = 0.66, out = 0.24): FilmPose => { const f = faceTo(g.H, KITMAN(g)), T = tallOf(g); return {handR: hand(g.H, f, out, 0.1, y * T), handL: hand(g.H, f, out, -0.1, y * T), grip: 0.6} }
export const kitman = (g: Geo, pose: FilmPose): FilmActor => { const p = KITMAN(g); return {...p, face: faceTo(p, g.H), pose: {mood: 'neutral', look: at3(g.H, 0.92 * tallOf(g)), ...pose}} }
const open = (g: Geo, k: number): FilmPose => { const p = KITMAN(g), f = faceTo(p, g.H); return {handR: hand(p, f, mix(0.2, 0.36, k), 0.16, mix(0.82, 1.0, k)), palm: true} }
const LOAN: readonly Shot[] = [
  {dur: 2.4, glide: true, caption: 'sp.md24-shirt-after.turn.1', at: (k, g) => ({thing: {id: 'shirt', up: 0}, cam: eye(g, mix(1.25, 1.1, ease(k)), 0.62, 1.02, spot(g, 0.75, 0.06), 1.2, 58), hero: {...g.H, face: faceTo(g.H, KITMAN(g)), pose: {mood: 'neutral', look: at3(spot(g, 0.3, 0), 1.0), ...shirtHeld(g)}}, other: kitman(g, {...open(g, ease(k / 0.5)), speak: k > 0.1 && k < 0.6 ? 0.6 : 0, look: at3(spot(g, 0.24, 0), 1.1)})})},
  {dur: 2.5, glide: true, caption: 'sp.md24-shirt-after.turn.2', at: (k, g) => ({thing: {id: 'shirt', up: 0}, cam: eye(g, mix(1.1, 0.95, ease(k)), mix(0.62, 0.55, ease(k)), 1.02, spot(g, mix(0.75, 1, ease(k)), 0.08), mix(1.2, 1.34, ease(k)), mix(58, 54, ease(k))), hero: {...g.H, face: faceTo(g.H, KITMAN(g)), pose: {mood: 'worried', look: at3(KITMAN(g), 1.62), ...shirtHeld(g)}}, other: kitman(g, {...open(g, 1), mood: 'warm', speak: k > 0.08 && k < 0.5 ? 0.6 : 0})})},
]

/* ── and a grown man's old evening, in somebody else's folder ── */
export const ASKER = (g: Geo): V => spot(g, 1.24, 0.1)
/** how he holds it: open under his chin (`down` 0), or shut against his chest (1) */
export const folder = (g: Geo, down: number): FilmPose => { const p = ASKER(g), f = faceTo(p, g.H); return {handL: hand(p, f, mix(0.3, 0.19, down), -0.1, mix(1.13, 1.2, down)), handR: hand(p, f, mix(0.31, 0.2, down), 0.1, mix(1.13, 1.1, down)), grip: 0.6} }
const FOLDER: readonly Shot[] = [
  // he reads out of it first, and only then looks up
  {dur: 2.6, glide: true, cue: 'page', caption: 'sp.ul10-interview.turn.1', at: (k, g) => { const P = ASKER(g), T = tallOf(g), up = ease((k - 0.24) / 0.22)
    return {thing: {id: 'book', up: 0, of: 'other'}, cam: eye(g, mix(1.3, 1.16, ease(k)), 0.6, 0.99, spot(g, 0.95, 0.1), 1.26, 58), hero: {...g.H, face: faceTo(g.H, P), pose: {mood: 'neutral', look: at3(spot(g, 0.95, 0.1), mix(1.12, 1.4, up))}}, other: {...P, face: faceTo(P, g.H), pose: {mood: 'neutral', speak: k > 0.34 && k < 0.8 ? 0.6 : 0, look: at3({x: mix(spot(g, 0.95, 0.1).x, g.H.x, up), z: mix(spot(g, 0.95, 0.1).z, g.H.z, up)}, mix(1.05, 0.92 * T, up)), ...folder(g, 0)}}} }},
  {dur: 2.5, glide: true, caption: 'sp.ul10-interview.turn.2', at: (k, g) => { const P = ASKER(g), T = tallOf(g), e = ease(k)
    return {thing: {id: 'book', up: 0, of: 'other'}, cam: eye(g, mix(1.16, 0.98, e), mix(0.6, 0.54, e), 0.99, spot(g, mix(0.95, 1.1, e), 0.1), mix(1.26, 1.38, e), mix(58, 53, e)), hero: {...g.H, face: faceTo(g.H, P), pose: {mood: 'worried', look: at3(P, 1.6)}}, other: {...P, face: faceTo(P, g.H), pose: {mood: 'warm', speak: k > 0.08 && k < 0.5 ? 0.6 : 0, look: at3(g.H, 0.92 * T), ...folder(g, 0.15 * e)}}} }},
]
export const TEAM_SHOTS: Readonly<Record<TeamTurnId, Film>> = {
  'turn-bench': {with: 'coach', after: null, shots: flow(BENCH)}, 'turn-first': {with: 'coach', after: null, shots: flow(FIRST)}, 'turn-again': {with: 'mate', after: null, shots: flow(AGAIN)},
  'turn-stop': {with: 'big', after: null, shots: flow(STOP)}, 'turn-loan': {with: 'barry', after: null, shots: flow(LOAN)}, 'turn-folder': {with: 'crowd-lior', after: null, shots: flow(FOLDER)},
}
