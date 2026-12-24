/** The same room, before tip-off, after the crowd has gone, and remembered from the street. */
export type HallShot = 'door' | 'baseline' | 'bank' | 'chairs' | 'desk' | 'shirts' | 'memory'
export type HallFrame = {year: number; night?: boolean; shot?: HallShot; scene?: HallShot; crest?: string | null}
export function hallShot(line: string | null, outside: boolean): HallShot | undefined {
  const match = line?.match(/^story\.[ms]\.([^.]+)\.(.+)$/)
  if (!match) return
  const [, mission, part] = match
  switch (mission) {
    case 'hall-the-door': return outside || !['end','aftermath','z'].includes(part!) ? 'door' : 'baseline'
    case 'hta-another-home': return outside || !['end', 'aftermath', 'c', 'z'].includes(part!) ? 'door' : 'bank'
    case 'hall-last-hands': case 'bio-hall': case 'found-morning': return 'chairs'
    case 'hall-guarantor': case 'found-yeses': return 'desk'
    case 'hall-sixteen': return 'shirts'
    case 'found-whistle': return part === 'aftermath' ? 'bank' : 'shirts'
    case 'm19-ghost-hall': return 'memory'
    // The interview happens walking outside, the design work in the workshop.
    case 'hall-on-air': case 'hall-small-to-sew': return part === 'aftermath' ? 'memory' : undefined
  }
}
export function hallMood(frame: HallFrame, original: boolean) {
  const {year} = frame
  const shot = frame.shot ?? frame.scene
  const memory = shot === 'memory' || (original && (year > 2006 || year < 1980) && (!shot || shot === 'bank'))
  const era = memory && original ? 2005 : year
  // people sit in the hall for a game, not on any morning he walks in (rule life-ground-empty)
  const packed = !memory && shot === 'bank'
  return {memory, era, packed}
}
/** Legacy scripts marked these visits as school before the street had a shared basketball entrance. */
/** a matchday played in the hall: the football ground is not where the noise is */
export const HALL_NIGHTS: readonly string[] = ['hta-another-home', 'hta-cup-stall']
export function hallVisit(mission: string | undefined) {
  switch (mission) {
    case 'hall-the-door': case 'hall-last-hands': case 'bio-hall': case 'hta-another-home':
    case 'hall-guarantor': case 'hall-sixteen': case 'found-morning': case 'found-yeses': case 'found-whistle':
      return hallShot('story.m.' + mission + '.offer', false)
    default: return undefined
  }
}
