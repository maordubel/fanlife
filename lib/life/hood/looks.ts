/**
 * LIFE · the hood — who wears what (owner, 28.11.2026: "clothes for every period; a real, human, nostalgic street").
 *
 * Pure. The asset pipeline dresses LOOKS: a face, hair and the clothes of a decade on the people's one skeleton
 * (`public/life/assets/manifest.json` → `looks.index`). This chooses the look of each key person of a life:
 *   - THE people of the story (`canon`) are the same people at every club: same face, hair and body (owner, 25.12.2026, rule
 *     life-one-face-every-club); the club gives their clothes its colours (rush-render/colour.ts clubCloth) and them their names;
 *   - a role nobody of them holds wears its archetype in the clothes of the DECADE the street is in, or the nearest earlier one;
 *   - the boy wears the look nearest his age, never an older boy's when a younger one fits.
 * Nothing is invented: no look for a role, no change (he keeps the plain body he had).
 */
import {HOOD_CAST} from './cast'

export type LookPick = {id: string; asset: string; family: 'canon' | 'universal'; club: string | null; role: string; age: number; decade: string}
export type LookRole = 'father' | 'mother' | 'hero' | 'friend' | 'kiosk' | 'neighbour'

const DECADES = ['70s', '80s', '90s', '00s', '10s', '20s']
/** how far a look's decade is from the street's: 0 for the same, then earlier decades (a man keeps last decade's coat), then later */
const decadeGap = (look: string, want: string | null) => { if (!want) return look === '80s' ? 0 : 1; const a = DECADES.indexOf(look), b = DECADES.indexOf(want); if (a < 0 || b < 0) return 9; return a === b ? 0 : a < b ? b - a : (a - b) + 3 }

export function lookFor<T extends LookPick>(index: readonly T[], o: {role: LookRole; club: string; decade: string | null; /** the hero's age (other roles: ignored) */ age?: number}): T | null {
  const mine = index.filter(r => r.role === o.role && (r.family === 'canon' || r.club === null))
  if (!mine.length) return null
  const ageGap = (r: T) => (o.role === 'hero' && typeof o.age === 'number' ? (r.age <= o.age ? o.age - r.age : (r.age - o.age) + 4) : 0)
  // the story's own people first; then THE person of the role (the hood's friend is Ofir, not Amit or Efi: rule life-cast-is-the-workers);
  // then the right age; then the right decade; the list's own order settles the rest
  const own = CANON_LOOK[o.role]
  return [...mine].sort((a, b) => Number(b.family === 'canon') - Number(a.family === 'canon') || Number(b.id === own) - Number(a.id === own) || ageGap(a) - ageGap(b) || decadeGap(a.decade, o.decade) - decadeGap(b.decade, o.decade))[0]!
}

/** the people of the hood, by the id the level gives them */
export const ROLE_OF: Readonly<Record<string, LookRole>> = {dad: 'father', mate: 'friend', kiosk: 'kiosk', neighbour: 'neighbour', mum: 'mother'}
/**
 * His mother is ONE woman (owner, 24.12.2026: "was she defined as two people, and comes as another every time?"). The cast book
 * calls her `rachel` (at home, giving a mission), a scene calls her `mum` (at the stove, at the table): both are this person,
 * in one look, on every club, in every year. Her clothes are of no decade, so no year takes her face off her.
 */
export const isMother = (id: string): boolean => id === 'mum' || id === 'rachel'
/** the canon look of the one person who IS each role in the hood, on every club (`cast.ts → canonLook`) */
export const CANON_LOOK: Readonly<Partial<Record<LookRole, string>>> = {
  father: HOOD_CAST.dad.canonLook ?? undefined, mother: HOOD_CAST.mum.canonLook ?? undefined, friend: HOOD_CAST.mate.canonLook ?? undefined,
  kiosk: HOOD_CAST.kiosk.canonLook ?? undefined, neighbour: HOOD_CAST.neighbour.canonLook ?? undefined,
}
