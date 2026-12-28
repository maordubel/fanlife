/**
 * LIFE · OLD BLOOMFIELD BY ITS YEARS: which parts of the one model stand in a story year (rule
 * docs/rules/life-bloomfield-before-the-rebuild.md; every date and its confidence: docs/life/bloomfield-reference.md). Pure.
 */
import {bloomfieldEra} from '../district/groundEra'
import {BLOOMFIELD_SEATS} from './slots'

export type OldBloomfield = {
  /** the banks: open cream concrete with red bands, or rows of seats (2000, sourced) */ banks: 'terrace' | 'seats'
  /** the west roof (1993, sourced) */ roof: boolean
  /** what carries the terraces, always: leaning monolithic piers. The rebuilt ground's upright columns are not in this model. */ piers: 'leaning'
  /** behind the halfway line of the east stand in every year before the rebuild, never behind a goal (owner) */ scoreboard: 'east-halfway'
  /** the masts: the round pole of the owner's street pictures, then the shaft and wide platform of the aerial photographs (the pole filmed in 1989; the change's year is a guess) */ masts: 'pole' | 'platform'
  /** the mesh round the pitch, taken away in the works of 2000–2002 (sourced) */ pitchFence: boolean
  /** the gates' metal doors: orange (gate 1, filmed in 1989), red in the undated street pictures; the year of the change is a guess */ doors: 'orange' | 'red'
  /** the queue rails: white tube (filmed in 1989); red once the seats are in is a guess */ rails: 'white' | 'red'
}
/** gate 1's door is orange in the report filmed there in 1989. When it turned red no source says: the works on the west stand in 1993 are the first after it, so the change is put there (a guess, marked as one) */
export const DOORS_RED = 1993

/** null: the rebuilt ground, which this model is not */
export function oldBloomfield(year: number | null | undefined): OldBloomfield | null {
  const y = year ?? 1990, e = bloomfieldEra(y)
  if (e.face !== 'old') return null
  const seats = y >= BLOOMFIELD_SEATS
  return {banks: seats ? 'seats' : 'terrace', roof: e.roofed.includes('west'), piers: 'leaning', scoreboard: 'east-halfway', masts: seats ? 'platform' : 'pole', pitchFence: !seats, doors: y >= DOORS_RED ? 'red' : 'orange', rails: seats ? 'red' : 'white'}
}
