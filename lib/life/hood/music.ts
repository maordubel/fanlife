/**
 * LIFE · the hood — the music director (owner, 6.12.2026: "take the soundtrack from the music I made; in the background,
 * not loud, to complete the atmosphere and help the story be told; divided by missions and by places; slow or rhythmic
 * by the type of mission").
 *
 * Pure: which of the owner's tracks (public/life/music, encoded by .github/workflows/life-music.yml) plays now, and how
 * loud, from where he stands, the town, the hour, the mission and what is on the screen. The player
 * (`components/clubs/life/sound.ts → LifeSound.music`) streams the file and crossfades; nothing here touches audio.
 *
 * The mix: the files are normalised to about -20 LUFS; at level 1 the music bus plays them at MUSIC_BUS (about -16 dB),
 * which sits them under the street's own air and well under the game's cues and voices. Under talk the music steps back, under a film it is gone,
 * and in the stand it is always below the crowd.
 */
import type {LifeTown} from '@/lib/life/flowArtSpec'
import {isDark, wrapDay} from './daylight'

export const MUSIC_TRACKS = ['cobblestone-pursuit', 'daysounds', 'third-table', 'way-to-syntagma', 'hustle', 'vocal-background', 'street-match-point', 'greek-vibe', 'daybyday',
  // the second album (owner, 18.12.2026: "weave every piece of music we have in wisely, so the script and the play pass
  // as they should: the film experience, the story experience")
  'maps-of-copper-and-clay', 'steps-to-the-terrace', 'cobblestones-and-saltwater', 'against-the-concrete-wall'] as const
export type MusicTrack = typeof MUSIC_TRACKS[number]
/** files in public/life/music/manifest.json the director never chooses, each with its reason (none today: every track
 *  of both albums is woven in; tests/life-sound-mix.test.ts holds the two lists against the manifest) */
export const MUSIC_UNUSED: Readonly<Record<string, string>> = {}
/** the tracks whose sound is Greek: heard only in a Greek town, and at Rafi's kiosk on every club (his radio, GOLD 02) */
export const GREEK_TRACKS: readonly MusicTrack[] = ['greek-vibe', 'way-to-syntagma']

/** where he is, as the score hears it */
export type MusicPlace = 'home' | 'street' | 'kiosk' | 'school' | 'hall' | 'stand' | 'away'
/** what the mission feels like: slow for family, memory, aftermath and quiet scenes; rhythmic for preparation and match
 *  days; urgent for chases, runs and anything against a clock; talk for a mission that is mostly words */
export type MusicMood = 'slow' | 'rhythmic' | 'urgent' | 'talk'
/**
 * The story's own moments, which outrank place and mood (the edit's payoff before the story's, rule life-beat-writing):
 * - `map`: the map, the notebook, the album: looking back over the town, its old streets ("Maps of Copper and Clay").
 * - `drama`: a conversation with a choice in it; also the miss and the wall: life pushes back ("Against the Concrete Wall").
 * - `payoff`: a mission done, a chapter card, the end of a life: the climb that was worth it ("Steps to the Terrace").
 */
export type MusicMoment = 'map' | 'drama' | 'payoff'

/** the player's step on the settings page as a level: 1 at full, a third of it (10 dB less) at low, nothing at none. In a straight
 *  line low was 5 dB under full, and nobody could tell them apart (owner, 31.12.2026: "I put it on low or on none, and nothing changes") */
export const musicGain = (v: number): number => { const k = Math.max(0, Math.min(0.8, v)) / 0.8; return k * k }
/** the music bus at level 1 (linear gain): about -16 dB. (31.12.2026, "it is too loud": 4 dB down at full.) Measured 23.12.2026 after the owner's "the soundtrack is too
 *  strong": at 0.32 the score stood level with the street's own air (-32 against -30 LUFS) and 14 dB over a quiet room; now it is
 *  about 8 dB under the street, and 20 dB under a voice (-18 LUFS) before it ducks */
export const MUSIC_BUS = 0.078
/** a place or mission change crossfades in this many seconds (2-4 s) */
export const FADE = {place: 3, mission: 2.4, duck: 0.6} as const
/** re-entering the same zone within this many seconds keeps the track where it was, never restarts it */
export const RESUME_S = 30

/** the towns whose own sound is Greek: "greek vibe" only there */
const GREEK: ReadonlySet<LifeTown> = new Set<LifeTown>(['ath'])

export type MusicIn = {
  place: MusicPlace
  town: LifeTown
  /** minutes of the day */
  clock: number
  /** the story day number (so free roaming alternates its two day tracks day by day, never minute by minute) */
  dayIx: number
  matchday: boolean
  /** the open mission's mood, or null when he roams free */
  mood: MusicMood | null
  /** a conversation is open */
  talking: boolean
  /** a film is playing (it has its own sound) */
  film: boolean
  /** the stand's crowd is up (0..1): the music is always under it */
  crowd: number
  /** a full panel (map, bag, pause) is over the street */
  covered: boolean
  /** the story's moment, when one is on the screen (outranks place and mood) */
  moment?: MusicMoment | null
  /** an act in the street is open: its own track (acts3d/film.ts → SCORE), over place, mood and moment */
  act?: MusicTrack | null
  /** the player's music volume, 0..1 (settings) */
  volume: number
  /** reduced motion / quiet: everything a little softer */
  quiet: boolean
}
export type MusicOut = {track: MusicTrack | null; /** linear gain for the music bus */ level: number; /** seconds of crossfade or duck */ fade: number}

/** a mission's mood from its challenge and id, when the story gives none (the story's own `music` mood wins) */
export function moodOf(o: {id?: string | null; challenge?: string | null; music?: MusicMood | null}): MusicMood {
  if (o.music) return o.music
  const c = o.challenge ?? ''
  if (c === 'timed' || c === 'sneak' || c === 'carry' || c === 'chase') return 'urgent'
  if (c === 'promise' || c === 'find') return 'rhythmic'
  const id = (o.id ?? '').toLowerCase()
  if (/(chase|run|race|late|escape|police|rush|steal|heist)/.test(id)) return 'urgent'
  if (/(match|derby|away|final|kick|ticket|banner|flare|chant|prepar|bus|train)/.test(id)) return 'rhythmic'
  if (/(talk|ask|tell|letter|visit|interview)/.test(id)) return 'talk'
  return 'slow'
}

/** the track for the place and mood, before any ducking */
export function pick(i: Pick<MusicIn, 'place' | 'town' | 'clock' | 'dayIx' | 'matchday' | 'mood' | 'talking' | 'moment'>): MusicTrack {
  const greek = GREEK.has(i.town), m = wrapDay(i.clock), night = isDark(m)
  // the story's moments first: a chase still keeps its own beat under a choice
  if (i.moment === 'payoff') return 'steps-to-the-terrace'
  if (i.moment === 'map') return 'maps-of-copper-and-clay'
  if (i.moment === 'drama' && i.mood !== 'urgent') return 'against-the-concrete-wall'
  // Rafi's kiosk always has his Greek music on, on every club, talking or not (GOLD 02: every open visit; lowered under
  // the words, never another track): only a chase running past drowns it
  if (i.place === 'kiosk' && i.mood !== 'urgent') return 'greek-vibe'
  // words: the vocal bed, low, unless a chase is running (then the chase keeps going under the shouting)
  if (i.talking && i.mood !== 'urgent') return 'vocal-background'
  // a chase in the streets: the cobbles one day, the cobbles down to the sea the next (two chases never sound the same)
  if (i.mood === 'urgent') return i.matchday || i.place === 'stand' ? 'street-match-point' : i.place === 'street' || i.place === 'away' ? (i.dayIx % 2 ? 'cobblestones-and-saltwater' : 'cobblestone-pursuit') : 'hustle'
  // the road to an away ground: Syntagma in a Greek town, the coast road elsewhere; the walk up to the ground on a match day
  if (i.mood === 'rhythmic') return i.place === 'away' ? (greek ? 'way-to-syntagma' : 'cobblestones-and-saltwater') : i.matchday ? (m < 16 * 60 ? 'steps-to-the-terrace' : 'street-match-point') : 'hustle'
  if (i.mood === 'talk') return i.place === 'kiosk' ? 'third-table' : 'vocal-background'
  if (i.mood === 'slow') return i.place === 'kiosk' || (night && i.place !== 'home') ? 'third-table' : 'daybyday'
  // free roaming
  if (i.place === 'away') return greek ? 'way-to-syntagma' : 'cobblestones-and-saltwater'
  if (i.place === 'stand' || (i.matchday && m >= 16 * 60 && m <= 21 * 60 + 45)) return 'street-match-point'
  // match day, before the gates open: the town walks up to the ground
  if (i.matchday && m >= 11 * 60 && i.place === 'street') return 'steps-to-the-terrace'
  // a teenager's hall: the concrete wall, every other day (the hustle the rest)
  if (i.place === 'hall') return i.dayIx % 2 ? 'against-the-concrete-wall' : 'hustle'
  if (i.place === 'home') return 'daybyday'
  if (i.place === 'kiosk') return 'third-table'
  if (night) return 'third-table'
  if (greek && i.place === 'street') return i.dayIx % 2 ? 'greek-vibe' : 'daysounds'
  return i.dayIx % 2 ? 'daybyday' : 'daysounds'
}

/** what plays and how loud: the director */
export function direct(i: MusicIn): MusicOut {
  const vol = musicGain(i.volume) * (i.quiet ? 0.7 : 1)
  if (vol <= 0) return {track: null, level: 0, fade: FADE.duck}
  const track = i.act ?? pick(i)
  // a film has its own sound: the music waits underneath, silent, and comes back where it was
  if (i.film) return {track, level: 0, fade: FADE.duck}
  let k = 1
  if (track === 'vocal-background') k *= 0.55
  else if (i.talking) k *= 0.45
  // the map's own music is the screen's: it is not pushed under the panel like the street's is
  if (i.covered && i.moment !== 'map' && i.moment !== 'payoff') k *= 0.5
  // never louder than the crowd: in the stand the crowd owns the air
  if (i.crowd > 0) k *= Math.max(0.15, 1 - i.crowd * 1.4)
  if (m0(i.clock)) k *= 0.8
  return {track, level: MUSIC_BUS * vol * k, fade: i.talking ? FADE.duck * 2 : i.mood ? FADE.mission : FADE.place}
}
/** deep in the night the score is softer, like the street */
const m0 = (clock: number) => { const m = wrapDay(clock); return m > 22 * 60 + 30 || m < 5 * 60 }

/**
 * The 30-second memory: a track left less than RESUME_S ago is resumed at its place, not restarted. The player calls
 * `resumeAt` when it switches a track on, and `left` when it switches one off.
 */
export type MusicMemory = Record<string, {at: number; pos: number}>
export function left(mem: MusicMemory, track: MusicTrack, now: number, pos: number): MusicMemory { return {...mem, [track]: {at: now, pos}} }
export function resumeAt(mem: MusicMemory, track: MusicTrack, now: number): number {
  const r = mem[track]
  return r && now - r.at <= RESUME_S ? r.pos : 0
}

/** the place as the score hears it, from what the street knows */
export function musicPlace(o: {inHome: boolean; inSchool: boolean; inStand: boolean; nearKiosk: boolean; inHall?: boolean; away?: boolean}): MusicPlace {
  if (o.away) return 'away'
  if (o.inStand) return 'stand'
  if (o.inHome) return 'home'
  if (o.inHall) return 'hall'
  if (o.inSchool) return 'school'
  if (o.nearKiosk) return 'kiosk'
  return 'street'
}

/** the story's moment from what is on the screen: the map and its books, a choice, a miss or the wall, a payoff, the end */
export function musicMoment(screen: string, drama: boolean, ending: boolean): MusicMoment | null {
  if (ending || screen === 'jobdone' || screen === 'story') return 'payoff'
  if (screen === 'map' || screen === 'notebook' || screen === 'album') return 'map'
  if (screen === 'missed' || screen === 'spray' || (screen === 'dialogue' && drama)) return 'drama'
  return null
}
