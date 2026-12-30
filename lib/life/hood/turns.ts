/**
 * LIFE · the hood — THE TURN IS SEEN (rule life-the-turn-is-seen; owner, 27.12.2026: "there is no direct link between the story,
 * the game and the picture"). A turn is what changes under his feet: a bigger boy takes the ball, the crossing is jammed. It was
 * told over a street where none of it happened. Now it happens: a few seconds on the same pavement, each line said over the very
 * thing it names, and only then the answers. Pure: which turn has a picture, who is in it, and where there is ground for it.
 */
import type {Film, FilmActor, FilmCam, Geo, Shot, V} from './film'
import {FAMILY_FILMS, FAMILY_IDS, FAMILY_ROOM, FAMILY_SHOTS, isFamily, type FamilyTurnId} from './family-turns'
import {STAND_SHOTS, STAND_TURN_IDS, type StandTurnId} from './stand-turns'
import {TEAM_ROOM, TEAM_SHOTS, TEAM_TURN_IDS, type TeamTurnId} from './team-turns'
import {TABLE_ROOM, TABLE_SHOTS, TABLE_TURN_IDS, type TableTurnId} from './table-turns'
import {add, at3, ease, faceTo, flow, mix, tallOf} from './triumph'
import {YOUNG_ROOM, YOUNG_SHOTS, YOUNG_TURN_IDS, type YoungTurnId} from './young-turns'

export type TurnFilmId = 'turn-ball' | 'turn-jam' | 'turn-count' | 'turn-left' | 'turn-loaf' | 'turn-news' | 'turn-drawer' | 'turn-lace' | 'turn-note' | 'turn-stare' | 'turn-small' | 'turn-two' | 'turn-window' | 'turn-stub' | 'turn-hook' | 'turn-queue' | 'turn-wire' | 'turn-gold' | 'turn-swap' | 'turn-sheet' | 'turn-last' | YoungTurnId | TeamTurnId | StandTurnId | FamilyTurnId | TableTurnId
/** the turn of a mission, and the picture it happens in */
export const TURN_FILMS: Readonly<Record<string, TurnFilmId>> = {...FAMILY_FILMS, 'one-ticket': 'turn-ticket', 'the-street-empties': 'turn-away', 'open-wall': 'turn-ball', 'first-noise': 'turn-jam', 'six-short': 'turn-count', 'm02-left-foot': 'turn-left',
  'half-a-loaf': 'turn-loaf', 'm01-frequency': 'turn-news', 'f01-drawer': 'turn-drawer', 'm06-double-knot': 'turn-lace',
  'the-wall': 'turn-note', 'monday-colours': 'turn-stare', 'lead-the-way': 'turn-small', 'know-in-time': 'turn-two', 'the-window': 'turn-window', 'no-ticket': 'turn-stub', 'hta-the-double': 'turn-hook', 'the-way-in': 'turn-queue', 'open-radio': 'turn-wire', 'm05-gold': 'turn-gold', 'her-seat': 'turn-place', 'missing-square': 'turn-swap', 'the-banner': 'turn-sheet', 'm04-last-square': 'turn-last',
  // what the match asks him, on the step he stands on (stand-turns.ts)
  'hta-sixteen-years': 'turn-kick', 'hta-how-many': 'turn-word', 'hta-two-gates': 'turn-ends', 'pao-first-to-see': 'turn-tall', 'pao-dads-seat': 'turn-rows', 'pao-other-side': 'turn-coat', 'pao-first-look': 'turn-rise', 'pao-same-coat': 'turn-button',
  // the small moments of a matchday, inside their piece of a match (story/slice.ts)
  'md05-kickoff': 'turn-hat', 'md03-warmup': 'turn-stray', 'md08-goal': 'turn-saw', 'md11-halftime': 'turn-loo', 'md07-flag': 'turn-cough', 'md16-whistle': 'turn-next', 'md14-three-rows': 'turn-early', 'ul01-wrong-song': 'turn-wave',
  'md13-board': 'turn-board', 'md15-last-stretch': 'turn-stay', 'md04-response': 'turn-clap', 'md06-run': 'turn-run', 'md09-argument': 'turn-version', 'md10-other-end': 'turn-song', 'md12-back': 'turn-kept', 'md17-photo': 'turn-photo',
  // the morning he plays himself (team-turns.ts)
  'md20-bench': 'turn-bench', 'md21-first-touch': 'turn-first', 'md22-three-passes': 'turn-again', 'md23-defend': 'turn-stop', 'md24-shirt-after': 'turn-loan',
  // the old evening, in somebody else's folder
  'ul10-interview': 'turn-folder',
  // his young years (young-turns.ts)
  'm03-rafis-bank': 'turn-bank', 'f05-after': 'turn-coats', 'dads-hero': 'turn-laugh', 'the-box': 'turn-box', 'too-dear': 'turn-hatful', 'f03-window': 'turn-size', 'f04-round': 'turn-lost'}
/** those of the street and the flat, which look for ground of their own (turnRoom) */
export type StreetTurnId = Exclude<TurnFilmId, StandTurnId>
export const STREET_TURN_IDS: readonly StreetTurnId[] = ['turn-ball', 'turn-jam', 'turn-count', 'turn-left', 'turn-loaf', 'turn-news', 'turn-drawer', 'turn-lace', 'turn-note', 'turn-stare', 'turn-small', 'turn-two', 'turn-window', 'turn-stub', 'turn-hook', 'turn-queue', 'turn-wire', 'turn-gold', 'turn-swap', 'turn-sheet', 'turn-last', ...YOUNG_TURN_IDS, ...TEAM_TURN_IDS, ...FAMILY_IDS, ...TABLE_TURN_IDS]
export const TURN_FILM_IDS: readonly TurnFilmId[] = [...STREET_TURN_IDS, ...STAND_TURN_IDS]
export const inTheStand = (id: TurnFilmId): id is StandTurnId => (STAND_TURN_IDS as readonly string[]).includes(id)
/** at a table of its own, on its two chairs: where it is played is where they sit */
export const atTheTable = (id: TurnFilmId | undefined): id is TableTurnId => !!id && (TABLE_TURN_IDS as readonly string[]).includes(id)
/** how far ahead of him each one needs ground, metres */
export const TURN_ROOM: Readonly<Record<StreetTurnId, number>> = {...FAMILY_ROOM, ...TABLE_ROOM, 'turn-ball': 3.2, 'turn-jam': 2.6, 'turn-count': 0.6, 'turn-left': 3.2, 'turn-loaf': 1.7, 'turn-news': 1.7, 'turn-drawer': 1.1, 'turn-lace': 1.6, 'turn-note': 2.6, 'turn-stare': 2.2, 'turn-small': 1.4, 'turn-two': 3.4, 'turn-window': 2.4, 'turn-stub': 1.2, 'turn-hook': 1.7, 'turn-queue': 2.0, 'turn-wire': 1.7, 'turn-gold': 1.1, 'turn-swap': 1.4, 'turn-sheet': 1.7, 'turn-last': 3.6, ...YOUNG_ROOM, ...TEAM_ROOM}
/** what happens between him and Mum or Dad happens in the flat; the rest is the street's, and nobody of the street stands in his room */
export const TURN_HOME: readonly TurnFilmId[] = ['turn-loaf', 'turn-news', 'turn-drawer', 'turn-hook', 'turn-wire', 'turn-gold']
/** those that need no more than a room: the lens is near, and he is alone or with one of his own */
const NEAR: readonly TurnFilmId[] = ['turn-stub', 'turn-count', 'turn-loaf', 'turn-news', 'turn-drawer', 'turn-lace', 'turn-hook', 'turn-wire', 'turn-gold']

const NOBODY = (g: Geo): FilmActor => ({...g.K, face: 0, pose: {}})
/** his own left, when he faces `f` */
const leftOf = (f: V): V => ({x: f.z, z: -f.x})
const back = (d: V): V => ({x: -d.x, z: -d.z})
/** over his shoulder: `b` behind him, `s` to the lens's side, `y` up as a part of his height, on a point `at` */
export const over = (g: Geo, b: number, s: number, y: number, at: V, ly: number, fov: number): FilmCam => { const p = add(add(g.H, g.d, -b), g.a, s); return {x: p.x, y: y * tallOf(g), z: p.z, lx: at.x, ly, lz: at.z, fov} }
/** the short way round from one bearing to another */
const turnTo = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))
/** a ball kicked along: it runs a little ahead and waits for the next touch */
const BALL_R = 0.11

/* ── a bigger boy, and he only ever goes left ── */
/** where the big one is, `k` 0 … 1 of his run to the ball */
const inTo = (g: Geo, k: number): V => add(g.H, g.d, mix(3.0, 0.98, ease(k)))
/** and off with it: to his own left, away from the wall */
const offTo = (g: Geo, k: number): {p: V; f: V} => { const f = back(g.d), l = leftOf(f), w = {x: l.x * 0.78 - f.x * 0.62, z: l.z * 0.78 - f.z * 0.62}, n = Math.hypot(w.x, w.z), u = {x: w.x / n, z: w.z / n}; return {p: add(inTo(g, 1), u, 2.3 * ease(k)), f: u} }
const TAKEN: readonly Shot[] = [
  {dur: 2.6, glide: true, caption: 'sp.wall.turn.1', at: (k, g) => { const b = inTo(g, k / 0.7), T = tallOf(g), foot = k > 0.7, c = add(g.H, g.d, 0.5), p = add(c, g.a, 3.1)
    return {thing: {id: 'ball', up: 0, at: at3(add(g.H, g.d, foot ? mix(0.34, 0.62, ease((k - 0.7) / 0.2)) : 0.34), BALL_R)}, cam: {x: p.x, y: 1.05, z: p.z, lx: c.x, ly: 0.78, lz: c.z, fov: g.tall ? 56 : 40},
      hero: {...g.H, face: faceTo(g.H, b), pose: {mood: k < 0.45 ? 'neutral' : 'surprised', look: at3(b, k < 0.55 ? 1.2 : 1.48)}}, other: {...b, face: faceTo(b, g.H), pose: {speed: k < 0.66 ? 2.6 : 0, mood: 'smile', look: k > 0.6 ? at3(g.H, 0.9 * T) : null}}} }},
  {dur: 2.4, glide: true, caption: 'sp.wall.turn.2', at: (k, g) => { const o = offTo(g, k), run = 0.38 + 0.12 * Math.abs(Math.sin(k * 9)), q = ease(k / 0.3), lay = add(g.H, g.d, 0.62), at = add(o.p, o.f, run)
    // (from under his foot it goes round him, and then it is his)
    return {thing: {id: 'ball', up: 0, at: at3({x: mix(lay.x, at.x, q), z: mix(lay.z, at.z, q)}, BALL_R)}, cam: over(g, 1.5, 0.42, 1.12, o.p, 0.7, g.tall ? 60 : 42),
      hero: {...g.H, face: faceTo(g.H, o.p), pose: {mood: 'worried', look: at3(o.p, 0.9)}}, other: {...o.p, face: Math.atan2(o.f.x, o.f.z), pose: {speed: 1.9, mood: 'smile', lookDown: 0.3}}} }},
  // and by the gate, somebody else, another ball: it goes down twice
  {dur: 2.7, glide: true, caption: 'sp.wall.turn.3', marks: [{at: 0.95, cue: 'click'}, {at: 1.85, cue: 'click'}], at: (k, g) => { const B = add(add(g.H, g.d, 2.9), g.a, 0.25), f = back(g.d), hop = Math.abs(Math.cos((k * 2.7 - 0.05) / 0.9 * Math.PI)), hand = add(B, f, 0.24), o = offTo(g, 1)
    return {thing: {id: 'hoop', up: 0, at: at3(hand, mix(0.13, 0.66, hop))}, cam: over(g, mix(1.5, 0.95, ease(k)), 0.42, 1.12, B, 0.72, g.tall ? 52 : 38),
      hero: {...g.H, face: faceTo(g.H, B), pose: {mood: 'surprised', look: at3(B, 0.7)}}, other: {...add(o.p, o.f, 1.2 * k), face: Math.atan2(o.f.x, o.f.z), pose: {speed: 1.2}},
      more: [{who: 'boy:1', ...B, face: Math.atan2(f.x, f.z), pose: {mood: 'warm', look: at3(hand, 0.5), handR: at3(add(hand, leftOf(f), -0.05), mix(0.62, 0.8, hop))}}]} }},
]

/* ── the crossing is jammed, and over the roofs it has started ── */
const JAM = 9
/** the people who stand before him, all of them on their way to one place and hardly moving, shoulder to shoulder */
const jammed = (g: Geo, sec: number): (FilmActor & {who: string})[] => Array.from({length: JAM}, (_, i) => { const row = 1.25 + 0.55 * (i % 3), v = 0.24 + 0.05 * (i % 4), s = 0.62 * (i - 4.6) + 0.2 * (i % 2) + v * sec, p = add(add(g.H, g.d, row), g.a, s)
  return {who: i % 3 ? `man:${i - 1 - Math.floor(i / 3)}` : `pal:${i / 3}`, ...p, face: Math.atan2(g.a.x, g.a.z) + 0.25 * Math.sin(i * 2.3), pose: {speed: v, mood: 'warm', joy: 0.7, look: at3(add(p, g.a, 3), 1.9)}} })
const CROSSING: readonly Shot[] = [
  {dur: 2.7, glide: true, open: true, caption: 'sp.noise.turn.1', at: (k, g) => ({cam: over(g, mix(1.75, 1.45, ease(k)), 0.3, 1.02, add(g.H, g.d, 2), 1.0, g.tall ? 62 : 44),
    hero: {...g.H, face: faceTo(g.H, g.K) + 0.35 * Math.sin(k * 6), pose: {mood: 'worried', look: at3(add(add(g.H, g.d, 2), g.a, Math.sin(k * 6)), 1.5)}}, other: NOBODY(g), more: jammed(g, k * 2.7)})},
  {dur: 2.9, glide: true, open: true, cue: 'swell', roar: 0.8, flood: k => ease(k / 0.5), caption: 'sp.noise.turn.2', at: (k, g) => { const far = add(g.H, g.d, 9)
    return {cam: over(g, mix(1.45, 1.7, ease(k)), 0.3, mix(1.02, 1.12, ease(k)), far, mix(1.4, 3.1, ease(k / 0.7)), g.tall ? 62 : 44),
      hero: {...g.H, face: faceTo(g.H, g.K), pose: {mood: 'surprised', joy: 0.6, lookDown: -0.4 * ease(k * 2)}}, other: NOBODY(g), more: jammed(g, 2.7 + k * 2.9)} }},
]

/* ── on the kerb, and it is nineteen, and again nineteen ── */
const count = (g: Geo, k: number, n: number): FilmActor => { const T = tallOf(g), f = {x: g.d.x * 0.35 + g.a.x * 0.94, z: g.d.z * 0.35 + g.a.z * 0.94}, r = {x: -f.z, z: f.x}, c = add(g.H, f, 0.24), tap = Math.abs(Math.sin(k * Math.PI * n))
  return {...g.H, face: Math.atan2(f.x, f.z), pose: {mood: 'worried', kneel: 1, speak: 0.25 * tap, look: at3(c, 0.34 * T), handL: at3(add(c, r, -0.06), 0.31 * T), handR: at3(add(c, r, 0.04 + 0.05 * tap), (0.33 + 0.05 * tap) * T), grip: 0.5}} }
const onHim = (g: Geo, out: number, turn: number, y: number, ly: number, fov: number): FilmCam => { const T = tallOf(g), c = add(g.H, g.a, 0.1), p = add(add(c, g.a, out * Math.cos(turn)), g.d, out * Math.sin(turn)); return {x: p.x, y: y * T, z: p.z, lx: c.x, ly: ly * T, lz: c.z, fov} }
const COUNT: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'coin', caption: 'sp.six.turn.1', at: (k, g) => ({thing: {id: 'coin', up: 0}, cam: onHim(g, mix(2.1, 1.75, ease(k)), 0.22, 0.62, 0.46, g.tall ? 46 : 34), hero: count(g, k, 4), other: NOBODY(g)})},
  {dur: 2.5, glide: true, cue: 'coin', caption: 'sp.six.turn.2', at: (k, g) => { const h = count(g, k, 5), done = k > 0.72
    return {thing: {id: 'coin', up: 0}, cam: onHim(g, mix(1.75, 1.3, ease(k)), mix(0.22, 0.05, ease(k)), 0.58, mix(0.46, 0.52, ease(k)), g.tall ? 44 : 32), hero: done ? {...h, pose: {...h.pose, speak: 0, look: null, lookDown: -0.1}} : h, other: NOBODY(g)} }},
]

/* ── the big one again, slow on his left; and by the wall a boy with a folded paper pats his own calf: there ── */
/** the big one's way at him, side to side and slow, and where it has brought him */
const atHim = (g: Geo, k: number): V => add(add(g.H, g.d, mix(3.2, 2.0, ease(k))), leftOf(back(g.d)), 0.45 * Math.sin(k * 5))
const LEFT: readonly Shot[] = [
  {dur: 2.7, glide: true, caption: 'sp.left.turn.1', at: (k, g) => { const p = atHim(g, k), f = back(g.d), run = 0.36 + 0.1 * Math.abs(Math.sin(k * 3 * Math.PI))
    return {thing: {id: 'ball', up: 0, at: at3(add(p, f, run), BALL_R)}, cam: over(g, 1.45, 0.4, 1.1, add(g.H, g.d, 2.4), 0.72, g.tall ? 56 : 40),
      hero: {...g.H, face: faceTo(g.H, p), pose: {mood: 'neutral', bend: 0.14, look: at3(p, 0.3)}}, other: {...p, face: Math.atan2(f.x, f.z), pose: {speed: 1.1, mood: 'smile', look: at3(g.H, 0.9 * tallOf(g))}}} }},
  {dur: 2.8, glide: true, caption: 'sp.left.turn.2', at: (k, g) => { const B = add(add(g.H, g.d, 1.8), leftOf(back(g.d)), 0.95), f = {x: g.H.x - B.x, z: g.H.z - B.z}, n = Math.hypot(f.x, f.z), u = {x: f.x / n, z: f.z / n}, r = {x: -u.z, z: u.x}, pat = Math.abs(Math.sin(k * 11)), P = atHim(g, 1)
    return {thing: {id: 'ball', up: 0, at: at3(add(P, back(g.d), 0.36), BALL_R)}, cam: over(g, mix(1.45, 0.7, ease(k)), 0.4, 1.06, B, mix(0.72, 0.6, ease(k)), g.tall ? 50 : 36),
      hero: {...g.H, face: faceTo(g.H, B), pose: {mood: 'surprised', look: at3(B, 0.5)}}, other: {...P, face: Math.atan2(-g.d.x, -g.d.z), pose: {mood: 'neutral'}},
      more: [{who: 'boy:2', ...B, face: Math.atan2(u.x, u.z), pose: {mood: 'warm', bend: 0.42, look: at3(g.H, 0.9 * tallOf(g)), handR: at3(add(add(B, r, 0.12 + 0.03 * pat), u, -0.02), 0.32)}}]} }},
]

/* ── at home: half a loaf; the news, and who is in the doorway ── */
const MUM = 1.66
/** she stands there with her arms folded, and it is him she looks at: `to` 0 what he brought … 1 his face */
const folded = (g: Geo, d: number, to: number): FilmActor & {who: string} => { const p = add(g.H, g.d, d), f = back(g.d), r = {x: -f.z, z: f.x}
  return {who: 'mum', ...p, face: Math.atan2(f.x, f.z), pose: {mood: 'neutral', look: at3(g.H, mix(0.6, 0.92, ease(to)) * tallOf(g)), handR: at3(add(add(p, f, 0.22), r, -0.05), 0.69 * MUM), handL: at3(add(add(p, f, 0.18), r, 0.06), 0.65 * MUM), grip: 0.5}} }
const LOAF: readonly Shot[] = [
  {dur: 2.5, glide: true, caption: 'sp.loaf.turn.1', at: (k, g) => { const T = tallOf(g), c = add(g.H, g.d, 0.2), r = {x: -g.d.z, z: g.d.x}
    return {thing: {id: 'loaf', up: 0}, cam: onHim(g, 1.6, 0.6, mix(0.66, 0.74, ease(k)), mix(0.62, 0.68, ease(k)), g.tall ? 46 : 34),
      hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'worried', lookDown: 0.4 * (1 - k), handR: at3(add(c, r, 0.07), 0.62 * T), handL: at3(add(c, r, -0.07), 0.62 * T), grip: 0.4}}, other: NOBODY(g), more: [folded(g, 1.65, 0)]} }},
  {dur: 2.7, glide: true, caption: 'sp.loaf.turn.2', at: (k, g) => { const T = tallOf(g), c = add(g.H, g.d, 0.2), r = {x: -g.d.z, z: g.d.x}
    return {thing: {id: 'loaf', up: 0}, cam: over(g, 0.95, 0.38, 1.12, add(g.H, g.d, 1.5), 1.18, g.tall ? 60 : 44),
      hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'worried', look: at3(add(g.H, g.d, 1.65), 0.93 * MUM), handR: at3(add(c, r, 0.07), 0.62 * T), handL: at3(add(c, r, -0.07), 0.62 * T), grip: 0.4}}, other: NOBODY(g), more: [folded(g, 1.65, (k - 0.3) / 0.35)]} }},
]
const NEWS: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'murmur', caption: 'sp.freq.turn.1', at: (k, g) => { const T = tallOf(g), f = back(g.d), r = {x: -f.z, z: f.x}
    return {cam: onHim(g, mix(1.7, 1.5, ease(k)), -0.5, 0.92, 0.74, g.tall ? 44 : 32), hero: {...g.H, face: Math.atan2(f.x, f.z), pose: {mood: 'surprised', bend: 0.16, joy: 0.4, look: at3(add(g.H, f, 0.9), 0.7 * T), handR: at3(add(add(g.H, r, 0.05), f, 0.2), 0.73 * T), handL: at3(add(add(g.H, r, -0.05), f, 0.2), 0.7 * T), grip: 0.9}}, other: NOBODY(g), more: [folded(g, 1.65, 1)]} }},
  {dur: 2.7, glide: true, caption: 'sp.freq.turn.2', at: (k, g) => { const f = back(g.d), e = ease(k / 0.3), a0 = Math.atan2(f.x, f.z)
    return {cam: over(g, 0.95, 0.38, 1.12, add(g.H, g.d, 1.5), 1.2, g.tall ? 60 : 44), hero: {...g.H, face: a0 + Math.PI * e, pose: {mood: 'surprised', look: e > 0.7 ? at3(add(g.H, g.d, 1.65), 0.93 * MUM) : null}}, other: NOBODY(g), more: [folded(g, 1.65, 1)]} }},
]

/* ── something small out of the drawer, older than he is: Dad has it by its edge ── */
const drawn = (g: Geo, up: number): FilmActor => { const p = add(g.H, g.d, 1.05), f = back(g.d), r = {x: -f.z, z: f.x}, h = add(add(p, f, mix(0.34, 0.27, up)), r, 0.05)
  return {...p, face: Math.atan2(f.x, f.z), pose: {mood: 'warm', bend: mix(0.34, 0.12, up), look: at3(h, mix(0.6, 1.1, up)), handR: at3(h, mix(0.52, 1.04, up)), grip: 0.7}} }
const DRAWER: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'click', caption: 'sp.drawer.turn.1', at: (k, g) => { const c = add(g.H, g.d, 0.55), p = add(add(c, g.a, 1.4), g.d, -1.5)
    return {thing: {id: 'photo', up: 0, of: 'other'}, cam: {x: p.x, y: 1.15, z: p.z, lx: c.x, ly: 0.92, lz: c.z, fov: g.tall ? 60 : 44}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'surprised', look: at3(add(g.H, g.d, 0.75), mix(0.52, 1.05, ease(k)))}}, other: drawn(g, ease((k - 0.15) / 0.7))} }},
  {dur: 2.7, glide: true, caption: 'sp.drawer.turn.2', at: (k, g) => { const c = add(g.H, g.d, 0.55), p = add(add(c, g.a, mix(1.4, 1.05, ease(k))), g.d, mix(-1.5, -1.25, ease(k)))
    return {thing: {id: 'photo', up: 0, of: 'other'}, cam: {x: p.x, y: 1.2, z: p.z, lx: c.x - g.d.x * 0.06, ly: 1.02, lz: c.z - g.d.z * 0.06, fov: g.tall ? 54 : 40}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'surprised', bend: 0.06 * ease(k), look: at3(add(g.H, g.d, 0.75), 1.05)}}, other: drawn(g, 1)} }},
]

/* ── a boy and a knot, and nobody else about ── */
const lace = (g: Geo, k: number, up: number): FilmActor & {who: string} => { const T = tallOf(g), p = add(g.H, g.d, 1.5), f = back(g.d), r = {x: -f.z, z: f.x}, c = add(add(p, f, 0.26), r, 0.05), pull = Math.abs(Math.sin(k * 12)) * (1 - up)
  return {who: 'boy:3', ...p, face: Math.atan2(f.x, f.z), pose: {mood: 'worried', kneel: 1, look: up > 0.5 ? at3(g.H, 0.9 * T) : at3(c, 0.1), handR: at3(add(c, r, 0.03 + 0.06 * pull), 0.12 + 0.05 * pull), handL: at3(add(c, r, -0.03 - 0.06 * pull), 0.12 + 0.05 * pull), grip: 0.7}} }
const LACE: readonly Shot[] = [
  {dur: 2.5, glide: true, caption: 'sp.knot.turn.1', at: (k, g) => ({cam: over(g, 1.3, 0.72, mix(1.15, 1.0, ease(k)), add(g.H, g.d, 1.35), g.tall ? 0.05 : 0.3, g.tall ? 58 : 42), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'neutral', look: at3(add(g.H, g.d, 1.4), 0.3)}}, other: NOBODY(g), more: [lace(g, k, 0)]})},
  {dur: 2.7, glide: true, caption: 'sp.knot.turn.2', at: (k, g) => ({cam: over(g, mix(1.3, 0.85, ease(k)), mix(0.72, 0.6, ease(k)), 0.98, add(g.H, g.d, 1.4), g.tall ? 0.14 : 0.36, g.tall ? 52 : 38), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'neutral', bend: 0.1, look: at3(add(g.H, g.d, 1.4), 0.6)}}, other: NOBODY(g), more: [lace(g, k, ease((k - 0.25) / 0.2))]})},
]

/* ── one of the big lot, a folded note, and no questions ── */
const handing = (g: Geo, d: number, out: number): FilmActor => { const p = add(g.H, g.d, d), f = back(g.d), r = {x: -f.z, z: f.x}, h = add(add(p, f, mix(0.16, 0.42, out)), r, 0.1)
  return {...p, face: Math.atan2(f.x, f.z), pose: {mood: 'neutral', look: at3(g.H, 0.92 * tallOf(g)), handR: at3(h, mix(0.86, 1.02, out)), grip: 0.7}} }
const NOTE: readonly Shot[] = [
  {dur: 2.5, glide: true, caption: 'sp.note.turn.1', at: (k, g) => { const d = mix(2.5, 1.05, ease(k / 0.6)), going = k < 0.58, o = handing(g, d, ease((k - 0.55) / 0.3))
    return {thing: {id: 'slip', up: 0, of: 'other'}, cam: over(g, mix(1.4, 1.15, ease(k)), 0.45, 1.08, add(g.H, g.d, 1.1), 1.08, g.tall ? 56 : 42), hero: {...g.H, face: faceTo(g.H, o), pose: {mood: 'surprised', look: at3(o, k > 0.7 ? 1.0 : 1.45)}}, other: {...o, pose: {...o.pose, speed: going ? 1.5 : 0}}} }},
  {dur: 2.7, glide: true, caption: 'sp.note.turn.2', at: (k, g) => { const o = handing(g, 1.05, 1)
    return {thing: {id: 'slip', up: 0, of: 'other'}, cam: over(g, mix(1.15, 0.75, ease(k)), mix(0.45, 0.4, ease(k)), 1.06, add(g.H, g.d, 1.05), mix(1.08, 1.16, ease(k)), g.tall ? 52 : 38), hero: {...g.H, face: faceTo(g.H, o), pose: {mood: 'worried', look: at3(o, k < 0.4 ? 1.0 : 1.45)}}, other: {...o, pose: {...o.pose, bend: 0.12 * ease(k * 2), speak: k < 0.7 ? 0.5 : 0}}} }},
]

/* ── a boy from the other lot looks him over ── */
const STARE: readonly Shot[] = [
  {dur: 2.5, glide: true, caption: 'sp.stare.turn.1', at: (k, g) => { const p = add(g.H, g.d, mix(1.6, 1.15, ease(k))), T = tallOf(g)
    return {cam: over(g, 1.2, 0.5, 1.04, add(g.H, g.d, 1.2), 0.86 * T, g.tall ? 56 : 42), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: 'neutral', look: at3(p, 0.92 * T)}}, other: NOBODY(g),
      more: [{who: 'boy:1', ...p, face: faceTo(p, g.H), pose: {speed: k < 0.9 ? 0.4 : 0, mood: 'neutral', look: at3(g.H, mix(0.1, 0.35, ease(k)) * T)}}]} }},
  {dur: 2.7, glide: true, caption: 'sp.stare.turn.2', at: (k, g) => { const p = add(g.H, g.d, 1.15), T = tallOf(g), e = ease(k / 0.55)
    return {cam: over(g, mix(1.2, 0.8, ease(k)), mix(0.5, 0.42, ease(k)), 1.02, p, mix(0.86, 0.92, ease(k)) * T, g.tall ? 50 : 36), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: 'worried', look: at3(p, 0.92 * T)}}, other: NOBODY(g),
      more: [{who: 'boy:1', ...p, face: faceTo(p, g.H), pose: {mood: e > 0.8 ? 'smile' : 'neutral', bend: 0.1 * e, look: at3(g.H, mix(0.35, 0.92, e) * T), speak: k > 0.75 ? 0.4 : 0}}]} }},
]

/* ── the noise gets big, and the little one stops ── */
/** the small one beside him: hands over his ears as it comes (0 … 1) */
const smallOne = (g: Geo, d: number, s: number, ears: number): FilmActor & {who: string} => { const p = add(add(g.H, g.a, s), g.d, d), f = g.d, r = {x: -f.z, z: f.x}, y = 1.0
  return {who: 'kid', ...p, face: Math.atan2(f.x, f.z), pose: {mood: ears > 0.3 ? 'worried' : 'surprised', ...(ears > 0.05 ? {handR: at3(add(p, r, 0.13), mix(0.6, y, ears)), handL: at3(add(p, r, -0.13), mix(0.6, y, ears)), grip: 0.2} : {}), look: ears > 0.6 ? at3(g.H, 0.9 * tallOf(g)) : at3(add(p, f, 6), 2.4)}} }
const SMALL: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'swell', roar: 0.9, flood: k => ease(k / 0.5), caption: 'sp.small.turn.1', at: (k, g) => { const p = add(add(g.H, g.a, 1.0), g.d, -1.6), far = add(add(g.H, g.a, 0.1), g.d, 9)
    return {cam: {x: p.x, y: 1.35, z: p.z, lx: far.x, ly: mix(0.9, 1.9, ease(k)), lz: far.z, fov: g.tall ? 62 : 46}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'surprised', joy: 0.6, lookDown: -0.3 * ease(k * 2)}}, other: NOBODY(g), more: [smallOne(g, 0, 0.62, ease((k - 0.6) / 0.3))]} }},
  // (round to the little one's own side: he is what it is about, and the bigger one turns to him)
  {dur: 2.8, glide: true, roar: 0.9, caption: 'sp.small.turn.2', at: (k, g) => { const kid = smallOne(g, 0, 0.62, 1), e = ease(k / 0.7), th = mix(-1.0, 0.42, e), r = 1.9, c = add(g.H, g.a, 0.34), p = add(add(c, g.a, r * Math.cos(th)), g.d, r * Math.sin(th)), a0 = Math.atan2(g.d.x, g.d.z)
    return {cam: {x: p.x, y: mix(1.35, 1.0, e), z: p.z, lx: c.x, ly: mix(1.2, 0.92, e), lz: c.z, fov: g.tall ? 54 : 38}, hero: {...g.H, face: a0 + turnTo(a0, faceTo(g.H, kid)) * 0.75 * e, pose: {mood: 'warm', look: at3(kid, 0.95)}}, other: NOBODY(g), more: [kid]} }},
]

/* ── two boys run up: one says yes, one says not yet; behind them the street has decided ── */
const COURIER = 3.4
const runner = (g: Geo, i: 1 | 2, k: number, talk: boolean): FilmActor & {who: string} => { const side = i === 1 ? -0.62 : 0.62, p = add(add(g.H, g.d, mix(COURIER, 1.35, ease(k))), g.a, side * mix(2.0, 1, ease(k)))
  return {who: `boy:${i}`, ...p, face: faceTo(p, g.H), pose: {speed: k > 0.02 && k < 0.96 ? 3.2 : 0, panting: k >= 0.96, mood: i === 1 ? 'laugh' : 'worried', speak: talk ? 0.6 : 0, look: k > 0.6 ? at3(g.H, 0.9 * tallOf(g)) : null}} }
/** the people behind: arms up, and it is not even sure yet */
const early = (g: Geo): (FilmActor & {who: string})[] => [0, 1, 2].map(i => { const p = add(add(g.H, g.d, 2.7 + 0.35 * (i % 2)), g.a, (i - 1) * 0.85); return {who: `pal:${i}`, ...p, face: faceTo(p, g.H) + (i - 1) * 0.4, pose: {mood: 'laugh' as const, joy: 1, celebrate: true}} })
const TWO: readonly Shot[] = [
  {dur: 2.2, glide: true, caption: 'sp.two.turn.1', at: (k, g) => ({cam: over(g, 1.35, 0.2, 1.12, add(add(g.H, g.d, 1.6), g.a, -0.25), 0.95, g.tall ? 60 : 44), hero: {...g.H, face: faceTo(g.H, runner(g, 1, k / 0.6, false)), pose: {mood: 'surprised', joy: 0.6}}, other: NOBODY(g), more: [runner(g, 1, k / 0.6, k > 0.6), runner(g, 2, 0, false), ...early(g)]})},
  {dur: 2.2, glide: true, caption: 'sp.two.turn.2', at: (k, g) => ({cam: over(g, 1.35, 0.2, 1.12, add(add(g.H, g.d, 1.6), g.a, mix(-0.25, 0.25, ease(k * 1.6))), 0.95, g.tall ? 60 : 44), hero: {...g.H, face: mix(faceTo(g.H, runner(g, 1, 1, false)), faceTo(g.H, runner(g, 1, 1, false)) + turnTo(faceTo(g.H, runner(g, 1, 1, false)), faceTo(g.H, runner(g, 2, 1, false))), ease(k * 1.6)), pose: {mood: 'worried'}}, other: NOBODY(g), more: [runner(g, 1, 1, false), runner(g, 2, k / 0.55, k > 0.55), ...early(g)]})},
  {dur: 2.4, glide: true, cue: 'swell', caption: 'sp.two.turn.3', at: (k, g) => ({cam: over(g, mix(1.35, 1.5, ease(k)), 0.2, mix(1.12, 1.3, ease(k)), add(g.H, g.d, 2.6), 1.1, g.tall ? 60 : 44), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'worried', look: at3(add(g.H, g.d, 2.7), 1.3)}}, other: NOBODY(g), more: [runner(g, 1, 1, false), runner(g, 2, 1, false), ...early(g)]})},
]

/* ── the friend's kick, a pane somewhere past the lens, and an empty street ── */
/** the friend is a step away, both of them with their backs to the lens: it is he who kicks */
const kicks = (g: Geo) => ({p: add(add(g.H, g.d, 0.78), g.a, 0.08), f: back(g.a), c: add(g.H, g.d, 0.38)})
const WINDOW: readonly Shot[] = [
  {dur: 2.5, glide: true, marks: [{at: 0.8, cue: 'bounce'}, {at: 1.5, cue: 'clang'}], caption: 'sp.window.turn.1', at: (k, g) => { const {p, f, c} = kicks(g), t = k * 2.5, off = Math.max(0, t - 0.8), lay = add(p, f, 0.38), q = add(add(c, g.a, 2.6), g.d, -0.35)
    // (it goes away from the lens, over the wall: what it hits is heard, not seen)
    return {thing: {id: 'ball', up: 0, at: at3(add(lay, f, 5 * off), 0.11 + 4.6 * off)}, cam: {x: q.x, y: 1.05, z: q.z, lx: c.x, ly: mix(0.78, 0.95, ease(k)), lz: c.z, fov: g.tall ? 56 : 40}, hero: {...g.H, face: Math.atan2(f.x, f.z), pose: {mood: t < 1 ? 'neutral' : 'surprised', look: at3(add(g.H, f, 6), mix(0.4, 3, ease((t - 0.8) / 0.5)))}},
      other: {...p, face: Math.atan2(f.x, f.z), pose: {mood: t < 1 ? 'smile' : 'surprised', bend: t < 0.8 ? 0.16 * ease(t / 0.6) : 0, look: at3(add(p, f, 6), mix(0.1, 3, ease((t - 0.8) / 0.5)))}}} }},
  {dur: 2.8, glide: true, caption: 'sp.window.turn.2', at: (k, g) => { const {p, f, c} = kicks(g), q = add(add(c, g.a, mix(2.6, 2.3, ease(k))), g.d, mix(-0.35, 0, ease(k))), sweep = Math.sin(k * 5.2) * 1.1, a0 = Math.atan2(f.x, f.z), toMe = ease((k - 0.62) / 0.25)
    return {cam: {x: q.x, y: 1.05, z: q.z, lx: c.x, ly: 0.95, lz: c.z, fov: g.tall ? 56 : 40}, hero: {...g.H, face: a0 - 0.8 * sweep * (1 - toMe) + turnTo(a0, faceTo(g.H, p)) * toMe, pose: {mood: 'worried'}}, other: {...p, face: a0 + sweep * (1 - toMe) + turnTo(a0, faceTo(p, g.H)) * toMe, pose: {mood: 'worried'}}} }},
]

/* ── Dad, and between his fingers half a ticket of tonight ── */
const stubOut = (g: Geo, up: number): FilmActor => { const p = add(g.H, g.d, 1.05), f = back(g.d), r = {x: -f.z, z: f.x}, h = add(add(p, f, mix(0.12, 0.36, up)), r, mix(0.2, 0.06, up))
  return {...p, face: Math.atan2(f.x, f.z), pose: {mood: 'neutral', look: up > 0.5 ? at3(h, mix(0.9, 1.1, up)) : at3(g.H, 0.95 * tallOf(g)), handR: at3(h, mix(0.85, 1.12, up)), grip: 0.8}} }
const STUB: readonly Shot[] = [
  {dur: 2.5, glide: true, caption: 'sp.stub.turn.1', at: (k, g) => { const c = add(g.H, g.d, 0.55), p = add(add(c, g.a, 1.4), g.d, -1.5)
    return {thing: {id: 'stub', up: 0, of: 'other'}, cam: {x: p.x, y: 1.25, z: p.z, lx: c.x, ly: 1.05, lz: c.z, fov: g.tall ? 60 : 44}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'worried', look: at3(add(g.H, g.d, 1.05), 1.6)}}, other: stubOut(g, 0)} }},
  {dur: 2.7, glide: true, cue: 'click', caption: 'sp.stub.turn.2', at: (k, g) => { const c = add(g.H, g.d, 0.55), p = add(add(c, g.a, mix(1.4, 1.15, ease(k))), g.d, mix(-1.5, -1.3, ease(k))), e = ease(k / 0.4)
    return {thing: {id: 'stub', up: 0, of: 'other'}, cam: {x: p.x, y: 1.25, z: p.z, lx: c.x, ly: 1.08, lz: c.z, fov: g.tall ? 56 : 40}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'surprised', look: at3(add(g.H, g.d, 0.7), 1.1)}}, other: {...stubOut(g, e), pose: {...stubOut(g, e).pose, ...(k > 0.6 ? {look: at3(g.H, 0.95 * tallOf(g))} : {})}}} }},
]

/* the wall in the kitchen, and whose picture was there first */
const HOOK: readonly Shot[] = [
  {dur: 2.3, glide: true, caption: 'sp.hta-the-double.turn.1', at: (k, g) => { const T = tallOf(g), c = add(g.H, g.d, 0.24)
    return {thing: {id: 'stub', up: 0}, cam: over(g, 1.05, 0.42, 1.0, add(g.H, g.d, 1.5), 1.2, g.tall ? 60 : 44),
      hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'smile', look: at3(add(g.H, g.d, 1.65), 0.93 * MUM), handR: at3(c, mix(0.6, 0.68, ease(k)) * T), grip: 0.7}}, other: NOBODY(g), more: [folded(g, 1.65, 0)]} }},
  {dur: 2.5, glide: true, caption: 'sp.hta-the-double.turn.2', at: (k, g) => { const T = tallOf(g), c = add(g.H, g.d, 0.24), e = ease((k - 0.15) / 0.3), wall = at3(add(add(g.H, g.d, 2.4), g.a, -1.1), 1.7), m = folded(g, 1.65, 0)
    return {thing: {id: 'stub', up: 0}, cam: over(g, mix(1.05, 0.85, ease(k)), 0.42, 0.98, add(add(g.H, g.d, 1.5), g.a, mix(0, -0.12, ease(k))), 1.24, g.tall ? 60 : 44),
      hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: e > 0.6 ? 'worried' : 'smile', look: k > 0.4 ? wall : at3(add(g.H, g.d, 1.65), 0.93 * MUM), handR: at3(c, mix(0.68, 0.6, e) * T), grip: 0.7}}, other: NOBODY(g), more: [{...m, pose: {...m.pose, look: k > 0.2 && k < 0.72 ? wall : at3(g.H, 0.93 * T)}}]} }},
]

/* the first queue of his life (the-way-in): the gate is there, over all those backs, and it closes on him */
/** the ones before him, two and two, all of them after the same gate; the one he came with is the nearest, on the lens's side */
const queued = (g: Geo, sec: number, on: number): (FilmActor & {who: string})[] => {
  const by = g.by && !g.by.startsWith('man:') ? g.by : 'man:0', T = tallOf(g), f = Math.atan2(g.d.x, g.d.z)
  return [[1.02, 0.52, by], [1.1, -0.5, 'man:1'], [1.72, 0.44, 'pal:0'], [1.8, -0.42, 'man:2'], [2.4, 0.02, 'man:3']].map(([row, s, who], i) => { const p = add(add(g.H, g.d, (row as number) + 0.05 * Math.sin(sec * 1.7 + i)), g.a, (s as number) + 0.03 * Math.sin(sec * 1.3 + i * 2)), turns = i === 0 ? ease(on) : 0
    return {who: who as string, ...p, face: f + 0.12 * Math.sin(sec * 1.1 + i * 2) + turnTo(f, faceTo(p, g.H)) * 0.72 * turns, pose: {speed: 0.18, mood: turns > 0.4 ? 'worried' as const : 'neutral' as const, look: turns > 0.4 ? at3(g.H, 0.95 * T) : at3(add(p, g.d, 6), 2.2)}} }) }
/** his ticket, held up before him in both hands so nobody takes it; and the hand it is in once half of it is gone */
const TICKET = (g: Geo): V => add(add(g.H, g.d, 0.27), g.a, 0.04)
/** he comes up from behind on the far side, and does not see how small the one beside him is */
const pusher = (g: Geo, k: number, elbow: number): FilmActor & {who: string} => { const p = add(add(g.H, g.d, mix(-2.3, 0.3, k)), g.a, mix(-0.78, -0.58, k)), h = add(add(TICKET(g), g.a, -0.1), g.d, 0.05 * elbow)
  return {who: 'man:4', ...p, face: Math.atan2(g.d.x, g.d.z), pose: {speed: k > 0 && k < 1 ? 1.5 : 0, mood: 'neutral', look: at3(add(p, g.d, 6), 2.1), ...(elbow > 0 && elbow < 1 ? {[(-g.d.z * g.a.x + g.d.x * g.a.z > 0) ? 'handL' : 'handR']: at3(h, 0.78 * tallOf(g) + 0.1)} : {})}} }
const QUEUE: readonly Shot[] = [
  {dur: 2.5, glide: true, open: true, roar: 0.35, caption: 'sp.queue.1', at: (k, g) => { const T = tallOf(g), h = at3(TICKET(g), 0.72 * T)
    return {thing: {id: 'ticket', up: 0, of: 'hero'}, cam: over(g, mix(1.7, 1.35, ease(k)), mix(0.3, 0.45, ease(k)), 1.12, add(g.H, g.d, 1.5), mix(1.0, 1.15, ease(k)), g.tall ? 60 : 44),
      hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'worried', look: at3(add(g.H, g.d, 2.4), 1.9), handR: h, grip: 0.6}}, other: NOBODY(g), more: [...queued(g, k * 2.5, 0), pusher(g, 0, 0)]} }},
  {dur: 2.4, glide: true, open: true, roar: 0.45, caption: 'sp.queue.2', at: (k, g) => { const T = tallOf(g), e = ease(k), h = at3(TICKET(g), 0.72 * T), p = add(add(g.H, g.d, mix(-1.35, -0.62, e)), g.a, mix(0.45, 1.25, e)), l = add(g.H, g.d, mix(1.5, 0.3, e)), M = pusher(g, ease((k - 0.12) / 0.78), 0)
    return {thing: {id: 'ticket', up: 0, of: 'hero'}, cam: {x: p.x, y: mix(1.12, 1.06, e) * T, z: p.z, lx: l.x, ly: mix(1.15, 0.8 * T, e), lz: l.z, fov: g.tall ? 60 : 44},
      hero: {...g.H, face: Math.atan2(g.d.x, g.d.z) - 0.2 * ease((k - 0.6) / 0.3) * ((-g.d.z * g.a.x + g.d.x * g.a.z) > 0 ? -1 : 1), pose: {mood: 'surprised', look: k > 0.6 ? at3(M, 1.6) : at3(add(g.H, g.d, 2.4), 1.9), handR: h, grip: 0.6}}, other: NOBODY(g), more: [...queued(g, 2.5 + k * 2.4, (k - 0.3) / 0.4), M]} }},
  {dur: 2.6, glide: true, open: true, roar: 0.4, cue: 'click', caption: 'sp.queue.3', at: (k, g) => { const T = tallOf(g), e = ease(k), torn = k > 0.14, up = ease((k - 0.2) / 0.35), h = at3(TICKET(g), mix(0.72, 0.8, up) * T), p = add(add(g.H, g.d, mix(-0.62, 0.12, e)), g.a, mix(1.25, 1.12, e)), l = add(g.H, g.d, mix(0.3, 0.14, e))
    return {thing: {id: torn ? 'stub' : 'ticket', up: 0, of: 'hero'}, cam: {x: p.x, y: 1.06 * T, z: p.z, lx: l.x, ly: 0.8 * T, lz: l.z, fov: g.tall ? mix(60, 52, e) : mix(44, 38, e)},
      hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: torn ? 'worried' : 'surprised', look: at3({x: h.x, z: h.z}, h.y), handR: h, grip: 0.6}}, other: NOBODY(g), more: [...queued(g, 4.9 + k * 2.6, 1), pusher(g, 1, Math.min(1, Math.max(0, k / 0.3)))]} }},
]
/* the first match of his life is a voice, and it is his arm that holds it in the air (open-radio) */
/** the wire, over his head and a little before him: `tired` is how much of the arm is shaking, `t` its seconds */
export const wireUp = (g: Geo, t: number, tired: number) => { const T = tallOf(g), p = add(add(g.H, g.d, 0.13), g.a, 0.12), j = tired * 0.022; return at3(add(add(p, g.a, j * Math.sin(t * 31)), g.d, j * 0.6 * Math.sin(t * 23 + 1)), 1.2 * T - tired * 0.045 + j * Math.sin(t * 27)) }
/** he holds it up with the hand on the lens's side, and looks along his own arm */
const holds = (g: Geo, t: number, tired: number, pose: FilmActor['pose'] = {}): FilmActor => { const h = wireUp(g, t, tired); return {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'worried', look: h, handR: h, grip: 1, ...pose}} }
/** Dad, down to where the voice is, and not a breath out of him */
const listens = (g: Geo, up: number, pose: FilmActor['pose'] = {}): FilmActor => { const p = add(add(g.H, g.d, 1.45), g.a, -0.3), f = add(back(g.d), g.a, 0.5), set = g.A ?? add(p, f, 0.6)
  return {...p, face: turnTo(0, Math.atan2(f.x, f.z)) + turnTo(Math.atan2(f.x, f.z), faceTo(p, g.H)) * up, pose: {mood: 'neutral', bend: mix(0.34, 0.06, up), look: up > 0.5 ? at3(g.H, 0.95 * tallOf(g)) : at3(set, 0.9), ...pose}} }
/** the lens on a ring round him: `ang` 0 before him … π behind him, on its own side. On a tall screen two people fit when they stand one behind the other, never side by side */
const ring = (g: Geo, r: number, ang: number): V => add(add(g.H, g.d, r * Math.cos(ang)), g.a, r * Math.sin(ang))
const WIRE: readonly Shot[] = [
  // his own face, and the arm that goes on for ever over it
  {dur: 2.4, glide: true, cue: 'murmur', roar: 0.3, caption: 'sp.cable.1', at: (k, g) => { const T = tallOf(g), e = ease(k), p = ring(g, mix(1.42, 1.3, e), mix(0.48, 0.58, e))
    return {thing: {id: 'aerial', up: 0, of: 'hero'}, cam: {x: p.x, y: mix(0.86, 0.84, e) * T, z: p.z, lx: g.H.x, ly: mix(0.96, 1.0, e) * T, lz: g.H.z, fov: g.tall ? mix(62, 60, e) : mix(48, 46, e)}, hero: holds(g, k * 2.4, 0.25 * k), other: listens(g, 0)} }},
  // it shakes: round him, and past his arm the one bent over the voice looks up from it
  {dur: 2.3, glide: true, roar: 0.2, caption: 'sp.cable.2', at: (k, g) => { const T = tallOf(g), e = ease(k / 0.85), p = ring(g, 1.3, mix(0.58, 2.49, e)), l = add(add(g.H, g.d, mix(0, 0.8, e)), g.a, -0.08 * e)
    return {thing: {id: 'aerial', up: 0, of: 'hero'}, cam: {x: p.x, y: mix(0.84, 1.0, e) * T, z: p.z, lx: l.x, ly: mix(1.0, 1.02, e) * T, lz: l.z, fov: g.tall ? 60 : 46}, hero: holds(g, 2.4 + k * 2.3, 0.25 + 0.75 * e, {look: k > 0.6 ? at3(add(add(g.H, g.d, 1.45), g.a, -0.3), 1.6) : wireUp(g, 2.4 + k * 2.3, 1)}), other: listens(g, ease((k - 0.5) / 0.35), {mood: 'warm', gesture: k > 0.6 ? 'thumb' : null})} }},
  // Dad, the set, and a match that is not over
  {dur: 2.4, glide: true, roar: 0.25, caption: 'sp.cable.3', at: (k, g) => { const T = tallOf(g), e = ease(k), p = ring(g, mix(1.3, 1.16, e), mix(2.49, 2.42, e)), l = add(add(g.H, g.d, mix(0.8, 0.9, e)), g.a, -0.08)
    return {thing: {id: 'aerial', up: 0, of: 'hero'}, cam: {x: p.x, y: mix(1.0, 1.02, e) * T, z: p.z, lx: l.x, ly: mix(1.02, 1.06, e) * T, lz: l.z, fov: g.tall ? mix(60, 56, e) : mix(46, 43, e)}, hero: holds(g, 4.7 + k * 2.4, 1, {look: at3(add(add(g.H, g.d, 1.45), g.a, -0.3), 1.6), mood: k > 0.6 ? 'smile' : 'worried'}), other: listens(g, 1, {mood: 'smile'})} }},
]
/* the one he has not got, three times over, in somebody else's hand (missing-square) */
/** the other boy, and the card he holds: `up` 0 at his chest … 1 out where it can be seen; `n` how many he has counted off */
export const holder = (g: Geo): V => add(g.H, g.d, 1.2)
export const heldOut = (g: Geo, up: number, n = 0) => { const p = holder(g), f = back(g.d), T = tallOf(g); return at3(add(add(p, f, mix(0.2, 0.36, up)), g.a, 0.05 * Math.sin(n * Math.PI)), mix(0.68, 0.86, up) * T + 0.035 * Math.abs(Math.sin(n * Math.PI))) }
const swapper = (g: Geo, up: number, n: number, pose: FilmActor['pose'] = {}): FilmActor & {who: string} => { const p = holder(g); return {who: 'boy:4', ...p, face: faceTo(p, g.H), pose: {mood: 'smile', look: at3(g.H, 0.92 * tallOf(g)), handR: heldOut(g, up, n), grip: 0.7, ...pose}} }
const SWAP: readonly Shot[] = [
  {dur: 2.6, glide: true, marks: [{at: 0.8, cue: 'page'}, {at: 1.35, cue: 'page'}, {at: 1.9, cue: 'page'}], caption: 'sp.swap.turn.1', at: (k, g) => { const T = tallOf(g), up = ease(k / 0.25), n = Math.max(0, Math.min(3, (k - 0.28) * 4.7)), c = heldOut(g, up, n)
    return {thing: {id: 'sticker', up: 0, at: c}, cam: over(g, mix(1.2, 0.95, ease(k)), mix(0.5, 0.42, ease(k)), 1.02, holder(g), 0.88 * T, g.tall ? 54 : 40), hero: {...g.H, face: faceTo(g.H, holder(g)), pose: {mood: 'surprised', joy: 0.4, bend: 0.08 * up, look: c}}, other: NOBODY(g), more: [swapper(g, up, n, {look: k < 0.8 ? c : at3(g.H, 0.92 * T)})]} }},
  {dur: 2.5, glide: true, caption: 'sp.swap.turn.2', at: (k, g) => { const T = tallOf(g), up = 1 - ease((k - 0.1) / 0.3), c = heldOut(g, up, 0), e = ease(k)
    return {thing: {id: 'sticker', up: 0, at: c}, cam: over(g, mix(0.95, 0.78, e), 0.42, mix(1.02, 1.0, e), holder(g), mix(0.88, 0.9, e) * T, g.tall ? mix(54, 48, e) : mix(40, 35, e)), hero: {...g.H, face: faceTo(g.H, holder(g)), pose: {mood: k > 0.4 ? 'worried' : 'surprised', bend: 0.08 * up, look: k < 0.45 ? c : at3(holder(g), 0.92 * T)}}, other: NOBODY(g), more: [swapper(g, up, 0, {mood: 'laugh', joy: 0.5, speak: k > 0.35 && k < 0.75 ? 0.6 : 0})]} }},
]

/* the first ticket has a place, and Dad's hand stops in the air: he waits to be asked (m05-gold) */
/** what he holds, low before him, by its edge */
export const goldIn = (g: Geo) => at3(add(add(g.H, g.d, 0.24), g.a, 0.03), 0.7 * tallOf(g))
/** Dad, bent over it: `near` how near his hand is to it … 0 back at his own chest */
const hovers = (g: Geo, near: number, t: number, pose: FilmActor['pose'] = {}): FilmActor => { const p = add(g.H, g.d, 1.02), f = back(g.d), c = goldIn(g), far = add(p, f, 0.24), j = near > 0.6 ? 0.008 : 0
  return {...p, face: Math.atan2(f.x, f.z), pose: {mood: 'warm', bend: mix(0.12, 0.3, near), look: c, handR: at3(add({x: mix(far.x, c.x + g.d.x * 0.13, near), z: mix(far.z, c.z + g.d.z * 0.13, near)}, g.a, j * Math.sin(t * 9)), mix(1.02, c.y + 0.12, near) + j * Math.sin(t * 7)), grip: 0.25, ...pose}} }
const GOLD: readonly Shot[] = [
  // over his shoulder: the stub, a big hand that comes down to it, and Dad's face over the hand
  {dur: 2.5, glide: true, caption: 'sp.gold.turn.1', at: (k, g) => { const e = ease(k), p = ring(g, mix(0.86, 0.76, e), mix(2.5, 2.42, e)), l = add(g.H, g.d, 0.55), h = goldIn(g)
    return {thing: {id: 'stub', up: 0, of: 'hero'}, cam: {x: p.x, y: mix(1.3, 1.24, e), z: p.z, lx: l.x, ly: mix(1.0, 0.98, e), lz: l.z, fov: g.tall ? 62 : 48}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'neutral', look: h, handR: h, grip: 0.7}}, other: hovers(g, ease((k - 0.25) / 0.55), k * 2.5)} }},
  // and round to his own: he has seen the hand stop
  {dur: 2.7, glide: true, caption: 'sp.gold.turn.2', at: (k, g) => { const e = ease(k / 0.7), T = tallOf(g), p = ring(g, mix(0.76, 1.02, e), mix(2.42, 0.86, e)), h = goldIn(g), l = add(g.H, g.d, mix(0.55, 0.1, e))
    return {thing: {id: 'stub', up: 0, of: 'hero'}, cam: {x: p.x, y: mix(1.24, 0.9 * T, e), z: p.z, lx: l.x, ly: mix(0.98, 0.84 * T, e), lz: l.z, fov: g.tall ? mix(62, 56, e) : mix(48, 42, e)}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'surprised', look: k < 0.5 ? at3(add({x: h.x, z: h.z}, g.d, 0.13), h.y + 0.12) : at3(add(g.H, g.d, 0.95), 1.5), handR: h, grip: 0.7}}, other: hovers(g, 1, 2.5 + k * 2.7, {mood: 'warm', look: k > 0.4 ? at3(g.H, 0.92 * T) : h})} }},
]
/* it dried overnight, he holds it up, and one letter looks the other way (the-banner) */
/** the friend with the sheet in his two fists: `up` 0 at his belt … 1 under his chin */
export const sheetBy = (g: Geo): V => add(g.H, g.d, 1.25)
export const sheetIn = (g: Geo, up: number, sway = 0): Pick<FilmActor['pose'], 'handR' | 'handL' | 'grip'> => { const T = tallOf(g), f = back(g.d), r = {x: -f.z, z: f.x}, c = add(sheetBy(g), f, mix(0.2, 0.18, up) * T), half = 0.24 * T, y = mix(0.56, 0.78, up) * T
  return {handR: at3(add(c, r, half), y + sway), handL: at3(add(c, r, -half), y - sway), grip: 1} }
const shows = (g: Geo, up: number, sway: number, pose: FilmActor['pose'] = {}): FilmActor => ({...sheetBy(g), face: Math.atan2(-g.d.x, -g.d.z), pose: {mood: 'smile', look: at3(g.H, 0.92 * tallOf(g)), ...sheetIn(g, up, sway), ...pose}})
const SHEET: readonly Shot[] = [
  // up it goes, and he is as proud as it is wide
  {dur: 2.4, glide: true, cue: 'page', caption: 'sp.sheet.turn.1', at: (k, g) => { const T = tallOf(g), up = ease((k - 0.06) / 0.4), p = sheetBy(g)
    return {thing: {id: 'shout-odd', up: 0, of: 'other'}, cam: over(g, mix(1.3, 1.1, ease(k)), mix(0.56, 0.46, ease(k)), 1.04, p, 0.72 * T, g.tall ? 56 : 42), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: 'smile', joy: 0.5 * up, look: at3(p, 0.68 * T)}}, other: shows(g, up, 0.012 * T * Math.sin(k * 9) * up, {joy: 0.6 * up})} }},
  // and round him, till the whole of what is written is there, its last letter too; he sees where the other one is looking, and looks down at it himself
  {dur: 2.7, glide: true, caption: 'sp.sheet.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k / 0.75), p = sheetBy(g), saw = ease((k - 0.4) / 0.25)
    return {thing: {id: 'shout-odd', up: 0, of: 'other'}, cam: over(g, mix(1.1, 0.62, e), mix(0.46, 0.92, e), mix(1.04, 0.94, e), p, mix(0.72, 0.68, e) * T, g.tall ? 56 : mix(42, 40, e)), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: k > 0.3 ? 'surprised' : 'smile', bend: 0.1 * e, look: at3(p, 0.64 * T)}}, other: shows(g, 1, 0, {mood: saw > 0.3 ? 'worried' : 'smile', joy: 0.6 * (1 - saw), bend: 0.12 * saw, look: at3(add(p, g.d, -mix(0.9, 0.24, saw)), mix(0.92, 0.6, saw) * T)})} }},
]
/* one card, two hands held out for it (m04-last-square) */
/** is the lens's side his right? */
export const nearHand = (g: Geo): boolean => -g.d.z * g.a.x + g.d.x * g.a.z > 0
/** the friend in front of him; and the little one, who was told yesterday that he is first in line: `k` of the way from down the street */
export const friendBy = (g: Geo): V => add(add(g.H, g.d, 1.5), g.a, 0.1)
const littleBy = (g: Geo, k: number): V => add(add(g.H, g.d, mix(3.1, 0.95, k)), g.a, mix(0.95, 0.6, k))
/** the last one he has, in his own hand between them */
export const lastCard = (g: Geo): {x: number; y: number; z: number} => at3(add(add(g.H, g.d, 0.32), g.a, 0.12), 0.74 * tallOf(g))
const theirs = (g: Geo, from: V, out: number, y: number) => { const n = Math.hypot(g.H.x - from.x, g.H.z - from.z) || 1, u = {x: (g.H.x - from.x) / n, z: (g.H.z - from.z) / n}; return at3(add(from, u, out), y) }
const LAST: readonly Shot[] = [
  {dur: 2.4, glide: true, cue: 'page', caption: 'sp.last.turn.1', at: (k, g) => { const T = tallOf(g), c = lastCard(g), F = friendBy(g), ask = ease((k - 0.25) / 0.3), run = ease((k - 0.45) / 0.55) * 0.42, L = littleBy(g, run)
    return {thing: {id: 'sticker', up: 0, at: c}, cam: over(g, mix(0.95, 1.05, ease(k)), mix(0.6, 0.68, ease(k)), 1.06, add(add(g.H, g.d, 0.9), g.a, 0.22), 0.78 * T, g.tall ? 58 : 44), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'smile', bend: 0.06, look: k < 0.6 ? c : at3(F, 0.92 * T), [nearHand(g) ? 'handR' : 'handL']: c, grip: 0.7}},
      other: {...F, face: faceTo(F, g.H), pose: {mood: 'smile', joy: 0.4, look: c, handR: ask > 0.05 ? theirs(g, F, mix(0.2, 0.42, ask), mix(0.5, 0.68, ask) * T) : null, grip: 0.15}},
      more: [{who: 'kid', ...L, face: faceTo(L, g.H), pose: {mood: 'smile', speed: k > 0.45 ? 2.2 : 0, look: at3(g.H, 0.8 * T)}}]} }},
  // down to the little one's height: it is a long way up to that hand
  {dur: 2.8, glide: true, caption: 'sp.last.turn.2', at: (k, g) => { const T = tallOf(g), c = lastCard(g), F = friendBy(g), run = mix(0.42, 1, ease(k / 0.4)), L = littleBy(g, run), up = ease((k - 0.4) / 0.25), e = ease(k / 0.7)
    return {thing: {id: 'sticker', up: 0, at: c}, cam: over(g, mix(1.05, 1.1, e), mix(0.68, 0.76, e), mix(1.06, 0.92, e), add(add(g.H, g.d, 0.9), g.a, mix(0.22, 0.3, e)), mix(0.78 * T, 0.7 * T, e), g.tall ? 58 : 44), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z) + turnTo(Math.atan2(g.d.x, g.d.z), faceTo(g.H, L)) * 0.6 * ease((k - 0.25) / 0.3), pose: {mood: k > 0.35 ? 'worried' : 'smile', bend: 0.06, look: k > 0.3 ? at3(L, 0.98) : at3(F, 0.92 * T), [nearHand(g) ? 'handR' : 'handL']: c, grip: 0.7}},
      other: {...F, face: faceTo(F, g.H), pose: {mood: k > 0.5 ? 'surprised' : 'smile', look: k > 0.45 ? at3(L, 1.0) : c, handR: theirs(g, F, 0.42, 0.68 * T), grip: 0.15}},
      more: [{who: 'kid', ...L, face: faceTo(L, g.H), pose: {mood: 'smile', joy: 0.5 * up, speed: k < 0.36 ? 2.2 : 0, panting: k > 0.4 && k < 0.95, look: k < 0.6 ? c : at3(g.H, 0.92 * T), handR: up > 0.05 ? theirs(g, L, mix(0.14, 0.24, up), mix(0.5, 0.86, up)) : null, grip: 0.1}}]} }},
]
export const TURN_SHOTS: Readonly<Record<TurnFilmId, Film>> = {
  'turn-ball': {with: 'big', after: null, shots: flow(TAKEN)}, 'turn-jam': {with: null, after: null, shots: flow(CROSSING)}, 'turn-count': {with: null, after: null, shots: flow(COUNT)}, 'turn-left': {with: 'big', after: null, shots: flow(LEFT)},
  'turn-loaf': {with: null, after: null, shots: flow(LOAF)}, 'turn-news': {with: null, after: null, shots: flow(NEWS)}, 'turn-drawer': {with: 'dad', after: null, shots: flow(DRAWER)}, 'turn-lace': {with: null, after: null, shots: flow(LACE)},
  'turn-note': {with: 'big', after: null, shots: flow(NOTE)}, 'turn-stare': {with: null, after: null, shots: flow(STARE)}, 'turn-small': {with: null, after: null, shots: flow(SMALL)}, 'turn-two': {with: null, after: null, shots: flow(TWO)}, 'turn-window': {with: 'mate', after: null, shots: flow(WINDOW)}, 'turn-stub': {with: 'dad', after: null, shots: flow(STUB)}, 'turn-hook': {with: null, after: null, shots: flow(HOOK)},
  'turn-swap': {with: null, after: null, shots: flow(SWAP)}, 'turn-sheet': {with: 'mate', after: null, shots: flow(SHEET)}, 'turn-last': {with: 'mate', after: null, shots: flow(LAST)}, 'turn-gold': {with: 'dad', after: null, shots: flow(GOLD)}, 'turn-wire': {with: 'dad', after: null, shots: flow(WIRE)}, 'turn-queue': {with: null, after: null, shots: flow(QUEUE)},
  ...YOUNG_SHOTS, ...TEAM_SHOTS, ...STAND_SHOTS, ...FAMILY_SHOTS, ...TABLE_SHOTS,
}

/**
 * Where it happens: ahead of him, else to a side of him, with ground under everybody in it and for the lens behind or beside him.
 * Null: nowhere here (a doorway), and then the turn is told as it was.
 */
/** where the lens stands at home (ahead of him, to its side), and it sees them past the chairs: nothing stands on the line between */
const HOME_LENS: readonly (readonly [number, number])[] = [[0.1, 1.5], [-1, 1.3]]
export function turnRoom(id: StreetTurnId, hero: V, heading: number, stands: (x: number, z: number) => boolean, /** a first choice of ground: where nothing of the room is in the picture's way */ seen = false, /** out of doors: every picture of it is open from its lens to who is in it (film.ts → filmSees) */ sees?: (r: {at: V; toward: V}) => boolean): {at: V; toward: V} | null {
  const need = TURN_ROOM[id], all = (o: V, u: V, n: readonly number[]) => n.every(q => { const p = add(o, u, q); return stands(p.x, p.z) })
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
    const d = {x: Math.sin(heading + turn), z: Math.cos(heading + turn)}
    if (!all(hero, d, [0.6, need * 0.5, need])) continue
    for (const s of [1, -1]) { const a = {x: -d.z * s, z: d.x * s}, behind = add(hero, d, NEAR.includes(id) ? -1 : -1.75)
      // each film's own ground: where its lens stands, in the scene and in its answers (answers.ts), and where somebody walks in it
      const beside = () => all(add(hero, d, -0.95), a, [0, 0.7, 1.4]), over = () => all(behind, a, [0, 0.4])
      const fits: Partial<Record<TurnFilmId, () => boolean>> = {
        'turn-count': () => all(hero, a, [0.8, 1.6, 2.2]),
        'turn-small': () => all(hero, a, [0.62, 1.4, 2.1]) && all(add(hero, d, -1.6), a, [0.5, 1.0]),
        'turn-window': () => all(add(hero, d, 0.6), a, [1, 2, 2.7]),
        'turn-drawer': beside, 'turn-stub': beside, 'turn-two': () => over() && all(add(hero, d, 1.35), a, [-0.7, 0.7]) && all(add(hero, d, 2.9), a, [-0.95, 0.95]), 'turn-left': () => over() && all(add(hero, d, 1.8), a, [-1.1, 1.1]), 'turn-stare': () => over() && beside() && all(add(hero, d, 1.2), a, [0.9, 1.5]), 'turn-note': () => over() && beside(), 'turn-lace': () => over() && all(add(hero, d, 0.2), a, [0.8, 1.7]),
        'turn-ball': () => all(add(hero, d, 0.5), a, [1, 2, 3.1]) && all(behind, a, [0.42]) && all(add(hero, d, 0.9), a, [1.3]),
        'turn-jam': () => over() && all(hero, a, [-1.6, -0.8, 0.8, 1.6]) && all(add(hero, d, 1.6), a, [-1.6, 1.6]),
        'turn-loaf': () => over() && all(hero, a, [0.8, 1.5]), 'turn-news': () => over() && all(hero, a, [0.8, 1.5]), 'turn-hook': () => over() && all(hero, a, [0.8, 1.5]), 'turn-swap': over, 'turn-sheet': over, 'turn-box': over, 'turn-bank': () => over() && all(add(hero, d, 0.5), a, [-0.95, -1.3, 0.8, 1.7]), 'turn-size': () => over() && all(add(hero, d, 0.95), a, [0.62]) && all(add(hero, d, 0.3), a, [-0.7, -1.05]) && all(add(hero, d, -1), a, [-0.85, -1.15]) && all(add(hero, d, -2.2), a, [-0.9]), 'turn-lost': () => over() && all(add(hero, d, 2), a, [-1, 1]) && all(hero, a, [-1, 0.8, 1.3]) && all(add(hero, d, 4), a, [-0.8, 0.8]), 'turn-away': () => over() && all(add(hero, d, 1.3), a, [-0.3]) && all(add(hero, d, 1.62), a, [0.72]) && all(add(hero, d, 2.2), a, [-0.3, 0.6]), 'turn-coats': () => over() && all(add(hero, d, 2), a, [-1.6, -0.8, 0.7]) && all(add(hero, d, 3.3), a, [-1, 1]), 'turn-laugh': () => over() && all(add(hero, d, 0.72), a, [0.7, 1.4]) && all(add(hero, d, 2.3), a, [-0.6, 0.6]), 'turn-hatful': () => over() && all(add(hero, d, 1.6), a, [-0.5, 0.4]) && all(add(hero, d, 2.9), a, [-0.75, 0.35]), 'turn-last': () => over() && all(add(hero, d, 0.95), a, [0.6, 0.95]) && all(add(hero, d, 1.5), a, [0.1]) && all(add(hero, d, 3.1), a, [0.95]), 'turn-gold': () => beside() && all(add(hero, d, 0.66), a, [0.4, 0.8, 1.6]), 'turn-wire': () => over() && all(add(hero, d, 1.1), a, [0.7]) && all(hero, a, [0.8, 1.5]) && all(add(hero, d, 1.45), a, [-0.3]), 'turn-queue': () => over() && all(hero, a, [-0.6, 0.6, 1.2]) && all(add(hero, d, 1.1), a, [-0.5, 0.5]) && all(add(hero, d, 1.8), a, [-0.45, 0.45])}
      const past = () => HOME_LENS.every(([u, s]) => [0.2, 0.4, 0.6, 0.8, 1].every(k => { const p = add(add(hero, d, mix(0.5, u, k)), a, s * k); return stands(p.x, p.z) }))
      const room = {at: add(hero, d, 3), toward: add(hero, a, 10)}
      if ((fits[id] ?? over)() && (isFamily(id) ? !sees || sees(room) : !seen || (TURN_HOME.includes(id) ? past() : !sees || sees(room)))) return room }
  }
  return null
}
