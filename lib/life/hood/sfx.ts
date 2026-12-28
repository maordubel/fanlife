/**
 * LIFE · the hood — `sfx(name)`: the one way anything in the game asks for a sound (owner, 6.12.2026: "a sound for every
 * action"). The floating indicators, stamps and popups call it by name; the host (`HoodHost`) plugs the player in with
 * `setSfxSink`. Before the first gesture, with sound off, or outside the game, a call does nothing and never throws.
 * Every name plays one of the game's recordings (public/life/sfx), mixed above the score and with a synthesised fallback.
 */
export const SFX = {
  coins: 'coin', static: 'static', tune: 'radio', whistle: 'whistle', sticker: 'sticker', 'album-page': 'album',
  'crowd-swell': 'swell', 'crowd-roar': 'roar', 'crowd-murmur': 'murmur', 'crowd-groan': 'groan', 'crowd-hush': 'hush', clap: 'clap',
  door: 'door', step: 'step', page: 'page', stamp: 'stamp', 'stamp-pass': 'stamp-pass', 'stamp-miss': 'stamp-miss', 'stamp-new': 'stamp-new',
  objective: 'objective', pickup: 'pickup', reveal: 'reveal', keep: 'keep', click: 'click', open: 'open', close: 'close', choice: 'choice',
  'gauge-up': 'gauge-up', 'gauge-down': 'gauge-down', tick: 'tick', bell: 'bell', 'school-bell': 'schoolbell', kick: 'kick', bounce: 'bounce',
  drum: 'crew-drum', horn: 'crew-horn', beep: 'moto-horn', rocket: 'rocket',
  roll: 'paint-roll', dip: 'paint-dip', 'gear-slow': 'gear-slow', 'gear-fine': 'gear-fine', 'gear-fast': 'gear-fast', knife: 'paper-knife', flick: 'card-flick', brush: 'dog-brush', sniff: 'dog-sniff', bark: 'dog-bark',
  /** the papers round: a paper through the air, down on a mat, a tin lid, a big page, brakes nobody oiled, and the tune he whistles */ toss: 'paper-toss', mat: 'paper-mat', lid: 'tin-lid', flap: 'paper-flap', brakes: 'brakes',
  /** the ride home: a fingertip on wet glass (a small one, a big one), a breath on it, the radio's knob, and an engine that stops */ squeak: 'glass-squeak', 'squeak-low': 'glass-squeak-low', breath: 'glass-breath', knob: 'radio-knob', 'engine-off': 'engine-off',
  'note-1': 'note-1', 'note-2': 'note-2', 'note-3': 'note-3', 'note-4': 'note-4', 'note-5': 'note-5', 'note-6': 'note-6', 'note-7': 'note-7', 'note-8': 'note-8',
  bus: 'bus', car: 'car', year: 'year', heart: 'heart', phone: 'phone-text', letter: 'letter', secret: 'secret',
} as const
export type SfxName = keyof typeof SFX

let sink: ((cue: string) => void) | null = null
/** the host plugs its player in (null when it leaves) */
export function setSfxSink(fn: ((cue: string) => void) | null): void { sink = fn }
/** play the named sound; unknown names are ignored */
export function sfx(name: SfxName): void {
  const cue = SFX[name]
  if (!cue || !sink) return
  try { sink(cue) } catch { /* a sound never breaks the game */ }
}
