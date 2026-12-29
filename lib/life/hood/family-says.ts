/**
 * LIFE · the hood — A LINE THAT IS TOLD AND SAID BY TURNS (rule life-speech). A turn's own line may hold what somebody says and
 * what happens round it: what stands in quotes is his, in his bubble, and the rest is the teller's. Pure.
 */
import {beatsOf, wordsOf, type Beat} from './speech/speech'

const QUOTE = /[“«„"]([^”»"]*)[”»"]/g
/** the breaths of a line, each with whose it is; a bare “he says” between two quotes is not read out */
export function saysOf(text: string, who: string): Beat[] {
  const out: Beat[] = []; let at = 0
  const tell = (s: string) => { const t = s.replace(/^[\s,.;:–—-]+/, '').trim(); if (t && (out.length === 0 && !/[“«„"]/.test(text) || wordsOf(t) > 3)) out.push(...beatsOf('n', t)) }
  for (const m of text.matchAll(QUOTE)) { tell(text.slice(at, m.index)); out.push(...beatsOf(who, m[1]!)); at = m.index! + m[0].length }
  tell(text.slice(at)); return out.length ? out : beatsOf('n', text)
}
