/**
 * LIFE · the acts in the street — STRAIGHT FACE (straight-face). He turned to the window so that nobody would see his face,
 * and at night a window is a mirror. What gives him away comes up by itself, one thing and then two together: the corner
 * of the mouth, a brow, a lid that will not keep still. ONE thumb lies on that part of the reflection and holds it until
 * it passes; gone too early, it comes back stronger. The other one looks at him in waves, in the same glass, and only
 * then does it count. Nobody ends it: found out, it becomes another scene (they both laugh, one looks away, a hand comes
 * down on his shoulder) and the night goes on. On the last question he may let it go himself.
 *
 *   bus     on the other side's bus, songs all round him: a smile when it is their side that lost
 *   awake   turned over: beside a small bed until there is a key in the door. Everything falls, and the thumb pushes UP
 *   bluff   a kiosk that is for sale, and he acts the buyer: the other one raises, and raises
 */
import type {ActCue} from '../acts/acts'
import type {Control} from '../acts/controls'
import {plug} from './plug'
import {capped, clamp, lerp, resultOf, seeded, type Act3dState, type ActCall, type ArenaActor, type ArenaCam, type L3, type Stars, type Touch3} from './types'
import type {FilmShot} from './film'

export const FACE_ID = 'straight-face'
export type FaceWhere = 'bus' | 'awake' | 'bluff'
export type Part = 'mouth' | 'brow' | 'lids'
/** how being found out goes on: the part that gave him away decides it */
type Found = 'laugh' | 'away' | 'hand'
/** how the night ends (the story's word for it) */
export type Way = 'held' | 'told' | Found
type Phase = 'show' | 'play' | 'found' | 'breath' | 'end'
/** one thing that gives him away: what is left of it, and how much of it shows */
type Tell = {p: Part; wait: number; urge: number; up: number; again: number}
/** one question: who asks what, which parts answer by themselves, when the eyes come and how long they stay */
type Beat = {say: string; parts: readonly Part[]; lead: number; look: number; big: boolean}
type Hold = {p: Part; /** where the thumb came down; where what it pushes hangs from by now (awake: it slides back); where it is */ y0: number; from: number; y: number; /** a button or the tap way: a grip that does not slip */ sure: boolean}

export type FaceS = Act3dState & {kind: 'face'; v: FaceWhere; phase: Phase; pt: number; beats: Beat[]; n: number; tells: Tell[]
  /** which side of his face each part gives him away on (1: his left) */ side: Record<Part, number>
  hold: Hold | null; auto: boolean; grip: number; doubt: number; peak: number; seen: Record<Part, number>
  /** every time he was found out, in order; how he ended it */ found: Found[]; way: Way | null
  passed: number; tried: number; slips: number; slipT: number; /** the last one he held to its end, and when */ gone: {p: Part; at: number} | null; touched: boolean; call: ActCall | null}
export type FaceScene = {k: 'face'; v: FaceWhere; phase: Phase; pt: number; eye: {y: number; v: number}; show: Record<Part, number>; side: Record<Part, number>; held: Part | null; grip: number; /** how much of what he holds has passed */ calm: number
  look: number; doubt: number; /** the one moment that is not like the others: the lights go */ dark: number; way: Way | null; last: boolean; /** what has just passed, and how long ago */ gone: Part | null; goneT: number; /** 0 … 1 through the night */ night: number}

/** where his eyes are (metres; the picture brings them there at any age), and how far before them a thumb meets his face */
const EYE_V = 0.13, SKIN_V = EYE_V + 0.018
const eyeY = (v: FaceWhere): number => (v === 'bus' ? 1.6 : 1.22)
export const FACE = {
  /** a thumb this near to what is up has it; on nothing it lies on whatever is under it */
  reach: 0.052, fallS: 9, riseS: 0.95,
  /** what shows of him while they look, over what a face may show, is how fast they are sure */
  free: 0.28, sureS: 0.42, coolS: 0.15, foundS: 3, breathS: 2.5, endS: 2.8,
  /** awake: how far up a lid goes, and how fast it slides back under the thumb (metres on his face) */
  lift: 0.02, slip: 0.0085, let: 0.026,
} as const
const PACE: Readonly<Record<FaceWhere, {beats: number; lead: readonly [number, number]; look: readonly [number, number]; gap: number; passS: number}>> = {
  bus: {beats: 8, lead: [1.15, 0.8], look: [1.6, 2.1], gap: 0.55, passS: 0.85},
  awake: {beats: 7, lead: [1.55, 1.15], look: [1.9, 2.3], gap: 0.95, passS: 1.0},
  bluff: {beats: 6, lead: [1.3, 0.75], look: [2.1, 2.9], gap: 0.8, passS: 1.1},
}
const PARTS: readonly Part[] = ['mouth', 'brow', 'lids']
/** what is asked, besides the first question and the last */
const POOL = 6

/** a part of his face, metres from the middle between his eyes (his left is −u). Awake both lids fall together, the mouth is a yawn and the head nods */
export function partAt(s: Pick<FaceS, 'v' | 'side'>, p: Part): L3 {
  const y = eyeY(s.v)
  if (s.v === 'awake') return {u: 0, y: y + (p === 'mouth' ? -0.07 : p === 'brow' ? 0.056 : 0), v: SKIN_V}
  return {u: -s.side[p] * (p === 'mouth' ? 0.031 : p === 'brow' ? 0.045 : 0.033), y: y + (p === 'mouth' ? -0.062 : p === 'brow' ? 0.016 : 0.002), v: SKIN_V}
}

function beatsOf(v: FaceWhere, seed: number, lv: number): Beat[] {
  const next = seeded(seed * 7 + 3), P = PACE[v], n = P.beats, order = [...PARTS], pool = Array.from({length: POOL}, (_, i) => i + 1), take = <T>(a: T[]): T => a.splice(Math.floor(next() * a.length), 1)[0]!
  // the first three come alone, each part once; then two together, with one breather; the last is asked to his face
  const singles = [take(order), take(order), take(order)], big = n - 4 + Math.floor(next() * 2), rest = 3 + Math.floor(next() * 2)
  return Array.from({length: n}, (_, i): Beat => {
    const last = i === n - 1, k = i / (n - 1), first = i < 3 ? singles[i]! : last || i === big ? 'mouth' : take([...PARTS])
    const others = PARTS.filter(p => p !== first), second = others[Math.floor(next() * 2)]!, two = last || i === big || (i >= 3 - (lv > 1 ? 1 : 0) && i !== rest)
    return {say: last ? 'last' : i === 0 ? 'first' : i === big ? 'big' : String(take(pool)), parts: last && lv > 1 ? [first, ...others] : two ? [first, second] : [first], lead: lerp(P.lead[0], P.lead[1], k) - 0.07 * lv, look: lerp(P.look[0], P.look[1], k) + (last ? 0.4 : 0), big: i === big}
  })
}
export function faceStart(o: {act: FaceS['act']; seed: number; level: number; v?: string}): FaceS {
  const v: FaceWhere = o.v === 'awake' || o.v === 'bluff' ? o.v : 'bus', next = seeded(o.seed * 13 + 5), sd = () => (next() < 0.5 ? 1 : -1), brow = sd()
  // a brow and a lid never on the same side: two that come together are always a thumb apart
  return {act: o.act, kind: 'face', t: 0, done: false, lv: o.level, limit: 90, assist: false, fx: [], seed: o.seed, v, phase: 'show', pt: 0, beats: beatsOf(v, o.seed, o.level), n: 0, tells: [], side: {mouth: sd(), brow, lids: -brow}, hold: null, auto: false, grip: 0, doubt: 0, peak: 0,
    seen: {mouth: 0, brow: 0, lids: 0}, found: [], way: null, passed: 0, tried: 0, slips: 0, slipT: -9, gone: null, touched: false, call: null}
}
const beatOf = (s: FaceS): Beat => s.beats[Math.min(s.n, s.beats.length - 1)]!
export const isLast = (s: FaceS): boolean => s.phase === 'play' && s.n === s.beats.length - 1
const smooth = (k: number): number => { const x = clamp(k); return x * x * (3 - 2 * x) }
/** how much their eyes are on him now, 0 … 1: the head turns first, so it is always seen coming */
export function lookOf(s: FaceS): number { if (s.phase !== 'play') return 0; const b = beatOf(s); return smooth((s.pt - b.lead + 0.5) / 0.5) * (1 - smooth((s.pt - b.lead - b.look) / 0.35)) }
const showing = (s: FaceS, p: Part): number => s.tells.find(x => x.p === p)?.up ?? 0
/** the one that shows the most now, or null */
export const worst = (s: FaceS): Part | null => s.tells.reduce<Tell | null>((a, x) => (x.urge > 0 && x.wait <= 0 && (!a || x.up > a.up) ? x : a), null)?.p ?? null

function go(s: FaceS, phase: Phase): void { s.phase = phase; s.pt = 0; s.hold = null; s.auto = false; s.grip = 0 }
/** the next question: what it does to his face starts at once, the second part a moment after the first */
function ask(s: FaceS): void {
  go(s, 'play'); const b = beatOf(s), spare = s.found[s.found.length - 1] === 'hand' && b.parts.length > 1 && !isLast(s) ? 1 : 0
  s.tells = b.parts.slice(0, b.parts.length - spare).map((p, i) => ({p, wait: 0.12 + i * 0.75, urge: 1, up: 0, again: 0})); s.tried += s.tells.length
}
function over(s: FaceS, way: Way): void { s.way = way; s.tells = []; go(s, 'end') }

export function faceStep(s: FaceS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = [], was = lookOf(s); s.t += dt; s.pt += dt
  if (s.phase === 'show') { if (s.pt > 1.1) { ask(s); ev.push('tick') } return ev }
  if (s.phase === 'found') { s.doubt = Math.max(0.12, s.doubt - dt * 0.5); if (s.pt > FACE.foundS) { if (s.n >= s.beats.length) { over(s, s.found[s.found.length - 1]!); ev.push('door') } else { ask(s); ev.push('tick') } } return ev }
  if (s.phase === 'breath') { s.doubt = Math.max(0, s.doubt - dt * 0.14); if (s.pt > FACE.breathS) { ask(s); ev.push('tick') } return ev }
  if (s.phase === 'end') { if (s.pt > FACE.endS) { s.done = true; ev.push('keep') } return ev }

  const b = beatOf(s), look = lookOf(s), P = PACE[s.v], gone = s.pt > b.lead + b.look
  if (was < 0.5 && look >= 0.5) ev.push(s.v === 'bus' ? 'drum' : s.v === 'awake' ? 'click' : 'stamp')
  // how well the thumb has it: pressed down it is held at once; pushed up it slides back unless he keeps pushing
  if (s.hold) { const h = s.hold; if (h.sure || s.v !== 'awake') s.grip = Math.min(1, s.grip + dt * 9); else { h.from = Math.max(h.from + FACE.slip * dt, h.y - FACE.lift * 1.5); s.grip = clamp((h.y - h.from) / FACE.lift) } } else s.grip = 0
  for (const x of s.tells) {
    if (x.wait > 0) { x.wait -= dt; if (x.wait <= 0) ev.push('tick'); continue }
    const mine = s.hold?.p === x.p ? s.grip : 0
    if (x.urge <= 0) { x.up = Math.max(0, x.up - dt * 5); continue }
    // (three at once are shorter each: one thumb has to get round them)
    if (mine > 0.4) { x.urge -= dt * mine * (s.tells.length > 2 ? 1.5 : 1) / P.passS; x.up += (Math.max(0, 1 - mine * 1.15) - x.up) * Math.min(1, dt * FACE.fallS)
      if (x.urge <= 0) { x.up = Math.min(x.up, 0.2); s.passed++; s.gone = {p: x.p, at: s.t}; ev.push('sticker'); if (s.auto) { s.hold = null; s.auto = false } } }
    // let go too early it comes back faster than it came; once nobody has asked anything for a while it goes by itself
    else { x.up = Math.min(1, x.up + dt * FACE.riseS * (1 + x.again)); if (gone) { x.urge -= dt * 0.9; x.up = Math.min(x.up, Math.max(0, x.urge)) } }
  }
  // only what they see counts, and only over what any face may show
  const kin = s.found.includes('laugh') ? 0.82 : 1; let sum = 0
  for (const x of s.tells) { const k = Math.max(0, x.up - FACE.free) / (1 - FACE.free) * look; s.seen[x.p] += k * dt; sum += k }
  s.doubt = clamp(sum > 0.02 ? s.doubt + sum * FACE.sureS * kin * dt : s.doubt - FACE.coolS * dt); s.peak = Math.max(s.peak, s.doubt)
  if (s.doubt >= 1) { const p = PARTS.reduce((a, q) => (s.seen[q] > s.seen[a] ? q : a)); s.found.push(p === 'mouth' ? 'laugh' : p === 'brow' ? 'away' : 'hand'); s.n++; s.tells = []; s.seen = {mouth: 0, brow: 0, lids: 0}; go(s, 'found'); ev.push(p === 'mouth' ? 'clap' : p === 'brow' ? 'page' : 'reveal'); return ev }
  if (s.pt > b.lead + b.look + P.gap && s.tells.every(x => x.up < 0.12 || x.urge <= 0)) {
    if (b.big && s.tells.every(x => x.urge <= 0)) s.call = {key: 'story.act3d.call.face-held', at: s.t, good: true}
    s.n++; s.tells = []
    if (s.n >= s.beats.length) { over(s, s.found[s.found.length - 1] ?? 'held'); ev.push('door') } else if (s.n === s.beats.length - 1) { go(s, 'breath'); ev.push('page') } else { ask(s); ev.push('tick') }
  }
  return ev
}

/** the part under the thumb: what is up and near before what is only near */
export function partUnder(s: FaceS, at: L3): Part | null {
  const far = (p: Part) => { const q = partAt(s, p); return Math.hypot(q.u - at.u, q.y - at.y) }
  const near = (ps: readonly Part[], r: number) => ps.reduce<{p: Part; d: number} | null>((a, p) => { const d = far(p); return d < r && (!a || d < a.d) ? {p, d} : a }, null)?.p ?? null
  return near(s.tells.filter(x => x.urge > 0 && x.wait <= 0).map(x => x.p), FACE.reach) ?? near(PARTS, FACE.reach)
}
function lay(s: FaceS, p: Part, y: number, sure: boolean): ActCue[] { s.touched = true; s.hold = {p, y0: y, from: y, y, sure}; s.grip = 0; return [showing(s, p) > 0.1 ? 'stamp' : 'tick'] }
/** his hand comes off: what had not passed yet comes back stronger. `meant`: he did it (the system's own release costs nothing) */
function off(s: FaceS, meant: boolean): void {
  const x = s.tells.find(q => q.p === s.hold?.p); s.hold = null; s.auto = false; s.grip = 0
  if (!meant || !x || x.urge <= 0 || x.wait > 0 || s.phase !== 'play') return
  x.again = Math.min(1.6, x.again + 0.8); x.urge = Math.min(1, x.urge + 0.14); s.slips++; s.slipT = s.t
}
/** the last question, and he lets it go himself */
export function letGo(s: FaceS): ActCue[] { if (!isLast(s)) return []; s.touched = true; over(s, 'told'); return ['reveal'] }

export function faceInput(s: FaceS, i: Pick<Touch3, 'k' | 'aim'>): ActCue[] {
  if (s.done || s.phase !== 'play') { if (i.k === 'up') s.hold = null; return [] }
  if (i.k === 'up') { off(s, true); return [] }
  if (!i.aim) return []
  if (i.k === 'down') { const p = partUnder(s, i.aim); return p ? lay(s, p, i.aim.y, false) : [] }
  const h = s.hold; if (!h || h.sure) return []
  h.y = i.aim.y
  // the other way round, on the last question: up at the corner of the mouth (awake: down over the eyes) is letting it out
  if (isLast(s) && (s.v === 'awake' ? h.p === 'lids' && h.y0 - h.y > FACE.let : h.p === 'mouth' && h.y - h.y0 > FACE.let)) return letGo(s)
  // a thumb that slides on to the other one takes that one, and leaves this one to itself
  if (s.v !== 'awake' && !(isLast(s) && h.p === 'mouth')) { const p = partUnder(s, i.aim); if (p && p !== h.p && showing(s, p) > 0.1) { off(s, true); return lay(s, p, i.aim.y, false) } }
  return []
}
/** the tap way: a hand on whatever shows the most, and it stays there until it has passed */
export function faceTap(s: FaceS): ActCue[] {
  if (s.done) return []
  s.assist = true
  if (s.phase !== 'play' || s.auto) return []
  const p = worst(s); if (!p) return []
  s.auto = true; return lay(s, p, 0, true)
}
function facePress(s: FaceS, id: string, on: boolean): ActCue[] {
  if (s.done || s.phase !== 'play') { s.hold = null; return [] }
  if (id === 'let') return on ? letGo(s) : []
  const p = PARTS.find(q => q === id); if (!p) return []
  if (on) { if (s.hold && s.hold.p !== p) off(s, true); return lay(s, p, 0, true) }
  if (s.hold?.p === p) off(s, true)
  return []
}
export const faceStars = (s: FaceS): Stars => capped(s, (!s.touched ? 0 : s.found.length > 1 ? 1 : s.found.length || s.peak > 0.7 ? 2 : 3) as Stars)

/** what he walks out with, by the place and the way it ended */
const AFTER: Readonly<Record<FaceWhere, Readonly<Record<Way, string>>>> = {
  bus: {held: 'friend', told: 'stood', laugh: 'friend', away: 'walked', hand: 'walked'},
  awake: {held: 'awake', told: 'slept', laugh: 'awake', away: 'slept', hand: 'awake'},
  bluff: {held: 'sold', told: 'bought', laugh: 'partners', away: 'bought', hand: 'bought'},
}
/** who looks at him in the glass, and who is on his side */
const WHO: Readonly<Record<FaceWhere, {looks: string; friend: string}>> = {bus: {looks: 'guard:2', friend: 'man:3'}, awake: {looks: 'kid', friend: 'kid'}, bluff: {looks: 'guard:1', friend: 'mate'}}

/* ─── his lens stands where the glass is and looks back at him ─── */
const V = (u: number, y: number, v: number): L3 => ({u, y, v})
function faceCam(s: FaceS, aspect: number): ArenaCam {
  const y = eyeY(s.v), wide = aspect > 0.7, close = s.phase === 'play', k = clamp((s.n + (lookOf(s) > 0.4 ? 0.5 : 0)) / s.beats.length)
  if (!close && s.phase !== 'show') {
    // it steps back to take in whoever is with him now
    const over = s.v === 'bluff' && (s.way ?? s.found[s.found.length - 1]) === 'hand', c = s.phase === 'found' ? -0.13 : s.v === 'bus' ? 0.03 : s.v === 'awake' ? 0.02 : -0.08, d = over ? 1.95 : s.phase === 'found' ? 1.5 : 1.75, up = over ? 0.14 : s.v === 'awake' && s.phase === 'end' ? 0.05 : 0
    return {at: V(c, y + 0.02 + up, EYE_V + d), look: V(c + 0.01, y - 0.05 + up, EYE_V), fov: 31, rate: 2.4}
  }
  // every question brings it a little closer
  const d = wide ? 0.95 - 0.08 * k : 1.0 - 0.14 * k, u = wide ? -0.06 : -0.03
  return {at: V(u, y - 0.02, EYE_V + d), look: V(u, y - 0.02, EYE_V), fov: 31, rate: 5}
}
function faceHero(s: FaceS): ArenaActor {
  const v = s.v, last = s.way ?? s.found[s.found.length - 1], open = s.phase === 'found' || s.phase === 'end', nod = v === 'awake' ? 0.34 * showing(s, 'brow') : 0
  const mood = !open ? 'neutral' : last === 'laugh' ? 'laugh' : last === 'told' ? (v === 'awake' ? 'neutral' : 'laugh') : last === 'held' ? (v === 'bluff' ? 'proud' : 'smile') : last === 'hand' ? 'surprised' : 'worried'
  const down = open && last === 'away' ? 0.32 : open && last === 'told' && v === 'awake' ? 0.42 : nod
  // on the bus a hand on the pole; at the bed and at the counter both hands before him on the wood
  const table = v === 'bus' ? {reachR: V(0.36, 1.42, 0.2), grip: 0.9} : {reachR: V(0.2, 0.83, 0.38), reachL: V(-0.17, 0.83 + (v === 'bluff' && s.phase === 'play' ? 0.006 * Math.abs(Math.sin(s.t * 9)) * s.doubt : 0), 0.38), grip: 0.25}
  return {at: V(0, 0, 0), face: 0, pose: {speed: 0, sit: v !== 'bus', mood, lookDown: down, joy: 0, ...table}}
}
type Extra = ArenaActor & {who: string}
function faceCast(s: FaceS): Extra[] {
  const v = s.v, look = lookOf(s), near = smooth(s.doubt), last = s.way ?? s.found[s.found.length - 1], found = s.phase === 'found', end = s.phase === 'end', open = found || end, q = open ? smooth(s.pt / 0.6) : 0
  const {looks, friend} = WHO[v], dark = darkOf(s), hand = open && last === 'hand', shoulder = V(-0.17, v === 'bus' ? 1.44 : 1.0, 0.0)
  // the one who looks: his head comes round to the glass, and the surer he is the nearer he stands; found out, he is right there, or he turns his back
  const turned = v === 'bus' ? 2.0 : v === 'awake' ? 1.9 : 1.3, seen = !open ? look : last === 'away' ? 0 : 1, u = v === 'awake' ? -0.155 : -0.19, v0 = v === 'bus' ? -0.78 : v === 'awake' ? -0.92 : -1.0, up = hand && v !== 'bus' ? q : 0
  const him: Extra = {who: looks, at: v === 'bus' ? V(u - (open ? 0.1 * q : 0), 0, v0 + 0.14 * near + (open && last !== 'away' ? 0.12 * q : 0)) : V(lerp(u, -0.27, up), 0, lerp(v0, -0.44, up)), face: turned * (1 - seen) + (open && last === 'away' ? 0.7 * q : 0), pose: {speed: up > 0 && up < 1 ? 0.9 : 0, sit: v === 'bluff' && up <= 0, lean: v === 'bluff' && up > 0 ? 0.3 * up : (v === 'bus' ? 0.1 : 0.22) * near * look, joy: 0, lookDown: v === 'awake' && seen < 0.5 ? 0.25 : 0,
    mood: open ? (last === 'laugh' || (last === 'told' && v !== 'awake') ? 'laugh' : last === 'away' ? 'neutral' : last === 'hand' || last === 'held' ? 'warm' : 'neutral') : dark > 0.4 && v === 'bus' ? 'worried' : near > 0.55 ? 'surprised' : look > 0.4 ? 'neutral' : v === 'bus' ? 'laugh' : 'neutral',
    ...(hand && q > 0.7 ? {reachR: shoulder, grip: 0.4} : v === 'bluff' && !open ? {reachR: V(0.06, 0.83, v0 + 0.36)} : {})}}
  const out: Extra[] = [him]
  if (v === 'bus') {
    const sing = dark < 0.4 && !end, beside = s.phase === 'breath' || (end && last !== 'away') ? smooth(s.pt / 0.7) : 0
    // the one beside him, out of the picture until he bends to his ear
    out.push({who: friend, at: V(lerp(0.52, 0.25, beside), 0, lerp(-0.3, -0.42, beside)), face: lerp(0.9, 0.05, beside), pose: {speed: 0, joy: 0, lean: 0.08 * beside, mood: beside > 0.5 ? 'smile' : sing ? 'warm' : 'neutral'}})
    out.push({who: 'guard:0', at: V(0.78, 0, -1.35), face: -0.5, pose: {speed: 0, mood: sing || (end && last === 'told') ? 'laugh' : 'neutral', gesture: end && last === 'told' ? 'cheer' : null}}, {who: 'man:4', at: V(-0.8, 0, -1.5), face: 0.5 + 0.7 * (1 - look), pose: {speed: 0, mood: sing || (end && last === 'told') ? 'laugh' : 'neutral', gesture: sing && Math.floor(s.t / 3) % 2 ? 'wave' : null}})
  }
  // there is a key in the door on the last question, and then he stands in the light of it; he walks in only as the lens steps back (nearer, his head is out of the picture)
  if (v === 'awake' && (end || isLast(s))) { const k = end ? smooth((s.pt - 2.6) / 2.8) : 0; out.push({who: 'dad', at: V(lerp(end ? 0.5 : 0.78, 0.34, k), 0, lerp(-4.0, -1.55, k)), face: 0.15, pose: {speed: k > 0.02 && k < 0.97 ? 1.6 : 0, mood: 'warm', lookDown: 0.18 * k}}) }
  if (v === 'bluff') out.push({who: friend, at: V(0.74, 0, -0.12), face: lerp(0.5, -0.2, near), pose: {speed: 0, sit: true, joy: 0, mood: near > 0.5 ? 'worried' : open && (last === 'told' || last === 'laugh') ? 'laugh' : 'neutral', lookDown: 0.1}}, {who: 'guard:0', at: V(-0.95, 0, -1.55), face: 0.35 + 0.5 * Math.sin(s.t * 0.35), pose: {speed: 0, mood: 'neutral', lookDown: 0.15}})
  return out
}
/** the moment that is not like the others: the bus holds its breath for last night’s goal, the night lamp goes, the bulb over the counter dips */
function darkOf(s: FaceS): number { if (s.phase !== 'play' || !beatOf(s).big) return 0; const b = beatOf(s); return smooth(s.pt / 0.5) * (1 - smooth((s.pt - b.lead - b.look) / 0.6)) }

function faceSay(s: FaceS): {key: string; who: string} | null {
  const {looks, friend} = WHO[s.v], K = `story.act3d.face.say.${s.v}.`
  if (s.phase === 'show') return null
  if (s.phase === 'play') { const b = beatOf(s); return s.pt < b.lead + b.look ? {key: K + b.say, who: s.v === 'bus' && b.big ? 'man:4' : looks} : null }
  if (s.phase === 'breath') return {key: K + 'breath', who: friend}
  if (s.phase === 'found') return s.pt > 0.35 ? {key: K + s.found[s.found.length - 1]!, who: looks} : null
  return s.pt > 0.5 ? (s.way === 'held' ? {key: K + 'held', who: s.v === 'awake' ? 'dad' : s.v === 'bus' ? friend : looks} : s.way === 'told' ? {key: K + 'told', who: s.v === 'awake' ? 'dad' : 'hero'} : null) : null
}

/* ─── its film ─── */
const shot = (s: number, a: [L3, L3, number], b: [L3, L3, number], cue?: FilmShot['cue'], stay?: true): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {}), ...(stay ? {stay} : {})})
function faceEntry(s: FaceS): FilmShot[] {
  const y = eyeY(s.v)
  // first the room he is in, over everybody's shoulders, and his back; then from the dark side of the glass, his face
  const glass = (c: FilmShot['cue']) => shot(2, [V(0.62, y - 0.04, 2.3), V(-0.02, y - 0.06, 0.1), 32], [V(0.12, y - 0.02, 1.75), V(-0.05, y - 0.05, 0.1), 30], c, true)
  if (s.v === 'awake') return [shot(2.4, [V(1.6, 1.5, -2.6), V(-0.1, 0.95, -0.22), 50], [V(1.3, 1.42, -2.2), V(-0.06, 1.0, -0.16), 47], 'tick'), glass('heart')]
  if (s.v === 'bluff') return [shot(2, [V(1.6, 1.6, -2.3), V(-0.1, 1.0, -0.25), 50], [V(1.2, 1.48, -2.0), V(-0.06, 1.05, -0.16), 47], 'coins'), glass('door')]
  return [shot(2, [V(-1.95, 1.86, -1.0), V(0.05, 1.42, -0.2), 54], [V(-1.45, 1.78, -0.85), V(0, 1.5, -0.02), 48], 'crowd-swell'), glass('bus')]
}
function faceExit(s: FaceS, _hero: L3, good: boolean): FilmShot[] {
  const y = eyeY(s.v)
  // the window goes away with him in it, somebody beside him; or from inside, his back and a dark pane
  // (a price is named to somebody: the two of them from the first moment)
  if (good && s.v === 'bluff') return [shot(8, [V(-0.4, y + 0.18, 3.5), V(-0.02, y + 0.06, 0), 34], [V(-0.55, y + 0.25, 4.1), V(-0.02, y + 0.1, 0), 34])]
  return good ? [shot(3, [V(0.05, y, 1.8), V(-0.03, y - 0.05, 0), 32], [V(-0.05, y + 0.01, 1.95), V(-0.03, y - 0.05, 0), 32]), shot(6, [V(-0.05, y + 0.01, 1.95), V(-0.03, y - 0.05, 0), 32], s.v === 'bus' ? [V(-1.5, y - 0.1, 4.3), V(0.3, y - 0.15, 0), 36] : [V(-0.55, y + 0.25, 4.1), V(-0.02, y + 0.1, 0), 34])]
    : [s.v === 'bluff' ? shot(8, [V(1.0, y + 0.12, -1.75), V(0, y - 0.12, 0.2), 40], [V(1.5, y + 0.3, -2.35), V(0, y - 0.2, 0.3), 44]) : s.v === 'awake' ? shot(8, [V(-1.3, y + 0.22, -1.5), V(0, y - 0.12, 0.2), 42], [V(-1.9, y + 0.4, -2.3), V(0.05, y - 0.2, 0.1), 46]) : shot(8, [V(-1.35, y + 0.16, -0.8), V(0, y - 0.1, 0.2), 42], [V(-1.95, y + 0.26, -1.0), V(0.05, y - 0.15, 0), 50])]
}

const ctl = (id: string, keys: readonly string[], hold = true): Control => ({id, label: `story.act3d.face.ctl.${id}`, hold, keys})
/** what the coach line says of the part that is up, until he has done it three times */
const TEACH = 3

export const FACE_PLUG = plug<FaceS>({
  id: FACE_ID, kind: 'face', home: 'street', family: 'find',
  controls: [ctl('mouth', ['ArrowDown', 's']), ctl('brow', ['ArrowUp', 'w']), ctl('lids', [' ', 'Enter']), ctl('let', ['l'], false)],
  shows: (s, id) => id !== 'let' || isLast(s), press: facePress, value: (s, id) => (s.hold?.p === id ? s.grip : null), cancel: s => off(s, false),
  cue: (s, L) => {
    const up = s.v === 'awake' ? 'up-' : ''
    if (s.phase !== 'play') return {line: ''}
    if (isLast(s)) return {line: L(`face-${up}last`), hot: true}
    if (s.slips > 0 && s.t - s.slipT < 1.6 && s.slips < 4) return {line: L('face-keep'), hot: true}
    const p = worst(s)
    return p && !s.hold && s.passed < TEACH && showing(s, p) > 0.15 ? {line: L(`face-${up}${p}`), hot: true} : {line: ''}
  },
  calm: true, stat: s => ({key: 'story.act3d.stat.face', vars: {n: String(s.passed), of: String(s.tried)}}), entry: faceEntry, exit: faceExit, track: 'maps-of-copper-and-clay',
  // the bus sings until somebody calls for quiet, and holds its breath on the last question; the two rooms are quiet rooms
  air: (s, ph) => ({name: 'crowd-real-murmur', level: s.v !== 'bus' ? 0.015 : ph === 'result' ? 0.2 : s.phase === 'end' && s.way === 'told' ? 0.4 : isLast(s) || darkOf(s) > 0.4 ? 0.04 : 0.3}),
  demo: 0.8, mouth: who => (who === 'kid' ? 1.12 : who === 'guard:1' || who === 'mate' ? 1.42 : 1.86),
  guide: ['Hold it', 'Your thumb on whatever gives you away', 'It comes up by itself: a lip, a brow, a lid. Lay your thumb on it in the glass and hold until it passes. It only counts while they look. If they see it, the ride turns.'],
  words: {
    'story.act.straight-face.title': 'Straight face', 'story.act.straight-face.title.awake': 'Eyes open', 'story.act.straight-face.title.bluff': 'What is it worth',
    'story.act.straight-face.cut.1': 'Everyone sings. For them', 'story.act.straight-face.cut.2': 'Dark glass is a mirror',
    'story.act.straight-face.cut.1.awake': 'You said you would wait up', 'story.act.straight-face.cut.2.awake': 'The glass sees you nod off',
    'story.act.straight-face.cut.1.bluff': 'One kiosk, and three want it', 'story.act.straight-face.cut.2.bluff': 'You only act like a buyer',
    'story.act.straight-face.verb.awake': 'Stay up', 'story.act.straight-face.touch.awake': 'Your thumb on whatever falls, and push it up',
    'story.act.straight-face.detail.awake': 'Lids, a yawn, a nodding head. Lay a thumb on it in the glass and keep pushing up. It only counts when the little one looks. Fall asleep, and the night goes another way.',
    'story.act.straight-face.detail.bluff': 'The more is offered, the more your face wants to talk. Lay your thumb on it in the dark window and hold until it passes. It only counts while the other one is looking.',
    'story.act.straight-face.story.held': 'You got off with them, and nobody knew. Except for one, and he is your friend now.',
    'story.act.straight-face.story.told': 'You said it out loud. It went quiet, then somebody laughed, and then the whole bus.',
    'story.act.straight-face.story.laugh': 'You both burst out laughing. He never told the others why.',
    'story.act.straight-face.story.away': 'He saw, and he turned his head. You got off one stop early, on your own.',
    'story.act.straight-face.story.hand': 'A hand on the shoulder. “This is your stop, isn’t it?” It was a long walk to work.',
    'story.act.straight-face.story.held.awake': 'The key turned at first light. You were the one who said “shh, they’re asleep.”',
    'story.act.straight-face.story.told.awake': 'You let your eyes close at last. In the morning there was a blanket on you.',
    'story.act.straight-face.story.laugh.awake': 'You both got the giggles at four in the morning, and after that nobody was tired.',
    'story.act.straight-face.story.away.awake': 'The little one stopped asking. You both woke up when it was already day.',
    'story.act.straight-face.story.hand.awake': 'A small hand on your shoulder kept you up. You never told who watched over who.',
    'story.act.straight-face.story.held.bluff': 'He paid more than it is worth, thanks to your face. Behind the counter somebody is still quiet.',
    'story.act.straight-face.story.told.bluff': 'You smiled and said “I’ll take it.” That was not the plan. Now you have a kiosk.',
    'story.act.straight-face.story.laugh.bluff': 'He laughed first. By midnight you were half and half, over one glass of tea.',
    'story.act.straight-face.story.away.bluff': 'He put on his coat and left. Your price stayed on the table, and so did the key.',
    'story.act.straight-face.story.hand.bluff': '“Then it’s yours,” he said, and patted your shoulder. You really bought a kiosk.',
    'story.act3d.do.straight-face': 'Don’t let your face show it', 'story.act3d.do.straight-face.bus': 'Don’t let your face show it', 'story.act3d.do.straight-face.awake': 'Stay awake until the door', 'story.act3d.do.straight-face.bluff': 'Let your face give no price',
    'story.act3d.how.face': 'Thumb on it. Hold until it passes.', 'story.act3d.how.face.awake': 'Thumb on it. Push up, keep pushing.', 'story.act3d.tap.face': 'Hold what shows', 'story.act3d.stat.face': 'You held {n} of {of}', 'story.act3d.score.face': 'held',
    'story.act3d.face.goal.show': 'They’re all behind you', 'story.act3d.face.goal.show-awake': 'It’s a long time till light', 'story.act3d.face.goal.show-bluff': 'He is about to offer',
    'story.act3d.face.goal.play': 'Hold what gives you away', 'story.act3d.face.goal.play-awake': 'Push up whatever falls', 'story.act3d.face.goal.play-bluff': 'Your face wants to talk',
    'story.act3d.face.goal.breath': 'Breathe. One more', 'story.act3d.face.goal.last': 'Hold it, or let it out', 'story.act3d.face.goal.last-awake': 'Hold on, or let them close',
    'story.act3d.face.goal.laugh': 'You both crack up', 'story.act3d.face.goal.away': 'He saw. He looks away', 'story.act3d.face.goal.hand': 'He knows. A hand on you', 'story.act3d.face.goal.end': 'And that was that',
    'story.act3d.face.hint': 'Thumb on it, hold until it passes', 'story.act3d.face.hint-awake': 'Thumb on it, and keep pushing up',
    'story.act.cue.face-mouth': 'The corner of the mouth: hold it down', 'story.act.cue.face-brow': 'The brow: hold it down', 'story.act.cue.face-lids': 'The eye is twitching: hold it still', 'story.act.cue.face-keep': 'Too early. Hold until it passes', 'story.act.cue.face-last': 'Hold it. Or push the smile up and tell them',
    'story.act.cue.face-up-mouth': 'A yawn: push it up', 'story.act.cue.face-up-brow': 'The head drops: push it up', 'story.act.cue.face-up-lids': 'Push your eyes open', 'story.act.cue.face-up-last': 'Push up. Or pull down and let them close',
    'story.act3d.face.ctl.mouth': 'Mouth', 'story.act3d.face.ctl.brow': 'Brow', 'story.act3d.face.ctl.lids': 'Eyes', 'story.act3d.face.ctl.let': 'Let it out', 'story.act3d.call.face-held': 'Not a muscle',
    'story.act3d.face.say.bus.first': '“You’re new here. Where from?”', 'story.act3d.face.say.bus.1': '“Why aren’t you singing?”', 'story.act3d.face.say.bus.2': '“Which street, exactly?”', 'story.act3d.face.say.bus.3': '“I know you from somewhere.”', 'story.act3d.face.say.bus.4': '“Who did you come with?”', 'story.act3d.face.say.bus.5': '“Start us a song. Go on.”', 'story.act3d.face.say.bus.6': '“What’s so funny out there?”',
    'story.act3d.face.say.bus.big': '“Quiet! It’s last night’s goal again.”', 'story.act3d.face.say.bus.last': '“Look at me. Whose are you?”', 'story.act3d.face.say.bus.breath': '“Me neither. Keep singing.”',
    'story.act3d.face.say.bus.laugh': '“You’re not one of us, are you?”', 'story.act3d.face.say.bus.away': '“I didn’t see a thing.”', 'story.act3d.face.say.bus.hand': '“Easy. Everybody has a home.”', 'story.act3d.face.say.bus.held': '“Next time we sit together.”', 'story.act3d.face.say.bus.told': '“Yours? No. The other ones.”',
    'story.act3d.face.say.awake.first': '“Are you awake?”', 'story.act3d.face.say.awake.1': '“Did you hear that?”', 'story.act3d.face.say.awake.2': '“What time is it now?”', 'story.act3d.face.say.awake.3': '“Is that them?”', 'story.act3d.face.say.awake.4': '“Tell me about the match.”', 'story.act3d.face.say.awake.5': '“Your eyes were closed.”', 'story.act3d.face.say.awake.6': '“Are they still far?”',
    'story.act3d.face.say.awake.big': '“The lamp went out!”', 'story.act3d.face.say.awake.last': '“The door! Are you awake?”', 'story.act3d.face.say.awake.breath': '“It’s getting light.”',
    'story.act3d.face.say.awake.laugh': '“You snored! Sitting up!”', 'story.act3d.face.say.awake.away': '“Fine. I’ll watch the door.”', 'story.act3d.face.say.awake.hand': '“Hey. You promised.”', 'story.act3d.face.say.awake.held': '“You waited up? All night?”', 'story.act3d.face.say.awake.told': '“Shh. Let them sleep.”',
    'story.act3d.face.say.bluff.first': '“So you want it too.”', 'story.act3d.face.say.bluff.1': '“Fine. A bit more, then.”', 'story.act3d.face.say.bluff.2': '“And if I pay tonight?”', 'story.act3d.face.say.bluff.3': '“The roof leaks, you know.”', 'story.act3d.face.say.bluff.4': '“You’re in a hurry. I can see.”', 'story.act3d.face.say.bluff.5': '“Who sells papers these days?”', 'story.act3d.face.say.bluff.6': '“More. And that’s a lot.”',
    'story.act3d.face.say.bluff.big': '“Double. Cash. Now.”', 'story.act3d.face.say.bluff.last': '“Last word. Look at me.”', 'story.act3d.face.say.bluff.breath': '“Breathe. He’s sweating too.”',
    'story.act3d.face.say.bluff.laugh': '“You don’t have a penny!”', 'story.act3d.face.say.bluff.away': '“I need some air.”', 'story.act3d.face.say.bluff.hand': '“You want it more than I do.”', 'story.act3d.face.say.bluff.held': '“You win. I’ll pay it.”', 'story.act3d.face.say.bluff.told': '“You know what? I’ll take it.”',
  },
  def: {
    kind: 'face', start: faceStart, step: faceStep, input: faceInput, tap: faceTap, stars: faceStars,
    result: s => { const way = s.way ?? 'held'; return resultOf(faceStars(s), {'script:straight-face:end': way, 'script:straight-face:where': s.v, 'script:straight-face:after': AFTER[s.v][way], 'script:straight-face:found': s.found.length}) },
    words: s => { const tail = (k: string) => k + (s.v === 'bus' ? '' : `-${s.v}`), last = s.found[s.found.length - 1]
      return {goal: 'story.act3d.face.goal.' + (s.phase === 'found' && last ? last : s.phase === 'play' ? (isLast(s) ? (s.v === 'awake' ? 'last-awake' : 'last') : tail('play')) : s.phase === 'show' ? tail('show') : s.phase), hint: `story.act3d.face.hint${s.v === 'awake' ? '-awake' : ''}`} },
    say: faceSay, meter: s => clamp((s.n + (s.phase === 'play' ? clamp(s.pt / (beatOf(s).lead + beatOf(s).look)) : 0)) / s.beats.length), plane: () => ({n: V(0, 0, 1), d: SKIN_V}),
    scene: s => ({k: 'face', v: s.v, phase: s.phase, pt: s.pt, eye: {y: eyeY(s.v), v: EYE_V}, show: {mouth: showing(s, 'mouth'), brow: showing(s, 'brow'), lids: showing(s, 'lids')}, side: s.side, held: s.hold?.p ?? null, grip: s.grip, calm: s.hold ? 1 - clamp(s.tells.find(x => x.p === s.hold?.p)?.urge ?? 1) : 0,
      look: lookOf(s), doubt: s.doubt, dark: darkOf(s), way: s.way ?? s.found[s.found.length - 1] ?? null, last: isLast(s), gone: s.gone?.p ?? null, goneT: s.gone ? s.t - s.gone.at : 9, night: clamp((s.n + (s.phase === 'end' ? 1 : 0)) / s.beats.length)}),
    hero: faceHero, cast: faceCast, cam: faceCam,
    // the hour is the light on his face: street lamps going by, the last blue turning to morning, one bulb
    clock: s => (s.v === 'awake' ? Math.round(lerp(4 * 60 + 58, 6 * 60 + 20, smooth((s.n + (s.phase === 'end' ? 1 : 0)) / s.beats.length))) : s.v === 'bluff' ? 19 * 60 : /* the first bus, on his first morning at work: still dark enough for the glass to be a mirror */ 5 * 60 + 20), score: s => s.passed,
  },
})
