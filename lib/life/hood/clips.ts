/**
 * LIFE · the hood: RENDERED CLIPS (rule life-rendered-clips; owner, 31.12.2026). A few great moments of a club are shown as a
 * rendered picture from its trailer. Everything else stays with the live engine (rule life-films-live).
 *
 * Pure. A clip is the people of the end, never the player: his own face, shirt and scarf are his and are drawn live. It plays
 * once in a life, is fetched only on the day it can be due, and when it is not here in time the game goes on without it.
 */
export type ClipId = 'drum-ride'
export type Clip = {club: string; /** the youngest he can be */ from: number; seconds: number; /** a picture for a phone held upright and one for a wide screen */ tall: string; wide: string; /** what is said, by the second */ lines: readonly {at: number; to: number; key: string}[]}

export const CLIPS: Readonly<Record<ClipId, Clip>> = {
  // two of the end bring the drum, and the way in: the film of the gate (street-to-stand) is its next picture
  'drum-ride': {club: 'panathinaikos', from: 18, seconds: 12.2, tall: '/life/clips/drum-ride.tall.mp4', wide: '/life/clips/drum-ride.wide.mp4', lines: [
    {at: 1, to: 2.45, key: 'film.clip.drum-ride.1'}, {at: 2.6, to: 4.4, key: 'film.clip.drum-ride.2'}, {at: 7.8, to: 12.2, key: 'film.clip.drum-ride.3'}]},
}
export const clipFlag = (id: ClipId): string => `clip:${id}`

/** the clip that opens the film of the gate on this matchday; null: none */
export function gateClip(o: {club: string; age: number; matchday: boolean; still: boolean; flags: Readonly<Record<string, unknown>>}): ClipId | null {
  if (!o.matchday || o.still) return null
  return (Object.keys(CLIPS) as ClipId[]).find(id => CLIPS[id].club === o.club && o.age >= CLIPS[id].from && !o.flags[clipFlag(id)]) ?? null
}
export const clipLine = (id: ClipId, t: number): string | null => CLIPS[id].lines.find(l => t >= l.at && t < l.to)?.key ?? null
