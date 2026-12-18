/**
 * LIFE · the hood — whose face is on a drama's line. THE WORKER's own plates (`/life/art/face*.webp`) on THE WORKER's
 * club only (rule life-cast-is-the-workers); everywhere else nobody's face is borrowed and the plate shows the name's
 * initial. A plate is chosen by the hero's age where THE WORKER painted the person at several ages. Pure.
 */
const HTA = 'hapoel-tel-aviv'
/** cast book id → THE WORKER's plate stems, youngest first, with the hero's age each starts at */
const PLATES: Readonly<Record<string, readonly [number, string][]>> = {
  barry: [[0, 'faceBarry']], organiser: [[0, 'faceMichel']], soko: [[0, 'faceSoko']], liron: [[0, 'faceLiron']], 'crowd-limor': [[0, 'faceLimor']],
  melamed: [[0, 'faceMelamed']], 'crowd-dudu': [[0, 'faceDudu']], freddy: [[0, 'faceFreddy']], asaf: [[0, 'faceAsaf']], 'crowd-aliza': [[0, 'faceAliza']],
  yaron: [[0, 'faceYaron']], yosef: [[0, 'faceYosef']], teacher: [[0, 'faceTeacher']], usher: [[0, 'faceUsher']], vendor: [[0, 'faceVendor']],
  shachor: [[0, 'faceShachor']], /* the kiosk's Rafi is faceOldMan: the old man of the stand is his own man */ veteran: [[0, 'faceSupporterB']], uli: [[0, 'faceDriver']],
  amit: [[0, 'faceAmit'], [12, 'faceAmit90'], [30, 'faceAmit40']], efi: [[0, 'faceEfi'], [14, 'faceEfi96'], [30, 'faceEfi44']],
  keren: [[0, 'faceKeren'], [12, 'faceKeren90'], [30, 'faceKeren40']], rachel: [[0, 'faceRachel'], [12, 'faceRachel90'], [36, 'faceRachel60']],
  hero: [[0, 'facePogi'], [12, 'faceHero90'], [28, 'facePogi32'], [36, 'facePogi40'], [44, 'facePogi47']],
}
export function dramaFace(club: string, who: string, age: number): string | null {
  if (club !== HTA) return null
  const p = PLATES[who]
  if (!p) return null
  let stem = p[0]![1]
  for (const [from, s] of p) if (age >= from) stem = s
  return `/life/art/${stem}.webp`
}
