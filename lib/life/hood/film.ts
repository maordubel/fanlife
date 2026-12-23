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
import type {MusicTrack} from './music'

/** a BRIDGE: a transition between two states of the life (an age, a morning, a gate, the way home), after THE WORKER's own cuts: short, no fact, skippable */
export type BridgeId = 'age-jump' | 'same-scarf' | 'matchday-morning' | 'dial-to-floodlight' | 'street-to-stand' | 'walk-home-won' | 'walk-home-lost' | 'walk-home-drew' | 'morning-after' | 'shirt-in-street' | 'new-day' | 'act-child'
export type FilmId = 'last-shot' | 'the-scarf' | 'first-shirt' | 'with-dad' | 'same-step' | 'their-first' | 'kick-off' | 'the-goal' | 'cold-open' | 'first-arrival' | 'first-run' | BridgeId
/** how a shot is taken: from the crane, on a dolly, close, long, a picture on the glass, or the SAME frame as an earlier shot (a match cut) */
export type FilmLens = 'crane' | 'dolly' | 'close' | 'long' | 'plate' | 'match'
export type FilmMood = 'neutral' | 'warm' | 'smile' | 'laugh' | 'proud' | 'surprised'
/** a point in the picture: metres, `y` up from the ground */
export type FilmPoint = {x: number; y: number; z: number}
export type FilmPose = {speed?: number; mood?: FilmMood; joy?: number; lookDown?: number; celebrate?: boolean; gesture?: 'give' | 'thumb' | 'shoulder' | 'shrug' | 'wave' | 'scarfOn' | 'ruffle' | 'hold' | 'held' | null; /** down on one knee to a child (0 … 1) */ kneel?: number; /** where his right and his left hand are, in the world (a lace, a cheek, the other one's hand) */ handR?: FilmPoint | null; handL?: FilmPoint | null; /** what his eyes and head are on, in the world: instead of `lookDown` */ look?: FilmPoint | null; /** the lips, breath: he is out of breath */ panting?: boolean; /** how far his fingers are closed (0 … 1): round a hand */ grip?: number; /** his hand goes to the boy: chest (handing over) or shoulder */ reach?: 'chest' | 'shoulder' | null; bend?: number}
export type FilmActor = {x: number; z: number; /** the way he faces, radians (atan2(dx, dz)) */ face: number; pose: FilmPose; /** lifted off the ground this far (metres): a boy on his father's shoulders */ up?: number}
export type FilmCam = {x: number; y: number; z: number; lx: number; ly: number; lz: number; fov: number; /** nothing nearer the lens than this is in the picture (a bollard, a post beside a lens that stands in the street) */ near?: number}
export type FilmInsert = 'shirt' | 'scarf' | 'night' | /** a bridge's glass: the bill on the wall changing decade, the radio dial, the title (year, age, place: never a result) */ 'bill' | 'dial' | 'title' | null
export type FilmFrame = {/** how this shot is cut and graded (null: plain) */ fx?: FilmFx | null; id: FilmId; shot: number; /** the first frame of a shot: a cut, nothing eases across it */ cut: boolean; k: number; cam: FilmCam; hero: FilmActor; cast: (FilmActor & {who: string})[]; caption: string | null; insert: FilmInsert; done: boolean; /** the film's child has the scarf on in this frame (absent: on) */ kidScarf?: boolean; /** the scarf is round his neck in this frame (absent: as the life has it) */ scarf?: boolean; /** a thing held up in the picture (the season's real shirt): where it is, which way it faces, how wide */ prop: FilmProp | null; /** how the shot is taken (bridges) */ lens?: FilmLens; /** the body and the bills turn to the new age as this shot opens (the host does it under the cut) */ mark?: 'turn'; /** the hour the street is lit by in this shot (minutes), when the shot is of another hour than now */ clock?: number}
export type FilmProp = {kind: 'shirt'; x: number; y: number; z: number; face: number; w: number}
/** where the film is played: he stands at `hero`, the other person at `who`, the ground lies toward `toward` */
export type FilmWorld = {/** unit toward the open side of the way they run (filmRoad.ts): where a lens has room */ side?: {x: number; z: number}; /** a place in the picture the film needs (Act One: Dad's radio) */ at?: {x: number; z: number}; hero: {x: number; z: number}; who: {x: number; z: number}; toward: {x: number; z: number}; /** where the other person is looked at from when he himself is behind a wall (the cold open of a life that wakes in his room: Dad is seen from the street) */ seenFrom?: {x: number; z: number}; /** a phone held upright: two people do not fit side by side, so the two-shots are taken over a shoulder or from further back */ tall?: boolean; /** he is a child (under twelve): `kick-off` is seen from his height */ small?: boolean; /** he brings a child of his own now (after `their-first`): the child is at his other side */ kid?: boolean; /** Dad listens at home now (after `the-empty-seat`: the steps have beaten him): he is not cast at the ground */ listening?: boolean; /** reduced motion: every shot is one held frame (a cut, no move) */ still?: boolean; /** he has the scarf and wears it: only then may a bridge show it on him */ scarf?: boolean; /** the door of his home (the scarf was caught in it once) */ door?: {x: number; z: number}}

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
type Shot = {fx?: FilmFx; dur: number; lens?: FilmLens; mark?: 'turn'; clock?: number; caption?: string; /** the line when it depends on who he is tonight (a child, a father, a man alone) */ captionBy?: (w: Geo) => string; insert?: FilmInsert; /** a sound the host plays as the shot opens */ cue?: string; at(k: number, w: Geo): {scarf?: boolean | undefined; kidScarf?: boolean; prop?: FilmProp | null; cam: FilmCam; hero: FilmActor; other: FilmActor; /** anybody else the picture needs (`FILM_KID`: the child he brings, a body the street does not keep) */ more?: (FilmActor & {who: string})[]}}
export type FilmScore = {track: MusicTrack; from: number; level: number}
type V = {x: number; z: number}
type Geo = {/** unit toward the open side of the way (FilmWorld.side, else his right) */ s: V; /** the film's spot (FilmWorld.at) */ A?: V; /** where the ground lies (the film's `toward`) */ T?: V; H: V; K: V; /** unit toward the other person from where he is looked at (`seenFrom`, else from him) */ v: V; /** unit from him to the other person */ d: V; /** unit toward the ground */ u: V; /** the right hand of `u` */ r: V; /** along the pavement: square to `d`, on the ground's side */ a: V; tall: boolean; /** he is still a child: the picture is taken from where a child sees */ small: boolean; kid: boolean; listening: boolean; scarf: boolean; door: V | null; /** unit out of his door into the street */ out: V}
type Film = {/** the owner's track this film is cut to: the second it starts at, and its level on the music bus */ score?: FilmScore; /** 'bridge': a transition, not a moment of its own */ kind?: 'bridge'; /** the words of its title insert */ title?: string; with: string | null; /** the mission whose last step it follows; null for the picture under the cold open */ after: string | null; shots: Shot[]; /** where his body stands when the film hands him back (the last shot's lens is the street's own rig there): the film becomes the game without a cut */ ends?: (g: Geo) => {x: number; z: number; face: number}}

const ease = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const add = (a: V, b: V, n: number): V => ({x: a.x + b.x * n, z: a.z + b.z * n})
const face = (from: V, to: V) => Math.atan2(to.x - from.x, to.z - from.z)
const unit = (a: V, b: V, fallback: V): V => { const dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz); return n < 0.05 ? fallback : {x: dx / n, z: dz / n} }
const cam = (p: V, y: number, l: V, ly: number, fov: number): FilmCam => ({x: p.x, y, z: p.z, lx: l.x, ly, lz: l.z, fov})

/** he runs / they walk this far in a film: short, so the street it started in is the street it ends in */
export const FILM_RUN = 6, FILM_WALK = 8
/** the child in a film: the stage keeps one small body for it, seen only while a film casts it */
export const FILM_KID = 'kid'

/**
 * The scarf. It was a line of talk with Dad standing there; the owner: "it does not cross the screen". Now it is filmed:
 * his hands, close, taking it round the boy's neck (the scarf is not there, and then it is); the boy's face, down at it
 * and up at him; and the two of them from behind, low, looking up the street to the ground, Dad's hand on his shoulder.
 */
const THE_SCARF: Film = {
  with: 'dad', after: 'first-noise',
  shots: [
    // Dad, from where a boy looks up at him: the moment before his hands come down (the scarf is not on the boy yet)
    {dur: 1.8, at: (k, g) => { const side = {x: -g.d.z, z: g.d.x}, dad = add(g.H, g.d, mix(1.1, 0.62, ease(k)))
      return {scarf: false, cam: {...cam(add(add(g.H, g.d, -1.15), side, 0.4), 1.0, dad, mix(1.5, 1.35, ease(k)), g.tall ? 46 : 40), near: 0.3},
        hero: {...g.H, face: face(g.H, g.K), pose: {mood: 'neutral', lookDown: -0.45}}, other: {...dad, face: face(dad, g.H), pose: {speed: k < 0.8 ? 0.6 : 0, mood: 'warm', lookDown: 0.35, bend: 0.2 * ease(k)}}} }},
    // the hands: close on his chest and neck, Dad bending to him, once round and the knot
    {dur: 4.4, cue: 'click', at: (k, g) => { const side = {x: -g.d.z, z: g.d.x}, dad = add(g.H, g.d, 0.62)
      return {scarf: k > 0.5, cam: {...cam(add(add(g.H, g.d, 0.55), side, mix(1.0, 0.86, ease(k))), 1.0, add(g.H, g.d, 0.14), 0.94, mix(34, 29, ease(k))), near: 0.3},
        hero: {...g.H, face: face(g.H, g.K), pose: {mood: k < 0.5 ? 'surprised' : 'smile', lookDown: mix(-0.25, 0.4, ease(k))}}, other: {...dad, face: face(dad, g.H), pose: {mood: 'proud', gesture: 'scarfOn', reach: 'shoulder', bend: 0.34}}} }},
    // his face: down at it, then up at him
    {dur: 3.4, insert: 'scarf', caption: 'film.the-scarf.1', at: (k, g) => { const side = {x: -g.d.z, z: g.d.x}, dad = add(g.H, g.d, 0.62), e = ease(Math.min(1, k * 1.5))
      return {scarf: true, cam: cam(add(add(g.H, g.d, mix(1.3, 1.16, ease(k))), side, -0.62), 1.04, g.H, 1.04, g.tall ? 34 : 30),
        hero: {...g.H, face: face(g.H, g.K), pose: {mood: k < 0.5 ? 'smile' : 'proud', lookDown: mix(0.42, -0.3, e), joy: 0.8}}, other: {...dad, face: face(dad, g.H), pose: {mood: 'laugh', gesture: 'ruffle', reach: 'shoulder', bend: 0.25}}} }},
    // the two of them from behind, low: the colours, his hand on the boy's shoulder, the street up to the ground
    {dur: 4.2, cue: 'swell', caption: 'film.the-scarf.2', at: (k, g) => { const f = face({x: 0, z: 0}, g.a), r = {x: -g.a.z, z: g.a.x}, dad = add(g.H, r, 0.56)
      return {scarf: true, cam: cam(add(add(g.H, g.a, mix(-3.2, -4.3, ease(k))), r, 0.28), mix(1.0, 1.35, ease(k)), add(add(g.H, g.a, 14), r, 0.28), 2.0, g.tall ? 50 : 42),
        hero: {...g.H, face: f, pose: {mood: 'proud', lookDown: -0.2, joy: 1}}, other: {...dad, face: f, pose: {mood: 'proud', reach: 'shoulder'}}} }},
  ],
}

const FIRST_SHIRT: Film = {
  with: 'kiosk', after: 'six-short',
  shots: [
    // the hand-over: the two of them, the camera coming in from the side
    {dur: 3.2, cue: 'click', at: (k, g) => { const mid = add(g.H, g.d, Math.hypot(g.K.x - g.H.x, g.K.z - g.H.z) / 2), side = {x: -g.d.z, z: g.d.x}
      // upright: over the boy's shoulder, the man and the shirt coming toward him; wide: the two of them from the side
      const c = g.tall ? cam(add(add(g.H, g.d, mix(-1.9, -1.5, ease(k))), side, 0.5), 1.28, g.K, 1.2, mix(48, 42, ease(k))) : cam(add(mid, side, mix(3.6, 2.9, ease(k))), mix(1.5, 1.3, k), mid, 1.05, mix(42, 36, ease(k)))
      // the shirt itself is in his hands: the club's real shirt of that season, held out and coming across the counter
      const hold = add(g.K, g.d, mix(-0.42, -0.62, ease(k)))
      return {cam: {...c, near: 1.15}, prop: {kind: 'shirt', x: hold.x, y: mix(1.18, 1.08, ease(k)), z: hold.z, face: face(g.K, g.H), w: 0.52}, hero: {...g.H, face: face(g.H, g.K), pose: {mood: 'surprised', lookDown: -0.3}}, other: {...g.K, face: face(g.K, g.H), pose: {mood: 'warm', gesture: 'give', reach: 'chest', bend: 0.3}}} }},
    // the shirt itself, on the glass: the club's real shirt of that season
    // he holds it up against himself, arms out: for a breath the picture is the shirt; then it is on (the stage dresses him at the next cut)
    {dur: 4.6, insert: 'shirt', cue: 'stamp-new', caption: 'film.first-shirt.1', at: (k, g) => { const side = {x: -g.d.z, z: g.d.x}, front = add(g.H, g.d, 0.24)
      return {prop: {kind: 'shirt', x: front.x, y: mix(1.0, 0.86, ease(Math.min(1, k * 2))), z: front.z, face: face(g.H, g.K), w: 0.5}, cam: cam(add(add(g.H, g.d, 0.9), side, 0.62), 1.0, g.H, 0.92, mix(40, 34, k)), hero: {...g.H, face: face(g.H, g.K), pose: {mood: 'surprised', lookDown: 0.4}}, other: {...g.K, face: face(g.K, g.H), pose: {mood: 'smile'}}} }},
    // it is on: he looks down at it, then up; the camera goes round him, low
    {dur: 4.6, cue: 'swell', at: (k, g) => { const a = face(g.H, g.K) + mix(1.3, 0.6, ease(k)), p = {x: g.H.x + Math.sin(a) * 1.75, z: g.H.z + Math.cos(a) * 1.75}
      return {cam: cam(p, 0.8, g.H, 1.02, 36), hero: {...g.H, face: face(g.H, g.K), pose: {mood: k < 0.45 ? 'smile' : 'proud', lookDown: mix(0.45, -0.1, ease(Math.min(1, k * 1.6))), joy: 1}}, other: {...g.K, face: face(g.K, g.H), pose: {mood: 'smile', gesture: 'thumb'}}} }},
    // and he is gone along the pavement in it, the man at his counter behind him
    {dur: 4, caption: 'film.first-shirt.2', at: (k, g) => { const p = add(g.H, g.a, ease(k) * FILM_RUN), lead = add(add(p, g.a, mix(3.1, 2.3, k)), g.d, -0.55)
      return {cam: cam(lead, 0.72, p, 0.95, g.tall ? 48 : 42), hero: {...p, face: face({x: 0, z: 0}, g.a), pose: {speed: k > 0.92 ? 0 : 5.2, mood: 'laugh', joy: 1, celebrate: k > 0.92}}, other: {...g.K, face: face(g.K, p), pose: {mood: 'warm'}}} }},
  ],
}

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
      // (the lens is a hand in front of his face, never inside his head)
      const c = g.small ? cam(add(add(p, g.u, 0.32), g.r, 0.02), 1.02, add(p, g.u, 20), -2.2, 54) : cam(add(add(p, g.u, 1.9), g.r, -0.8), 2.05, add(p, g.r, 0.3), 1.45, g.tall ? 44 : 36)
      return {cam: c, hero: {...p, face: f, pose: g.small ? {mood: 'neutral', lookDown: -0.2} : {mood: 'laugh', celebrate: true, joy: 1}}, other: {...dad, face: f, pose: {mood: 'smile', celebrate: !g.small, lookDown: g.small ? 0.4 : 0}}} }},
    // Dad lifts him (the lens rises with him), or the whole end goes up; the night on the glass, as recorded
    {dur: 4.2, insert: 'night', cue: 'swell', caption: 'film.kick-off.3', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), e = ease(Math.min(1, k * 1.5))
      const c = g.small ? cam(add(add(p, g.u, 0.32), g.r, 0.02), mix(1.02, 2.4, e), add(p, g.u, 24), mix(-2.2, -4.6, e), mix(54, 58, e)) : cam(add(add(p, g.u, mix(-4.2, -5, e)), g.r, 0), mix(2.6, 3.4, e), add(p, g.u, 30), -4.6, g.tall ? 60 : 52)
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
const THE_GOAL: Film = {
  with: 'dad', after: null,
  shots: [
    // the wait, from in front of the barrier: his face among the others, following the ball
    {dur: 2.4, at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), e = ease(k)
      // (taken ALONG the barrier, a step out over the terrace: behind them is the walkway full of people and the far end, never the gate and the street)
      return {cam: cam(add(add(p, g.u, 0.6), g.r, mix(-3.0, -2.6, e)), g.small ? 1.35 : 1.8, add(p, g.r, 0.3), g.small ? 1.0 : 1.45, mix(g.tall ? 44 : 36, g.tall ? 40 : 31, e)), hero: {...p, face: f, pose: {mood: k > 0.75 ? 'surprised' : 'neutral', lookDown: g.small ? -0.35 : 0.12}}, other: {...dad, face: f, pose: {mood: 'neutral', lookDown: 0.1}},
        more: g.kid ? [{...kidAt(g, p), who: FILM_KID, face: f, pose: {mood: 'neutral', lookDown: -0.4}}] : []} }},
    // it is in: from behind and above, every arm in the ground, the picture shaking with the terrace
    {dur: 1.8, cue: 'roar', caption: 'film.the-goal.1', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), shake = Math.sin(k * 46) * 0.07 * (1 - k)
      return {cam: cam(add(add(p, g.u, -3.3), g.r, 0.25 + shake), 2.7 + shake * 0.6, add(p, g.u, 26), -4.6, g.tall ? 58 : 50), hero: {...p, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}}, other: {...dad, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}},
        more: g.kid ? [{...kidAt(g, p), who: FILM_KID, face: f, pose: {mood: 'surprised', lookDown: -0.5}}] : []} }},
    // what it was for him, that night
    {dur: 4, cue: 'swell', captionBy: g => g.small ? 'film.the-goal.small' : g.kid ? 'film.the-goal.kid' : g.listening ? 'film.the-goal.radio' : 'film.the-goal.man', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), e = ease(Math.min(1, k * 1.7)), kid = kidAt(g, p)
      // a child: backs, then the air (the lens a hand in front of his face, rising as he is lifted)
      if (g.small) return {cam: cam(add(add(p, g.u, 0.32), g.r, 0.02), mix(1.02, 2.5, e), add(p, g.u, 24), mix(-2.0, -4.8, e), mix(54, 60, e)), hero: {...p, face: f, pose: {mood: 'laugh', joy: 1}}, other: {...dad, face: face(dad, p), pose: {mood: 'laugh', reach: 'shoulder', bend: 0.3, joy: 1}}}
      // a father: the same rise, from his child's eyes — he is the one lifting now
      if (g.kid) return {cam: cam(add(add(kid, g.u, 0.3), g.r, -0.02), mix(0.98, 2.4, e), add(kid, g.u, 24), mix(-2.0, -4.8, e), mix(54, 60, e)), hero: {...p, face: face(p, kid), pose: {mood: 'laugh', reach: 'shoulder', bend: 0.35, joy: 1}}, other: {...dad, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}},
        more: [{...kid, who: FILM_KID, face: f, pose: {mood: 'laugh', joy: 1}}]}
      // a man: he turns to the one beside him; the year nobody is there, he turns all the same and the place is in the picture
      // (along the barrier again: the stand is what is behind them)
      const c = cam(add(add(p, g.u, 0.55), g.r, mix(-2.7, -2.4, e)), 1.75, add(p, g.r, g.listening ? 0.5 : 0.31), 1.45, g.tall ? 42 : 34)
      return {cam: c, hero: {...p, face: mix(f, face(p, dad), ease(Math.min(1, k * 2.4))), pose: g.listening ? {mood: k < 0.45 ? 'laugh' : 'warm', celebrate: k < 0.3, joy: k < 0.45 ? 1 : 0.3, lookDown: k < 0.45 ? 0 : 0.25} : {mood: 'laugh', celebrate: k < 0.35, reach: k > 0.35 ? 'shoulder' : null, joy: 1}}, other: {...dad, face: mix(f, face(dad, p), ease(Math.min(1, k * 2.4))), pose: {mood: 'laugh', celebrate: k < 0.35, reach: k > 0.35 ? 'shoulder' : null, joy: 1}}} }},
    // the whole end still going, and the night as the archive has it
    {dur: 3.8, insert: 'night', caption: 'film.the-goal.4', at: (k, g) => { const p = g.H, dad = add(p, g.r, 0.62), f = face({x: 0, z: 0}, g.u), e = ease(k), kid = kidAt(g, p)
      return {cam: cam(add(add(p, g.u, mix(-3.8, -5.2, e)), g.r, 0.1), mix(2.6, 3.6, e), add(p, g.u, 30), -4.6, g.tall ? 60 : 52), hero: {...p, face: f, pose: {mood: 'laugh', celebrate: !g.small && !g.kid, joy: 1}}, other: {...dad, face: g.small ? face(dad, p) : f, pose: g.small ? {mood: 'proud', reach: 'shoulder', bend: 0.3} : {mood: 'laugh', celebrate: true, joy: 1}},
        more: g.kid ? [{...kid, who: FILM_KID, face: f, pose: {mood: 'laugh', celebrate: true, joy: 1}}] : []} }},
  ],
}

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
 * THE RUN — how every life opens (owner, 23.12.2026: the film of the shoulders comes down; "a new film, built from our own
 * engine and graphics"; "the game has to start in the mood of Born Slippy"; "this is the moment a person decides whether to
 * play: warm, a family, real, exact movements, a real feeling of connection").
 *
 * It opens on two big hands and one small shoe: Dad on one knee, tying his lace, while something far off is already
 * calling the boy. Their eyes meet; a small hand goes into a big one; and the two of them RUN to the noise. It is cut to
 * the owner's own track, to the beat: six bars that hold their breath, then the drum comes in and every cut falls on it;
 * the hand never lets go until he is the one pulling; eight bars later the music stops dead, and the picture with it, on
 * his face and his father's hand on his shoulder. All of it is the live street, the real people of this life and his own
 * way of running. He is never carried, no card or date is on the glass, and nothing on it is a fact.
 */
const RUN_BPM = 124.6, BAR = 240 / RUN_BPM, BEAT = 60 / RUN_BPM
/** how fast they run it (m/s): his legs and the ground agree, so no shot slides */
export const RUN_PACE = 4.2
/** how far apart they run, shoulder to shoulder (metres): close enough for a hand in a hand */
const SIDE = 0.56
const pt = (p: V, y: number): FilmPoint => ({x: p.x, y, z: p.z})
/** a place on the run: `m` metres along it from its start; Dad runs on the open side of him, a step ahead (less than nothing: behind) */
const onRun = (g: Geo, m: number, lead: number) => { const boy = add(g.H, g.u, m); return {boy, dad: add(add(boy, g.u, lead), g.s, SIDE)} }
/** is the open side on the right hand of somebody running? */
const openRight = (g: Geo) => g.s.x * g.r.x + g.s.z * g.r.z > 0
/** hand in hand: his wrist a little under and beside his father's, the big fingers round the small ones, swinging with the
 *  run; whichever hand of each is on the other's side */
const joined = (g: Geo, p: {boy: V; dad: V}, swing = 0): {boy: Partial<FilmPose>; dad: Partial<FilmPose>} => {
  const c = add(add(p.boy, g.s, 0.32), g.u, ((p.dad.x - p.boy.x) * g.u.x + (p.dad.z - p.boy.z) * g.u.z) * 0.45 + 0.06 + swing), y = 0.8 + Math.abs(swing) * 0.2
  const his = pt(add(c, g.s, 0.01), y + 0.07), mine = pt(add(add(c, g.s, -0.025), g.u, -0.02), y)
  return openRight(g) ? {boy: {handR: mine, grip: 0.7}, dad: {handL: his, grip: 0.8, bend: 0.3}} : {boy: {handL: mine, grip: 0.7}, dad: {handR: his, grip: 0.8, bend: 0.3}}
}
const RUN_POSE: FilmPose = {speed: RUN_PACE, mood: 'smile', joy: 1}
/** the two of them running from `m0` metres along; the lens rides with them at `at`; hand in hand unless told not to */
const runShot = (bars: number, lens: FilmLens, m0: number, lead: readonly [number, number], at: (k: number, g: Geo, p: {boy: V; dad: V}) => FilmCam, o: {free?: boolean; boy?: (g: Geo, p: {boy: V; dad: V}, k: number) => Partial<FilmPose>; dad?: (g: Geo, p: {boy: V; dad: V}, k: number) => Partial<FilmPose>} = {}): Shot => ({dur: bars * BAR, lens, at: (k, g) => {
  const t = k * bars * BAR, p = onRun(g, m0 + t * RUN_PACE, mix(lead[0], lead[1], k)), f = fwd(g), h = o.free ? {boy: {}, dad: {}} : joined(g, p, Math.sin(t * 2 * Math.PI / (2 * BEAT)) * 0.07)
  return {cam: {...at(k, g, p), near: 0.12}, hero: {...p.boy, face: f, pose: {...RUN_POSE, ...h.boy, ...o.boy?.(g, p, k)}}, other: {...p.dad, face: f, pose: {...RUN_POSE, speed: RUN_PACE + (lead[1] - lead[0]) / (bars * BAR), mood: 'smile', ...h.dad, ...o.dad?.(g, p, k)}}} }})
/** he stands; Dad is down on one knee in front of him, a little to the open side, facing him */
const KNEEL = 0.8
const knelt = (g: Geo) => { const boy = g.H, dad = add(add(boy, g.u, KNEEL), g.s, 0.08); return {boy, dad} }
/** a hand at his collar (the wrist, so the fingers are on the cloth): `side` +1 on the open side of him */
const collar = (g: Geo, side: number, y = 0.9, out = 0.1): FilmPoint => pt(add(add(g.H, g.u, 0.2), g.s, side * out), y - 0.05)
/** his father's two hands on him, face to face: his right one is on the boy's left. `open` is the hand on the open side, `wall` the other */
const facing = (g: Geo, open: FilmPoint | null, wall: FilmPoint | null): Partial<FilmPose> => (openRight(g) ? {handL: open, handR: wall} : {handR: open, handL: wall})
const FIRST_RUN: Film = {
  with: 'dad', after: null, score: {track: 'against-the-concrete-wall', from: 0.1105 + 24 * BEAT, level: 0.7},
  shots: [
    // TWO SMALL SHOES on the pavement, toe to toe with two big ones; the big ones give: a knee comes down on the ground. The lens rises with his hands to the boy's collar, and the boy is not looking at them: something far off is calling
    {dur: 2.25 * BAR, lens: 'close', fx: {say: 'story.narr.first-run.1'}, at: (k, g) => { const {boy, dad} = knelt(g), t = k * 2.25 * BAR, down = ease(Math.max(0, Math.min(1, (k - 0.12) / 0.3))), e = ease(Math.max(0, Math.min(1, (k - 0.3) / 0.45))), on = ease(Math.max(0, Math.min(1, (k - 0.42) / 0.18)))
      const far = pt(add(add(boy, g.u, 30), g.s, 9), 3.4), tug = Math.sin(t * 3.4) * 0.012, mid = add(boy, g.u, mix(0.4, 0.34, e))
      return {cam: {...cam(add(add(boy, g.s, mix(3.1, 2.7, e)), g.u, mix(0.4, 0.62, e)), mix(0.2, 0.98, e), mid, mix(0.24, 0.93, e), mix(g.tall ? 37 : 26, g.tall ? 37 : 24, e)), near: 0.06},
        hero: stand(boy, fwd(g), {mood: 'neutral', look: k < 0.3 ? pt(dad, mix(1.6, 1.0, down)) : k < 0.62 ? pt(dad, 1.0) : far}),
        other: stand(dad, face(dad, boy), {kneel: down, mood: 'warm', grip: 0.45, look: collar(g, 0), ...(on > 0 ? facing(g, {...collar(g, 1), y: mix(0.55, 0.9 - tug, on)}, {...collar(g, -1), y: mix(0.55, 0.9 + tug, on)}) : {})})} }},
    // THE EYES: over the boy's shoulder. Dad looks up from the collar, into his face, and it is all there
    {dur: 1.5 * BAR, lens: 'close', cue: 'crowd', at: (k, g) => { const {boy, dad} = knelt(g), h = ease(Math.max(0, Math.min(1, (k - 0.35) / 0.3)))
      return {cam: {...cam(add(add(boy, g.u, mix(-0.66, -0.56, k)), g.s, -0.76), 1.12, add(dad, g.s, 0.06), g.tall ? 1.0 : 0.97, g.tall ? 43 : 30), near: 0.06},
        hero: stand(boy, fwd(g), {mood: 'smile', look: pt(dad, 1.02)}),
        other: stand(dad, face(dad, boy), {kneel: 1, grip: 0.3, mood: k < 0.25 ? 'warm' : 'smile', joy: 0.8, look: k < 0.14 ? collar(g, 0) : pt(boy, 1.06), ...facing(g, collar(g, 1, 0.9, mix(0.1, 0.17, h)), collar(g, -1, 0.88))})} }},
    // HE HEARS IT: his face, very close, Dad's hand on his shoulder at the edge of the frame; the eyes go up and away, and the smile starts
    {dur: 1.25 * BAR, lens: 'close', cue: 'swell', at: (k, g) => { const {boy, dad} = knelt(g), e = ease(k), far = pt(add(add(boy, g.u, 30), g.s, 12), 5)
      return {cam: {...cam(add(add(boy, g.u, mix(0.98, 0.8, e)), g.s, mix(-0.5, -0.38, e)), 1.0, boy, 1.05, 32), near: 0.06},
        hero: stand(boy, fwd(g), {mood: k < 0.35 ? 'neutral' : k < 0.7 ? 'warm' : 'smile', joy: 1, look: k < 0.16 ? pt(dad, 1.0) : far}),
        other: stand(dad, face(dad, boy), {kneel: 1, mood: 'smile', look: pt(boy, 1.06), ...facing(g, collar(g, 1, 0.92, 0.16), null)})} }},
    // THE HANDS: a big one held out, a small one goes into it
    {dur: 0.75 * BAR, lens: 'close', at: (k, g) => { const p = onRun(g, 0, 0.1), j = joined(g, p), e = ease(Math.min(1, k * 1.9)), at = (j.boy.handR ?? j.boy.handL)!
      const mine = {x: at.x - g.s.x * 0.14 * (1 - e), y: at.y - 0.16 * (1 - e), z: at.z - g.s.z * 0.14 * (1 - e)}, look = add({x: at.x, z: at.z}, g.s, 0.03)
      return {cam: {...cam(add(add(look, g.u, mix(1.05, 0.95, k)), g.s, -0.12), 0.84, look, 0.8, g.tall ? 38 : 34), near: 0.06},
        hero: stand(p.boy, fwd(g), {mood: 'smile', ...j.boy, ...(j.boy.handR ? {handR: mine} : {handL: mine})}), other: stand(p.dad, fwd(g), {mood: 'smile', ...j.dad, grip: mix(0, 0.8, ease(Math.max(0, Math.min(1, (k - 0.5) / 0.3))))})} }},
    // the breath before it: from behind, low, hand in hand and dead still, the whole street ahead of them
    {dur: 0.25 * BAR, lens: 'long', at: (_k, g) => { const p = onRun(g, 0, 0.1), j = joined(g, p)
      return {cam: {...cam(add(add(p.boy, g.u, -3.6), g.s, 0.26), 0.6, add(add(p.boy, g.u, 9), g.s, 0.26), 1.7, g.tall ? 56 : 46), near: 0.15}, hero: stand(p.boy, fwd(g), {mood: 'smile', bend: 0.15, ...j.boy}), other: stand(p.dad, fwd(g), {mood: 'smile', bend: 0.1, ...j.dad})} }},
    // THE DRUM. The road under their feet, the lens at the shoe he has just tied
    runShot(1, 'dolly', 0.4, [0.15, 0.25], (_k, g, p) => cam(add(add(p.boy, g.u, 1.25), g.s, -0.7), 0.3, add(add(p.boy, g.u, -0.1), g.s, 0.2), 0.42, 48)),
    // from in front: both of them coming at us, hand in hand, the street stacked up behind
    runShot(1, 'long', 3.6, [0.25, 0.2], (k, g, p) => cam(add(add(p.boy, g.u, mix(4.8, 4.2, k)), g.s, 0.26), 1.0, add(p.boy, g.s, 0.26), 0.98, g.tall ? 40 : 30)),
    // two beats each: he looks up at him; he looks down at him
    runShot(0.5, 'close', 8, [0.2, 0.2], (_k, g, p) => cam(add(add(p.boy, g.u, 1.15), g.s, -0.42), 0.98, p.boy, 1.02, 34), {boy: (_g, p) => ({look: pt(p.dad, 1.6)})}),
    runShot(0.5, 'close', 9.6, [0.2, 0.2], (_k, g, p) => cam(add(add(p.dad, g.u, 1.25), g.s, -0.4), 1.36, p.dad, 1.5, 34), {dad: (_g, p) => ({look: pt(p.boy, 1.05)})}),
    // from behind, low and fast: the two hands in the middle of the frame, the city opening ahead of them
    runShot(1, 'dolly', 9, [0.15, 0.1], (k, g, p) => cam(add(add(p.boy, g.u, mix(-2.0, -2.5, k)), g.s, 0.26), 0.66, add(add(p.boy, g.u, 12), g.s, 0.26), 1.9, g.tall ? 58 : 50)),
    // beside them from the road: close enough that no pole or shop front gets between us and them
    runShot(1, 'dolly', 12, [0.1, -0.25], (_k, g, p) => cam(add(add(p.boy, g.s, 2.45), g.u, 0.6), 1.05, add(add(p.boy, g.u, 0.1), g.s, 0.3), 0.95, g.tall ? 62 : 48)),
    // two beats: the shoes again, and now his are in front
    runShot(0.5, 'close', 15, [-0.25, -0.4], (_k, g, p) => cam(add(add(p.boy, g.u, 1.0), g.s, 1.35), 0.36, add(p.boy, g.s, 0.25), 0.36, 44)),
    // he lets go and passes him: he is the one pulling now; Dad laughs, and runs
    runShot(1, 'long', 11, [-0.4, -1.5], (k, g, p) => cam(add(add(p.boy, g.u, mix(3.0, 2.4, k)), g.s, 0.7), 0.92, add(add(p.boy, g.u, -0.5), g.s, 0.3), 1.04, g.tall ? 46 : 36), {free: true, dad: (_g, p) => ({mood: 'laugh', grip: 1, look: pt(p.boy, 1.05)})}),
    // THE CITY: up off the road behind them, and up, until the street runs out to where the noise is
    runShot(1, 'crane', 6, [-0.7, -0.8], (k, g, p) => { const e = ease(k); return cam(add(add(p.boy, g.u, mix(-3.2, -8.2, e)), g.s, mix(0.5, 1.2, e)), mix(1.2, 5.4, e), add(p.boy, g.u, mix(8, 16, e)), mix(1.4, 2.4, e), g.tall ? 58 : 52) }, {free: true}),
    // THE MUSIC STOPS, and so do they: his father goes down beside him, cheek to cheek, an arm round him, and they look at it together; then the boy looks straight at us
    {dur: 1.75 * BAR, lens: 'close', fx: {say: 'story.narr.first-run.2'}, at: (k, g) => { const e = ease(k), down = ease(Math.min(1, 0.35 + k * 2.6)), p = {boy: g.H, dad: add(add(g.H, g.u, -0.2), g.s, 0.35)}, c = add(add(p.boy, g.u, mix(2.05, 1.8, e)), g.s, 0.12), far = pt(add(add(p.boy, g.u, 30), g.s, 7), 5), hug = pt(add(add(p.boy, g.s, -0.17), g.u, -0.1), 0.88)
      return {cam: {...cam(c, 1.08, add(p.boy, g.s, mix(0.17, 0.13, e)), mix(1.08, 1.03, e), g.tall ? mix(39, 37, e) : 28), near: 0.06},
        hero: stand(p.boy, fwd(g), {mood: k < 0.3 ? 'warm' : 'smile', joy: 1, look: k < 0.18 ? pt(p.dad, 1.1) : k < 0.55 ? far : pt(c, 1.06)}),
        other: stand(p.dad, fwd(g), {mood: 'smile', joy: 1, kneel: down, look: k < 0.3 ? pt(p.boy, 1.05) : k < 0.72 ? far : pt(p.boy, 1.05), ...(openRight(g) ? {handL: hug} : {handR: hug})})} }},
  ],
}
/** the opening's run needs this much road ahead of him (filmRoad.ts) */
export const FIRST_RUN_LENGTH = 15 + 0.5 * BAR * RUN_PACE + 3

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
/** the crane over his street: the frame the age jump opens on and comes back to */
const craneCam = (g: Geo, k: number): FilmCam => cam(add(add(g.H, g.u, mix(-7.5, -6.6, ease(k))), g.r, 2.2), mix(8.2, 7.4, ease(k)), add(g.H, g.u, 5), 0.6, 46)
/** close on him, from the front and a little to the side */
const closeCam = (g: Geo, k: number, fov = 32): FilmCam => cam(add(add(g.H, g.u, mix(1.8, 1.65, ease(k))), g.r, -0.5), 1.12, g.H, 1.08, fov)
const worn = (g: Geo, on = true) => (g.scarf ? on : undefined)

/** the age jump: the crane over his street, the bill on the wall a decade on, and the SAME crane frame with the body he has grown into */
const AGE_JUMP: Film = {
  kind: 'bridge', with: null, after: null, title: 'hood.bridge.age',
  shots: [
    {dur: 1.8, lens: 'crane', at: (k, g) => ({cam: craneCam(g, k), hero: stand(g.H, fwd(g), {mood: 'neutral'}), other: none(g)})},
    {dur: 2.0, lens: 'plate', insert: 'bill', cue: 'page', mark: 'turn', at: (_k, g) => ({cam: craneCam(g, 1), hero: stand(g.H, fwd(g), {mood: 'neutral'}), other: none(g)})},
    {dur: 2.0, lens: 'match', insert: 'title', cue: 'year', at: (k, g) => ({cam: craneCam(g, k), hero: stand(g.H, fwd(g), {mood: 'proud', lookDown: -0.2}), other: none(g)})},
  ],
}

/** the scarf that hung on his door is the scarf on a grown neck: the door, then the same colours close on him (older under the cut), then him in his street */
const SAME_SCARF: Film = {
  kind: 'bridge', with: null, after: null, title: 'hood.bridge.scarf',
  shots: [
    {dur: 1.6, lens: 'close', cue: 'click', at: (k, g) => ({scarf: worn(g), cam: g.door ? {...cam(add(g.door, g.out, mix(2.0, 1.7, ease(k))), 1.25, g.door, 1.2, 30), near: 0.3} : closeCam(g, k, 28), hero: stand(g.H, fwd(g), {mood: 'neutral', lookDown: 0.2}), other: none(g)})},
    {dur: 1.4, lens: 'match', mark: 'turn', insert: 'title', cue: 'year', at: (k, g) => ({scarf: worn(g), cam: closeCam(g, k, 28), hero: stand(g.H, fwd(g), {mood: k < 0.5 ? 'warm' : 'proud', lookDown: mix(0.35, -0.1, ease(k))}), other: none(g)})},
    {dur: 1.2, lens: 'long', at: (k, g) => ({scarf: worn(g), cam: cam(add(add(g.H, g.u, mix(-3.6, -4.2, ease(k))), g.r, 0.3), mix(1.3, 1.6, ease(k)), add(g.H, g.u, 10), 1.8, g.tall ? 48 : 42), hero: stand(g.H, fwd(g), {mood: 'proud', lookDown: -0.15}), other: none(g)})},
  ],
}

/** a weekday becomes a matchday: the street in the morning from a dolly, the dial turning, the scarf taken up */
const MATCHDAY_MORNING: Film = {
  kind: 'bridge', with: null, after: null, title: 'hood.bridge.matchday',
  shots: [
    {dur: 1.4, lens: 'dolly', at: (k, g) => ({cam: cam(add(add(g.H, g.u, -3), g.r, mix(-1.6, 1.2, k)), 1.5, add(g.H, g.u, 12), 2.6, 44), hero: stand(g.H, fwd(g), {mood: 'neutral'}), other: none(g)})},
    {dur: 1.2, lens: 'plate', insert: 'dial', cue: 'radio', at: (_k, g) => ({cam: cam(add(add(g.H, g.u, -3), g.r, 1.2), 1.5, add(g.H, g.u, 12), 2.6, 44), hero: stand(g.H, fwd(g), {mood: 'neutral'}), other: none(g)})},
    {dur: 1.0, lens: 'close', insert: 'title', cue: 'click', at: (k, g) => ({scarf: worn(g, k > 0.35), cam: closeCam(g, k), hero: stand(g.H, fwd(g), {mood: k > 0.35 ? 'smile' : 'neutral', lookDown: mix(0.4, -0.1, ease(k)), joy: 0.7}), other: none(g)})},
  ],
}

/** an ordinary morning (owner, 15.12.2026: "every day opens like a film"): the street waking from a dolly, then him, close,
 *  and the narrator's line over both (story/narrator.ts); the title says only the morning and his age */
const NEW_DAY: Film = {
  kind: 'bridge', with: null, after: null, title: 'hood.bridge.morning',
  shots: [
    {dur: 2.4, lens: 'dolly', at: (k, g) => ({scarf: worn(g), cam: cam(add(add(g.H, g.u, -3.2), g.r, mix(-1.8, 1.0, k)), mix(1.9, 1.6, ease(k)), add(g.H, g.u, 10), 2.4, 46), hero: stand(g.H, fwd(g), {mood: 'neutral', lookDown: 0.15}), other: none(g)})},
    {dur: 2.2, lens: 'close', insert: 'title', at: (k, g) => ({scarf: worn(g), cam: closeCam(g, k), hero: stand(g.H, fwd(g), {mood: k > 0.5 ? 'warm' : 'neutral', lookDown: mix(0.3, -0.05, ease(k))}), other: none(g)})},
  ],
}

/** the radio's round dial is the round head of the floodlight over the roofs, and the crane comes down onto the street filling toward the ground */
const DIAL_TO_FLOODLIGHT: Film = {
  kind: 'bridge', with: null, after: null,
  shots: [
    {dur: 1.2, lens: 'plate', insert: 'dial', cue: 'radio', at: (k, g) => ({scarf: worn(g), cam: closeCam(g, k), hero: stand(g.H, fwd(g), {mood: 'neutral', lookDown: 0.3}), other: none(g)})},
    {dur: 1.6, lens: 'match', cue: 'crowd', caption: 'hood.bridge.floodlight', at: (k, g) => ({scarf: worn(g), cam: cam(add(g.H, g.u, -1.7), 1.2, add(g.H, g.u, 30), mix(13, 14.5, ease(k)), 30), hero: stand(g.H, fwd(g), {mood: 'surprised', lookDown: -0.5}), other: none(g)})},
    {dur: 2.0, lens: 'crane', caption: 'hood.bridge.floodlight', at: (k, g) => ({scarf: worn(g), cam: cam(add(add(g.H, g.u, -5), g.r, 0.6), mix(7.5, 3.2, ease(k)), add(g.H, g.u, 9), mix(3, 1.6, ease(k)), 48), hero: stand(g.H, fwd(g), {mood: 'smile', lookDown: -0.3}), other: none(g)})},
  ],
}

/** the gate at kick-off: the tunnel at a boy's height, and its mouth opening on the pitch. Nothing on the glass: no sides, no score */
const STREET_TO_STAND: Film = {
  kind: 'bridge', with: null, after: null,
  shots: [
    {dur: 1.2, lens: 'dolly', cue: 'murmur', at: (k, g) => ({cam: cam(add(add(g.H, g.u, mix(-2.6, -1.9, k)), g.r, 0.25), 1.0, add(g.H, g.u, 8), 1.3, 44), hero: stand(g.H, fwd(g), {mood: 'surprised', lookDown: -0.3}), other: none(g)})},
    {dur: 2.6, lens: 'crane', cue: 'swell', caption: 'hood.bridge.stand', at: (k, g) => { const e = ease(k); return {cam: cam(add(add(g.H, g.u, mix(-2.2, -3.0, e)), g.r, 0.2), mix(1.2, 2.6, e), add(g.H, g.u, 26), mix(1.0, -4.5, e), mix(46, 56, e)), hero: stand(g.H, fwd(g), {mood: 'surprised', lookDown: -0.2}), other: none(g)} }},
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
const SHIRT_IN_STREET: Film = {
  kind: 'bridge', with: null, after: null,
  shots: [
    {dur: 1.4, lens: 'dolly', cue: 'murmur', at: (k, g) => { const n = {x: -g.a.z, z: g.a.x}, p = add(g.H, g.a, mix(0, 2.2, k))
      return {cam: cam(add(add(p, g.a, 0.6), n, 2.3), 0.9, p, 1.0, 40), hero: stand(p, face({x: 0, z: 0}, g.a), {speed: 1.5, mood: 'proud', joy: 0.8}), other: none(g)} }},
    {dur: 2.6, lens: 'long', caption: 'hood.bridge.shirt', at: (k, g) => { const n = {x: -g.a.z, z: g.a.x}, p = add(g.H, g.a, mix(2.2, 4.4, k)), m = add(add(g.H, g.a, 3.4), n, -1.5), nb = add(add(g.H, g.a, 5.4), n, 1.5)
      return {cam: cam(add(add(g.H, g.a, 9), n, 0.4), 1.2, p, 1.1, g.tall ? 34 : 27), hero: stand(p, face({x: 0, z: 0}, g.a), {speed: 1.5, mood: 'laugh', joy: 1}), other: none(g),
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
const AC_DOOR: Shot = {dur: 3.2, lens: 'long', cue: 'click', fx: {grade: 'super8'}, at: (k, g) => ({cam: {...cam(add(add(g.H, g.d, mix(-1.25, -0.95, ease(k))), g.r, 0.38), mix(1.0, 1.05, k), g.K, mix(1.55, 1.48, ease(k)), g.tall ? 44 : 36), near: 0.2},
  hero: stand(g.H, face(g.H, g.K), {mood: 'smile', lookDown: -0.4}), other: stand(g.K, face(g.K, g.H), {mood: k < 0.4 ? 'warm' : 'smile', gesture: k > 0.35 ? 'wave' : null, lookDown: 0.3})})}
const AC_STREET: Shot = {dur: 3.6, lens: 'long', cue: 'crowd', fx: {grade: 'raw'}, at: (k, g) => { const e = ease(Math.min(1, k * 1.5)), D = acOut(g, mix(0.1, 1.5, e)), U = acUp(g), f = k < 0.62 ? face(g.door ?? g.H, D) : face({x: 0, z: 0}, U)
  return {cam: clearTo(cam(add(add(acOut(g), U, mix(5.0, 4.2, ease(k))), g.out, -0.4), 1.35, add(D, U, 0.3), 1.0, g.tall ? 46 : 38), D), hero: stand(D, f, {speed: k < 0.6 ? 1.6 : 0, mood: k < 0.6 ? 'laugh' : 'surprised', lookDown: k < 0.6 ? 0 : -0.35, joy: 1}), other: none(g)} }}
const ACT_CHILD: Film = {
  kind: 'bridge', with: 'dad', after: null,
  ends: g => ({...acOut(g), face: face({x: 0, z: 0}, acUp(g))}),
  shots: [
    // THE RADIO: Dad's radio, the dial warm in the half dark; the lens creeps in on it
    {dur: 3.0, lens: 'close', cue: 'radio', fx: {grade: 'super8', say: 'story.narr.act-child.1'}, at: (k, g) => { const R = g.A ?? g.H, toR = unit(g.H, R, g.u), e = ease(k)
      const side = {x: -toR.z, z: toR.x}
      return {cam: {...cam(add(add(R, toR, mix(1.5, 1.05, e)), side, 0.3), mix(1.15, 1.02, e), add(R, toR, -0.2), mix(0.95, 0.9, e), 34), near: 0.15}, hero: stand(g.H, face(g.H, R), {mood: 'neutral', lookDown: 0.2}), other: stand(g.door ?? add(g.K, g.d, 4), face(g.K, g.H), {mood: 'warm'})} }},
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
    {dur: 3.6, lens: 'crane', at: (k, g) => { const D = acOut(g), U = acUp(g), e = ease(k)
      return {cam: clearTo(cam(add(add(D, U, mix(-6.5, -4.3, e)), g.out, mix(0.6, 0.3, e)), mix(11, g.kid || g.small ? 1.85 : 2.2, e), add(D, U, mix(55, 8, e)), mix(4, g.small ? 0.75 : 1.05, e), mix(44, 58, e)), D), hero: stand(D, face({x: 0, z: 0}, U), {mood: 'smile', lookDown: -0.2}), other: none(g)} }},
  ],
}

const BRIDGES: Readonly<Record<BridgeId, Film>> = {'age-jump': AGE_JUMP, 'same-scarf': SAME_SCARF, 'matchday-morning': MATCHDAY_MORNING, 'dial-to-floodlight': DIAL_TO_FLOODLIGHT, 'street-to-stand': STREET_TO_STAND, 'walk-home-won': WALK_HOME_WON, 'walk-home-lost': WALK_HOME_LOST, 'walk-home-drew': WALK_HOME_DREW, 'morning-after': MORNING_AFTER, 'shirt-in-street': SHIRT_IN_STREET, 'new-day': NEW_DAY, 'act-child': ACT_CHILD}
/**
 * The HOOK on every transition (owner, 17.12.2026: the studio's hook laws on the films between scenes): the last shot of
 * a bridge that carries no line of its own ends on an open loop toward the scene it leads into (`film.hook.<bridge>`).
 * Never a result, a name or a promise the next scene does not keep.
 */
for (const [id, f] of Object.entries(BRIDGES)) { const last = f.shots[f.shots.length - 1]; if (last && !last.caption && !last.captionBy) last.caption = `film.hook.${id}` }
export const BRIDGE_IDS = Object.keys(BRIDGES) as BridgeId[]
export const isBridge = (id: string): id is BridgeId => id in BRIDGES
/** the longest a bridge may be, and the longest one shot of it (THE WORKER's clips ran 1.4 to 2.9 s) */
export const BRIDGE_MAX = 8, BRIDGE_SHOT_MAX = 2.9
/** an ACT opener is the one long transition (owner, 15.12.2026: the player lives the film): up to 18 s, the film hands him the stick in its last shot */
export const ACT_IDS: readonly BridgeId[] = ['act-child'], ACT_MAX = 32, ACT_SHOT_MAX = 6
/** the words of a bridge's title insert (filled with age, year, town or nothing: never with a result) */
export const bridgeTitle = (id: BridgeId): string | null => BRIDGES[id].title ?? null
/** which bridge an age jump is: the scarf carries him into nineteen and into forty-eight if he still has it, else the crane */
export const bridgeForAge = (from: number, to: number, hasScarf: boolean): BridgeId | null => to <= from ? null : hasScarf && ((from < 19 && to >= 19) || (from < 48 && to >= 48)) ? 'same-scarf' : 'age-jump'
/** which bridge a new day is: into a matchday, or out of one when last night's paper is waiting */
export const bridgeForDay = (prev: number, now: number, paper: boolean): BridgeId | null => now === prev ? null : now === 6 ? 'matchday-morning' : prev === 6 && paper ? 'morning-after' : 'new-day'
/** the walk home after a night LIVED TO THE WHISTLE; null until then (the picture of the walk is itself the result) */
export const walkHomeOf = (o: {lived: boolean; ours: number; theirs: number}): BridgeId | null => !o.lived ? null : o.ours > o.theirs ? 'walk-home-won' : o.ours < o.theirs ? 'walk-home-lost' : 'walk-home-drew'
/** a bridge asked for and waiting: which, the ages of an age jump, and when it may play */
export type BridgeAsk = {id: BridgeId; ages?: {from: number; to: number} | undefined; /** only this far from where it was asked */ from?: {x: number; z: number}; far?: number; /** only in the open street (not in the ground, not in his room) */ out?: boolean; /** the last day it may still play on (`dayIndex`); after it, it is dropped unplayed */ until?: number}
export const dayIndex = (week: number, day: number): number => week * 7 + day
/** a bridge OF a morning: it plays in his own room in the morning light, or not at all */
export const isMorningBridge = (id: BridgeId): boolean => id === 'matchday-morning' || id === 'morning-after' || id === 'new-day'
/** the bridges still worth playing on this day (the day turning does not by itself drop one: a walk home asked at full time outlives the story's turn of the day) */
export const bridgesAlive = (q: readonly BridgeAsk[], today: number): BridgeAsk[] => q.filter(b => b.until === undefined || today <= b.until)
/** where he is and what the street is doing, for the queue */
export type BridgeHere = {x: number; z: number; inGround: boolean; inRoom: boolean; /** dawn or morning */ morning: boolean; /** his hands are busy (a glass that is not a walk, a game on the court, a song he leads) */ busy: boolean; /** seconds of street since the last film ended */ since: number}
/** a bridge never follows a film at once */
export const BRIDGE_GAP = 20
/** the first bridge of the queue that may play here and now, or -1 */
export const bridgeDue = (q: readonly BridgeAsk[], h: BridgeHere): number => h.busy || h.since < BRIDGE_GAP ? -1 : q.findIndex(b =>
  (isMorningBridge(b.id) ? h.inRoom && h.morning : !b.out || (!h.inGround && !h.inRoom)) && (!b.from || Math.hypot(h.x - b.from.x, h.z - b.from.z) >= (b.far ?? 0)))
/** the decade a bill on the wall is of */
export const decadeOf = (year: number): number => Math.floor(year / 10) * 10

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

export const FILMS: Readonly<Record<FilmId, Film>> = {...BRIDGES, 'last-shot': LAST_SHOT_FILM, 'the-scarf': THE_SCARF, 'first-shirt': FIRST_SHIRT, 'with-dad': WITH_DAD, 'same-step': SAME_STEP, 'their-first': THEIR_FIRST, 'kick-off': KICK_OFF, 'the-goal': THE_GOAL, 'cold-open': COLD_OPEN_FILM, 'first-arrival': FIRST_ARRIVAL, 'first-run': FIRST_RUN}
export const FILM_IDS = Object.keys(FILMS) as FilmId[]
/** the films that are moments of their own (a chapter's last step); the cold open's picture is not one */
export const MOMENT_FILMS = FILM_IDS.filter(id => FILMS[id].after !== null) as Exclude<FilmId, BridgeId>[]

/** the film that follows this mission's last step, if it has one */
export const filmAfter = (mission: string): FilmId | null => FILM_IDS.find(id => FILMS[id].after === mission) ?? null
/** the thing kept in the cupboard that this film is the memory of */
export const FILM_OF_KEEP: Readonly<Record<string, FilmId>> = {scarf: 'the-scarf', shirt: 'first-shirt', ticket: 'with-dad', 'flask-cup': 'same-step', 'their-half-ticket': 'their-first'}
/** the chapter whose recorded night a film's `night` insert shows; null: tonight's (the matchday he is living) */
export const filmNightOf = (id: FilmId): string | null => FILMS[id].after ?? (id === 'cold-open' ? 'the-way-in' : null)
/** every word a film can put on the glass (its lines and its title) */
export const filmWords = (id: FilmId): string[] => { const g = {small: false, kid: false, listening: false} as Geo, out = new Set<string>(); for (const s of FILMS[id].shots) { if (s.caption) out.add(s.caption); if (s.fx?.freeze) out.add(s.fx.freeze); if (s.fx?.chapter) out.add(s.fx.chapter); if (s.captionBy) for (const v of [{small: true}, {kid: true}, {gone: true}, {}]) out.add(s.captionBy({...g, ...v})) } const t = FILMS[id].title; if (t) out.add(t); return [...out] }
/** how each shot of a film is taken, and for how long */
export const filmShots = (id: FilmId): {dur: number; lens: FilmLens | null; insert: FilmInsert; mark: 'turn' | null}[] => FILMS[id].shots.map(s => ({dur: s.dur, lens: s.lens ?? null, insert: s.insert ?? null, mark: s.mark ?? null}))
export const filmWith = (id: FilmId): string => FILMS[id].with ?? ''
/** the music a film is cut to (null: it has only its own sounds) */
export const filmScore = (id: FilmId): FilmScore | null => FILMS[id].score ?? null
export const filmLength = (id: FilmId): number => FILMS[id].shots.reduce((n, s) => n + s.dur, 0)
/** the sounds of a film, by the second each one opens at */
export const filmCues = (id: FilmId): {at: number; cue: string}[] => { let t = 0; const out: {at: number; cue: string}[] = []; for (const s of FILMS[id].shots) { if (s.cue) out.push({at: t, cue: s.cue}); t += s.dur } return out }

/** the frame at second `t` (clamped to the film); `prevShot` is the shot the last frame was in, so a cut is told once */
function geoOf(w: FilmWorld): Geo {
  const u = unit(w.hero, w.toward, {x: 0, z: -1}), d = unit(w.hero, w.who, u)
  const p0 = {x: -d.z, z: d.x}, a = p0.x * u.x + p0.z * u.z >= 0 ? p0 : {x: -p0.x, z: -p0.z}
  return {s: w.side ?? {x: -u.z, z: u.x}, A: w.at, T: w.toward, H: w.hero, K: w.who, v: w.seenFrom ? unit(w.seenFrom, w.who, d) : d, d, u, r: {x: -u.z, z: u.x}, a, tall: !!w.tall, small: !!w.small, kid: !!w.kid, listening: !!w.listening, scarf: !!w.scarf, door: w.door ?? null, out: w.door ? unit(w.door, w.seenFrom ?? w.hero, u) : u}
}
export function filmFrame(id: FilmId, t: number, w: FilmWorld, prevShot = -1): FilmFrame {
  const film = FILMS[id], total = filmLength(id), tt = Math.max(0, Math.min(t, total - 1e-4))
  let i = 0, t0 = 0
  while (i < film.shots.length - 1 && tt >= t0 + film.shots[i]!.dur) { t0 += film.shots[i]!.dur; i++ }
  const s = film.shots[i]!, k = w.still ? 1 : Math.max(0, Math.min(1, (tt - t0) / s.dur))
  const geo = geoOf(w), f = s.at(timed(s.fx?.time, k), geo)
  // reduced motion: a held frame, so nobody walks on the spot in it
  const held = (a: FilmActor): FilmActor => (w.still ? {...a, pose: {...a.pose, speed: 0, celebrate: false}} : a)
  return {fx: s.fx ?? null, id, shot: i, cut: i !== prevShot, k, cam: f.cam, hero: held(f.hero), cast: [...(w.listening || film.with === null ? [] : [{...held(f.other), who: film.with}]), ...(f.more ?? []).map(m => ({...held(m), who: m.who}))], lens: s.lens, mark: s.mark, clock: s.clock, caption: s.captionBy?.(geo) ?? s.caption ?? null, insert: s.insert ?? null, done: t >= total, prop: f.prop ?? null, scarf: f.scarf, kidScarf: f.kidScarf}
}

/** where a film leaves his body when it hands him back (null: where it found him) */
export function filmEnds(id: FilmId, w: FilmWorld): {x: number; z: number; face: number} | null {
  const f = FILMS[id].ends; if (!f) return null
  return f(geoOf(w))
}
