/**
 * LIFE · the hood — WHAT THE WORLD SHOWS, AND WHEN IT COMES IN (owner, 8.12.2026: "the story and the experience must be
 * perfectly synchronised. If there is a mission to wear a scarf, you must not see the scarf before it. Keep the moments
 * of revelation as part of the experience."). Pure.
 *
 * ONE source of truth for every thing the story gives at a moment. For each thing: what brings it in (the keep a
 * chapter's aftermath lands, the first sticker off the pavement), and from then on how the world shows it (on him, in
 * his room, in the bag, in the cupboard, the album chip). Everything that shows a thing asks `has` / `worldShows`;
 * nothing reads `keeps` for itself to decide whether a thing is on screen. A thing given away is gone from every
 * surface the same frame (the scarf over the steps at eighteen), and comes back with the chapter that returns it.
 *
 * And the moment itself: when a thing comes in, `revealShots` is the beat that stages it (a push-in on the hands, the
 * thing on him, a sound, one line, the HUD stamp), and the first time he wears it, a 2-second orbit so he sees himself
 * in it. A chapter that already films the hands (the-scarf, first-shirt, with-dad: film.ts) keeps its film as the beat;
 * only the look at himself is added after it. The frames are FilmFrames, so the stage plays them like any film; when the
 * cine system (lib/life/hood/cine) lands, `revealFrame` is the one function to swap.
 */
import type {FilmCam, FilmFrame, FilmId, FilmPose, FilmWorld} from './film'
import type {StoryEvent, StoryState} from './story/types'
import type {CineId} from './cine/types'

export type RevealId = 'scarf' | 'shirt' | 'stub' | 'album' | 'poster' | 'drawer' | 'window-shirt' | 'key'
/** where a thing can be seen once it is his */
export type Surface = 'wear' | 'room' | 'bag' | 'cupboard' | 'hud'
export type Reveal = {
  id: RevealId
  /** the keeps that bring it in (any one of them); the album also comes in with its first sticker */
  keeps: readonly string[]
  /** the chapter that gives it first, for the record and the tests (null: the street gives it, not a chapter) */
  mission: string | null
  /** the chapter's own film already stages the hands (film.ts): the beat is that film, then the look at himself */
  film: FilmId | null
  /** the night's staged film (cine) puts it on him instead, at the ground: the street film is then left out */
  cine?: CineId
  /** he wears it: the first time, he sees himself in it */
  wear: boolean
  /** the first scarf, the first shirt, the first stub, the album's first sticker: a longer beat */
  big: boolean
  surfaces: readonly Surface[]
  /** the sound the beat opens on (sfx.ts) */
  cue: string
}

export const REVEALS: readonly Reveal[] = [
  {id: 'scarf', keeps: ['scarf'], mission: 'first-noise', film: 'the-scarf', cine: 'first-match', wear: true, big: true, surfaces: ['wear', 'room', 'bag', 'cupboard'], cue: 'stamp-new'},
  {id: 'shirt', keeps: ['shirt'], mission: 'six-short', film: 'first-shirt', wear: true, big: true, surfaces: ['wear', 'room', 'bag', 'cupboard'], cue: 'stamp-new'},
  {id: 'stub', keeps: ['ticket'], mission: 'the-way-in', film: 'with-dad', wear: false, big: true, surfaces: ['room', 'bag', 'cupboard'], cue: 'stamp-new'},
  {id: 'album', keeps: ['album'], mission: null, film: null, wear: false, big: true, surfaces: ['hud', 'bag'], cue: 'sticker'},
  {id: 'drawer', keeps: ['drawer-memory', 'drawer-drawing'], mission: 'f01-drawer', film: null, wear: false, big: false, surfaces: ['bag', 'cupboard'], cue: 'pickup'},
  {id: 'window-shirt', keeps: ['window-shirt'], mission: 'f03-window', film: null, wear: false, big: false, surfaces: ['bag', 'cupboard'], cue: 'pickup'},
  {id: 'poster', keeps: ['poster', 'the-poster', 'poster-card', 'smeared-poster'], mission: 'dads-hero', film: null, wear: false, big: false, surfaces: ['room', 'bag', 'cupboard'], cue: 'pickup'},
  {id: 'key', keeps: ['the-key'], mission: 'the-key', film: null, wear: false, big: false, surfaces: ['bag', 'cupboard'], cue: 'pickup'},
]
const BY_ID = new Map(REVEALS.map(r => [r.id, r]))
export const revealById = (id: RevealId): Reveal => BY_ID.get(id)!
/** which reveal a keep belongs to (null: a keep of its own, shown only on the shelf it lands on) */
export const revealOfKeep = (keep: string): Reveal | null => REVEALS.find(r => r.keeps.includes(keep)) ?? null

/** the flag that says a thing's moment has been staged once in this life (a thing that comes back is not revealed twice) */
export const revealFlag = (id: RevealId) => `reveal:${id}`

type Life = Pick<StoryState, 'keeps' | 'done' | 'age'>
/**
 * The album is in his hands from the first sticker he picks up off the pavement; it is the album of "the missing square"
 * at ten, and it is gone the day he sells it (too-dear drops it) until a later chapter gives it back.
 */
export function albumHeld(s: Pick<StoryState, 'keeps' | 'done'>, cards: number): boolean {
  if (s.keeps.includes('album')) return true
  if (s.done.includes('missing-square')) return false
  return cards > 0
}

/** is it his now? */
export function has(s: Pick<StoryState, 'keeps' | 'done'>, id: RevealId, o: {cards?: number} = {}): boolean {
  if (id === 'album') return albumHeld(s, o.cards ?? 0)
  return revealById(id).keeps.some(k => s.keeps.includes(k))
}

/** the posters on his walls: none before the first one a chapter gives him; after it, one more every four years, never more than five */
export function postersOf(s: Life): number {
  const own = s.keeps.filter(k => revealById('poster').keeps.includes(k)).length
  if (!own) return 0
  return Math.min(5, own + Math.floor(Math.max(0, s.age - 14) / 4))
}

/** what the world shows of the things the story gives, in one object (the stage, the room, the bag, the HUD read this) */
export type WorldShows = {
  hero: {scarf: boolean; shirt: boolean}
  /** the scarf is his (on him or on the bedpost) */
  scarf: boolean
  shirt: boolean
  stub: boolean
  album: boolean
  posters: number
}
export function worldShows(s: Life, o: {/** he has chosen to wear the scarf (the bag's toggle) */ wearing: boolean; cards: number}): WorldShows {
  const scarf = has(s, 'scarf'), shirt = has(s, 'shirt')
  return {hero: {scarf: scarf && o.wearing, shirt}, scarf, shirt, stub: has(s, 'stub'), album: has(s, 'album', {cards: o.cards}), posters: postersOf(s)}
}

/** the things a resolution brought in for the first time in this life (by its `kept` events), in the order they came */
export function revealsIn(events: readonly StoryEvent[], flags: Readonly<Record<string, unknown>>): Reveal[] {
  const out: Reveal[] = []
  for (const e of events) {
    if (e.k !== 'kept') continue
    // the first ticket, heard from outside: whole in his pocket, so there is no stub to stage
    if (e.id === 'ticket' && flags['story:witness:the-way-in'] === 'heard-outside') continue
    const r = revealOfKeep(e.id)
    if (r && r.id !== 'album' && !flags[revealFlag(r.id)] && !out.includes(r)) out.push(r)
  }
  return out
}

/* ── the beat ─────────────────────────────────────────────────────────────────────────────────────────────────────────
 * Two parts, each a shot: HANDS (a push-in on his hands and chest; a worn thing is not there, and then it is) and SELF
 * (the first time he wears it: the camera goes once round him, two seconds, and he looks down at it and up). A thing he
 * holds gets a third, short shot of his face. A chapter whose film already stages the hands plays SELF alone after it. */
export type RevealPart = 'hands' | 'self' | 'face'
export type RevealShot = {part: RevealPart; dur: number; caption: string | null}
/** the line on the glass and the HUD stamp of each thing: words in `reveal-words.ts` */
export const revealCaption = (id: RevealId) => `hood.reveal.${id}.line`
export const revealStamp = (id: RevealId) => `hood.reveal.${id}.stamp`
export const revealStampSub = (id: RevealId) => `hood.reveal.${id}.sub`
export const revealSelf = (id: RevealId) => `hood.reveal.${id}.self`
export const revealWords = (id: RevealId): string[] => [revealCaption(id), revealStamp(id), revealStampSub(id), ...(revealById(id).wear ? [revealSelf(id)] : [])]

/** the shots of a thing's beat; `filmed`: the chapter's film has just staged its hands */
export function revealShots(id: RevealId, filmed = false): RevealShot[] {
  const r = revealById(id), k = r.big ? 1.45 : 1
  const hands: RevealShot = {part: 'hands', dur: 1.7 * k, caption: revealCaption(id)}
  const self: RevealShot = {part: 'self', dur: r.big ? 2.6 : 2.0, caption: revealSelf(id)}
  const face: RevealShot = {part: 'face', dur: 1.3 * k, caption: null}
  if (r.wear) return filmed ? [self] : [hands, self]
  return filmed ? [] : [hands, face]
}
export const revealLength = (shots: readonly RevealShot[]): number => shots.reduce((n, s) => n + s.dur, 0)

/** the frame a reveal's film id is given: the stage reads a film frame's id only to know the goal and the shirt's own film */
export const REVEAL_FRAME_ID = 'reveal' as unknown as FilmId

const ease = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const camAt = (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov: number, near?: number): FilmCam => ({x, y, z, lx, ly, lz, fov, ...(near ? {near} : {})})

/**
 * The frame at second `t` of a reveal (clamped). He stands where he is, facing the way the world gives (`toward`); the
 * camera does the moving. `small`: a child, so the chest is lower.
 */
export function revealFrame(id: RevealId, shots: readonly RevealShot[], t: number, w: FilmWorld, prevShot = -1): FilmFrame {
  const total = revealLength(shots), tt = Math.max(0, Math.min(t, total - 1e-4))
  let i = 0, t0 = 0
  while (i < shots.length - 1 && tt >= t0 + shots[i]!.dur) { t0 += shots[i]!.dur; i++ }
  const s = shots[i]!, k = w.still ? 1 : Math.max(0, Math.min(1, (tt - t0) / s.dur)), e = ease(k)
  const dx = w.toward.x - w.hero.x, dz = w.toward.z - w.hero.z, n = Math.hypot(dx, dz) || 1, f = {x: dx / n, z: dz / n}
  const H = w.hero, faceTo = Math.atan2(f.x, f.z), chest = w.small ? 0.82 : 1.22, head = w.small ? 1.12 : 1.62
  const r = revealById(id)
  let cam: FilmCam, pose: FilmPose, on = true
  if (s.part === 'hands') {
    // in front of him, low, pushing in on his hands; a worn thing goes on halfway through the shot
    const d = mix(1.7, 0.95, e)
    cam = camAt(H.x + f.x * d - f.z * 0.18, chest + 0.12, H.z + f.z * d + f.x * 0.18, H.x, chest - 0.05, H.z, mix(34, 28, e), 0.3)
    pose = {mood: k < 0.45 ? 'surprised' : 'smile', lookDown: 0.55, bend: 0.12, gesture: r.wear ? (k < 0.5 ? 'scarfOn' : null) : 'give'}
    on = !r.wear || k > 0.45
  } else if (s.part === 'self') {
    // once round him (a third of a turn each way from the front), at his chest, so he sees himself in it
    const a = faceTo + mix(-1.05, 1.05, e), d = w.small ? 1.9 : 2.3
    cam = camAt(H.x + Math.sin(a) * d, chest + 0.35, H.z + Math.cos(a) * d, H.x, chest + 0.1, H.z, w.small ? 40 : 36)
    pose = {mood: k < 0.6 ? 'proud' : 'smile', lookDown: k < 0.5 ? 0.45 : -0.1, joy: 0.8}
  } else {
    cam = camAt(H.x + f.x * 1.15 + f.z * 0.25, head, H.z + f.z * 1.15 - f.x * 0.25, H.x, head - 0.05, H.z, 30, 0.3)
    pose = {mood: 'warm', lookDown: mix(0.45, 0.05, e), joy: 0.6}
  }
  const hero = {x: H.x, z: H.z, face: faceTo, pose: w.still ? {...pose, speed: 0} : pose}
  return {id: REVEAL_FRAME_ID, shot: i, cut: i !== prevShot, k, cam, hero, cast: [], caption: s.caption, insert: null, done: t >= total, prop: null,
    ...(id === 'scarf' ? {scarf: on} : {})}
}
