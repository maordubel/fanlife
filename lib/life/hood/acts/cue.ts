/**
 * LIFE · the hood — the acts' sound, by name, through the game's one sound door (`sfx`, lib/life/hood/sfx.ts), plus a
 * buzz in the hand for the verbs that have one. Every sound has a picture on the card as well (a meter, a pulse, a
 * glow): sound is never the only cue.
 */
import type {ActCue} from './acts'
import {CUE_KIND, type Tier} from './juice'
import {sfx} from '../sfx'

/** a buzz in the hand for the verbs that have one (never on a hiss or a tick, which repeat) */
export const ACT_BUZZ: Readonly<Partial<Record<ActCue, number | number[]>>> = {kick: 22, bounce: 12, coins: 10, door: [30, 40, 60], reveal: 18, 'crowd-roar': [20, 30, 20], tune: 15}

/** what the hand feels for a cue with no buzz of its own, by what it means (`juice.ts → CUE_KIND`): the key moment a
 *  double pulse, a clean touch a tap, a slip a soft stutter. A tick, a page or the hiss stays silent in the hand. */
export const KIND_BUZZ = {key: [18, 30, 24], hit: 9, miss: [6, 40, 6]} as const
/** the least gap between two buzzes, so a flurry of cues is one feeling, not a rattle */
const BUZZ_GAP_MS = 90
let lastBuzz = -1e9
/** the buzz a cue gives (its own, else its kind's), or null */
export const buzzOf = (e: ActCue): number | readonly number[] | null => ACT_BUZZ[e] ?? (CUE_KIND[e] ? KIND_BUZZ[CUE_KIND[e]!] : null)

export function actSound(evs: readonly ActCue[]): void {
  let buzzed = false
  for (const e of new Set(evs)) {
    sfx(e)
    const b = buzzOf(e), now = typeof performance !== 'undefined' ? performance.now() : 0
    if (b && !buzzed && now - lastBuzz >= BUZZ_GAP_MS) { buzzed = true; lastBuzz = now; try { navigator.vibrate?.(b as number | number[]) } catch { /* no buzz here */ } }
  }
}

/** the stamp of the act's end: a pass for clean and scrappy, a soft miss for missed (never a buzzer), and a buzz to match */
export function actStamp(t: Tier): void {
  sfx(t === 'missed' ? 'stamp-miss' : t === 'clean' ? 'stamp-pass' : 'stamp')
  try { navigator.vibrate?.(t === 'clean' ? [25, 40, 60] : t === 'scrappy' ? 30 : 12) } catch { /* no buzz here */ }
}
