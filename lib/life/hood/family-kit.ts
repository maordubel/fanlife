/**
 * LIFE · the hood — HOW A TURN IS FILMED FROM ONE ROW (rules life-the-turn-is-seen, life-the-answer-is-done; owner, 29.12.2026:
 * "what is not done yet?": 358 of 417 turns were told and not seen). A turn is somebody, somewhere before him, doing something,
 * with a thing or without one, and people about; an answer is one act that goes on from that same picture. Each of those is
 * written once here, and a row of family-turns.ts says which. One lens that never cuts, over the whole of a turn. Pure.
 */
import {castEntry} from './castBook'
import type {Film, FilmActor, FilmCam, FilmMood, FilmPose, Geo, Shot, V} from './film'
import {hand, spot, turned} from './team-turns'
import {add, at3, ease, faceTo, mix, PAGE, tallOf, type FilmThing} from './triumph'

type P3 = {x: number; y: number; z: number}
type More = FilmActor & {who: string}
/** what a body does while the picture is on it */
export type Doing = 'look' | 'say' | 'shout' | 'laugh' | 'down' | 'back' | 'point' | 'folded' | 'hold' | 'offer' | 'phone' | 'up' | 'wave' | 'work' | 'write' | 'crouch' | 'ear' | 'pull' | 'pocket' | 'ask' | 'cry' | 'away' | /** up to the light, and looked through */ 'lamp'
/** where the one it is about stands, and how he came there */
export type Place = 'near' | 'comes' | 'goes' | 'far' | 'beside' | 'none'
/** the lens: over his shoulder and in · round to his own face · off the thing · into the thing · from the side · down out of the whole · out to the whole */
export type Lens = 'over' | 'face' | 'off' | 'into' | 'side' | 'down' | 'out' | /** on what he holds, from the first picture to the last */ 'on' | /** on what lies before him, from the side it is read (FilmWorld.lies) */ 'lies' | /** on his shoes, and up to the one who is looking at them */ 'feet'
export type Crowd = readonly [kind: 'man' | 'pal' | 'boy' | 'girl' | 'mix' | 'kid' | 'steward', n: number, does: Doing | 'pass' | 'leave' | 'come' | 'sing' | 'ahead' | 'main']
export type Act = 'say' | 'quiet' | 'go' | 'run' | 'with' | 'give' | 'take' | 'shoulder' | 'shake' | 'kneel' | 'up' | 'keep' | 'hide' | 'work' | 'write' | 'phone' | 'call' | 'look' | 'laugh' | 'stand' | 'shrug' | 'wave' | 'away' | 'drop' | 'ear' | /** what he has, held to their ear */ 'ear-to' | 'show' | 'point'
/** an answer: the act, how the other one takes it, and what is in the hand for it when it is not what was there */
export type Reply = Act | readonly [Act, FilmMood?, FilmThing['id']?]
export type Row = {/** the one it is about (null: he is alone with it) */ who: string | null; at: Place; does: Doing; /** … and then */ then?: Doing; lens: Lens; /** his face, before and after */ his?: readonly [FilmMood, FilmMood]; /** theirs */ mood?: readonly [FilmMood, FilmMood]; hero?: Doing; /** a thing, and who has it (`x`: it lies between them) */ thing?: readonly [FilmThing['id'], 'h' | 'o' | 'x']; crowd?: Crowd; cue?: string; roar?: number; flood?: boolean; /** it is held out past him, to this one, who takes it */ past?: string; replies: Readonly<Record<string, Reply>>}

const CLOTH: ReadonlySet<string> = new Set(['scarf', 'flag', 'banner', 'loot', 'shout', 'shout-odd', 'kit'])
/** how tall each of them is, beside a hero of this height */
export const heightOf = (who: string, g: Geo): number => { const T = tallOf(g); return who === 'kid' ? Math.min(1.12, T) : who === 'mum' ? 1.66 : who === 'neighbour' ? 1.64 : who === 'big' ? Math.max(1.58, Math.min(T + 0.2, 1.66)) : who === 'steward' ? 1.84 : /^(pal|boy|girl):|^mate$/.test(who) ? T : ((o = castEntry(who)?.off) => (o === undefined || o > 6 ? 1.78 : o < 3 ? T : Math.min(T + 0.14, 1.78)))() }
const wave = (k: number, n: number) => Math.sin(k * Math.PI * 2 * n)
/** what a hand does when nothing is asked of it */
const rest = (p: V, f: number, h: number, r: number): P3 => hand(p, f, 0.06, 0.17 * r, 0.47 * h)
const near3 = (a: P3 | null | undefined, b: P3 | null | undefined, k: number, z: P3): P3 | null => (!a && !b ? null : ((p, q) => ({x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), z: mix(p.z, q.z, k)}))(a ?? z, b ?? z))
/** where a thing is in the hands of somebody doing this */
const heldAt = (d: Doing, p: V, f: number, h: number, k: number): P3 =>
  /* (to the side of his head: straight over it the arm was all there was of his face, 30.12.2026) */ d === 'lamp' ? hand(p, f, 0.26, 0.25, 1.0 * h) : d === 'offer' || d === 'ask' ? hand(p, f, 0.4, 0.06, 0.7 * h) : d === 'phone' ? hand(p, f, 0.07, 0.11, 0.92 * h) : /* (a set is a hand taller than a receiver, and the fist is over the wrist: it was on top of her head, 30.12.2026) */ d === 'ear' ? hand(p, f, 0.05, 0.16, 0.85 * h) : d === 'up' ? hand(p, f, 0.1, 0, 1.12 * h) : d === 'shout' ? hand(p, f, 0.2, 0.02, 0.89 * h) : d === 'work' || d === 'crouch' ? hand(p, f, 0.36, 0.05 * wave(k, 2), (d === 'crouch' ? 0.26 : 0.5) * h) : d === 'point' ? hand(p, f, 0.42, 0.16, 0.82 * h) : hand(p, f, 0.27, 0.03, 0.66 * h)
/** a body doing something: its hands, its back, its eyes */
function doing(d: Doing, p: V, f: number, h: number, k: number, o: {eyes: P3; thing: FilmThing['id'] | null; at: P3 | null; pull?: P3}): FilmPose {
  const cloth = !!o.thing && CLOTH.has(o.thing), T = o.at, r = {x: -Math.cos(f), z: Math.sin(f)}
  // (what he has is in his hands whatever else he does; a cloth is held by its two ends)
  const has: FilmPose = T ? cloth ? {handR: at3(add(T, r, 0.15 * h), T.y), handL: at3(add(T, r, -0.15 * h), T.y), grip: 1} : {handR: T, grip: 0.7} : {}
  const free = (q: FilmPose): FilmPose => (T ? cloth ? has : {...q, ...has} : q)
  switch (d) {
    case 'say': return {look: o.eyes, speak: 0.75, ...free({handL: hand(p, f, 0.3, -0.17, (0.62 + 0.03 * wave(k, 2)) * h), palm: !T})}
    case 'shout': return {look: o.eyes, speak: 1, joy: 0.3, ...free({handR: hand(p, f, 0.14, 0.08, 0.9 * h), handL: hand(p, f, 0.14, -0.08, 0.9 * h)})}
    case 'laugh': return {look: o.eyes, joy: 0.6, speak: 0.5, bend: 0.08 + 0.03 * wave(k, 4), ...has}
    case 'down': return {lookDown: 0.55, bend: 0.1, ...has}
    case 'cry': return {lookDown: 0.6, bend: 0.18, ...free({handR: hand(p, f, 0.12, 0.05, 0.9 * h)})}
    case 'back': case 'away': return {...has}
    case 'point': return {look: o.eyes, ...(T ? has : {handR: hand(p, f, 0.48, 0.2, 0.82 * h)})}
    case 'folded': return {look: o.eyes, handR: hand(p, f, 0.22, -0.05, 0.69 * h), handL: hand(p, f, 0.18, 0.06, 0.65 * h), grip: 0.5}
    case 'hold': return {look: T ?? o.eyes, bend: 0.06, ...has, ...(cloth || !T ? {} : {handL: at3(add(T, r, -0.07), T.y - 0.03)})}
    case 'offer': case 'ask': return {look: o.eyes, ...(T ? has : {handR: hand(p, f, 0.36, 0.06, 0.62 * h), palm: true})}
    case 'phone': return {lookDown: 0.12, speak: 0.4, handR: T ?? hand(p, f, 0.07, 0.11, 0.92 * h), grip: 0.7}
    case 'ear': return {lookDown: 0.3, bend: 0.06, handR: T ?? hand(p, f, 0.06, 0.12, 0.86 * h)}
    case 'up': return {look: o.eyes, joy: 1, speak: 0.8, ...(T ? has : {handR: hand(p, f, 0.08, 0.2, (1.14 + 0.03 * wave(k, 3)) * h), handL: hand(p, f, 0.08, -0.2, (1.14 - 0.03 * wave(k, 3)) * h)})}
    case 'wave': return {look: o.eyes, joy: 0.4, handR: hand(p, f, 0.12, 0.22 + 0.08 * wave(k, 4), 1.06 * h), ...(T ? {handL: hand(p, f, 0.2, -0.1, 0.6 * h)} : {})}
    // (a page or a photograph is in one hand, and the other goes over it: the one that held it was the one that wiped, 29.12.2026)
    case 'work': if (T && o.thing && PAGE.has(o.thing)) return {look: T, bend: 0.18, handL: at3(add(T, r, -0.03), T.y), handR: at3(add(T, r, 0.02 + 0.045 * wave(k, 3)), T.y + 0.05 + 0.02 * wave(k, 4)), grip: 0.6}
      return {look: T ?? hand(p, f, 0.36, 0, 0.45 * h), bend: 0.26, handR: T ?? hand(p, f, 0.34, 0.1 + 0.05 * wave(k, 3), 0.47 * h), handL: hand(p, f, 0.34, -0.12 + 0.04 * wave(k, 2), 0.47 * h), grip: 0.6}
    case 'write': { const q = hand(p, f, 0.29, -0.04, 0.63 * h); return {look: q, bend: 0.1, handL: at3(add(q, r, -0.09), q.y - 0.02), handR: at3(add(q, r, 0.03 + 0.03 * wave(k, 3)), q.y + 0.03), grip: 0.7} }
    case 'crouch': return {kneel: 1, look: T ?? o.eyes, bend: 0.16, handR: T ?? hand(p, f, 0.28, 0.1, 0.32 * h), handL: hand(p, f, 0.28, -0.1, 0.32 * h)}
    case 'pull': return {look: o.eyes, handR: o.pull ?? hand(p, f, 0.34, 0.05, 0.8 * h), grip: 0.8}
    case 'pocket': return {lookDown: 0.35, handR: hand(p, f, 0.1, 0.19, 0.5 * h), handL: hand(p, f, 0.1, -0.19, 0.5 * h)}
    case 'lamp': return {look: T ?? o.eyes, ...has}
    default: return {look: o.eyes, ...has}
  }
}
/** one doing passes into another with no hand that jumps */
const into = (a: FilmPose, b: FilmPose, k: number, p: V, f: number, h: number): FilmPose => k <= 0 ? a : k >= 1 ? b : {...(k < 0.5 ? a : b), handR: near3(a.handR, b.handR, k, rest(p, f, h, 1)), handL: near3(a.handL, b.handL, k, rest(p, f, h, -1)), bend: mix(a.bend ?? 0, b.bend ?? 0, k), kneel: mix(a.kneel ?? 0, b.kneel ?? 0, k) || undefined, grip: mix(a.grip ?? 0, b.grip ?? 0, k)}

/* ── the people about ── */
const FREE: readonly (readonly [number, number])[] = [[2.15, -0.85], [2.35, 1.12], [2.75, -0.2], [3.1, 0.7], [3.05, -1.05], [3.6, 0.15], [2.6, 1.5], [3.7, -0.7]]
const LANE: readonly (readonly [number, number])[] = [[1.75, -1.05], [2.0, 1.15], [2.7, -0.95], [2.9, 1.0], [3.5, -1.15], [3.7, 0.95]]
const nth = (c: Crowd, i: number): string => c[0] === 'kid' || c[0] === 'steward' ? c[0] : c[0] === 'mix' ? [`man:${3 + (((i / 3) | 0) % 3)}`, `girl:${(i / 3) | 0}`, `pal:${(i / 3) | 0}`][i % 3]! : `${c[0]}:${c[0] === 'man' ? (i + 3) % 6 : i}`
/** as many as he asks for, each somebody else, and none of them the one it is about */
const kinds = (c: Crowd, but: string | null): string[] => [...new Set(Array.from({length: c[1] + 3}, (_, i) => nth(c, i)))].filter(w => w !== but).slice(0, c[1])
/** the one it is really for: a step behind the hand that gives it, and in the picture with it */
const PAST = (g: Geo): V => spot(g, 1.95, -0.75)
const swung = (K: number): number => ease((K - 0.44) / 0.28)
function taker(row: Row, g: Geo, K: number): More[] {
  if (!row.past) return []
  const who = row.past, p = PAST(g), m = main(row, g, K), h = heightOf(who, g), f = faceTo(p, m.p), t = heldAt('offer', m.p, m.f, heightOf(row.who!, g), K), q = ease((K - 0.7) / 0.2)
  return [{who, ...p, face: f, pose: {mood: K > 0.6 ? 'surprised' : 'smile', look: K > 0.5 ? t : at3(m.p, 1.6), ...(q > 0 ? {handR: near3(rest(p, f, h, 1), t, q, t), grip: 0.7 * q} : {})}}]
}
function people(row: Row, g: Geo, K: number, sec: number): More[] {
  const c = row.crowd; if (!c) return taker(row, g, K)
  const slots = row.at === 'comes' || row.at === 'far' || row.at === 'goes' ? LANE : FREE, d = c[2], ahead = Math.atan2(g.d.x, g.d.z), him = at3(g.H, 0.92 * tallOf(g))
  return kinds(c, row.who).map((who, i) => { const [d1, a0] = slots[i % slots.length]!, d0 = d1 + (row.at === 'beside' ? 1.2 : 0), h = heightOf(who, g), slow = 1 - 0.1 * (i % 3)
    const go = d === 'leave' ? 0.24 * sec * slow : d === 'come' ? -0.55 * ease(K / 0.7) * slow : 0, along = d === 'pass' ? 0.2 * sec * slow : 0, p = spot(g, d0 + go, a0 + along), at = main(row, g, K).p
    const f = d === 'leave' || d === 'ahead' ? ahead + 0.2 * wave(i / 5, 1) : d === 'pass' ? Math.atan2(g.a.x, g.a.z) : d === 'main' && row.who ? faceTo(p, at) : faceTo(p, g.H)
    const eyes = d === 'main' ? at3(at, 1.4) : d === 'leave' || d === 'ahead' ? at3(add(p, g.d, 4), 1.6) : d === 'pass' ? at3(add(p, g.a, 4), 1.5) : him
    const act: Doing = d === 'pass' || d === 'leave' || d === 'come' || d === 'main' || d === 'ahead' ? 'look' : d === 'sing' ? (i % 2 ? 'up' : 'shout') : d
    return {who, ...p, face: f, pose: {mood: d === 'sing' ? 'smile' : row.mood?.[1] ?? 'neutral', ...doing(act, p, f, h, K + i * 0.17, {eyes, thing: null, at: null}), speed: d === 'pass' ? 0.6 : d === 'leave' ? 0.7 : d === 'come' && K < 0.7 ? 0.7 : 0}} })
}

/* ── the one it is about ── */
/** where he is, which way he faces, and how fast he goes there */
function main(row: Row, g: Geo, K: number): {p: V; f: number; v: number} {
  const small = row.who === 'kid', d1 = small ? 0.95 : 1.2, ahead = Math.atan2(g.d.x, g.d.z)
  if (row.at === 'comes') { const k = ease(K / 0.55), p = spot(g, mix(3.3, d1, k), mix(0.25, 0.05, k)); return {p, f: faceTo(p, g.H), v: K < 0.55 ? 1.2 : 0} }
  if (row.at === 'goes') { const k = ease((K - 0.3) / 0.7), p = spot(g, mix(d1, 2.7, k), mix(0.05, -0.1, k)), f = faceTo(p, g.H); return {p, f: turned(f, ahead, ease((K - 0.18) / 0.2)), v: K > 0.32 ? 0.9 : 0} }
  if (row.at === 'far') { const p = spot(g, 3.1, 0.1); return {p, f: faceTo(p, g.H), v: 0} }
  if (row.at === 'beside') { const p = spot(g, 0.16, small ? -0.62 : -0.74); return {p, f: ahead + 0.25, v: 0} }
  const p = spot(g, d1, 0.05), f = faceTo(p, g.H); return {p, f: row.past ? turned(f, faceTo(p, PAST(g)), swung(K)) : f, v: 0}
}
const AWAY: ReadonlySet<Doing> = new Set(['back', 'away'])
type Pic = {hero: FilmActor; other: FilmActor; more: More[]; cam: FilmCam; thing: FilmThing | null; /** where the thing is, for whoever takes it from there */ at: P3 | null; holder: 'h' | 'o' | 'x' | null}
const DIM = (id: string) => (CLOTH.has(id) ? {} : {})
/** the thing in the picture: a cloth hangs from the hands of whoever has it; everything else is where his hand is */
const shown = (id: FilmThing['id'], at: P3, of: 'h' | 'o' | 'x'): FilmThing => ({id, up: 0, ...DIM(id), ...(CLOTH.has(id) && of !== 'x' ? {of: of === 'o' ? 'other' as const : 'hero' as const} : of === 'x' ? {at} : {at, held: true as const})})

/** the whole picture of a turn, `K` 0 … 1 of all of it */
export function picture(row: Row, g: Geo, K: number, L: number): Pic {
  const T = tallOf(g), M = main(row, g, K), h = heightOf(row.who ?? 'man:3', g), ahead = Math.atan2(g.d.x, g.d.z), swap = ease((K - 0.42) / 0.16), now = K < 0.5 ? row.does : row.then ?? row.does
  const away = AWAY.has(now) && row.at !== 'goes', f = away ? M.f + Math.PI * (row.then && AWAY.has(row.then) && !AWAY.has(row.does) ? swap : 1) : M.f
  const far = at3(spot(g, 5, 0.6), 1.5), him = at3(g.H, 0.92 * T), [tid, of] = row.thing ?? [null, null]
  const mine = row.hero ?? (of === 'h' ? 'hold' : 'look'), sees = row.who && row.at !== 'none' ? M.p : null, heroF = row.at === 'beside' || !sees ? ahead - (row.at === 'beside' ? 0.2 : 0) : faceTo(g.H, M.p)
  const a0 = of === 'o' ? heldAt(row.does, M.p, f, h, K) : null, a1 = of === 'o' ? heldAt(row.then ?? row.does, M.p, f, h, K) : null, oAt = a0 && a1 ? near3(a0, a1, swap, a0) : null
  const hAt = of === 'h' ? heldAt(mine, g.H, heroF, T, K) : null, xAt = of === 'x' ? at3(spot(g, 0.72, 0.18), tid === 'ball' || tid === 'hoop' ? 0.11 : tid === 'box' ? 0.09 : 0.03) : null, at = oAt ?? hAt ?? xAt
  const eyes = row.at === 'beside' ? (now === 'say' || now === 'pull' || now === 'laugh' ? him : far) : him, w = {eyes, thing: of === 'o' ? tid : null, pull: at3(add(g.H, {x: M.p.x - g.H.x, z: M.p.z - g.H.z}, 0.22), 0.55 * T)}
  const p0 = doing(row.does, M.p, f, h, K, {...w, at: oAt}), pose = row.then ? into(p0, doing(row.then, M.p, f, h, K, {...w, at: oAt}), swap, M.p, f, h) : p0
  const saw = K > 0.4 ? 1 : 0, look = row.at === 'beside' ? (saw && row.who ? at3(M.p, 0.9 * h) : far) : sees ? (tid && of !== 'h' && at && !saw ? at : at3(M.p, 0.92 * h)) : row.lens === 'lies' && g.lies ? g.lies : far
  const heroPose = {mood: row.his?.[saw] ?? 'neutral', ...doing(mine, g.H, heroF, T, K, {eyes: look, thing: of === 'h' ? tid : null, at: hAt}), ...(saw && of === 'h' && sees ? {look: at3(M.p, 0.92 * h)} : {})}
  const cam = lensAt(row, g, K, M.p, h, at)
  return {hero: {...g.H, face: heroF, pose: heroPose}, other: row.who ? {...M.p, face: f, pose: {mood: row.mood?.[saw] ?? 'neutral', ...pose, speed: M.v, ...(K > 0.9 ? {speak: 0} : {})}} : {...g.K, face: 0, pose: {}}, more: people(row, g, K, K * L), cam, thing: tid && at ? shown(tid, at, of!) : null, at, holder: of}
}

/* ── the lens ── */
type Eye = {p: V; y: number; l: V; ly: number; fov: number}
/** where the lens looks: from him toward the other one, never so far that he is out of the picture himself */
const toward = (g: Geo, m: V, k: number): V => { const D = Math.hypot(m.x - g.H.x, m.z - g.H.z) || 1, q = Math.min(k, (k * 1.45) / D); return {x: mix(g.H.x, m.x, q), z: mix(g.H.z, m.z, q)} }
const eyes: {[k in 'over' | 'close' | 'two']: (g: Geo, m: V, h: number) => Eye} & {face: (g: Geo) => Eye; whole: (g: Geo) => Eye; round: (g: Geo, m: V, u: number) => Eye; thing: (g: Geo, t: P3, wide?: boolean) => Eye} = {
  over: (g: Geo, m: V, h: number): Eye => ({p: spot(g, -1.35, 0.54), y: 1.07 * tallOf(g), l: toward(g, m, 0.72), ly: 0.8 * h, fov: 58}),
  close: (g: Geo, m: V, h: number): Eye => ({p: spot(g, -1.05, 0.62), y: 1.02 * tallOf(g), l: toward(g, m, 0.66), ly: 0.84 * h, fov: 55}),
  // on his own face, with the other one's shoulder nowhere in the way
  face: (g: Geo): Eye => ({p: spot(g, 1.12, 1.14), y: 0.95 * tallOf(g), l: spot(g, 0.04, 0), ly: 0.84 * tallOf(g), fov: 50}),
  /** beside the two of them, one a little behind the other as an upright picture wants it */
  two: (g: Geo, m: V, h: number): Eye => { if (Math.hypot(m.x - g.H.x, m.z - g.H.z) > 1.7) return eyes.over(g, m, h); const l = {x: mix(g.H.x, m.x, 0.42), z: mix(g.H.z, m.z, 0.42)}, p = add(add(l, g.a, 1.32), g.d, -1.75); return {p, y: Math.max(1.0, 0.98 * tallOf(g)), l, ly: 0.76 * Math.min(tallOf(g), h) + 0.06, fov: 58} },
  whole: (g: Geo): Eye => ({p: spot(g, -1.75, 0.5), y: 1.3 * tallOf(g), l: spot(g, 2.1, 0.05), ly: 0.72 * tallOf(g), fov: 62}),
  /** two side by side, seen from before them */
  /** round two who stand side by side: 0 before them, 1 behind them, looking where they look */
  round: (g: Geo, m: V, u: number): Eye => { const c = {x: mix(g.H.x, m.x, 0.5), z: mix(g.H.z, m.z, 0.5)}, q = Math.PI * mix(0.1, 0.94, u), r = mix(2.55, 2.45, u); return {p: add(add(c, g.d, r * Math.cos(q)), g.a, r * Math.sin(q)), y: mix(0.98, 1.12, u) * tallOf(g), l: add(c, g.d, 0.5 * u), ly: 0.8 * tallOf(g), fov: mix(54, 58, u)} },
  // (a page or a set held in two hands is as wide as they are: from this near only the fists were in it, 29.12.2026)
  thing: (g: Geo, t: P3, wide = false): Eye => ({p: add(add(t, g.a, wide ? 0.84 : 0.7), g.d, wide ? -0.7 : -0.46), y: Math.max(0.45, t.y + (wide ? 0.3 : 0.16)), l: t, ly: t.y + (wide ? 0.06 : 0), fov: wide ? 48 : 42}),
}
const WIDE: ReadonlySet<string> = new Set(['newspaper', 'papers', 'radio', 'box', 'book', 'poster', 'shirt', 'kit', 'scarf', 'flag', 'banner', 'loot', 'boots', 'coat', 'megaphone'])
/** which side of the two the lens ends on */
const sideOf = (row: Row): boolean => row.lens === 'over' || row.lens === 'out' || row.lens === 'feet'
const lens = (g: Geo, e: Eye): FilmCam => ({x: e.p.x, y: e.y, z: e.p.z, lx: e.l.x, ly: e.ly, lz: e.l.z, fov: g.tall ? e.fov : e.fov - 14})
const between = (a: FilmCam, b: FilmCam, k: number): FilmCam => ({x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), lx: mix(a.lx, b.lx, k), ly: mix(a.ly, b.ly, k), lz: mix(a.lz, b.lz, k), fov: mix(a.fov, b.fov, k)})
/** from one place beside him to another by the open side: the lens swings out, and is on him before it is half-way */
const round = (a: FilmCam, b: FilmCam, k: number, g: Geo): FilmCam => { const o = add({x: 0, z: 0}, g.a, 0.75 * Math.sin(Math.PI * k)), c = between(a, b, k), q = Math.min(1, k * 1.8), l = between(a, b, q); return {...c, x: c.x + o.x, z: c.z + o.z, lx: l.lx, ly: l.ly, lz: l.lz} }
/** the side a sheet on the table is read from (housePrint.ts → lay, 'z-'): his father's chair, whichever side he came from */
const READ: V = {x: 0, z: -1}
function lensAt(row: Row, g: Geo, K: number, m: V, h: number, t: P3 | null): FilmCam {
  const who = row.who && row.at !== 'none', M = who ? m : spot(g, 2.2, 0), hh = who ? h : tallOf(g), E = (e: Eye) => lens(g, e)
  // (never quite still, however long he reads)
  const go = (a: Eye, b: Eye, from = 0, to = 1) => between(E(a), E(b), mix(ease((K - from) / (to - from)), K, 0.12))
  // (two side by side: the lens goes round them by their open side, never through them)
  if (row.at === 'beside') { const behind = sideOf(row), round = (u: number) => eyes.round(g, m, u)
    if ((row.lens === 'off' || row.lens === 'into') && t) return row.lens === 'off' ? go(eyes.thing(g, t, WIDE.has(row.thing?.[0] ?? '')), round(0), 0.3, 0.8) : go(round(0), eyes.thing(g, t, WIDE.has(row.thing?.[0] ?? '')), 0.25, 0.85)
    const u = mix(ease((K - 0.2) / 0.62), K, 0.12); return E(round(behind ? u : 1 - u)) }
  // (what is told of is in the picture from its first word: it came in at the last third of it, 29.12.2026)
  if (row.lens === 'on' && t) { const e = eyes.thing(g, t, WIDE.has(row.thing?.[0] ?? '')); return go({...e, fov: e.fov + 7}, e, 0, 1) }
  if (row.lens === 'lies') { const l = g.lies ?? at3(spot(g, 0.7, 0), 0.76), u = g.lies ? READ : dirTo(l, g.H), e = {p: add(add(l, u, 0.4), {x: u.z, z: -u.x}, 0.07), y: l.y + 0.92, l: add(l, u, 0.03), ly: l.y, fov: 50}; return go({...e, fov: 55}, e, 0, 1) }
  if (!who) return row.lens === 'out' ? go(eyes.face(g), eyes.whole(g), 0.2, 0.95) : row.lens === 'off' && t ? go(eyes.thing(g, t, WIDE.has(row.thing?.[0] ?? '')), eyes.face(g), 0.35, 0.85) : row.lens === 'into' && t ? go(eyes.whole(g), eyes.thing(g, t, WIDE.has(row.thing?.[0] ?? '')), 0.15, 0.8) : row.lens === 'down' ? go(eyes.whole(g), eyes.over(g, M, hh)) : go(eyes.whole(g), eyes.face(g), 0.3, 0.85)
  switch (row.lens) {
    case 'over': return go(eyes.over(g, M, hh), eyes.close(g, M, hh))
    // (round him, not through between them: half-way there was only the wall behind them and an elbow at each edge, 30.12.2026)
    case 'face': return round(E(eyes.over(g, M, hh)), E(eyes.face(g)), mix(ease((K - 0.4) / 0.54), K, 0.12), g)
    case 'off': return t ? go(eyes.thing(g, t, WIDE.has(row.thing?.[0] ?? '')), eyes.over(g, M, hh), 0.35, 0.8) : go(eyes.over(g, M, hh), eyes.close(g, M, hh))
    case 'into': return t ? go(eyes.over(g, M, hh), eyes.thing(g, t, WIDE.has(row.thing?.[0] ?? '')), 0.35, 0.85) : go(eyes.over(g, M, hh), eyes.close(g, M, hh))
    case 'side': return go(eyes.two(g, M, hh), eyes.close(g, M, hh), 0.3, 0.9)
    case 'down': return go(eyes.whole(g), eyes.over(g, M, hh), 0.1, 0.75)
    case 'feet': return go({p: spot(g, -1.08, 0.62), y: 0.62, l: spot(g, 0.16, 0.03), ly: 0.12, fov: 50}, eyes.over(g, M, hh), 0.42, 0.86)
    default: return go(eyes.close(g, M, hh), eyes.whole(g), 0.3, 0.95)
  }
}

/* ── the acts he answers with ── */
const LONG: Partial<Record<Act, number>> = {'ear-to': 2.8, with: 2.7, give: 2.5, take: 2.5, go: 2.4, run: 2.2, call: 2.4, write: 2.4, work: 2.4, kneel: 2.4, shake: 2.3, shoulder: 2.4, quiet: 2.2}
const CUES: Partial<Record<Act, string>> = {go: 'step', run: 'step', with: 'step', give: 'click', take: 'click', shake: 'click', up: 'swell', keep: 'click', write: 'page', drop: 'click'}
/** he leaves the picture, or the one beside him is not who it is about */
export const LEAVES: ReadonlySet<Act> = new Set(['go', 'run', 'away', 'quiet', 'hide'])
export const actOf = (r: Reply): Act => (typeof r === 'string' ? r : r[0])
function answer(row: Row, r: Reply, L: number): Shot {
  const act = actOf(r), feel = typeof r === 'string' ? undefined : r[1], own = typeof r === 'string' || r[2] === row.thing?.[0] ? undefined : r[2], dur = LONG[act] ?? 2.1
  return {dur, glide: true, open: true, ...(CUES[act] ? {cue: CUES[act]} : {}), at: (k, g) => {
    const p = picture(row, g, 1, L), T = tallOf(g), who = row.who && row.at !== 'none' ? row.who : null, m0: V = who ? {x: p.other.x, z: p.other.z} : spot(g, 2.2, 0), h = who ? heightOf(who, g) : T, H0 = g.H
    const tid = own ?? row.thing?.[0] ?? null, had = own ? null : p.holder, e = ease(k / 0.32), late = ease((k - 0.35) / 0.3), side = row.at === 'beside'
    let H: V = H0, M: V = m0, hf = turned(p.hero.face, faceTo(H0, m0), e), mf = who ? turned(p.other.face, faceTo(m0, H0), row.does === 'back' && act !== 'call' && act !== 'say' && act !== 'shoulder' ? 0 : e) : 0, hv = 0, mv = 0
    const mine0 = calm(p.hero.pose), theirs0 = calm(p.other.pose), hold = (d: Doing, x: P3 | null, thing = tid) => doing(d, H, hf, T, k, {eyes: at3(M, 0.92 * h), thing: x ? thing : null, at: x})
    const themHold = (d: Doing, x: P3 | null) => doing(d, M, mf, h, k, {eyes: at3(H, 0.92 * T), thing: x ? tid : null, at: x})
    let hp: FilmPose = hold('look', null), mp: FilmPose = themHold('look', null), of: 'h' | 'o' | 'x' = had ?? 'h', at: P3 | null = tid && had ? p.at : null, cam: Eye = side ? eyes.round(g, m0, sideOf(row) ? 1 : 0) : who ? eyes.two(g, m0, h) : eyes.face(g), mood: FilmMood = p.hero.pose.mood ?? 'neutral'
    let theirs: FilmMood = feel ?? 'neutral'
    const atMine = (d: Doing = 'hold') => heldAt(d, H, hf, T, k), atTheirs = (d: Doing = 'hold') => heldAt(d, M, mf, h, k)
    // (what is in a hand stays in it, unless the act is about it)
    const stays = () => { if (had === 'h') at = near3(p.at, atMine(), e, p.at!); if (had === 'o') at = near3(p.at, atTheirs(), e, p.at!) }
    const base = (d: Doing, x: Doing = 'look') => { stays(); hp = hold(d, had === 'h' ? at : null); mp = themHold(x, had === 'o' ? at : null) }
    /** up to him: near enough for a hand */
    const nearer = (gap: number) => { const D = Math.hypot(m0.x - H0.x, m0.z - H0.z), go = Math.max(0, D - gap), q = ease(k / 0.36); H = add(H0, dirTo(H0, m0), go * q); hv = go > 0.15 && k < 0.36 ? 1.3 : 0 }
    switch (act) {
      case 'say': base('say'); hp = {...hp, speak: k > 0.12 && k < 0.72 ? 0.8 : 0}; mood = 'warm'; break
      case 'laugh': base('laugh', 'laugh'); mood = 'laugh'; theirs = feel ?? 'laugh'; break
      case 'quiet': base('down'); cam = side ? eyes.round(g, m0, sideOf(row) ? 1 : 0) : eyes.face(g); mood = 'neutral'; break
      case 'stand': base('folded'); if (had === 'h') hp = hold('hold', at); mood = 'neutral'; break
      case 'shrug': base('look'); hp = {...hp, ...(had === 'h' ? {} : {handR: null, handL: null, gesture: 'shrug'})}; break
      case 'wave': base('wave', 'wave'); mood = 'smile'; theirs = feel ?? 'smile'; break
      case 'ear': base('ear'); mood = 'warm'; if (own) { of = 'h'; at = atMine('ear'); hp = hold('ear', at) } break
      // (up to him, and the thing itself to the side of his head: he is down on a knee for it, or bends)
      case 'ear-to': { if (who) nearer(0.66); const low = row.does === 'crouch' || row.then === 'crouch', ear = hand(M, mf, 0.05, -0.15, (low ? 0.57 : 0.88) * h); of = 'h'; at = tid ? near3(had ? p.at : rest(H, hf, T, 1), ear, ease((k - 0.12) / 0.36), ear) : null
        hp = {...hold('look', null), look: at3(M, (low ? 0.56 : 0.9) * h), handR: at, grip: 0.7}; mp = {...themHold(low ? 'crouch' : 'look', null), look: k < 0.5 ? at : at3(H, 0.92 * T)}; mood = 'smile'; theirs = feel ?? 'smile'; break }
      case 'point': base('point'); mood = 'warm'; break
      case 'look': { base('look'); const far = spot(g, 6, side ? 0.4 : -2.4), y = 1.7; hf = turned(p.hero.face, faceTo(H0, far), e * 0.75); mf = who ? turned(p.other.face, faceTo(m0, far), late * 0.8) : 0; hp = {...hp, look: at3(far, y)}; mp = {...mp, look: late > 0.4 ? at3(far, y) : at3(H0, 0.92 * T)}; mood = 'warm'; break }
      case 'phone': base('look'); of = 'h'; at = near3(had === 'h' && tid === 'phone' ? p.at : rest(H, hf, T, 1), heldAt('phone', H, hf, T, k), e, H as P3); hp = doing('phone', H, hf, T, k, {eyes: at3(M, h), thing: 'phone', at}); if (!who) cam = eyes.face(g); mood = 'warm'; break
      case 'call': base('shout', 'wave'); if (row.at === 'far' || row.at === 'goes') { mf = turned(p.other.face, faceTo(m0, H0), e); M = add(m0, dirTo(m0, H0), 1.1 * late); mv = late > 0 && late < 1 ? 1.3 : 0; cam = eyes.over(g, m0, h) } hp = {...hp, speak: k < 0.5 ? 1 : 0}; mood = 'smile'; theirs = feel ?? 'smile'; break
      case 'up': base('up', 'up'); if (tid) { of = 'h'; at = near3(had ? p.at : rest(H, hf, T, 1), heldAt('up', H, hf, T, k), e, H as P3); hp = hold('up', at) } mood = 'laugh'; theirs = feel ?? 'laugh'; if (!who) cam = eyes.face(g); break
      case 'work': case 'write': { base(act); if (tid) { of = 'h'; at = near3(had ? p.at : rest(H, hf, T, 1), act === 'write' ? hand(H, hf, 0.3, -0.03, 0.62 * T) : heldAt('work', H, hf, T, k), e, H as P3); hp = {...doing(act, H, hf, T, k, {eyes: at3(M, h), thing: tid, at: act === 'work' ? at : null})} } mp = themHold('look', null); mood = 'neutral'; if (!who) cam = eyes.face(g); break }
      case 'keep': { of = 'h'; const c = hand(H, hf, 0.2, 0, 0.7 * T); at = tid ? near3(had ? p.at : rest(H, hf, T, 1), c, ease(k / 0.45), c) : null; hp = {...doing('hold', H, hf, T, k, {eyes: at3(M, h), thing: tid, at}), look: k > 0.5 && who ? at3(M, 0.92 * h) : at ?? null}; mood = 'warm'; if (!who) cam = eyes.face(g); break }
      case 'hide': { of = 'h'; const c = hand(H, hf, 0.1, 0.18, 0.5 * T); at = tid && k < 0.55 ? near3(had ? p.at : c, c, ease(k / 0.5), c) : null; hp = {...doing('pocket', H, hf, T, k, {eyes: c, thing: null, at: null}), ...(at ? {handR: at} : {})}; cam = side ? eyes.round(g, m0, sideOf(row) ? 1 : 0) : eyes.face(g); mood = 'neutral'; break }
      case 'drop': { of = 'x'; const from = p.at ?? atMine(), fall = ease((k - 0.2) / 0.3); at = tid ? {x: from.x, y: mix(from.y, 0.04, fall * fall), z: from.z} : null; hp = hold('look', null); hp = {...hp, look: k < 0.6 ? at : at3(M, 0.92 * h)}; break }
      case 'show': { of = 'h'; if (who) nearer(1.0); const c = heldAt('offer', H, hf, T, k); at = tid ? near3(had ? p.at : rest(H, hf, T, 1), c, ease(k / 0.45), c) : null; hp = hold('offer', at); mp = {...mp, look: at ?? mp.look, bend: 0.12 * late}; mood = 'smile'; theirs = feel ?? 'surprised'; break }
      case 'give': case 'take': { if (who) nearer(0.86); const give = act === 'give', a = give ? atMine('offer') : atTheirs('offer'), mid = at3({x: (H.x + M.x) / 2, z: (H.z + M.z) / 2}, 0.62 * Math.min(T, h) + 0.06), b = give ? atTheirs('hold') : atMine('hold'), from = had && p.at ? p.at : a, out = ease(k / 0.4), over = ease((k - 0.52) / 0.34)
        at = near3(near3(from, mid, out, mid), b, over, mid); const first = k < 0.6; of = first === give ? 'h' : 'o'
        const G = (x: P3 | null, d: Doing) => hold(d, x), Y = (x: P3 | null, d: Doing) => themHold(d, x), giver = k < 0.66 ? at : null, taker = k > 0.4 ? at : null
        hp = give ? {...G(giver, 'offer'), look: k < 0.5 ? at : at3(M, 0.92 * h)} : {...G(taker, k > 0.75 ? 'hold' : 'offer'), look: at}; mp = give ? {...Y(taker, k > 0.75 ? 'hold' : 'offer'), look: k > 0.8 ? at3(H, 0.92 * T) : at} : {...Y(giver, 'offer')}
        // (a hand goes to it and comes back from it: none of them jumps there)
        const freed = ease((k - (give ? 0.66 : 0.66)) / 0.22), comes = ease((k - 0.26) / 0.16), gone1 = (v: V, f: number, hh: number) => near3(mid, hand(v, f, 0.12, 0.17, 0.56 * hh), freed, mid), reach = (v: V, f: number, hh: number) => near3(rest(v, f, hh, 1), at, comes, mid)
        if (!CLOTH.has(tid ?? '')) { if (give) { hp = {...hp, handR: k < 0.66 ? at : gone1(H, hf, T)}; mp = {...mp, handR: reach(M, mf, h)} } else { hp = {...hp, handR: reach(H, hf, T)}; mp = {...mp, handR: k < 0.66 ? at : gone1(M, mf, h)} } }
        if (!who) { hp = hold('offer', at) } if (h > T + 0.25) mp = {...mp, bend: 0.22}; if (T > h + 0.25) hp = {...hp, bend: 0.24}
        mood = 'warm'; theirs = feel ?? 'smile'; break }
      case 'shoulder': { stays(); if (had === 'x') at = p.at; nearer(0.74); const down = T > h + 0.3, up = h > T + 0.3, q = ease((k - 0.3) / 0.25), u = dirTo(M, H), v = {x: -u.x, z: -u.z}
        // (his hand on them; on a boy, it is theirs that comes down on him)
        const on = up ? at3(add(H, v, 0.1), 0.83 * T) : at3(add(M, u, 0.1), 0.83 * h); hp = hold('look', had === 'h' ? at : null); mp = themHold('look', had === 'o' ? at : null)
        if (up) mp = {...mp, bend: 0.24 * q, handL: near3(rest(M, mf, h, -1), on, q, on), palm: true}; else hp = {...hp, bend: down ? 0.26 * q : 0, handL: near3(rest(H, hf, T, -1), on, q, on), palm: true}
        mood = 'warm'; theirs = feel ?? 'warm'; break }
      case 'shake': { nearer(0.84); const q = ease((k - 0.28) / 0.2), mid = at3({x: (H.x + M.x) / 2, z: (H.z + M.z) / 2}, 0.6 * Math.min(T, h) + 0.02 * (q >= 1 ? wave(k, 4) : 0)); hp = {...hold('look', null), handR: near3(rest(H, hf, T, 1), mid, q, mid), grip: 0.7}; mp = {...themHold('look', null), handR: near3(rest(M, mf, h, 1), mid, q, mid), grip: 0.7, bend: h > T + 0.3 ? 0.2 : 0}; at = null; mood = 'smile'; theirs = feel ?? 'smile'; break }
      case 'kneel': { base('look'); if (who) nearer(0.8); const q = ease((k - 0.25) / 0.3), u = dirTo(M, H), on = at3(add(M, u, 0.14), 0.7 * h); hp = {...hold('look', had === 'h' ? at : null), kneel: q, handL: near3(rest(H, hf, T, -1), on, q, on)}; mood = 'warm'; theirs = feel ?? 'smile'; break }
      case 'away': base('look', 'down'); hf = turned(p.hero.face, faceTo(H0, spot(g, -2, 1.4)), ease(k / 0.5)); hp = {...hp, look: null, lookDown: 0.2, ...(had === 'h' ? {} : {})}; mood = 'neutral'; theirs = feel ?? 'worried'; cam = side ? eyes.round(g, m0, sideOf(row) ? 1 : 0) : eyes.over(g, m0, h); break
      case 'with': { base('look'); const q = ease((k - 0.12) / 0.88), D = 0.92; mf = turned(p.other.face, Math.atan2(g.d.x, g.d.z), ease(k / 0.25)); M = add(m0, g.d, D * q); const to = side ? add(H0, g.d, D) : add(add(m0, g.d, D - 0.12), g.a, 0.72); H = {x: mix(H0.x, to.x, q), z: mix(H0.z, to.z, q)}; if (!side && who) H = add(H, g.a, 0.3 * Math.sin(Math.PI * q)); hf = turned(p.hero.face, Math.atan2(g.d.x, g.d.z), ease(k / 0.25)); hv = mv = k > 0.1 && k < 0.97 ? 1.1 : 0
        stays(); hp = {...hold('look', had === 'h' ? at : null), look: k > 0.5 ? at3(M, 0.92 * h) : null}; mp = {...themHold('look', had === 'o' ? at : null), look: k > 0.5 ? at3(H, 0.92 * T) : null}
        const c = {x: (H.x + M.x) / 2, z: (H.z + M.z) / 2}; cam = {p: add(add(c, g.d, -2.2), g.a, 0.25), y: 1.12 * T, l: add(c, g.d, 0.4), ly: 0.8 * T, fov: 58}; mood = 'smile'; theirs = feel ?? 'smile'; break }
      case 'go': case 'run': { base('look', 'look'); const D = act === 'run' ? 1.7 : 1.15, u = side || !who ? g.d : norm({x: g.d.x * 0.12 + g.a.x, z: g.d.z * 0.12 + g.a.z}), q = act === 'run' ? k * k * 0.4 + 0.6 * k : ease((k - 0.12) / 0.9); H = add(H0, u, D * q); hf = turned(p.hero.face, Math.atan2(u.x, u.z), ease(k / 0.28)); hv = k > 0.1 ? act === 'run' ? 2.8 : 1.1 : 0; stays(); hp = {...hold('look', had === 'h' ? at : null), look: at3(add(H, u, 3), 0.95 * T)}
        mp = {...mp, look: at3(H, 0.9 * T)}; if (who) mf = turned(p.other.face, faceTo(m0, H), late); { // (the lens goes after him; where it was looking him in the face it stays where it is, and looks round as he goes by)
          const c = {x: p.cam.x, z: p.cam.z}, ahead = (c.x - H0.x) * u.x + (c.z - H0.z) * u.z > 0.2 && !side; cam = ahead ? {p: add(c, dirTo(H, c), 0.7), y: 1.02 * T, l: H, ly: 0.8 * T, fov: 58} : {p: add(add(H, u, -1.7), {x: -u.z, z: u.x}, 0.3), y: 1.1 * T, l: add(H, u, 1.2), ly: 0.78 * T, fov: 58} } mood = act === 'run' ? 'neutral' : 'neutral'; break }
    }
    const q = ease(k / 0.24), back = <X extends FilmPose>(was: FilmPose, now: X, v: V, f: number, hh: number): FilmPose => into(was, now, q, v, f, hh)
    const at1 = tid && at ? shown(tid === 'phone' || act !== 'phone' ? tid : 'phone', at, of) : null, handed = act === 'phone' && at ? shown('phone', at, 'h') : at1
    let target = between(p.cam, lens(g, cam), ease(k / 0.55))
    // (on its way from one place to the next the lens goes round a body, never through it)
    for (const b of [H, ...(who ? [M] : [])]) { const x = target.x - b.x, z = target.z - b.z, n = Math.hypot(x, z) || 1; if (n < 0.62) target = {...target, x: b.x + (x / n) * 0.62, z: b.z + (z / n) * 0.62} }
    return {cam: {...target, x: mix(target.x, target.lx, 0.05 * k), z: mix(target.z, target.lz, 0.05 * k)}, thing: handed, hero: {...H, face: hf, pose: {...back(mine0, hp, H, hf, T), mood, speed: hv}}, other: who ? {...M, face: mf, pose: {...back(theirs0, mp, M, mf, h), mood: k > 0.4 ? theirs : p.other.pose.mood ?? 'neutral', speed: mv}} : p.other, more: p.more.map(calmed)}
  }}
}
const calm = (p: FilmPose): FilmPose => ({...p, speed: 0, speak: 0, panting: false})
const calmed = <A extends FilmActor>(a: A): A => ({...a, pose: calm(a.pose)})
const norm = (v: V): V => { const n = Math.hypot(v.x, v.z) || 1; return {x: v.x / n, z: v.z / n} }
const dirTo = (a: V, b: V): V => norm({x: b.x - a.x, z: b.z - a.z})

/** how long a turn is on: as long as its own beats are, within what a turn may take */
export const lengthFor = (beats: number): number => Math.max(5, Math.min(7.8, beats * 2.1))
/** one lens over all of it, and each beat over its own part of the picture (`lines`: its captions, or the one line said through the whole of it) */
export function turnOf(row: Row, lines: readonly string[], whole: boolean, /** as long as this, seconds: more is said in it than one line */ long?: number): Film {
  const said = lines.length > 1 ? lines : [lines[0]!, lines[0]!], L = long ?? lengthFor(said.length), n = Math.max(said.length, Math.ceil(L / 2.8)), dur = L / n
  const shots: Shot[] = Array.from({length: n}, (_, i) => ({dur, glide: true, open: true, ...((whole || i < lines.length) && said[0] ? {caption: said[Math.min(said.length - 1, i)]!} : {}), ...(!i && row.cue ? {cue: row.cue} : {}), ...(row.roar !== undefined ? {roar: row.roar} : {}), ...(row.flood ? {flood: () => 0.8} : {}), at: (k: number, g: Geo) => { const {hero, other, more, cam, thing} = picture(row, g, (i + k) / n, L); return {hero, other, more, cam, thing} }}))
  return {with: row.at === 'none' ? null : row.who, after: null, shots}
}
export const answersOf = (row: Row, lines: number): Record<string, Shot> => Object.fromEntries(Object.entries(row.replies).map(([id, r]) => [id, answer(row, r, lengthFor(Math.max(2, lines)))]))
/** how far ahead of him it needs ground, metres */
export const roomOf = (row: Row): number => Math.max(row.at === 'comes' ? 3.3 : row.at === 'far' ? 3.1 : row.at === 'goes' ? 2.7 : 1.3, row.crowd ? row.crowd[1] > 2 ? 3.2 : 2.3 : 0, row.past ? 2.3 : 0)
