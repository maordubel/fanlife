/**
 * LIFE · the hood — the acts' REGISTRY: an act written in its own file registers itself here (one `registerAct` call),
 * and the act engine (`acts.ts`) and the card (`ActCard.tsx`) play it without a line of theirs changing. Same contract
 * as the seven first acts: a real verb on touch, one goal, 20–60 s, a TAP way, a meter for every sound, a hint after a
 * stall, a result the story keeps. `draw` paints the scene on the card's canvas from the card's own tokens (no colour
 * literal anywhere in an act).
 */
import type {ActCue, ActInput, ActResult, Pt} from './acts'

/** an act's state: its own fields, plus the brand that tells it from the seven first acts */
export type ExtraState = {extra: true; act: string; t: number; done: boolean}
export type Ink = {bg: string; b2: string; b3: string; cream: string; dim: string; accent: string; line: string}

export type ActDef<S extends ExtraState = ExtraState> = {
  id: string
  /** `v`: a card act's variant (`card-ids.ts`), from the mission that opens it */
  start(o: {seed: number; mode?: string; v?: string}): S
  step(s: S, dt: number): ActCue[]
  input(s: S, i: ActInput): ActCue[]
  tap(s: S, at: Pt): ActCue[]
  result(s: S): ActResult
  words(s: S): {goal: string; hint: string}
  meter(s: S): number
  draw(g: CanvasRenderingContext2D, W: number, H: number, s: S, ink: Ink, now: number): void
}

const DEFS = new Map<string, ActDef>()
export const registerAct = <S extends ExtraState>(d: ActDef<S>): void => { DEFS.set(d.id, d as unknown as ActDef) }
export const isExtra = (s: {act: string}): s is ExtraState => 'extra' in s
export const extraDef = (id: string): ActDef | null => DEFS.get(id) ?? null
export const extraIds = (): string[] => [...DEFS.keys()]
