/**
 * LIFE · the hood — THE FIRST THING HIS FATHER SHOWS HIM, SEEN (story/first-day.ts; rules life-the-day-leads-to-the-game,
 * life-the-turn-is-seen; 30.12.2026). The two of them on the two chairs of Dad's own table, the board between them, and one
 * ticket held over it: he leans over to see if there is another behind it. Filmed where they sit, never standing in the road:
 * `hero` is the chair that was kept for him, `who` the chair across from it. Pure.
 *
 * TWO YEARS LATER (`turn-pair`, said before he is asked: story/first-day.ts → THE_PROMISE): the same chair, the same lens, the same
 * hand out of the same pocket and the same line over it. He looks behind it as he did at six, and this time there is another.
 *
 * AND A LIFE LATER (`turn-three`, THE_SEAT): he is thirty-four, on the chair that was kept for him, and he draws a stool up to
 * the same board with a child of his own on it. The pocket is his now, the line is the same, and as the lens steps back his father holds up a third.
 */
import type {Film, FilmActor, FilmCam, Geo, Shot, V} from './film'
import {add, at3, ease, faceTo, mix, tallOf} from './triumph'

export type TableTurnId = 'turn-ticket' | 'turn-pair' | 'turn-three' | 'turn-give'
export const TABLE_TURN_IDS: readonly TableTurnId[] = ['turn-ticket', 'turn-pair', 'turn-three', 'turn-give']
export const TABLE_ROOM: Readonly<Record<TableTurnId, number>> = {'turn-ticket': 1.3, 'turn-pair': 1.3, 'turn-three': 1.3, 'turn-give': 1.3}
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
/** a place at the table told by its middle: `u` towards his father, `v` towards the street the lens stands in */
const table = (g: Geo, u: number, v: number): V => add(add(add(g.H, g.d, MID), g.d, u), g.a, v)
/** the third place, on the far side of the board from the lens: `up` 0 a step away from it … 1 drawn up to it */
const third = (g: Geo, up = 1): V => table(g, 0, -mix(1.04, 0.74, up))
const stool = (g: Geo, up = 1) => ({id: 'stool' as const, up: 0, at: at3(third(g, up), 0), turn: Math.atan2(g.a.x, g.a.z) + 0.25})
const little = (g: Geo, at: V, pose: FilmActor['pose']) => ({who: 'kid', ...at, face: Math.atan2(g.a.x, g.a.z), up: CHILD_SEAT, pose: {sit: true, ...pose}})
/** his ticket, over the board between the two of them */
const mine = (g: Geo, out: number) => { const f = faceTo(g.H, third(g)), v = {x: Math.sin(f), z: Math.cos(f)}, p = add(add(g.H, v, mix(0.16, 0.44, out)), rightOf(v), mix(0.19, 0.05, out)); return at3(p, mix(0.7, 1.04, ease(out)) + 0.1 * Math.sin(Math.PI * out)) }
/** and his father's own, held up on his side of it */
const his = (g: Geo, k: number) => { const f = {x: -g.d.x, z: -g.d.z}, p = add(add(g.K, f, mix(0.14, 0.34, k)), rightOf(f), 0.12); return at3(p, mix(0.72, 1.12, ease(k))) }
/** one lens: near the two of them (0), nearer the ticket (1), and back until his father is in it too (2) */
const wider = (g: Geo, k: number): FilmCam => { const a = ease(Math.min(1, k)), b = ease(Math.max(0, k - 1)), c = table(g, mix(mix(0.78, 0.66, a), 0.1, b), mix(mix(2.05, 1.86, a), 2.8, b)), l = table(g, mix(-0.2, 0, b), mix(-0.12, -0.2, b))
  return {x: c.x, y: mix(1.3, 1.36, b), z: c.z, lx: l.x, ly: mix(0.86, 0.92, b), lz: l.z, fov: g.tall ? mix(58, 60, b) : 42} }
const THREE: readonly Shot[] = [
  // he draws the stool up to the board with the child on it
  {dur: 2.3, glide: true, open: true, caption: 'sp.three.1', marks: [{at: 0.4, cue: 'step'}], at: (k, g) => { const up = ease((k - 0.1) / 0.55), P = third(g, up)
    return {thing: stool(g, up), cam: wider(g, 0.3 * k), hero: {...g.H, face: faceTo(g.H, third(g)), pose: {sit: true, mood: 'smile', speak: k > 0.3 && k < 0.85 ? 0.7 : 0, look: at3(P, 1.0), handR: at3(add(add(P, g.d, -0.16), g.a, 0.05), 0.45), bend: 0.2 * (1 - ease((k - 0.6) / 0.4))}},
      other: {...g.K, face: faceTo(g.K, third(g)), pose: {sit: true, mood: 'warm', look: at3(P, 1.0)}}, more: [little(g, P, {mood: up > 0.1 && up < 0.95 ? 'laugh' : 'smile', joy: 0.6 * Math.sin(Math.PI * up), look: at3(g.H, 1.2)})]} }},
  // the picture he had of his father at six: out of the pocket, and over the board
  {dur: 2.7, glide: true, open: true, cue: 'page', caption: 'sp.three.2', at: (k, g) => { const out = ease((k - 0.16) / 0.5), t = mine(g, out), P = third(g)
    return {thing: {id: 'tickets', up: 0, of: 'hero', also: stool(g)}, cam: wider(g, 0.3 + 0.7 * k), hero: {...g.H, face: faceTo(g.H, P), pose: {sit: true, mood: out > 0.8 ? 'warm' : 'smile', look: out > 0.4 ? t : at3(P, 1.0), handR: t, grip: 0.8, bend: 0.1 * out}},
      other: {...g.K, face: faceTo(g.K, P), pose: {sit: true, mood: 'warm', look: at3(g.H, 1.2)}}, more: [little(g, P, {mood: out > 0.5 ? 'surprised' : 'smile', look: out > 0.3 ? t : at3(g.H, 1.2)})]} }},
  // three of them round one board, and three tickets
  {dur: 2.9, glide: true, open: true, caption: 'sp.three.3', marks: [{at: 1.0, cue: 'page'}], at: (k, g) => { const P = third(g), lean = Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.05) / 0.45))), two = ease((k - 0.28) / 0.18), up = ease((k - 0.5) / 0.2), t = mine(g, 1), own = his(g, up)
    return {thing: {id: 'tickets', up: two, of: 'hero', also: {...stool(g), also: {id: 'ticket', up: 0, at: own, held: true}}}, cam: wider(g, 1 + Math.min(1, k / 0.8)), hero: {...g.H, face: faceTo(g.H, P), pose: {sit: true, mood: up > 0.5 ? 'laugh' : 'smile', joy: 0.6 * up, look: up > 0.5 ? at3(g.K, 1.2) : at3(P, 1.0), handR: t, grip: 0.8, bend: 0.1}},
      other: {...g.K, face: faceTo(g.K, P), pose: {sit: true, mood: up > 0.2 ? 'laugh' : 'warm', joy: 0.7 * up, look: at3(P, 1.0), handR: own, grip: 0.8}}, more: [little(g, add(P, g.d, -0.12 * lean), {mood: two > 0.4 ? 'laugh' : 'surprised', joy: 0.9 * two, bend: 0.16 * Math.min(1, lean), look: up > 0.5 ? own : t})]} }},
]
/** the ticket on its way over: `u` 1 where his father holds it up … 0 at the breast of the one it is for */
const over = (g: Geo, u: number) => { const a = ticketAt(g, 1), v = {x: g.d.x, z: g.d.z}, p = add(add(g.H, v, 0.34), rightOf(v), 0.05); return at3({x: mix(p.x, a.x, u), z: mix(p.z, a.z, u)}, mix(1.08, a.y, u)) }
const grown = (g: Geo, pose: FilmActor['pose']): FilmActor => ({...g.H, face: faceTo(g.H, g.K), pose: {sit: true, ...pose}})
/** the last time at that table: the picture of the first morning, and what comes out of the pocket is not held up but handed over */
const GIVE: readonly Shot[] = [
  {dur: 2.7, glide: true, open: true, cue: 'page', caption: 'sp.give.1', at: (k, g) => { const out = ease((k - 0.24) / 0.7)
    return {...inHis, cam: lens(g, 0.12 * ease(k)), hero: grown(g, {mood: 'warm', look: out > 0.3 ? ticketAt(g, out) : at3(g.K, 1.2)}), other: dad(g, out, {mood: out > 0.8 ? 'warm' : 'neutral'})} }},
  {dur: 2.7, glide: true, open: true, caption: 'sp.give.2', at: (k, g) => { const t = ticketAt(g, 1), up = ease((k - 0.45) / 0.4), low = at3(add(add(g.H, g.d, 0.2), rightOf(g.d), 0.2), 0.66)
    return {...inHis, cam: lens(g, mix(0.12, 1, ease(k / 0.9))), hero: grown(g, {mood: k > 0.6 ? 'worried' : 'warm', look: k > 0.7 ? at3(g.K, 1.2) : t, bend: 0.14 * up, handR: at3({x: mix(low.x, t.x, up), z: mix(low.z, t.z, up)}, mix(low.y, t.y - 0.03, up))}), other: dad(g, 1, {mood: 'warm', look: at3(g.H, 1.2)})} }},
  {dur: 2.6, glide: true, open: true, caption: 'sp.give.3', marks: [{at: 0.4, cue: 'page'}], at: (k, g) => { const his = ease((k - 0.16) / 0.5), t = over(g, 1 - his), away = ease((k - 0.2) / 0.5), a = ticketAt(g, 1), f = {x: -g.d.x, z: -g.d.z}, knee = at3(add(add(g.K, f, 0.3), rightOf(f), 0.12), 0.58)
    return {thing: {id: 'ticket', up: 0, of: 'hero'}, cam: lens(g, 1, -0.22 * ease(k)), hero: grown(g, {mood: k > 0.7 ? 'worried' : 'neutral', look: k < 0.62 ? t : at3(g.K, 1.2), handR: t, grip: 0.8, bend: 0.14 * (1 - his)}),
      other: {...g.K, face: faceTo(g.K, g.H), pose: {sit: true, mood: k > 0.5 ? 'smile' : 'warm', look: at3(g.H, 1.2), handR: at3({x: mix(a.x, knee.x, away), z: mix(a.z, knee.z, away)}, mix(a.y, knee.y, away)), bend: 0.1 * (1 - away)}}} }},
]
/** what he answers, on the same two chairs; and the ticket goes back where it came from */
const back = (say: (k: number) => {his: FilmActor['pose']; dads: FilmActor['pose']}): Shot => ({dur: 2.6, glide: true, open: true, at: (k, g) => { const s = say(k), T = tallOf(g), in_ = 1 - ease((k - 0.5) / 0.45)
  return {...inHis, cam: lens(g, 1, 0.3 * ease(k)), hero: boy(g, {look: at3(g.K, 1.2), bend: 0.2 * (1 - ease(k)), ...s.his, ...(T > 1.4 ? {bend: 0} : {})}), other: dad(g, in_, s.dads)} }})
export const TABLE_ANSWERS: Readonly<Record<`turn-ticket/${'whose' | 'knees'}`, Shot>> = {
  'turn-ticket/whose': back(k => ({his: {mood: 'neutral', speak: k < 0.3 ? 0.7 : 0}, dads: {mood: k > 0.35 ? 'worried' : 'warm', ...(k > 0.85 ? {lookDown: 0.3, look: null} : {})}})),
  'turn-ticket/knees': back(k => ({his: {mood: 'smile', joy: 0.6, speak: k < 0.3 ? 0.7 : 0}, dads: {mood: k > 0.3 ? 'laugh' : 'warm', joy: 0.8 * ease((k - 0.3) / 0.2)}})),
}
export const TABLE_SHOTS: Readonly<Record<TableTurnId, Film>> = {'turn-ticket': {with: 'dad', after: null, shots: [...TICKET]}, 'turn-pair': {with: 'dad', after: null, shots: [...PAIR]}, 'turn-three': {with: 'dad', after: null, shots: [...THREE]}, 'turn-give': {with: 'dad', after: null, shots: [...GIVE]}}
