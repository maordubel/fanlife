/**
 * LIFE · the hood — THE GROUND BY ITS ERA (owner, 20.12.2026: "the stadium and its entrances as close to the real thing as
 * possible"). What Bloomfield's shell was in a story year, as data with its source, so the picture (look/district.ts) and
 * the tests read the same facts. Sources and confidence: docs/life/bloomfield-reference.md. Pure.
 *
 * The story runs from 1983 into the 2000s, so the old ground is the one most nights see: four open stands in one tier
 * round the pitch, the floodlights on corner masts, and from 1993 a roof over the west stand (gates 13, 1 and 2). The
 * ground was closed from 2016 and reopened rebuilt on 25 August 2019: a second tier on the east stand, two steel arches
 * over the long sides carrying the floodlights, no corner masts, and still a roof over the west stand only (the rebuild
 * left most of the ground open to save money). The white cladding of the faces was finished in 2020.
 */

export type Side = 'north' | 'east' | 'south' | 'west'
export type GroundEra = {
  /** the stands round the pitch */
  stands: number
  /** the stands under a roof */
  roofed: readonly Side[]
  /** the stands of two tiers (the rest are one) */
  twoTier: readonly Side[]
  /** floodlight masts standing at the corners */
  masts: number
  /** the steel arches over the long sides that carry the floodlights after the rebuild */
  arches: number
  /** the shell's face: the old concrete stands, or the rebuilt ground */
  face: 'old' | 'new'
  /** the white cladding over the rebuilt faces (finished 2020) */
  skin: boolean
  /** shut for the rebuild (no match is played there that year) */
  closed: boolean
}

/** the year the roof went over the west stand (he.wikipedia: "בשנת 1993 … הותקן גג מעל יציעים 1, 2 ו-13") */
export const BLOOMFIELD_WEST_ROOF = 1993
/** the rebuild: shut from the 2016 summer, reopened 25 August 2019 (he.wikipedia; en.wikipedia "Renovated 2016–2019"); the
 *  same calendar the chapters keep (lib/life/world/scenes.ts `BLOOMFIELD_SHUT`, tests/life-bloomfield.test.ts) */
export const BLOOMFIELD_SHUT = 2016, BLOOMFIELD_REBUILT = 2019
/** the cladding of the faces finished (he.wikipedia: "2020 … הושלמו עבודות החיפוי של החזיתות") */
export const BLOOMFIELD_SKIN = 2020

/** Bloomfield in a story year (null: the street has no year; the story's most common era, the old ground, stands in) */
export function bloomfieldEra(year: number | null | undefined): GroundEra {
  const y = year ?? 1990
  if (y >= BLOOMFIELD_REBUILT) return {stands: 4, roofed: ['west'], twoTier: ['east'], masts: 0, arches: 2, face: 'new', skin: y >= BLOOMFIELD_SKIN, closed: false}
  return {stands: 4, roofed: y >= BLOOMFIELD_WEST_ROOF ? ['west'] : [], twoTier: [], masts: 4, arches: 0, face: 'old', skin: false, closed: y >= BLOOMFIELD_SHUT}
}

/** a club's ground by era, where it is recorded (null: the picture keeps its own unrecorded defaults) */
export function groundEra(club: string | null | undefined, year: number | null | undefined): GroundEra | null {
  return club === 'hapoel-tel-aviv' ? bloomfieldEra(year) : null
}
