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
import type {ThrongScene} from './throng'
import type {HushScene} from './hush'
import type {LevelScene} from './level'
import type {TurnScene} from './turn'
import type {PanesScene} from './panes'
import type {FaceScene} from './face'
import type {FlightScene} from './flight'
import type {SquareScene} from './square'
import type {AerialScene} from './aerial'
import type {WindScene} from './wind'
import type {LiftScene} from './lift'
import type {PapersScene} from './papers'
import type {FoggedScene} from './fogged'
import type {ColoursScene} from './colours'
import type {EarScene} from './ear'
import type {PatchScene} from './patch'
import type {StackScene} from './stack'
import type {WashScene} from './wash'
import type {TinScene} from './tin'
import type {PacketScene} from './packet'
import type {DrawerScene} from './drawer'
import type {FreeScene} from './free'
import type {PostScene} from './post'
import type {RingScene} from './ring'
import type {LinesScene} from './lines'

export type L3 = {u: number; y: number; v: number}
export type Stars = 0 | 1 | 2 | 3
export type Kind = 'kick' | 'carry' | 'run' | 'rope' | 'chant' | 'spray' | 'frisk' | 'sneak' | 'convoy' | 'march' | 'wake' | 'cloth' | 'mosaic' | 'press' | 'capo' | 'stall' | 'swap' | 'toss' | 'paw' | 'hand' | 'cab' | 'mark' | 'up' | 'ride' | 'bus' | 'rally' | 'caps' | 'moves' | 'roof' | PlugKind
/** the acts entered as one file each (`plug.ts`) */
export type PlugKind = 'throng' | 'hush' | 'level' | 'turn' | 'panes' | 'face' | 'flight' | 'square' | 'aerial' | 'wind' | 'lift' | 'papers' | 'fogged' | 'colours' | 'ear' | 'patch' | 'stack' | 'wash' | 'tin' | 'packet' | 'drawer' | 'free' | 'post' | 'ring' | 'lines'

/** a body in the act's picture: where, which way (local yaw: 0 faces +v, positive turns toward -u), and how */
export type ArenaPose = {speed?: number; gesture?: 'kick' | 'cheer' | 'lift' | 'hold' | 'point' | 'wave' | null; celebrate?: boolean; carry?: boolean; effort?: number; joy?: number; lean?: number; lookDown?: number; crouch?: number; knees?: boolean; panting?: boolean; scarfUp?: boolean
  /** thrown full length to a side (−1 … 1, + is his own +u in the act's frame): the body rolls over its feet */
  dive?: number
  mood?: 'neutral' | 'warm' | 'smile' | 'laugh' | 'worried' | 'proud' | 'surprised'
  /** where his hands go (the skinned people reach with IK) */
  reachR?: L3 | null; reachL?: L3 | null
  /** his fingers closed round what is there (0 … 1) */
  /** his hands are laid flat on what they reach (a table, a counter), palms down; `under`: they are under what he carries, palms up */ flat?: boolean | 'r' | 'l' | 'under' | 'under-r' | 'under-l'
  /** this hand of his is in somebody's; the grown one's is `over` */ joins?: {hand: 'r' | 'l'; over: boolean}
  grip?: number
  /** the one finger of this hand is out, and it is the TIP of it that is where he reaches (a line drawn on a window) */ tip?: 'r' | 'l'
  /** where his head is turned while his body stays as it is, radians, the way `face` is counted */ lookY?: number
  /** on a bicycle of his own size: the turn of the pedals (wheels.ts) and how hard he pushes; his hands are on the grips unless they reach */ cycle?: {crank: number; push: number}
  /** on a saddle (the riders of the convoy) */
  sit?: boolean}
export type ArenaActor = {at: L3; face: number; pose: ArenaPose}
/** the act's lens, local; `rate`: how fast the real camera closes on it (an entry glides, the play holds) */
export type ArenaCam = {at: L3; look: L3; fov: number; rate: number}
/** a burst in the world: chalk off the wall, sparks on a hit, dust where a crate lands */
export type ArenaFx = {k: 'chalk' | 'spark' | 'dust' | 'confetti'; at: L3; t0: number; n: number}

/** what each kind draws (the renderer builds one set of props per kind and only moves them) */
/** the word stamped over the picture on a big moment (a words key), when it happened, and whether it went his way */
export type ActCall = {key: string; at: number; good: boolean}
export type KickScene = {k: 'kick'; wall: {v: number; w: number; h: number} | null
  posts: [L3, L3] | null; ball: L3; roll: number; spin: number; trail: L3[]; aim: L3 | null; power: number | null
  /** the way being drawn, as the ball will fly it */
  path?: L3[]
  /** the net taking the ball: where, and how deep (1 as it hits, 0 at rest) */
  bulge?: {u: number; y: number; k: number} | null
  keeper: L3 | null}
export type CarryScene = {k: 'carry'; crates: number; dropped: number; tilt: number; hands: L3; finish: number; kerbs: number[]; puddles: {v: number; len: number}[]; walker: L3 | null; wind: number}
export type RunScene = {k: 'run'; lanes: readonly number[]; obstacles: {at: L3; kind: 'bin' | 'bench' | 'pram'; hit: boolean}[]; alleys: {v0: number; v1: number; u: number; open: boolean}[]; stop: number; /** the bus and its stop, when this run is for one */ bus: {v: number; u: number; leaving: boolean; doors: boolean} | null; /** the chalk line of a race */ finish: number | null}
export type RopeScene = {k: 'rope'; wall: {v: number; w: number; h: number}; banner: {h: number; tilt: number; ripple: number}; pull: number; beat: number; window: number; /** the boy's rope is in his other hand */ two: boolean}
export type ChantScene = {k: 'chant'; /** he stands in the row, not on the track: no drum down there */ row?: boolean; /** how far each part of the end is off its feet (left, middle, right) */ lift: readonly number[]; roar: number; /** the drum is showing it, he only watches */ call: boolean; /** the part they wait for, while the end helps him */ wait: number | null; drum: number}
/** the wall (spray.ts): the piece is painted on the canvas the spray game draws, laid on the bricks where he stands */
export type SprayScene = {k: 'spray'; wall: {v: number; w: number; h: number}; piece: {u: number; y: number; w: number; h: number}; canvas: HTMLCanvasElement | null; aim: L3 | null; hiss: boolean; /** the colour in the can he holds */ ink: string}
/** the gate (frisk.ts): the way into the end, then his step in it with the flare lit */
export type FriskScene = {k: 'frisk'; set: 'gate' | 'end'; flare: {at: L3; lit: number; big?: boolean; /** whose right hand holds it (the renderer puts it in his palm) */ by: string} | null; van: {u: number; v: number}; roar: number}
/** what stands in an alley or a storeroom: something to be behind */
export type BlockModel = 'dumpster' | 'crates' | 'bottles' | 'tyres' | 'bin' | 'shelf'
export type Block = {m: BlockModel; u: number; v: number; /** half its width and half its depth */ hu: number; hv: number; yaw?: number}
/** a watcher's light on the ground: where it starts, which way (local yaw), how long, how wide (half, radians); `hot` 0..1: how sure he is */
export type Cone = {at: L3; face: number; len: number; half: number; hot: number}
/** the alleys, the storeroom and the way out of it (sneak.ts) */
export type SneakScene = {k: 'sneak'; set: 'alley' | 'doors' | 'store' | 'chase'; /** how far along the way the picture is (the alley is laid under him as he goes) */ along: number
  blocks: readonly Block[]; lamps: readonly {u: number; v: number; r: number}[]; /** the doors somebody steps out of: on which side, and lit once he is about to */ ways: readonly {side: 1 | -1; v: number; on: boolean}[]; /** the dark places he can wait in */ safe: readonly {u: number; v: number; on: boolean}[]; cones: readonly Cone[]
  /** a sound going out over the ground: how wide it is and how loud it was */ rings: readonly {u: number; v: number; r: number; k: number}[]
  loot: readonly {k: 'roll' | 'bag' | 'box'; at: L3; yaw: number}[]; stone: L3 | null; /** the shutter at the end of the chase: how far it is down */ shutter: {v: number; down: number} | null
  /** the three doors: which is lit by his look */ look: number | null; clue: readonly ('paint' | 'cloth' | 'bowl' | 'flour' | 'none')[]; /** what lies here is the rival's: drawn in nobody's colour */ theirs?: boolean}
/** the road under the riders (convoy.ts), in the leader's own frame: he is always at the origin */
export type ConvoyScene = {k: 'convoy'; market: boolean; tiles: readonly {u: number; v: number; yaw: number; side: number}[]; riders: readonly {at: L3; face: number; lean: number; who: number; lost: boolean; wait: boolean}[]
  hero: {lean: number}; lights: readonly {at: L3; face: number; red: boolean}[]; things: readonly {k: 'car' | 'fruit' | 'bottles' | 'tyres' | 'cart'; at: L3; face: number}[]; gate: {at: L3; face: number} | null; horn: number; speed: number; travelled: number}
/** the walk to the ground (march.ts): he is at the origin, the street goes past him and the people stand in their own places behind */
export type MarchScene = {k: 'march'; along: number; crowd: readonly {at: L3; who: number; up: boolean; k: number; shirt: number}[]; signs: readonly {k: 'red' | 'green' | 'hush' | 'gate'; v: number}[]; flares: readonly {at: L3; lit: number}[]; beat: number; loud: number; drum: boolean}
/** three in the morning at their hotel (wake.ts) */
export type WakeScene = {k: 'wake'; /** every window: 0 dark, 1 lit */ lit: readonly number[]; blue: number; drum: number; horn: number; rockets: readonly {at: L3; k: number; hue: 0 | 1 | 2}[]; granny: number; bus: boolean}
/** the workshop under the stand (cloth.ts): his design on the floor, and what the rollers have done to it */
export type ClothScene = {k: 'cloth'; seed: number; roller: {u: number; v: number; r: number; load: number}; mates: readonly {u: number; v: number; r: number}[]; /** the last dabs laid, and how many there have been */ dabs: readonly {u: number; v: number; r: number; half: number}[]; dabN: number
  prints: readonly {u: number; v: number; r: number; k: 'shoe' | 'paw'}[]; paint: Float32Array; now: number; dog: {at: L3; face: number; go: number} | null; dry: boolean; dip: number}
/** the end as one picture (mosaic.ts): every card from its plain side (0) to its painted one (1) */
export type MosaicScene = {k: 'mosaic'; card: Float32Array; wrong: readonly {u: number; v: number; fixed: number}[]; hand: {u: number; v: number} | null; gust: {u: number; v: number; k: number; held: number; saved: boolean} | null; flash: number; roar: number}
/** the hand press on its table (press.ts) */
export type PressScene = {k: 'press'; phase: 'square' | 'turn' | 'jam' | 'cut' | 'done'; sheet: {x: number; r: number; in: number}; wheel: number; speed: number; heat: number; fed: number; good: number; blots: number; pulled: number; cuts: number; knife: number; /** seconds since the paper went up, or -1 */ throwT: number; /** too little was printed to throw up: how many; null: there was enough */ few: number | null}
/** he faces the end with the megaphone (capo.ts) */
export type CapoScene = {k: 'capo'; lift: readonly number[]; roar: number; look: number; face: 0 | 1 | 2; beat: number; near: number; window: number; call: number; answer: {block: 0 | 1 | 2; k: number; good: boolean} | null}
/** the board he sells across (stall.ts): what is on it, what is in his hand, and what each of them is waiting for */
export type StallScene = {k: 'stall'; v: 'cup' | 'kiosk'; goods: readonly ('scarf' | 'cap' | 'cup' | 'flag' | 'cone' | 'drink' | 'paper')[]; held: {k: 'good' | 'coin'; i: number; at: L3} | null; /** how far the cloth is over it */ cloth: number; money: number
  buyers: readonly {slot: 0 | 1 | 2; want: number; /** what he still has to get back (null: he has not been given it yet) */ due: number | null; left: number; hurry: boolean; usual: boolean}[]; fly: readonly {k: 'good' | 'coin'; i: number; from: L3; to: L3; t: number; back: boolean}[]; man: number | null}
/** two packs and the ground between them (swap.ts); the men on the cards are `../swapDeck.ts` */
export type SwapScene = {k: 'swap'; v: 'yard' | 'cafe'; phase: 'show' | 'riffle' | 'answer' | 'walk' | 'wall' | 'end'; deal: number; top: number; flip: number; pull: number; offer: {k: number; good: boolean; top: number} | null; tell: number; /** the card he gave up, on its way to him */ ground: number; won: number
  cards: readonly {at: L3; yaw: number; pitch: number; mine: boolean; best: boolean}[]; aim: boolean; left: number}
/** the boy on the line (ballback.ts): who is alone out there, and the way the ball would go */
export type TossScene = {k: 'toss'; v: 'pitch' | 'gate'; ball: L3; roar: number; men: readonly {u: number; v: number; y: number; ours: boolean; alone: number}[]; path: readonly L3[]; land: L3 | null; bad: boolean; goal: boolean}
/** the shelter's yard (shelter.ts) */
export type PawScene = {k: 'paw'; v: 'first' | 'max'; phase: 'near' | 'hand' | 'brush' | 'out' | 'end'; dog: {u: number; v: number; face: number; does: string; speed: number}; body: 'easy' | 'unsure' | 'stiff'; fear: number; trust: number; held: number; clean: number; zone: {u: number; y: number} | null; brush: L3 | null; hair: number; lead: number}
/** the way out on a father's hand (hand.ts): where the two hands are, and who is coming */
export type HandScene = {k: 'hand'; v: 'first' | 'old'; phase: 'walk' | 'lost' | 'found' | 'end'; along: number; speed: number; hand: L3 | null; grip: number; held: boolean; pull: number; comers: readonly {k: 'left' | 'right' | 'small'; v: number; who: number; id: number}[]; next: {k: 'left' | 'right' | 'small'; near: number} | null; up: number; look: number; dad: {u: number; v: number}; still: number | null}
type CabSeat = 'front' | 'left' | 'mid' | 'right'
/** one cab and all of them (cab.ts) */
export type CabScene = {k: 'cab'; v: 'first' | 'pool'; drove: number; squeeze: number; doors: number; flag: {k: 'kerb' | 'across' | 'out' | 'held'; at: L3}; over: CabSeat | null; held: L3 | null; free: readonly CabSeat[]; /** whoever sits badly */ sore: readonly L3[]; patience: number; fare: number; ready: boolean; feet: readonly {u: number; v: number}[]}
/** one against one on their own pitch (mark.ts) */
export type MarkScene = {k: 'mark'; phase: 'come' | 'won' | 'past' | 'corner' | 'set' | 'end'; ball: L3; open: number; now: boolean; at: {u: number; v: number}; him: {u: number; v: number}; pin: number; roar: number; goal: boolean}
/** the first match, from up there (shoulders.ts): the backs in the way, what there is to see and how much of it he has seen */
export type UpScene = {k: 'up'; phase: 'watch' | 'end'; u: number; tip: number; blind: number; backs: readonly {u: number; who: number; up: number}[]; sight: {k: 'walkout' | 'keeper' | 'tray' | 'corner' | 'miss' | 'roar'; u: number; v: number; t: number; got: number; open: number; shown: boolean} | null; point: {u: number; v: number} | null; look: {u: number; v: number}; roar: number; seen: number}
/** the road to his last away (drive.ts), in the car's own frame: every distance is from the bonnet */
export type RideScene = {k: 'ride'; phase: 'drive' | 'stop' | 'end'; x: number; v: number; a: number; foot: number; held: boolean; tea: number; full: number; calm: boolean; road: readonly {k: 'light' | 'hump'; d: number; red: boolean}[]; lorry: {d: number; brake: number} | null; station: number; home: number; tale: number | null}
type Load = 'cooler' | 'drum' | 'poles' | 'scarves' | 'cake' | 'bag' | 'horn'
/** the bus (bus.ts): its belly in cells, then its door */
export type BusScene = {k: 'bus'; phase: 'load' | 'shut' | 'door' | 'go' | 'end'; pt: number; packed: readonly {k: Load; cells: readonly (readonly [number, number])[]; turn: number; x: number; y: number}[]; hand: {k: Load; cells: readonly (readonly [number, number])[]; turn: number; x: number} | null; ghost: {cells: readonly (readonly [number, number])[]; bad: boolean} | null; queue: readonly Load[]; crunch: number; seats: number; on: number; promised: boolean; line: number; swipe: number; police: number; lid: number}
/** one touch against the bricks (rally.ts): where it comes down and how soon, the chalk square, the count on the wall */
/** the roofs in the storm (roof.ts): how much of it the lightning shows, what stands on them, the cable, and how clear it is behind the windows */
export type RoofScene = {k: 'roof'; phase: 'climb' | 'run' | 'hang' | 'line' | 'end'; pt: number; flash: number; gust: number; things: readonly {k: 'tank' | 'vent'; u: number; v: number}[]; hint: boolean; toll: boolean; clear: number; news: number | null; cable: L3 | null; holds: boolean; out: 'held' | 'shared' | 'left' | 'lost' | null}
export type RallyScene = {k: 'rally'; ball: L3; due: {u: number; k: number; mine: boolean; now: boolean} | null; square: {u: number; y: number; pop: number}; tally: [number, number]; thud: {u: number; y: number; k: number} | null}
/** bottle caps up to the wall (caps.ts) */
export type CapsScene = {k: 'caps'; caps: readonly {u: number; v: number; yaw: number; mine: boolean; out: boolean; counts: boolean}[]; left: [number, number]; ready: {u: number; v: number; mine: boolean} | null; line: {from: L3; a: number; len: number; p: number} | null; patches: readonly {k: 'sand' | 'wet'; u: number; v: number; r: number}[]; best: {u: number; v: number; mine: boolean; gap: number} | null; look: boolean; score: [number, number]}
/** the give and go (moves.ts) */
export type MovesScene = {k: 'moves'; /** on the neighbourhood court itself: its own goal, lines and fence, nothing of the yard's */ court?: true; ball: L3; path: readonly L3[]; spot: {u: number; v: number; k: number} | null; mine: boolean; left: number; goalV: number; postU: number; net: {u: number; y: number; k: number} | null}
export type ArenaScene = PacketScene | DrawerScene | FreeScene | PostScene | RingScene | LinesScene | StackScene | WashScene | TinScene | PatchScene | EarScene | ColoursScene | FoggedScene | PapersScene | LiftScene | WindScene | SquareScene | AerialScene | FlightScene | ThrongScene | HushScene | LevelScene | TurnScene | PanesScene | FaceScene | RallyScene | CapsScene | MovesScene | RoofScene | UpScene | RideScene | BusScene | HandScene | CabScene | MarkScene | StallScene | SwapScene | TossScene | PawScene | ClothScene | MosaicScene | PressScene | CapoScene | SneakScene | ConvoyScene | MarchScene | WakeScene | FriskScene | KickScene | CarryScene | RunScene | RopeScene | ChantScene | SprayScene

export type ArenaFrame = {
  act: ActId
  /** where the act's local frame sits in the world (`anchor.ts`) */
  anchor: Anchor
  cam: ArenaCam
  /** seconds into the entry film, while it is on (the act's own clock has not started) */
  filmT?: number
  /** the last picture, over the card: the renderer turns the lens so the face in it is whole (project.ts → keepFace) */
  last?: true
  /** the stage turns it on while the act's place is still going up and nobody is shown: the act and its film wait for it */
  hold?: {on: boolean}
  /** what the place sounds like now (film.ts → airOf); null: the street goes on sounding as it does */
  air?: {name: string; level: number; dry?: true} | null
  hero: ArenaActor
  /** he is among them and may not be known: his club's shirt is not on him */
  plain?: boolean
  /** the street's own people playing a part (the keeper kid, the runner, the crew, the crowd): `who` is a cast id */
  cast: (ArenaActor & {who: string})[]
  scene: ArenaScene
  fx: ArenaFx[]
  /** the hour it is played at, whatever the street's own clock says (minutes of the day) */
  clock?: number
  /** the act's own clock, for the props' motion */
  t: number
  /** reduced motion: no shake, no confetti drift, no sway */
  still: boolean
}
export type Anchor = {x: number; z: number; /** world yaw of local +v (atan2(dx, dz)) */ yaw: number}

/** a press on the glass, with where it lands on the act's aim plane (the host projects it through the act's lens) */
export type Touch3 = {k: 'down' | 'move' | 'up'; p: Pt; t: number; aim: L3 | null; /** the glass, width over height */ aspect?: number; /** which finger (two thumbs: wake.ts) */ id?: number}

/** one physical act played in the street */
export type Act3dState = {act: ActId; kind: Kind; t: number; done: boolean; lv: number; limit: number; assist: boolean; fx: ArenaFx[]; seed: number
  /** the word the shell calls out over the glass, and once more at the end (ActWorld.tsx reads it on every act): no act keeps anything else under this name */
  call?: ActCall | null}
export type Act3dDef<S extends Act3dState = Act3dState> = {
  kind: Kind
  start(o: {act: ActId; seed: number; level: number; mode?: string; v?: string; /** false: the sea is not a run away in this town */ coast?: boolean; /** another go, how often he has done this job, the best he ever did at it (plug.ts → record), and less motion */ again?: boolean; times?: number; best?: number; still?: boolean}): S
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
  /** (`film`: while his entry film is on: a version may show there what is already gone when he plays) */
  hero(s: S, film?: boolean): ArenaActor
  cast(s: S, film?: boolean): (ArenaActor & {who: string})[]
  /** the framing, for a glass of this aspect (a phone held upright sees wider) */
  cam(s: S, aspect: number): ArenaCam
  /** the hour it is played at (minutes of the day); absent: the street's own */
  clock?(s: S): number
  /** the big number on the HUD (squares hit, metres to go, crates on) */
  score(s: S): number
}

export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k
/** one seeded number generator (the same sequence for the same seed) */
export const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }

/**
 * The stars → the three grades the story already reads, (three stars are clean, one or two scrappy, none
 * missed). The end card shows the stars themselves (`acts/shell.ts → starsWon`).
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
