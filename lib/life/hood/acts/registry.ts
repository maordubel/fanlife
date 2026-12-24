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
export const bark = (s: ExtraState, k: string): void => { s.bk = {key: `story.act.${s.act}.bark.${k}`, t: s.t} }
/** what the card's juice hands an act's draw: the squash of the touch, where it is, and whether motion is off */
export type Fx = {pop: number; at: {x: number; y: number} | null; reduced: boolean; /** where it is played (`stage.ts → actStage`): the set, the picture behind it, and whether Hapoel's own art may show */ stage?: {set: string; plate: string | null; hapoel: boolean}}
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
