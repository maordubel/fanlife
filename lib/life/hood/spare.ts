/**
 * LIFE · a phone that could not hold the picture opens the next time with a lighter one (owner, 22.12.2026: the game does
 * not open, it crashes on every attempt). When a phone runs out of memory the browser closes the page without a word: no
 * error, no lost context, nothing to catch. The next opening built the same heavy picture and died the same way, for ever.
 *
 * So the picture leaves a mark while it is up and seen, with the rung it stands on, and takes the mark away when the page is
 * hidden, left or closed. A mark still there at the next opening means the page was killed under that rung: this opening
 * stands one rung lower, and says so. Choosing High in Settings is a new try: it clears what was learned.
 *
 * A phone's High from before this file is not carried over: it was chosen when the city was a fraction of what it is now.
 * Pure: the store is passed in, and a browser without one simply learns nothing.
 */
import type {HoodSettings, Store} from './save'

type Picked = Pick<HoodSettings, 'quality' | 'phoneHigh'>

/** heaviest first: the full picture, the phone's, and the phone's at its softest */
export const RUNGS = ['high', 'lite', 'spare'] as const
export type Rung = typeof RUNGS[number]

export const upKey = 'fanlife.life.hood.up.v1', ceilingKey = 'fanlife.life.hood.ceiling.v1'
const rung = (v: unknown): Rung | null => (RUNGS as readonly unknown[]).includes(v) ? v as Rung : null
const read = (s: Store | null, k: string): Rung | null => { try { return rung(s?.getItem(k)) } catch { return null } }
const write = (s: Store | null, k: string, v: Rung | null): void => { try { if (v) s?.setItem(k, v); else s?.removeItem(k) } catch { /* nothing is learned */ } }

/** the picture is up on this rung, or (null) it is no longer up or no longer seen */
export const markUp = (store: Store | null, on: Rung | null): void => write(store, upKey, on)

/** the picture fell while he was looking at it (its context was lost): the same lesson as a killed page, learned at once */
export function fell(store: Store | null): void {
  const on = read(store, upKey); if (!on) return
  learn(store, on)
}
function learn(store: Store | null, died: Rung): Rung {
  const known = read(store, ceilingKey), below = RUNGS[Math.min(RUNGS.indexOf(died) + 1, RUNGS.length - 1)]!
  const ceiling = known && RUNGS.indexOf(known) >= RUNGS.indexOf(below) ? known : below
  write(store, ceilingKey, ceiling)
  return ceiling
}

export type Opening = {settings: HoodSettings; /** the softest picture: the phone's own one was already too much */ spare: boolean; /** this opening is lighter than he asked for: say it once */ lowered: boolean}

/** whether the picture he chose will really be used on this device: only High can be refused */
export function highHolds(store: Store | null, s: Picked, coarse: boolean): boolean {
  if (s.quality !== 'high') return true
  const ceiling = read(store, ceilingKey), died = read(store, upKey)
  return !died && (!ceiling || ceiling === 'high') && (!coarse || !!s.phoneHigh)
}

/** what this opening stands on, read once before anything is built */
export function openOn(store: Store | null, settings: HoodSettings, coarse: boolean): Opening {
  const died = read(store, upKey), ceiling = died ? learn(store, died) : read(store, ceilingKey)
  if (died) markUp(store, null)
  // (with nothing chosen, a computer would still start on High)
  const tooHigh = !highHolds(store, settings, coarse) || (settings.quality === null && !!ceiling && ceiling !== 'high')
  return {settings: tooHigh ? {...settings, quality: 'lite'} : settings, spare: ceiling === 'spare', lowered: tooHigh || !!died}
}

/** High chosen by hand is a new try: what was learned is forgotten, and a phone keeps the choice */
export function chose<S extends Picked>(store: Store | null, was: Picked, now: S): S {
  if (now.quality !== 'high' || was.quality === 'high') return now
  write(store, ceilingKey, null)
  return {...now, phoneHigh: true}
}
