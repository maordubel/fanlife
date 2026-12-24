/**
 * LIFE · THE WAY TO THE LIGHT: the picture under the loading, the title and the name (owner, 20.12.2026: "the first
 * screen the user controls: more beautiful, more pleasant, inviting; a smaller line of explanation"). Pure.
 *
 * One picture, made in Blender from the street's own people (scripts/life/blender/walk): the street that goes down to
 * the ground at dusk and the two of them in front. The floodlights are the loading: each one strikes as a quarter of the
 * street is ready. It grows old with the life he comes back to: his father's hand, his father beside him, his own child
 * on his shoulders and the grandfather still there.
 */
export type WalkEra = 'child' | 'grown' | 'father'
export type WalkShape = 'p' | 'l'
export type WalkStep = 'boot' | 'title' | 'name'

/** which of the three he comes back to: a new life, or one with no age, is the child */
export const walkEra = (age: number | null | undefined): WalkEra => !age || age < 18 ? 'child' : age < 34 ? 'grown' : 'father'

export const walkSrc = (e: WalkEra, s: WalkShape) => ({pic: `/life/walk/${e}-${s}.webp`, club: `/life/walk/${e}-${s}-club.webp`})

/** where the four floodlights stand, in hundredths of the picture (pack.py measured them), nearest first */
export const WALK_LIGHTS: Readonly<Record<`${WalkEra}-${WalkShape}`, readonly (readonly [number, number])[]>> = {
  'child-p': [[18.2, 28.7], [83.4, 28.6], [38.6, 33.8], [63, 33.8]],
  'grown-p': [[18.2, 29], [83.3, 28.9], [38.6, 34.1], [62.9, 34.1]],
  'father-p': [[18.5, 29.6], [83, 29.6], [38.6, 34.6], [62.8, 34.6]],
  'child-l': [[39.8, 10.8], [66.2, 10.5], [47.5, 18.8], [57.4, 18.8]],
  'grown-l': [[39.8, 11.4], [66.1, 11.1], [47.5, 19.4], [57.3, 19.3]],
  'father-l': [[39.8, 12.7], [65.9, 12.5], [47.4, 20.5], [57.2, 20.4]],
}

/** how many of the four are lit, for how much of the street is ready (0..1) */
export const litOf = (k: number, n = 4): number => Math.min(n, Math.floor(Math.max(0, k) * n + 0.001))
