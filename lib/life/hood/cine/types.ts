/**
 * LIFE · CINE — the film system's data (pure). A FILM is a list of SHOTS; a shot is a camera path (eye and aim keys, a
 * lens, eased, never a snap inside a shot), the ACTORS it casts with their paths and gestures, a window of the MATCH
 * clock, the CROWD's mood on beats, its SOUND (a bed and cues) and its LINES (captions, always on). The picture obeys
 * the data (`rush-render/cine/*`); the data never reads the picture.
 */
import type {V3, SpotId, GroundKind} from './place'
import type {Climax, Want} from './night'

export type CineId = 'open' | 'first-match' | 'first-away' | 'cup-final' | 'dream-dies' | 'derby' | 'last-away'
/** who is in a film: the boy (any age), his father, his friend, a child beside them, people of the crowd */
export type ActorId = 'hero' | 'dad' | 'mate' | 'kid' | 'stranger' | 'radio' | 'vendor'
export type Role = 'hero' | 'father' | 'friend' | 'child' | 'stranger'
export type Mood = 'neutral' | 'warm' | 'smile' | 'laugh' | 'worried' | 'proud' | 'surprised'
/**
 * What a body does. `carry`/`ride`: the boy up on his father's shoulders (the rider is placed on the carrier's neck);
 * `lift`/`lifted`: thrown up at a goal; `hug`/`hugged`: held; `hold`/`held`: hand in hand; `arms`: both arms up;
 * `clap`; `point`; `shoulder`: a hand on the other's shoulder; `down`: head down; `scarf`: the scarf held up;
 * `look`: up at it all; `bend`: ducking; `radio`: a radio at the ear; `programme`: a rolled programme held up.
 */
export type Gest = 'still' | 'walk' | 'carry' | 'ride' | 'lift' | 'lifted' | 'hug' | 'hugged' | 'hold' | 'held' | 'arms' | 'clap' | 'point' | 'shoulder' | 'down' | 'scarf' | 'look' | 'bend' | 'radio' | 'programme'
/** a point of the world a shot names: a place, a person, the ball, the scorer, or a fixed point */
export type Target = SpotId | ActorId | 'ball' | 'scorer' | V3
export type Aim = {of: Target; d?: V3}
/** a camera key: at `at` (0..1 of the shot) the eye is here, it looks there, through this lens (vertical degrees) */
export type CamKey = {at: number; eye: Aim; look: Aim; fov: number}
/** an actor in a shot: where he is ([at, x, z] keys, eased), which way he faces (an angle or a target) and what he does ([at, gesture, mood]) */
export type Act = {path: readonly (readonly [number, number, number])[]; face?: number | Target; g: readonly (readonly [number, Gest, Mood?])[]; /** looks at (head and eyes) */ eyes?: Target}
/** the crowd, by beats: murmur (a sway), sing (a bounce on the beat, scarves up), tense (still, leaning), rise (on its toes),
 *  erupt (arms up, jumping, flares where allowed), silence (heads down, still), leave (thinning out) */
export type CrowdMood = 'murmur' | 'sing' | 'tense' | 'rise' | 'erupt' | 'silence' | 'leave'
/** [at, our crowd's mood, theirs (the far end, or the whole ground round an away pen)] */
export type CrowdKey = readonly [number, CrowdMood, CrowdMood?]
export type Bed = {name: string; level: number}
export type Shot = {
  /** what the shot is (a contact sheet labels it; a test can find the reveal, the goal, the celebration) */
  beat: Beat; dur: number; cam: readonly CamKey[]
  /** handheld (0 none … 1 shaky), a shake on an impact at second `at` */
  hand?: number; shake?: {at: number; k: number}
  acts: Partial<Record<ActorId, Act>>
  /** the match clock over this shot: [from, to] seconds (see match.ts) */
  match?: readonly [number, number]
  crowd: readonly CrowdKey[]
  bed?: Bed; cues?: readonly (readonly [number, string])[]
  /** the lines on the glass ([second, words key]); each holds until the next or the cut */
  lines?: readonly (readonly [number, string])[]
  /** the night's card on the glass in this shot (only after the whistle, only if the archive has the night) */
  card?: boolean
  /** the frame a reduced-motion still is taken at (0..1) */
  still?: number
  /** the hour is night, the floodlights on (default); `dusk`: the walk to the ground */
  light?: 'dusk' | 'night'
}
export type Beat = 'arrive' | 'shoulders' | /** the scarf goes on him, in Dad's hands (reveal.ts) */ 'scarf' | 'radio' | 'welcome' | 'gate' | 'turnstile' | 'step' | 'climb' | 'reveal' | 'display' | 'play' | 'buildup' | 'goal' | 'against' | 'miss' | 'whistle' | 'erupt' | 'lift' | 'hug' | 'silence' | 'stay' | 'chant' | 'room' | 'card' | 'walk-home' | 'home'
export type CastRow = {id: ActorId; role: Role; age: number; scarf: boolean; /** the film second the scarf goes on (before it: not there). The scarf given IN the film (reveal.ts, the first match) */ scarfAt?: number; /** a supporter's coat over it (the away end in winter, the old man) */ coat?: boolean}
export type CineFilm = {
  id: CineId; /** the chapter whose last step it follows (null: the hook) */ after: string | null
  /** what goal the night is about, and what the archive lets the film show (night.ts) */ want: Want; climax: Climax
  ground: GroundKind; /** his age in this film */ age: number; cast: readonly CastRow[]; shots: readonly Shot[]
  /** the night's card, when the archive has the night (printed as recorded) */ card: {on: string | null; year: number; title: string} | null
  /** flares may burn in the stand (the era and the club allow it) */ flares: boolean
  /** 'docu': the prologue, graded and slated as a documentary */ style?: 'docu' | 'film'
  /** no archive row for this night: what is on screen is as he remembers it, and the glass says so */ remembered?: boolean
}
/** what a film is built from: the archive night of its chapter (READY or nothing), the club, the year, what he wears */
export type CineCtx = {night: import('@/lib/life/universal/types').ArchiveRef | null; club: string; /** the year of the night (from his birth year), for the ground and the flares; null: unknown */ year: number | null; /** he has the scarf by now and wears it */ scarf: boolean}
