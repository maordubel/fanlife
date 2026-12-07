/**
 * LIFE · the hood — the acts' sound, by name, through the game's one sound door (`sfx`, lib/life/hood/sfx.ts), plus a
 * buzz in the hand for the verbs that have one. Every sound has a picture on the card as well (a meter, a pulse, a
 * glow): sound is never the only cue.
 */
import type {ActCue} from './acts'
import type {Tier} from './juice'
import {sfx} from '../sfx'

/** a buzz in the hand for the verbs that have one (never on a hiss or a tick, which repeat) */
export const ACT_BUZZ: Readonly<Partial<Record<ActCue, number | number[]>>> = {kick: 22, bounce: 12, coins: 10, door: [30, 40, 60], reveal: 18, 'crowd-roar': [20, 30, 20], tune: 15}

export function actSound(evs: readonly ActCue[]): void {
  for (const e of new Set(evs)) {
    sfx(e)
    const b = ACT_BUZZ[e]
    if (b) { try { navigator.vibrate?.(b) } catch { /* no buzz here */ } }
  }
}

/** the stamp of the act's end: a pass for clean and scrappy, a soft miss for missed (never a buzzer), and a buzz to match */
export function actStamp(t: Tier): void {
  sfx(t === 'missed' ? 'stamp-miss' : t === 'clean' ? 'stamp-pass' : 'stamp')
  try { navigator.vibrate?.(t === 'clean' ? [25, 40, 60] : t === 'scrappy' ? 30 : 12) } catch { /* no buzz here */ }
}
