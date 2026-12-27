/**
 * LIFE · the hood — what the open neighbourhood adds to a RUSH `Level` (owner decision 23.11.2026, rule life-one-engine-hood).
 * Data only: places, the people who stand in the world, and the jobs they give. Nothing here names a club.
 */
import type {Look} from '@/lib/life/rush/level'

export type PlaceId = 'home' | 'kiosk' | 'corner' | 'school' | 'pitch' | 'ground' | /** Shared hall (places/hall.ts) */ 'hall' | /** the two shops he walks into (places/shop.ts) */ 'club-store' | 'fanlife-store' | /** the rest of the bible's neighbourhood (places/venue.ts) */ import('./places/venue').VenueId
export type PersonId = 'dad' | 'mate' | 'kiosk' | 'neighbour'
/** a job's id: the M1 job, or a story mission's id (`lib/life/hood/story`) */
export type JobId = string

/** a named place: a words key (`hood.place.*`), where it is and how near counts as "at" it */
export type HoodPlace = {id: PlaceId; key: string; x: number; z: number; r: number}
/** somebody standing in the world. `name` is the club cast's own first name, or null (the role's own word is printed instead). */
export type HoodPerson = {/** not in the street (no talk, no body); nobody is, since Dad lives (rule life-dad-lives) */ gone?: boolean; /** standing at his shoulder on a held night (district/company.ts → stayBeside): drawn, but never owns the press */ beside?: boolean; /** walking over to him or home again (district/comes.ts): where his own spot is */ from?: {x: number; z: number}; /** his chair at the table by his door (district/dadTable.ts): he sits there while nobody needs him */ seat?: {x: number; z: number; face: number}; id: PersonId; name: string | null; role: string; x: number; z: number; r: number; look: Look}
/**
 * A job is given by a person when you walk up and press talk. Its steps are the level's own steps from `from`
 * (RUSH's reach / talk / collect / goal), its pickups the level's pickups; no clock, no fail state.
 */
export type HoodJob = {id: JobId; giver: PersonId; from: number; steps: number; titleKey: string; offerKey: string; againKey: string; doneKey: string}

export type HoodMeta = {
  /** the real district the hood stands on (lib/life/hood/district): its streets, buildings and green, and the lots the rooms took. Absent, the made-up street. */
  city?: {district: import('./district/build').District; lots: import('@/lib/life/rush/level').Rect[]; /** plans this layout set beside their street: the lot each stood on before (where an older save may still put him), by how far it moved, and its door now */ /** which cut of the city this is: a save made on another cut is carried by `moved` */ layout?: number; moved?: {lot: import('@/lib/life/rush/level').Rect; dx: number; dz: number; door: {x: number; z: number}; face: {x: number; z: number}}[]; /** the cafés' terraces and the beach's umbrellas, with their sitters among the standers (district/streetSeats.ts) */ seats?: import('./district/streetSeats').StreetSeats}
  /** the cast book's people, where they stand (castPlace.ts) */
  cast?: import('./castPlace').CastSpot[]
  /** their bodies, of every age: `standers` holds only those of his years (they are solid), and a stage built from it never drew who came later */
  bodies?: readonly import('../rush/level').Stander[]
  places: HoodPlace[]
  people: HoodPerson[]
  jobs: HoodJob[]
  /** the flat behind the front door (`places/home.ts`): absent, the door is a wall */
  home?: import('./places/home').HomePlan
  /** the school behind its gate (`places/school.ts`): absent, the gate is a wall */
  yard?: import('./places/school').SchoolPlan
  /** the open court beside the second side street (places/court.ts) */
  court?: import('./places/court').CourtPlan
  /** the yard's children (they are among the level's standers too): the host takes them off the level after school hours (`crews.ts`), and the picture draws them from here */
  yardKids?: import('@/lib/life/rush/level').Stander[]
  /** everybody who comes and goes with the hour, the yard's children among them (`crews.ts`): whoever is away is off the level's standers, so a picture built meanwhile reads them here */
  crews?: import('@/lib/life/rush/level').Stander[]
  /** Shared by all clubs: the hall on the third side street, open through its doors (`places/hall.ts`, after THE WORKER's Ussishkin) */
  hall?: import('./places/hall').HallPlan
  /** the two shops on the side street nearest the ground (`places/shop.ts`): walked into off the pavement */
  shops?: Record<import('./places/shop').ShopId, import('./places/shop').ShopPlan>
  /** the rest of the bible's neighbourhood on the side streets (`places/venue.ts`): every one walked into */
  venues?: Partial<Record<import('./places/venue').VenueId, import('./places/venue').VenuePlan>>
  /** the homes the story has not come to yet (`homesShown.ts`): no sign, no name, a door that does not open. The host keeps it to his life */
  shut?: ReadonlySet<string>
  /** the bible's props in the places that were already there (`places/fixtures.ts`) */
  fixtures?: import('./places/fixtures').FixtureSpot[]
  /** the inside of the ground, beyond the gate (`places/stand.ts`): absent, the gate is a wall */
  stand?: import('./places/stand').StandPlan
  /** fixtures the renderer builds, so the level and the picture agree */
  door: {x: number; z: number}
  kiosk: {x: number; z: number}
  school: {x: number; z: number}
  pitch: {x: number; z: number; w: number; d: number}
  /** the year the street is in when the hood knows the life's birth year (`rush-render/era.ts` dresses it); absent: no era */
  year?: number | null
}
