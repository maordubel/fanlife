/**
 * LIFE · the hood — THE MATCH ON THE PITCH (owner, 15.12.2026: "a perfect terrace experience, one that really feels like a
 * football stand"). Twenty-two men and a ball, played from the night's own timeline (`liveMatch.ts`), so what he sees on
 * the grass is what the night was: a goal goes in at the second the timeline puts it, for the side that scored it, and at
 * no other moment does the ball cross a line. A goal the record gives no minute is never lived on the clock, so it is never
 * seen going in here either (GOLD 12).
 *
 * Pure and deterministic: `pitchAt(play, sec)` is a function of the match clock alone, so a pause, a reload or a frame
 * skipped changes nothing. No faces, no numbers, no names on anybody: shapes in two colours.
 *
 * The pitch is the plan's rectangle: its length runs along x (goals at x0 and x1), its width along z.
 */
import type {Timeline} from './liveMatch'

export type PitchRect = {x0: number; x1: number; z0: number; z1: number}
export type Man = {x: number; z: number; side: 0 | 1; face: number; run: number}
export type PitchFrame = {men: Man[]; ball: {x: number; y: number; z: number}; /** a goal went in this moment ago (seconds), for the crowd */ since: number | null; /** the ball is near a goal: the crowd draws breath */ danger: number; phase: 'play' | 'celebrate' | 'kickoff' | 'half' | 'over'}
type Seg = {t0: number; t1: number; from: {x: number; z: number}; to: {x: number; z: number}; side: 0 | 1; kind: 'pass' | 'shot' | 'goal' | 'dead'}
export type PitchPlay = {r: PitchRect; segs: Seg[]; goals: {t: number; side: 0 | 1}[]; half: number | null; end: number}

export const PITCH = {pass: [1.6, 3.4], celebrate: 7, kickoff: 2.5, keep: 0.06, net: 1.2, /** metres a second, going off */ off: 2.6} as const
/** one who has gone in is laid far behind the ground, where no lens of the stand sees him */
const GONE = 400
/** 4-4-2 for each side, in fractions of the pitch: x from own goal (0) to theirs (1), z across (0..1) */
const SHAPE: [number, number][] = [[0.04, 0.5], [0.2, 0.15], [0.18, 0.38], [0.18, 0.62], [0.2, 0.85], [0.42, 0.12], [0.4, 0.38], [0.4, 0.62], [0.42, 0.88], [0.62, 0.4], [0.62, 0.6]]

const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

/** which way side 0 attacks at `t`: toward x1 in the first half, toward x0 after it */
const dirOf = (p: {half: number | null}, side: 0 | 1, t: number) => { const first = p.half === null || t < p.half; const d = side === 0 ? 1 : -1; return first ? d : -d }

/** the night as play on the grass: passes between the goals, an attack that ends in the net at every lived goal */
export function pitchPlay(tl: Timeline, r: PitchRect, seed = 1): PitchPlay {
  const rnd = rng(seed), segs: Seg[] = [], L = r.x1 - r.x0, W = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2
  const half = tl.events.find(e => e.kind === 'half')?.t ?? null, end = tl.seconds
  const goals = tl.events.filter(e => e.kind === 'goal' || e.kind === 'against').map(e => ({t: e.t, side: (e.kind === 'goal' ? 0 : 1) as 0 | 1}))
  const base = {half}
  const goalX = (side: 0 | 1, t: number) => (dirOf(base, side, t) > 0 ? r.x1 : r.x0)
  const marks = [...goals.map(g => g.t), ...(half !== null ? [half] : []), end].sort((a, b) => a - b)
  let t = 0, at = {x: cx, z: cz}, side: 0 | 1 = 0
  const push = (s: Seg) => { segs.push(s); t = s.t1; at = s.to }
  for (const m of marks) {
    const g = goals.find(x => x.t === m), isHalf = m === half && !g
    // open play until the build-up of the next mark
    const build = g ? 5.5 : 0
    while (t < m - build - 0.5) {
      const d = Math.min(lerp(PITCH.pass[0], PITCH.pass[1], rnd()), m - build - t)
      if (rnd() < 0.18) side = side === 0 ? 1 : 0 // the ball is lost
      const dir = dirOf(base, side, t), fx = (at.x - r.x0) / L
      // the side with the ball pushes on; near the box a shot goes wide or is saved, never in (only a lived goal goes in)
      let nx = fx + dir * (0.05 + rnd() * 0.14), kind: Seg['kind'] = 'pass'
      if ((dir > 0 && nx > 0.86) || (dir < 0 && nx < 0.14)) { kind = 'shot'; nx = dir > 0 ? 1.02 : -0.02 }
      nx = Math.max(-0.02, Math.min(1.02, nx))
      const nz = kind === 'shot' ? (rnd() < 0.5 ? 0.38 - rnd() * 0.2 : 0.62 + rnd() * 0.2) : 0.12 + rnd() * 0.76
      push({t0: t, t1: t + d, from: at, to: {x: r.x0 + nx * L, z: r.z0 + nz * W}, side, kind})
      if (kind === 'shot') { const gk = {x: dir > 0 ? r.x1 - 5 : r.x0 + 5, z: cz}; side = side === 0 ? 1 : 0; push({t0: t, t1: t + 1.4, from: at, to: gk, side, kind: 'dead'}) }
    }
    if (g) {
      // the build-up: three passes up the pitch for the side that scored, then the ball in the net at the second itself
      side = g.side; const gx = goalX(g.side, m), dir = gx > cx ? 1 : -1, t0 = Math.max(t, m - build)
      const steps = [{x: cx + dir * L * 0.12, z: r.z0 + W * (0.3 + rnd() * 0.4)}, {x: cx + dir * L * 0.3, z: r.z0 + W * (0.2 + rnd() * 0.6)}, {x: gx - dir * 11, z: cz + (rnd() - 0.5) * 10}]
      const dt = (m - t0 - 0.9) / steps.length
      for (const s of steps) push({t0: t, t1: t + dt, from: at, to: s, side, kind: 'pass'})
      push({t0: t, t1: m, from: at, to: {x: gx + dir * PITCH.net, z: cz + (rnd() - 0.5) * 5}, side, kind: 'goal'})
      // the celebration, then the kick-off by the side that conceded
      push({t0: t, t1: t + PITCH.celebrate, from: at, to: at, side, kind: 'dead'})
      push({t0: t, t1: t + PITCH.kickoff, from: {x: cx, z: cz}, to: {x: cx, z: cz}, side: side === 0 ? 1 : 0, kind: 'dead'})
      side = side === 0 ? 1 : 0
    } else if (isHalf) {
      push({t0: m, t1: m + 1.5, from: at, to: {x: cx, z: cz}, side, kind: 'dead'}); side = 1
    }
  }
  return {r, segs, goals, half, end}
}

/** everybody and the ball at `sec` on the match clock */
export function pitchAt(p: PitchPlay, sec: number): PitchFrame {
  const {r} = p, L = r.x1 - r.x0, W = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2
  const t = Math.max(0, Math.min(sec, p.end))
  let seg = p.segs[0]
  for (const s of p.segs) { if (s.t0 <= t) seg = s; else break }
  const k = seg ? Math.max(0, Math.min(1, (t - seg.t0) / Math.max(0.01, seg.t1 - seg.t0))) : 0, e = k * k * (3 - 2 * k)
  const bx = seg ? lerp(seg.from.x, seg.to.x, e) : cx, bz = seg ? lerp(seg.from.z, seg.to.z, e) : cz
  const lift = seg && (seg.kind === 'shot' || seg.kind === 'goal') ? Math.sin(Math.PI * k) * 1.6 : seg && seg.kind === 'pass' ? Math.sin(Math.PI * k) * 0.35 : 0
  const last = [...p.goals].reverse().find(g => g.t <= t) ?? null, since = last ? t - last.t : null
  const phase: PitchFrame['phase'] = t >= p.end ? 'over' : since !== null && since < PITCH.celebrate ? 'celebrate' : since !== null && since < PITCH.celebrate + PITCH.kickoff ? 'kickoff' : p.half !== null && t >= p.half && t < p.half + 1.5 ? 'half' : 'play'
  const pull = (bx - cx) / (L / 2), across = (bz - cz) / (W / 2), men: Man[] = []
  for (const side of [0, 1] as const) {
    const dir = dirOf(p, side, t), own = dir > 0 ? r.x0 : r.x1, attacking = seg?.side === side
    SHAPE.forEach(([fx, fz], i) => {
      // the shape slides with the ball, pushes up when his side has it, and breathes a little in its own time
      const push = attacking ? 0.08 : -0.04
      let x = own + dir * L * Math.max(0.02, Math.min(0.98, fx + push + (i ? 0.18 * pull * dir * 0.5 : 0))) * 0.98
      let z = r.z0 + W * (fz * 0.86 + 0.07) + across * (i ? 3.5 : 1.5)
      x += Math.sin(t * 0.7 + i * 1.3 + side) * 1.2; z += Math.cos(t * 0.6 + i * 2.1 + side * 3) * 1.1
      // the nearest outfield man of each side goes to the ball
      men.push({x, z, side, face: 0, run: 0.3})
    })
  }
  for (const side of [0, 1] as const) { let best = -1, bd = 1e9
    men.forEach((m, i) => { if (m.side !== side || i % 11 === 0) return; const d = Math.hypot(m.x - bx, m.z - bz); if (d < bd) { bd = d; best = i } })
    if (best >= 0) { const m = men[best]!; const a = Math.min(1, 6 / Math.max(1, bd)); m.x = lerp(m.x, bx - Math.sign(bx - m.x) * 0.6, phase === 'play' ? 0.85 : a * 0.3); m.z = lerp(m.z, bz, phase === 'play' ? 0.85 : a * 0.3); m.run = 1 } }
  // the scorers' side runs together to the corner by our stand; everybody else walks back
  if (phase === 'celebrate' && last) { const corner = {x: dirOf(p, last.side, last.t) > 0 ? r.x1 - 6 : r.x0 + 6, z: r.z1 - 3}
    men.forEach((m, i) => { if (m.side === last.side && i % 11 !== 0) { const kk = Math.min(1, since! / 3); m.x = lerp(m.x, corner.x + Math.sin(i) * 2, kk); m.z = lerp(m.z, corner.z + Math.cos(i) * 2, kk); m.run = 1 } }) }
  if (phase === 'kickoff' || phase === 'half') men.forEach((m, i) => { const fx = SHAPE[i % 11]![0]; const own = dirOf(p, m.side, t) > 0 ? r.x0 : r.x1; m.x = lerp(m.x, own + Math.sign(cx - own) * Math.min(L * 0.48, fx * L), 0.7) })
  for (const m of men) m.face = Math.atan2(bx - m.x, bz - m.z)
  // the last whistle: they stand a moment, then go off one after another by the far side, and the grass is left to the ball
  if (sec > p.end) men.forEach((m, i) => { const w = sec - p.end - 2.5 - (i % 11) * 0.45, d = Math.hypot(cx - m.x, r.z0 - 2 - m.z), kk = Math.max(0, w * PITCH.off / Math.max(1, d))
    if (kk <= 0) { m.run = 0; return } if (kk >= 1) { m.x = cx; m.z = r.z0 - GONE; m.run = 0; return }
    m.face = Math.atan2(cx - m.x, r.z0 - 2 - m.z); m.x = lerp(m.x, cx + (i - 11) * 0.12, kk); m.z = lerp(m.z, r.z0 - 2, kk); m.run = 0.45 })
  const toGoal = Math.min(Math.abs(bx - r.x0), Math.abs(bx - r.x1)), danger = phase === 'play' ? Math.max(0, 1 - toGoal / 22) : 0
  return {men, ball: {x: bx, y: 0.22 + lift, z: bz}, since, danger, phase}
}

/** the ball is over a goal line (between the posts or wide) — only ever at a lived goal when it is between them */
export const inNet = (p: PitchPlay, f: PitchFrame) => (f.ball.x < p.r.x0 || f.ball.x > p.r.x1) && Math.abs(f.ball.z - (p.r.z0 + p.r.z1) / 2) < 3.66
