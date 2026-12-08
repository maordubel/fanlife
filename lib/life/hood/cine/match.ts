/**
 * LIFE · CINE — the match, as a tiny script (pure, seekable: the same second is always the same picture).
 *
 * Twenty-two anonymous figures and a ball. A night's match is a list of TOUCHES (who has the ball, where, when): the
 * ball travels between them (along the grass for a pass, in an arc for a cross, flat and rising for a shot), and every
 * player stands where his shape puts him, pulled to the ball when a touch is his. Before second 0 the two sides keep it
 * in the middle (`PLAY_FROM`); from 0 the moment is played: build-up → shot → the net (or the bar, or a clearance) →
 * the celebration (or the silence). Nobody here is a real player: no face, no name, no number.
 *
 * His end is +x. `ours` is side 0. In a goal of ours side 0 attacks +x; in a goal against, side 1 does.
 */
import {GOAL, PITCH} from './place'
import type {Climax} from './night'

export type Side = 0 | 1
export type PlayerPose = 'run' | 'dive' | 'arms' | 'knees' | 'still'
export type PlayerState = {side: Side; keeper: boolean; x: number; z: number; y: number; face: number; speed: number; phase: number; pose: PlayerPose; /** the dive's roll, radians */ roll: number}
export type MatchFrame = {players: PlayerState[]; ball: {x: number; y: number; z: number}; /** the net: how hard it is pushed (0..1) and where */ net: {k: number; y: number; z: number; /** seconds since the ball hit it (the ripple runs out from there) */ age: number}; /** the whistle has gone */ over: boolean}
export type Touch = {t: number; x: number; z: number; side: Side; i: number; kind: 'pass' | 'carry' | 'cross' | 'shot' | 'clear'}
export type MatchScript = {climax: Climax; touches: Touch[]; /** the shot's target (where the ball ends), the second it gets there */ shot: {t: number; at: number; x: number; y: number; z: number; who: number} | null; /** when the celebration (or the silence) starts and the whistle goes */ goalT: number | null; whistleT: number | null; atk: Side}

/** the length of the open play the film may show before the moment (seconds before 0) */
export const PLAY_FROM = -36
/** the moment: the shot leaves the boot at `SHOT_T`, reaches the net at `NET_T` */
export const SHOT_T = 11.2, NET_T = 11.8, WHISTLE_AFTER = 12
/** every film's full time lies past every whistle */
export const FULL_TIME = 26

const HALF = PITCH.L / 2
/** the shape (4-4-2) of a side attacking +x, before it moves with the ball: [x, z], the keeper first */
const SHAPE: readonly (readonly [number, number])[] = [[-49, 0], [-26, -24], [-28, -8], [-28, 8], [-26, 24], [-4, -22], [-6, -7], [-6, 7], [-4, 22], [16, -7], [17, 7]]
const rnd = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u) }

/** where a player's shape puts him: side `atk` attacks +x, the other defends it (mirrored) */
function shapeOf(side: Side, i: number, atk: Side): [number, number] {
  const [x, z] = SHAPE[i]!
  return side === atk ? [x, z] : [-x, -z]
}

export function matchScript(climax: Climax): MatchScript {
  const atk: Side = climax === 'against' ? 1 : 0, def: Side = atk === 0 ? 1 : 0, s = atk
  const T: Touch[] = []
  // the open play in the middle: the two sides take turns, short passes between neighbours, never near a box
  let side: Side = def, at = PLAY_FROM, who = 6
  for (let n = 0; at < -1.5; n++) {
    const [bx, bz] = shapeOf(side, who, atk), jx = (rnd(n * 3.1) - 0.5) * 8, jz = (rnd(n * 7.7) - 0.5) * 8
    T.push({t: at, x: clamp(bx * 0.55 + jx, -30, 30), z: clamp(bz + jz, -30, 30), side, i: who, kind: 'pass'})
    at += 1.6 + rnd(n * 1.3) * 1.4
    if (n % 4 === 3) side = side === 0 ? 1 : 0
    const nb = [5, 6, 7, 8, 2, 3, 9, 10].filter(k => k !== who)
    who = nb[Math.floor(rnd(n * 5.3) * nb.length)]!
  }
  // the moment: out from the back, wide, down the line, into the box
  T.push({t: -1, x: -24, z: 9, side: s, i: 3, kind: 'pass'})
  T.push({t: 1.4, x: -4, z: 5, side: s, i: 7, kind: 'pass'})
  T.push({t: 4.0, x: 12, z: 21, side: s, i: 8, kind: 'carry'})
  T.push({t: 5.4, x: 20, z: 23, side: s, i: 8, kind: 'carry'})
  T.push({t: 6.8, x: 29, z: 25, side: s, i: 8, kind: 'carry'})
  T.push({t: 8.2, x: 37, z: 24, side: s, i: 8, kind: 'cross'})
  const scorer = 9
  if (climax === 'whistle' || climax === 'play') {
    // the cross is met by their head and away: play goes on, and at the end the whistle
    T.push({t: 10.0, x: 45, z: 1, side: def, i: 2, kind: 'clear'})
    T.push({t: 12.6, x: 22, z: -9, side: s, i: 6, kind: 'pass'})
    T.push({t: 14.6, x: 8, z: -18, side: def, i: 5, kind: 'pass'})
    T.push({t: 16.6, x: -6, z: -10, side: def, i: 6, kind: 'pass'})
    return {climax, touches: T, shot: null, goalT: null, whistleT: climax === 'whistle' ? 18 : null, atk}
  }
  T.push({t: 10.2, x: 41.5, z: -1.5, side: s, i: scorer, kind: 'carry'})
  T.push({t: SHOT_T, x: 42.5, z: -2.2, side: s, i: scorer, kind: 'shot'})
  // into the net low to the keeper's left, or over the bar
  const shot = climax === 'miss' ? {t: SHOT_T, at: NET_T + 0.2, x: HALF + 4.5, y: 4.1, z: 1.6, who: scorer} : {t: SHOT_T, at: NET_T, x: HALF + GOAL.d * 0.85, y: 0.9, z: 2.3, who: scorer}
  return {climax, touches: T, shot, goalT: climax === 'miss' ? null : NET_T, whistleT: climax === 'miss' ? 18 : NET_T + WHISTLE_AFTER, atk}
}

/** the ball at second t */
export function ballAt(m: MatchScript, t: number): {x: number; y: number; z: number} {
  const T = m.touches
  if (m.shot && t >= m.shot.t) {
    const k = clamp((t - m.shot.t) / (m.shot.at - m.shot.t), 0, 1), from = T[T.length - 1]!
    if (k < 1) return {x: from.x + (m.shot.x - from.x) * k, y: 0.15 + (m.shot.y - 0.15) * k + Math.sin(k * Math.PI) * 0.5, z: from.z + (m.shot.z - from.z) * k}
    // in the net it drops; over the bar it is gone into the crowd's hands
    const d = t - m.shot.at
    return m.climax === 'miss' ? {x: m.shot.x + d * 2, y: Math.max(2.6, m.shot.y + d * 1.5 - d * d * 4), z: m.shot.z} : {x: m.shot.x - Math.min(0.5, d * 0.8), y: Math.max(0.11, m.shot.y - d * d * 4.9), z: m.shot.z}
  }
  if (t <= T[0]!.t) return {x: T[0]!.x, y: 0.11, z: T[0]!.z}
  for (let i = 0; i < T.length - 1; i++) {
    const a = T[i]!, b = T[i + 1]!
    if (t >= a.t && t < b.t) {
      const k = (t - a.t) / (b.t - a.t), air = a.kind === 'cross' ? 5.5 : a.kind === 'clear' ? 9 : 0
      return {x: a.x + (b.x - a.x) * k, y: 0.11 + air * Math.sin(k * Math.PI), z: a.z + (b.z - a.z) * k}
    }
  }
  const last = T[T.length - 1]!
  // after the last touch (open play to the end): it rolls on a little and stops at the next man's feet
  return {x: last.x + Math.min(2, (t - last.t) * 0.8), y: 0.11, z: last.z}
}

function placeAt(m: MatchScript, side: Side, i: number, t: number): [number, number] {
  const keeper = i === 0, b = ballAt(m, t - 0.6), [sx, sz] = shapeOf(side, i, m.atk)
  // the block moves with the ball, the keeper on his line
  let x = keeper ? sx + (sx > 0 ? -1.2 : 1.2) : sx + (b.x - 4) * 0.42, z = keeper ? clamp(b.z * 0.25, -3, 3) : sz + (b.z - sz) * 0.18
  // a touch that is his pulls him to it (and a run of his touches carries him with the ball)
  const T = m.touches
  for (let k = 0; k < T.length; k++) {
    const a = T[k]!; if (a.side !== side || a.i !== i) continue
    const nx = T[k + 1]
    if (nx && nx.side === side && nx.i === i && t >= a.t && t <= nx.t) { const bb = ballAt(m, t); return [bb.x - 0.5, bb.z] }
    const w = 1 - smooth(0, 2.2, Math.abs(t - a.t + 0.15))
    if (w > 0) { x += (a.x - 0.4 - x) * w; z += (a.z - z) * w }
  }
  return [clamp(x, -HALF - 1, HALF + 1), clamp(z, -PITCH.W / 2 - 1, PITCH.W / 2 + 1)]
}

/** every player and the ball at second t */
export function matchAt(m: MatchScript, t: number): MatchFrame {
  const ball = ballAt(m, t), players: PlayerState[] = [], g = m.goalT, def: Side = m.atk === 0 ? 1 : 0
  const over = m.whistleT !== null && t >= m.whistleT
  for (const side of [0, 1] as const) for (let i = 0; i < 11; i++) {
    let [x, z] = placeAt(m, side, i, t)
    const [px, pz] = placeAt(m, side, i, t - 0.12)
    let pose: PlayerPose = 'run', roll = 0, y = 0, face = Math.atan2(ball.x - x, ball.z - z)
    // the keeper beaten: he goes the right way, too late, and lies there
    if (m.shot && i === 0 && side === def && t > m.shot.t + 0.1) {
      const k = smooth(m.shot.t + 0.1, m.shot.t + 0.75, t), dir = Math.sign(m.shot.z - z) || 1
      z += dir * 1.8 * k; y = Math.sin(Math.min(1, k) * Math.PI) * 0.45; roll = -dir * 1.35 * k; pose = 'dive'; face = -Math.PI / 2
    }
    if (g !== null && t > g + 0.4) {
      const c = smooth(g + 0.4, g + 3.2, t), cx = HALF - 3, cz = 9
      if (side === m.atk && i !== 0) {
        // the scorer away to the corner of his end; the others after him and round him
        const lag = i === m.shot?.who ? 0 : 0.35 + (i % 5) * 0.12, cc = smooth(g + 0.4 + lag * 2, g + 4 + lag * 2, t), ang = i * 0.9
        const tx = cx - (i === m.shot?.who ? 0 : 1.3 + Math.cos(ang) * 1.1), tz = cz + (i === m.shot?.who ? 0 : Math.sin(ang) * 1.3)
        x += (tx - x) * cc; z += (tz - z) * cc; pose = cc > 0.8 ? 'arms' : 'run'; face = cc > 0.8 ? Math.atan2(1, 0) : face
      } else if (side === def && i !== 0) { pose = i < 5 && c > 0.5 ? 'knees' : 'still' }
    }
    if (over) pose = side === m.atk ? 'still' : 'still'
    const speed = pose === 'run' ? Math.hypot(x - px, z - pz) / 0.12 : 0
    if (pose === 'run' && speed > 0.6) face = Math.atan2(x - px, z - pz)
    if (pose === 'run' && speed < 0.6) pose = 'still'
    players.push({side, keeper: i === 0, x, z, y, face, speed, phase: t * (2.2 + speed * 0.5) * Math.PI * 2 + i, pose, roll})
  }
  const net = m.shot && m.climax !== 'miss' && t >= m.shot.at ? {k: Math.exp(-(t - m.shot.at) * 1.6) * (t - m.shot.at < 0.12 ? (t - m.shot.at) / 0.12 : 1), y: m.shot.y, z: m.shot.z, age: t - m.shot.at} : {k: 0, y: 0, z: 0, age: 0}
  return {players, ball, net, over}
}
