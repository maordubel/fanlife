/**
 * LIFE · the open world — THE ALLEY (the hybrid trial: `docs/life/hybrid-trial.md`; round 3, the place from the photo).
 * Hapoel Tel Aviv, the street's 80s and 90s. The owner's reference (`refs2/3cbf55d1`) IS the look: the picture, cleaned
 * and extended from its own rows (`scripts/life/hybrid/alley-plate.py`), is thrown from a camera matched to the
 * picture's own onto geometry laid where the picture's surfaces stand (the two house fronts, the alley's two walls,
 * the card at its end); the paving, the doorways, the steps and the things he touches are 3D in the picture's colours.
 *
 * Round 1 kept him in the courtyard; round 3 lets him walk the alley itself, where he looks along it as the picture
 * does (the alley's walls are seen at the projector's own grazing angle, so the picture holds). The alley's fronts sit
 * `walk` metres inside the walk's west bound. Pure: numbers only. `rush-render/look/alley.ts` builds it.
 */

/** The picture's camera, in the SOURCE picture's pixels (2007 × 783, the owner's reference). Measured off the picture:
 *  the horizon (the alley's vanishing point) at y 480; a doorway 1 m wide spans 115 px at the house fronts; the wall's
 *  foot lies 92 px under the horizon there → the eye 0.8 m up and the fronts 9.6 m away at a focal length of 1100 px
 *  (a horizontal view of 85°). The picture is a shifted lens (its verticals stay vertical): the horizon is not the
 *  picture's middle. `scripts/life/hybrid/alley-plate.py` reads these numbers from this file. */
export const ALLEY_CAM = {srcW: 2007, srcH: 783, f: 1100, cx: 1003, cy: 480, eye: 0.8, /** rows added over the picture (its upper floors and sky, built from its own rows) */ ext: 560} as const
/** the plate as shipped: the source with `ext` rows over it, scaled to this width */
export const ALLEY_PLATE = {w: 2048, src: '/life/hybrid/alley-plate.webp', floor: '/life/hybrid/ground.webp', wall: '/life/hybrid/alley-wall.webp', props: '/life/hybrid/alley-props.webp'} as const

/** the alley's own frame: `a` forward (into the alley, west), `s` to the right (north), y up; the projector at a = 0 */
export const ALLEY = {front: 9.6, courtHalf: 8.8, mouth: [-2.3, 2.1] as const, depth: 60, height: 9.4, back: 2.4,
  /** the side street's own width runs on into the courtyard (its rows' fronts, |s| 7.02) from `neck` to `jog`, where the courtyard widens */ neck: -8.4, jog: 1.5, street: 7.02,
  /** how far down the alley he may walk (its last metres before the walk's west bound); the card closes it at `end` */ walk: 30, end: 45} as const

export type AlleyPlan = {
  /** the projector in world space, and the frame's axes (forward = −x, right = −z) */ eye: {x: number; y: number; z: number}
  /** world x of a = 0 and world z of s = 0 */ x0: number; z0: number
  /** the courtyard he may walk (world) */ court: {x0: number; x1: number; z0: number; z1: number}
  /** no row of the side street is built here (world) */ lot: {x0: number; x1: number; z0: number; z1: number}
  /** what he cannot walk through (world) */ things: {x0: number; x1: number; z0: number; z1: number; id: string; h: number}[]
}

/** local (s, a) → world (x, z) */
export const toWorld = (p: Pick<AlleyPlan, 'x0' | 'z0'>, s: number, a: number): {x: number; z: number} => ({x: p.x0 - a, z: p.z0 - s})

/** `crossing` is the first side street's centre line; `side` the walk's half width east–west (its bounds) */
export function alleyPlan(crossing: number, side: number): AlleyPlan {
  // the house fronts stand on the bounds' west line, a hair inside it
  const x0 = -side + ALLEY.walk, z0 = crossing
  const w = (s: number, a: number) => toWorld({x0, z0}, s, a)
  const box = (id: string, s0: number, s1: number, a0: number, a1: number, h: number) => { const p = w(s0, a0), q = w(s1, a1); return {id, h, x0: Math.min(p.x, q.x), x1: Math.max(p.x, q.x), z0: Math.min(p.z, q.z), z1: Math.max(p.z, q.z)} }
  const court = box('court', -ALLEY.courtHalf + 0.3, ALLEY.courtHalf - 0.3, ALLEY.jog + 0.3, ALLEY.front - 0.3, 0)
  const lot = box('lot', -ALLEY.courtHalf - 3, ALLEY.courtHalf + 3, ALLEY.neck - 0.1, ALLEY.end + 40, 0)
  const things = [...[NEAR.goal, NEAR.crates, NEAR.olive, NEAR.mouthCrates, NEAR.stepsR].map(t => box(t.id, t.s0, t.s1, t.a0, t.a1, t.h)),
    // the houses either side of the alley: he walks between them
    box('houses-l', -ALLEY.courtHalf - 1, ALLEY.mouth[0], ALLEY.front, ALLEY.walk + 1, 9), box('houses-r', ALLEY.mouth[1], ALLEY.courtHalf + 1, ALLEY.front, ALLEY.walk + 1, 9)]
  return {eye: {...w(0, 0), y: ALLEY_CAM.eye}, x0, z0, court, lot, things}
}

/** he is in the neck, the courtyard or the alley (the lens keeps to them) */
export const inAlley = (p: AlleyPlan, x: number, z: number): boolean => x <= p.lot.x1 && Math.abs(z - p.z0) <= ALLEY.courtHalf
/** 0..1: how far into the place he is (its own lens and its own light ease in over the neck, never a cut) */
export const alleyDepth = (p: AlleyPlan, x: number, z: number): number => Math.abs(z - p.z0) > ALLEY.courtHalf ? 0 : Math.max(0, Math.min(1, (p.lot.x1 - x) / 8))
/** the lens stays between the walls: the street's width in the neck, the courtyard's past the jog, the alley's in it */
export function alleyLens(p: AlleyPlan, x: number, z: number, /** where he stands: once he is in the alley the lens is held in it too, wherever it lags */ heX = x): {x: number; z: number} {
  const a = Math.max(p.x0 - x, p.x0 - heX)
  const [s0, s1] = a > ALLEY.front + 0.3 ? [ALLEY.mouth[0] + 0.45, ALLEY.mouth[1] - 0.45] : a > ALLEY.jog + 0.4 ? [-ALLEY.courtHalf + 0.6, ALLEY.courtHalf - 0.6] : [-ALLEY.street + 0.6, ALLEY.street - 0.6]
  return {x, z: Math.max(p.z0 - s1, Math.min(p.z0 - s0, z))}
}

/** the near ground, read off the picture (s, a in metres in the alley's frame; at the fronts 115 px = 1 m) */
export const NEAR = {
  goal: {id: 'goal', s0: -6.7, s1: -4.45, a0: 8.6, a1: 9.4, h: 1.15},
  ball: {id: 'ball', s: -6.25, a: 8.75, r: 0.11},
  crates: {id: 'crates', s0: -7.45, s1: -6.85, a0: 8.85, a1: 9.4, h: 0.47},
  olive: {id: 'olive', s0: -8.6, s1: -7.6, a0: 8.7, a1: 9.5, h: 0.62},
  mouthCrates: {id: 'mouth-crates', s0: -2.3, s1: -1.05, a0: 9.65, a1: 10.25, h: 0.78},
  stepsR: {id: 'steps-r', s0: 7.0, s1: 8.25, a0: 8.7, a1: 9.6, h: 0.66},
  doorL: {s0: -3.83, s1: -2.82, top: 2.25, sill: 0.16},
  doorR: {s0: 7.12, s1: 8.08, top: 2.62, sill: 0.66},
} as const

/** the proxies the picture is thrown onto (alley frame): planes as [origin, u-axis, v-axis] spans, each a rectangle */
export type Proxy = {id: string; /** a corner */ o: [number, number, number]; /** the two edges from it (s, y, a) */ u: [number, number, number]; v: [number, number, number]}
export function proxies(): Proxy[] {
  // only planes the projector sees square-on carry the picture: the two fronts and the card that closes the alley. The
  // doorways' jambs, the stairs in them and the right door's steps are near ground (3D): measured as proxies they were
  // the holes and the 20x stretch of this audit (a tread seen from 3.5 m that the picture saw from 0.8 m)
  const {front: F, mouth: [m0, m1], height: H} = ALLEY, CH = ALLEY.courtHalf
  return [
    {id: 'front-l', o: [-CH, 0, F], u: [CH + m0, 0, 0], v: [0, H, 0]},
    {id: 'front-r', o: [m1, 0, F], u: [CH - m1, 0, 0], v: [0, H, 0]},
    {id: 'alley-end', o: [m0, 0, ALLEY_END], u: [m1 - m0, 0, 0], v: [0, 40, 0]},
    {id: 'alley-l', o: [m0, 0, F], u: [0, 0, ALLEY_END - F], v: [0, H + 6, 0]},
    {id: 'alley-r', o: [m1, 0, ALLEY_END], u: [0, 0, F - ALLEY_END], v: [0, H + 6, 0]},
  ]
}
/** the doorways are cut this deep into the fronts */
export const DOOR_RECESS = 1.6
/** the card that closes the alley (the alley's walls before it are real 3D) */
export const ALLEY_END = ALLEY.end

/** where a point (s, y, a) lands in the shipped plate's pixels (x right, y down), or null behind the projector */
export function project(s: number, y: number, a: number): {px: number; py: number} | null {
  if (a < 0.05) return null
  const k = ALLEY_PLATE.w / ALLEY_CAM.srcW
  return {px: (ALLEY_CAM.cx + ALLEY_CAM.f * s / a) * k, py: (ALLEY_CAM.cy + ALLEY_CAM.ext - ALLEY_CAM.f * (y - ALLEY_CAM.eye) / a) * k}
}
export const plateH = (): number => Math.round((ALLEY_CAM.srcH + ALLEY_CAM.ext) * ALLEY_PLATE.w / ALLEY_CAM.srcW)

/**
 * Pass test 4. For every eye he can reach (the courtyard and the side street's last 14 m, every 0.5 m, eye heights 1.2
 * to 3.5 m), every proxy point in view: is it seen by the projector (a proxy facing away from the projector, or behind
 * it, is a hole), and how much larger is a texel seen from the eye than from the projector (the stretch: the ratio of
 * the plane's foreshortening, sin of the grazing angle, from the eye over from the projector)? The courtyard floor
 * and the alley's floor are not proxies at all: paving seen from 0.8 m is a grazing picture (from the courtyard's eye
 * at 3.5 m the alley floor's pixels would spread ten times), so every floor carries the paving's own tile, cut from
 * the picture's nearest paving (the near ground's material), and the walls stand on it.
 */
export function projectionAudit(step = 0.5): {eyes: number; samples: number; holes: number; maxStretch: number; maxMag: number; worst: string} {
  const ps = proxies()
  let eyes = 0, samples = 0, holes = 0, maxStretch = 0, maxMag = 0, worst = ''
  const sub = (p: number[], q: number[]) => p.map((v, i) => v - q[i]!), dot = (p: number[], q: number[]) => p.reduce((t, v, i) => t + v * q[i]!, 0)
  const cross = (p: number[], q: number[]) => [p[1]! * q[2]! - p[2]! * q[1]!, p[2]! * q[0]! - p[0]! * q[2]!, p[0]! * q[1]! - p[1]! * q[0]!], norm = (p: number[]) => { const l = Math.hypot(...p) || 1; return p.map(v => v / l) }
  const P = [0, ALLEY_CAM.eye, 0]
  for (let s = -ALLEY.courtHalf + 0.3; s <= ALLEY.courtHalf - 0.3; s += step) for (let a = ALLEY.neck - 14; a <= ALLEY.walk; a += step) {
    // before the jog he is in the neck and the side street (the street's width)
    if (a < ALLEY.jog && Math.abs(s) > ALLEY.street - 0.3) continue
    // in the alley he walks between its walls
    if (a > ALLEY.front - 0.3 && (s < ALLEY.mouth[0] + 0.4 || s > ALLEY.mouth[1] - 0.4)) continue
    for (const ey of [1.2, 2.2, 3.5]) {
      eyes++; const E = [s, ey, a]
      for (const p of ps) {
        const n = norm(cross(p.u, p.v))
        for (let i = 1; i < 10; i += 2) for (let j = 1; j < 10; j += 2) {
          const X = [p.o[0] + p.u[0] * i / 10 + p.v[0] * j / 10, p.o[1] + p.u[1] * i / 10 + p.v[1] * j / 10, p.o[2] + p.u[2] * i / 10 + p.v[2] * j / 10]
          const ve = norm(sub(E, X)), vp = norm(sub(P, X)), ce = dot(n, ve), cp = dot(n, vp)
          // in view of the eye: in front of the plane and in front of the eye (a look forward, west, within 70°)
          const look = sub(X, E); if (look[2]! <= 0.5 || Math.abs(Math.atan2(look[0]!, look[2]!)) > 1.22) continue
          // occluded from the eye by a house front: the alley's planes are seen only through the mouth
          if (p.id.startsWith('alley') && X[2]! > ALLEY.front + 0.01) { const t = (ALLEY.front - E[2]!) / (X[2]! - E[2]!); const sm = E[0]! + (X[0]! - E[0]!) * t, ym = E[1]! + (X[1]! - E[1]!) * t; if (t > 0 && t < 1 && (sm < ALLEY.mouth[0] || sm > ALLEY.mouth[1] || ym > ALLEY.height)) continue }
          if (Math.abs(ce) < 1e-6) continue
          samples++
          if (Math.sign(ce) !== Math.sign(cp) || Math.abs(cp) < 1e-4) { holes++; continue }
          // the stretch: the picture was taken with the plane foreshortened by cp; seen more squarely (ce) its pixels spread
          // across the plane by ce / cp (the anisotropy). Nearness alone only blurs, which is the magnification, apart.
          const st = Math.abs(ce) / Math.abs(cp), mag = st * Math.hypot(...sub(P, X)) / Math.hypot(...sub(E, X))
          if (mag > maxMag) maxMag = mag
          if (st > maxStretch) { maxStretch = st; worst = `${p.id} eye(${s.toFixed(1)},${ey},${a.toFixed(1)})` }
        }
      }
    }
  }
  return {eyes, samples, holes, maxStretch, maxMag, worst}
}
