/**
 * LIFE · LEOFOROS BY ITS YEARS: which parts of the one model stand in a story year (sources and confidence:
 * docs/life/leoforos-reference.md). Pure.
 */
/** the renovation Panathinaikos came back to: seats in every gate (sourced: 2000–2001) */
export const LEOFOROS_SEATS = 2001
/** a guess, marked as one: from here the curves' seats are white with a dark green heart; before it a patchwork of greens */
export const LEOFOROS_WHITE = 2019

export type Leoforos = {
  /** open concrete, or rows of seats */ banks: 'terrace' | 'seats'
  /** the two long hung roofs: standing in every picture since 2008, their own year unrecorded; put with the renovation */ roofs: boolean
  /** which of the two seat layouts */ seats: 'none' | 'mix' | 'late'
}
export function leoforosEra(year: number | null | undefined): Leoforos {
  const y = year ?? 1990, seats = y >= LEOFOROS_SEATS
  return {banks: seats ? 'seats' : 'terrace', roofs: seats, seats: !seats ? 'none' : y >= LEOFOROS_WHITE ? 'late' : 'mix'}
}
