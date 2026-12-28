/**
 * LIFE · the hood — THE THING A LINE NAMES, SHOWN WITH IT (rule life-speech: a thing is shown beside the words, never described).
 * Pure. The English line is the one looked at, by its key, so a life in Hebrew or Greek is shown the same thing at the same beat.
 */
import type {Art} from './keepArt'
import {beatsOf, type Beat, type Prop} from './speech/speech'
import {STORY_WORDS} from './story/words'
import {thingIn} from './thingWords'
import {HOOD_WORDS} from './words'

/** the English of a line's key (a night's or a player's own words are added to the same tables as they are written) */
export const enLine = (key: string | null | undefined): string | null => (key ? STORY_WORDS[key] ?? HOOD_WORDS[key] ?? null : null)
export type Said = {/** the thing's id in the noun table */ id: string; art: Art}
/** the first thing an English line names */
/** the ball of the other game has no drawing of ours yet: a football beside its name would be a lie */
const OTHER_BALL = /\borange ball\b/i
export const thingSaid = (en: string | null | undefined): Said | null => { const f = en && OTHER_BALL.test(en) ? null : thingIn(en); return f ? {id: f.thing.id, art: f.thing.art!} : null }

/** the thing on a small card (the banner lane, a gesture, a miss): the first of these lines that names one */
export function thingOnCard(year: number | null | undefined, ...keys: (string | null | undefined)[]): {id: string; art: Art; year?: number | null} | undefined {
  for (const k of keys) { const s = thingSaid(enLine(k)); if (s) return {...s, year} }
  return undefined
}

/** the thing an answer names: "Take the coupon" shows the coupon, on the button itself */
export const thingOfAnswer = (key: string): Said | null => thingSaid(enLine(key))

/** the five things a written beat can hold out by hand (speech.ts → Prop) */
const HELD: Readonly<Record<Prop, Said>> = {
  ticket: {id: 'ticket', art: {look: 'ticket', v: 'match'}}, scarf: {id: 'scarf', art: {look: 'scarf'}}, radio: {id: 'radio', art: {look: 'radio'}}, coin: {id: 'coin', art: {look: 'coin'}}, ball: {id: 'ball', art: {look: 'ball'}},
}
export const heldOut = (p: Prop): Said => HELD[p]

/** a voice that is only a sound has nothing in its hands */
const MUTE = new Set(['chant', 'shout', 'radio'])
/**
 * What each beat of a line shows. A written beat has its own words (and its own `prop`, which wins); a line split by the
 * screen's language is matched by where in the English the thing is named. Once a line for each thing.
 */
export function thingsOfBeats(lineKey: string, beats: readonly Beat[]): (Said | null)[] {
  const out: (Said | null)[] = beats.map(b => (b.prop ? heldOut(b.prop) : b.key && !MUTE.has(b.as ?? 'talk') ? thingSaid(enLine(b.key)) : null))
  if (beats.length && beats.every(b => !b.key)) {
    const en = enLine(lineKey), all = en ? beatsOf('x', en) : []
    all.forEach((q, i) => { const said = thingSaid(q.text); if (!said) return
      const at = all.length === beats.length ? i : Math.round(i / Math.max(1, all.length - 1) * (beats.length - 1))
      if (!out[at] && !MUTE.has(beats[at]!.as ?? 'talk')) out[at] = said })
  }
  const seen = new Set<string>()
  return out.map(x => { if (!x || seen.has(x.id)) return null; seen.add(x.id); return x })
}
