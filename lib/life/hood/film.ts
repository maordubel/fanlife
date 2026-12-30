/**
 * LIFE · the hood — FILM MOMENTS (owner, 28.11.2026: "real moving scenes: buying the first shirt, so he is handed it, he
 * puts it on, the boy's excitement; going to the match with Dad, so a film of walking to the ground with Dad").
 *
 * Pure. A film is a few SHOTS played in the street itself, with the people who are really standing there: no control,
 * the film frame closed, at most two short lines, always skippable. A shot says where the camera is, what each person
 * does and what the glass lays over the picture (an INSERT: the club's real shirt of that season, or the night as the
 * archive records it). The stage only obeys a frame (`View.film`); the host only counts the seconds.
 *
 * What a film may say: nothing about the club that the archive does not hold. The shirt on the glass is the kit
 * archive's own; the night is printed as recorded or not at all. The words are the family's, never a fact.
 */
import {photoOf, type PhotoId} from '../photographs'
import {dawnAt, duskAt, laterAt, roomAt as nightInRoom, type Hours} from './dayTurn'
import {dayPart} from './daylight'
import {BIRTH_SHOTS, birthSetEnd, birthLength, birthScore} from './birthFilm'
import type {OpenSky, TwoFaces} from './kept-shots'
import {FIRST_FILMS, FIRST_FILM_IDS, type FirstFilmId} from './firsts'
import {castEntry} from './castBook'
import {TURN_SHOTS, TURN_FILM_IDS, type TurnFilmId} from './turns'
import {DAY_CUT_FILMS, isDayCut, type DayCutId} from './day-cuts'
import {isMood, MOOD_FILMS, type FilmLips, type MoodFilmId, type MoodNow} from './mood'
import {ANSWER_FILMS, ANSWER_IDS, answersTo, type AnswerFilmId} from './answers'
import {isFamily} from './family-turns'
import {WON_FILMS, WON_FILM_IDS, type FilmThing, type Won, type WonFilmId} from './triumph'
import type {MusicTrack} from './music'
import {paperCues, paperLength, paperTurn, DIVE} from './paper/engine'
import {PAPER_IDS, paperFor, paperOf, paperWords, type PaperId} from './paper/films'

/** a BRIDGE: a transition between two states of the life (an age, a morning, a gate, the way home), after THE WORKER's own cuts: short, no fact, skippable */
export type BridgeId = 'matchday-morning' | 'dial-to-floodlight' | 'street-to-stand' | 'walk-home-won' | 'walk-home-lost' | 'walk-home-drew' | 'morning-after' | 'shirt-in-street' | 'new-day' | 'day-turn' | 'later-turn' | MoodFilmId | DayCutId | 'act-child' | `paper-${PaperId}`
/** the films of a night he lives in the stand (story/match-stays.ts): the last minutes, another goal of ours, the whistle by how it ended */
export type MatchFilmId = 'closing-minutes' | 'goal-again' | 'whistle-won' | 'whistle-lost' | 'whistle-drew' | 'match-rest'
export type FilmId = 'last-shot' | 'with-dad' | 'same-step' | 'their-first' | 'kick-off' | 'the-goal' | MatchFilmId | 'cold-open' | 'first-arrival' | 'opening' | WonFilmId | FirstFilmId | TurnFilmId | AnswerFilmId | BridgeId
/** how a shot is taken: from the crane, on a dolly, close, long, a picture on the glass, or the SAME frame as an earlier shot (a match cut) */
export type FilmLens = 'crane' | 'dolly' | 'close' | 'long' | 'plate' | 'match'
export type FilmMood = 'neutral' | 'warm' | 'smile' | 'laugh' | 'proud' | 'surprised' | 'worried'
/** a point in the picture: metres, `y` up from the ground */
export type FilmPoint = {x: number; y: number; z: number}
export type FilmPose = {/** the lips: a shout, a song (0 … 1) */ speak?: number; /** sitting on somebody's shoulders (`FilmActor.up` is the seat) */ ride?: boolean; /** on a chair */ sit?: boolean; speed?: number; mood?: FilmMood; joy?: number; lookDown?: number; celebrate?: boolean; gesture?: 'give' | 'thumb' | 'shoulder' | 'shrug' | 'wave' | 'scarfOn' | 'ruffle' | 'hold' | 'held' | 'cheer' | 'carryKid' | null; /** down on one knee to a child (0 … 1) */ kneel?: number; /** where his right and his left hand are, in the world (a lace, a cheek, the other one's hand) */ handR?: FilmPoint | null; handL?: FilmPoint | null; /** what his eyes and head are on, in the world: instead of `lookDown` */ look?: FilmPoint | null; /** the lips, breath: he is out of breath */ panting?: boolean; /** how far his fingers are closed (0 … 1): round a hand */ grip?: number; /** the thumb and the first finger of his right hand meet on something thin (0 … 1) */ pinch?: number; /** what `handL`/`handR` name goes into the palm, not to the wrist */ palm?: boolean; /** the elbow hangs under the raised hand (0 … 1) */ hang?: number; /** his hand goes to the boy: chest (handing over) or shoulder */ reach?: 'chest' | 'shoulder' | null; bend?: number}
export type FilmActor = {x: number; z: number; /** the way he faces, radians (atan2(dx, dz)) */ face: number; pose: FilmPose; /** lifted off the ground this far (metres): a boy on his father's shoulders */ up?: number; /** one of the crowd behind: shown when his body is there, and the picture never waits for him */ crowd?: true}
export type FilmCam = {x: number; y: number; z: number; lx: number; ly: number; lz: number; fov: number; /** nothing nearer the lens than this is in the picture (a bollard, a post beside a lens that stands in the street) */ near?: number}
export type FilmInsert = 'shirt' | 'night' | /** a bridge's glass: the radio dial, the title (year, age, place: never a result) */ 'dial' | 'title' | null
export type FilmFrame = {/** which photograph this film is about (photographs.ts), for whoever holds one in it */ photo?: PhotoId; /** set by the stage: somebody in it is not dressed yet, and it waits (three seconds a film, at most) */ wait?: {on: boolean}; /** the lens is not cut to: it sets off from where the game had it (Shot.glide) */ glide?: boolean; /** told as such a move begins: its highest look (the stage slides the lens out from under a balcony for it) */ sky?: FilmCam; /** a floodlight stands over the roofs in this shot, this bright (0 … 1); absent: none */ flood?: number; /** told at a cut of a bridge: where the lens stands as the shot opens, half way and as it ends (the stage takes a side that is clear for all of it) */ span?: FilmCam[]; /** the picture is the street's own lens (Shot.street) */ street?: boolean; /** seconds into the shot */ sec?: number; roar?: number; open?: boolean; /** how this shot is cut and graded (null: plain) */ fx?: FilmFx | null; id: FilmId; shot: number; /** the first frame of a shot: a cut, nothing eases across it */ cut: boolean; k: number; cam: FilmCam; hero: FilmActor; cast: (FilmActor & {who: string})[]; caption: string | null; insert: FilmInsert; done: boolean; /** the film's child has the scarf on in this frame (absent: on) */ kidScarf?: boolean; /** the scarf is round his neck in this frame (absent: as the life has it) */ scarf?: boolean; /** what he has in his hands after it worked (triumph.ts): in his palms, wherever they are; `up` 1 is held up */ thing?: FilmThing | null; /** the close thing of a mood cut, in the hands of whoever does it (mood.ts) */ mood?: MoodNow | null; /** the close-up is on somebody's lips (mood.ts → onLips) */ lips?: FilmLips; /** the shirt is on him in this frame (absent: as the life has it) */ shirtOn?: boolean; /** the light of a first time behind him (0 … 1) */ glow?: number; /** a thing held up in the picture (the season's real shirt): where it is, which way it faces, how wide */ prop: FilmProp | null; /** how the shot is taken (bridges) */ lens?: FilmLens; /** the body and the bills turn to the new age as this shot opens (the host does it under the cut) */ mark?: 'turn'; /** the hour the street is lit by in this shot (minutes), when the shot is of another hour than now */ clock?: number}
export type FilmProp = {kind: 'shirt'; x: number; y: number; z: number; face: number; w: number}
/** where the film is played: he stands at `hero`, the other person at `who`, the ground lies toward `toward` */
export type FilmWorld = {/** he is not yet where it is played: its first picture is cut to, not glided to */ cutTo?: boolean; /** the night finds him indoors: he is not in the street until its morning */ within?: boolean; /** what lies before him and is told of: Dad's paper on the table (look-rows.ts) */ lies?: {x: number; y: number; z: number}; /** where the opening's lens comes down from: metres behind him, and to the side (opening.ts → OPEN_SPOTS) */ fly?: {back: number; side: number}; /** the goal is one of the four taken as two faces (kept-shots.ts) */ pair?: TwoFaces; /** the lens goes on up over the ground (kept-shots.ts) */ sky?: OpenSky; /** a success and what there is to show for it (triumph.ts) */ won?: Won; /** who stands beside him in the stand, when it is not the film's own person */ by?: string; /** what he said at half-time, read back at the whistle */ mind?: 'believe' | 'fear' | null; /** how many times this film has been in his life */ nth?: number; /** the hours that go by in it (dayTurn.ts) */ hours?: Hours; /** the way the street runs from `place` (his door): what the lens looks up in the morning */ placeTo?: {x: number; z: number}; /** he is handed back where he stood, not where the film left him (filmWay) */ stay?: boolean; /** the passers-by for whom there is no room where he walks (filmWay) */ absent?: readonly string[]; /** the way he faced in the game as the film began */ face?: number; y?: number; place?: {x: number; z: number}; /** the height of that place's floor */ placeY?: number; /** the film is on the stand's walkway, this far above the street: its lens stands on it */ floor?: number; /** a place in the picture the film needs (Act One: Dad's radio) */ at?: {x: number; z: number}; /** the way that thing faces (his radio looks into the room from the sideboard) */ atOut?: {x: number; z: number}; hero: {x: number; z: number}; who: {x: number; z: number}; toward: {x: number; z: number}; /** where the other person is looked at from when he himself is behind a wall (the cold open of a life that wakes in his room: Dad is seen from the street) */ seenFrom?: {x: number; z: number}; /** a phone held upright: two people do not fit side by side, so the two-shots are taken over a shoulder or from further back */ tall?: boolean; /** he is a child (under twelve): `kick-off` is seen from his height */ small?: boolean; /** he brings a child of his own now (after `their-first`): the child is at his other side */ kid?: boolean; /** Dad listens at home now (after `the-empty-seat`: the steps have beaten him): he is not cast at the ground */ listening?: boolean; /** reduced motion: every shot is one held frame (a cut, no move) */ still?: boolean; /** he has the scarf and wears it: only then may a bridge show it on him */ scarf?: boolean; /** the door of his home (the scarf was caught in it once) */ door?: {x: number; z: number}}

/**
 * THE CUT (owner, 15.12.2026: "a lot of editing, after Trainspotting, City of God, Forrest Gump, The Last Dance"): how a
 * shot is cut and graded, as data. The stage draws the picture; the glass grades it and lays the cut over it.
 * - grade: super8 (warm, soft, grain: a childhood), archive (The Last Dance: cool, contrasty, grain), raw (hand-held now)
 * - time: ramp (slow, then a snap forward), slam (a snap, then slow), drift (a held breath)
 * - flash: a burnt frame at the cut; whip: the lens whips in from a side (motion blur)
 * - freeze: the picture stops on a face and a NAME is stamped over it (Trainspotting)
 * - chapter: a City of God chapter card over the picture
 */
export type FilmFx = {/** the narrator's line that starts on this shot (story/narrator-words.ts) */ say?: string; grade?: 'super8' | 'archive' | 'raw'; time?: 'ramp' | 'slam' | 'drift'; flash?: boolean; whip?: 'left' | 'right'; freeze?: string; chapter?: string}
export type Shot = {/** the lens sets off from the game's own picture and is never cut to: the film grows out of the game */ glide?: boolean; /** a floodlight over the roofs, where the lens looks: how bright, along the shot */ flood?: (k: number) => number; /** no lens of its own: the picture is the one the game has him in, so the film opens on the very frame he was playing in and leaves him in it */ street?: boolean; /** how loud the ground's people are (0 … 1: 1 is a goal); absent: as the night has it */ roar?: number; /** the people between the lens and him stay in the picture */ open?: boolean; /** what happens inside the shot, by its own second */ marks?: readonly {at: number; cue?: string; roar?: number}[]; fx?: FilmFx; dur: number; lens?: FilmLens; mark?: 'turn'; clock?: number | ((k: number, g: Geo) => number | undefined); caption?: string; /** the line when it depends on who he is tonight (a child, a father, a man alone) */ captionBy?: (w: Geo) => string | null; insert?: FilmInsert; /** a sound the host plays as the shot opens */ cue?: string; at(k: number, w: Geo): {scarf?: boolean | undefined; kidScarf?: boolean; shirtOn?: boolean; glow?: number; thing?: FilmThing | null; mood?: MoodNow | null; /** the close-up is on somebody's lips (mood.ts → onLips) */ lips?: FilmLips; prop?: FilmProp | null; cam: FilmCam; hero: FilmActor; other: FilmActor; /** anybody else the picture needs (`FILM_KID`: the child he brings, a body the street does not keep) */ more?: (FilmActor & {who: string})[]}}
export type FilmScore = {track: MusicTrack; from: number; level: number}
/** the music of a film at one moment of it; `open` 0 is heard through two palms, 1 is all of it */
export type FilmScorePart = FilmScore & {open: number}
export type V = {x: number; z: number}
export type Geo = {within?: boolean; lies?: FilmWorld['lies']; /** who stands beside him in the stand (FilmWorld.by) */ by?: string; pair?: TwoFaces; sky?: OpenSky; won?: Won; fly?: FilmWorld['fly']; mind?: FilmWorld['mind']; nth?: number; hours?: Hours; /** unit up the street from the place P */ pu?: V; /** the way the thing A faces */ O?: V; /** the way he faced in the game as the film began */ F: number; /** the height of the step he stands on */ y?: number; /** another place the film needs (the passage), and its floor */ P?: V; Py?: number; /** the film's spot (FilmWorld.at) */ A?: V; /** where the ground lies (the film's `toward`) */ T?: V; H: V; K: V; /** unit toward the other person from where he is looked at (`seenFrom`, else from him) */ v: V; /** unit from him to the other person */ d: V; /** unit toward the ground */ u: V; /** the right hand of `u` */ r: V; /** along the pavement: square to `d`, on the ground's side */ a: V; tall: boolean; /** he is still a child: the picture is taken from where a child sees */ small: boolean; kid: boolean; listening: boolean; scarf: boolean; door: V | null; /** unit out of his door into the street */ out: V}
export type Film = {/** the owner's track this film is cut to: the second it starts at, and its level on the music bus */ score?: FilmScore; /** 'bridge': a transition, not a moment of its own */ kind?: 'bridge'; /** the words of its title insert */ title?: string; with: string | null; /** the mission whose last step it follows; null for the picture under the cold open */ after: string | null; shots: Shot[]; /** where his body stands when the film hands him back (the last shot's lens is the street's own rig there): the film becomes the game without a cut */ ends?: (g: Geo) => {x: number; z: number; face: number}}

const ease = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** from one way of facing to another by the short way round: a plain mix across the seam of the circle turned him right round, his back to the lens (seen at the whistle, 28.12.2026) */
const turned = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const add = (a: V, b: V, n: number): V => ({x: a.x + b.x * n, z: a.z + b.z * n})
const face = (from: V, to: V) => Math.atan2(to.x - from.x, to.z - from.z)
const unit = (a: V, b: V, fallback: V): V => { const dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz); return n < 0.05 ? fallback : {x: dx / n, z: dz / n} }
const cam = (p: V, y: number, l: V, ly: number, fov: number): FilmCam => ({x: p.x, y, z: p.z, lx: l.x, ly, lz: l.z, fov})

/** he runs / they walk this far in a film: short, so the street it started in is the street it ends in */
export const FILM_RUN = 6, FILM_WALK = 8
/** the child in a film: the stage keeps one small body for it, seen only while a film casts it */
export const FILM_KID = 'kid'


const WITH_DAD: Film = {
  with: 'dad', after: 'the-way-in',
  shots: [
    // from behind, low: two backs and the ground ahead of them
    {dur: 4, cue: 'swell', at: (k, g) => { const p = add(g.H, g.u, mix(-FILM_WALK, -FILM_WALK * 0.45, k)), dad = add(p, g.r, 0.58), f = face({x: 0, z: 0}, g.u)
      return {cam: cam(add(add(p, g.u, -3.3), g.r, 0.2), 0.95, add(p, g.u, 7), 1.9, 40), hero: {...p, face: f, pose: {speed: 1.3, mood: 'smile', lookDown: -0.15}}, other: {...dad, face: f, pose: {speed: 1.3, mood: 'warm', reach: 'shoulder'}}} }},
    // from in front: he looks up at his father
    {dur: 3.6, caption: 'film.with-dad.1', at: (k, g) => { const p = add(g.H, g.u, mix(-FILM_WALK * 0.45, -FILM_WALK * 0.1, k)), dad = add(p, g.r, 0.58), f = face({x: 0, z: 0}, g.u), mid = add(p, g.r, 0.3)
      return {cam: cam(add(add(mid, g.u, g.tall ? 4.4 : 3.1), g.r, 0.35), 1.12, mid, 1.2, g.tall ? 42 : 34), hero: {...p, face: f + mix(0.08, 0.35, ease(Math.min(1, k * 2))), pose: {speed: 1.2, mood: 'smile', lookDown: mix(0, -0.4, ease(Math.min(1, k * 2))), joy: 0.8}}, other: {...dad, face: f - 0.2 * ease(Math.max(0, k * 2 - 1)), pose: {speed: 1.2, mood: 'smile', lookDown: 0.3 * ease(Math.max(0, k * 2 - 1)), reach: 'shoulder'}}} }},
    // they stop. the ground, from where a boy sees it; the night on the glass, as recorded
    {dur: 3.8, insert: 'night', cue: 'crowd', at: (k, g) => { const p = add(g.H, g.u, -FILM_WALK * 0.1 + ease(Math.min(1, k * 2)) * FILM_WALK * 0.1), dad = add(p, g.r, 0.58), f = face({x: 0, z: 0}, g.u)
      return {cam: cam(add(add(p, g.u, -1.5), g.r, 0.3), 0.6, add(p, g.u, 10), mix(4, 6.5, ease(Math.min(1, k * 1.25))), mix(48, 56, ease(Math.min(1, k * 1.25)))), hero: {...p, face: f, pose: {speed: k < 0.5 ? 0.6 : 0, mood: 'surprised', lookDown: -0.5}}, other: {...dad, face: f, pose: {speed: k < 0.5 ? 0.6 : 0, mood: 'warm', reach: 'shoulder'}}} }},
    // the two of them, close
    {dur: 3.4, caption: 'film.with-dad.2', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.58), mid = add(p, g.r, 0.29)
      return {cam: cam(add(add(mid, g.u, mix(2.5, 2.1, ease(k)) * (g.tall ? 1.6 : 1)), g.r, -0.5), 1.05, mid, 1.12, g.tall ? 40 : 32), hero: {...p, face: face(p, add(dad, g.u, 1.4)), pose: {mood: 'proud', lookDown: -0.45, joy: 1}}, other: {...dad, face: face(dad, p), pose: {mood: 'proud', lookDown: 0.35, gesture: 'shoulder', bend: 0.35}}} }},
  ],
}

/**
 * The same gate, eight years on (the-same-step, sixteen). The first shot is `with-dad`'s third shot taken again from the
 * height he has grown to: the player is meant to recognise the picture before a word says so. Then Dad walks on to his
 * own gate and the boy is the one left standing, seeing over the coats.
 */
const SAME_STEP: Film = {
  with: 'dad', after: 'the-same-step',
  shots: [
    // the ground from where he stands now: the same frame as at eight, a head higher
    {dur: 3.8, cue: 'crowd', caption: 'film.same-step.1', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.58), f = face({x: 0, z: 0}, g.u), e = ease(Math.min(1, k * 1.5))
      // it opens on the boy's own frame and rises past Dad's shoulder to the side he no longer hides
      return {cam: cam(add(add(p, g.u, mix(-1.5, -2.1, e)), g.r, mix(0.3, -0.6, e)), mix(0.6, 1.5, e), add(add(p, g.u, 10), g.r, mix(0, -0.6, e)), mix(6.5, 4.6, e), mix(56, 50, e)), hero: {...p, face: f, pose: {mood: 'smile', lookDown: -0.2}}, other: {...dad, face: f, pose: {mood: 'warm'}}} }},
    // Dad goes on to his gate: his back, from over the boy's shoulder
    {dur: 4.2, cue: 'swell', caption: 'film.same-step.2', at: (k, g) => { const p = g.H, dad = add(add(p, g.r, 0.58), g.u, ease(k) * 4.2), f = face({x: 0, z: 0}, g.u)
      return {cam: cam(add(add(p, g.u, -2.7), g.r, -0.75), 1.62, add(dad, g.u, 1), 1.25, g.tall ? 46 : 38), hero: {...p, face: f, pose: {mood: 'proud', lookDown: 0}}, other: {...dad, face: f, pose: {speed: 1, mood: 'warm'}}} }},
    // he turns once at the gate; the night on the glass, as recorded
    {dur: 3.6, insert: 'night', at: (k, g) => { const p = g.H, dad = add(add(p, g.r, 0.58), g.u, 4.2)
      // on the road's own line, between them: a lens out to the side stood inside a stall
      return {cam: cam(add(add(p, g.u, mix(1.6, 2.0, ease(k))), g.r, 0.1), 1.5, dad, 1.42, g.tall ? 40 : 32), hero: {...p, face: face(p, dad), pose: {mood: 'proud', gesture: 'wave', joy: 0.8}}, other: {...dad, face: face(dad, p), pose: {mood: 'proud', gesture: 'thumb'}}} }},
  ],
}

/**
 * The same gate, the third time (their-first, thirty-four). A hand pulls at his sleeve; the lens stays at the grown man's
 * height until he bends, and then it is `with-dad`'s frame again, the one the player saw at eight: now he is the one who
 * can make room. Dad stands a step behind and says nothing. The line is the line Dad said then.
 */
const THEIR_FIRST: Film = {
  with: 'dad', after: 'their-first',
  shots: [
    // from behind, at a man's height: the child is a head at the bottom of the picture, pulling
    {dur: 3.6, cue: 'swell', caption: 'film.their-first.1', at: (k, g) => { const p = add(g.H, g.u, mix(-FILM_WALK * 0.4, -FILM_WALK * 0.1, k)), kid = add(p, g.r, -0.5), dad = add(add(p, g.r, 1.15), g.u, -1.0), f = face({x: 0, z: 0}, g.u)
      return {cam: cam(add(add(p, g.u, -2.6), g.r, -0.1), 1.66, add(p, g.u, 8), 1.7, g.tall ? 46 : 40), hero: {...p, face: f, pose: {speed: 1.1, mood: 'warm', lookDown: k > 0.6 ? 0.5 : 0}}, other: {...dad, face: f, pose: {speed: 1.1, mood: 'warm'}},
        kidScarf: false, more: [{...kid, who: FILM_KID, face: f + 0.25, pose: {speed: 1.1, mood: 'surprised', lookDown: -0.5, gesture: k > 0.55 ? 'wave' : null}}]} }},
    // he bends, and the lens comes down with him to where a child sees the ground from: the night on the glass
    {dur: 4.4, insert: 'night', cue: 'crowd', caption: 'film.their-first.2', at: (k, g) => { const p = add(g.H, g.u, -FILM_WALK * 0.1 + ease(Math.min(1, k * 2)) * FILM_WALK * 0.1), kid = add(p, g.r, -0.5), dad = add(add(p, g.r, 1.15), g.u, -1.0), f = face({x: 0, z: 0}, g.u), e = ease(Math.min(1, k * 1.4))
      return {cam: cam(add(add(p, g.u, mix(-2.1, -1.5, e)), g.r, mix(-0.9, -0.27, e)), mix(1.5, 0.6, e), add(add(p, g.u, 10), g.r, -0.27), mix(4.6, 6.5, e), mix(50, 56, e)), hero: {...p, face: f, pose: {speed: k < 0.3 ? 0.6 : 0, mood: 'proud', lookDown: 0.4, bend: 0.35 * e}}, other: {...dad, face: f, pose: {mood: 'proud'}},
        kidScarf: false, more: [{...kid, who: FILM_KID, face: f, pose: {speed: k < 0.3 ? 0.6 : 0, mood: 'surprised', lookDown: -0.5}}]} }},
    // THE SAME HANDS: he bends to the child and takes the scarf round the small neck, the way it was once taken round his
    // (the-scarf, shot one, from the other side of it). Dad, a step back, watches his own gesture being made.
    {dur: 4.2, cue: 'click', at: (k, g) => { const p = g.H, kid = add(p, g.r, -0.62), dad = add(add(p, g.r, 1.15), g.u, -1.0), e = ease(k)
      return {kidScarf: k > 0.5, cam: {...cam(add(add(kid, g.u, mix(1.95, 1.7, e)), g.r, 0.22), 0.98, add(kid, g.r, 0.24), 0.94, mix(40, 36, e)), near: 0.3},
        hero: {...p, face: face(p, kid), pose: {mood: 'proud', lookDown: 0.5, bend: 0.42, gesture: 'scarfOn', reach: 'shoulder'}}, other: {...dad, face: face(dad, kid), pose: {mood: 'proud', lookDown: 0.25}},
        more: [{...kid, who: FILM_KID, face: face(kid, p), pose: {mood: k < 0.5 ? 'surprised' : 'smile', lookDown: mix(-0.5, 0.35, e)}}]} }},
    // the three of them, from the road's own line: the child looks up, he looks down, Dad looks at both
    {dur: 3.6, at: (k, g) => { const p = g.H, kid = add(p, g.r, -0.5), dad = add(add(p, g.r, 1.15), g.u, -1.0), mid = add(p, g.r, -0.2)
      return {cam: cam(add(add(mid, g.u, mix(2.6, 2.2, ease(k)) * (g.tall ? 1.5 : 1)), g.r, 0.15), 1.0, mid, 1.05, g.tall ? 42 : 34), hero: {...p, face: face(p, add(kid, g.u, 1.2)), pose: {mood: 'proud', lookDown: 0.45, bend: 0.35, joy: 1}}, other: {...dad, face: face(dad, add(p, g.u, 2)), pose: {mood: 'proud', lookDown: 0.2}},
        more: [{...kid, who: FILM_KID, face: face(kid, add(p, g.u, 1.2)), pose: {mood: 'laugh', lookDown: -0.5, joy: 1}}]} }},
  ],
}

/**
 * Inside the ground (places/stand.ts): kick-off from the barrier. `toward` is the pitch. A man sees it over the heads;
 * a child sees coats, until Dad lifts him — the lens goes up with him and the whole ground is there at once.
 * It follows no chapter: the host plays it the first time he reaches the barrier on a matchday.
 */
const KICK_OFF: Film = {
  with: 'dad', after: null,
  shots: [
    // from behind the two of them at the barrier: the ground opens below
    {dur: 3.6, cue: 'crowd', caption: 'film.kick-off.1', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u)
      return {cam: cam(add(add(p, g.u, mix(-3.6, -2.9, ease(k))), g.r, 0.3), mix(2.5, 2.2, k), add(p, g.u, 26), -4.5, g.tall ? 56 : 48), hero: {...p, face: f, pose: {mood: 'surprised', lookDown: g.small ? -0.3 : 0.1}}, other: {...dad, face: f, pose: {mood: 'smile', celebrate: k > 0.5}}, more: g.kid ? [{...add(p, g.r, -0.5), who: FILM_KID, face: f, pose: {mood: 'surprised', lookDown: -0.5}}] : []} }},
    // a child: nothing but backs, from his own eyes. a man: his own face at the barrier, singing
    {dur: 3.4, at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u)
      // (the lens is at the barrier, between its two rails, never behind them: a rail an arm away was a grey slab over half the picture)
      const c = g.small ? cam(add(add(p, g.u, 0.7), g.r, 0.02), 0.88, add(p, g.u, 20), -2.2, 54) : cam(add(add(p, g.u, 1.9), g.r, -0.8), 2.05, add(p, g.r, 0.3), 1.45, g.tall ? 44 : 36)
      return {cam: c, hero: {...p, face: f, pose: g.small ? {mood: 'neutral', lookDown: -0.2} : {mood: 'laugh', celebrate: true, joy: 1}}, other: {...dad, face: f, pose: {mood: 'smile', celebrate: !g.small, lookDown: g.small ? 0.4 : 0}}} }},
    // Dad lifts him (the lens rises with him), or the whole end goes up; the night on the glass, as recorded
    {dur: 4.2, insert: 'night', cue: 'swell', caption: 'film.kick-off.3', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), e = ease(Math.min(1, k * 1.5))
      const c = g.small ? cam(add(add(p, g.u, 0.32), g.r, 0.02), mix(1.5, 2.5, e), add(p, g.u, 24), mix(-2.2, -4.6, e), mix(54, 58, e)) : cam(add(add(p, g.u, mix(-4.2, -5, e)), g.r, 0), mix(2.6, 3.4, e), add(p, g.u, 30), -4.6, g.tall ? 60 : 52)
      return {cam: c, hero: {...p, face: f, pose: {mood: 'laugh', celebrate: !g.small, joy: 1}}, other: {...dad, face: g.small ? face(dad, p) : f, pose: g.small ? {mood: 'proud', reach: 'shoulder', bend: 0.3} : {mood: 'laugh', celebrate: true}}, more: g.kid ? [{...add(p, g.r, -0.5), who: FILM_KID, face: f, pose: {mood: 'laugh', lookDown: -0.5, joy: 1}}] : []} }},
  ],
}

/**
 * Inside the ground, after kick-off, on a night the archive records the club scoring: the goal. The same picture at
 * three ages. A child never sees it: the backs go up, and then he is in the air on Dad's arms. A man sees it, and
 * turns to the one beside him. A father lifts his own child the way he was lifted (the lens rises from THEIR eyes).
 * And the year the place beside him is empty, he turns to tell him anyway.
 */
const kidAt = (g: Geo, p: V) => add(p, g.r, -0.5)
/** his child on his shoulders: the seat, up from the ground (the first film's own number, the other way round in time) */
const SHOULDERS = 1.09
/**
 * TWO FACES (kept-shots.ts): `t` is seconds into the whole take, over the goal's first three shots, so the lens never knows
 * there is a cut. It stands out over the wall, a little to the side, and only comes closer. The wait: both follow the ball.
 * The goal: nobody moves the lens. Then what each of them does with it.
 */
const TWO_WAIT = 2.4, TWO_LONG = 8.2
/** the end behind them: four of ours, two and two, who jump and hold each other as it goes in. Beside a man who has nobody there tonight they say it all */
const endBehind = (g: Geo, t: number): (FilmActor & {who: string})[] => { const f = pitchward(g), at = [add(add(g.H, g.r, 0.05), g.u, -1.45), add(add(g.H, g.r, 0.72), g.u, -1.55), add(add(g.H, g.r, 1.5), g.u, -2.2), add(add(g.H, g.r, 2.15), g.u, -2.1)]
  return at.map((p, i) => { const mine = at[i ^ 1]!, s = t - TWO_WAIT - 0.12 * i, in_ = s > 0, held = ease(Math.max(0, Math.min(1, (s - 1.7) / 0.6)))
    return {who: ['man:0', 'pal:1', 'man:1', 'man:2'][i]!, crowd: true as const, ...p, face: f + (face(p, mine) - f) * held * 0.8 + (in_ ? 0 : Math.sin(t * 1.4 + i) * 0.1), pose: !in_ ? {mood: 'worried' as const, lookDown: 0.06} : {mood: 'laugh' as const, joy: 1, celebrate: s < 2.1 || s > 4.2, reach: s >= 2.1 && s <= 4.2 ? 'shoulder' as const : null}} }) }
const twoFaces = (g: Geo, t: number): ReturnType<Shot['at']> => { const p = g.H, f = pitchward(g), e = ease(t / TWO_LONG), child = g.pair === 'beside', lifted = g.pair === 'lifted', alone = g.pair === 'alone', dad = add(p, g.r, 0.56), mid = add(p, g.r, alone ? 0.3 : lifted ? 0 : 0.28)
  const after = t - TWO_WAIT, turn = ease(Math.max(0, Math.min(1, (after - 1.5) / 0.8))), goal = after > 0, follow = Math.sin(t * 1.5) * 0.12 * (goal ? 0 : 1)
  const far = lifted ? mix(3.7, 3.0, e) : mix(3.1, 2.3, e), /* (over the rail in front of them: at his own height it lay across his chin) */ y = child ? mix(2.02, 1.92, e) : lifted ? mix(1.75, 1.85, e) : mix(1.56, 1.6, e), ly = child ? mix(1.12, 1.2, e) : lifted ? mix(1.78, 1.9, e) : mix(1.46, 1.54, e)
  const lens = cam(add(add(mid, g.u, far), g.r, -far * 0.42), y, mid, ly, g.tall ? 40 : 32)
  const joy: FilmPose = {mood: 'laugh', joy: 1, speak: after < 1.6 ? 1 : 0.3}
  if (lifted) return {cam: lens, hero: {...p, face: f + follow, pose: goal ? {...joy, gesture: 'carryKid'} : {mood: 'neutral', gesture: 'carryKid', lookDown: 0.08}}, other: {...dad, face: f, pose: {mood: 'warm'}},
    more: [...endBehind(g, t), {...add(p, g.u, -0.07), up: SHOULDERS, who: FILM_KID, face: f + follow, pose: {ride: true, ...(goal && after < 3.2 ? {gesture: 'cheer' as const} : {}), mood: goal ? 'laugh' : 'surprised', joy: goal ? 1 : 0.3, speak: goal && after < 2 ? 1 : 0}}]}
  // he is first to turn, whoever is older: a father to his boy, a grown son to his father; alone, he turns to the place
  const hold = after > 1.7
  return {cam: lens, hero: {...p, face: mix(f + follow, face(p, dad), child ? turn : ease(Math.max(0, Math.min(1, (after - 1.1) / 0.7)))), pose: !goal ? {mood: 'worried', lookDown: child ? -0.25 : 0.06} : alone ? {mood: after < 1.6 ? 'laugh' : 'warm', celebrate: after < 1.1, joy: after < 1.6 ? 1 : 0.25, lookDown: after < 1.6 ? 0 : 0.18} : {...joy, celebrate: after < 1.1, reach: hold && !child ? 'shoulder' : null, lookDown: child && after > 1.5 ? -0.4 : 0}},
    other: {...dad, face: mix(f + follow, face(dad, p), child ? ease(Math.max(0, Math.min(1, after / 0.6))) : turn), pose: !goal ? {mood: 'worried', lookDown: 0.08} : {...joy, celebrate: !child && after < 1.3, reach: child && after > 0.5 ? 'shoulder' : null, lookDown: child ? 0.35 : 0, bend: child && after > 0.5 ? 0.2 : 0}}, more: endBehind(g, t)} }
const THE_GOAL: Film = {
  with: 'dad', after: null,
  shots: [
    // the wait, from in front of the barrier: his face among the others, following the ball
    {dur: 2.4, at: (k, g) => { if (g.pair) return twoFaces(g, k * 2.4); const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), e = ease(k)
      // (taken ALONG the barrier, a step out over the terrace: behind them is the walkway full of people and the far end, never the gate and the street)
      return {cam: cam(add(add(p, g.u, 0.6), g.r, mix(-3.0, -2.6, e)), g.small ? 1.35 : 1.8, add(p, g.r, 0.3), g.small ? 1.0 : 1.45, mix(g.tall ? 44 : 36, g.tall ? 40 : 31, e)), hero: {...p, face: f, pose: {mood: k > 0.75 ? 'surprised' : 'neutral', lookDown: g.small ? -0.35 : 0.12}}, other: {...dad, face: f, pose: {mood: 'neutral', lookDown: 0.1}},
        more: g.kid ? [{...kidAt(g, p), who: FILM_KID, face: f, pose: {mood: 'neutral', lookDown: -0.4}}] : []} }},
    // it is in: from behind and above, every arm in the ground, the picture shaking with the terrace
    {dur: 1.8, cue: 'roar', caption: 'film.the-goal.1', at: (k, g) => { if (g.pair) return twoFaces(g, 2.4 + k * 1.8); const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), shake = Math.sin(k * 46) * 0.07 * (1 - k)
      return {cam: cam(add(add(p, g.u, -3.3), g.r, 0.25 + shake), 2.7 + shake * 0.6, add(p, g.u, 26), -4.6, g.tall ? 58 : 50), hero: {...p, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}}, other: {...dad, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}},
        more: g.kid ? [{...kidAt(g, p), who: FILM_KID, face: f, pose: {mood: 'surprised', lookDown: -0.5}}] : []} }},
    // what it was for him, that night
    {dur: 4, cue: 'swell', captionBy: g => g.pair ? `film.two.${g.pair}` : g.small ? 'film.the-goal.small' : g.kid ? 'film.the-goal.kid' : g.listening ? 'film.the-goal.radio' : 'film.the-goal.man', at: (k, g) => { if (g.pair) return twoFaces(g, 4.2 + k * 4); const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), e = ease(Math.min(1, k * 1.7)), kid = kidAt(g, p)
      // a child: backs, then the air (the lens a hand in front of his face, rising as he is lifted)
      if (g.small) return {cam: cam(add(add(p, g.u, 0.32), g.r, 0.02), mix(1.5, 2.5, e), add(p, g.u, 24), mix(-2.0, -4.8, e), mix(54, 60, e)), hero: {...p, face: f, pose: {mood: 'laugh', joy: 1}}, other: {...dad, face: face(dad, p), pose: {mood: 'laugh', reach: 'shoulder', bend: 0.3, joy: 1}}}
      // a father: the same rise, from his child's eyes — he is the one lifting now
      if (g.kid) return {cam: cam(add(add(kid, g.u, 0.3), g.r, -0.02), mix(1.5, 2.4, e), add(kid, g.u, 24), mix(-2.0, -4.8, e), mix(54, 60, e)), hero: {...p, face: face(p, kid), pose: {mood: 'laugh', reach: 'shoulder', bend: 0.35, joy: 1}}, other: {...dad, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}},
        more: [{...kid, who: FILM_KID, face: f, pose: {mood: 'laugh', joy: 1}}]}
      // a man: he turns to the one beside him; the year nobody is there, he turns all the same and the place is in the picture
      // (along the barrier again: the stand is what is behind them)
      const c = cam(add(add(p, g.u, 0.55), g.r, mix(-2.7, -2.4, e)), 1.75, add(p, g.r, g.listening ? 0.5 : 0.31), 1.45, g.tall ? 42 : 34)
      return {cam: c, hero: {...p, face: turned(f, face(p, dad), ease(Math.min(1, k * 2.4))), pose: g.listening ? {mood: k < 0.45 ? 'laugh' : 'warm', celebrate: k < 0.3, joy: k < 0.45 ? 1 : 0.3, lookDown: k < 0.45 ? 0 : 0.25} : {mood: 'laugh', celebrate: k < 0.35, reach: k > 0.35 ? 'shoulder' : null, joy: 1}}, other: {...dad, face: turned(f, face(dad, p), ease(Math.min(1, k * 2.4))), pose: {mood: 'laugh', celebrate: k < 0.35, reach: k > 0.35 ? 'shoulder' : null, joy: 1}}} }},
    // the whole end still going, and the night as the archive has it
    {dur: 3.8, insert: 'night', caption: 'film.the-goal.4', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), e = ease(k), kid = kidAt(g, p)
      return {cam: cam(add(add(p, g.u, mix(-3.8, -5.2, e)), g.r, 0.1), mix(2.6, 3.6, e), add(p, g.u, 30), -4.6, g.tall ? 60 : 52), hero: {...p, face: f, pose: {mood: 'laugh', celebrate: !g.small && !g.kid, joy: 1}}, other: {...dad, face: g.small ? face(dad, p) : f, pose: g.small ? {mood: 'proud', reach: 'shoulder', bend: 0.3} : {mood: 'laugh', celebrate: true, joy: 1}},
        more: g.kid ? [{...kid, who: FILM_KID, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}}] : []} }},
  ],
}

/**
 * THE NIGHT IN THE STAND, after the first goal (rule life-football-is-the-spine). All of them are taken where he stands, of the two
 * who stand there, and none says a number: the last minutes while it is open, one more goal of ours, and the whistle by how it
 * ended, with the answer he gave at half-time said back to him.
 */
const alongside = (g: Geo, p: V, d0: number, d1: number, k: number, fov = 0): FilmCam => cam(add(add(p, g.u, 0.6), g.r, mix(d0, d1, ease(k))), g.small ? 1.3 : 1.8, add(p, g.r, 0.3), g.small ? 1.05 : 1.47, (g.tall ? 43 : 35) + fov)
const kidThere = (g: Geo, p: V, pose: FilmPose) => (g.kid ? [{...kidAt(g, p), who: FILM_KID, face: face({x: 0, z: 0}, g.u), pose}] : [])
const pitchward = (g: Geo) => face({x: 0, z: 0}, g.u)
const CLOSING: Film = {
  with: 'dad', after: null,
  shots: [
    // the two faces, following the ball: nobody blinks
    {dur: 2.4, roar: 0.12, cue: 'murmur', captionBy: g => (g.nth ? (g.nth === 1 ? 'film.closing.3' : null) : 'film.closing.1'), at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), follow = Math.sin(k * 3) * 0.16
      return {cam: alongside(g, p, -3.0, -2.3, k), hero: {...p, face: f + follow, pose: {mood: 'worried', lookDown: g.small ? -0.35 : 0.12}}, other: {...dad, face: f + follow, pose: {mood: 'worried', lookDown: 0.1, gesture: k > 0.6 ? 'hold' : null}}, more: kidThere(g, p, {mood: 'worried', lookDown: -0.4})} }},
    // the whole end on its feet between them and the grass, holding its breath
    {dur: 2.6, roar: 0.3, captionBy: g => (g.nth ? (g.nth === 1 ? 'film.closing.4' : null) : 'film.closing.2'), at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), e = ease(k)
      return {cam: cam(add(add(p, g.u, mix(-3.0, -2.2, e)), g.r, 0.31), mix(2.35, 2.1, e), add(p, g.u, 26), mix(-4.2, -3.6, e), g.tall ? 56 : 48), hero: {...p, face: f, pose: {mood: 'worried', lookDown: 0.05}}, other: {...dad, face: f, pose: {mood: 'worried', gesture: 'hold'}}, more: kidThere(g, p, {mood: 'worried', lookDown: -0.4})} }},
  ],
}
const GOAL_AGAIN: Film = {
  with: 'dad', after: null,
  shots: [
    // straight into it: arms, noise, the two of them holding on to each other
    {dur: 1.5, cue: 'roar', roar: 1, captionBy: g => (g.nth && g.nth > 1 ? null : 'film.goal-again.1'), at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), shake = Math.sin(k * 40) * 0.05 * (1 - k)
      return {cam: cam(add(add(p, g.u, -3.0), g.r, 0.5 + shake), 2.6 + shake, add(p, g.u, 26), -4.4, g.tall ? 58 : 50), hero: {...p, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}}, other: {...dad, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}}, more: kidThere(g, p, {mood: 'laugh', celebrate: true, joy: 1})} }},
    {dur: 1.9, roar: 1, at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), e = ease(Math.min(1, k * 2.2))
      return {cam: alongside(g, p, -2.8, -2.4, k), hero: {...p, face: g.listening ? f : turned(f, face(p, dad), e), pose: {mood: 'laugh', joy: 1, celebrate: g.listening || k < 0.3, reach: !g.listening && k > 0.3 ? 'shoulder' : null}}, other: {...dad, face: turned(f, face(dad, p), e), pose: {mood: 'laugh', joy: 1, celebrate: k < 0.3, reach: k > 0.3 ? 'shoulder' : null}}, more: kidThere(g, p, {mood: 'laugh', celebrate: true, joy: 1})} }},
  ],
}
const atWhistle = (oc: 'won' | 'lost' | 'drew') => (g: Geo): string => (g.mind && !g.listening ? `film.whistle.${g.mind}.${oc}` : `film.whistle.${oc}`)
const WHISTLE_WON: Film = {
  with: 'dad', after: null,
  shots: [
    {dur: 1.6, cue: 'whistle', roar: 1, at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), e = ease(k)
      return {cam: cam(add(add(p, g.u, mix(-2.8, -3.6, e)), g.r, 0.3), mix(2.4, 2.9, e), add(p, g.u, 26), -4.4, g.tall ? 58 : 50), hero: {...p, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}}, other: {...dad, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}}, more: kidThere(g, p, {mood: 'laugh', celebrate: true, joy: 1})} }},
    {dur: 3, cue: 'swell', roar: 0.85, captionBy: atWhistle('won'), at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), e = ease(Math.min(1, k * 2))
      return {cam: alongside(g, p, -2.9, -2.2, k), hero: {...p, face: g.listening ? f : turned(f, face(p, dad), e), pose: {mood: 'laugh', joy: 1, lookDown: g.small ? -0.4 : 0}}, other: {...dad, face: turned(f, face(dad, p), e), pose: {mood: 'proud', joy: 1, reach: 'shoulder', lookDown: g.small ? 0.35 : 0, bend: g.small ? 0.25 : 0}}, more: kidThere(g, p, {mood: 'laugh', joy: 1})} }},
  ],
}
const WHISTLE_LOST: Film = {
  with: 'dad', after: null,
  shots: [
    // nobody moves; then heads go down
    {dur: 2, cue: 'whistle', roar: 0, at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), e = ease(Math.max(0, k * 1.6 - 0.6))
      return {cam: cam(add(add(p, g.u, -3.2), g.r, 0.3), 2.3, add(p, g.u, 24), -4, g.tall ? 56 : 48), hero: {...p, face: f, pose: {mood: 'neutral', lookDown: mix(0.1, 0.5, e)}}, other: {...dad, face: f, pose: {mood: 'neutral', lookDown: mix(0.1, 0.4, e)}}, more: kidThere(g, p, {mood: 'worried', lookDown: 0.3})} }},
    {dur: 3.2, roar: 0, captionBy: atWhistle('lost'), at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), e = ease(Math.min(1, Math.max(0, k * 2 - 0.4)))
      return {cam: alongside(g, p, -2.6, -2.3, k), hero: {...p, face: f, pose: {mood: k > 0.75 ? 'warm' : 'worried', lookDown: mix(0.5, g.small ? -0.2 : 0.15, ease(k))}}, other: {...dad, face: turned(f, face(dad, p), e), pose: {mood: 'warm', reach: k > 0.3 ? 'shoulder' : null, lookDown: 0.3}}, more: kidThere(g, p, {mood: 'worried', lookDown: 0.3})} }},
  ],
}
const WHISTLE_DREW: Film = {
  with: 'dad', after: null,
  shots: [
    {dur: 1.8, cue: 'whistle', roar: 0.2, at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g)
      return {cam: cam(add(add(p, g.u, -3.1), g.r, 0.3), 2.35, add(p, g.u, 25), -4.1, g.tall ? 56 : 48), hero: {...p, face: f, pose: {mood: 'neutral', lookDown: 0.1}}, other: {...dad, face: f, pose: {mood: 'neutral', gesture: k > 0.4 ? 'shrug' : null}}, more: kidThere(g, p, {mood: 'neutral', lookDown: -0.3})} }},
    {dur: 2.9, roar: 0.15, captionBy: atWhistle('drew'), at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = pitchward(g), e = ease(Math.min(1, k * 2))
      return {cam: alongside(g, p, -2.8, -2.4, k), hero: {...p, face: g.listening ? f : turned(f, face(p, dad), e), pose: {mood: 'neutral', lookDown: g.small ? -0.4 : 0.05}}, other: {...dad, face: turned(f, face(dad, p), e), pose: {mood: 'warm', lookDown: g.small ? 0.35 : 0.05, gesture: k > 0.5 ? 'shrug' : null}}, more: kidThere(g, p, {mood: 'neutral'})} }},
  ],
}
/**
 * The rest of a match whose last asked-for moment is behind him (story/next-up.ts → restOf): the evening comes down over the
 * grass while they stand there, the whistle, and out through the passage with everybody. Nothing says how it ended: the match
 * is an ordinary Saturday, and the picture is only that he stayed to the end of it (rule life-the-match-goes-on).
 */
export const REST_WHISTLE = 2.4
const restLine = (n: 1 | 2 | 3) => (g: Geo): string | null => ((g.nth ?? 0) === 0 ? `film.rest.${n}` : (g.nth ?? 0) === 1 && n !== 2 ? `film.rest.again.${n}` : null)
const MATCH_REST: Film = {
  with: 'dad', after: null,
  shots: [
    // the light goes and nobody has moved: the lens lifts slowly behind the two of them until the whole ground is in it
    {dur: REST_WHISTLE, cue: 'crowd', roar: 0.35, captionBy: restLine(1), clock: (k, g) => (g.hours ? mix(g.hours.from, g.hours.to, ease(k)) : undefined), at: (k, g) => { const p = g.H, by = add(p, g.r, 0.62), f = pitchward(g), sway = Math.sin(k * 5) * 0.14
      return {cam: cam(add(add(p, g.u, mix(-2.9, -3.7, ease(k))), g.r, 0.3), mix(2.0, 2.7, ease(k)), add(p, g.u, 26), mix(-2.6, -4.4, ease(k)), g.tall ? 56 : 48), hero: {...p, face: f + sway, pose: {mood: 'worried', gesture: k > 0.55 ? 'hold' : null}}, other: {...by, face: f + sway, pose: {mood: 'worried'}}, more: kidThere(g, p, {mood: 'worried', lookDown: -0.4})} }},
    // the whistle: two faces that have been holding their breath since somebody can remember
    {dur: 1.6, cue: 'whistle', roar: 0.75, captionBy: restLine(2), clock: (_k, g) => g.hours?.to, at: (k, g) => { const p = g.H, by = add(p, g.r, 0.62), f = pitchward(g), e = ease(Math.min(1, Math.max(0, k - 0.3) * 2))
      return {cam: cam(add(add(p, g.u, mix(2.5, 2.1, ease(k))), g.r, 0.31), g.small ? 1.4 : 1.7, add(p, g.r, 0.31), g.small ? 1.18 : 1.5, g.tall ? 54 : 40), hero: {...p, face: turned(f, face(p, by), e * 0.8), pose: {mood: k > 0.25 ? 'smile' : 'worried', lookDown: 0.05}}, other: {...by, face: turned(f, face(by, p), e * 0.8), pose: {mood: k > 0.25 ? 'smile' : 'worried', gesture: k > 0.45 ? 'shoulder' : null}}, more: kidThere(g, p, {mood: 'smile', lookDown: -0.3})} }},
    // out with everybody, into the dark of the passage and the song in it
    {dur: 1.9, cue: 'swell', roar: 0.4, captionBy: restLine(3), clock: (_k, g) => g.hours?.to, at: (k, g) => { const go = mix(-1.5, -3.8, k), p = add(g.H, g.u, go), by = add(p, g.r, 0.6), back = pitchward(g) + Math.PI
      return {cam: cam(add(add(g.H, g.u, mix(0.15, -0.9, k)), g.r, 0.3), 1.55, add(add(g.H, g.u, -8), g.r, 0.3), 1.3, g.tall ? 52 : 44), hero: {...p, face: back, pose: {speed: 1.2, mood: 'smile'}}, other: {...by, face: back, pose: {speed: 1.2, mood: 'warm'}}, more: g.kid ? [{...add(p, g.r, -0.5), who: FILM_KID, face: back, pose: {speed: 1.2, mood: 'smile'}}] : []} }},
  ],
}
export const MATCH_FILMS: ReadonlySet<FilmId> = new Set<FilmId>(['kick-off', 'the-goal', 'closing-minutes', 'goal-again', 'whistle-won', 'whistle-lost', 'whistle-drew', 'match-rest'])

/**
 * The picture under the cold open's two lines (`COLD_OPEN`, 2.6 s a line): Dad on his step with the radio, then the boy
 * who is about to be called. Nobody is moved: each stands where the street has him. It has no lines of its own.
 */
const COLD_OPEN_FILM: Film = {
  with: 'dad', after: null,
  shots: [
    {dur: 2.6, at: (k, g) => { const side = {x: -g.v.z, z: g.v.x}
      return {cam: cam(add(add(g.K, g.v, mix(-3.4, -2.7, ease(k))), side, 0.7), mix(1.6, 1.45, k), g.K, 1.3, g.tall ? 44 : 36), hero: {...g.H, face: face(g.H, g.K), pose: {mood: 'neutral'}}, other: {...g.K, face: face(g.K, add(g.K, g.v, -1)) + 0.5, pose: {mood: 'neutral', lookDown: 0.45, gesture: 'shrug'}}} }},
    {dur: 60, at: (k, g) => { const side = {x: -g.d.z, z: g.d.x}, kk = Math.min(1, k * 60 / 4)
      return {cam: cam(add(add(g.H, g.d, mix(2.6, 2.2, ease(kk))), side, 0.55), 0.92, g.H, 0.98, g.tall ? 40 : 34), hero: {...g.H, face: face(g.H, g.K), pose: {mood: kk > 0.4 ? 'smile' : 'neutral', lookDown: -0.15, joy: 0.6}}, other: {...g.K, face: face(g.K, g.H), pose: {mood: 'warm', gesture: 'wave'}}} }},
  ],
}

/**
 * THE FIRST ARRIVAL (directors' book, 1.12.2026, every club): the first time he physically reaches the ground for a night,
 * one continuous take from the road to his father's shoulder and the child's look; the street is given back only once he
 * has taken in where he stands. Cast and town are the club's own (the father is the street's `dad`). An away night heard
 * at home never plays it (`arrival.ts`). No fact on the glass: no night, no score.
 */
const FIRST_ARRIVAL: Film = {
  with: 'dad', after: null,
  shots: [
    // the road: low behind the two of them, walking up to the noise; the camera keeps coming (one take with the next shot)
    {dur: 4.2, lens: 'dolly', cue: 'crowd', at: (k, g) => { const p = add(g.H, g.u, mix(-FILM_WALK, -FILM_WALK * 0.3, k)), dad = add(p, g.r, 0.58), f = fwd(g)
      return {cam: cam(add(add(p, g.u, -3.0), g.r, 0.25), mix(0.95, 1.25, ease(k)), add(p, g.u, 8), mix(1.7, 2.2, k), 42), hero: {...p, face: f, pose: {speed: 1.3, mood: 'smile', lookDown: -0.2}}, other: {...dad, face: f, pose: {speed: 1.3, mood: 'warm', reach: 'shoulder'}}} }},
    // the shoulder: the same move goes on and rises past his father's shoulder to where a boy on it sees the ground open up
    {dur: 3.8, lens: 'dolly', caption: 'film.first-arrival.1', at: (k, g) => { const p = add(g.H, g.u, mix(-FILM_WALK * 0.3, 0, ease(k))), dad = add(p, g.r, 0.58), f = fwd(g)
      return {cam: cam(add(add(p, g.u, mix(-3.0, -0.6, ease(k))), g.r, mix(0.25, 0.5, ease(k))), mix(1.25, 2.05, ease(k)), add(p, g.u, 12), mix(2.2, 3.4, ease(k)), mix(42, 54, k)), hero: {...p, face: f, pose: {speed: k < 0.85 ? 1 : 0, mood: 'surprised', lookDown: -0.5}}, other: {...dad, face: f, pose: {speed: k < 0.85 ? 1 : 0, mood: 'proud', gesture: 'shoulder', reach: 'shoulder'}}} }},
    // the child's look: close, up at it all, and then at his father; the street is his again after this
    {dur: 3.6, lens: 'close', caption: 'film.first-arrival.2', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.58)
      return {cam: closeCam(g, k, g.tall ? 38 : 32), hero: {...p, face: k < 0.55 ? fwd(g) : face(p, dad), pose: {mood: k < 0.5 ? 'surprised' : 'proud', lookDown: k < 0.55 ? -0.55 : -0.35, joy: 1}}, other: {...dad, face: face(dad, p), pose: {mood: 'warm', lookDown: 0.3, reach: 'shoulder', bend: 0.25}}} }},
  ],
}

/**
 * BRIDGES (owner, 30.11.2026: "new transitions must be created, inspired by THE WORKER's, so the story is whole and flows").
 * THE WORKER's law, kept: a bridge is a CUT, not a fact. It says nothing about the match it leads into or out of: a year,
 * an age, a town, a morning. Every shot is under three seconds, taken in the live street by the same camera, skippable
 * anywhere, and with reduced motion each shot is one held frame. `lens` names how each is taken; `match` is the same
 * frame as an earlier shot with something in it changed (the body, the hour).
 */
const fwd = (g: Geo) => face({x: 0, z: 0}, g.u)
const none = (g: Geo): FilmActor => ({...g.H, face: fwd(g), pose: {}})
const stand = (p: V, f: number, pose: FilmPose): FilmActor => ({...p, face: f, pose})
/** close on him, from the front and a little to the side */
const closeCam = (g: Geo, k: number, fov = 32): FilmCam => cam(add(add(g.H, g.u, mix(1.8, 1.65, ease(k))), g.r, -0.5), 1.12, g.H, 1.08, fov)
const worn = (g: Geo, on = true) => (g.scarf ? on : undefined)

/** the night going by in his room, over the part of it a shot holds; asked for without hours (a talk about the morning) the light stays as it is */
const night = (a: number, b: number) => (k: number, g: Geo): number | undefined => (g.hours ? nightInRoom(g.hours, mix(a, b, k)) : undefined)

/** a weekday becomes a matchday: the street in the morning from a dolly, the dial turning, the scarf taken up */
const MATCHDAY_MORNING: Film = {
  kind: 'bridge', with: null, after: null, title: 'hood.bridge.matchday',
  shots: [
    {dur: 1.4, lens: 'dolly', clock: night(0, 0.42), at: (k, g) => ({cam: cam(add(add(g.H, g.u, -3), g.r, mix(-1.6, 1.2, k)), 1.5, add(g.H, g.u, 12), 2.6, 44), hero: stand(g.H, fwd(g), {mood: 'neutral'}), other: none(g)})},
    {dur: 1.2, lens: 'plate', insert: 'dial', cue: 'radio', clock: night(0.42, 0.75), at: (_k, g) => ({cam: cam(add(add(g.H, g.u, -3), g.r, 1.2), 1.5, add(g.H, g.u, 12), 2.6, 44), hero: stand(g.H, fwd(g), {mood: 'neutral'}), other: none(g)})},
    {dur: 1.0, lens: 'close', insert: 'title', cue: 'click', clock: night(0.75, 1), at: (k, g) => ({scarf: worn(g, k > 0.35), cam: closeCam(g, k), hero: stand(g.H, fwd(g), {mood: k > 0.35 ? 'smile' : 'neutral', lookDown: mix(0.4, -0.1, ease(k)), joy: 0.7}), other: none(g)})},
  ],
}

/** an ordinary morning (owner, 15.12.2026: "every day opens like a film"): the street waking from a dolly, then him, close,
 *  and the narrator's line over both (story/narrator.ts); the title says only the morning and his age */
const NEW_DAY: Film = {
  kind: 'bridge', with: null, after: null, title: 'hood.bridge.morning',
  shots: [
    {dur: 2.4, lens: 'dolly', clock: night(0, 0.58), at: (k, g) => ({scarf: worn(g), cam: cam(add(add(g.H, g.u, -3.2), g.r, mix(-1.8, 1.0, k)), mix(1.9, 1.6, ease(k)), add(g.H, g.u, 10), 2.4, 46), hero: stand(g.H, fwd(g), {mood: 'neutral', lookDown: 0.15}), other: none(g)})},
    {dur: 2.2, lens: 'close', insert: 'title', clock: night(0.58, 1), at: (k, g) => ({scarf: worn(g), cam: closeCam(g, k), hero: stand(g.H, fwd(g), {mood: k > 0.5 ? 'warm' : 'neutral', lookDown: mix(0.3, -0.05, ease(k))}), other: none(g)})},
  ],
}

/**
 * THE DAY TURNS (dayTurn.ts; owner, 26.12.2026: "a day that goes into evening, into night, into a new day"). ONE move of the
 * lens, out of the game and back into it: it leaves from the picture he is playing in, lifts to the sky over his street while
 * the light goes (the lamps and the windows come on under it), and in the dark there is nothing in the picture but sky. When it
 * comes down again it is another day, at his own door, at the hour of whatever is waiting for him; the last second is the
 * game's own lens. The narrator says what is in the air that morning (entry-words.ts), never what will happen.
 */
const skyward = (at: V, u: V, e: number, small: boolean): FilmCam => {
  const c = add(at, u, mix(-3.9, -2.9, e)), y = mix(small ? 1.75 : 2.15, 3.1, e), up = mix(-0.04, 1.08, e) // (radians over the horizon)
  return cam(c, y, add(c, u, 12 * Math.cos(up)), y + 12 * Math.sin(up), mix(50, 46, e))
}
const facing = (g: Pick<Geo, 'F'>): V => ({x: Math.sin(g.F), z: Math.cos(g.F)})
const DAY_TURN: Film = {
  kind: 'bridge', with: null, after: null,
  ends: g => ({...(g.P ?? g.H), face: face({x: 0, z: 0}, g.pu ?? facing(g))}),
  shots: [
    {dur: 2.7, lens: 'crane', glide: true, clock: (k, g) => (g.hours ? duskAt(g.hours, k) : undefined), marks: [{at: 1.4, cue: 'door'}],
      at: (k, g) => ({scarf: worn(g), cam: skyward(g.H, facing(g), ease(Math.max(0, (k - 0.12) / 0.88)), g.small), hero: stand(g.within ? add(g.H, facing(g), -40) : g.H, g.F, {mood: 'neutral', lookDown: -0.15}), other: none(g)})},
    {dur: 2.9, lens: 'crane', mark: 'turn', clock: (k, g) => (g.hours ? dawnAt(g.hours, k) : undefined), marks: [{at: 1.7, cue: 'bell'}],
      at: (k, g) => { const p = g.P ?? g.H, u = g.pu ?? facing(g)
        return {scarf: worn(g), cam: skyward(p, u, 1 - ease(Math.max(0, (k - 0.22) / 0.78)), g.small), hero: stand(p, face({x: 0, z: 0}, u), {mood: 'neutral', lookDown: -0.05}), other: none(g)} }},
    {dur: 1.2, lens: 'match', street: true, clock: (_k, g) => g.hours?.to,
      at: (_k, g) => { const p = g.P ?? g.H, u = g.pu ?? facing(g); return {scarf: worn(g), cam: skyward(p, u, 0, g.small), hero: stand(p, face({x: 0, z: 0}, u), {mood: 'warm'}), other: none(g)} }},
  ],
}
/** the same day, later: the light runs over him where he stands, the lens goes up with it and comes back */
const LATER_TURN: Film = {
  kind: 'bridge', with: null, after: null,
  shots: [
    {dur: 2.8, lens: 'crane', glide: true, clock: (k, g) => (g.hours ? laterAt(g.hours, k / 0.86) : undefined),
      at: (k, g) => ({scarf: worn(g), cam: skyward(g.H, facing(g), 0.62 * ease(1 - Math.abs(2 * k - 1)), g.small), hero: stand(g.H, g.F, {mood: 'neutral'}), other: none(g)})},
    {dur: 1, lens: 'match', street: true, clock: (_k, g) => g.hours?.to, at: (_k, g) => ({scarf: worn(g), cam: skyward(g.H, facing(g), 0, g.small), hero: stand(g.H, g.F, {mood: 'neutral'}), other: none(g)})},
  ],
}

/** the radio's round dial is the round head of the floodlight over the roofs, and the crane comes down onto the street filling toward the ground */
const DIAL_TO_FLOODLIGHT: Film = {
  kind: 'bridge', with: null, after: null,
  shots: [
    {dur: 1.2, lens: 'plate', insert: 'dial', cue: 'radio', at: (k, g) => ({scarf: worn(g), cam: closeCam(g, k), hero: stand(g.H, fwd(g), {mood: 'neutral', lookDown: 0.3}), other: none(g)})},
    {dur: 1.6, lens: 'match', cue: 'crowd', caption: 'hood.bridge.floodlight', at: (k, g) => ({scarf: worn(g), cam: cam(add(g.H, g.u, g.small ? -1.9 : -2.6), g.small ? 1.1 : 1.45, add(g.H, g.u, 30), mix(12, 14.5, ease(k)), g.tall ? 46 : 38), hero: stand(g.H, fwd(g), {mood: 'surprised', lookDown: -0.5}), other: none(g)}), flood: k => Math.min(1, Math.max(0, k - 0.12) * 5)},
    {dur: 2.0, lens: 'crane', caption: 'hood.bridge.floodlight', at: (k, g) => ({scarf: worn(g), cam: cam(add(add(g.H, g.u, mix(-4.4, -3.4, ease(k))), g.r, 0.5), mix(2.9, g.small ? 1.85 : 2.2, ease(k)), add(g.H, g.u, mix(26, 9, ease(k))), mix(11, g.small ? 0.9 : 1.2, ease(k)), g.tall ? 56 : 48), hero: stand(g.H, fwd(g), {mood: 'smile', lookDown: mix(-0.45, -0.15, ease(k))}), other: none(g)}), flood: k => Math.min(1, (1 - k) * 4)},
  ],
}

/** the gate at kick-off: the tunnel at a boy's height, and its mouth opening on the pitch. Nothing on the glass: no sides, no score */
const STREET_TO_STAND: Film = {
  kind: 'bridge', with: null, after: null,
  shots: [
    {dur: 1.2, lens: 'dolly', cue: 'murmur', at: (k, g) => ({cam: cam(add(add(g.H, g.u, mix(-2.6, -1.9, k)), g.r, 0.25), 1.0, add(g.H, g.u, 8), 1.3, 44), hero: stand(g.H, fwd(g), {mood: 'surprised', lookDown: -0.3}), other: none(g)})},
    {dur: 2.6, lens: 'crane', cue: 'swell', captionBy: g => (g.sky === 'again' ? 'film.sky.again' : 'hood.bridge.stand'), at: (k, g) => { const e = ease(k)
      if (g.sky) return {cam: cam(add(g.H, g.u, mix(-1.9, -6.5, e)), mix(1.05, 10.5, e), add(g.H, g.u, mix(12, 34, e)), mix(1.2, -3, e), mix(44, g.tall ? 62 : 54, e)), hero: stand(g.H, fwd(g), {mood: 'surprised', lookDown: -0.2}), other: none(g)}
      return {cam: cam(add(add(g.H, g.u, mix(-2.2, -3.0, e)), g.r, 0.2), mix(1.2, 2.6, e), add(g.H, g.u, 26), mix(1.0, -4.5, e), mix(46, 56, e)), hero: stand(g.H, fwd(g), {mood: 'surprised', lookDown: -0.2}), other: none(g)} }},
  ],
}

/**
 * Full time, and the way home: three pictures of one walk. `toward` is home. NOTHING of the night is printed or said: no
 * score, no scorer, no side. The picture is only how the two of them walk. It is played once the night has been lived
 * to the whistle (`walkHomeOf`), never before.
 */
const beside = (g: Geo, p: V) => add(p, g.r, 0.58)
/** the two of them close, walking: the lens at a grown man's chest, aimed between the two heads, so the boy's head and
 *  Dad's both hold in the frame on a desk (16:9, Dad's crown was cut at 32°) and on a phone held upright (390×844) */
export const TWO_CLOSE = {dist: 2.6, y: 1.4, ly: 1.42, fov: 36, tallFov: 56} as const
const twoClose = (g: Geo, mid: V): FilmCam => cam(add(add(mid, g.u, TWO_CLOSE.dist), g.r, -0.4), TWO_CLOSE.y, mid, TWO_CLOSE.ly, g.tall ? TWO_CLOSE.tallFov : TWO_CLOSE.fov)
const kidMore = (g: Geo, p: V, pose: FilmPose) => (g.kid ? [{...add(p, g.r, -0.5), who: FILM_KID, face: fwd(g), pose}] : [])
const WALK_HOME_WON: Film = {
  kind: 'bridge', with: 'dad', after: null,
  shots: [
    {dur: 1.4, lens: 'long', cue: 'clap', at: (k, g) => { const p = add(g.H, g.u, mix(0, 2, k)), dad = beside(g, p), mid = add(p, g.r, 0.29)
      return {scarf: worn(g), cam: cam(add(add(mid, g.u, mix(4.6, 4.0, k)), g.r, 0.3), 1.2, mid, 1.2, g.tall ? 44 : 36), hero: stand(p, fwd(g), {speed: 1.4, mood: 'laugh', joy: 1, celebrate: k < 0.5}), other: stand(dad, fwd(g), {speed: 1.4, mood: 'laugh', joy: 1}), more: kidMore(g, p, {speed: 1.4, mood: 'laugh', joy: 1})} }},
    {dur: 1.2, lens: 'close', at: (k, g) => { const p = add(g.H, g.u, mix(2, 3, k)), dad = beside(g, p), mid = add(p, g.r, 0.29)
      return {scarf: worn(g), cam: twoClose(g, mid), hero: stand(p, fwd(g) + 0.3, {speed: 1.2, mood: 'proud', lookDown: -0.4, joy: 1}), other: stand(dad, fwd(g) - 0.2, {speed: 1.2, mood: 'proud', lookDown: 0.3, reach: 'shoulder'}), more: kidMore(g, p, {speed: 1.2, mood: 'smile'})} }},
    {dur: 2.6, lens: 'crane', caption: 'hood.bridge.home.won', at: (k, g) => { const p = add(g.H, g.u, mix(3, 5, k)), dad = beside(g, p), e = ease(k)
      return {scarf: worn(g), cam: cam(add(add(p, g.u, -3.2), g.r, 0.3), mix(1.0, 1.8, e), add(p, g.u, 12), mix(2, 4.2, e), 44), hero: stand(p, fwd(g), {speed: 1.2, mood: 'proud', joy: 1}), other: stand(dad, fwd(g), {speed: 1.2, mood: 'proud', reach: 'shoulder'}), more: kidMore(g, p, {speed: 1.2, mood: 'smile'})} }},
  ],
}
const WALK_HOME_LOST: Film = {
  kind: 'bridge', with: 'dad', after: null,
  shots: [
    {dur: 1.6, lens: 'long', at: (k, g) => { const p = add(g.H, g.u, mix(0, 1.4, k)), dad = beside(g, p)
      return {scarf: worn(g), cam: cam(add(add(p, g.u, -3.6), g.r, 0.2), 1.9, add(p, g.u, 6), 0.9, 40), hero: stand(p, fwd(g), {speed: 0.7, mood: 'neutral', lookDown: 0.45}), other: stand(dad, fwd(g), {speed: 0.7, mood: 'neutral', lookDown: 0.3}), more: kidMore(g, p, {speed: 0.7, mood: 'neutral', lookDown: 0.4})} }},
    {dur: 2.4, lens: 'dolly', caption: 'hood.bridge.home.lost', at: (k, g) => { const p = add(g.H, g.u, mix(1.4, 3.2, k)), dad = beside(g, p), mid = add(p, g.r, 0.29)
      return {scarf: worn(g), cam: cam(add(add(mid, g.r, -4.6), g.u, mix(0.4, 0.9, k)), 1.3, mid, 1.15, g.tall ? 40 : 30), hero: stand(p, fwd(g), {speed: 0.7, mood: k > 0.6 ? 'warm' : 'neutral', lookDown: mix(0.45, 0.1, ease(k))}), other: stand(dad, fwd(g), {speed: 0.7, mood: 'warm', lookDown: 0.3, reach: k > 0.5 ? 'shoulder' : null}), more: kidMore(g, p, {speed: 0.7, mood: 'neutral', lookDown: 0.3})} }},
  ],
}
const WALK_HOME_DREW: Film = {
  kind: 'bridge', with: 'dad', after: null,
  shots: [
    {dur: 1.4, lens: 'long', cue: 'murmur', at: (k, g) => { const p = g.H, dad = beside(g, p)
      return {scarf: worn(g), cam: cam(add(add(p, g.u, mix(-3.0, -3.4, k)), g.r, 0.3), 1.5, add(p, g.u, 6), 1.4, 42), hero: stand(p, fwd(g), {mood: 'neutral'}), other: stand(dad, fwd(g), {mood: 'neutral'}), more: kidMore(g, p, {mood: 'neutral'})} }},
    {dur: 1.2, lens: 'close', at: (k, g) => { const p = g.H, dad = beside(g, p), mid = add(p, g.r, 0.29)
      return {scarf: worn(g), cam: twoClose(g, mid), hero: stand(p, face(p, add(dad, g.u, 1.2)), {mood: 'neutral', lookDown: -0.4}), other: stand(dad, face(dad, add(p, g.u, 1.2)), {mood: 'warm', lookDown: 0.3, gesture: k > 0.25 ? 'shrug' : null}), more: kidMore(g, p, {mood: 'neutral', lookDown: -0.4})} }},
    {dur: 2.6, lens: 'dolly', caption: 'hood.bridge.home.drew', at: (k, g) => { const p = add(g.H, g.u, mix(0, 2.4, k)), dad = beside(g, p)
      return {scarf: worn(g), cam: cam(add(add(g.H, g.u, -2.4), g.r, -0.6), 0.8, add(g.H, g.u, 8), 1.4, 44), hero: stand(p, fwd(g), {speed: 1.1, mood: 'warm'}), other: stand(dad, fwd(g), {speed: 1.1, mood: 'warm'}), more: kidMore(g, p, {speed: 1.1, mood: 'neutral'})} }},
  ],
}

/** the night, and the SAME frame in the morning: the paper is on the table and what it says is his to read (the title says only that it is there) */
const MORNING_AFTER: Film = {
  kind: 'bridge', with: null, after: null, title: 'hood.bridge.after',
  shots: [
    {dur: 1.2, lens: 'close', clock: 23 * 60, cue: 'click', at: (k, g) => ({scarf: worn(g), cam: closeCam(g, k * 0.5, 34), hero: stand(g.H, fwd(g), {mood: 'neutral', lookDown: 0.4}), other: none(g)})},
    {dur: 1.8, lens: 'match', insert: 'title', at: (k, g) => ({scarf: worn(g, false), cam: closeCam(g, k * 0.5, 34), hero: stand(g.H, fwd(g), {mood: 'neutral', lookDown: mix(0.4, -0.1, ease(k))}), other: none(g)})},
  ],
}

/** the first shirt, the next time he walks his street: from the hip along the pavement, and then the heads that turn */
export const NOTICERS = ['mate', 'neighbour'] as const
/** where the two stand: close to his way, so that both turning heads are inside an upright phone's picture */
const noticer = (g: Geo, i: 0 | 1): V => { const n = {x: -g.u.z, z: g.u.x}; return i ? add(add(g.H, g.u, 2.5), n, 0.75) : add(add(g.H, g.u, 3.2), n, -0.75) }
const SHIRT_IN_STREET: Film = {
  kind: 'bridge', with: null, after: null,
  // (he has walked: the game has him where the film leaves him)
  ends: g => ({...add(g.H, g.u, 4.4), face: face({x: 0, z: 0}, g.u)}),
  shots: [
    {dur: 1.4, lens: 'dolly', cue: 'murmur', at: (k, g) => { const n = {x: -g.u.z, z: g.u.x}, p = add(g.H, g.u, mix(0, 2.2, k))
      return {cam: cam(add(add(p, g.u, 0.6), n, 2.3), 0.9, p, 1.0, 40), hero: stand(p, face({x: 0, z: 0}, g.u), {speed: 1.5, mood: 'proud', joy: 0.8}), other: none(g)} }},
    {dur: 2.6, lens: 'long', caption: 'hood.bridge.shirt', at: (k, g) => { const n = {x: -g.u.z, z: g.u.x}, p = add(g.H, g.u, mix(2.2, 4.4, k)), m = noticer(g, 0), nb = noticer(g, 1)
      return {cam: cam(add(add(g.H, g.u, 9), n, 0.4), 1.2, p, 1.1, g.tall ? 34 : 27), hero: stand(p, face({x: 0, z: 0}, g.u), {speed: 1.5, mood: 'laugh', joy: 1}), other: none(g),
        more: [{...m, who: NOTICERS[0], face: face(m, p), pose: {mood: k > 0.25 ? 'surprised' : 'neutral', gesture: k > 0.4 ? 'thumb' : null}}, {...nb, who: NOTICERS[1], face: face(nb, p), pose: {mood: k > 0.55 ? 'smile' : 'neutral', gesture: k > 0.7 ? 'wave' : null}}]} }},
  ],
}

/** the shot's own clock: how far through its move the picture is when this much of its time has gone */
export function timed(t: FilmFx['time'], k: number): number {
  if (t === 'ramp') return k < 0.62 ? 0.28 * (k / 0.62) : 0.28 + 0.72 * ((k - 0.62) / 0.38) // slow, then the snap
  if (t === 'slam') return k < 0.22 ? 0.62 * (k / 0.22) : 0.62 + 0.38 * ((k - 0.22) / 0.78) // the snap, then slow
  if (t === 'drift') return k * 0.35 // a held breath: the move barely goes
  return k
}
/** a FREEZE on the frame a shot reaches at `at`: the picture stops, the name is stamped (Trainspotting) */
const freezeOn = (shot: Shot, at: number, hold: number, name: string): Shot => ({dur: hold, lens: shot.lens ?? 'close', fx: {...shot.fx, time: undefined, freeze: name, flash: false, whip: undefined, say: undefined, chapter: undefined}, at: (_k, g) => { const f = shot.at(timed(shot.fx?.time, at), g); return {...f, hero: {...f.hero, pose: {...f.hero.pose, speed: 0}}, other: {...f.other, pose: {...f.other.pose, speed: 0}}} }})
/**
 * ACT ONE (owner, 15–16.12.2026: "the player must be IN the film"; "it flickers, it jumps, it does not tell a story: make
 * it good, then excellent"). A story in five movements, each shot long enough to be lived, every cut motivated, the move
 * of one shot finished in the next. His own flat, his own father, his own street; the film does not end, it becomes the
 * game. Trainspotting gives the freezes and the names, City of God the chapter card, Forrest Gump the narrator and the
 * radio (the object that starts a life), The Last Dance nothing yet (that is the nights). Beat sheet, 27 s:
 *
 *   0.0  THE RADIO   Dad's radio on the shelf in the half dark, the dial warm; the lens creeps in.   super8   N1 starts
 *                    (sound: the radio's crowd, far and thin)
 *   3.0  WAKING      his room, low along him: he hears it, lifts his head, the smile                    super8
 *   7.5  THE DOOR    over his shoulder: Dad in the doorway, he tilts his head: come on              super8
 *  10.7  FREEZE      DAD.                                                                            freeze
 *  12.1  THE RUN     he goes past the lens, the lens turns after him toward the door (no whip)       raw
 *  14.3  THE STREET  across the road: the door, he comes out, stops, looks up the street             raw
 *  17.9  FREEZE      ME. SIX.                                                                        freeze
 *  19.1  THE WORLD   behind him the crane rises slowly over the roofs and the bunting, up the street super8   N2 starts
 *                    to the end of the world: ACT ONE / WHO GAVE IT TO YOU                                     chapter
 *  24.1  HIS         down behind his back into the street's own lens: the stick is his, no cut       the game's look
 */
/** a lens that sees him through whatever stands between (a lamp post, a street tree): nothing nearer than just short of him is drawn */
const clearTo = (c: FilmCam, p: V, y = 1, margin = 1.4): FilmCam => ({...c, near: Math.max(0.3, Math.min(Math.hypot(c.x - p.x, c.y - y, c.z - p.z) - margin, c.y * 1.1))})
const acOut = (g: Geo, n = 1.5) => (g.door ? add(g.door, g.out, -n) : g.H)
/** up the street from the pavement outside his door (not from his room) */
const acUp = (g: Geo) => unit(acOut(g), g.T ?? add(acOut(g), g.u, 10), g.u)
const AC_DOOR: Shot = {dur: 3.2, lens: 'long', cue: 'click', fx: {grade: 'super8'}, at: (k, g) => ({cam: {...cam(add(add(g.H, g.d, mix(-1.25, -0.95, ease(k))), g.r, g.tall ? 0.6 : 0.38), mix(1.0, 1.05, k), g.K, mix(1.55, 1.48, ease(k)), g.tall ? 44 : 36), near: 0.2},
  hero: stand(g.H, face(g.H, g.K), {mood: 'smile', lookDown: -0.4}), other: stand(g.K, face(g.K, g.H), {mood: k < 0.4 ? 'warm' : 'smile', gesture: k > 0.35 ? 'wave' : null, lookDown: 0.3})})}
const AC_STREET: Shot = {dur: 3.6, lens: 'long', cue: 'crowd', fx: {grade: 'raw'}, at: (k, g) => { const e = ease(Math.min(1, k * 1.5)), D = acOut(g, mix(0.1, 1.5, e)), U = acUp(g), f = k < 0.62 ? face(g.door ?? g.H, D) : face({x: 0, z: 0}, U)
  return {cam: clearTo(cam(add(add(acOut(g), U, mix(5.0, 4.2, ease(k))), g.out, -0.4), 1.35, add(D, U, 0.3), 1.0, g.tall ? 46 : 38), D), hero: stand(D, f, {speed: k < 0.6 ? 1.6 : 0, mood: k < 0.6 ? 'laugh' : 'surprised', lookDown: k < 0.6 ? 0 : -0.35, joy: 1}), other: none(g)} }}
const ACT_CHILD: Film = {
  kind: 'bridge', with: 'dad', after: null,
  ends: g => ({...acOut(g), face: face({x: 0, z: 0}, acUp(g))}),
  shots: [
    // THE RADIO: Dad's radio, the dial warm in the half dark; the lens creeps in on it
    {dur: 3.0, lens: 'close', cue: 'radio', fx: {grade: 'super8', say: 'story.narr.act-child.1'}, at: (k, g) => { const R = g.A ?? g.H, out = g.O ?? unit(g.H, R, g.u), e = ease(k), side = {x: -out.z, z: out.x}
      return {cam: {...cam(add(add(R, out, mix(1.55, g.A ? 0.85 : 1.2, e)), side, mix(0.5, 0.22, e)), mix(1.3, 1.14, e), R, mix(0.94, 0.98, e), g.tall ? 56 : 36), near: 0.15}, hero: stand(g.H, face(g.H, R), {mood: 'neutral', lookDown: 0.2}), other: stand(g.door ?? add(g.K, g.d, 4), face(g.K, g.H), {mood: 'warm'})} }},
    // WAKING: low along him; he hears it, lifts his head, the smile comes
    {dur: 4.5, lens: 'match', fx: {grade: 'super8'}, at: (k, g) => { const e = ease(k)
      return {cam: {...cam(add(add(g.H, g.r, mix(1.5, 1.15, e)), g.d, mix(-0.55, 0.1, e)), mix(0.6, 0.85, e), add(g.H, g.d, 0.2), mix(0.8, 0.98, e), g.tall ? 38 : 32), near: 0.2},
        hero: stand(g.H, face(g.H, g.K), {mood: k < 0.45 ? 'neutral' : 'smile', lookDown: mix(0.45, -0.25, ease(Math.min(1, k * 1.3)))}), other: stand(g.K, face(g.K, g.H), {mood: 'warm'})} }},
    AC_DOOR,
    freezeOn(AC_DOOR, 0.92, 1.4, 'hood.film.name.dad'),
    // THE RUN: past the lens; the lens turns after him toward the door (a pan, not a whip)
    {dur: 2.2, lens: 'dolly', cue: 'swell', fx: {grade: 'raw'}, at: (k, g) => { const run = Math.min(2.2, Math.hypot(g.K.x - g.H.x, g.K.z - g.H.z) - 0.2), p = add(g.H, g.d, mix(-0.2, run, ease(k))), c = add(add(p, g.d, -2.3), g.r, 0.55)
      return {cam: {...cam(c, 1.05, add(p, g.d, 3), 0.95, g.tall ? 50 : 42), near: 0.2}, hero: stand(p, face(g.H, g.K), {speed: 2.1, mood: 'laugh', joy: 1}), other: stand(add(g.K, g.r, -1.4), face(add(g.K, g.r, -1.4), g.H), {mood: 'laugh'})} }},
    AC_STREET,
    freezeOn(AC_STREET, 0.9, 1.2, 'hood.film.name.me'),
    // THE WORLD: the crane rises slowly behind him over the roofs, up the street; the chapter card
    {dur: 6.0, lens: 'crane', fx: {grade: 'super8', chapter: 'hood.bridge.act.child', say: 'story.narr.act-child.2'}, at: (k, g) => { const D = acOut(g), U = acUp(g), e = ease(k)
      return {cam: clearTo(cam(add(add(D, U, mix(-2.2, -6.5, e)), g.out, 0.6), mix(1.5, 11, e), add(D, U, mix(4, 55, e)), mix(1.3, 4, e), mix(46, 44, e)), D), hero: stand(D, face({x: 0, z: 0}, U), {mood: 'proud', lookDown: -0.35}), other: none(g)} }},
    // HIS: down behind his back into the street's own lens
    {dur: 3.6, lens: 'crane', at: (k, g) => { const D = acOut(g), U = acUp(g), e = ease(k), q = ease(Math.min(1, k * 1.5)) // (the look comes down to him ahead of the lens: he is whole in the picture, over the line, well before it is his)
      return {cam: clearTo(cam(add(add(D, U, mix(-6.5, -4.3, e)), g.out, mix(0.6, 0.3, e)), mix(11, g.kid || g.small ? 1.85 : 2.2, e), add(D, U, mix(55, 8, q)), mix(4, g.small ? 0.75 : 1.05, q), mix(44, 58, e)), D), hero: stand(D, face({x: 0, z: 0}, U), {mood: 'smile', lookDown: -0.2}), other: none(g)} }},
  ],
}

/**
 * THE PAPER FILMS (paper/films.ts): one for each age the approved story turns on. The picture under the paper is the game's
 * own: the film opens on the frame he was playing in (he turns round to the lens: the photograph is taken), and the last
 * print it goes down into IS the street behind his back, so the game is already running when the paper is gone. The first
 * one, before there is a year to leave, goes down into the first frame of Act One.
 */
const paperFilm = (id: PaperId): Film => {
  const f = paperOf(id), len = paperLength(f), turn = f.cold ? 0 : paperTurn(f), title = 'hood.bridge.age'
  if (f.cold) return {kind: 'bridge', with: 'dad', after: null, title, shots: [{dur: len, lens: 'plate', at: (_k, g) => ACT_CHILD.shots[0]!.at(0, g)}]}
  /** round to the lens as the picture is taken; in the new print he looks into it once more, and turns to his street as it opens */
  const about = (from: number, to: number, k: number) => from + (to - from) * ease(Math.max(0, Math.min(1, k)))
  return {kind: 'bridge', with: null, after: null, title, shots: [
    {dur: turn, lens: 'match', street: true, at: (k, g) => ({scarf: worn(g), cam: closeCam(g, 0), hero: stand(g.H, about(g.F, g.F + Math.PI * 0.94, (k * turn) / 0.55), {mood: f.silent ? 'neutral' : 'smile'}), other: none(g)})},
    {dur: len - turn, lens: 'match', street: true, mark: 'turn', at: (k, g) => { const left = (1 - k) * (len - turn)
      return {scarf: worn(g), cam: closeCam(g, 0), hero: stand(g.H, about(g.F + Math.PI * 0.94, g.F, (DIVE + 0.35 - left) / 0.75), {mood: f.silent ? 'neutral' : 'warm', lookDown: -0.05}), other: none(g)} }},
  ]}
}
const PAPER_FILMS = Object.fromEntries(PAPER_IDS.map(id => [`paper-${id}`, paperFilm(id)])) as Record<`paper-${PaperId}`, Film>
/** the paper film a bridge is, or null */
export const paperOfFilm = (id: string): PaperId | null => { const p = id.startsWith('paper-') ? id.slice(6) as PaperId : null; return p && PAPER_IDS.includes(p) ? p : null }

/** a film of time going by over his street */
export const isDayTurn = (id: string): boolean => id === 'day-turn' || isLater(id)
/** the same day, later: over the street, or over the small thing a man beside him does meanwhile (mood.ts) */
export const isLater = (id: string): boolean => id === 'later-turn' || isMood(id) || isDayCut(id)
const BRIDGES: Readonly<Record<BridgeId, Film>> = {'matchday-morning': MATCHDAY_MORNING, 'dial-to-floodlight': DIAL_TO_FLOODLIGHT, 'street-to-stand': STREET_TO_STAND, 'walk-home-won': WALK_HOME_WON, 'walk-home-lost': WALK_HOME_LOST, 'walk-home-drew': WALK_HOME_DREW, 'morning-after': MORNING_AFTER, 'shirt-in-street': SHIRT_IN_STREET, 'new-day': NEW_DAY, 'day-turn': DAY_TURN, 'later-turn': LATER_TURN, ...MOOD_FILMS, ...DAY_CUT_FILMS, 'act-child': ACT_CHILD, ...PAPER_FILMS}
/**
 * The HOOK on every transition (owner, 17.12.2026: the studio's hook laws on the films between scenes): the last shot of
 * a bridge that carries no line of its own ends on an open loop toward the scene it leads into (`film.hook.<bridge>`).
 * Never a result, a name or a promise the next scene does not keep.
 */
for (const [id, f] of Object.entries(BRIDGES)) { if (paperOfFilm(id) || isDayTurn(id)) continue /* its last words are on its own paper; a day that turns is led into its scene by the scene's own line */; const last = f.shots[f.shots.length - 1]; if (last && !last.caption && !last.captionBy) last.caption = `film.hook.${id}` }
export const BRIDGE_IDS = Object.keys(BRIDGES) as BridgeId[]
export const isBridge = (id: string): id is BridgeId => id in BRIDGES
/** the longest a bridge may be, and the longest one shot of it (THE WORKER's clips ran 1.4 to 2.9 s) */
export const BRIDGE_MAX = 8, BRIDGE_SHOT_MAX = 2.9
/** an ACT opener is the one long transition (owner, 15.12.2026: the player lives the film): up to 18 s, the film hands him the stick in its last shot */
export const ACT_IDS: readonly BridgeId[] = ['act-child'], ACT_MAX = 32, ACT_SHOT_MAX = 6
/** a paper film is one move of one lens, and has room for the print he leaves and the one he goes into */
export const PAPER_MAX = 13
/** the words of a bridge's title insert (filled with age, year, town or nothing: never with a result) */
export const bridgeTitle = (id: BridgeId): string | null => BRIDGES[id].title ?? null
/** the film a year turns on: the paper film of that age, when it is true of this life; else none, and the chapter's card turns
 *  the year (owner, 25.12.2026: no leftovers of the older films; the crane and the scarf played there up to eleven times in a life) */
export const bridgeForAge = (from: number, to: number, has?: (what: 'expecting' | 'child') => boolean): BridgeId | null => { if (to <= from) return null
  const p = paperFor(to, has); return p ? `paper-${p}` : null }
/** what a life holds of the films that need a child: his own on the way, his own. He may have said "No. Us is enough" or
 *  stand godfather (story/drama/love.ts → love:kids): the little one of his grown chapters is somebody else's, and no film shows him one */
export const bridgeHolds = (st: {done: readonly string[]; flags: Readonly<Record<string, unknown>>}, to: number) => (what: 'expecting' | 'child'): boolean => {
  const kids = st.flags['love:kids'], news = st.done.includes('the-news') || !!st.flags['story:expecting']; if (kids === 'none' || kids === 'godchild') return false
  return what === 'expecting' ? news : st.done.includes('their-first') || (news && to > 31) }
/** the two years of an age film, as his chapter cards say them: a year a card holds back is his age here, on both prints */
export const bridgeYears = (from: number, to: number, plate: (age: number) => number | null): {from: string; to: string} => { const a = plate(from), b = plate(to), ok = a !== null && b !== null && a < b; return {from: String(ok ? a : from), to: String(ok ? b : to)} }
/** which bridge a new day is: into a matchday, or out of one when last night's paper is waiting */
export const bridgeForDay = (prev: number, now: number, paper: boolean): BridgeId | null => now === prev ? null : now === 6 ? 'matchday-morning' : prev === 6 && paper ? 'morning-after' : 'new-day'
/** the walk home after a night LIVED TO THE WHISTLE; null until then (the picture of the walk is itself the result) */
export const walkHomeOf = (o: {lived: boolean; ours: number; theirs: number; /** a level night that was won or lost all the same (decided.ts) */ decided?: 'won' | 'lost' | null}): BridgeId | null => !o.lived ? null : o.decided ? `walk-home-${o.decided}` : o.ours > o.theirs ? 'walk-home-won' : o.ours < o.theirs ? 'walk-home-lost' : 'walk-home-drew'
/** a bridge asked for and waiting: which, the ages of an age jump, and when it may play */
export type BridgeAsk = {id: BridgeId; /** the hours that go by in it, when time does (dayTurn.ts) */ hours?: Hours; /** a whole night of them */ night?: boolean; /** he was indoors when it fell */ within?: boolean; ages?: {from: number; to: number} | undefined; /** the ground a mood cut found: who stands where, and the side the lens is on */ room?: {at: V; toward: V}; /** only this far from where it was asked */ from?: {x: number; z: number}; far?: number; /** only in the open street (not in the ground, not in his room) */ out?: boolean; /** the last day it may still play on (`dayIndex`); after it, it is dropped unplayed */ until?: number}
export const dayIndex = (week: number, day: number): number => week * 7 + day
/** a bridge OF a morning: it plays in his own room in the morning light, or not at all */
/** the title of a film that lands on an hour says that hour or nothing: "Morning" stood over the news at eight in the evening (29.12.2026) */
export const saysHour = (title: string | null, to: number | undefined): string | null => (title === 'hood.bridge.morning' && to !== undefined && !['dawn', 'morning'].includes(dayPart(to)) ? null : title)
export const isMorningBridge = (id: BridgeId): boolean => id === 'matchday-morning' || id === 'morning-after' || id === 'new-day'
/** the bridges still worth playing on this day (the day turning does not by itself drop one: a walk home asked at full time outlives the story's turn of the day) */
export const bridgesAlive = (q: readonly BridgeAsk[], today: number): BridgeAsk[] => q.filter(b => b.until === undefined || today <= b.until)
/** where he is and what the street is doing, for the queue */
export type BridgeHere = {x: number; z: number; inGround: boolean; inRoom: boolean; /** dawn or morning */ morning: boolean; /** his hands are busy (a glass that is not a walk, a game on the court, a song he leads) */ busy: boolean; /** seconds of street since the last film ended */ since: number}
/** a bridge never follows a film at once */
export const BRIDGE_GAP = 20
/** the first bridge of the queue that may play here and now, or -1. The film of his age goes before every other and waits for
 *  no gap: the chapter's card has just turned the year, and the film IS that turn. Only the walk home from the night that
 *  ended the chapter comes before it, for he was still the younger one on that walk; then the year follows at once */
export const bridgeDue = (q: readonly BridgeAsk[], h: BridgeHere): number => { if (h.busy) return -1
  const here = (b: BridgeAsk): boolean => (isMorningBridge(b.id) ? h.inRoom && h.morning : !b.out || (!h.inGround && !h.inRoom)) && (!b.from || Math.hypot(h.x - b.from.x, h.z - b.from.z) >= (b.far ?? 0)), year = q.findIndex(b => b.ages && here(b))
  const home = year < 0 ? -1 : q.findIndex(b => b.id.startsWith('walk-home') && here(b)); if (home >= 0) return home
  // (no morning and no road is seen at the new age while the film that turns it still waits)
  return year >= 0 ? year : h.since < BRIDGE_GAP || q.some(b => b.ages) ? -1 : q.findIndex(here) }
/**
 * THE FILM OF HIS YEAR IS PART OF HIS SAVE: asked for when the chapter turns, written down with the life, and struck off when
 * it has played (or been skipped). A page loaded again in between still opens on it, and no life sees the same one twice.
 */
export const AGE_FILM = 'film:age', FILMS_SEEN = 'film:seen'
type Flags = Readonly<Record<string, unknown>>
export const filmSeen = (flags: Flags, id: string): boolean => String(flags[FILMS_SEEN] ?? '').split(' ').includes(id)
/** the ask the save holds, for the age he is; anything older or unreadable is no ask */
export const filmWaiting = (flags: Flags, age: number): BridgeAsk | null => { const [id, a, b] = String(flags[AGE_FILM] ?? '').split('|'), from = Number(a), to = Number(b)
  return id && isBridge(id) && paperOfFilm(id) && a && b && from < to && to === age && !filmSeen(flags, id) ? {id, ages: {from, to}, out: true} : null }
/** what is written when a year's film is asked for: one film at a time, so two years that turn before he is back in the street are one jump, from the age he last was */
export const askYear = (q: readonly BridgeAsk[], ask: BridgeAsk & {ages: {from: number; to: number}}): {q: BridgeAsk[]; ask: BridgeAsk; flag: string} => { const old = q.find(b => b.ages)?.ages
  const one: BridgeAsk = {...ask, ages: {from: old ? Math.min(old.from, ask.ages.from) : ask.ages.from, to: ask.ages.to}}
  return {q: [...q.filter(b => !b.ages), one], ask: one, flag: `${one.id}|${one.ages!.from}|${one.ages!.to}`} }
/** the year turned again before its film was seen, into an age that has none: the film that waits carries him the whole way */
export const yearFilm = (q: readonly BridgeAsk[], id: BridgeId | null): BridgeId | null => id ?? q.find(b => b.ages)?.id ?? null
/** and when it has been seen */
export const yearSeen = (flags: Flags, id: string): Record<string, string> => ({[AGE_FILM]: '', ...(paperOfFilm(id) && !filmSeen(flags, id) ? {[FILMS_SEEN]: `${String(flags[FILMS_SEEN] ?? '')} ${id}`.trim()} : {})})
/** the walk home, or the first shirt out in the street: written with the life while it waits, so a page loaded again does not lose it */
export const BRIDGE_NEXT = 'film:next'
export const bridgeNote = (b: BridgeAsk & {until: number}): string => `${b.id}|${b.until}`
export const bridgeKept = (flags: Flags, today: number): BridgeAsk | null => { const [id, u] = String(flags[BRIDGE_NEXT] ?? '').split('|'), until = Number(u)
  return id && u && isBridge(id) && until >= today ? {id, out: true, until} : null }
/**
 * THE LAST SHOT (the owner's screenplay, the ending): the open cupboard, his rail, the shelf, the stubs. A second hand comes
 * into the frame and hangs its own first shirt: the season the game is played in, never a result (the future is open).
 * It follows the door at the end of the way home (the host plays it after the gesture, `story/ending.ts → LAST_SHOT`).
 */
const LAST_SHOT_FILM: Film = {
  with: null, after: null,
  shots: [
    // the cupboard, open: held still, the camera at his shoulder, looking where he looks
    {dur: 3.6, lens: 'plate', caption: 'film.last-shot.1', at: (k, g) => {
      // over his shoulder from a step back and to the side: he stands in the left of the frame, what he looks at fills the rest
      const c = {...cam(add(add(g.H, g.d, -4.2), g.r, 2.0), mix(2.5, 2.3, ease(k)), add(g.H, g.d, 1.6), 1.0, mix(48, 44, ease(k))), near: 0.4}
      return {cam: c, hero: {...g.H, face: face(g.H, add(g.H, g.d, 1)), pose: {mood: 'warm', lookDown: 0.15}}, other: {...g.H, face: 0, pose: {}}} }},
    // the second hand: somebody small comes into the frame and hangs a first shirt of their own beside his
    {dur: 4.4, insert: 'shirt', cue: 'stamp-new', caption: 'film.last-shot.2', at: (k, g) => {
      const kid = add(add(g.H, g.r, mix(1.4, 0.55, ease(Math.min(1, k * 1.6)))), g.d, 0.2), hang = add(g.H, g.d, 0.85)
      // from the side, low: his hand and the small one's hand meet on the shirt between them
      const c = {...cam(add(add(g.H, g.r, -2.4), g.d, 0.5), 1.35, add(g.H, g.d, 0.6), 1.05, g.tall ? 48 : 40), near: 0.4}
      return {cam: c, prop: {kind: 'shirt', x: hang.x, y: mix(1.0, 1.25, ease(k)), z: hang.z, face: face(hang, g.H), w: 0.46},
        hero: {...g.H, face: face(g.H, kid), pose: {mood: 'smile', lookDown: 0.3}},
        other: {...g.H, face: 0, pose: {}},
        more: [{...kid, who: FILM_KID, face: face(kid, hang), pose: {mood: 'proud', gesture: 'give', reach: 'chest'}}]} }},
  ],
}

/**
 * THE OPENING (birthFilm.ts): a film on a set of its own, played by the engine; of those pictures only their length and
 * their sound is here. Its last picture is the game itself (owner, 29.12.2026: "an ending in a frame that goes straight on into the
 * game, in the same frame"): the lens that went out through his window is high over his neighbourhood, long; it falls and opens
 * as it falls, he runs out into the open under it, and the last second is the game's own lens. Nothing is cut and nothing goes dark.
 */
const LAND = 4.9
// (its last numbers are the street's own rig for him standing still: rush-render/stage.ts → `outside`)
export const landing = (g: Pick<Geo, 'H' | 'F' | 'small' | 'fly'>, k: number): FilmCam => {
  const u = facing(g), e = ease(k), back = mix(g.fly?.back ?? 15, g.small ? 3 : 3.4, ease(k * 1.05)), side = mix(g.fly?.side ?? 0, 0, ease(k * 1.05)), y = mix(27, g.small ? 1.95 : 2.25, ease(Math.pow(k, 0.9)))
  return cam(add(add(g.H, u, -back), {x: u.z, z: -u.x}, side), y, add(g.H, u, mix(30, 6, e)), mix(9, g.small ? 0.6 : 0.85, ease(k * 1.02)), mix(30, 56, ease(Math.max(0, k - 0.15) / 0.85)))
}
const OPENING: Film = {with: null, after: null, shots: [
  ...BIRTH_SHOTS.filter(s => s.id !== 'land').map((s): Shot => ({dur: s.dur, ...(s.id === 'stand' ? {cue: 'roar'} : {}), at: (_k, g) => ({cam: landing(g, 0), hero: stand(g.H, g.F, {}), other: none(g)})})),
  {dur: LAND, lens: 'crane', open: true, at: (k, g) => { const run = Math.max(0, 1 - k / 0.62), from = add(g.H, facing(g), -9 * run)
    return {cam: landing(g, k), hero: stand(from, g.F, run > 0 ? {speed: 2.6 * Math.min(1, run * 4), mood: 'smile', lookDown: -0.1} : {mood: 'warm', lookDown: -0.2}), other: none(g)} }},
  {dur: birthLength() - birthSetEnd() - LAND, lens: 'match', street: true, at: (_k, g) => ({cam: landing(g, 1), hero: stand(g.H, g.F, {mood: 'warm', lookDown: -0.15}), other: none(g)})},
]}

export const FILMS: Readonly<Record<FilmId, Film>> = {...BRIDGES, ...WON_FILMS, ...TURN_SHOTS, ...ANSWER_FILMS, 'last-shot': LAST_SHOT_FILM, ...FIRST_FILMS, 'with-dad': WITH_DAD, 'same-step': SAME_STEP, 'their-first': THEIR_FIRST, 'kick-off': KICK_OFF, 'the-goal': THE_GOAL, 'closing-minutes': CLOSING, 'goal-again': GOAL_AGAIN, 'whistle-won': WHISTLE_WON, 'whistle-lost': WHISTLE_LOST, 'whistle-drew': WHISTLE_DREW, 'match-rest': MATCH_REST, 'cold-open': COLD_OPEN_FILM, 'first-arrival': FIRST_ARRIVAL, opening: OPENING}
export const FILM_IDS = Object.keys(FILMS) as FilmId[]
/**
 * THE FILMS THAT ARE SHOWN (owner, 27.12.2026: every old transition film goes): the opening, the whistle and the goal of a
 * night he is living, the last shot of the life, and the 27 on paper. A thing that comes into his life for the first time is filmed
 * live, as he is that day (firsts.ts), and so is a success (triumph.ts) and a turn (turns.ts) with its answer (answers.ts); the old films of them are gone. One question, asked by every door to a film.
 */
const LIVE_FILMS: ReadonlySet<string> = new Set<FilmId>(['opening', 'last-shot', 'street-to-stand', ...MATCH_FILMS, ...WON_FILM_IDS, ...FIRST_FILM_IDS, ...TURN_FILM_IDS, ...ANSWER_IDS])
export const filmLive = (id: FilmId): boolean => LIVE_FILMS.has(id) || paperOfFilm(id) !== null
/** the picture of the day going by to the next scene (rule life-a-day-is-a-day): over the street, or in his room when the night finds him there */
export const turnFilm = (o: {later: boolean; inRoom: boolean; matchday: boolean}): BridgeId => o.later ? 'later-turn' : o.inRoom ? (o.matchday ? 'matchday-morning' : 'new-day') : 'day-turn'
/** may this bridge be shown? One that carries hours always is: it is the clock itself, and without it the life stands still.
 *  The same picture of a morning with no hours in it is an old film, and is not */
export const bridgeLive = (b: {id: BridgeId; hours?: unknown}): boolean => filmLive(b.id) || !!b.hours
/** the films that are moments of their own (a chapter's last step); the cold open's picture is not one */
export const MOMENT_FILMS = FILM_IDS.filter(id => FILMS[id].after !== null) as Exclude<FilmId, BridgeId>[]

/** the film that follows this mission's last step, if it has one */
export const filmAfter = (mission: string): FilmId | null => FILM_IDS.find(id => FILMS[id].after === mission && filmLive(id)) ?? null
/** the chapter whose recorded night a film's `night` insert shows; null: tonight's (the matchday he is living) */
export const filmNightOf = (id: FilmId): string | null => FILMS[id].after ?? (id === 'cold-open' ? 'the-way-in' : null)
/** every word a film can put on the glass (its lines and its title) */
export const filmWords = (id: FilmId): string[] => { const g = {small: false, kid: false, listening: false} as Geo, out = new Set<string>(); for (const s of FILMS[id].shots) { if (s.caption) out.add(s.caption); if (s.fx?.freeze) out.add(s.fx.freeze); if (s.fx?.chapter) out.add(s.fx.chapter); if (s.captionBy) for (const v of [{small: true}, {kid: true}, {gone: true}, {}, {mind: 'believe' as const}, {mind: 'fear' as const}, {nth: 1}, {nth: 2}, {nth: 3}, ...(['beside', 'grown', 'alone', 'lifted'] as const).map(pair => ({pair})), {sky: 'again' as const}]) { const c = s.captionBy({...g, ...v}); if (c) out.add(c) } } const t = FILMS[id].title; if (t) out.add(t); const p = paperOfFilm(id); if (p) for (const k of paperWords(p)) out.add(k); return [...out] }
/** how each shot of a film is taken, and for how long */
export const filmShots = (id: FilmId): {dur: number; lens: FilmLens | null; insert: FilmInsert; mark: 'turn' | null}[] => FILMS[id].shots.map(s => ({dur: s.dur, lens: s.lens ?? null, insert: s.insert ?? null, mark: s.mark ?? null}))
export const filmWith = (id: FilmId): string => FILMS[id].with ?? ''
/** the music a film is cut to (null: it has only its own sounds) */
export const filmScore = (id: FilmId): FilmScore | null => FILMS[id].score ?? null
/** the second a shot of a film opens at */
export const filmShotAt = (id: FilmId, shot: number): number => FILMS[id].shots.slice(0, shot).reduce((n, s) => n + s.dur, 0)
/** the music of a film at a second of it (null: silence, or a film without music of its own) */
export const filmScoreAt = (id: FilmId, t: number): FilmScorePart | null => (id === 'opening' ? (s => s && {...s, open: 1})(birthScore(t)) : FILMS[id].score ? {...FILMS[id].score!, open: 1} : null)
export const filmHasScore = (id: FilmId): boolean => id === 'opening' || !!FILMS[id].score
export const filmLength = (id: FilmId): number => FILMS[id].shots.reduce((n, s) => n + s.dur, 0)
/** the sounds of a film, by the second each one opens at */
export const filmCues = (id: FilmId): {at: number; cue: string}[] => { const p = paperOfFilm(id); if (p) return paperCues(paperOf(p)); let t = 0; const out: {at: number; cue: string}[] = []; for (const s of FILMS[id].shots) { if (s.cue) out.push({at: t, cue: s.cue}); for (const m of s.marks ?? []) if (m.cue) out.push({at: t + m.at, cue: m.cue}); t += s.dur } return out }

/** a man a film is about is nobody else: whoever walks with him that day stood in for the coach on his own bench (28.12.2026: Ofir, with the coach's notebook) */
const own = (who: string): boolean => who === 'big' || !!castEntry(who)
/** the frame at second `t` (clamped to the film); `prevShot` is the shot the last frame was in, so a cut is told once */
function geoOf(w: FilmWorld): Geo {
  const u = unit(w.hero, w.toward, {x: 0, z: -1}), d = unit(w.hero, w.who, u)
  const p0 = {x: -d.z, z: d.x}, a = p0.x * u.x + p0.z * u.z >= 0 ? p0 : {x: -p0.x, z: -p0.z}
  return {within: w.within, by: w.by, lies: w.lies, won: w.won, pair: w.pair, sky: w.sky, mind: w.mind, nth: w.nth, hours: w.hours, pu: w.place && w.placeTo ? unit(w.place, w.placeTo, u) : undefined, F: w.face ?? face(w.hero, w.toward), y: w.y, P: w.place, Py: w.placeY, A: w.at, O: w.atOut, T: w.toward, H: w.hero, K: w.who, v: w.seenFrom ? unit(w.seenFrom, w.who, d) : d, d, u, r: {x: -u.z, z: u.x}, a, tall: !!w.tall, small: !!w.small, fly: w.fly, kid: !!w.kid, listening: !!w.listening, scarf: !!w.scarf, door: w.door ?? null, out: w.door ? unit(w.door, w.seenFrom ?? w.hero, u) : u}
}
export function filmFrame(id: FilmId, t: number, w: FilmWorld, prevShot = -1): FilmFrame {
  const film = FILMS[id], total = filmLength(id), tt = Math.max(0, Math.min(t, total - 1e-4))
  let i = 0, t0 = 0
  while (i < film.shots.length - 1 && tt >= t0 + film.shots[i]!.dur) { t0 += film.shots[i]!.dur; i++ }
  const s = film.shots[i]!, k = w.still ? 1 : Math.max(0, Math.min(1, (tt - t0) / s.dur))
  const geo = geoOf(w), up = w.floor ?? 0, raised = <T extends FilmCam>(c: T): T => (up ? {...c, y: c.y + up, ly: c.ly + up} : c)
  const shotAt = (q: number) => { const r = s.at(q, geo); return up ? {...r, cam: raised(r.cam), ...(r.prop ? {prop: {...r.prop, y: r.prop.y + up}} : {})} : r }, f = shotAt(timed(s.fx?.time, k))
  // reduced motion: a held frame, so nobody walks on the spot in it
  const held = (a: FilmActor): FilmActor => (w.still ? {...a, pose: {...a.pose, speed: 0, celebrate: false}} : a)
  const sec = tt - t0, roar = (s.marks ?? []).reduce<number | undefined>((r, m) => (m.roar !== undefined && sec >= m.at ? m.roar : r), s.roar)
  // (from indoors there is no picture of the street to set off from: it is cut to)
  const glide = s.glide && !w.within && !(w.cutTo && i === 0)
  return {...(isBridge(id) && !s.street && !glide ? {span: i !== prevShot && !w.still ? [f.cam, shotAt(0.5).cam, shotAt(1).cam] : [f.cam]} : {}), sec, street: s.street, glide, ...(glide && i !== prevShot && !w.still ? {sky: [shotAt(0.5).cam, shotAt(1).cam].reduce((x, y) => (y.ly - y.y > x.ly - x.y ? y : x))} : {}), flood: s.flood?.(w.still ? 0.5 : k), roar, open: s.open, fx: s.fx ?? null, id, photo: w.won?.photo ?? photoOf(id), shot: i, cut: i !== prevShot, k, cam: f.cam, hero: held(f.hero), cast: [...(w.listening || film.with === null ? [] : [{...held(f.other), who: (own(film.with) ? null : w.by) ?? film.with}]), ...(f.more ?? []).filter(m => !m.who || !w.absent?.includes(m.who)).map(m => ({...held(m), who: m.who}))], thing: f.thing ?? null, mood: f.mood ?? null, lips: f.lips, shirtOn: f.shirtOn, glow: f.glow, lens: s.lens, mark: s.mark, clock: typeof s.clock === 'function' ? s.clock(k, geo) : s.clock, caption: (s.captionBy ? s.captionBy(geo) : s.caption) ?? null, insert: s.insert ?? null, done: t >= total, prop: f.prop ?? null, scarf: f.scarf, kidScarf: f.kidScarf}
}

/** the whole of a turn and of each of its answers is in the open: the lens, everybody in it, and the air between them (a stall's own
 *  wall stood in front of him at the kiosk, 29.12.2026) */
export function filmSees(id: TurnFilmId, w: FilmWorld, open: (x: number, z: number) => boolean, /** where the lens and the air may be, when that is more than where a body may (a chair is under it, at home) */ air = open): boolean {
  return ([id, ...answersTo(id)] as FilmId[]).every(f => { const L = filmLength(f), n = Math.ceil(L / 0.45)
    for (let i = 0; i <= n; i++) { const p = filmFrame(f, (L * i) / n, w); if (!air(p.cam.x, p.cam.z)) return false
      if (![p.hero, ...p.cast].every((b, j) => open(b.x, b.z) && (j > 1 || [0.25, 0.5, 0.75].every(q => air(mix(p.cam.x, b.x, q), mix(p.cam.z, b.z, q)))))) return false }
    return true })
}
/** in his own flat only the one it is about is there */
export const nobodyElse = (id: TurnFilmId): string[] => { const g = geoOf({hero: {x: 0, z: 0}, who: {x: 0, z: 3}, toward: {x: 10, z: 0}} as FilmWorld); return (FILMS[id].shots[0]!.at(0, g).more ?? []).map(c => c.who).filter((q): q is string => !!q) }
/** the people about, in a turn filmed from a row, are as many as there is ground for: whoever would stand in a wall is not there */
export function filmAbsent(id: TurnFilmId, w: FilmWorld, open: (x: number, z: number) => boolean): string[] {
  if (!isFamily(id)) return []
  const out = new Set<string>(), L = filmLength(id), n = Math.ceil(L / 0.4)
  for (let i = 0; i <= n; i++) for (const c of filmFrame(id, (L * i) / n, w).cast) if (c.who !== FILMS[id].with && !open(c.x, c.z)) out.add(c.who)
  return [...out]
}
/** where a film leaves his body when it hands him back (null: where it found him) */
export function filmEnds(id: FilmId, w: FilmWorld): {x: number; z: number; face: number} | null {
  const f = FILMS[id].ends; if (!f || w.stay) return null
  return f(geoOf(w))
}
/** a film that walks him down his street keeps him on the pavement: up the street, else down it, else a few degrees off it (a
 *  pavement bends, a kiosk stands on it); where no way is open, the film plays and he is handed back where he stood */
export function filmWay(id: FilmId, w: FilmWorld, stands: (x: number, z: number) => boolean): FilmWorld {
  // (Act One goes out through his own door: its way is the flat's, not the street's)
  if (id !== 'shirt-in-street') return w
  const dx = w.toward.x - w.hero.x, dz = w.toward.z - w.hero.z, at = (a: number): FilmWorld => ({...w, toward: {x: w.hero.x + dx * Math.cos(a) - dz * Math.sin(a), z: w.hero.z + dx * Math.sin(a) + dz * Math.cos(a)}})
  let alone: FilmWorld | null = null
  for (const off of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) for (const turn of [0, Math.PI]) {
    const v = off || turn ? at(off + turn) : w, e = filmEnds(id, v)
    if (e && ![0.25, 0.5, 0.75, 1].every(k => stands(w.hero.x + (e.x - w.hero.x) * k, w.hero.z + (e.z - w.hero.z) * k))) continue
    // (one who would stand in a house or on the road is not there: one head turning is enough; a way where nobody can stand is the last choice)
    const absent = NOTICERS.filter((_, i) => { const q = noticer(geoOf(v), i as 0 | 1); return !stands(q.x, q.z) }), out = {...v, absent}
    if (absent.length < NOTICERS.length) return out
    alone ??= out }
  if (alone) return alone
  return {...w, stay: true}
}

/** The last picture of a turn, held while he is asked: everybody where the scene left him, standing, and nothing else goes by. */
export function turnHeld(id: TurnFilmId, world: FilmWorld): FilmFrame {
  const f = filmFrame(id, filmLength(id) - 1e-3, world, TURN_SHOTS[id].shots.length - 1), still = <A extends FilmActor>(a: A): A => ({...a, pose: {...a.pose, speed: 0, speak: 0}})
  return {...f, hero: still(f.hero), cast: f.cast.map(still), fx: null, caption: null}
}
