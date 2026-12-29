/**
 * LIFE · the hood — WHAT THE MATCH ASKS HIM IS SEEN (rules life-the-turn-is-seen, life-football-is-the-spine; owner, 27.12.2026:
 * "the whole experience of the match … is hardly felt in our story. And it is the most important"). The questions of a night were
 * asked over a stand where none of it happened: he who swore not to look stood and looked. Now each is a few seconds on the same
 * step, by one lens behind them: their faces when they turn to each other, and over their heads the crowd and the grass.
 *
 * The picture is laid by the pitch: `g.d` is toward the grass, `g.a` along the barrier to the one who stands beside him. Nothing
 * in it tells what will happen: no goal, no result, nobody who knows.
 */
import type {Film, FilmActor, FilmCam, FilmPose, Geo, Shot, V} from './film'
import {add, at3, ease, flow, mix, tallOf} from './triumph'

export type StandTurnId = 'turn-kick' | 'turn-word' | 'turn-tall' | 'turn-rows' | 'turn-coat' | 'turn-rise' | 'turn-button' | 'turn-ends' | 'turn-place' | 'turn-hat' | 'turn-stray' | 'turn-saw' | 'turn-loo' | 'turn-cough' | 'turn-next' | 'turn-early' | 'turn-wave' | 'turn-board' | 'turn-stay' | 'turn-clap' | 'turn-run' | 'turn-version' | 'turn-song' | 'turn-kept' | 'turn-photo'
export const STAND_TURN_IDS: readonly StandTurnId[] = ['turn-kick', 'turn-word', 'turn-tall', 'turn-rows', 'turn-coat', 'turn-rise', 'turn-button', 'turn-ends', 'turn-place', 'turn-hat', 'turn-stray', 'turn-saw', 'turn-loo', 'turn-cough', 'turn-next', 'turn-early', 'turn-wave', 'turn-board', 'turn-stay', 'turn-clap', 'turn-run', 'turn-version', 'turn-song', 'turn-kept', 'turn-photo']
/** the night's own words name him: with anybody else beside him it is told, not seen */
export const STAND_WITH: Readonly<Partial<Record<StandTurnId, string>>> = {'turn-tall': 'dad', 'turn-place': 'neighbour', 'turn-saw': 'dad', 'turn-next': 'dad', 'turn-stay': 'dad'}
/** how far back from the barrier he stands for it, metres: somebody comes between them and the grass */
export const STAND_BACK: Readonly<Partial<Record<StandTurnId, number>>> = {'turn-tall': 0.8, 'turn-rise': 0.8, 'turn-place': 0.8, 'turn-hat': 0.8}

type More = FilmActor & {who: string}
export const MAN = 1.76
const bearing = (d: V): number => Math.atan2(d.x, d.z)
/** the one beside him, and how tall he is: a friend is of his own height */
export const beside = (g: Geo): V => add(g.H, g.a, 0.66)
export const besideTall = (g: Geo): number => (g.by === 'mate' || g.by === 'efi' ? tallOf(g) : MAN)
/** the way he faces: 0 the grass, 1 the one beside him, 2 his back to it, −1 the other way along the step */
export const facing = (g: Geo, q: number): number => { const f = bearing(g.d), to = bearing(g.a); return f + Math.sign(Math.sin(to - f)) * q * Math.PI / 2 }
/** which of his hands is on that side of him */
export const handBy = (face: number, from: V, to: V): 'handR' | 'handL' => { const f = {x: Math.sin(face), z: Math.cos(face)}, r = {x: -f.z, z: f.x}; return (to.x - from.x) * r.x + (to.z - from.z) * r.z >= 0 ? 'handR' : 'handL' }
/** a hand at the mouth: what is said is for one */
export const hush = (p: V, face: number, tall: number): Partial<FilmPose> => { const f = {x: Math.sin(face), z: Math.cos(face)}, r = {x: -f.z, z: f.x}; return {handR: at3(add(add(p, f, 0.16), r, 0.1), 0.88 * tall), grip: 0.2} }
/** the lens behind them: `b` back, `s` to the side of the one beside him, on a point of the step (`out` toward the grass, `side` along) */
export const behind = (g: Geo, b: number, s: number, y: number, out: number, side: number, ly: number, fov = 56): FilmCam => { const p = add(add(g.H, g.d, -b), g.a, s), l = add(add(g.H, g.d, out), g.a, side); return {x: p.x, y, z: p.z, lx: l.x, ly, lz: l.z, fov: g.tall ? fov : fov - 14} }
const man = (g: Geo, who: string, a: number, d: number, q: number, pose: FilmPose): More => ({who, ...add(add(g.H, g.a, a), g.d, d), face: facing(g, q), pose})
const his = (g: Geo, q: number, pose: FilmPose): FilmActor => ({...g.H, face: facing(g, q), pose})
const by = (g: Geo, q: number, pose: FilmPose): FilmActor => ({...beside(g), face: facing(g, q), pose})
const headOf = (p: V, tall: number) => at3(p, 0.92 * tall)

/* ── the last kick, and one of them does not look ── */
const sleeve = (g: Geo): Partial<FilmPose> => { const C = beside(g), at = add(g.H, g.a, 0.2); return {[handBy(facing(g, 2), C, g.H)]: at3(at, 0.6 * tallOf(g)), grip: 0.8} }
const KICK: readonly Shot[] = [
  {dur: 2.4, glide: true, cue: 'crowd-hush', roar: 0.08, caption: 'sp.hta-sixteen-years.turn.1', at: (k, g) => { const T = tallOf(g)
    return {cam: behind(g, mix(2.6, 2.3, ease(k)), 0.33, 1.12 * T, 6, 0.33, 0.55 * T, 58), hero: his(g, 0, {mood: 'worried', lookDown: 0.05}), other: by(g, 2 * ease((k - 0.5) / 0.45), {mood: 'worried', lookDown: 0.1 + 0.3 * ease((k - 0.5) / 0.45)})} }},
  {dur: 2.5, glide: true, roar: 0.08, caption: 'sp.hta-sixteen-years.turn.2', captionBy: g => (g.by === 'dad' ? 'sp.hta-sixteen-years.dad.1' : 'sp.hta-sixteen-years.turn.2'), at: (k, g) => { const T = tallOf(g), e = ease(k)
    return {cam: behind(g, mix(2.3, 1.75, e), mix(0.33, 0.42, e), mix(1.12, 1.0, e) * T, mix(6, 0.2, ease(k / 0.7)), mix(0.33, 0.42, e), mix(0.55 * T, 0.82 * besideTall(g), e), mix(58, 55, e)), hero: his(g, 0, {mood: 'worried', lookDown: 0.05}), other: by(g, 2, {mood: 'worried', lookDown: 0.42, ...(k > 0.3 ? sleeve(g) : {})})} }},
  {dur: 2.6, glide: true, roar: 0.05, caption: 'sp.hta-sixteen-years.turn.3', at: (k, g) => { const T = tallOf(g), e = ease(k), sway = 0.03 * Math.sin(k * 7)
    return {cam: behind(g, mix(1.75, 1.6, e), 0.42, 1.0 * T, 0.2, mix(0.42, 0.36, e), 0.84 * besideTall(g), 55), hero: his(g, 0.12 * e, {mood: 'worried', lookDown: 0.05}), other: by(g, 2 + sway, {mood: 'worried', lookDown: 0.46, ...sleeve(g)})} }},
]

/* ── the word goes along the step, and it stops at him ── */
const WORD: readonly Shot[] = [
  {dur: 2.4, glide: true, cue: 'murmur', roar: 0.4, caption: 'sp.hta-how-many.turn.1', at: (k, g) => { const e = ease(k / 0.3), n = ease((k - 0.15) / 0.3), far = man(g, 'man:1', -1.62, 0.05, e, {}), near = man(g, 'man:0', -0.86, 0, -n, {})
    return {cam: behind(g, 2.35, mix(-0.2, -0.35, ease(k)), 1.42, 0.5, -0.8, 1.2, 58), hero: his(g, 0, {mood: 'smile', joy: 0.4, look: at3(add(g.H, g.d, 9), 0.2)}), other: by(g, 0, {mood: 'smile', joy: 0.5, speak: 0.4}),
      more: [{...far, pose: {mood: 'surprised', bend: 0.12 * e, speak: k > 0.25 ? 0.6 : 0, look: headOf(near, MAN), ...(k > 0.2 ? hush(far, far.face, MAN) : {})}}, {...near, pose: {mood: k > 0.6 ? 'surprised' : 'neutral', look: headOf(far, MAN)}}]} }},
  {dur: 2.4, glide: true, roar: 0.4, caption: 'sp.hta-how-many.turn.2', at: (k, g) => { const e = ease(k / 0.35), T = tallOf(g), near = man(g, 'man:0', -0.86, 0, mix(-1, 1, e), {}), low = T < 1.6 ? 0.3 : 0.12
    return {cam: behind(g, mix(2.35, 1.6, ease(k)), mix(-0.35, -0.3, ease(k)), mix(1.42, 1.3, ease(k)), mix(0.5, 0.1, ease(k)), mix(-0.8, -0.38, ease(k)), mix(1.2, 0.86 * T + 0.06, ease(k)), mix(58, 52, ease(k))), hero: his(g, -0.9 * ease((k - 0.3) / 0.3), {mood: k > 0.55 ? 'surprised' : 'neutral', look: k > 0.35 ? headOf(near, MAN - low) : null}), other: by(g, 0, {mood: 'smile', joy: 0.5, speak: 0.5}),
      more: [man(g, 'man:1', -1.62, 0.05, mix(1, 0, e), {mood: 'smile', joy: 0.5}), {...near, pose: {mood: 'surprised', bend: low * e, speak: k > 0.35 ? 0.6 : 0, look: headOf(g.H, T), ...(k > 0.35 ? hush(near, near.face, MAN - low) : {})}}]} }},
  {dur: 2.6, glide: true, cue: 'swell', roar: 0.85, caption: 'sp.hta-how-many.turn.3', at: (k, g) => { const e = ease(k), up = k > 0.25, T = tallOf(g)
    return {cam: behind(g, mix(1.6, 2.3, e), mix(-0.3, 0, e), mix(1.3, 1.5, e), mix(0.1, 3, e), mix(-0.38, 0, e), mix(0.86 * T + 0.06, 0.9, e), mix(52, 58, e)), hero: his(g, mix(-0.9, 0.15, ease(k / 0.5)), {mood: 'worried', lookDown: 0.12}), other: by(g, 0, {mood: 'laugh', joy: 1, celebrate: up, speak: 0.7}),
      more: [man(g, 'man:1', -1.62, 0.05, 0, {mood: 'laugh', joy: 1, celebrate: up, speak: 0.7}), man(g, 'man:0', -0.86, 0, mix(1, 0, ease(k / 0.3)), {mood: 'laugh', joy: 1, celebrate: k > 0.4, speak: 0.7})]} }},
]

/* ── somebody tall, between Dad and the grass ── */
const tallAt = (g: Geo, k: number): V => add(add(g.H, g.a, mix(2.6, 0.7, ease(k))), g.d, 0.72)
const TALL: readonly Shot[] = [
  {dur: 2.6, glide: true, roar: 0.4, caption: 'sp.pao-first-to-see.turn.1', at: (k, g) => { const p = tallAt(g, k / 0.6), there = k > 0.58
    return {cam: behind(g, mix(2.3, 2.1, ease(k)), 0.2, 1.4, 5, 0.35, 0.75, 58), hero: his(g, 0, {mood: 'neutral', look: at3(add(g.H, g.d, 9), 0.4)}), other: by(g, 0, {mood: there ? 'surprised' : 'neutral', lookDown: there ? -0.12 : 0.1}),
      more: [{who: 'man:4', ...p, face: there ? facing(g, mix(-1, 0, ease((k - 0.58) / 0.2))) : facing(g, -1), pose: {speed: there ? 0 : 1.6, mood: 'laugh', joy: 0.8, celebrate: k > 0.8}}]} }},
  {dur: 2.8, glide: true, roar: 0.4, caption: 'sp.pao-first-to-see.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), D = add(beside(g), g.a, 0.13 * Math.sin(k * 8) * (1 - ease((k - 0.6) / 0.3))), to = ease((k - 0.6) / 0.3)
    return {cam: behind(g, mix(2.1, 1.6, e), mix(0.2, -0.3, e), mix(1.4, 1.25, e), mix(5, 0.4, ease(k / 0.8)), 0.35, mix(0.75, 1.12, e), mix(58, 56, e)), hero: his(g, 0.85 * to, {mood: to > 0.5 ? 'smile' : 'surprised', look: to > 0.4 ? headOf(D, MAN) : at3(add(g.H, g.d, 9), 0.3)}), other: {...D, face: facing(g, -0.3 * to), pose: {mood: 'worried', look: to > 0.5 ? headOf(g.H, T) : at3(add(add(g.H, g.d, 6), g.a, 3 * Math.sin(k * 8)), 1.2)}},
      more: [{who: 'man:4', ...tallAt(g, 1), face: facing(g, 0), pose: {mood: 'laugh', joy: 0.8, celebrate: k < 0.5}}]} }},
]

/* ── the place the neighbour has always stood in, and somebody as wide as the two of them in it ── */
/** where that somebody stands, at the rail, before the one it belongs to */
export const placed = (g: Geo): V => add(add(g.H, g.a, 0.58), g.d, 0.72)
const PLACE: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'murmur', roar: 0.35, caption: 'sp.seat.turn.1', at: (k, g) => { const T = tallOf(g), e = ease(k), come = ease(k / 0.42), H = add(g.H, g.d, -0.75 * (1 - come)), C = add(beside(g), g.d, -0.95 * (1 - come)), walks = k < 0.4 ? 1.1 : 0
    return {cam: behind(g, mix(2.7, 2.15, e), mix(0.05, 0.12, e), mix(1.45, 1.3, e), mix(4, 0.7, ease(k / 0.8)), mix(0.33, 0.5, e), mix(0.95, 1.2, e), 58), hero: {...H, face: facing(g, 0.2 * come), pose: {speed: walks, mood: k > 0.45 ? 'surprised' : 'smile', look: k > 0.4 ? headOf(placed(g), MAN) : null}}, other: {...C, face: facing(g, 0), pose: {speed: walks, mood: k > 0.5 ? 'neutral' : 'warm', look: k > 0.45 ? headOf(placed(g), MAN) : null, gesture: k > 0.55 ? 'give' : null}},
      more: [{who: 'man:4', ...placed(g), face: facing(g, 0), pose: {mood: 'smile', joy: 0.3, lookDown: 0.1}}]} }},
  {dur: 2.6, glide: true, roar: 0.35, caption: 'sp.seat.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), to = ease((k - 0.5) / 0.3)
    return {cam: behind(g, mix(2.15, 1.35, e), mix(0.12, -0.35, e), mix(1.3, 0.78 * T, e), mix(0.7, 0.35, e), mix(0.5, 0.45, e), mix(1.2, 1.35, e), mix(58, 60, e)), hero: his(g, mix(0.2, 0.2 + 0.4 * to * (1 - ease((k - 0.85) / 0.15)), 1), {mood: 'worried', look: k < 0.5 ? headOf(placed(g), MAN) : headOf(beside(g), MAN)}), other: by(g, -0.55 * to, {mood: 'warm', look: k < 0.45 ? headOf(placed(g), MAN) : headOf(g.H, T)}),
      more: [{who: 'man:4', ...placed(g), face: facing(g, 0), pose: {mood: 'smile', joy: 0.3, lookDown: 0.1}}]} }},
]

/* ── his row on one side, his own on the other ── */
export const GAP = 1.85
const ROW = (g: Geo, point: number): More[] => { const N = man(g, 'neighbour', 1.12, 0.08, -0.8, {}), O = man(g, 'man:6', 2.6, 0.05, -0.9, {}), seat = add(g.H, g.a, GAP)
  return [{...N, pose: {mood: 'warm', look: headOf(g.H, tallOf(g)), ...(point > 0.2 ? {[handBy(N.face, N, seat)]: at3(add(N, g.a, mix(0.2, 0.42, point)), 0.98)} : {})}}, {...O, pose: {mood: 'warm', gesture: point > 0.5 ? 'wave' : null, look: headOf(g.H, tallOf(g))}}] }
const LADS = (g: Geo, on: boolean): More[] => [man(g, 'mate', -2.75, 0.1, 0.9, {mood: 'laugh', joy: 1, gesture: on ? 'wave' : null}), man(g, 'pal:1', -3.45, 0.3, 0.8, {mood: 'laugh', joy: 1, celebrate: on}), man(g, 'pal:2', -4.1, 0, 0.8, {mood: 'laugh', joy: 1, gesture: on ? 'wave' : null})]
const ROWS: readonly Shot[] = [
  {dur: 2.7, glide: true, cue: 'murmur', roar: 0.3, caption: 'sp.pao-dads-seat.turn.1', at: (k, g) => { const e = ease(k), T = tallOf(g)
    return {cam: behind(g, 2.0, mix(-0.35, -0.55, e), 1.02 * T, 0.2, mix(1.1, 1.35, e), 1.28, 58), hero: his(g, 0.8 * ease(k / 0.4), {mood: 'surprised', look: k > 0.25 ? headOf(add(g.H, g.a, 1.12), MAN) : null}), other: g0(g), more: [...ROW(g, ease((k - 0.35) / 0.3)), ...LADS(g, false)]} }},
  {dur: 2.8, glide: true, cue: 'clap', roar: 0.5, caption: 'sp.pao-dads-seat.turn.2', at: (k, g) => { const e = ease(k / 0.7), T = tallOf(g)
    return {cam: behind(g, mix(2.0, 2.2, e), mix(-0.55, 0.75, e), 1.02 * T, 0.2, mix(1.35, -2.9, e), mix(1.28, 1.2, e), 58), hero: his(g, mix(0.8, -0.8, ease((k - 0.1) / 0.4)), {mood: 'smile', look: k > 0.35 ? headOf(add(g.H, g.a, -2.75), T) : null}), other: g0(g), more: [...ROW(g, 1 - ease(k / 0.3)), ...LADS(g, true)]} }},
]
/** nobody: the film of a way he stands alone in */
function g0(g: Geo): FilmActor { return {...g.K, face: 0, pose: {}} }

/* ── the wrong end, a borrowed coat, and an old man who looks at it ── */
export const chestOf = (g: Geo, q: number, y: number, out = 0.17) => { const f = facing(g, q); return at3(add(g.H, {x: Math.sin(f), z: Math.cos(f)}, out), y * tallOf(g)) }
/** how far along the step the old man stands: near enough for a phone held upright to hold them both */
export const OLD_A = -0.74
const COAT: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'murmur', roar: 0.25, caption: 'sp.pao-other-side.turn.1', at: (k, g) => { const T = tallOf(g), e = ease(k), t = ease((k - 0.15) / 0.3), O = man(g, 'man:6', OLD_A, 0, 0.95 * t, {})
    return {cam: behind(g, mix(2.4, 2.15, e), 0.1, 1.0 * T, 0.2, -0.36, 0.8 * T, 56), hero: his(g, 0, {mood: 'worried', lookDown: 0.05}), other: by(g, 0, {mood: 'worried', lookDown: 0.05}), more: [{...O, pose: {mood: 'neutral', look: t > 0.4 ? at3(g.H, mix(0.4, 0.95, ease((k - 0.55) / 0.35)) * T) : null}}]} }},
  {dur: 2.5, glide: true, roar: 0.25, caption: 'sp.pao-other-side.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), q = -0.6 * ease((k - 0.35) / 0.3), O = man(g, 'man:6', OLD_A, 0, 0.95, {})
    return {cam: behind(g, mix(2.15, 1.95, e), mix(0.1, -0.2, e), 1.0 * T, 0.1, mix(-0.36, -0.37, e), mix(0.8, 0.84, e) * T, 56), hero: his(g, q, {mood: 'worried', look: k > 0.45 ? headOf(O, MAN) : null, ...(k > 0.4 ? {handR: chestOf(g, q, 0.76), grip: 0.8} : {})}), other: by(g, -0.3 * e, {mood: 'worried', look: headOf(O, MAN)}), more: [{...O, pose: {mood: 'warm', bend: 0.1 * ease(k / 0.3), speak: k > 0.15 && k < 0.5 ? 0.7 : 0, look: headOf(g.H, T)}}]} }},
]

/* ── everybody stands, and one of them cannot see ── */
const RISEN = (g: Geo, k: number): More[] => [['man:0', -0.42, 0.74], ['man:1', 1.12, 0.72], ['man:2', -0.95, 0.02], ['man:5', 1.75, 0.06]].map(([who, a, d], i) => { const e = ease((k - 0.12 * i) / 0.3); return man(g, who as string, a as number, d as number, 0, {kneel: 0.75 * (1 - e), mood: 'laugh', joy: 1, celebrate: e > 0.9}) })
const RISE: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'swell', roar: 0.8, caption: 'sp.pao-first-look.turn.1', at: (k, g) => { const T = tallOf(g)
    return {cam: behind(g, mix(2.5, 2.3, ease(k)), 0.3, 1.05 * T, 5, 0.33, 0.6 * T, 58), hero: his(g, 0, {mood: 'laugh', joy: 0.8, lookDown: -0.05}), other: by(g, 0, {mood: 'neutral', bend: 0.18, lookDown: -0.2}), more: RISEN(g, k)} }},
  {dur: 2.7, glide: true, roar: 0.5, caption: 'sp.pao-first-look.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), C = beside(g), sag = 0.32 * ease(k / 0.5), to = ease((k - 0.3) / 0.35)
    return {cam: behind(g, mix(2.3, 1.75, e), mix(0.3, 0.15, e), mix(1.05, 0.98, e) * T, mix(5, 0.15, ease(k / 0.75)), mix(0.33, 0.34, e), mix(0.6, 0.76, e) * T, 58), hero: his(g, 0.9 * to, {mood: to > 0.4 ? 'worried' : 'neutral', look: to > 0.3 ? at3(C, 0.8 * T) : null}), other: {...C, face: facing(g, -0.25 * to), pose: {mood: 'worried', kneel: sag, bend: 0.2, lookDown: 0.2}}, more: RISEN(g, 1).map(m => ({...m, pose: {...m.pose, celebrate: k < 0.5}}))} }},
]

/* ── the same coat, and it has not grown ── */
export const tugging = (g: Geo, q: number, apart: number, y = 0.63): Partial<FilmPose> => { const f = facing(g, q), v = {x: Math.sin(f), z: Math.cos(f)}, r = {x: -v.z, z: v.x}, c = add(g.H, v, 0.21); return {handR: at3(add(c, r, apart), y * tallOf(g)), handL: at3(add(c, r, -apart), y * tallOf(g)), grip: 0.9} }
const BUTTON: readonly Shot[] = [
  {dur: 2.4, glide: true, roar: 0.25, caption: 'sp.pao-same-coat.turn.1', at: (k, g) => { const T = tallOf(g), e = ease(k), q = 0.95 * ease(k / 0.35), pull = 0.03 * Math.abs(Math.sin(k * 9))
    return {cam: behind(g, mix(2.1, 1.8, e), 0.1, 1.0 * T, 0.05, 0.3, 0.78 * T, 52), hero: his(g, q, {mood: 'worried', lookDown: 0.45, ...(k > 0.35 ? tugging(g, q, 0.1 - pull) : {})}), other: by(g, -0.95 * ease((k - 0.2) / 0.35), {mood: 'smile', look: at3(g.H, mix(0.92, 0.6, ease((k - 0.45) / 0.3)) * T)})} }},
  {dur: 2.5, glide: true, marks: [{at: 1.5, cue: 'click'}], roar: 0.25, caption: 'sp.pao-same-coat.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), gap = 0.07 + 0.05 * ease((k - 0.55) / 0.15)
    return {cam: behind(g, mix(1.8, 1.7, e), mix(0.1, 0.2, e), mix(1.0, 0.95, e) * T, 0.05, mix(0.3, 0.33, e), mix(0.78, 0.76, e) * T, mix(52, 57, e)), hero: his(g, 0.95, {mood: k > 0.6 ? 'surprised' : 'worried', lookDown: 0.5, ...tugging(g, 0.95, gap)}), other: by(g, -0.95, {mood: k > 0.65 ? 'laugh' : 'smile', look: at3(g.H, 0.62 * T)})} }},
]

/* ── the whistle, and two ends of one ground ── */
const ENDS: readonly Shot[] = [
  {dur: 2.2, glide: true, roar: 0.4, caption: 'sp.hta-two-gates.turn.1', at: (k, g) => { const T = tallOf(g)
    return {cam: behind(g, mix(2.4, 2.6, ease(k)), 0.33, mix(1.12, 1.2, ease(k)) * T, 8, 0.33, 0.3 * T, 58), hero: his(g, 0, {mood: 'neutral', lookDown: 0.05}), other: by(g, 0, {mood: 'neutral', lookDown: 0.05})} }},
  {dur: 2.4, glide: true, roar: 0.35, caption: 'sp.hta-two-gates.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k)
    return {cam: behind(g, 2.6, mix(0.33, 0.6, e), 1.2 * T, 8, mix(0.33, -4.6, e), 0.35 * T, 58), hero: his(g, -0.6 * ease(k / 0.6), {mood: 'neutral', lookDown: 0}), other: by(g, 0, {mood: 'neutral', lookDown: 0.05})} }},
  {dur: 2.6, glide: true, roar: 0.35, caption: 'sp.hta-two-gates.turn.3', at: (k, g) => { const T = tallOf(g), e = ease(k)
    return {cam: behind(g, mix(2.6, 2.1, e), mix(0.6, 0.05, e), mix(1.2, 1.05, e) * T, mix(8, 1, e), mix(-4.6, 0.36, e), mix(0.35, 0.8, e) * T, mix(58, 54, e)), hero: his(g, mix(-0.6, 0.55, ease(k / 0.7)), {mood: 'neutral', look: k > 0.6 ? headOf(beside(g), besideTall(g)) : null}), other: by(g, -0.5 * ease((k - 0.45) / 0.35), {mood: 'warm', look: k > 0.6 ? headOf(g.H, T) : null})} }},
]

/* ── the whistle, and a hat ── */
/** he has it on for every match: rings of the club, as high as a loaf */
export const HAT_MAN = 1.8
export const hatAt = (g: Geo, k: number, sway = 0): V => add(add(g.H, g.a, mix(-1.75, -0.04, ease(k)) + sway), g.d, 0.72)
export const hatOn = (p: V) => ({id: 'hat' as const, up: 0, at: at3(p, HAT_MAN - 0.055)})
const HAT: readonly Shot[] = [
  {dur: 2.5, glide: true, roar: 0.4, caption: 'sp.md-hat.turn.1', at: (k, g) => { const T = tallOf(g), p = hatAt(g, k / 0.62), there = k > 0.6
    return {cam: behind(g, mix(2.4, 2.0, ease(k)), 0.2, 1.12 * T, mix(5, 1.2, ease((k - 0.4) / 0.6)), mix(0.3, 0.1, ease(k)), mix(0.75, 1.05, ease(k)), 58), thing: hatOn(p), hero: his(g, 0, {mood: there ? 'surprised' : 'smile', look: there ? headOf(p, 1.95) : at3(add(g.H, g.d, 9), 0.4)}), other: by(g, 0, {mood: 'smile', joy: 0.4, lookDown: 0.08}),
      more: [{who: 'man:4', ...p, face: there ? facing(g, mix(-0.9, 0, ease((k - 0.6) / 0.2))) : facing(g, 0.9), pose: {speed: there ? 0 : 1.4, mood: 'smile', joy: 0.5}}]} }},
  // he leans one way, and the hat leans that way
  {dur: 2.7, glide: true, roar: 0.4, caption: 'sp.md-hat.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), w = Math.sin(k * 11) * (1 - ease((k - 0.75) / 0.2)), p = hatAt(g, 1, 0.11 * w), H = add(g.H, g.a, 0.1 * w)
    return {cam: behind(g, mix(2.0, 1.55, e), mix(0.2, 0.16, e), mix(1.12, 1.08, e) * T, 1.2, mix(0.1, 0.24, e), mix(1.05, 1.2, e), 60), thing: hatOn(p), hero: {...H, face: facing(g, 0), pose: {mood: 'worried', look: headOf(p, 1.9)}}, other: by(g, -0.5 * ease((k - 0.55) / 0.3), {mood: k > 0.6 ? 'laugh' : 'smile', joy: 0.6, look: k > 0.6 ? headOf(g.H, T) : null}),
      more: [{who: 'man:4', ...p, face: facing(g, 0), pose: {mood: 'smile', joy: 0.5}}]} }},
]

/* ── the warm-up, and one of theirs gets away ── */
/** where the ball is on its way to him, 0 … 1: up off the grass, over the board, to his face */
export const strayAt = (g: Geo, u: number) => at3(add(add(g.H, g.d, mix(13, 1.15, u)), g.a, 1.2 * (1 - u)), mix(0.2, 0.96 * tallOf(g), u) + 2.6 * 4 * u * (1 - u) * 0.62)
const STRAY: readonly Shot[] = [
  {dur: 2.4, glide: true, marks: [{at: 0.8, cue: 'kick'}], roar: 0.3, caption: 'sp.md-stray.turn.1', at: (k, g) => { const T = tallOf(g), u = 0.35 * Math.max(0, (k - 0.33) / 0.67), b = strayAt(g, u), up = ease((k - 0.33) / 0.5)
    return {cam: behind(g, mix(2.4, 2.25, ease(k)), 0.33, 1.1 * T, 8, 0.33, mix(0.6, 1.7, up), 58), thing: {id: 'ball', up: 0, at: b}, hero: his(g, 0, {mood: up > 0.5 ? 'surprised' : 'smile', look: b}), other: by(g, 0, {mood: 'smile', joy: 0.4, look: b}), more: [man(g, 'man:1', 1.5, 0.05, 0, {mood: 'neutral', look: b})]} }},
  // (all of them go down but him, and he has been asked)
  {dur: 2.4, glide: true, cue: 'crowd-hush', roar: 0.15, caption: 'sp.md-stray.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), b = strayAt(g, 0.35 + 0.65 * k), low = ease((k - 0.35) / 0.4)
    return {cam: behind(g, mix(2.25, 1.75, e), mix(0.33, 0.28, e), mix(1.1, 1.05, e) * T, mix(8, 1.2, ease(k / 0.9)), mix(0.33, 0.2, e), mix(1.7, 0.92 * T, ease(k / 0.9)), 58), thing: {id: 'ball', up: 0, at: b}, hero: his(g, 0, {mood: 'surprised', look: b}), other: by(g, 0, {mood: 'worried', kneel: 0.45 * low, bend: 0.3 * low, look: b}),
      more: [man(g, 'man:1', 1.5, 0.05, 0, {mood: 'surprised', kneel: 0.4 * ease((k - 0.5) / 0.35), bend: 0.3 * low, look: b})]} }},
]

/* ── it went in, and Dad wants to know ── */
/** his two hands on the boy's shoulders */
export const holds = (g: Geo): Partial<FilmPose> => { const y = 0.8 * tallOf(g), c = add(g.H, g.a, 0.13), near = add(c, g.d, -0.14), far = add(c, g.d, 0.14), right = handBy(facing(g, -1), beside(g), add(beside(g), g.d, 1)) === 'handR'; return {handR: at3(right ? far : near, y), handL: at3(right ? near : far, y), grip: 0.5} }
const MAD = (g: Geo, on: boolean): More[] => [man(g, 'man:0', -1.15, 0.05, 0, {mood: 'laugh', joy: 1, celebrate: on, speak: 0.7}), man(g, 'man:1', 1.75, 0.05, 0, {mood: 'laugh', joy: 1, celebrate: on, speak: 0.7})]
const SAW: readonly Shot[] = [
  {dur: 2.3, glide: true, roar: 0.85, caption: 'sp.md-saw.turn.1', at: (k, g) => { const T = tallOf(g), e = ease(k), t = ease((k - 0.2) / 0.35)
    return {cam: behind(g, mix(2.4, 1.95, e), 0.33, 1.1 * T, mix(5, 0.3, e), 0.33, mix(0.7, 1.05, e), 58), hero: his(g, 0.9 * ease((k - 0.45) / 0.35), {mood: 'laugh', joy: 1, celebrate: k < 0.42, look: k > 0.5 ? headOf(beside(g), MAN) : null}), other: by(g, -t, {mood: 'laugh', joy: 1, celebrate: k < 0.18, speak: k > 0.4 && k < 0.85 ? 0.7 : 0, look: k > 0.35 ? headOf(g.H, T) : null, bend: 0.12 * t}), more: MAD(g, true)} }},
  {dur: 2.5, glide: true, roar: 0.6, caption: 'sp.md-saw.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), down = ease(k / 0.45), hands = k > 0.15
    return {cam: behind(g, mix(1.95, 1.65, e), mix(0.33, 0.28, e), mix(1.1, 1.0, e) * T, mix(0.3, 0.05, e), mix(0.33, 0.24, e), mix(1.05, 0.96 * T, e), 58), hero: his(g, 0.9, {mood: 'smile', joy: 0.7, look: headOf(beside(g), mix(MAN, 1.5, down))}), other: by(g, -1, {mood: 'smile', joy: 0.6, kneel: (T < 1.5 ? 0.32 : 0) * down, bend: 0.12 + 0.12 * down, speak: k > 0.25 && k < 0.7 ? 0.6 : 0, look: headOf(g.H, T), ...(hands ? holds(g) : {})}), more: MAD(g, k < 0.6)} }},
]

/* ── the break is nearly over, and he has remembered something ── */
/** a cup of something, at his mouth or by his chest */
export const sip = (g: Geo, face: number, at: number, k: number): Partial<FilmPose> => { const f = {x: Math.sin(face), z: Math.cos(face)}, r = {x: -f.z, z: f.x}, C = add(g.H, g.a, at), T = besideTall(g); return {handR: at3(add(add(C, f, mix(0.26, 0.15, k)), r, mix(0.12, 0.03, k)), mix(0.68, 0.87, k) * T), grip: 0.7} }
/** from one foot to the other */
export const hop = (g: Geo, t: number, much = 1): V => add(g.H, g.a, 0.035 * much * Math.sin(t * 9))
const LOO: readonly Shot[] = [
  {dur: 2.3, glide: true, cue: 'murmur', roar: 0.3, caption: 'sp.md-loo.turn.1', at: (k, g) => { const T = tallOf(g), e = ease(k), s = ease((k - 0.35) / 0.25) * (1 - ease((k - 0.8) / 0.2)), hit = k > 0.6
    return {cam: behind(g, mix(2.4, 2.0, e), 0.33, 1.08 * T, mix(5, 0.6, e), 0.33, mix(0.65, 0.95, e), 58), thing: {id: 'cup', up: 0, of: 'other'}, hero: his(g, 0, {mood: hit ? 'surprised' : 'neutral', lookDown: hit ? 0 : 0.08}), other: by(g, -0.35, {mood: 'smile', ...sip(g, facing(g, -0.35), 0.66, s), lookDown: 0.05 - 0.15 * s}), more: [man(g, 'man:1', 1.65, 0.05, -0.2, {mood: 'neutral'})]} }},
  {dur: 2.7, glide: true, roar: 0.3, caption: 'sp.md-loo.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), on = ease(k / 0.25), s = ease((k - 0.3) / 0.2) * (1 - ease((k - 0.85) / 0.15)), C = beside(g)
    return {cam: behind(g, mix(2.0, 1.6, e), mix(0.33, 0.3, e), mix(1.08, 1.0, e) * T, 0.6, mix(0.33, 0.21, e), mix(0.95, 0.74 * T + 0.1, e), 58), thing: {id: 'cup', up: 0, of: 'other'}, hero: {...hop(g, k * 2.7, on), face: facing(g, 0.7 * ease((k - 0.25) / 0.3)), pose: {mood: 'worried', kneel: 0.1 * on + 0.03 * Math.sin(k * 2.7 * 9), bend: 0.1 * on, look: k > 0.4 ? at3(C, 0.86 * besideTall(g)) : null}}, other: by(g, -0.35, {mood: 'smile', ...sip(g, facing(g, -0.35), 0.66, s), lookDown: 0.05 - 0.15 * s}), more: [man(g, 'man:1', 1.65, 0.05, -0.2, {mood: 'neutral'})]} }},
]

/* ── his scarf is up, and somebody behind has come for the football ── */
/** the one behind: near enough to see nothing but wool */
export const COUGH = {a: -0.45, d: -0.88}
/** the scarf held open: `y` of his height, `w` apart, out ahead of the way he faces */
export const scarfUp = (g: Geo, at: V, q: number, y: number, w = 0.27, out = 0.1): Partial<FilmPose> => { const f = facing(g, q), v = {x: Math.sin(f), z: Math.cos(f)}, r = {x: -v.z, z: v.x}, c = add(at, v, out); return {handR: at3(add(c, r, w), y * tallOf(g)), handL: at3(add(c, r, -w), y * tallOf(g)), grip: 0.9} }
const behindHim = (g: Geo, pose: FilmPose): More => { const p = add(add(g.H, g.a, COUGH.a), g.d, COUGH.d); return {who: 'man:5', ...p, face: Math.atan2(g.H.x - p.x, g.H.z - p.z), pose} }
const COUGHED: readonly Shot[] = [
  // the lens goes to where he stands, and sees what he sees
  {dur: 2.5, glide: true, roar: 0.5, caption: 'sp.md-cough.turn.1', at: (k, g) => { const T = tallOf(g), e = ease(k), w = 0.05 * Math.sin(k * 9)
    return {cam: behind(g, mix(2.5, 1.3, e), mix(0.3, -0.05, e), mix(1.12, 1.16, e) * T, 5, mix(0.3, 0, e), mix(0.8, 1.35, e), 58), thing: {id: 'scarf', up: 0}, hero: his(g, 0, {mood: 'laugh', joy: 0.9, speak: 0.6, ...scarfUp(g, add(g.H, g.a, w), 0, 1.16)}), other: by(g, 0, {mood: 'smile', joy: 0.4, lookDown: 0.05})} }},
  {dur: 2.6, glide: true, roar: 0.4, caption: 'sp.md-cough.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), t = ease((k - 0.3) / 0.35), q = -1.75 * t, M = behindHim(g, {})
    return {cam: behind(g, mix(1.3, 2.45, e), mix(-0.05, 0.6, e), mix(1.16, 1.18, e) * T, mix(5, -0.4, ease(k / 0.8)), mix(0, -0.3, e), mix(1.35, 1.0, e), mix(58, 60, e)), thing: {id: 'scarf', up: 0}, hero: his(g, q, {mood: t > 0.5 ? 'surprised' : 'smile', speak: 0, look: t > 0.4 ? headOf(M, 1.83) : null, ...scarfUp(g, g.H, q, mix(1.16, 0.86, t))}), other: by(g, -0.4 * t, {mood: 'smile', look: t > 0.6 ? headOf(M, 1.83) : null}),
      more: [{...M, pose: {mood: 'neutral', speak: k > 0.3 && k < 0.75 ? 0.6 : 0, look: headOf(g.H, T), gesture: k > 0.45 ? 'shrug' : null}}]} }},
]

/* ── it is over, and the two of them are the last to look at the grass ── */
const NEXT: readonly Shot[] = [
  {dur: 2.6, glide: true, cue: 'murmur', roar: 0.25, caption: 'sp.md-next.turn.1', at: (k, g) => { const T = tallOf(g), away = (from: number, by1: number) => from + by1 * k
    return {cam: behind(g, mix(2.2, 2.6, ease(k)), 0.33, mix(1.1, 1.2, ease(k)) * T, 9, 0.33, 0.35 * T, 58), hero: his(g, 0, {mood: 'neutral', lookDown: 0.04}), other: by(g, 0, {mood: 'neutral', lookDown: 0.04, speak: k > 0.25 && k < 0.6 ? 0.4 : 0}),
      more: [{...man(g, 'man:1', away(1.5, 2.2), 0.05, 1, {speed: 0.9, mood: 'neutral'})}, {...man(g, 'man:0', away(-1.1, -2.4), 0.05, -1, {speed: 0.9, mood: 'neutral'})}]} }},
  {dur: 2.6, glide: true, roar: 0.2, caption: 'sp.md-next.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), t = ease((k - 0.15) / 0.35)
    return {cam: behind(g, mix(2.6, 1.75, e), mix(0.33, 0.28, e), mix(1.2, 1.02, e) * T, mix(9, 0.3, ease(k / 0.8)), mix(0.33, 0.25, e), mix(0.35, 0.94, ease(k / 0.8)) * T, 58), hero: his(g, 0.7 * ease((k - 0.45) / 0.35), {mood: 'neutral', look: k > 0.55 ? headOf(beside(g), MAN) : null}), other: by(g, -0.75 * t, {mood: 'warm', bend: 0.1 * t, speak: k > 0.3 && k < 0.75 ? 0.6 : 0, look: t > 0.4 ? headOf(g.H, T) : null}),
      more: [{...man(g, 'man:1', 3.7 + 1.4 * k, 0.05, 1, {speed: 0.9, mood: 'neutral'})}, {...man(g, 'man:0', -3.5 - 1.4 * k, 0.05, -1, {speed: 0.9, mood: 'neutral'})}]} }},
]

/* ── the third row comes in early, and the song falls over ── */
/** the lens looks along the step, so they stand one behind the other on a tall glass and he is the nearest of them */
export const along = (g: Geo, b: number, s: number, y: number, side: number, ly: number, fov = 60): FilmCam => behind(g, b, s, y, 0, side, ly, fov)
/** the three along the step from him: how far, and how tall they are */
export const SONG_ROW: readonly {who: string; a: number; d: number; tall: number}[] = [{who: 'man:0', a: -0.95, d: 0.12, tall: 1.77}, {who: 'man:3', a: -2.25, d: 0.34, tall: 1.77}, {who: 'man:1', a: -1.75, d: -0.34, tall: 1.8}]
const EARLY: readonly Shot[] = [
  {dur: 2.3, glide: true, cue: 'swell', roar: 0.75, caption: 'sp.md14-three-rows.turn.1', at: (k, g) => { const e = ease(k), beat = (o: number) => 0.5 + 0.5 * Math.sin(k * 22 + o)
    return {cam: along(g, mix(2.6, 2.0, e), mix(0.7, 1.7, e), mix(1.6, 1.52, e), mix(-0.2, -0.75, e), mix(1.0, 1.18, e)), hero: his(g, 0, {mood: 'laugh', joy: 0.8, celebrate: true, speak: 0.7 * beat(2)}), other: by(g, 0, {mood: 'laugh', joy: 0.8, celebrate: true, speak: 0.7 * beat(1)}),
      more: SONG_ROW.map((m, i) => man(g, m.who, m.a, m.d, 0, {mood: 'laugh', joy: 0.8, celebrate: true, speak: i === 2 ? (k > 0.45 ? 1 : 0) : 0.7 * beat(i)}))} }},
  {dur: 1.9, glide: true, cue: 'crowd-hush', roar: 0.3, caption: 'sp.md14-three-rows.turn.2', at: (k, g) => { const e = ease(k)
    return {cam: along(g, mix(2.0, 1.8, e), mix(1.7, 1.85, e), 1.52, mix(-0.75, -0.8, e), 1.18), hero: his(g, 0, {mood: k > 0.4 ? 'worried' : 'laugh', joy: 0.8 * (1 - e), celebrate: k < 0.45}), other: by(g, 0, {mood: k > 0.4 ? 'worried' : 'laugh', joy: 0.6 * (1 - e), celebrate: k < 0.5}),
      more: SONG_ROW.map((m, i) => man(g, m.who, m.a, m.d, 0, {mood: i === 2 ? 'surprised' : k > 0.5 ? 'neutral' : 'laugh', joy: 0.8 * (1 - e), celebrate: k < 0.25 + i * 0.2, speak: i === 2 ? (k < 0.3 ? 1 : 0) : k < 0.35 ? 0.6 : 0}))} }},
  {dur: 2.4, glide: true, roar: 0.1, caption: 'sp.md14-three-rows.turn.3', at: (k, g) => { const T = tallOf(g), e = ease(k), H = headOf(g.H, T)
    return {cam: along(g, mix(1.8, 1.62, e), mix(1.85, 1.95, e), 1.52, -0.8, mix(1.18, 1.22, e)), hero: his(g, -0.6 * ease((k - 0.5) / 0.3), {mood: k > 0.45 ? 'surprised' : 'worried', look: k > 0.55 ? headOf(add(add(g.H, g.a, SONG_ROW[0]!.a), g.d, SONG_ROW[0]!.d), 1.77) : null}), other: by(g, -0.8 * ease((k - 0.35) / 0.3), {mood: 'neutral', look: k > 0.4 ? H : null}),
      // one after another, and the one who did it last of all
      more: SONG_ROW.map((m, i) => { const t = ease((k - 0.05 - i * 0.15) / 0.25); return man(g, m.who, m.a, m.d, t, {mood: i === 2 ? 'worried' : 'neutral', look: t > 0.4 ? H : null}) })} }},
]

/* ── the biggest of them turns round, still singing, and waves with his whole arm ── */
export const BIG_AT = {a: -1.2, d: 0.05}, BIG = 1.86
const WAVE: readonly Shot[] = [
  {dur: 2.4, glide: true, cue: 'swell', roar: 0.8, caption: 'sp.ul01-wrong-song.turn.1', at: (k, g) => { const e = ease(k), t = ease((k - 0.35) / 0.4)
    return {cam: along(g, mix(2.6, 1.9, e), mix(0.7, 1.75, e), mix(1.6, 1.5, e), mix(-0.2, -0.65, e), mix(1.0, 1.22, e)), hero: his(g, 0, {mood: 'smile'}), other: by(g, 0, {mood: 'smile', joy: 0.4}),
      more: [man(g, 'big', BIG_AT.a, BIG_AT.d, t, {mood: 'laugh', joy: 1, celebrate: k < 0.5, speak: 0.9, look: t > 0.6 ? headOf(g.H, tallOf(g)) : null}), man(g, 'man:1', -2.2, 0.4, 0, {mood: 'laugh', joy: 1, celebrate: true, speak: 0.8})]} }},
  {dur: 2.6, glide: true, roar: 0.7, caption: 'sp.ul01-wrong-song.turn.2', at: (k, g) => { const e = ease(k), at = add(add(g.H, g.a, BIG_AT.a), g.d, BIG_AT.d), w = Math.sin(k * 14), f = facing(g, 1), c = add(add(at, {x: Math.sin(f), z: Math.cos(f)}, 0.24 + 0.14 * w), g.d, -0.3), up = ease(k / 0.2)
    return {cam: along(g, mix(1.9, 1.7, e), mix(1.75, 1.85, e), 1.5, mix(-0.65, -0.62, e), mix(1.22, 1.26, e)), hero: his(g, -0.7 * ease((k - 0.2) / 0.3), {mood: 'surprised', look: k > 0.25 ? headOf(at, BIG) : null}), other: by(g, 0, {mood: 'smile', joy: 0.4}),
      more: [man(g, 'big', BIG_AT.a, BIG_AT.d, 1, {mood: 'laugh', joy: 1, speak: 0.8, look: headOf(g.H, tallOf(g)), [handBy(f, at, add(at, g.d, -1))]: at3(c, mix(1.1, 1.62 + 0.2 * w, up)), grip: 0.2}), man(g, 'man:1', -2.2, 0.4, 0, {mood: 'laugh', joy: 1, celebrate: true, speak: 0.8})]} }},
]

/* ── the row behind leans in: who is coming off? The lens stands over the grass, before their faces ── */
/** three of the row behind, over his shoulders */
export const BACK_ROW: readonly {who: string; a: number; d: number; tall: number}[] = [{who: 'man:1', a: -0.2, d: -0.74, tall: 1.8}, {who: 'man:5', a: 0.4, d: -0.84, tall: 1.83}, {who: 'man:0', a: 0.98, d: -0.74, tall: 1.77}]
const lineOf = (g: Geo) => at3(add(add(g.H, g.d, 12), g.a, 2), 1.1)
const brow = (g: Geo, k: number): Partial<FilmPose> => { const T = tallOf(g), r = handBy(facing(g, 0), g.H, add(g.H, g.a, -1)); return {[r]: at3(add(add(g.H, g.d, 0.17), g.a, -0.06), mix(0.7, 0.97, k) * T), grip: 0.1} }
const BOARD: readonly Shot[] = [
  {dur: 2.2, glide: true, cue: 'murmur', roar: 0.4, caption: 'sp.md13-board.turn.1', at: (k, g) => { const e = ease(k)
    return {cam: behind(g, -mix(2.75, 2.5, e), mix(0.6, 0.45, e), 1.66, 0, 0.33, 1.2, 58), hero: his(g, 0, {mood: 'neutral', look: lineOf(g)}), other: by(g, 0, {mood: 'neutral', look: lineOf(g)}),
      more: BACK_ROW.map((m, i) => { const t = ease((k - 0.12 * i) / 0.4); return man(g, m.who, m.a, m.d, 0, {mood: 'neutral', bend: 0.3 * t, look: lineOf(g)}) })} }},
  {dur: 1.9, glide: true, roar: 0.4, caption: 'sp.md13-board.turn.2', at: (k, g) => { const e = ease(k), T = tallOf(g)
    return {cam: behind(g, -mix(2.5, 2.35, e), mix(0.45, 0.38, e), 1.62, 0, 0.33, 1.2, 58), hero: his(g, 0, {mood: 'neutral', look: lineOf(g)}), other: by(g, -0.4 * ease(k / 0.4), {mood: 'surprised', look: k > 0.25 ? headOf(g.H, T) : lineOf(g), speak: k > 0.3 ? 0.8 : 0}),
      more: BACK_ROW.map((m, i) => man(g, m.who, m.a, m.d, 0, {mood: 'surprised', bend: 0.3, look: i === 1 && k > 0.4 ? headOf(g.H, T) : lineOf(g), speak: Math.max(0, Math.sin(k * 9 + i * 2)) * 0.8}))} }},
  {dur: 2.5, glide: true, roar: 0.3, caption: 'sp.md13-board.turn.3', at: (k, g) => { const e = ease(k), T = tallOf(g), up = ease(k / 0.25)
    return {cam: behind(g, -mix(2.35, 2.15, e), mix(0.38, 0.28, e), mix(1.62, 1.52, e), 0, mix(0.33, 0.27, e), mix(1.2, 1.16, e), 59), hero: his(g, 0, {mood: 'worried', bend: 0.1 * up, look: lineOf(g), ...brow(g, up)}), other: by(g, -0.5, {mood: 'neutral', look: headOf(g.H, T)}),
      more: BACK_ROW.map((m, i) => man(g, m.who, m.a, m.d, 0, {mood: 'neutral', bend: 0.3, look: k > 0.2 + i * 0.15 ? headOf(g.H, T) : lineOf(g)}))} }},
]

/* ── the last minutes: two of them go by, on their way home ── */
export const LEAVING = (g: Geo, s: number): More[] => [['man:0', 2.5, 0.72], ['man:5', 3.4, 0.76]].map(([who, a, d]) => man(g, who as string, (a as number) - 1.55 * s, d as number, -1, {speed: 1.55, mood: 'neutral', lookDown: 0.12}))
const STAY: readonly Shot[] = [
  {dur: 2.6, glide: true, cue: 'murmur', roar: 0.35, caption: 'sp.md15-last-stretch.turn.1', at: (k, g) => { const e = ease(k), M = LEAVING(g, 2.6 * k), near = headOf(M[0]!, MAN), on = k > 0.2 && k < 0.8
    return {cam: behind(g, mix(2.6, 2.3, e), mix(0.4, 0.2, e), 1.45, mix(5, 1, e), 0.33, mix(0.8, 1.1, e), 58), hero: his(g, on ? -0.35 * ease((k - 0.4) / 0.3) : -0.35, {mood: 'neutral', look: on ? near : null}), other: by(g, -0.3 * ease((k - 0.4) / 0.3), {mood: 'neutral', look: on ? near : null, speak: k > 0.6 ? 0.6 : 0}), more: M} }},
  {dur: 2.7, glide: true, roar: 0.45, caption: 'sp.md15-last-stretch.turn.2', at: (k, g) => { const e = ease(k), T = tallOf(g), to = ease((k - 0.45) / 0.3)
    return {cam: behind(g, mix(2.3, 1.9, e), mix(0.2, 0.3, e), mix(1.45, 1.22, e), mix(1, 3, e), 0.33, mix(1.1, 0.95, e), 58), hero: his(g, mix(-0.35, 0.8 * to, ease(k / 0.4)), {mood: to > 0.5 ? 'worried' : 'neutral', look: to > 0.4 ? headOf(beside(g), MAN) : null}), other: by(g, mix(-0.3, -0.45 * to, ease(k / 0.4)), {mood: 'warm', bend: 0.12 * to, speak: k > 0.1 && k < 0.75 ? 0.6 : 0, look: to > 0.4 ? headOf(g.H, T) : at3(add(g.H, g.d, 12), 0.4)}), more: LEAVING(g, 2.6 + 2.7 * k)} }},
]

/* ── the clap comes along the step, one after another, to him ── */
export const CLAP_ROW: readonly {who: string; a: number; d: number}[] = [{who: 'man:0', a: -0.85, d: 0.1}, {who: 'man:1', a: -1.5, d: -0.06}, {who: 'man:3', a: -2.15, d: 0.12}, {who: 'man:5', a: -2.8, d: 0}]
/** two hands that meet before the chest: `t` seconds, `on` how much of it */
export const clapping = (p: V, face: number, tall: number, t: number, on = 1): Partial<FilmPose> => { const f = {x: Math.sin(face), z: Math.cos(face)}, r = {x: -f.z, z: f.x}, c = add(p, f, 0.27), s = 0.045 + 0.13 * Math.abs(Math.sin(t * 7.5)), y = mix(0.58, 0.76, on) * tall; return on < 0.05 ? {} : {handR: at3(add(c, r, s), y), handL: at3(add(c, r, -s), y), grip: 0} }
const row = (g: Geo, t: number, from: number, look: boolean): More[] => CLAP_ROW.map((m, i) => { const on = ease((t - from - (3 - i) * 0.55) / 0.3), M = man(g, m.who, m.a, m.d, 0, {}); return {...M, pose: {mood: on > 0.5 ? 'laugh' : 'smile', joy: 0.6 * on, ...clapping(M, M.face, 1.78, t, on), look: look && i === 0 ? headOf(g.H, tallOf(g)) : null}} })
const CLAP: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'clap', roar: 0.4, caption: 'sp.md04-response.turn.1', at: (k, g) => { const e = ease(k)
    return {cam: behind(g, mix(2.5, 2.2, e), mix(-0.6, -1.7, ease(k / 0.6)), 1.5, 0.4, mix(-0.3, -1.9, ease(k / 0.6)), 1.15, 58), hero: his(g, -0.5 * e, {mood: 'smile', look: k > 0.3 ? headOf(add(g.H, g.a, -2.1), MAN) : null}), other: by(g, -0.4 * e, {mood: 'smile'}), more: row(g, 2.5 * k, 0.1, false)} }},
  {dur: 2.6, glide: true, cue: 'clap', roar: 0.6, caption: 'sp.md04-response.turn.2', at: (k, g) => { const e = ease(k), T = tallOf(g)
    return {cam: behind(g, mix(2.2, 2.0, e), mix(-1.7, 0.25, e), mix(1.5, 1.42, e), 0.3, mix(-1.9, -0.36, e), mix(1.15, 1.12, e), 58), hero: his(g, -0.75 * ease(k / 0.3), {mood: 'surprised', look: headOf(add(add(g.H, g.a, CLAP_ROW[0]!.a), g.d, CLAP_ROW[0]!.d), MAN)}), other: by(g, -0.5 * e, {mood: 'smile', look: headOf(g.H, T)}), more: row(g, 2.5 + 2.6 * k, 0.1, k > 0.45)} }},
]

/* ── a run that nobody saw, and four eyes that follow it ── */
export const runAt = (g: Geo, k: number) => at3(add(add(g.H, g.d, 11), g.a, mix(-3.5, 4.5, k)), 0.6)
/** an arm out toward it */
export const points = (g: Geo, p: V, face: number, tall: number, at: {x: number; z: number}, k = 1): Partial<FilmPose> => { const L = Math.hypot(at.x - p.x, at.z - p.z) || 1, u = {x: (at.x - p.x) / L, z: (at.z - p.z) / L}; return {[handBy(face, p, at)]: at3(add(p, u, mix(0.2, 0.3 * tall, k)), mix(0.6, 0.8, k) * tall), grip: 0.7} }
const RUNS: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'murmur', roar: 0.45, caption: 'sp.md06-run.turn.1', at: (k, g) => { const e = ease(k), T = tallOf(g), r = runAt(g, e), C = beside(g), up = ease((k - 0.1) / 0.25)
    return {cam: behind(g, mix(2.4, 2.1, e), 0.33, 1.14 * T, 9, mix(-1.4, 1.3, e), 0.5, 59), hero: his(g, mix(-0.2, 0.25, e), {mood: 'surprised', look: r}), other: by(g, mix(-0.2, 0.25, e), {mood: 'surprised', joy: 0.5, speak: k > 0.15 ? 0.9 : 0, look: r, ...(up > 0.05 ? points(g, C, facing(g, mix(-0.2, 0.25, e)), besideTall(g), r, up) : {})})} }},
  {dur: 2.4, glide: true, roar: 0.4, caption: 'sp.md06-run.turn.2', at: (k, g) => { const e = ease(k), T = tallOf(g), t = ease((k - 0.05) / 0.35)
    return {cam: behind(g, mix(2.1, 1.95, e), mix(0.33, 0.24, e), mix(1.14, 1.08, e) * T, mix(9, 0.2, ease(k / 0.55)), mix(1.3, 0.34, ease(k / 0.55)), mix(0.5, 0.82 * T, ease(k / 0.55)), mix(59, 57, e)), hero: his(g, mix(0.25, 0.55, t), {mood: 'surprised', look: k > 0.5 ? headOf(beside(g), besideTall(g)) : runAt(g, 1)}), other: by(g, mix(0.25, -0.95, t), {mood: 'laugh', joy: 0.8, speak: k > 0.35 && k < 0.85 ? 0.8 : 0, look: t > 0.4 ? headOf(g.H, T) : runAt(g, 1)})} }},
]

/* ── the match is over, and it is played again with two hands ── */
/** a hand that draws the way it went, in the air before him */
export const draws = (g: Geo, p: V, face: number, tall: number, s: number, h: number): Partial<FilmPose> => { const f = {x: Math.sin(face), z: Math.cos(face)}, r = {x: -f.z, z: f.x}; return {handR: at3(add(add(p, f, 0.32), r, s), h * tall), grip: 0.5} }
const VERSION: readonly Shot[] = [
  {dur: 2.7, glide: true, cue: 'murmur', roar: 0.15, caption: 'sp.md09-argument.turn.1', at: (k, g) => { const e = ease(k), T = tallOf(g), C = beside(g), he = k < 0.45, fh = facing(g, 0.6 * ease(k / 0.2)), fc = facing(g, -0.6 * ease(k / 0.2)), a = ease(k / 0.12) * (1 - ease((k - 0.42) / 0.12)), b = ease((k - 0.48) / 0.12), w = Math.sin(k * 13)
    return {cam: behind(g, mix(2.3, 1.95, e), 0.33, mix(1.1, 1.05, e) * T, mix(5, 0.6, e), 0.33, mix(0.5, 0.74, e) * T, 58), hero: {...g.H, face: fh, pose: {mood: he ? 'laugh' : 'neutral', speak: he ? 0.8 : 0, look: he ? null : headOf(C, besideTall(g)), ...(a > 0.05 ? draws(g, g.H, fh, T, 0.02 + 0.13 * w * a, 0.6 + 0.14 * a) : {})}}, other: {...C, face: fc, pose: {mood: he ? 'neutral' : 'laugh', speak: he ? 0 : 0.8, look: he ? headOf(g.H, T) : null, ...(b > 0.05 ? draws(g, C, fc, besideTall(g), 0.02 + 0.13 * Math.sin(k * 13 + 1.6) * b, 0.6 + 0.16 * b) : {})}}} }},
  {dur: 2.5, glide: true, roar: 0.15, caption: 'sp.md09-argument.turn.2', at: (k, g) => { const e = ease(k), T = tallOf(g), t = ease(k / 0.35), n = 0.05 * Math.sin(k * 10) * (1 - ease((k - 0.7) / 0.2))
    return {cam: behind(g, mix(1.95, 1.75, e), 0.33, mix(1.05, 1.0, e) * T, mix(0.6, 0.1, e), 0.33, mix(0.74, 0.8, e) * T, 58), hero: his(g, mix(0.6, 1, t), {mood: 'worried', bend: 0.12 * t + n, speak: k < 0.4 ? 0.8 : 0, look: headOf(beside(g), besideTall(g))}), other: by(g, mix(-0.6, -1, t), {mood: 'worried', bend: 0.12 * t - n, speak: k > 0.35 && k < 0.7 ? 0.8 : 0, look: headOf(g.H, T)})} }},
]

/* ── the song of the other end ── */
export const FAR = (g: Geo) => at3(add(g.H, g.d, 60), 5)
const CHOIR = (g: Geo, on: boolean): More[] => [man(g, 'man:0', -0.85, 0.05, 0, {mood: on ? 'laugh' : 'neutral', joy: on ? 1 : 0, celebrate: on, speak: on ? 0.8 : 0, look: on ? null : FAR(g)}), man(g, 'man:3', 1.5, 0.08, 0, {mood: on ? 'laugh' : 'neutral', joy: on ? 1 : 0, celebrate: on, speak: on ? 0.8 : 0, look: on ? null : FAR(g)})]
const SONG: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'crowd', roar: 0.5, caption: 'sp.md10-other-end.turn.1', at: (k, g) => { const e = ease(k), C = beside(g), T = besideTall(g), up = ease((k - 0.1) / 0.25), f = facing(g, 0), v = {x: Math.sin(f), z: Math.cos(f)}, h = add(add(C, v, 0.03), g.a, 0.17)
    return {cam: behind(g, mix(2.5, 2.2, e), 0.33, mix(1.3, 1.36, e), 40, 0.33, mix(1.5, 3.2, e), mix(58, 52, e)), hero: his(g, 0, {mood: 'neutral', look: FAR(g)}), other: by(g, 0, {mood: 'neutral', look: FAR(g), speak: k > 0.55 ? 0.6 : 0, ...(up > 0.05 ? {[handBy(f, C, add(C, g.a, 1))]: at3(h, mix(0.65, 0.92, up) * T), grip: 0.1} : {})}), more: CHOIR(g, false)} }},
  {dur: 2.4, glide: true, roar: 0.4, caption: 'sp.md10-other-end.turn.2', at: (k, g) => { const e = ease(k), T = tallOf(g), t = ease(k / 0.35), C = beside(g), f = facing(g, -0.9 * t), v = {x: Math.sin(f), z: Math.cos(f)}, hit = 0.03 * Math.abs(Math.sin(k * 12))
    return {cam: behind(g, mix(2.2, 1.8, e), mix(0.33, 0.1, e), mix(1.36, 1.05 * T, e), mix(40, 0.2, ease(k / 0.45)), 0.35, mix(3.2, 0.82 * T, ease(k / 0.45)), mix(52, 56, e)), hero: his(g, 0.7 * ease((k - 0.3) / 0.3), {mood: 'smile', look: k > 0.4 ? headOf(C, besideTall(g)) : FAR(g)}), other: {...C, face: f, pose: {mood: 'laugh', joy: 0.8, speak: k > 0.2 && k < 0.8 ? 0.8 : 0, look: t > 0.4 ? headOf(g.H, T) : null, handR: at3(add(C, v, 0.16 + hit), 0.72 * besideTall(g)), grip: 1}}, more: CHOIR(g, false)} }},
]

/* ── a place kept with one arm, and the one it is kept for comes up the steps ── */
const KEPT: readonly Shot[] = [
  {dur: 2.6, glide: true, cue: 'step', roar: 0.55, caption: 'sp.md12-back.turn.1', at: (k, g) => { const e = ease(k), T = tallOf(g), come = ease(k / 0.6), H = add(g.H, g.d, -1.35 * (1 - come)), C = beside(g), hold = 1 - ease((k - 0.45) / 0.2), push = 0.05 * Math.sin(k * 11) * hold
    return {cam: behind(g, mix(3.0, 2.2, e), mix(0.35, 0.2, e), 1.5, mix(1, 0.4, e), mix(0.2, 0.2, e), mix(1.0, 1.1, e), 58), hero: {...H, face: facing(g, 0), pose: {speed: k < 0.56 ? 1.2 : 0, mood: k > 0.5 ? 'smile' : 'worried', look: k > 0.25 ? headOf(C, besideTall(g)) : null}}, other: {...C, face: facing(g, -0.45), pose: {mood: k > 0.4 ? 'laugh' : 'worried', speak: k > 0.55 ? 0.7 : 0, look: k > 0.3 ? headOf(H, T) : null, ...(hold > 0.05 ? {[handBy(facing(g, -0.45), C, g.H)]: at3(add(add(C, g.a, -0.42 * hold - 0.08), g.d, 0.1), mix(0.6, 0.74, hold) * besideTall(g)), grip: 0} : {})}},
      more: [man(g, 'man:4', -0.72 + push + 0.08 * hold, 0.1, 0.1 * hold, {mood: 'smile', bend: 0.08 * hold})]} }},
  {dur: 2.4, glide: true, roar: 0.5, caption: 'sp.md12-back.turn.2', at: (k, g) => { const e = ease(k), T = tallOf(g), C = beside(g), f = facing(g, -0.8), wipe = ease(k / 0.2) * (1 - ease((k - 0.55) / 0.2)), v = {x: Math.sin(f), z: Math.cos(f)}
    return {cam: behind(g, mix(2.2, 1.8, e), mix(0.2, 0.05, e), mix(1.5, 1.08 * T, e), 0.2, mix(0.2, 0.36, e), mix(1.1, 0.82 * T, e), mix(58, 56, e)), hero: his(g, 0.75 * ease(k / 0.35), {mood: 'smile', look: headOf(C, besideTall(g))}), other: {...C, face: facing(g, mix(-0.45, -0.8, ease(k / 0.3))), pose: {mood: 'worried', panting: true, speak: k > 0.3 && k < 0.85 ? 0.7 : 0, look: headOf(g.H, T), ...(wipe > 0.05 ? {handR: at3(add(C, v, 0.15), mix(0.65, 0.96, wipe) * besideTall(g)), grip: 0.2} : {})}}, more: [man(g, 'man:4', -0.72, 0.1, 0, {mood: 'smile'})]} }},
]

/* ── one picture of all this: the lens is the camera, and somebody is missing from it ── */
/** where the one stands who held the other end, a few steps behind them */
export const OTHER_END = {a: -0.5, d: -1.75}
export const viewer = (g: Geo, f: number) => at3(add(add(g.H, g.d, f), g.a, 0.33), 1.45)
const PHOTO: readonly Shot[] = [
  {dur: 2.2, glide: true, roar: 0.12, caption: 'sp.md17-photo.turn.1', at: (k, g) => { const e = ease(k), T = tallOf(g), pose = k < 0.55, wait = ease((k - 0.6) / 0.2)
    return {cam: behind(g, -mix(2.5, 2.3, e), 0.33, 1.45, -0.2, 0.28, 0.98, 58), hero: his(g, 0, {mood: 'laugh', joy: 1, celebrate: pose, look: viewer(g, 2.3)}), other: by(g, 0, {mood: pose ? 'laugh' : 'surprised', joy: pose ? 1 : 0.2, celebrate: k < 0.45, speak: k > 0.62 ? 0.9 : 0, look: wait > 0.5 ? headOf(add(add(g.H, g.a, OTHER_END.a), g.d, OTHER_END.d), MAN) : viewer(g, 2.3)}),
      more: [man(g, 'man:0', OTHER_END.a, OTHER_END.d, -0.6, {mood: 'neutral', lookDown: 0.3})]} }},
  {dur: 2.7, glide: true, roar: 0.12, caption: 'sp.md17-photo.turn.2', at: (k, g) => { const e = ease(k), M = add(add(g.H, g.a, OTHER_END.a), g.d, OTHER_END.d), C = beside(g), t = ease(k / 0.35), f = facing(g, -1.25 * t), up = ease((k - 0.12) / 0.2) * (1 - ease((k - 0.75) / 0.2)), seen = ease((k - 0.5) / 0.25)
    return {cam: behind(g, -mix(2.3, 2.15, e), mix(0.33, 0.45, e), mix(1.45, 1.52, e), mix(-0.2, -0.5, e), mix(0.28, 0.1, e), mix(0.98, 1.08, e), 58), hero: his(g, -0.9 * ease((k - 0.25) / 0.3), {mood: 'smile', look: k > 0.3 ? headOf(M, MAN) : viewer(g, 2.3)}), other: {...C, face: f, pose: {mood: 'smile', joy: 0.4, speak: k < 0.7 ? 0.8 : 0, look: headOf(M, MAN), ...(up > 0.05 ? points(g, C, f, besideTall(g), M, up) : {})}},
      more: [man(g, 'man:0', OTHER_END.a, OTHER_END.d, mix(-0.6, 0.15, seen), {mood: seen > 0.5 ? 'surprised' : 'neutral', lookDown: 0.3 * (1 - seen), look: seen > 0.5 ? headOf(g.H, tallOf(g)) : null})]} }},
]

export const STAND_SHOTS: Readonly<Record<StandTurnId, Film>> = {
  'turn-place': {with: 'dad', after: null, shots: flow(PLACE)}, 'turn-kick': {with: 'dad', after: null, shots: flow(KICK)}, 'turn-word': {with: 'dad', after: null, shots: flow(WORD)}, 'turn-tall': {with: 'dad', after: null, shots: flow(TALL)}, 'turn-rows': {with: null, after: null, shots: flow(ROWS)},
  'turn-coat': {with: 'dad', after: null, shots: flow(COAT)}, 'turn-rise': {with: 'dad', after: null, shots: flow(RISE)}, 'turn-button': {with: 'dad', after: null, shots: flow(BUTTON)}, 'turn-ends': {with: 'dad', after: null, shots: flow(ENDS)},
  'turn-hat': {with: 'dad', after: null, shots: flow(HAT)}, 'turn-stray': {with: 'mate', after: null, shots: flow(STRAY)}, 'turn-saw': {with: 'dad', after: null, shots: flow(SAW)}, 'turn-loo': {with: 'dad', after: null, shots: flow(LOO)},
  'turn-cough': {with: 'neighbour', after: null, shots: flow(COUGHED)}, 'turn-next': {with: 'dad', after: null, shots: flow(NEXT)},
  'turn-early': {with: 'mate', after: null, shots: flow(EARLY)}, 'turn-wave': {with: 'mate', after: null, shots: flow(WAVE)},
  'turn-board': {with: 'mate', after: null, shots: flow(BOARD)}, 'turn-stay': {with: 'dad', after: null, shots: flow(STAY)}, 'turn-clap': {with: 'mate', after: null, shots: flow(CLAP)}, 'turn-run': {with: 'mate', after: null, shots: flow(RUNS)},
  'turn-version': {with: 'mate', after: null, shots: flow(VERSION)}, 'turn-song': {with: 'mate', after: null, shots: flow(SONG)}, 'turn-kept': {with: 'mate', after: null, shots: flow(KEPT)}, 'turn-photo': {with: 'mate', after: null, shots: flow(PHOTO)},
}
export {by, headOf, his, man}

/** where he stands for it: at the barrier, with room along it for everybody in the picture. Null: he is somewhere else in the ground, and it is told */
export function askSpot(id: StandTurnId, sp: {railZ: number; walkway: {x0: number; x1: number; z0: number}}, x: number, z: number): V | null {
  const at = {x: Math.max(sp.walkway.x0 + 4.7, Math.min(sp.walkway.x1 - 3.2, x)), z: sp.walkway.z0 + 0.7 + (STAND_BACK[id] ?? 0)}
  return Math.hypot(at.x - x, at.z - z) <= STAND_WALK ? at : null
}
/** a step or two along the barrier, never across the stand */
export const STAND_WALK = 3.4
