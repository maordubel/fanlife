/**
 * LIFE · the hood — the acts' sound, by name: a thin local shim until the flow agent's `sfx(name)` (`lib/life/hood/sfx.ts`)
 * is on this branch. The names are `sfx`'s own (coins, static, tune, kick …); today each is played through the host's
 * `cue` with the nearest sample of `components/clubs/life/sound.ts`. When `sfx` lands, `actSound` becomes `sfx(name)`.
 * Every sound has a picture on the card as well (a meter, a pulse, a glow): sound is never the only cue.
 */
import type {ActCue} from './acts'

/** the nearest sample in the street's own set today */
export const ACT_SAMPLE: Readonly<Record<ActCue, string>> = {
  static: 'radio', tune: 'radio', kick: 'kick', bounce: 'bounce', clap: 'clap', tick: 'tick', coins: 'coin', page: 'page', sticker: 'page',
  reveal: 'reveal', objective: 'keep', keep: 'keep', door: 'door', bus: 'bus', 'crowd-roar': 'roar', whistle: 'whistle', 'gauge-down': 'close',
}
/** a buzz in the hand for the verbs that have one (never on a hiss or a tick, which repeat) */
export const ACT_BUZZ: Readonly<Partial<Record<ActCue, number | number[]>>> = {kick: 22, bounce: 12, coins: 10, door: [30, 40, 60], reveal: 18, 'crowd-roar': [20, 30, 20], tune: 15}

export function actSound(play: (sample: string) => void, evs: readonly ActCue[]): void {
  for (const e of new Set(evs)) {
    play(ACT_SAMPLE[e])
    const b = ACT_BUZZ[e]
    if (b) { try { navigator.vibrate?.(b) } catch { /* no buzz here */ } }
  }
}
