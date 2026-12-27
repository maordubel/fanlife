/** LIFE · whose terraces burn flares, from when (the ultras' ends of the Mediterranean and the Balkans); nowhere else, never before. Pure. */
export const FLARES_FROM: Readonly<Record<string, number>> = {'hapoel-tel-aviv': 1985, olympiacos: 1980, panathinaikos: 1980, 'aek-athens': 1980, 'partizan-belgrade': 1980, 'zrinjski-mostar': 1995, fenerbahce: 1985, 'al-ahly': 1990, 'hapoel-petah-tikva': 1990, 'maccabi-haifa': 1990}
export const flaresAllowed = (club: string, year: number | null): boolean => { const f = FLARES_FROM[club]; return f !== undefined && (year === null || year >= f) }
