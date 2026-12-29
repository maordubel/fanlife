/**
 * LIFE · the hood — MOOD CUTS (rule life-mood-cuts; owner, 28.12.2026: "a zoom on a packet of MAVRO, somebody takes one out of
 * it and lights it; a bottle of our own beer is opened: visual elements that lift the directing and belong to the air of the
 * place"). When hours go by in the street, the light no longer only runs over an empty pavement: it runs over a small thing a
 * man beside him does. Three looks and the street again: he sees him, the hands close, the face while the hours pass.
 *
 * Ours only (lib/life/products.ts), in a grown man's hands, never offered to him, never after anything he won. Each is seen once
 * in a life. Pure: which one is due, where there is ground for it, and where everybody and every finger is.
 */
import type {Film, FilmActor, FilmCam, Geo, Shot, V} from './film'
import {ahead, laterAt} from './dayTurn'
import {add, at3, ease, faceTo, mix, tallOf} from './triumph'

export const MOOD_IDS = ['later-mavro', 'later-leah', 'later-sunny', 'later-seeds', 'later-wave'] as const
export type MoodFilmId = (typeof MOOD_IDS)[number]
export const isMood = (id: string): id is MoodFilmId => (MOOD_IDS as readonly string[]).includes(id)
/** what the close thing is doing in this frame (rush-render/moodThing.ts draws it into the palms as they are) */
export type MoodNow = {/** the packet in his left hand, one cigarette drawn out of it (0 … 1) and then between his lips */ of: 'mavro'; drawn: number; lips: boolean; /** the match in his right hand burns this high */ flame: number; /** the end of it glows */ ember: number; /** what he breathes out (0 … 1 of its way) */ puff: number}
  | {/** the bottle in his left hand, the opener in his right on its cap */ of: 'sunny'; /** how far the lever has gone (0 … 1) */ lever: number; /** the cap is off, and this far on its way */ off: number; /** the bottle's own breath */ mist: number; /** his right hand has nothing in it any more */ away: boolean}
  | {/** two bottles: both in his friend's hands, then one with each of them */ of: 'leah'; mine: boolean; /** they drink */ sip: boolean}
  | {/** the bag in his left hand; one seed between his fingers; it has cracked, and its shell is this far on its way down */ of: 'seeds'; seed: boolean; fall: number}
  | {/** a small transistor in his left hand: its aerial is this far out, its needle this far along (0 … 1), and its window glows */ of: 'wave'; rod: number; dial: number; glow: number; /** at his ear, its cloth to it */ ear: number}

/** a close-up is on somebody's lips: where the film means them, whose they are, and whether the lens turns with his face. Every body
 *  stands a little its own way (a hand's breadth, a quarter of a turn): the stage measures where they are and `onLips` moves the shot there */
export type FilmLips = {x: number; y: number; z: number; of: 'hero' | 'cast'; turn: boolean}
/** how far his lips are from where the film means them, and how far his face is turned from his feet */
export type LipsOff = {x: number; y: number; z: number; a: number}
/** a point of the shot (the lens, what it looks at, a hand near his face), brought along with his face; `near` only what is this close to it */
export function onLips<P extends {x: number; y: number; z: number}>(q: P, l: FilmLips, off: LipsOff | null, near = Infinity): P {
  if (!off) return q
  const x = q.x - l.x, z = q.z - l.z, far = Math.hypot(x, q.y - l.y, z), w = near === Infinity ? 1 : Math.max(0, Math.min(1, (near - far) / (near * 0.4))), a = l.turn ? off.a : 0, c = Math.cos(a), s = Math.sin(a)
  return w ? {...q, x: q.x + (l.x + x * c + z * s + off.x - q.x) * w, y: q.y + off.y * w, z: q.z + (l.z - x * s + z * c + off.z - q.z) * w} : q
}

/** who does it: one of the men of the street (stage.ts → summon), in nobody's colours; with the soft drink, a friend his own age */
export const MOOD_MAN: Readonly<Record<MoodFilmId, string>> = {'later-mavro': 'man:6', 'later-leah': 'boy:0', 'later-sunny': 'man:4', 'later-seeds': 'man:3', 'later-wave': 'man:5'}
/** his height, metres */
const TALL = {'later-mavro': 1.77, 'later-sunny': 1.8, 'later-seeds': 1.77, 'later-wave': 1.83} as const
/** how far from the hero he stands */
const FAR = 2.1

const who = (g: Geo): V => add(g.H, g.d, FAR)
/** he stands half to the street: to the side the lens is on, and a little to the boy */
const looks = (g: Geo): V => { const x = g.a.x * 0.92 - g.d.x * 0.4, z = g.a.z * 0.92 - g.d.z * 0.4, n = Math.hypot(x, z); return {x: x / n, z: z / n} }
const right = (f: V): V => ({x: -f.z, z: f.x})
/** a point in front of him: `n` ahead, `s` to his right, `y` up */
const by = (g: Geo, n: number, s: number, y: number) => { const f = looks(g); return at3(add(add(who(g), f, n), right(f), s), y) }
const lens = (from: {x: number; y: number; z: number}, to: {x: number; y: number; z: number}, fov: number): FilmCam => ({...from, lx: to.x, ly: to.y, lz: to.z, fov, near: 0.04})
const lerp3 = (a: {x: number; y: number; z: number}, b: {x: number; y: number; z: number}, k: number) => ({x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k)})
/** the boy stands where he stood and looks over */
const boy = (g: Geo, pose: FilmActor['pose'] = {}): FilmActor => ({...g.H, face: faceTo(g.H, who(g)), pose: {mood: 'neutral', look: at3(who(g), 1.25), ...pose}})
const NOBODY = (g: Geo): FilmActor => ({...g.K, face: 0, pose: {}})
const man = (id: MoodFilmId, g: Geo, pose: FilmActor['pose']) => [{who: MOOD_MAN[id], ...who(g), face: faceTo({x: 0, z: 0}, looks(g)), pose: {mood: 'neutral' as const, palm: true, hang: 0.85, ...pose}}]
const from = (g: Geo) => g.hours?.from
/** the hours go by over his face: nothing moves but the light and what he does */
const pass = (a: number, b: number) => (k: number, g: Geo) => (g.hours ? laterAt(g.hours, (k - a) / (b - a)) : undefined)
/** he sees him: from behind the boy's shoulder, over to the man, who has just put his hand in his pocket */
const seen = (g: Geo, k: number): FilmCam => { const e = ease(k), p = add(add(g.H, g.d, mix(-1.5, -0.6, e)), g.a, mix(0.45, 0.95, e)), q = who(g)
  return {x: p.x, y: mix(1.12 * tallOf(g), 1.38, e), z: p.z, lx: q.x, ly: mix(1.1, 1.28, e), lz: q.z, fov: g.tall ? mix(56, 46, e) : mix(40, 32, e)} }
const street = (g: Geo): FilmCam => { const p = add(g.H, g.d, -3), q = add(g.H, g.d, 4); return {x: p.x, y: 2, z: p.z, lx: q.x, ly: 1.1, lz: q.z, fov: 50} }

/* ── MAVRO: the packet, one of it, and the match ── */
// (an old man stoops: his lips are a hand's breadth before his feet; measured on the bench, scripts/life/pose/mood.mjs)
const M = 'later-mavro', PACK_Y = 0.735 * TALL[M], MOUTH = {n: 0.25, s: -0.05, y: 0.88 * TALL[M]}, HANG = (g: Geo, s: number) => by(g, 0.06, s, 0.47 * TALL[M])
const pack = (g: Geo, k = 1) => lerp3(by(g, 0.12, -0.22, 0.52 * TALL[M]), by(g, 0.36, -0.03, PACK_Y), ease(k))
const MAVRO: readonly Shot[] = [
  {dur: 1.9, lens: 'dolly', glide: true, clock: (_k, g) => from(g), at: (k, g) => ({cam: seen(g, k), hero: boy(g), other: NOBODY(g), mood: k > 0.34 ? {of: 'mavro', drawn: 0, lips: false, flame: 0, ember: 0, puff: 0} : null,
    more: man(M, g, {handL: pack(g, (k - 0.2) / 0.5), handR: HANG(g, 0.27), grip: 0.7, look: k > 0.4 ? pack(g) : null})})},
  // the zoom he asked for: the name on the packet, two fingers on the one that stands out, and it comes
  {dur: 2.4, lens: 'close', cue: 'page', clock: (_k, g) => from(g), at: (k, g) => { const e = ease(k), p = pack(g), come = ease((k - 0.08) / 0.32), go = ease((k - 0.5) / 0.44)
    return {cam: lens(by(g, mix(1.06, 0.94, e), mix(-0.3, -0.2, e), PACK_Y + mix(0.2, 0.17, e)), {...p, y: p.y + mix(0.005, 0.04, e)}, mix(27, 25, e)), hero: boy(g), other: NOBODY(g), mood: {of: 'mavro', drawn: go, lips: false, flame: 0, ember: 0, puff: 0},
      more: man(M, g, {handL: p, handR: lerp3(lerp3(by(g, 0.3, 0.26, PACK_Y - 0.12), by(g, 0.435, -0.018, PACK_Y + 0.036), come), by(g, 0.4, 0.035, PACK_Y + 0.13), go), grip: 0.7, pinch: come, look: p})} }},
  // the match goes to it, and by the time he has breathed out the hours have gone
  {dur: 2.6, lens: 'close', cue: 'match', clock: pass(0.3, 0.96), at: (k, g) => { const lit = k < 0.12 ? k / 0.12 : k < 0.46 ? 1 : Math.max(0, 1 - (k - 0.46) / 0.08), to = ease(k / 0.2), off = ease((k - 0.48) / 0.24), e = ease(k), m = by(g, MOUTH.n, MOUTH.s, MOUTH.y)
    return {cam: lens(by(g, mix(1.36, 1.24, e), mix(-0.62, -0.54, e), MOUTH.y - 0.02), {...by(g, MOUTH.n + 0.02, MOUTH.s - 0.035, m.y + 0.02)}, 25), lips: {...m, of: 'cast', turn: true}, hero: boy(g), other: NOBODY(g), mood: {of: 'mavro', drawn: 1, lips: true, flame: lit, ember: k < 0.2 ? 0 : k < 0.5 ? 1 : 0.55 + 0.25 * Math.sin(k * 20), puff: Math.max(0, (k - 0.56) / 0.44)},
      more: man(M, g, {handR: lerp3(lerp3(by(g, 0.4, 0.12, MOUTH.y - 0.2), by(g, MOUTH.n + 0.125, MOUTH.s + 0.02, MOUTH.y - 0.128), to), by(g, 0.3, 0.34, MOUTH.y - 0.5), off), handL: HANG(g, -0.3), grip: 0.5, pinch: 1 - off, look: k < 0.5 ? by(g, 1.2, 0.05, MOUTH.y - 0.12) : by(g, 3, 1.1, MOUTH.y + 0.4)})} }},
  {dur: 1, lens: 'match', street: true, clock: (_k, g) => g.hours?.to, at: (_k, g) => ({cam: street(g), hero: boy(g), other: NOBODY(g)})},
]

/* ── SUNNY: the opener, the cap, and the light going down over the first of it ── */
const B = 'later-sunny', HOLD_Y = 0.68 * TALL[B], LIP_Y = 0.892 * TALL[B], NECK = 0.12
const bottle = (g: Geo, k = 1) => lerp3(by(g, 0.14, -0.24, 0.5 * TALL[B]), by(g, 0.33, -0.04, HOLD_Y), ease(k))
const SUNNY: readonly Shot[] = [
  {dur: 1.9, lens: 'dolly', glide: true, clock: (_k, g) => from(g), at: (k, g) => ({cam: seen(g, k), hero: boy(g), other: NOBODY(g), mood: {of: 'sunny', lever: 0, off: 0, mist: 0, away: k < 0.45},
    more: man(B, g, {handL: bottle(g, (k - 0.1) / 0.5), handR: lerp3(by(g, 0.06, 0.27, 0.47 * TALL[B]), by(g, 0.33, 0.12, HOLD_Y + NECK), ease((k - 0.3) / 0.6)), grip: 0.8, mood: 'warm', look: bottle(g)})})},
  {dur: 2.2, lens: 'close', marks: [{at: 1.05, cue: 'cap'}], clock: (_k, g) => from(g), at: (k, g) => { const e = ease(k), p = bottle(g), set = ease(k / 0.26), lever = ease((k - 0.3) / 0.18), gone = Math.max(0, (k - 0.48) / 0.52), aside = ease((k - 0.6) / 0.35)
    return {cam: lens(by(g, mix(1.38, 1.27, e), mix(-0.12, -0.05, e), HOLD_Y + mix(0.16, 0.13, e)), {...by(g, 0.33, mix(-0.045, -0.06, e), p.y + mix(0.045, 0.06, e))}, 25), hero: boy(g), other: NOBODY(g), mood: {of: 'sunny', lever, off: gone, mist: gone, away: false},
      more: man(B, g, {handL: p, handR: lerp3(lerp3(by(g, 0.35, 0.12, HOLD_Y + NECK + 0.03), by(g, 0.35, -0.01, HOLD_Y + NECK + 0.002 + 0.045 * lever), set), by(g, 0.3, 0.24, HOLD_Y + 0.02), aside), grip: 0.85, mood: 'warm', look: p})} }},
  {dur: 2.7, lens: 'close', clock: pass(0.22, 0.94), at: (k, g) => { const up = ease((k - 0.05) / 0.26) * (1 - ease((k - 0.62) / 0.24)), e = ease(k)
    return {cam: lens(by(g, mix(1.4, 1.3, e), mix(0.24, 0.14, e), LIP_Y - 0.06), by(g, 0.2, mix(-0.045, -0.02, e), LIP_Y - 0.01), 27), hero: boy(g), other: NOBODY(g), lips: {...by(g, 0.2, -0.03, LIP_Y - 0.02), of: 'cast', turn: true}, mood: {of: 'sunny', lever: 1, off: 1, mist: 0, away: true},
      more: man(B, g, {handL: lerp3(by(g, 0.34, -0.12, LIP_Y - 0.26), by(g, 0.297, -0.055, LIP_Y + 0.018), up), handR: by(g, 0.06, 0.27, 0.47 * TALL[B]), grip: 0.85, mood: k > 0.7 ? 'smile' : 'warm', lookDown: -0.3 * up, look: up > 0.5 ? null : by(g, 3, -0.5, LIP_Y + (k > 0.6 ? 0.3 : -0.3))})} }},
  {dur: 1, lens: 'match', street: true, clock: (_k, g) => g.hours?.to, at: (_k, g) => ({cam: street(g), hero: boy(g), other: NOBODY(g)})},
]

/* ── LEAH: "Ask for two." A friend comes with two of them; they touch, and the light goes over the first of it ── */
const NEXT = 0.95, two = (g: Geo) => tallOf(g)
/** his friend, `far` from him and turned to him */
const pal = (g: Geo, far: number, pose: FilmActor['pose']) => { const p = add(g.H, g.d, far); return [{who: MOOD_MAN['later-leah'], ...p, face: faceTo(p, g.H), pose: {mood: 'smile' as const, palm: true, hang: 0.7, grip: 0.85, look: at3(g.H, 0.93 * two(g)), ...pose}}] }
/** a point between them: `n` from him toward his friend, `s` to the lens, `y` of his height */
const mid = (g: Geo, n: number, s: number, y: number) => at3(add(add(g.H, g.d, n), g.a, s), y * two(g))
const LEAH: readonly Shot[] = [
  {dur: 1.9, lens: 'dolly', glide: true, clock: (_k, g) => from(g), at: (k, g) => { const far = mix(2, NEXT, ease(k / 0.8)), n = (o: number) => far - o, give = ease((k - 0.55) / 0.4), p = add(add(g.H, g.d, mix(-1.5, -0.75, ease(k))), g.a, mix(0.5, 0.85, ease(k)))
    return {cam: {x: p.x, y: mix(1.1, 1.02, ease(k)) * two(g), z: p.z, ...(({x, z}) => ({lx: x, lz: z}))(mid(g, 0.95, 0, 0)), ly: 0.78 * two(g), fov: g.tall ? mix(56, 48, ease(k)) : mix(40, 34, ease(k))}, hero: boy(g, {mood: 'smile', look: mid(g, far, 0, 0.9), palm: true, hang: 0.7, handR: mid(g, mix(0.08, 0.34, give), mix(-0.17, -0.06, give), mix(0.5, 0.66, give))}), other: NOBODY(g), mood: {of: 'leah', mine: false, sip: false},
      more: pal(g, far, {speed: k < 0.75 ? 1.5 * (1 - ease((k - 0.45) / 0.3)) : 0, handL: mid(g, n(mix(0.24, 0.42, give)), mix(-0.12, -0.05, give), mix(0.64, 0.7, give)), handR: mid(g, n(0.24), 0.13, 0.64)})} }},
  // the two of them, close: they touch
  {dur: 2, lens: 'close', marks: [{at: 0.92, cue: 'clink'}], clock: (_k, g) => from(g), at: (k, g) => { const e = ease(k), to = ease(k / 0.46), back = 0.035 * ease((k - 0.48) / 0.3), gap = mix(0.13, 0.04, to) + back, up = mix(0.62, 0.7, ease(k / 0.5))
    return {cam: {...mid(g, NEXT / 2, mix(1.12, 1, e), 0.74), ...(({x, y, z}) => ({lx: x, ly: y, lz: z}))(mid(g, NEXT / 2, 0, up + 0.02)), fov: 33, near: 0.04}, hero: boy(g, {mood: 'smile', look: mid(g, NEXT / 2, 0, up), palm: true, hang: 0.7, grip: 0.85, handR: mid(g, NEXT / 2 - gap, 0, up)}), other: NOBODY(g), mood: {of: 'leah', mine: true, sip: false},
      more: pal(g, NEXT, {handR: mid(g, NEXT / 2 + gap, 0, up), look: mid(g, NEXT / 2, 0, up)})} }},
  // over his friend's shoulder: him, and the first of it
  {dur: 2.6, lens: 'close', clock: pass(0.2, 0.94), at: (k, g) => { const e = ease(k), up = ease((k - 0.04) / 0.26) * (1 - ease((k - 0.6) / 0.24)), sip = (n: number, q: number, y: number) => lerp3(mid(g, n < 0.5 ? 0.24 : NEXT - 0.24, q, 0.68), mid(g, n, q * 0.3, y), up)
    return {cam: {...mid(g, mix(1.92, 1.8, e), mix(0.62, 0.54, e), 0.98), ...(({x, y, z}) => ({lx: x, ly: y, lz: z}))(mid(g, 0, 0.03, 0.84)), fov: g.tall ? 31 : 27, near: 0.04}, hero: boy(g, {mood: k > 0.68 ? 'smile' : 'warm', look: up > 0.5 ? null : mid(g, NEXT, 0, 0.92), lookDown: -0.25 * up, palm: true, hang: 0.7, grip: 0.85, handR: sip(0.21, -0.12, 0.875)}), other: NOBODY(g), lips: {...mid(g, 0.16, 0, 0.865), of: 'hero', turn: false}, mood: {of: 'leah', mine: true, sip: true},
      more: pal(g, NEXT, {handR: sip(NEXT - 0.21, 0.12, 0.84), look: null})} }},
  {dur: 1, lens: 'match', street: true, clock: (_k, g) => g.hours?.to, at: (_k, g) => ({cam: street(g), hero: boy(g), other: NOBODY(g)})},
]

/* ── GATE 5: one seed out of the bag, the crack of it, and its shell ── */
const G = 'later-seeds', BAG_Y = 0.66 * TALL[G], TEETH = {n: 0.17, s: -0.04, y: 0.9 * TALL[G]}
const bag = (g: Geo, k = 1) => lerp3(by(g, 0.14, -0.24, 0.5 * TALL[G]), by(g, 0.33, -0.05, BAG_Y), ease(k))
const SEEDS: readonly Shot[] = [
  {dur: 1.9, lens: 'dolly', glide: true, clock: (_k, g) => from(g), at: (k, g) => ({cam: seen(g, k), hero: boy(g), other: NOBODY(g), mood: {of: 'seeds', seed: false, fall: 0},
    more: man(G, g, {handL: bag(g, (k - 0.05) / 0.5), handR: lerp3(by(g, 0.06, 0.27, 0.47 * TALL[G]), by(g, 0.33, 0.12, BAG_Y + 0.16), ease((k - 0.3) / 0.6)), grip: 0.75, mood: 'warm', look: bag(g)})})},
  {dur: 2.1, lens: 'close', cue: 'page', clock: (_k, g) => from(g), at: (k, g) => { const e = ease(k), p = bag(g), dip = ease((k - 0.05) / 0.32), out = ease((k - 0.5) / 0.4)
    return {cam: lens(by(g, mix(1.4, 1.28, e), mix(-0.12, -0.05, e), BAG_Y + 0.2), {...by(g, 0.33, -0.045, BAG_Y + mix(0.045, 0.085, e))}, 27), hero: boy(g), other: NOBODY(g), mood: {of: 'seeds', seed: k > 0.46, fall: 0},
      more: man(G, g, {handL: p, handR: lerp3(lerp3(by(g, 0.33, 0.09, BAG_Y + 0.17), by(g, 0.36, -0.03, BAG_Y + 0.07), dip), by(g, 0.36, 0.02, BAG_Y + 0.24), out), grip: 0.75, pinch: dip, mood: 'warm', look: p})} }},
  {dur: 2.6, lens: 'close', marks: [{at: 0.86, cue: 'crack'}], clock: pass(0.3, 0.95), at: (k, g) => { const to = ease(k / 0.3), off = ease((k - 0.42) / 0.26), e = ease(k)
    return {cam: lens(by(g, mix(1.42, 1.32, e), mix(-0.5, -0.42, e), TEETH.y - 0.03), by(g, 0.18, -0.06, TEETH.y + 0.005), 27), hero: boy(g), other: NOBODY(g), lips: {...by(g, TEETH.n, TEETH.s, TEETH.y), of: 'cast', turn: true}, mood: {of: 'seeds', seed: k < 0.33, fall: Math.max(0, (k - 0.33) / 0.3)},
      more: man(G, g, {handR: lerp3(lerp3(by(g, 0.36, 0.1, TEETH.y - 0.2), by(g, TEETH.n + 0.085, TEETH.s + 0.01, TEETH.y - 0.055), to), by(g, 0.3, 0.2, TEETH.y - 0.36), off), handL: by(g, 0.3, -0.12, BAG_Y - 0.08), grip: 0.75, pinch: 1 - 0.6 * off, mood: k > 0.6 ? 'smile' : 'warm', look: k < 0.4 ? by(g, 2, 0.1, TEETH.y - 0.1) : by(g, 3, 1, TEETH.y + 0.25)})} }},
  {dur: 1, lens: 'match', street: true, clock: (_k, g) => g.hours?.to, at: (_k, g) => ({cam: street(g), hero: boy(g), other: NOBODY(g)})},
]

/* ── THE WAVE: the aerial out, the needle along, and somebody else's ground at his ear while the light goes ── */
const W = 'later-wave', SET_Y = 0.7 * TALL[W], EAR = {n: 0.09, s: -0.145, y: 0.905 * TALL[W]}
const set = (g: Geo, k = 1) => lerp3(by(g, 0.14, -0.24, 0.5 * TALL[W]), by(g, 0.35, -0.04, SET_Y), ease(k))
const WAVE: readonly Shot[] = [
  {dur: 1.9, lens: 'dolly', glide: true, clock: (_k, g) => from(g), at: (k, g) => ({cam: seen(g, k), hero: boy(g), other: NOBODY(g), mood: {of: 'wave', rod: 0, dial: 0.12, glow: 0, ear: 0},
    more: man(W, g, {handL: set(g, (k - 0.05) / 0.5), handR: lerp3(by(g, 0.06, 0.27, 0.47 * TALL[W]), by(g, 0.36, 0.03, SET_Y + 0.105), ease((k - 0.3) / 0.6)), grip: 0.7, pinch: ease((k - 0.5) / 0.4), mood: 'neutral', look: set(g)})})},
  // two fingers draw it out; then the thumb on the wheel, and the needle runs until it stands
  {dur: 2.5, lens: 'close', cue: 'click', marks: [{at: 1.45, cue: 'radio'}], clock: (_k, g) => from(g), at: (k, g) => { const e = ease(k), p = set(g), rod = ease((k - 0.06) / 0.34), turn = ease((k - 0.44) / 0.14), run = ease((k - 0.58) / 0.34)
    return {cam: lens(by(g, mix(1.3, 1.18, e), mix(-0.24, -0.14, e), SET_Y + mix(0.2, 0.15, e)), {...p, y: p.y + mix(0.075, 0.05, e)}, 27), hero: boy(g), other: NOBODY(g), mood: {of: 'wave', rod, dial: mix(0.12, 0.66, run) - 0.05 * Math.sin(run * 9) * (1 - run), glow: turn, ear: 0},
      more: man(W, g, {handL: p, handR: lerp3(lerp3(by(g, 0.37, 0.0, SET_Y + 0.102), by(g, 0.37, 0.05, SET_Y + 0.285), rod), by(g, 0.378, 0.004, SET_Y + 0.062 + 0.007 * Math.sin(run * 7)), turn), grip: 0.7, pinch: 1 - 0.4 * turn, mood: 'neutral', look: p})} }},
  {dur: 2.6, lens: 'close', clock: pass(0.2, 0.95), at: (k, g) => { const up = ease(k / 0.24), e = ease(k), hears = k > 0.6
    return {cam: lens(by(g, mix(1.42, 1.3, e), mix(-0.5, -0.4, e), EAR.y - 0.05), by(g, 0.12, -0.06, EAR.y - 0.015), 28), hero: boy(g), other: NOBODY(g), lips: {...by(g, 0.17, -0.04, 0.89 * TALL[W]), of: 'cast', turn: false}, mood: {of: 'wave', rod: 1, dial: 0.66, glow: 1, ear: up},
      more: man(W, g, {handL: lerp3(by(g, 0.26, -0.25, EAR.y - 0.27), by(g, EAR.n, EAR.s, EAR.y - 0.015), up), handR: by(g, 0.06, 0.27, 0.47 * TALL[W]), grip: 0.7, mood: hears ? 'smile' : 'neutral', lookDown: hears ? 0 : 0.16, look: hears ? by(g, 3, 0.5, EAR.y + 0.35) : null})} }},
  {dur: 1, lens: 'match', street: true, clock: (_k, g) => g.hours?.to, at: (_k, g) => ({cam: street(g), hero: boy(g), other: NOBODY(g)})},
]
const film = (shots: readonly Shot[]): Film => ({kind: 'bridge', with: null, after: null, shots: [...shots]})
export const MOOD_FILMS: Readonly<Record<MoodFilmId, Film>> = {'later-mavro': film(MAVRO), 'later-leah': film(LEAH), 'later-sunny': film(SUNNY), 'later-seeds': film(SEEDS), 'later-wave': film(WAVE)}

/** kept with the life: this one has been seen */
export const moodCutSeen = (id: MoodFilmId): string => `mood:${id}`
/** between one and the next, days of the life */
export const MOOD_REST = 5, MOOD_DAY = 'mood:day', /** the day he last won something, whatever came after it */ WON_DAY = 'won:day'
/** a grown man's cigarette and a grown man's beer */
const ADULTS: ReadonlySet<MoodFilmId> = new Set(['later-mavro', 'later-sunny'])
/** which one the hours that go by now may be told over: his next, by the hour they end at; null: the light alone, as it was */
export function moodDue(o: {flags: Readonly<Record<string, unknown>>; hours: {from: number; to: number}; /** `dayIndex` */ day: number; /** a first match, a funeral, a night that hurts: nothing is laid over those */ quiet?: boolean; /** he has won something today: no cigarette and no beer comes after it, or it would look like the prize */ won?: boolean}): MoodFilmId | null {
  if (o.quiet || ahead(o.hours.from, o.hours.to) < 60) return null
  const last = o.flags[MOOD_DAY]; if (typeof last === 'number' && o.day - last < MOOD_REST) return null
  // (a match is seen by the light it goes out in, and a beer is the end of a day)
  const fits: Readonly<Record<MoodFilmId, boolean>> = {'later-mavro': o.hours.to >= 16 * 60, 'later-sunny': o.hours.to >= 17 * 60, /* daylight, for two boys and a bottle each */ 'later-leah': o.hours.from >= 9 * 60 && o.hours.to > o.hours.from && o.hours.to <= 18.5 * 60, 'later-seeds': o.hours.to >= 12 * 60, 'later-wave': o.hours.to >= 14 * 60}
  return MOOD_IDS.find(id => fits[id] && !(o.won && ADULTS.has(id)) && !o.flags[moodCutSeen(id)]) ?? null
}
/** ground for it: he and the man, and the lens beside them; which way it is, or null */
export function moodRoom(hero: V, heading: number, stands: (x: number, z: number) => boolean): {at: V; toward: V} | null {
  const ok = (o: V, u: V, n: readonly number[]) => n.every(q => { const p = add(o, u, q); return stands(p.x, p.z) })
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { const d = {x: Math.sin(heading + turn), z: Math.cos(heading + turn)}
    if (!ok(hero, d, [0.6, 1.3, FAR])) continue
    for (const s of [1, -1]) { const a = {x: -d.z * s, z: d.x * s}
      // (his face is seen from the side of `a`: there the lens stands, and the street is behind him)
      if (ok(add(hero, d, FAR), a, [-0.5, 0.5, 1.1]) && ok(add(hero, d, 1.6), a, [0.5, 1]) && ok(add(hero, d, -0.4), a, [0.5, 0.9]) && ok(add(hero, d, -1.5), a, [0.45])) return {at: add(hero, d, 3), toward: add(hero, a, 10)} } }
  return null
}
