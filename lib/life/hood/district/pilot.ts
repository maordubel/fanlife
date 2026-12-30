/**
 * LIFE · the city — whose streets wear the full city: the two pilot clubs' own districts, and every quarter of Athens
 * (quarters.ts; their files call themselves `athens-<quarter>`). One place says it, so a quarter is never drawn, walked or
 * lit by another rule than the street round Leoforos. Pure.
 */
export const isQuarter = (club: string | null | undefined): boolean => !!club && club.startsWith('athens-')
/** streets of Athens: the marble slabs, the bitter oranges, the polykatoikia */
export const athensCity = (club: string | null | undefined): boolean => club === 'panathinaikos' || isQuarter(club)
export const pilotTown = (club: string | null | undefined): boolean => club === 'hapoel-tel-aviv' || athensCity(club)
