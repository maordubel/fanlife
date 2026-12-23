/**
 * LIFE · the hood — THE ACTS IN THE STREET (owner, 7.12.2026: "the mini-games are really unclear, not beautiful, not
 * understandable, not challenging"). The physical acts are played where they happen, with his own body: the camera
 * leaves the chase and takes the act's framing, the HUD becomes the act's, and when it is over the camera comes back
 * to the street with nothing loaded. GTA's mini-games, in a football street.
 *
 * Pure and deterministic (a seed, no dice, no clock of its own). Everything here is in the act's LOCAL frame: the hero
 * starts at the origin facing +v, `u` is to the right of the screen when the camera is behind him, `y` is up, metres.
 * The renderer (`lib/life/rush-render/acts/arena.ts`) turns the frame into the world with the anchor (`anchor.ts`).
 */
import type {ActCue, ActResult, Pt} from '../acts/acts'
import type {Tier} from '../acts/juice'
import type {ActId} from '../story/script/types'

export type L3 = {u: number; y: number; v: number}
export type Stars = 0 | 1 | 2 | 3
export type Kind = 'kick' | 'carry' | 'run' | 'rope' | 'chant' | 'spray' | 'frisk'

/** a body in the act's picture: where, which way (local yaw: 0 faces +v, positive turns toward -u), and how */
export type ArenaPose = {speed?: number; gesture?: 'kick' | 'cheer' | 'lift' | 'hold' | 'point' | 'wave' | null; celebrate?: boolean; carry?: boolean; effort?: number; joy?: number; lean?: number; lookDown?: number; crouch?: number; knees?: boolean; panting?: boolean; scarfUp?: boolean
  /** thrown full length to a side (−1 … 1, + is his own +u in the act's frame): the body rolls over its feet */
  dive?: number
  mood?: 'neutral' | 'warm' | 'smile' | 'laugh' | 'worried' | 'proud' | 'surprised'
  /** where his hands go (the skinned people reach with IK) */
  reachR?: L3 | null; reachL?: L3 | null
  /** his fingers closed round what is there (0 … 1) */
  grip?: number}
export type ArenaActor = {at: L3; face: number; pose: ArenaPose}
/** the act's lens, local; `rate`: how fast the real camera closes on it (an entry glides, the play holds) */
export type ArenaCam = {at: L3; look: L3; fov: number; rate: number}
/** a burst in the world: chalk off the wall, sparks on a hit, dust where a crate lands */
export type ArenaFx = {k: 'chalk' | 'spark' | 'dust' | 'confetti'; at: L3; t0: number; n: number}

/** what each kind draws (the renderer builds one set of props per kind and only moves them) */
/** the word stamped over the picture on a big moment (a words key), when it happened, and whether it went his way */
export type ActCall = {key: string; at: number; good: boolean}
export type KickScene = {k: 'kick'; variant: 'wall' | 'kerb' | 'goal' | 'pass'; wall: {v: number; w: number; h: number} | null; kerb: number | null
  /** chalk squares / tiles: on the wall (`y` is their centre) or flat on the paving; lit is the one to hit */
  targets: {at: L3; half: number; flat: boolean; lit: boolean; pop: number; gone: boolean}[]
  posts: [L3, L3] | null; ball: L3; roll: number; spin: number; trail: L3[]; aim: L3 | null; power: number | null
  /** the way being drawn, as the ball will fly it */
  path?: L3[]
  /** the posts are two bins (the street), not two jackets */
  bins?: boolean
  /** the net taking the ball: where, and how deep (1 as it hits, 0 at rest) */
  bulge?: {u: number; y: number; k: number} | null
  keeper: L3 | null; runner: L3 | null}
export type CarryScene = {k: 'carry'; crates: number; dropped: number; tilt: number; hands: L3; finish: number; kerbs: number[]; puddles: {v: number; len: number}[]; walker: L3 | null; wind: number}
export type RunScene = {k: 'run'; lanes: readonly number[]; obstacles: {at: L3; kind: 'bin' | 'bench' | 'pram'; hit: boolean}[]; alleys: {v0: number; v1: number; u: number; open: boolean}[]; stop: number; bus: {v: number; u: number; leaving: boolean; doors: boolean}; finish: number}
export type RopeScene = {k: 'rope'; wall: {v: number; w: number; h: number}; banner: {h: number; tilt: number; ripple: number}; pull: number; beat: number; window: number}
export type ChantScene = {k: 'chant'; /** he stands in the row, not on the track: no drum down there */ row?: boolean; /** how far each part of the end is off its feet (left, middle, right) */ lift: readonly number[]; roar: number; /** the drum is showing it, he only watches */ call: boolean; /** the part they wait for, while the end helps him */ wait: number | null; drum: number}
/** the wall (spray.ts): the piece is painted on the canvas the spray game draws, laid on the bricks where he stands */
export type SprayScene = {k: 'spray'; wall: {v: number; w: number; h: number}; piece: {u: number; y: number; w: number; h: number}; canvas: HTMLCanvasElement | null; aim: L3 | null; hiss: boolean}
/** the gate (frisk.ts): the way into the end, then his step in it with the flare lit */
export type FriskScene = {k: 'frisk'; set: 'gate' | 'end'; flare: {at: L3; lit: number; big?: boolean; /** whose right hand holds it (the renderer puts it in his palm) */ by: string} | null; van: {u: number; v: number}; roar: number}
export type ArenaScene = FriskScene | KickScene | CarryScene | RunScene | RopeScene | ChantScene | SprayScene

export type ArenaFrame = {
  act: ActId
  /** where the act's local frame sits in the world (`anchor.ts`) */
  anchor: Anchor
  cam: ArenaCam
  /** what the place sounds like now (film.ts → airOf); null: the street goes on sounding as it does */
  air?: {name: string; level: number} | null
  hero: ArenaActor
  /** the street's own people playing a part (the keeper kid, the runner, the crew, the crowd): `who` is a cast id */
  cast: (ArenaActor & {who: string})[]
  scene: ArenaScene
  fx: ArenaFx[]
  /** the act's own clock, for the props' motion */
  t: number
  /** reduced motion: no shake, no confetti drift, no sway */
  still: boolean
}
export type Anchor = {x: number; z: number; /** world yaw of local +v (atan2(dx, dz)) */ yaw: number}

/** a press on the glass, with where it lands on the act's aim plane (the host projects it through the act's lens) */
export type Touch3 = {k: 'down' | 'move' | 'up'; p: Pt; t: number; aim: L3 | null; /** the glass, width over height */ aspect?: number}

/** one physical act played in the street */
export type Act3dState = {act: ActId; kind: Kind; t: number; done: boolean; lv: number; limit: number; assist: boolean; fx: ArenaFx[]; seed: number}
export type Act3dDef<S extends Act3dState = Act3dState> = {
  kind: Kind
  start(o: {act: ActId; seed: number; level: number; mode?: string; v?: string}): S
  step(s: S, dt: number): ActCue[]
  input(s: S, i: Touch3): ActCue[]
  /** the tap way: the act played with one big button and no timing or steady hand (it caps the stars at two) */
  tap(s: S): ActCue[]
  stars(s: S): Stars
  result(s: S): ActResult
  /** the goal and the hint now (`story.act3d.<kind>.goal.<phase>` …) */
  words(s: S): {goal: string; hint: string}
  /** what the friend in it says about what he just did (a line over his head), or null */
  say?(s: S): {key: string; who: string} | null
  /** 0..1 of the one goal (the HUD's bar) */
  meter(s: S): number
  /** the aim plane a touch is projected on (null: the touch is read on the glass only) */
  plane(s: S): {n: L3; d: number} | null
  scene(s: S): ArenaScene
  hero(s: S): ArenaActor
  cast(s: S): (ArenaActor & {who: string})[]
  /** the framing, for a glass of this aspect (a phone held upright sees wider) */
  cam(s: S, aspect: number): ArenaCam
  /** the big number on the HUD (squares hit, metres to go, crates on) */
  score(s: S): number
}

export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k
/** one seeded number generator (the same sequence for the same seed) */
export const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }

/**
 * The stars → the three grades the story already reads, the act shell's way (`acts/shell.ts → starsOf`: clean shows three
 * stars, scrappy two, missed one): three stars are clean, one or two scrappy, none missed.
 */
export const tierOf = (s: Stars): Tier => (s >= 3 ? 'clean' : s >= 1 ? 'scrappy' : 'missed')
/**
 * The result every act lands: the SAME flag keys the card version wrote (the story and `act-owner.ts` read those keys,
 * nothing new), the grade and the tier from its stars (`act-tier:<mission>` via actEffects).
 */
export const resultOf = (stars: Stars, flags: ActResult['flags']): ActResult => ({grade: stars >= 3 ? 'clean' : 'part', flags, keep: null, tier: tierOf(stars)})
/** the tap way never gives three stars (it is the act played for him, half way): scrappy at best, never clean */
export const capped = (s: Pick<Act3dState, 'assist'>, n: Stars): Stars => (s.assist && n > 2 ? 2 : n)
/** the last seconds: the act tightens (moving targets, a keeper, gusts, a faster count) */
export const FINAL_S = 10
export const closing = (s: Pick<Act3dState, 't' | 'limit'>): boolean => s.limit - s.t <= FINAL_S
/** a burst, kept a second for the renderer */
export function burst(s: Act3dState, k: ArenaFx['k'], at: L3, n = 12): void { s.fx.push({k, at: {...at}, t0: s.t, n}); if (s.fx.length > 12) s.fx.shift() }
export const fxAlive = (s: Act3dState): ArenaFx[] => s.fx.filter(f => s.t - f.t0 < 1.2)
