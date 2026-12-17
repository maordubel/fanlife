/**
 * LIFE · the hood — the dramas' authoring shorthand: a line is a tuple, a choice is one call. Data stays plain objects.
 */
import type {Cond, Effect} from '../types'
import type {ActId} from '../script/types'
import type {BridgeId} from '../../film'
import type {DChoice, DLine, Drama, Presence} from './types'

export type T = [who: string, text: string, how?: 'close' | DLine['mood']]
export const lines = (ts: readonly T[]): DLine[] => ts.map(([who, text, how]) => ({who, text, ...(how === 'close' ? {close: true as const} : how ? {mood: how} : {})}))

type Opt = {aff?: number; trust?: number; fx?: Effect[]; mem?: string; needs?: Cond; presence?: Presence; act?: ActId; after?: [clean: string, scrappy: string, missed: string]; bridge?: BridgeId
  short?: {label: string; lines: T[]; note: string; stay?: string; fx?: Effect[]; aff?: number; trust?: number}}
/** a choice: what he does, what is said back, the one line that tells what stayed, the gesture he is greeted with later */
export function c(id: string, label: string, said: readonly T[], note: string, stay: string, o: Opt = {}): DChoice {
  const {after, short, ...rest} = o
  return {id, label, lines: lines(said), note, stay, aff: o.aff ?? 1, trust: o.trust ?? 0, ...rest,
    ...(after ? {actAfter: {clean: after[0], scrappy: after[1], missed: after[2]}} : {}),
    ...(short ? {short: {...short, lines: lines(short.lines)}} : {})}
}
/** a drama: who gives it, his years for it, a title, the opening lines, the choices */
export function d(id: string, who: string, from: number, to: number, title: string, origin: readonly string[], open: readonly T[], choices: DChoice[], o: {needs?: Cond; after?: string[]; night?: string; first?: true} = {}): Drama {
  return {id, origin, who, from, to, title, lines: lines(open), choices, ...o}
}
/** the bible's dossier for a person (GOLD 02_CHARACTER_BIBLE), as an origin pointer */
export const bible = (id: string, beat: 'pressure' | 'payoff') => [`GOLD-02:${id}`, `GX-ARC:${beat}`]
