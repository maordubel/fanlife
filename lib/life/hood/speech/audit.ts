/**
 * LIFE · the hood — every line somebody says, measured (rule life-speech). Pure; for the tool (scripts/life/speech-audit.ts) and the
 * test that keeps the list of lines still to be rewritten from ever growing. Never imported by the game.
 */
import {fits, plain, unquote, wordsOf} from './speech'
import {ANSWERS, STAGED} from './staged'

/** is this words key a line said in a conversation, and which conversation is it of; null for everything else the game prints */
export function talkOf(key: string): {conv: string; answer: boolean} | null {
  let m = /^wk\.(.+?)\|b\d+\|(l\d+|c:.+)$/.exec(key)
  if (m) return /\|e\d+\./.test(key) ? /\.text$/.test(key) ? {conv: `wk.${m[1]}`, answer: false} : null : {conv: `wk.${m[1]}`, answer: m[2]!.startsWith('c:')}
  m = /^dr\.(.+?)\.(l\d+|c\.[^.]+(?:\.short)?(?:\.l\d+)?)$/.exec(key); if (m) return {conv: `dr.${m[1]}`, answer: !/l\d+$/.test(m[2]!)}
  m = /^story\.m\.([^.]+)\.(offer|again|done|c|z|a\.[^.]+|c\.[^.]+)$/.exec(key); if (m) return {conv: `story.${m[1]}`, answer: /^[ac]\./.test(m[2]!)}
  m = /^story\.s\.([^.]+)\.[^.]+$/.exec(key); if (m) return {conv: `story.${m[1]}`, answer: false}
  return null
}
export type Row = {conv: string; key: string; words: number; chars: number; over: boolean; staged: boolean; answer: boolean; text: string}
export function audit(words: Readonly<Record<string, string>>): Row[] {
  return Object.entries(words).flatMap(([key, v]) => { const t = talkOf(key); if (!t) return []
    const s = plain(unquote(v)); return [{conv: t.conv, key, words: wordsOf(s), chars: s.length, over: !fits(s), staged: t.answer ? !!ANSWERS[key] : !!STAGED[key], answer: t.answer, text: v}] })
}
/** the lines still over the limit and not rewritten, by conversation: the list that may only shrink */
export function backlog(words: Readonly<Record<string, string>>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const r of audit(words)) if (r.over && !r.staged) out[r.conv] = (out[r.conv] ?? 0) + 1
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)))
}
