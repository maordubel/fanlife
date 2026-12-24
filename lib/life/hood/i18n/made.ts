/**
 * LIFE · the hood — LINES MADE WHILE HE PLAYS. A great night and a meeting with a player are written once and filled from
 * the archive (the opponent, the day, the scorers), so they have no key of their own in the word tables. The line itself
 * is the key: `mk.<the English line with its holes>` in `made.<lang>.json`, and a line nobody has said yet in his language
 * stays English. The holes are filled after the translation, so a name sits where his own language puts it.
 */
import {tr} from '../lang'

export const made = (line: string, holes: Readonly<Record<string, string>> = {}): string => (tr(`mk.${line}`) ?? line).replace(/\{(\w+)\}/g, (whole, k: string) => holes[k] ?? whole)
/** a name as his own archive writes it, else as it was recorded */
export const nameOf = (name: string): string => tr(`arc.${name}`) ?? name
