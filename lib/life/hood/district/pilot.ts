/**
 * LIFE · the city — whose streets wear the full city: the clubs' own districts, and every quarter of Athens (quarters.ts;
 * their files call themselves `athens-<quarter>`). One place says it, so a quarter is never drawn, walked or lit by another
 * rule than the street round Leoforos. Pure.
 */
/** the three clubs whose life is walked in Athens: Panathinaikos in a district of its own, the other two in a quarter of the one map (clubQuarter.ts) */
export const ATHENS_CLUBS: readonly string[] = ['panathinaikos', 'aek-athens', 'olympiacos']
/** a quarter walked from its station, nobody's home (hood/quarter/level.ts) */
export const isQuarter = (club: string | null | undefined): boolean => !!club && club.startsWith('athens-')
/** streets of Athens: the marble slabs, the bitter oranges, the polykatoikia */
export const athensCity = (club: string | null | undefined): boolean => isQuarter(club) || (!!club && ATHENS_CLUBS.includes(club))
export const pilotTown = (club: string | null | undefined): boolean => club === 'hapoel-tel-aviv' || athensCity(club)
/** the quarter of the one map this district is laid on, walked from a station or lived in; null for a district with a map of its own */
export const quarterOf = (d: {club: string; quarter?: string}): import('./quarters').QuarterId | null => (d.quarter ?? (isQuarter(d.club) ? d.club.slice(7) : null)) as import('./quarters').QuarterId | null
