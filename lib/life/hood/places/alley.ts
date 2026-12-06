/**
 * LIFE · the open world — THE ALLEY (the hybrid trial, round 2: `docs/life/hybrid-trial.md`). Hapoel Tel Aviv, the
 * street's 80s and 90s. After the owner's reference (`refs2/3cbf55d1`): a small paved square closed by two worn house
 * fronts, the alley 5.6 m wide between them, washing strung across it, running out to a cross street with a palm.
 *
 * Round 1 threw the picture onto proxies; it matched where the frame faced the fronts and nowhere else. Round 2 is a
 * real scene built in Blender (`scripts/life/hybrid/alley-blender.py`) whose light Cycles bakes into a lightmap; the
 * game loads it as one GLB (`rush-render/look/alley.ts`). This file is the plan the level and the lens read: where it
 * stands, what he cannot walk through. Pure: numbers only.
 *
 * It takes the west end of the first side street: the street narrows into the square at `a = back` and the alley's
 * walkable stretch ends on the walk's west bound; past it the alley runs on to its cross street, seen and never walked.
 */

/** the alley's frame: `a` forward (west), `s` to the right (north), y up; metres. Numbers shared with the Blender script */
export const ALLEY = {back: -3, front: 8, half: 2.8, square: 7, walk: 32, end: 56, far: 72} as const
/** what the game loads (written by scripts/life/hybrid/alley-blender.py and alley-tex.py) */
export const ALLEY_FILES = {
  glb: '/life/hybrid/alley.glb', light: '/life/hybrid/alley-light.webp',
  plaster: '/life/hybrid/plaster.webp', ground: '/life/hybrid/ground.webp', wood: '/life/hybrid/wood.webp', cloth: '/life/hybrid/alley-props.webp', leaves: '/life/hybrid/leaves.webp', bouga: '/life/hybrid/bouga.webp',
} as const
/** the light is stored at 1/LIGHT_SCALE of its value (8 bits cannot hold the sun) */
export const LIGHT_SCALE = 2

type Rect = {x0: number; x1: number; z0: number; z1: number}
export type AlleyPlan = {
  /** world x of a = 0 and world z of s = 0 (the GLB's origin) */ x0: number; z0: number
  /** no row of the side street is built here (world) */ lot: Rect
  /** what he cannot walk through (world) */ things: (Rect & {id: string; h: number})[]
}

export const toWorld = (p: Pick<AlleyPlan, 'x0' | 'z0'>, s: number, a: number): {x: number; z: number} => ({x: p.x0 - a, z: p.z0 - s})

/** `crossing` is the first side street's centre line, `side` the walk's half width east–west (its bounds) */
export function alleyPlan(crossing: number, side: number): AlleyPlan {
  const x0 = -side + ALLEY.walk, z0 = crossing
  const box = (id: string, s0: number, s1: number, a0: number, a1: number, h: number) => { const p = toWorld({x0, z0}, s0, a0), q = toWorld({x0, z0}, s1, a1); return {id, h, x0: Math.min(p.x, q.x), x1: Math.max(p.x, q.x), z0: Math.min(p.z, q.z), z1: Math.max(p.z, q.z)} }
  const {back: B, front: F, half: W, square: S} = ALLEY
  const things = [
    box('houses-l', -S - 0.3, -W, F, ALLEY.walk + 2, 9), box('houses-r', W, S + 0.3, F, ALLEY.walk + 2, 9),
    box('goal', -6.6, -4.4, 7.3, 7.95, 1.15), box('crates', -7.6, -7.0, 7.4, 7.95, 0.9), box('olive', -8.0, -6.9, 6.85, 7.9, 0.66),
    box('mouth-crates', -2.5, -0.85, 8.3, 8.85, 0.78), box('steps-r', 4.35, 5.85, 7.1, F, 0.54), box('wall-r', W, W + 0.5, F - 0.5, F + 1.5, 2.5),
  ]
  const lot = box('lot', -17, 17, B - 0.1, ALLEY.far + 20, 0)
  return {x0, z0, lot: {x0: lot.x0, x1: lot.x1, z0: lot.z0, z1: lot.z1}, things}
}

/** he is in the square or the alley (the lens keeps to them) */
export const inAlley = (p: AlleyPlan, x: number, z: number): boolean => x <= p.x0 - ALLEY.back && Math.abs(z - p.z0) <= ALLEY.square
/** 0..1: how far into the place he is (the place's own lens eases in over the square's first metres, never a cut) */
export const alleyDepth = (p: AlleyPlan, x: number, z: number): number => Math.abs(z - p.z0) > ALLEY.square ? 0 : Math.max(0, Math.min(1, (p.x0 - ALLEY.back + 6 - x) / 8))
/** the lens stays between the walls: the square's width in the square, the alley's in the alley */
export function alleyLens(p: AlleyPlan, x: number, z: number): {x: number; z: number} {
  const a = p.x0 - x, half = (a > ALLEY.front + 0.5 ? ALLEY.half : ALLEY.square) - 0.45
  return {x, z: Math.max(p.z0 - half, Math.min(p.z0 + half, z))}
}
