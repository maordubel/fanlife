/**
 * LIFE · the hood — THE FIRST TIME (rule life-first-times; owner, 27.12.2026: "really see the boy get the shirt, be moved, put
 * it on, touch it on his body … see him see the packet in the street, take it, tear the wrapper, pull the card out"). Pure: the
 * films of the things that come into his life once. They are played as a success is (triumph.ts): on the same street, one lens
 * that never cuts, what he wears that day, the one who gives it to him giving it; and nothing is told that is not seen.
 *
 * `glow` is the feeling of it: a soft light behind him that comes up while it is on his body, and goes with it.
 */
import type {Film, FilmActor, FilmCam, FilmPoint, FilmPose, Geo, Shot, V} from './film'
import {shoulderOf} from './acts3d/project'
import {THING_SHOTS, add, at3, ease, eyesOf, faceTo, flow, mix, nearOne, tallOf, theOther, wide} from './triumph'

export type FirstFilmId = 'got-shirt' | 'got-scarf' | 'got-dear' | 'got-packet'
export const FIRST_FILM_IDS: readonly FirstFilmId[] = ['got-shirt', 'got-scarf', 'got-dear', 'got-packet']

const norm = (v: V): V => { const n = Math.hypot(v.x, v.z) || 1; return {x: v.x / n, z: v.z / n} }
const along = (g: Geo, d: number, a: number): V => norm({x: g.d.x * d + g.a.x * a, z: g.d.z * d + g.a.z * a})
const angle = (f: V) => Math.atan2(f.x, f.z)
/** both fists of somebody who faces `f`, on the two ends of a thing whose middle is at `c`, `y` up */
const fists = (c: V, f: V, y: number, half: number): Pick<FilmPose, 'handR' | 'handL' | 'grip'> => { const r = {x: -f.z, z: f.x}; return {handR: at3(add(c, r, half), y), handL: at3(add(c, r, -half), y), grip: 1} }
const lerp = (a: V, b: V, k: number): V => ({x: mix(a.x, b.x, k), z: mix(a.z, b.z, k)})
/** him, from the side the light is on: `m` metres of him from top to bottom, his face a little over the middle */
const onHim = (g: Geo, out: number, turn: number, y: number, m: number, d = 0.08): FilmCam => { const T = tallOf(g), c = add(g.H, g.d, d), p = add(add(c, g.a, out * Math.cos(turn)), g.d, out * Math.sin(turn))
  return {x: p.x, y: Math.max(0.45, y * T), z: p.z, lx: c.x, ly: 0.93 * T + 0.1 - (g.tall ? 0.76 : 0.7) * m * 0.5, lz: c.z, fov: Math.max(21, Math.min(62, 2 * Math.atan((g.tall ? 0.76 : 0.7) * m / 2 / out) * 180 / Math.PI))} }
/** the picture of the two of them: the lens and what it looks at stand further towards the one who gives */
const both = (g: Geo, c: FilmCam, d = 0.3): FilmCam => ({...c, x: c.x + g.d.x * d, z: c.z + g.d.z * d, lx: c.lx + g.d.x * d, lz: c.lz + g.d.z * d})

/** the one who gave it, a step nearer, his hand on the boy's own shoulder (a hand held out at a set height lands on a small one's cheek) */
const handOn = (g: Geo, k: number, bend: number, boy: number): FilmActor => { const p = lerp(nearOne(g), add(g.H, g.d, 0.6), ease(k * 2.6)), f = norm({x: g.H.x - p.x, z: g.H.z - p.z})
  return {...p, face: angle(f), pose: {mood: 'laugh', joy: 0.9, bend, look: eyesOf(g), ...(k > 0.18 ? {handR: shoulderOf({...g.H, face: boy}, tallOf(g), p), grip: 0.1} : {})}} }

/* ───────────── the shirt ───────────── */

const SHIRT: Film = {with: 'kiosk', after: null, shots: flow([
  // it is held out to him: he does not move
  {dur: 1.9, glide: true, at: (k, g) => { const T = tallOf(g), to = nearOne(g), f = along(g, -0.6, 0.8), c = add(add(to, g.d, -0.3), g.a, 0.16), y = mix(0.92, 1.06, ease(k * 1.6))
    return {shirtOn: false, thing: {id: 'kit', up: 0, of: 'other'}, cam: both(g, wide(g, mix(3.4, 3.1, ease(k)), 0.12, 1.32, 0.98, 2.7)),
      hero: {...g.H, face: faceTo(g.H, to), pose: {mood: 'surprised', joy: 0.5, look: at3(c, y - 0.1)}},
      other: {...theOther(g, k, {}), ...(k > 0.05 ? {face: angle(f)} : {}), pose: {mood: 'warm', bend: 0.18, look: eyesOf(g), ...fists(c, f, y, 0.15 * T / 1.2)}}} }},
  // from hand to hand, and then it is in front of him, all of it
  {dur: 2.4, glide: true, at: (k, g) => { const T = tallOf(g), to = nearOne(g), f0 = along(g, -0.6, 0.8), f1 = along(g, 0.35, 0.94), C0 = add(add(to, g.d, -0.3), g.a, 0.16), M = add(add(g.H, g.d, 0.3), g.a, 0.12), C1 = add(g.H, f1, 0.27)
    const e1 = ease(k / 0.34), e2 = ease((k - 0.4) / 0.34), c = k < 0.4 ? lerp(C0, M, e1) : lerp(M, C1, e2), f = norm(k < 0.4 ? f0 : lerp(f0, f1, e2)), y = k < 0.4 ? mix(1.06, 0.76 * T, e1) : mix(0.76 * T, 0.8 * T, e2), half = 0.125 * T, his = k > 0.37
    return {shirtOn: false, thing: {id: 'kit', up: 0, of: his ? 'hero' : 'other'}, cam: onHim(g, mix(3, 2.0, ease((k - 0.3) / 0.7)), mix(0.12, 0.05, k), 0.86, mix(2.9, 1.6, ease((k - 0.3) / 0.7)), mix(0.42, 0.1, ease((k - 0.12) / 0.5))),
      hero: {...g.H, face: angle(k < 0.4 ? along(g, 0.8, 0.5) : f1), pose: {mood: k < 0.55 ? 'surprised' : 'laugh', joy: 0.9, look: k < 0.82 ? at3(c, y - 0.12) : at3(to, 1.6), ...(k > 0.12 ? fists(c, f, y, half) : {})}},
      other: {...to, face: his ? faceTo(to, g.H) : angle(f0), pose: {mood: his ? 'proud' : 'warm', joy: 0.6, bend: 0.14, look: eyesOf(g), ...(k < 0.46 ? fists(c, f, y, half) : {})}}} }},
  // arms up: over his head, and down on him
  {dur: 1.9, glide: true, cue: 'click', at: (k, g) => { const T = tallOf(g), f = along(g, 0.35, 0.94), up = ease(k / 0.42), dn = ease((k - 0.42) / 0.42), y = k < 0.42 ? mix(0.8, 1.2, up) : mix(1.2, 0.8, dn), n = k < 0.42 ? mix(0.27, 0.2, up) : mix(0.2, 0.15, dn), on = k > 0.8, off = ease((k - 0.84) / 0.16)
    return {shirtOn: on, thing: on ? null : {id: 'kit', up: 1}, cam: onHim(g, mix(2.0, 1.9, ease(k)), mix(0.05, -0.04, k), 0.84, mix(1.5, 1.62, Math.sin(Math.PI * k)), 0.06), glow: 0.35 * dn,
      hero: {...g.H, face: angle(f), pose: {mood: 'laugh', joy: 0.9, lookDown: mix(0.25, k < 0.42 ? -0.25 : 0.3, ease(k)), ...fists(add(g.H, f, n), f, mix(y, 0.6, off) * T, mix(0.125, 0.1, off) * T)}},
      other: {...nearOne(g), face: faceTo(nearOne(g), g.H), pose: {mood: 'warm', joy: 0.7, bend: 0.14, look: eyesOf(g)}}} }},
  // it is on him: his hand on the badge, down over it, and up again; then his face
  {dur: 3.4, glide: true, cue: 'keep', at: (k, g) => { const T = tallOf(g), f = along(g, 0.35, 0.94), r = {x: -f.z, z: f.x}, to = nearOne(g), a = ease(k / 0.18), b = ease((k - 0.3) / 0.22), c = ease((k - 0.56) / 0.2), y = mix(mix(mix(0.6, 0.665, a), 0.52, b), 0.665, c)
    const hr = add(add(g.H, f, 0.105), r, mix(mix(0.1, 0.045, a), 0.06, b) * (1 - c) + 0.045 * c), hl = add(add(g.H, f, 0.13), r, -0.1)
    return {shirtOn: true, thing: null, cam: onHim(g, mix(1.9, 1.45, ease(k)), mix(-0.04, -0.22, ease(k)), mix(0.84, 0.72, ease(k)), mix(1.5, 0.98, ease(k)), 0.03), glow: mix(0.35, 1, ease(k / 0.5)),
      hero: {...g.H, face: angle(f), pose: {mood: k < 0.5 ? 'warm' : k < 0.72 ? 'proud' : 'laugh', joy: 1, lookDown: k < 0.6 ? mix(0.3, 0.55, a) : mix(0.55, -0.12, c), handR: at3(hr, y * T), handL: k < 0.62 ? at3(hl, mix(0.6, 0.5, a) * T) : null, grip: 0.12}},
      other: {...to, face: faceTo(to, g.H), pose: {mood: 'proud', joy: 0.8, look: eyesOf(g)}}} }},
  // and somebody saw it happen
  {dur: 2.9, glide: true, captionBy: g => g.won?.line ?? null, at: (k, g) => { const T = tallOf(g), to = nearOne(g), f = along(g, 0.75, 0.66), r = {x: -f.z, z: f.x}
    return {shirtOn: true, thing: null, cam: both(g, wide(g, mix(2.4, 3.1, ease(k)), mix(-0.2, 0.1, ease(k)), mix(0.9, 1.3, ease(k)), 0.98, 2.6), mix(0.3, 0.02, ease(k * 2))), glow: mix(1, 0.25, ease(k)),
      hero: {...g.H, face: angle(f), pose: {mood: 'laugh', joy: 1, look: at3(to, 1.62), handR: k < 0.7 ? at3(add(add(g.H, f, 0.105), r, 0.045), 0.665 * T) : null, grip: 0.12}},
      other: handOn(g, k, 0.26, angle(f))} }},
])}

/* ───────────── the scarf ───────────── */

const SCARF: Film = {with: 'dad', after: null, shots: flow([
  {dur: 1.9, glide: true, at: (k, g) => { const to = nearOne(g), c = add(add(to, g.d, -0.32), g.a, 0.1), f = along(g, -0.7, 0.7), y = mix(1.0, 1.14, ease(k * 1.5))
    return {scarf: false, thing: {id: 'scarf', up: 0, of: 'other'}, cam: both(g, wide(g, mix(3.3, 3, ease(k)), 0.12, 1.3, 1.0, 2.7)),
      hero: {...g.H, face: faceTo(g.H, to), pose: {mood: 'surprised', joy: 0.5, look: at3(c, y)}}, other: {...theOther(g, k, {}), ...(k > 0.05 ? {face: angle(f)} : {}), pose: {mood: 'warm', bend: 0.2, look: eyesOf(g), ...fists(c, f, y, 0.26)}}} }},
  // over his head and round his neck: Dad's two hands, close
  {dur: 2.8, glide: true, cue: 'click', at: (k, g) => { const T = tallOf(g), to = add(g.H, g.d, 0.66), f = {x: -g.d.x, z: -g.d.z}, up = ease(k / 0.4), dn = ease((k - 0.4) / 0.3), y = k < 0.4 ? mix(1.0 * T + 0.1, 1.16 * T, up) : mix(1.16 * T, 0.84 * T, dn), c = add(g.H, g.d, k < 0.4 ? mix(0.4, 0.06, up) : mix(0.06, 0.1, dn)), on = k > 0.68, tie = ease((k - 0.68) / 0.32)
    return {scarf: on, thing: on ? null : {id: 'scarf', up: 1, of: 'other'}, cam: onHim(g, mix(2.6, 1.8, ease(k)), mix(0.12, 0.3, ease(k)), 0.9, mix(2.1, 1.36, ease(k)), 0.2), glow: 0.4 * tie,
      hero: {...g.H, face: faceTo(g.H, to), pose: {mood: on ? 'smile' : 'surprised', joy: 0.7, lookDown: mix(-0.3, 0.35, dn)}},
      other: {...lerp(nearOne(g), to, ease(k * 2)), face: faceTo(to, g.H), pose: {mood: 'proud', bend: 0.34, look: eyesOf(g), ...fists(c, f, y, mix(0.24, 0.07, dn))}}} }},
  // both ends of it in his own hands; it smells of the stand
  {dur: 3, glide: true, cue: 'keep', at: (k, g) => { const T = tallOf(g), f = along(g, 0.55, 0.83), up = ease((k - 0.22) / 0.22) * (1 - ease((k - 0.66) / 0.2)), to = nearOne(g)
    return {scarf: true, thing: null, cam: onHim(g, mix(1.8, 1.4, ease(k)), mix(0.3, 0.06, ease(k)), mix(0.9, 0.78, k), mix(1.36, 0.92, ease(k)), 0.04), glow: mix(0.4, 1, ease(k / 0.5)),
      hero: {...g.H, face: angle(f), pose: {mood: k < 0.66 ? 'warm' : 'laugh', joy: 1, lookDown: k < 0.62 ? mix(0.4, 0.3, up) : mix(0.4, -0.25, ease((k - 0.62) / 0.2)), ...fists(add(g.H, f, mix(0.15, 0.13, up)), f, mix(0.66, 0.8, up) * T, 0.05)}},
      other: {...to, face: faceTo(to, g.H), pose: {mood: 'proud', joy: 0.8, look: eyesOf(g)}}} }},
  {dur: 2.7, glide: true, captionBy: g => g.won?.line ?? null, at: (k, g) => { const to = nearOne(g)
    return {scarf: true, thing: null, cam: both(g, wide(g, mix(2.2, 3, ease(k)), mix(0.06, 0.14, k), mix(0.95, 1.3, ease(k)), 1.0, 2.6), mix(0.3, 0.02, ease(k * 2))), glow: mix(1, 0.25, ease(k)),
      hero: {...g.H, face: faceTo(g.H, to), pose: {mood: 'laugh', joy: 1, look: at3(to, 1.62)}}, other: handOn(g, k, 0.26, faceTo(g.H, to))} }},
])}

/* ───────────── a thing he keeps for good: the first stub, the key, the box under the bed ───────────── */

const press: Shot = {dur: 2.6, glide: true, cue: 'keep', at: (k, g) => { const T = tallOf(g), f = along(g, 0.45, 0.89), to = nearOne(g), e = ease(k / 0.4), r = {x: -f.z, z: f.x}, c = add(g.H, f, mix(0.3, 0.17, e))
  return {thing: g.won?.thing ? {id: g.won.thing, up: 1} : null, cam: onHim(g, mix(2.3, 1.7, ease(k)), 0.1, 0.84, mix(1.6, 1.08, ease(k)), 0.06), glow: ease(k / 0.5) * (1 - 0.6 * ease((k - 0.75) / 0.25)),
    hero: {...g.H, face: angle(f), pose: {mood: k < 0.6 ? 'warm' : 'proud', joy: 0.8, lookDown: mix(0.4, k < 0.6 ? 0.5 : 0.05, ease(k)), handR: at3(add(c, r, 0.02), mix(0.62, 0.655, e) * T), handL: at3(add(c, r, -0.09), mix(0.5, 0.62, e) * T), grip: 0.7}},
    other: {...to, face: faceTo(to, g.H), pose: {mood: 'warm', joy: 0.6, look: eyesOf(g)}}} }}
const DEAR: Film = {with: 'dad', after: null, shots: flow([...THING_SHOTS, press])}

/* ───────────── the first packet ───────────── */

/** on the ground ahead of him; from hand to hand as he picks it up and tears it */
const ground = (g: Geo): FilmPoint => at3(g.K, 0.02)
const PACKET: Film = {with: null, after: null, shots: flow([
  // low, over it: something is lying there, and he has seen it
  {dur: 2, glide: true, at: (k, g) => { const T = tallOf(g), p = add(add(g.K, g.d, mix(1.25, 1.02, ease(k))), g.a, 0.36), l = add(g.H, g.d, 0.08)
    return {thing: {id: 'packet', up: 0, at: ground(g)}, cam: {x: p.x, y: mix(0.62, 0.46, ease(k)), z: p.z, lx: l.x, ly: 0.5 * T, lz: l.z, fov: g.tall ? 64 : 50},
      hero: {...g.H, face: faceTo(g.H, g.K), pose: {mood: k > 0.3 ? 'surprised' : 'neutral', joy: 0.6, bend: 0.2 * ease((k - 0.25) * 2), look: ground(g)}}, other: {...g.K, face: 0, pose: {}}} }},
  // down to it, and it is in his hand
  {dur: 2.1, glide: true, cue: 'pickup', at: (k, g) => { const T = tallOf(g), f = along(g, 0.4, 0.92), dn = ease(k / 0.36), up = ease((k - 0.44) / 0.4), hold = at3(add(g.H, f, 0.24), 0.6 * T), P = ground(g), his = k > 0.4
    const hand = k < 0.44 ? {x: mix(hold.x, P.x, dn), y: mix(0.6 * T, 0.07, dn), z: mix(hold.z, P.z, dn)} : {x: mix(P.x, hold.x, up), y: mix(0.07, hold.y, up), z: mix(P.z, hold.z, up)}
    return {thing: {id: 'packet', up: 0, ...(his ? {} : {at: P})}, cam: onHim(g, mix(1.9, 1.75, ease(k)), mix(0.5, 0.18, ease(k)), mix(0.5, 0.8, ease(k)), mix(1.7, 1.24, ease(k)), mix(0.24, 0.08, k)),
      hero: {...g.H, face: k < 0.5 ? faceTo(g.H, g.K) : angle(f), pose: {mood: his ? 'smile' : 'surprised', joy: 0.7, kneel: dn * (1 - up), look: his ? {...hand} : P, handR: hand, grip: his ? 0.7 : 0.2}}, other: {...g.K, face: 0, pose: {}}} }},
  // the top of it, off
  {dur: 1.7, glide: true, cue: 'envelope-tear', at: (k, g) => { const T = tallOf(g), f = along(g, 0.4, 0.92), r = {x: -f.z, z: f.x}, c = add(g.H, f, 0.22), e = ease((k - 0.18) / 0.6), tug = Math.sin(k * 40) * 0.004 * (1 - e)
    return {thing: {id: 'packet', up: e}, cam: onHim(g, mix(1.75, 1.3, ease(k)), mix(0.18, 0.08, k), 0.84, mix(1.24, 0.8, ease(k)), 0.07),
      hero: {...g.H, face: angle(f), pose: {mood: 'surprised', joy: 0.8, lookDown: 0.5, handL: at3(add(c, r, -0.035), 0.6 * T), handR: at3(add(add(c, r, mix(-0.015, 0.13, e)), f, 0.02 * e), 0.6 * T + 0.062 + 0.03 * e + tug), grip: 0.8}}, other: {...g.K, face: 0, pose: {}}} }},
  // and who is in it: up beside his face, the two of them in the middle of the picture
  {dur: 3, glide: true, cue: 'sticker', at: (k, g) => { const T = tallOf(g), f = along(g, 0.4, 0.92), r = {x: -f.z, z: f.x}, c = add(g.H, f, 0.22), e = ease(k / 0.42)
    return {thing: {id: 'packet', up: 1, card: e}, cam: (q => ({...q, x: q.x + r.x * 0.075 * e, z: q.z + r.z * 0.075 * e, lx: q.lx + r.x * 0.075 * e, lz: q.lz + r.z * 0.075 * e}))(onHim(g, mix(1.3, 1.45, ease(k)), mix(0.08, -0.02, ease(k)), 0.86, mix(0.8, 0.96, ease(k)), 0.06)), glow: ease((k - 0.2) / 0.4),
      hero: {...g.H, face: angle(f), pose: {mood: k < 0.4 ? 'surprised' : 'laugh', joy: 1, look: k < 0.8 ? at3(add(add(c, r, 0.12), f, 0.02), mix(0.66, 0.8, e) * T) : null, lookDown: 0, handL: at3(add(c, r, mix(-0.035, -0.09, e)), mix(0.6, 0.57, e) * T), handR: at3(add(add(c, r, mix(0.0, 0.125, e)), f, 0.02 * e), mix(0.63, 0.71, e) * T), grip: 0.6}}, other: {...g.K, face: 0, pose: {}}} }},
])}
export const FIRST_FILMS: Readonly<Record<FirstFilmId, Film>> = {'got-shirt': SHIRT, 'got-scarf': SCARF, 'got-dear': DEAR, 'got-packet': PACKET}

/** a packet lies this far from his feet: where a hand gets to it from one knee */
export const PACKET_AT = 0.6
/**
 * Where it lies: ahead of him, else to a side of him, with room for the lens beside it. Null: nowhere here (a doorway), and then
 * it is found with no film.
 */
export function packetRoom(hero: V, heading: number, stands: (x: number, z: number) => boolean): {at: V; toward: V} | null {
  for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.4, -2.4, Math.PI]) {
    const d = {x: Math.sin(heading + turn), z: Math.cos(heading + turn)}, at = add(hero, d, PACKET_AT)
    if (!stands(at.x, at.z) || !stands(add(hero, d, 1.5).x, add(hero, d, 1.5).z)) continue
    for (const s of [1, -1]) { const a = {x: -d.z * s, z: d.x * s}; if ([0.7, 1.4, 2].every(n => { const p = add(add(hero, d, 0.2), a, n); return stands(p.x, p.z) }) /* the first picture is taken from past the packet: from open ground, and with nothing between (30.12.2026: from behind the kiosk's counter) */ && [0.9, 1.3, 1.65, 2, 2.3].every(n => { const p = add(add(hero, d, n), a, 0.36 * Math.min(1, n / 1.65)); return stands(p.x, p.z) })) return {at, toward: add(hero, a, 10)} }
  }
  return null
}
