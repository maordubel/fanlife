/**
 * LIFE · the hood — THE FIRST THING HIS FATHER SHOWS HIM, SEEN (story/first-day.ts; rules life-the-day-leads-to-the-game,
 * life-the-turn-is-seen; 30.12.2026). The two of them on the two chairs of Dad's own table, the board between them, and one
 * ticket held over it: he leans over to see if there is another behind it. Filmed where they sit, never standing in the road:
 * `hero` is the chair that was kept for him, `who` the chair across from it. Pure.
 *
 * TWO YEARS LATER (`turn-pair`, said before he is asked: story/first-day.ts → THE_PROMISE): the same chair, the same lens, the same
 * hand out of the same pocket and the same line over it. He looks behind it as he did at six, and this time there is another.
 */
import type {Film, FilmActor, FilmCam, Geo, Shot, V} from './film'
import {add, at3, ease, faceTo, mix, tallOf} from './triumph'

export type TableTurnId = 'turn-ticket' | 'turn-pair'
export const TABLE_TURN_IDS: readonly TableTurnId[] = ['turn-ticket', 'turn-pair']
export const TABLE_ROOM: Readonly<Record<TableTurnId, number>> = {'turn-ticket': 1.3, 'turn-pair': 1.3}
/** a boy of six on a grown man's chair: his feet do not reach the ground (metres off it) */
export const CHILD_SEAT = 0.15

const MID = 0.62
/** a hand's own side of a man who faces `f` */
const rightOf = (f: V): V => ({x: -f.z, z: f.x})
/** the ticket: `out` 0 in his pocket … 1 over the middle of the board */
const ticketAt = (g: Geo, out: number) => { const f = {x: -g.d.x, z: -g.d.z}, r = rightOf(f), p = add(add(g.K, f, mix(0.16, 0.6, out)), r, mix(0.19, 0.03, out)); return at3(p, mix(0.7, 1.02, ease(out)) + 0.1 * Math.sin(Math.PI * out)) }
const dad = (g: Geo, out: number, pose: FilmActor['pose'] = {}): FilmActor => ({...g.K, face: faceTo(g.K, g.H), pose: {sit: true, mood: 'neutral', look: out > 0.4 ? ticketAt(g, out) : at3(g.H, 1.02), handR: ticketAt(g, out), grip: 0.8, bend: 0.1 * out, ...pose}})
const boy = (g: Geo, pose: FilmActor['pose']): FilmActor => ({...g.H, face: faceTo(g.H, g.K), up: CHILD_SEAT, pose: {sit: true, ...pose}})
const inHis = {thing: {id: 'ticket' as const, up: 0, of: 'other' as const}}
/** from over his shoulder (0) round to the side of the table, both of them leaning in over it (1) */
const lens = (g: Geo, e: number, near = 0): FilmCam => { const c = add(g.H, g.d, MID), th = mix(-1.12, g.tall ? -0.46 : -0.1, e), r = mix(g.tall ? 1.95 : 1.8, g.tall ? 2.5 : 1.9, e) - near, p = add(add(c, g.a, r * Math.cos(th)), g.d, r * Math.sin(th)), l = add(c, g.d, mix(0.26, -0.02, e) + 0.5 * near)
  return {x: p.x, y: mix(1.34, 1.2, e), z: p.z, lx: l.x, ly: mix(1.0, 0.94, e) + 0.12 * near, lz: l.z, fov: g.tall ? mix(56, 58, e) : 42} }

const TICKET: readonly Shot[] = [
  {dur: 2.7, glide: true, open: true, cue: 'page', caption: 'sp.day.turn.1', at: (k, g) => { const out = ease((k - 0.16) / 0.5)
    return {...inHis, cam: lens(g, 0.12 * ease(k)), hero: boy(g, {mood: out > 0.5 ? 'surprised' : 'warm', look: out > 0.3 ? ticketAt(g, out) : at3(g.K, 1.2)}), other: dad(g, out, {mood: out > 0.8 ? 'warm' : 'neutral'})} }},
  // he leans out to one side of it, then to the other
  {dur: 2.8, glide: true, open: true, caption: 'sp.day.turn.2', at: (k, g) => { const e = ease(k / 0.8), lean = Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.12) / 0.7))), H = add(g.H, g.a, 0.13 * lean)
    return {...inHis, cam: lens(g, mix(0.12, 1, e)), hero: {...boy(g, {mood: k > 0.75 ? 'worried' : 'surprised', bend: 0.2 * ease(k / 0.3), look: k > 0.8 ? at3(g.K, 1.2) : at3(add(g.K, g.d, -0.3), 1.0)}), ...H}, other: dad(g, 1, {mood: 'warm', look: at3(g.H, 1.0)})} }},
]
/** the promise kept: the first picture is the first picture of two years before, to the frame; then a thumb moves, and there is one more behind it */
const PAIR: readonly Shot[] = [
  {...TICKET[0]!, at: (k, g) => ({...TICKET[0]!.at(k, g), thing: {id: 'tickets', up: 0, of: 'other'}})},
  {dur: 2.9, glide: true, open: true, caption: 'sp.two.look', marks: [{at: 1.3, cue: 'page'}], at: (k, g) => { const e = ease(k / 0.8), lean = Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.1) / 0.6))), two = ease((k - 0.42) / 0.22), H = add(g.H, g.a, 0.13 * lean)
    return {thing: {id: 'tickets', up: two, of: 'other'}, cam: lens(g, mix(0.12, 1, e), 0.25 * two), hero: {...boy(g, {mood: two > 0.4 ? 'surprised' : 'warm', joy: 0.9 * two, bend: 0.2 * ease(k / 0.3), look: k > 0.86 ? at3(g.K, 1.25) : two > 0.2 ? ticketAt(g, 1) : at3(add(g.K, g.d, -0.3), 1.0)}), ...H}, other: dad(g, 1, {mood: two > 0.5 ? 'laugh' : 'smile', joy: 0.7 * two, look: at3(g.H, 1.05)})} }},
]
/** what he answers, on the same two chairs; and the ticket goes back where it came from */
const back = (say: (k: number) => {his: FilmActor['pose']; dads: FilmActor['pose']}): Shot => ({dur: 2.6, glide: true, open: true, at: (k, g) => { const s = say(k), T = tallOf(g), in_ = 1 - ease((k - 0.5) / 0.45)
  return {...inHis, cam: lens(g, 1, 0.3 * ease(k)), hero: boy(g, {look: at3(g.K, 1.2), bend: 0.2 * (1 - ease(k)), ...s.his, ...(T > 1.4 ? {bend: 0} : {})}), other: dad(g, in_, s.dads)} }})
export const TABLE_ANSWERS: Readonly<Record<`turn-ticket/${'whose' | 'knees'}`, Shot>> = {
  'turn-ticket/whose': back(k => ({his: {mood: 'neutral', speak: k < 0.3 ? 0.7 : 0}, dads: {mood: k > 0.35 ? 'worried' : 'warm', ...(k > 0.85 ? {lookDown: 0.3, look: null} : {})}})),
  'turn-ticket/knees': back(k => ({his: {mood: 'smile', joy: 0.6, speak: k < 0.3 ? 0.7 : 0}, dads: {mood: k > 0.3 ? 'laugh' : 'warm', joy: 0.8 * ease((k - 0.3) / 0.2)}})),
}
export const TABLE_SHOTS: Readonly<Record<TableTurnId, Film>> = {'turn-ticket': {with: 'dad', after: null, shots: [...TICKET]}, 'turn-pair': {with: 'dad', after: null, shots: [...PAIR]}}
