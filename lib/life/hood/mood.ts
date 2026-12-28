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

export const MOOD_IDS = ['later-mavro', 'later-sunny'] as const
export type MoodFilmId = (typeof MOOD_IDS)[number]
export const isMood = (id: string): id is MoodFilmId => (MOOD_IDS as readonly string[]).includes(id)
/** what the close thing is doing in this frame (rush-render/moodThing.ts draws it into the palms as they are) */
export type MoodNow = {/** the packet in his left hand, one cigarette drawn out of it (0 … 1) and then between his lips */ of: 'mavro'; drawn: number; lips: boolean; /** the match in his right hand burns this high */ flame: number; /** the end of it glows */ ember: number; /** what he breathes out (0 … 1 of its way) */ puff: number}
  | {/** the bottle in his left hand, the opener in his right on its cap */ of: 'sunny'; /** how far the lever has gone (0 … 1) */ lever: number; /** the cap is off, and this far on its way */ off: number; /** the bottle's own breath */ mist: number; /** his right hand has nothing in it any more */ away: boolean}

/** who does it: one of the men of the street (stage.ts → summon), in nobody's colours */
export const MOOD_MAN: Readonly<Record<MoodFilmId, string>> = {'later-mavro': 'man:6', 'later-sunny': 'man:4'}
/** his height, metres */
const TALL: Readonly<Record<MoodFilmId, number>> = {'later-mavro': 1.77, 'later-sunny': 1.8}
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
    return {cam: lens(by(g, mix(1.36, 1.24, e), mix(-0.62, -0.54, e), MOUTH.y - 0.02), {...by(g, MOUTH.n + 0.02, MOUTH.s - 0.035, m.y + 0.02)}, 25), hero: boy(g), other: NOBODY(g), mood: {of: 'mavro', drawn: 1, lips: true, flame: lit, ember: k < 0.2 ? 0 : k < 0.5 ? 1 : 0.55 + 0.25 * Math.sin(k * 20), puff: Math.max(0, (k - 0.56) / 0.44)},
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
    return {cam: lens(by(g, mix(1.4, 1.3, e), mix(0.24, 0.14, e), LIP_Y - 0.06), by(g, 0.2, mix(-0.045, -0.02, e), LIP_Y - 0.01), 27), hero: boy(g), other: NOBODY(g), mood: {of: 'sunny', lever: 1, off: 1, mist: 0, away: true},
      more: man(B, g, {handL: lerp3(by(g, 0.34, -0.12, LIP_Y - 0.26), by(g, 0.297, -0.055, LIP_Y + 0.018), up), handR: by(g, 0.06, 0.27, 0.47 * TALL[B]), grip: 0.85, mood: k > 0.7 ? 'smile' : 'warm', lookDown: -0.3 * up, look: up > 0.5 ? null : by(g, 3, -0.5, LIP_Y + (k > 0.6 ? 0.3 : -0.3))})} }},
  {dur: 1, lens: 'match', street: true, clock: (_k, g) => g.hours?.to, at: (_k, g) => ({cam: street(g), hero: boy(g), other: NOBODY(g)})},
]
export const MOOD_FILMS: Readonly<Record<MoodFilmId, Film>> = {'later-mavro': {kind: 'bridge', with: null, after: null, shots: [...MAVRO]}, 'later-sunny': {kind: 'bridge', with: null, after: null, shots: [...SUNNY]}}

/** kept with the life: this one has been seen */
export const moodCutSeen = (id: MoodFilmId): string => `mood:${id}`
/** between one and the next, days of the life */
export const MOOD_REST = 5, MOOD_DAY = 'mood:day'
/** which one the hours that go by now may be told over: his next, by the hour they end at; null: the light alone, as it was */
export function moodDue(o: {flags: Readonly<Record<string, unknown>>; hours: {from: number; to: number}; /** `dayIndex` */ day: number; /** a first match, a funeral, a night that hurts: nothing is laid over those */ quiet?: boolean}): MoodFilmId | null {
  if (o.quiet || ahead(o.hours.from, o.hours.to) < 60) return null
  const last = o.flags[MOOD_DAY]; if (typeof last === 'number' && o.day - last < MOOD_REST) return null
  // (a match is seen by the light it goes out in, and a beer is the end of a day)
  const fits: Readonly<Record<MoodFilmId, boolean>> = {'later-mavro': o.hours.to >= 16 * 60, 'later-sunny': o.hours.to >= 17 * 60}
  return MOOD_IDS.find(id => fits[id] && !o.flags[moodCutSeen(id)]) ?? null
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
