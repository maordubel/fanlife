/**
 * LIFE · THE THREE AWAY GROUNDS, the way in and the way out (docs/rules/life-three-away-grounds.md). Numbers and words'
 * keys only. The visitors' end stands where the club's own terrace stands (places/stand.ts), so the walkway, the gangways,
 * the rows, the barrier and the hold of a match scene are the same floor; what is new is the approach, a strip of ground
 * of its own far off the street's plan. One strip serves all three grounds, since one night has one ground.
 */
import type {Level, Stander} from '@/lib/life/rush/level'
import {look, rng} from '@/lib/life/rush/level'
import type {AwayGround} from './ground'
import PLAN from './plan.json'
import SPOTS from './spots.json'

export {PLAN as AWAY_PLAN}
/** how far beyond the plan's edge the strip lies: past every lens, and past the wide city drawn round a club's streets */
export const STRIP_OFF = 2400
/** the depth of the passage behind the visitors' gate he can step into before the cut */
const PASSAGE = 3.4
export type Strip = {/** the middle of the road at the gate, in the world */ x: number; z: number; /** the floor of tonight's ground */ rect: {x0: number; x1: number; z0: number; z1: number}}

/** put the strip on a level (once): one more walkable rect and the visitors who walk it with him */
export function layStrip(level: Level): Level {
  const sp = level.hood?.stand
  if (!level.hood || !sp || level.hood.awayStrip) return level
  const x = Math.round(level.bounds.x1 + STRIP_OFF), z = Math.round(sp.wallZ + 40), rect = {x0: x - 2.8, x1: x + 2.8, z0: z - PASSAGE, z1: z + 40}
  // a few of our own on the road with him, in the lane every ground has, and none in his way down the middle
  const r = rng((level.seed ^ 0x3a7e) >>> 0), standers: Stander[] = []
  for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1; standers.push({x: x + sd * (1.5 + r() * 1.1), z: z + 5 + i * 2.35 + r(), face: Math.PI + (r() - 0.5) * 1.1, look: look(r, {kit: r() < 0.8, scarf: r() < 0.75}), role: 'fan'}) }
  return {...level, areas: [...level.areas, rect], annex: rect, standers: [...level.standers, ...standers], hood: {...level.hood, awayStrip: {x, z, rect}}}
}

/** open the strip at tonight's width and length (the rect is the level's own area, so the sim reads it at once) */
export function openStrip(s: Strip, g: AwayGround): void {
  // (the narrow street's pavements belong to the pots, the chairs and the gas bottles)
  const a = PLAN[g].approach, edge = g === 'quarter' ? 1.05 : 0.75
  s.rect.x0 = s.x - a.half + edge; s.rect.x1 = s.x + a.half - edge; s.rect.z1 = s.z + a.length - 3
}
export const inStrip = (s: Strip | null | undefined, x: number, z: number): boolean => !!s && x > s.rect.x0 - 2 && x < s.rect.x1 + 2 && z > s.rect.z0 - 2 && z < s.rect.z1 + 2
/** where the match cut sets him down: the far end of the road, his face to the ground */
export const stripStart = (s: Strip) => ({x: s.x, z: s.rect.z1 - 2.5, heading: Math.PI})
/** where the arrow on the glass points while he is on the road */
export const stripGate = (s: Strip) => ({x: s.x, z: s.z - 1.4, r: 2})
/** through the visitors' gate, a step into the passage behind it */
export const throughGate = (s: Strip, z: number): boolean => z < s.z - 1
/** the wall the gate is cut in: the road is wider than the opening, so he slides along the wall to it */
/** what stands on the road itself (a seller's cart, a scarf table, a scooter), as the build put it: x, z, radius */
export const roadSolids = (g: AwayGround): readonly (readonly [number, number, number])[] => ((SPOTS as unknown as Record<string, {way?: Record<string, number[][]>}>)[g]?.way?.['!solid'] ?? []).map(a => [a[0]!, a[2]!, a[4]!] as const)
export function keepToGate(s: Strip, g: AwayGround, b: {x: number; z: number}): void {
  const half = g === 'quarter' ? 1.35 : 2.6
  if (b.z < s.z + 0.35 && Math.abs(b.x - s.x) > half) { if (b.z > s.z - 0.35) b.z = s.z + 0.35; else b.x = s.x + Math.sign(b.x - s.x) * half }
  for (const [x, z, r] of roadSolids(g)) { const dx = b.x - s.x - x, dz = b.z - s.z - z, d = Math.hypot(dx, dz) || 1e-3; if (d < r) { b.x += dx / d * (r - d); b.z += dz / d * (r - d) } }
}

/** the visitors are kept in after the whistle (seconds on his clock): not at the bowl, where two halves leave by two sides */
export const KEPT: Readonly<Record<AwayGround, number>> = {quarter: 22, bowl: 0, europe: 34}
/** may he leave the end now? kept in from the whistle until its seconds are over; free at any other time (rule B: he can
 *  always walk out of a match) */
export const mayLeave = (g: AwayGround, sinceWhistle: number | null): boolean => sinceWhistle === null || sinceWhistle >= KEPT[g]

/** how each end is seen and heard: the walkway camera's lift, and how much of the two crowds reaches him (their noise is
 *  the home crowd's bed; ours is the song round him) */
export const AWAY_FEEL: Readonly<Record<AwayGround, {lift: number; theirs: number; ours: number; road: number}>> = {
  quarter: {lift: 0.5, theirs: 0.5, ours: 0.34, road: 0.2},
  bowl: {lift: 1.5, theirs: 0.36, ours: 0.42, road: 0.3},
  europe: {lift: 1.1, theirs: 0.62, ours: 0.26, road: 0.24},
}
