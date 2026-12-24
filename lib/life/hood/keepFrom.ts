/**
 * LIFE · the hood — where a kept thing came from, when it was not a mission's (pure). The Box's shelf knew only the missions'
 * keeps, so what somebody gave him in a conversation was in the bag and never on the shelf. The conversation's own closing
 * note says how it came; a thing nobody's note explains stands there with its name alone, never with a made-up age or line.
 */
import {DRAMAS, choiceKey, dramaFlag} from './story/drama'

/** the note of the answer that gave it, as he answered (`dr:<id>` holds the choice; `!short` is the version he could afford) */
export function noteOfKeep(flags: Readonly<Record<string, unknown>>, keep: string): string | null {
  for (const d of DRAMAS) {
    const v = flags[dramaFlag(d.id)]
    if (typeof v !== 'string') continue
    const short = v.endsWith('!short'), c = d.choices.find(x => x.id === v.replace(/!short$/, '')), fx = (short ? c?.short?.fx : c?.fx) ?? []
    if (c && fx.some(e => 'keep' in e && e.keep === keep)) return (!short && c.noteKey) || `${choiceKey(d.id, c.id, short)}.note`
  }
  return null
}
/** what came to him since the last look, that no card is about to show: a mission's keep has its aftermath card */
export const cameBy = (was: readonly string[], now: readonly string[], carded: (keep: string) => boolean): string[] => {
  const got = now.filter(k => !was.includes(k))
  // a whole life loaded at once is not a present
  return got.length > 3 ? [] : got.filter(k => !carded(k))
}
