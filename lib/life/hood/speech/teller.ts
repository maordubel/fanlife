/**
 * LIFE · the hood — when the teller speaks (rule life-speech). Pure.
 *
 * A conversation is people. What a face, a pair of hands or a room says is in the picture, so the teller does not say it over them: a line
 * that describes what somebody is seen doing is left out, a line that sets a room is said only in that room, and of what is left (what
 * cannot be seen: a sound, an hour, a thing that changed hands, what was not said) one line a scene is kept.
 * A scene nobody speaks in is the teller's own, and stays whole until it is rewritten.
 */
export type TLine = readonly [string, string]

/** where a line sets its scene: a room of the flat, a place of the hood, or `nowhere`, nowhere the picture can be */
const PLACES: readonly (readonly [RegExp, string])[] = [
  [/\bkitchen\b|\bfridge\b|\bthe sink\b|\bstove\b|peeling something/i, 'kitchen'],
  [/\barmchair\b|\bsofa\b|\bliving room\b|\bashtray\b|\bthe screen\b/i, 'living'],
  [/\bon the bed\b|\bpillow\b|\bbedroom\b/i, 'room'],
  [/\bhallway\b|\bkey in the door\b|\blaundry basket\b/i, 'hall'],
  [/\bclassroom\b|\bchalk\b|\bsecond period\b/i, 'school'],
  [/\bturnstile\b|\bterrace\b|\bin the stand\b|\bthe stand (?:jumps|empties|calls)|\bunder the stand\b|\bGate (?:7|5|seven|five)\b|\bthe railing\b/i, 'ground'],
  [/\bon the bus\b|\bthe bus (?:is|heads|back|doors|left)\b|\bthe platform\b|\bairport\b|\bhospital\b|\bon the train\b/i, 'nowhere'],
]
/** the place a line needs to be in the picture: undefined when it needs none */
export function sceneOf(text: string): string | undefined { for (const [re, at] of PLACES) if (re.test(text)) return at; return undefined }

/** it opens on somebody and what he is seen doing (“He folds the paper”, “Efi's holding a ball”) */
const BODY = /^(?:(?:he|she|they|you|dad|mum|both of (?:you|them)|a (?:big )?(?:man|woman|lad))\b|(?!On |In |At |The |And |But |From |Then |Now |Outside |Behind |Someone |Nobody |Nothing |Silence|Half |Quarter )[A-Z][a-z]+(?:'s|’s)? (?!is it|was it)[a-z]+)/i
/** except what changes hands, what is written, and what somebody says: that is news */
const NEWS = /[“"]|\bhands? you\b|\bgives? you\b|\bputs? .* (?:in|into) your (?:palm|hand|pocket)\b|\btook it\b|\bfor you\b|\bis called\b/i
const bodily = (t: string): boolean => /^(?:he|she|they|you|dad|mum|both|a)\b/i.test(t) || (BODY.test(t) && /^[A-Z][a-z]+(?:'s|’s)? (?:is |was )?(?:[a-z]+(?:s|ed|ing)|got|put|stood|sat|took|came|went)\b/.test(t))
export const seen = (text: string): boolean => bodily(text) && !NEWS.test(text)

/** the lines of one branch as they are said where he is now (`here`: the flat's room, a place's id, or null in the street) */
export function tellerSays<T extends TLine>(lines: readonly T[], say: (key: string) => string, here: string | null): readonly T[] {
  if (!lines.some(([w]) => w !== 'n')) return lines
  let told = 0
  return lines.filter(([w, k]) => {
    if (w !== 'n') return true
    const t = say(k), at = sceneOf(t)
    // (somebody's words are part of the talk, not the teller's; that a branch is fiction is always said)
    if (/^[“"]/.test(t) || /\bfictional\b|documented history/i.test(t)) return true
    if (seen(t) || (at !== undefined && at !== here)) return false
    return told++ < 1
  })
}
