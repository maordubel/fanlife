/**
 * LIFE · CINE — the frame at second t (pure, seekable). Everything the picture needs is read here: which shot, the
 * camera (its keys eased along the shot, a Catmull–Rom path through them, a hand and an impact on top; nothing snaps
 * inside a shot and the lens never stops dead), every actor's place, facing and gesture, the match at its own clock,
 * the crowd's mood, the line on the glass and the sound cues. A test can ask any second of any film.
 */
import {floorAt, floorEven, SPOT, type V3} from './place'
import {ballAt, matchAt, type MatchFrame, type MatchScript} from './match'
import type {Act, ActorId, Aim, CineFilm, CrowdMood, Gest, Mood, Shot, Target} from './types'

/** a boy riding on his father's shoulders: his seat is this high over the father's feet (a 1.78 m man) */
export const RIDE_Y = 0.98
/** a boy thrown up at a goal, held over the father's head; and held against his chest in the hug */
/** a rider's seat over his own root (his feet hang below it) */
export const SEAT = 0.55
export const LIFT_Y = 1.25, HUG_Y = 0.42
const ease = (k: number) => k * k * (3 - 2 * k)
/** the camera's own ease: a smoothstep that never quite stops (a third of it linear): it keeps drifting through the hold */
export const camEase = (k: number) => 0.7 * ease(k) + 0.3 * k
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export type ActorNow = {id: ActorId; x: number; y: number; z: number; /** the height a lens follows (the floor without its steps) */ ey: number; face: number; gest: Gest; mood: Mood; speed: number; eyes: V3 | null; /** on whose shoulders / in whose arms (the picture keeps him there) */ on: ActorId | null}
export type CamNow = {eye: V3; look: V3; fov: number}
export type Frame = {shot: number; k: number; /** seconds into the shot */ s: number; cut: boolean; cam: CamNow; actors: ActorNow[]; match: MatchFrame | null; matchT: number | null
  crowd: {ours: CrowdMood; theirs: CrowdMood; /** seconds since our mood changed */ since: number}; line: string | null; card: boolean; light: 'dusk' | 'night'}

export function shotAt(f: CineFilm, t: number): {i: number; s: number} {
  let acc = 0
  for (let i = 0; i < f.shots.length; i++) { const d = f.shots[i]!.dur; if (t < acc + d || i === f.shots.length - 1) return {i, s: clamp(t - acc, 0, d)}; acc += d }
  return {i: 0, s: 0}
}
export const shotStart = (f: CineFilm, i: number): number => f.shots.slice(0, i).reduce((a, s) => a + s.dur, 0)

/** an eased walk along the path keys ([at, x, z]); between two keys he moves, outside them he stands */
function pathAt(a: Act, k: number): [number, number] {
  const P = a.path
  if (k <= P[0]![0]) return [P[0]![1], P[0]![2]]
  for (let i = 0; i < P.length - 1; i++) { const A = P[i]!, B = P[i + 1]!; if (k <= B[0]) { const u = (k - A[0]) / Math.max(1e-6, B[0] - A[0]), e = 0.35 * ease(u) + 0.65 * u; return [A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e] } }
  const L = P[P.length - 1]!; return [L[1], L[2]]
}
function gestAt(a: Act, k: number): [Gest, Mood] { let g: Gest = 'still', m: Mood = 'neutral'; for (const x of a.g) if (k >= x[0]) { g = x[1]; m = x[2] ?? m } return [g, m] }

/** where every actor of the shot is at k (0..1), the match frame for the targets */
export function actorsAt(shot: Shot, k: number, m: MatchFrame | null): ActorNow[] {
  const out: ActorNow[] = [], dur = shot.dur
  const ids = Object.keys(shot.acts) as ActorId[]
  // the carriers first: a rider's place is read off the carrier
  ids.sort((a, b) => Number(isRider(shot.acts[a]!, k)) - Number(isRider(shot.acts[b]!, k)))
  for (const id of ids) {
    const a = shot.acts[id]!, [gest, mood] = gestAt(a, k), [x, z] = pathAt(a, k), [px, pz] = pathAt(a, Math.max(0, k - 0.1 / dur))
    const speed = k > 0.1 / dur ? Math.hypot(x - px, z - pz) / 0.1 : 0
    let face = typeof a.face === 'number' ? a.face : a.face ? (() => { const p = point({of: a.face}, out, m); return Math.atan2(p[0] - x, p[2] - z) })() : speed > 0.2 ? Math.atan2(x - px, z - pz) : 0
    let X = x, Y = floorAt(x, z), Z = z, on: ActorId | null = null
    if (isRider(a, k)) {
      const dad = out.find(o => o.id === 'dad')
      if (dad) {
        const fx = Math.sin(dad.face), fz = Math.cos(dad.face)
        on = 'dad'; face = dad.face
        if (gest === 'lifted') { X = dad.x + fx * 0.2; Z = dad.z + fz * 0.2; Y = dad.y + LIFT_Y }
        else if (gest === 'hugged') { X = dad.x + fx * 0.3; Z = dad.z + fz * 0.3; Y = dad.y + HUG_Y; face = dad.face + Math.PI }
        else { X = dad.x - fx * 0.05; Z = dad.z - fz * 0.05; Y = dad.y + RIDE_Y }
      }
    }
    const eyes = a.eyes ? point({of: a.eyes}, out, m) : null
    const dad = on ? out.find(o => o.id === on) : null
    out.push({id, x: X, y: Y, ey: dad ? dad.ey + (Y - dad.y) : floorEven(x, z), z: Z, face, gest, mood, speed: on ? 0 : speed, eyes, on})
  }
  return out
}
/** a boy who is up on his father: riding, thrown up, held in the hug (and every gesture in between while he is up there) */
const UP: ReadonlySet<Gest> = new Set(['ride', 'lifted', 'hugged'])
function isRider(a: Act, k: number): boolean { return a.g.some(x => UP.has(x[1])) && (UP.has(gestAt(a, k)[0]) || a.g.some(x => x[1] === 'ride')) }

/** a named point of the world at this moment */
export function point(aim: Aim, actors: readonly ActorNow[], m: MatchFrame | null): V3 {
  const d = aim.d ?? [0, 0, 0], o = aim.of as Target
  let b: V3
  if (Array.isArray(o)) b = o as V3
  else if (o === 'ball') b = m ? [m.ball.x, m.ball.y, m.ball.z] : SPOT.centre
  else if (o === 'scorer') { const s = m?.players.find(p => p.pose === 'arms') ?? null; b = s ? [s.x, 0, s.z] : SPOT.goal }
  else if ((o as string) in SPOT) b = SPOT[o as keyof typeof SPOT]
  // (a boy up on the shoulders is aimed at by his seat: his root is where his feet hang)
  else { const a = actors.find(x => x.id === o); b = a ? [a.x, a.ey + (a.on ? SEAT : 0), a.z] : SPOT.stand }
  return [b[0] + d[0], b[1] + d[1], b[2] + d[2]]
}

const cr = (p0: number, p1: number, p2: number, p3: number, u: number) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u)
function along(pts: V3[], ats: number[], k: number): V3 {
  if (pts.length === 1) return pts[0]!
  let i = 0; while (i < ats.length - 2 && k > ats[i + 1]!) i++
  const u = clamp((k - ats[i]!) / Math.max(1e-6, ats[i + 1]! - ats[i]!), 0, 1)
  const p0 = pts[Math.max(0, i - 1)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(pts.length - 1, i + 2)]!
  return [cr(p0[0], p1[0], p2[0], p3[0], u), cr(p0[1], p1[1], p2[1], p3[1], u), cr(p0[2], p1[2], p2[2], p3[2], u)]
}
/** a hand-held camera's breath and an impact's shake (deterministic: the same second, the same wobble) */
export function wobble(s: number, hand: number, shake: {at: number; k: number} | undefined): V3 {
  const h = 0.02 + hand * 0.06, n = (f: number, p: number) => Math.sin(s * f + p) * 0.6 + Math.sin(s * f * 2.31 + p * 1.7) * 0.4
  let x = n(0.9, 1) * h, y = n(1.1, 2) * h * 0.7, z = n(0.7, 3) * h
  if (shake && s >= shake.at) { const e = Math.exp(-(s - shake.at) * 3.2) * shake.k * 0.12; x += Math.sin((s - shake.at) * 41) * e; y += Math.sin((s - shake.at) * 37 + 1) * e }
  return [x, y, z]
}

export function camAt(shot: Shot, k: number, s: number, actors: readonly ActorNow[], m: MatchFrame | null): CamNow {
  const K = shot.cam, e = camEase(k), ats = K.map(c => c.at)
  const eye: [number, number, number] = [...along(K.map(c => point(c.eye, actors, m)), ats, e)], look = along(K.map(c => point(c.look, actors, m)), ats, e)
  let fov = K[0]!.fov; for (let i = 0; i < K.length - 1; i++) if (e >= K[i]!.at) { const u = clamp((e - K[i]!.at) / Math.max(1e-6, K[i + 1]!.at - K[i]!.at), 0, 1); fov = K[i]!.fov + (K[i + 1]!.fov - K[i]!.fov) * u }
  if (K.length === 1) fov = K[0]!.fov
  const w = wobble(s, shot.hand ?? 0, shot.shake)
  // a lens is never inside a step of the terrace or under a floor
  eye[1] = Math.max(eye[1], floorAt(eye[0], eye[2]) + 0.45)
  return {eye: [eye[0] + w[0], eye[1] + w[1], eye[2] + w[2]], look: [look[0] + w[0] * 0.5, look[1] + w[1] * 0.5, look[2]], fov}
}

export function smoothBall(ms: MatchScript, mt: number): {x: number; y: number; z: number} {
  // a triangle window of a second and a half either side: the lens leans into a pass and out of it, never at the touch
  let x = 0, y = 0, z = 0, W = 0; const n = 31, half = 1.5
  for (let i = 0; i < n; i++) { const u = -half + (2 * half * i) / (n - 1), w = 1 - Math.abs(u) / half + 1e-3, b = ballAt(ms, mt + u); x += b.x * w; y += b.y * w; z += b.z * w; W += w }
  return {x: x / W, y: y / W, z: z / W}
}
/** the frame at second t of a film; `prevShot` tells a cut */
export function frameAt(f: CineFilm, ms: MatchScript, t: number, prevShot = -1): Frame {
  const {i, s} = shotAt(f, t), shot = f.shots[i]!, k = clamp(s / shot.dur, 0, 1)
  const mt = shot.match ? shot.match[0] + (shot.match[1] - shot.match[0]) * k : null
  const m = mt === null ? null : matchAt(ms, mt)
  // the lens follows a smoothed ball (a second's average): it leans into a pass, it never jerks at a touch
  const mc = m && mt !== null ? {...m, ball: smoothBall(ms, mt)} : m
  const actors = actorsAt(shot, k, m), cam = camAt(shot, k, s, actors, mc)
  let ours: CrowdMood = 'murmur', theirs: CrowdMood = 'murmur', from = 0
  for (const c of shot.crowd) if (k >= c[0]) { if (c[1] !== ours) from = c[0]; ours = c[1]; theirs = c[2] ?? c[1] }
  let line: string | null = null; for (const l of shot.lines ?? []) if (s >= l[0]) line = l[1]
  return {shot: i, k, s, cut: i !== prevShot, cam, actors, match: m, matchT: mt, crowd: {ours, theirs, since: s - from * shot.dur}, line, card: !!shot.card && !!f.card, light: shot.light ?? 'night'}
}
/** the cues that open between t0 (exclusive) and t1 (inclusive): a shot's own cues by their second, and the shot's bed */
export function cuesBetween(f: CineFilm, t0: number, t1: number): {cue: string[]; bed: {name: string; level: number} | null | undefined} {
  const out: string[] = []; let acc = 0, bed: {name: string; level: number} | null | undefined
  for (const sh of f.shots) {
    if (acc > t0 && acc <= t1) bed = sh.bed ?? null
    for (const c of sh.cues ?? []) { const at = acc + c[0]; if (at > t0 && at <= t1) out.push(c[1]) }
    acc += sh.dur
  }
  if (t0 < 0 && t1 >= 0) bed = f.shots[0]?.bed ?? null
  return {cue: out, bed}
}
