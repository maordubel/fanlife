/**
 * LIFE · the hood — whose face is on a drama's line. THE WORKER's own plates (`/life/art/face*.webp`) on THE WORKER's
 * club only (rule life-cast-is-the-workers); everywhere else nobody's face is borrowed and the plate shows the name's
 * initial. A plate is chosen by the hero's age where THE WORKER painted the person at several ages. Pure.
 */
import {castPlate, type CastWho} from '../../cast'

const HTA = 'hapoel-tel-aviv'
/** the family and the friends the hood's cast book also draws: one table of ages for their plates (cast.ts), so a drama
 *  line and the street never show the same person at two ages (character audit 18.12.2026: Mum switched at 32 in one, 36 in the other) */
const IN_CAST: Readonly<Record<string, CastWho>> = {rachel: 'mum', hero: 'hero', amit: 'amit', efi: 'efi', keren: 'keren'}
/** cast book id → THE WORKER's plate stems, youngest first, with the hero's age each starts at */
const PLATES: Readonly<Record<string, readonly [number, string][]>> = {
  barry: [[0, 'faceBarry']], organiser: [[0, 'faceMichel']], soko: [[0, 'faceSoko']], liron: [[0, 'faceLiron']], 'crowd-limor': [[0, 'faceLimor']],
  melamed: [[0, 'faceMelamed']], 'crowd-dudu': [[0, 'faceDudu']], freddy: [[0, 'faceFreddy']], asaf: [[0, 'faceAsaf']], 'crowd-aliza': [[0, 'faceAliza']],
  yaron: [[0, 'faceYaron']], yosef: [[0, 'faceYosef']], teacher: [[0, 'faceTeacher']], usher: [[0, 'faceUsher']], vendor: [[0, 'faceVendor']],
  shachor: [[0, 'faceShachor']], /* the kiosk's Rafi is faceOldMan: the old man of the stand is his own man */ veteran: [[0, 'faceSupporterB']], uli: [[0, 'faceDriver']],
}
export function dramaFace(club: string, who: string, age: number): string | null {
  if (club !== HTA) return null
  const c = IN_CAST[who]
  if (c) return castPlate(club, c, age)
  const p = PLATES[who]
  if (!p) return null
  let stem = p[0]![1]
  for (const [from, s] of p) if (age >= from) stem = s
  return `/life/art/${stem}.webp`
}
