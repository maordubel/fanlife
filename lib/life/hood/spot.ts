/**
 * LIFE · the exact place he stopped at (owner, 27.12.2026: "always go on from exactly where I stopped, after a crash, after
 * leaving, after the screen was closed at once"). The save holds the life; this holds what was open over the street when it
 * was written: the story's cards he had not read yet, or the talk he was in and its line. It is opened again only over the
 * very same moment of the life (`sign`), once, and only if it is whole. Pure: the store is passed in.
 */
import type {Beat} from './story/play'
import type {TalkScript} from './talk'
import type {Store} from './save'

export type Spot = {beats: Beat[]} | {talk: {script: TalkScript; id: string}; /** the line he was told, kept when the talk ends */ say: string | null}
type Moment = {state: {week: number; day: number; age: number; done: readonly string[]}; plan: string | null; choice: string | null; step: number}

export const spotKey = (club: string): string => `fanlife.life.hood.spot.v1.${club}`
/** the moment of the life a spot belongs to */
export const sign = (m: Moment): string => [m.state.age, m.state.week, m.state.day, m.state.done.length, m.plan ?? '', m.choice ?? '', m.step].join('|')

export function keepSpot(store: Store | null, club: string, at: string, spot: Spot | null): void {
  try { if (spot) store?.setItem(spotKey(club), JSON.stringify({at, spot})); else store?.removeItem(spotKey(club)) } catch { /* he comes back to the street */ }
}
export function takeSpot(store: Store | null, club: string, at: string): Spot | null {
  try {
    const o = JSON.parse(store?.getItem(spotKey(club)) ?? 'null') as {at?: string; spot?: Spot} | null
    store?.removeItem(spotKey(club))
    if (!o?.spot || o.at !== at) return null
    if ('beats' in o.spot) return Array.isArray(o.spot.beats) && o.spot.beats.length > 0 && o.spot.beats.every(b => typeof b?.k === 'string') ? o.spot : null
    const t = o.spot.talk
    return t?.script?.nodes && t.script.nodes[t.id] ? o.spot : null
  } catch { return null }
}
