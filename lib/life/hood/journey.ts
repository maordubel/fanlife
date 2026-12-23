import {HOOD_WORDS, hoodWord} from './words'
export type Ride = 'walk' | 'bike' | 'scooter'
export const rides = (year: number | null): Ride[] => (year ?? 0) >= 2020 ? ['walk','bike','scooter'] : ['walk','bike']
export const fare = (m: number) => 2 + Math.floor(m / 250)
export const deadline = (m: number) => Math.ceil(8 + m / 6)
/** what a place he has not found yet says of itself (map/map-words.ts and its he and el) */
export const clue = (id: string): string => hoodWord(`hood.clue.${id}` in HOOD_WORDS ? `hood.clue.${id}` : 'hood.clue.none')

