/**
 * LIFE · the hood — THE CITY PROFILE (round 5; owner, 8.12.2026: "make the map the map of the game's city and of the real
 * stadium area, a neighbourhood that really recalls the city: in Tel Aviv you see the sea, in Athens the Acropolis, in
 * Piraeus the port, in Mostar the bridge; a deeper connection between the story, the city and the picture").
 *
 * One profile per core club (`city/<club>.ts`), data only: the real city and district, the real geography round the ground
 * (sea, river, port, hills, park), the real ground (its name by era, its rough shape and the way its pitch lies, its stands
 * and their sourced names) and 3–8 landmarks a supporter there sees or knows, each with how it looks in each decade.
 * Positions are latitude and longitude as the cited article gives them, rounded; every fact carries its sources and a
 * confidence (rule: facts carry a source and a confidence; 3 = the article states it, 2 = the article's map or a second
 * reading, 1 = approximate, drawn only as the illustration's frame). Nothing is invented: a thing with no source is not
 * in a profile.
 *
 * The family's own street is fiction (the level). Where it stands is a DESIGN choice (`home.basis: 'design'`): a real
 * district on the side of the ground the street is drawn from, so the walk to the ground goes the real way and the
 * landmarks stand where they really stand from it. The words (every name, every decade's look) live in `city-words.ts`.
 */

export type LatLon = readonly [lat: number, lon: number]
export type Source = {publisher: string; url: string}
export type Sourced = {confidence: 1 | 2 | 3; sources: readonly Source[]}

/** a span of years (inclusive); absent ends are open */
export type Years = {from?: number; to?: number}

/** the shapes a landmark is drawn in, on the map and on the street's horizon (`glyphs.ts`), the same drawing for both */
export const GLYPHS = [
  'acropolis', 'hill', 'chapelHill', 'crossHill', 'mountain', 'clock', 'belltower', 'spire', 'minaret', 'mosque', 'archBridge',
  'suspension', 'cranes', 'hammerhead', 'ferry', 'fortress', 'tower', 'towers', 'tvtower', 'bunker', 'lighthouse', 'dome',
  'archRoof', 'market', 'necropolis', 'walledTown', 'pyramids', 'concertHall', 'groves', 'palace', 'shrine', 'promenade',
] as const
export type Glyph = typeof GLYPHS[number]

/** how a landmark stands in a span of years: up, rising (scaffold, half built), a ruin, gone (or not yet there) */
export type LandmarkState = 'standing' | 'rising' | 'ruin' | 'gone'
export type LandmarkLook = Years & {state: LandmarkState}

export type CityLandmark = Sourced & {
  id: string
  glyph: Glyph
  at: LatLon
  /** its real height over the ground round it, in metres (sets its size on the horizon) */
  height: number
  /** how it looks by year, in order; a year outside every span is `gone` */
  looks: readonly LandmarkLook[]
  /** drawn on the street's horizon as well as the map (false: the map only: too low or too far to be seen) */
  horizon: boolean
  /** lit after dark (floodlit, a lighthouse, a lit tower) */
  lit?: boolean
  /** the city's own sign, the one thing that says this city at a glance: drawn large on the street's horizon, like the owner's painted backdrops */
  hero?: boolean
}

export type Water =
  | (Sourced & {kind: 'sea'; id: string; /** the compass bearing from the ground toward the open water */ toward: number; /** km from the ground to the shore along it */ shore: number})
  | (Sourced & {kind: 'river'; id: string; /** a point on it */ through: LatLon; /** the compass bearing it flows toward, there */ course: number; /** metres across */ width: number})

export type Feature = Sourced & {kind: 'port' | 'hill' | 'park'; id: string; at: LatLon; /** km across (hills, parks) */ size?: number}

export type Stand = Sourced & {/** the real side of the ground it stands on; null: the source names it but not its side */ side: 'n' | 's' | 'e' | 'w' | null; years?: Years}
export type GroundEra = Sourced & Years & {id: string; at: LatLon; /** the pitch's long axis, compass degrees (0–180); null: not sourced, drawn across the street */ axis: number | null
  shape: 'box' | 'bowl' | 'track'; stands: readonly (Stand & {id: string})[]}

export type CityHome = Sourced & {id: string; at: LatLon; /** `design`: the family's street is fiction; the district is real and on this side of the ground */ basis: 'design' | 'source'}

export type CitySound = {
  /** the city's own air under the street: the sea's wash, a river, or the town alone */ bed: 'sea' | 'river' | null
  /** what calls across it now and then, each in its years: a ship's horn, a tram's bell, church bells, gulls */
  calls: readonly (Years & {kind: 'horn' | 'tram' | 'bells' | 'gulls'})[]
}

export type CityProfile = {
  club: string
  /** the city's word key stem (`city.<id>`), and the district the ground stands in */ city: string
  district: string
  home: CityHome
  /** the ground by era, in order (the club's grounds over the years) */ grounds: readonly GroundEra[]
  water: readonly Water[]
  features: readonly Feature[]
  landmarks: readonly CityLandmark[]
  sound: CitySound
  /** the street names the game already shows for this city, and where (none: the story names no street) */
  streets: readonly {name: string; where: string}[]
}
