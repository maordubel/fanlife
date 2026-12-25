/**
 * THE FIRST TIME — how every life opens (docs/life/direction/first-time-film.md; THE WORKER's scene A1). His father takes
 * him to the ground for the first time. He covers his ears; he takes his hands off them; he claps late, and then in time;
 * he goes up on the shoulders; he does not see the goal and does not understand it; and when everybody goes home he does
 * not want to. He does not fall in love with the game: he falls in love with who his father is in there.
 *
 * All of it is the engine's own ground, people and light at that moment, among the real crowd of the steps. It is cut to
 * the owner's own track, to its bars. Two touches are his (TOUCHES): nothing waits for them and nothing can fail. No
 * date, no score, no name of a side.
 */
import type {Film, FilmActor, FilmCam, FilmPose, FilmPoint, FilmScorePart, Geo, Shot, V} from './film'

/** the track, measured: 164.02 beats a minute, its first beat at 0.076 s, and the drums in from the nineteenth bar */
const BAR = 240 / 164.02, BEAT = BAR / 4, FIRST = 0.0759
/** the lift falls on the drums */
const LIFT = 25.5, SING = LIFT - 7 * BAR, HUSH = LIFT + 4 * BAR, EMPTY = HUSH + 7.1, END = EMPTY + 6.6
export const FIRST_TIME_TRACK = 'steps-to-the-terrace' as const

const ease = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }
const ramp = (a: number, b: number, t: number) => ease((t - a) / (b - a))
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const add = (a: V, b: V, n: number): V => ({x: a.x + b.x * n, z: a.z + b.z * n})
const face = (a: V, b: V) => Math.atan2(b.x - a.x, b.z - a.z)
const pt = (p: V, y: number): FilmPoint => ({x: p.x, y, z: p.z})

/** the child's measures (metres): his eyes, his ears; the seat of his father's shoulders, and his eyes over it */
const EYE = 1.05, EAR = 1.03, UP = 1.09, SEATED = 1.0
/** his father, shoulder to shoulder with him on the same step */
const SIDE = 0.52
/** one step down is a metre on and this much lower */
const RISER = 0.26

/** a lens: `u` metres toward the pitch from him, `r` to his right, at `y` over his own step, looking at such a point */
const lens = (g: Geo, u: number, r: number, y: number, lu: number, lr: number, ly: number, fov: number, near = 0.06): FilmCam => {
  const p = add(add(g.H, g.u, u), g.r, r), l = add(add(g.H, g.u, lu), g.r, lr), Y = g.y ?? 0
  return {x: p.x, y: Y + y, z: p.z, lx: l.x, ly: Y + ly, lz: l.z, fov, near}
}
const at = (g: Geo, u: number, r: number) => add(add(g.H, g.u, u), g.r, r)
const fwd = (g: Geo) => Math.atan2(g.u.x, g.u.z)
const actor = (p: V, f: number, pose: FilmPose, up?: number): FilmActor => ({x: p.x, z: p.z, face: f, pose, up})
/** a palm on an ear: the wrist a little under and behind it (`off` 0 on it, 1 hanging at his chest) */
const ear = (g: Geo, p: V, f: number, right: boolean, off = 0): FilmPoint => {
  const s = right ? -1 : 1, R = {x: Math.cos(f), z: -Math.sin(f)}, F = {x: Math.sin(f), z: Math.cos(f)}
  return pt(add(add(p, R, s * mix(0.13, 0.1, off)), F, mix(0.02, 0.17, off)), mix(EAR - 0.06, 0.72, off))
}
/** both hands meeting in front of his chest: `open` 0 is the clap */
const clap = (p: V, f: number, right: boolean, open: number): FilmPoint => {
  const s = right ? -1 : 1, R = {x: Math.cos(f), z: -Math.sin(f)}, F = {x: Math.sin(f), z: Math.cos(f)}
  return pt(add(add(p, R, s * mix(0.035, 0.17, open)), F, 0.2), 0.8 + open * 0.02)
}
/** up there both his hands are in his father's hair */
const holdOn = (g: Geo, up = 0): FilmPose => ({handR: pt(at(g, 0.0, 0.13), 1.88 + up), handL: pt(at(g, 0.0, -0.13), 1.88 + up), grip: 0.35})
const dadAt = (g: Geo) => at(g, 0, SIDE)
const OLD = 'x-old', LOUD = 'x-loud'
/** the crowd round him, off the picture unless a shot casts them */
export const FIRST_TIME_CAST = [OLD, LOUD] as const

/** the player's two touches: the shot, the word under it, and when each happens by itself (seconds into the shot) */
const EARS = 7, AGAIN = 11
export const TOUCHES: Readonly<Record<number, {word: string; self: readonly number[]}>> = {
  [EARS]: {word: 'hood.film.touch.ears', self: [2.2, 3.4]}, [AGAIN]: {word: 'hood.film.touch.again', self: [2.3]},
}
/** when a touch of a shot happened, in seconds into it: his own if he was sooner, never before the picture has opened */
export function touchedAt(g: Pick<Geo, 'touched'>, shot: number, n: number): number {
  const his = g.touched?.[shot] ?? [], self = TOUCHES[shot]!.self
  let last = 0
  for (let i = 0; i <= n; i++) last = Math.max(last + (i ? 0.45 : 0.5), Math.min(his[i] ?? Infinity, self[i]!))
  return last
}

const shots: Shot[] = [
  // 1 THE PASSAGE: behind them, at his height; his hand in the big one; the light at the end of it
  {dur: 3, lens: 'dolly', cue: 'murmur', roar: 0, air: {smoke: 0.5, shells: 0}, marks: [{at: 0.05, say: 'story.narr.first-time.1'}], at: (k, g) => {
    const T = g.P ?? g.H, m = k * 3 * 0.95, boy = add(add(T, g.u, m), g.r, -0.25), dad = add(boy, g.r, 0.46), f = fwd(g), hand = add(add(boy, g.r, 0.24), g.u, 0.03 + Math.sin(m * 4) * 0.03)
    const c = add(add(boy, g.u, -2.5), g.r, 0.24), l = add(add(boy, g.u, 5), g.r, 0.24)
    return {cam: {x: c.x, y: (g.Py ?? 0) + 0.86, z: c.z, lx: l.x, ly: (g.Py ?? 0) + 1.25, lz: l.z, fov: g.tall ? 58 : 46, near: 0.1},
      hero: actor(boy, f, {speed: 0.95, mood: 'surprised', look: pt(add(boy, g.u, 6), 2.2), handR: pt(hand, 0.72), grip: 0.7}), other: actor(dad, f, {speed: 0.95, mood: 'smile', handL: pt(hand, 0.8), grip: 0.7, look: pt(boy, EYE)})} }},
  // 2 WHAT HE SEES: a wall of backs, and the smoke over them in the light. No pitch: the first sight of it is his father's to give (10)
  {dur: 2, lens: 'close', cue: 'crowd', roar: 0.15, open: true, air: {smoke: 1, shells: 1}, at: (k, g) => ({cam: lens(g, 0, mix(-0.06, 0.06, k), 0.92, 1.2, mix(-0.12, 0.1, k), g.tall ? mix(1.1, 1.42, ease(k)) : mix(1.7, 1.96, ease(k)), g.tall ? 60 : 36),
    hero: actor(at(g, -0.75, 0), fwd(g), {mood: 'surprised'}), other: actor(at(g, -0.75, SIDE), fwd(g), {mood: 'smile'}),
    more: [{...actor(at(g, 0.72, -0.2), fwd(g), {mood: 'neutral', look: pt(at(g, 9, 1.5), 0.4)}), who: LOUD}, {...actor(at(g, 0.67, 0.23), fwd(g), {mood: 'neutral', look: pt(at(g, 9, -2), 0.4)}), who: OLD}]})},
  // 3 HIS FACE: up, and round, and the nose at work on a smell he does not know
  {dur: 2.5, lens: 'close', roar: 0.1, air: {smoke: 0.9, shells: 0.8}, at: (k, g) => { const t = k * 2.5, sniff = Math.max(0, Math.sin(t * 7)) * (t > 0.9 && t < 2 ? 1 : 0)
    return {cam: lens(g, mix(0.86, 0.78, k), 0.1, 1.0, 0, 0.02, EYE - 0.02, g.tall ? 34 : 26), hero: actor(g.H, fwd(g), {mood: t < 0.9 ? 'surprised' : t < 2 ? 'worried' : 'warm', look: pt(at(g, 3, t < 0.9 ? -2.2 : t < 2 ? 0.9 : 1.6), t < 0.9 ? 2.6 : 1.7 + sniff * 0.3)}), other: actor(dadAt(g), fwd(g), {mood: 'smile', look: pt(at(g, 20, 2), 0.5)})} }},
  // 4 THE OLD MAN: the set at his ear, a finger up: wait
  {dur: 2.2, lens: 'close', cue: 'build', roar: 0.2, air: {smoke: 0.8, shells: 0.2}, at: (k, g) => { const o = at(g, 0.05, -1.15), f = fwd(g), fall = ramp(0.68, 0.9, k), R = g.r
    return {cam: lens(g, 0.95, -0.5, 1.0, 0.05, -1.15, 1.5, g.tall ? 40 : 30), hero: actor(g.H, f, {mood: 'surprised', look: pt(o, 1.5)}), other: actor(dadAt(g), f, {mood: 'neutral'}),
      more: [{...actor(o, f, {mood: fall > 0.5 ? 'worried' : 'surprised', look: pt(at(g, 6, 1), mix(1.9, 0.6, fall)), handR: pt(add(add(o, R, 0.14), g.u, 0.03), 1.44), grip: 0.55, hang: 1}), who: OLD}]} }},
  // 5 AND IT ALL COMES DOWN ON HIM: the man behind, the whole of him
  {dur: 2, lens: 'close', cue: 'miss', roar: 0.62, fx: {time: 'slam'}, at: (k, g) => { const m = at(g, -0.95, -0.25), f = fwd(g), up = ramp(0, 0.18, k), shake = Math.sin(k * 60) * 0.012 * (1 - k)
    return {cam: lens(g, 0.7, -0.05 + shake, 0.98 + shake, -0.95, -0.22, 1.62, g.tall ? 52 : 40), hero: actor(at(g, 0, 0.45), f, {mood: 'surprised', look: pt(m, 1.9)}), other: actor(at(g, 0, 1.0), f, {mood: 'surprised', speak: 1}),
      more: [{...actor(m, f, {mood: 'worried', speak: 1, bend: 0.1, look: pt(at(g, 20, 2), 0), handR: pt(add(add(m, g.r, 0.36), g.u, 0.2), mix(1.1, 2.0, up)), handL: pt(add(add(m, g.r, -0.36), g.u, 0.2), mix(1.1, 2.0, up)), grip: 0.2}), who: LOUD}]} }},
  // 6 HIS OWN FATHER: shouting the same; caught at it; and the boy laughs
  {dur: SING - 11.7, lens: 'long', roar: 0.35, air: {smoke: 0.5, shells: 0.25}, at: (k, g) => { const t = k * (SING - 11.7), D = dadAt(g), f = fwd(g), seen = ramp(1.25, 1.5, t), hush = ramp(1.5, 1.72, t), laugh = t > 2.35, turned = f + (g.r.x * Math.cos(f) - g.r.z * Math.sin(f) > 0 ? 1 : -1) * 0.5
    const mouth = pt(add(add(D, g.u, 0.14), g.r, -0.03), mix(1.0, 1.5, hush))
    return {cam: lens(g, 1.45, -0.42, 1.0, 0, 0.3, 1.24, g.tall ? 56 : 42), hero: actor(g.H, turned, {mood: laugh ? 'laugh' : 'surprised', joy: 1, look: pt(D, 1.6), handR: ear(g, g.H, turned, true), handL: ear(g, g.H, turned, false), grip: 0.1}),
      other: actor(D, f, {mood: seen < 0.5 ? 'worried' : laugh ? 'smile' : 'surprised', speak: seen < 0.5 ? 1 : 0, look: seen < 0.5 ? pt(at(g, 20, 1), 0) : pt(g.H, EYE), ...(hush > 0 ? {handL: mouth, grip: 0.25} : {})})} }},
  // 7 HE SINGS: from under him, the chin up, the whole chest
  {dur: 3 * BAR, lens: 'close', roar: 0.5, fx: {say: 'story.narr.first-time.2'}, at: (k, g) => { const D = dadAt(g), e = ease(k)
    return {cam: lens(g, mix(1.0, 0.84, e), mix(0.12, 0.2, e), 1.1, 0, SIDE, 1.6, g.tall ? 36 : 28), hero: actor(g.H, fwd(g), {mood: 'surprised', look: pt(D, 1.6), handR: ear(g, g.H, fwd(g), true), handL: ear(g, g.H, fwd(g), false)}),
      other: actor(D, fwd(g), {mood: 'proud', speak: 0.95, joy: 1, look: pt(at(g, 16, 1.5), 4.2 + Math.sin(k * 3 * BAR / BEAT * Math.PI) * 0.5), handR: pt(at(g, mix(0.05, 0.2, ramp(0.35, 0.5, k)), SIDE + 0.34), mix(0.82, 2.0, ramp(0.35, 0.5, k)) + Math.sin(k * 3 * BAR / BEAT * Math.PI) * 0.05), handL: pt(at(g, 0.05, SIDE - 0.3), 0.82), grip: 0.9})} }},
  // 8 THE LOVE: his hands come off his ears; he listens; he claps, late, late, and then in time. He is not looking at the pitch
  {dur: 4 * BAR, lens: 'close', roar: 0.5, at: (k, g) => { const t = k * 4 * BAR, f = fwd(g), a = touchedAt(g, EARS, 0), b = touchedAt(g, EARS, 1), A = ramp(a, a + 0.35, t), B = ramp(b, b + 0.35, t), from = b + 0.55
    // the claps fall on every other beat; the first two come late
    const beat = 2 * BEAT, i = Math.floor((t - 0.02) / beat), n = i - Math.ceil(from / beat), late = n === 0 ? 0.2 : n === 1 ? 0.12 : 0, ph = t - i * beat - late, on = t > from && n >= 0
    const open = on ? Math.min(1, Math.abs(ph) / 0.2) : 1, hands = ramp(from - 0.3, from + 0.1, t)
    const hand = (right: boolean, off: number): FilmPoint => { const p = ear(g, g.H, f, right, off), q = clap(g.H, f, right, open); return {x: mix(p.x, q.x, hands), y: mix(p.y, q.y, hands), z: mix(p.z, q.z, hands)} }
    return {cam: lens(g, mix(1.08, 0.98, ease(k)), 0.4, EYE + 0.04, 0, 0.02, mix(EYE - 0.04, EYE - 0.13, hands), g.tall ? 38 : 28),
      hero: actor(g.H, f, {mood: t < a ? 'worried' : t < b ? 'surprised' : n >= 2 ? 'laugh' : 'smile', joy: 1, look: t < a ? pt(at(g, 3, -0.5), 0.7) : pt(dadAt(g), 1.62), handR: hand(true, A), handL: hand(false, B), grip: 0.1}),
      other: actor(dadAt(g), f, {mood: 'proud', speak: 0.9, look: pt(at(g, 16, 1), 3.5)})} }},
  // 9 UP: the picture goes up with his face, past belts and scarves and heads, into the light
  {dur: 2 * BAR, lens: 'crane', roar: 0.75, at: (k, g) => { const e = ramp(0.0, 0.62, k), over = Math.sin(Math.PI * ramp(0.2, 0.85, k)) * 0.16, up = mix(0.04, UP, e) + over, D = at(g, 0.02, 0), S = at(g, mix(0.34, -0.09, ramp(0.35, 0.75, k)), 0)
    return {cam: lens(g, mix(1.2, 1.5, e), mix(-0.1, -0.24, e), up + SEATED + 0.04, 0, 0, up + SEATED - mix(0.02, 0.2, e), g.tall ? mix(34, 44, e) : 32), hero: actor(S, fwd(g), {ride: true, ...(e > 0.7 ? holdOn(g, up - UP) : {}), mood: k < 0.5 ? 'surprised' : 'laugh', joy: 1, look: pt(at(g, 12, -2.4), 1.9)}, up),
      other: actor(D, fwd(g), {gesture: 'carryKid', bend: 0.25 * (1 - e), mood: 'laugh', joy: 1})} }},
  // 10 ALL OF IT, for the first time: from behind the two of them, over every head
  {dur: 2 * BAR, lens: 'crane', roar: 0.85, fx: {say: 'story.narr.first-time.3'}, at: (k, g) => ({cam: lens(g, mix(-1.7, -2.35, ease(k)), 0.12, mix(2.2, 2.6, ease(k)), 14, 0, mix(0.6, 0.0, ease(k)), g.tall ? 64 : 54, 0.15),
    hero: actor(at(g, -0.09, 0), fwd(g), {ride: true, gesture: k > 0.3 ? 'cheer' : null, mood: 'laugh', joy: 1}, UP), other: actor(at(g, 0.02, 0), fwd(g), {gesture: 'carryKid', mood: 'laugh'})})},
  // 11 THE GOAL HE DOES NOT SEE: everybody still; then everything at once; he cries; they all laugh; so he laughs
  {dur: EMPTY - HUSH, lens: 'long', roar: 0, marks: [{at: 1.1, cue: 'build', roar: 0.25}, {at: 2.4, cue: 'roar', roar: 1}, {at: 5.0, say: 'story.narr.first-time.dad'}, {at: 5.2, roar: 0.7}], at: (k, g) => { const t = k * (EMPTY - HUSH), f = fwd(g), jump = t > 2.4 ? Math.abs(Math.sin((t - 2.4) * 6)) * 0.05 * Math.max(0, 1 - (t - 2.4) / 2.2) : 0
    return {cam: lens(g, mix(1.95, 1.75, ease(k)), -0.32, 1.95, 0, 0, 1.82, g.tall ? 46 : 36), hero: actor(at(g, -0.09, 0), f, {ride: true, ...holdOn(g, jump), joy: 1, mood: t < 1 ? 'warm' : t < 3.4 ? 'surprised' : t < 5.1 ? 'worried' : 'laugh', look: t < 2.6 ? pt(at(g, 20, t < 1 ? 0 : 5), -1) : t < 5.1 ? pt(at(g, 1.5, -1.5), 1.2) : pt(at(g, 1.2, 0.6), 1.5)}, UP + jump),
      other: actor(at(g, 0.02, 0), f, {gesture: 'carryKid', joy: 1, mood: t < 2.4 ? 'neutral' : 'laugh', speak: t > 2.4 && t < 4 ? 1 : t > 5 && t < 5.8 ? 0.7 : 0, look: pt(at(g, 20, 1), -1)})} }},
  // 12 AGAIN: the steps are empty and his father turns to go; he points back at it
  {dur: END - EMPTY, lens: 'long', clock: 17 * 60 + 40, cue: 'after', roar: 0, empty: true, fx: {say: 'story.narr.first-time.4'}, at: (k, g) => { const t = k * (END - EMPTY), a = touchedAt(g, AGAIN, 0), f = fwd(g), D = dadAt(g), away = f + Math.PI * 0.72, p = ramp(a, a + 0.4, t), back = ramp(a + 0.7, a + 1.3, t), e = ease(k)
    const boyF = f - 0.25 * (1 - back), arm = pt(at(g, mix(0.05, 0.24, p), mix(-0.2, -0.42, p)), mix(0.6, 1.02, p))
    return {cam: lens(g, mix(2.5, 5.2, e), mix(-0.5, -0.9, e), mix(0.75, 1.1, e), 0, 0.24, mix(1.0, 1.25, e), g.tall ? 48 : 38, 0.1),
      hero: actor(g.H, boyF, {mood: t < a ? 'worried' : 'laugh', joy: 1, look: t < a + 0.6 ? (t < a ? pt(at(g, 20, -2), 0) : pt(D, 1.6)) : pt(at(g, 20, 0), 0), ...(p > 0 && back < 0.95 ? {handL: arm, grip: 0.15} : {})}),
      other: actor(D, mix(away, f, back), {mood: t < a ? 'warm' : 'laugh', joy: 1, look: back < 0.5 ? pt(g.H, EYE) : pt(at(g, 20, 0), 0), ...(back > 0.4 ? {handL: pt(at(g, -0.05, 0.13), 0.93), handR: pt(at(g, 0.04, SIDE + 0.32), 0.82)} : {})})} }},
]
export const FIRST_TIME: Film = {with: 'dad', after: null, shots}

/**
 * The music of it, by the second: it comes in with his father's voice, opens a little with each hand that leaves an ear,
 * is whole when he goes up, stops dead before the goal, and comes back far off when he asks for more. `open` 0 is through
 * two small palms, 1 is all of it.
 */
export function firstTimeScore(t: number, touched?: Geo['touched']): FilmScorePart | null {
  const from = FIRST + 18 * BAR - LIFT
  if (t >= SING && t < LIFT + 4 * BAR - 0.03) { const s = t - (SING + 3 * BAR), g = {touched}
    const open = t >= LIFT ? 1 : s < 0 ? 0.42 : ramp(touchedAt(g, EARS, 0), touchedAt(g, EARS, 0) + 0.3, s) * 0.4 + ramp(touchedAt(g, EARS, 1), touchedAt(g, EARS, 1) + 0.3, s) * 0.6
    return {track: FIRST_TIME_TRACK, from, level: t >= LIFT ? 0.72 : 0.5 + open * 0.35, open} }
  const back = EMPTY + 0.9
  if (t >= back) return {track: FIRST_TIME_TRACK, from: FIRST + 50 * BAR - back, level: 0.5, open: 1}
  return null
}
export const FIRST_TIME_STARTS = {sing: SING, lift: LIFT, hush: HUSH, empty: EMPTY, end: END, riser: RISER} as const
