/**
 * LIFE · the hood — A LINE THAT IS TOLD AND SAID BY TURNS (rule life-speech). A turn's own line may hold what somebody says and
 * what happens round it: what stands in quotes is his, in his bubble, and the rest is the teller's. Pure.
 */
import {beatsOf, wordsOf, type Beat} from './speech/speech'

const QUOTE = /[“«„"]([^”»"]*)[”»"]/g
/** “he says”: read out by nobody, the bubble says whose it is. Any other short piece is part of the story and stays */
const SAYS = /(?:^|\s)(?:says?|said|asks?|asked|shouts?|adds?|whispers?|answers?|tells you|אומר|אומרת|אומרים|שואל|שואלת|צועק|צועקת|לוחש|לוחשת|מוסיף|מוסיפה|עונה|λέει|λέτε|λένε|ρωτάει|ρωτά|φωνάζει|ψιθυρίζει|απαντά|απαντάει|προσθέτει)(?=$|[\s,.;:!?])/i
/** a name and a colon before what is said: it is his, not the one's he stands with */
const DAD = /^(?:dad|אבא|ο μπαμπάς)\s*:$/i
/** the breaths of a line, each with whose it is; a bare “he says” between two quotes is not read out */
export function saysOf(text: string, who: string): Beat[] {
  const out: Beat[] = []; let at = 0, his = who
  const tell = (s: string) => { const t = s.replace(/^[\s,.;:–—-]+/, '').trim(); if (DAD.test(t)) { his = 'dad'; return } if (t && !(wordsOf(t) <= 3 && at > 0 && SAYS.test(t)) && /[\p{L}\p{N}]/u.test(t)) out.push(...beatsOf('n', t)) }
  for (const m of text.matchAll(QUOTE)) {
    // (a word in quotes inside what is told, the voice that says “chairman”, is not a line of anybody's)
    const said = m[1]!, after = text.slice(m.index! + m[0].length)
    if (wordsOf(said) <= 3 && !/[.?!…,;\u037e]$/.test(said.trim()) && !(/^\s*,/.test(after) && SAYS.test(after.split(/[.?!]/)[0]!)) && text.trim() !== m[0]) continue
    tell(text.slice(at, m.index)); out.push(...beatsOf(his, said)); his = who; at = m.index! + m[0].length }
  tell(text.slice(at)); return out.length ? out : beatsOf('n', text)
}
