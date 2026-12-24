/**
 * LIFE · the hood — THE SCENES OF THE SCRIPT that play one of the flat games by rules of their own (`registry.ts →
 * registerVariant`), one file each: its rules and its picture. This list is what makes them exist (`acts.ts` loads it),
 * together with the one door the card's own hand comes in by: the finger (or two) and the coach line of a variant.
 */
import './hold-back'
import './room-witness'
import './four-voices'
import './dictation'
import './fog'
import './silence'
import './bus-words'
import './no-name'
import './unpack'
import './shoelace'
import './old-envelope'
import './give-note'
import './give-megaphone'
import './give-keys'
import './give-scarf'
import type {ActCue, Pt} from '../acts'
import {variantOf, type VariantDef} from '../registry'
import {VARIANT_WORDS} from '../variant-words'

/** who is on the glass: the first finger, and the second for a game that is played with two */
export type Fingers = {one?: number; two?: number}
/** a variant reads the finger as it is: no picking up by a tap, no magnets; what the phone takes away decides nothing */
export function variantTouch(d: VariantDef, s: Parameters<VariantDef['input']>[0], g: Fingers, k: 'down' | 'move' | 'up' | 'cancel', p: Pt, t: number, finger: number): ActCue[] {
  if (k === 'cancel') { if (finger !== g.one && finger !== g.two) return []; g.one = undefined; g.two = undefined; d.cancel(s); return [] }
  if (k === 'down') {
    if (g.one === undefined) { g.one = finger; return d.input(s, {k, p, t}) }
    if (d.two && g.two === undefined) { g.two = finger; return d.input(s, {k, p, t, f: 1}) }
    return []
  }
  const second = finger === g.two; if (!second && finger !== g.one) return []
  if (k === 'up') g[second ? 'two' : 'one'] = undefined
  return d.input(s, {k, p, t, ...(second ? {f: 1 as const} : {})})
}

type Tr = (k: string, vars?: Record<string, string>) => string
/** the coach line of a variant's moment (null: the act plays its own game) */
export function variantCue(state: {act: string}, tr?: Tr): {line: string; hot?: boolean; value?: number} | null {
  const d = variantOf(state); if (!d) return null
  const c = d.cue(state as never), key = `story.act.${d.id}.${d.v}.cue.${c.k}`
  return {line: !c.k ? '' : tr ? tr(key, c.vars) : (VARIANT_WORDS[key] ?? key).replace(/\{(\w+)\}/g, (_, v: string) => c.vars?.[v] ?? ''), hot: c.hot, value: c.value}
}
