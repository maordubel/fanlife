/**
 * LIFE · the hood — the acts' REGISTRY: an act written in its own file registers itself here (one `registerAct` call),
 * and the act engine (`acts.ts`) and the card (`ActCard.tsx`) play it without a line of theirs changing. Same contract
 * as the seven first acts: a real verb on touch, one goal, 20–60 s, a TAP way, a meter for every sound, a hint after a
 * stall, a result the story keeps. `draw` paints the scene on the card's canvas from the card's own tokens (no colour
 * literal anywhere in an act).
 */
import type {ActCue, ActInput, ActResult, Pt} from './acts'

/** an act's state: its own fields, plus the brand that tells it from the seven first acts */
export type ExtraState = {extra: true; act: string; t: number; done: boolean; /** the last thing somebody in the scene said, and when (a bark: `story.act.<id>.bark.<k>`) */ bk?: {key: string; t: number}}
/** how long a bark stays up */
export const BARK_S = 2.4
/** somebody in the scene says something about what just happened (the banter of the bible's RETRY + BANTER stages) */
export const bark = (s: ExtraState, k: string): void => { const own = variantOf(s); s.bk = {key: `story.act.${s.act}.${own ? `${own.v}.` : ''}bark.${k}`, t: s.t} }
/** what the card's juice hands an act's draw: the squash of the touch, where it is, and whether motion is off */
export type Fx = {pop: number; at: {x: number; y: number} | null; reduced: boolean; /** where it is played (`stage.ts → actStage`): the set, the picture behind it, and whether Hapoel's own art may show */ stage?: {set: string; plate: string | null; /** the street of his town, for an old photograph */ print?: string | null; hapoel: boolean}}
export type Ink = {bg: string; b2: string; b3: string; cream: string; dim: string; accent: string; line: string; /** the club's own colour (a shirt, a scarf), readable or not */ club?: string}

export type ActDef<S extends ExtraState = ExtraState> = {
  id: string
  /** `v`: a card act's variant (`card-ids.ts`), from the mission that opens it */
  start(o: {seed: number; mode?: string; v?: string; /** 0..2: how hard this life plays it (its seed and his earlier grades, `actLevel`) */ level?: number}): S
  step(s: S, dt: number): ActCue[]
  input(s: S, i: ActInput): ActCue[]
  tap(s: S, at: Pt): ActCue[]
  result(s: S): ActResult
  words(s: S): {goal: string; hint: string}
  meter(s: S): number
  /** the playfield in pixels (default 640×480); a portrait field fills a phone the way the close-up scenes do */
  px?: {w: number; h: number}
  /** the act's clock: seconds it runs at most (the last seconds pulse on the card) */
  limit?(s: S): number
  /** clean / scrappy / missed (default: from the grade and how far the meter got) */
  tier?(s: S): 'clean' | 'scrappy' | 'missed'
  /** the act's own picture (the hands' acts are drawn in `scenes/index.ts`, the street's in `acts3d`).
   *  `fx`: the touch's squash (`pop` 0..1 at `at`) for the element under the finger; `reduced`: no motion */
  draw?(g: CanvasRenderingContext2D, W: number, H: number, s: S, ink: Ink, now: number, fx?: Fx): void
}

const DEFS = new Map<string, ActDef>()
export const registerAct = <S extends ExtraState>(d: ActDef<S>): void => { DEFS.set(d.id, d as unknown as ActDef) }
export const isExtra = (s: {act: string}): s is ExtraState => 'extra' in s
export const extraDef = (id: string): ActDef | null => DEFS.get(id) ?? null
export const extraIds = (): string[] => [...DEFS.keys()]

/* ─────────── VARIANTS: the same game told as another scene of the script ─────────── */
/**
 * A VARIANT is an act played in one scene of the final script by rules and a picture of its own (`scenes/variants.ts`
 * lists them): the drum that has to hold a crowd back, the room five friends stand in. It keeps the act's id (the way
 * that opens it, the card, the saved grade) and carries its name in `v`, so the base game, its flags and its words are
 * untouched. Its words are `story.act.<id>.<v>.<key>`, its flags `act:<id>:<v>[:<what>]`.
 */
export type VariantState = ExtraState & {v: string}
/** a key (and, for who wants buttons, a button) of a variant; a `hold` one is pressed and let go */
export type VariantKey = {id: string; keys: readonly string[]; hold?: boolean}
export type VariantDef<S extends VariantState = VariantState> = Omit<ActDef<S>, 'draw'> & {
  v: string
  /** two fingers play it (one still can): the second one arrives as `f: 1` */
  two?: boolean
  /** the coach line of the moment, `story.act.<id>.<v>.cue.<k>` ('' says nothing: the picture is his) */
  cue(s: S): {k: string; vars?: Record<string, string>; hot?: boolean; value?: number}
  keys: readonly VariantKey[]
  press(s: S, id: string, on: boolean): ActCue[]
  /** the ghost hand of the first screen */
  demo(s: S): {at: number; dur: number; pts: Pt[]}[]
  /** the phone took the finger away (a call, a notification): nothing is decided by it */
  cancel(s: S): void
  /** the counter beside the clock, and the one number of the result */
  count?(s: S): {n: number; of: number} | null
  stat(s: S): Record<string, string>
  draw(g: CanvasRenderingContext2D, W: number, H: number, s: S, ink: Ink, now: number, fx: Fx): void
}
const VARIANTS = new Map<string, VariantDef>()
export const registerVariant = <S extends VariantState>(d: VariantDef<S>): void => { VARIANTS.set(`${d.id}/${d.v}`, d as unknown as VariantDef) }
export const variantDef = (id: string, v: string | undefined): VariantDef | null => (v ? VARIANTS.get(`${id}/${v}`) ?? null : null)
/** the variant a state is played in (null: the act's own game, or one of its plain tables) */
export const variantOf = (s: {act: string}): VariantDef | null => { const v = (s as {v?: unknown}).v; return typeof v === 'string' ? variantDef(s.act, v) : null }
export const variants = (): VariantDef[] => [...VARIANTS.values()]
/** the rules a state is played by */
export const defOf = (s: ExtraState): ActDef => variantOf(s) ?? DEFS.get(s.act)!
