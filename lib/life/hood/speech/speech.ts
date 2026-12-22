/**
 * LIFE · the hood — SPEECH (rule life-speech): how a line is said on the glass. Pure.
 *
 * A line is not a paragraph in a panel. It is said in BEATS: at most eight words, two short lines on a phone, landing in
 * spoken groups by the speaker's own head. A beat has a voice (talk, whisper, shout, chant, phone, radio, thought), it may
 * be cut off by the next one, trail away, or be said over the one before it. The key word is marked `*so*` in the words.
 * A beat plays on by itself at speaking pace; a tap goes to the next at once; a held finger runs fast.
 *
 * A conversation that has been rewritten carries its beats (staged.ts). Every other line is split here by its own
 * sentences, so no line in the game is ever a block of text again while it waits for its rewrite.
 */
import type {TalkGesture, TalkMood} from '../talk'

export type Voice = 'talk' | 'whisper' | 'shout' | 'chant' | 'phone' | 'radio' | 'thought' | /** the teller: words low on the picture, nobody's bubble */ 'aside'
export type Beat = {
  /** a person of the street or the cast book, `hero`, `n` (the teller), or `crowd` (a voice with no face) */ who: string
  /** the words key, or `text` when the line was split from one that is not rewritten yet */ key?: string; text?: string
  as?: Voice; mood?: TalkMood; gesture?: TalkGesture
  /** `close` cuts to the hero's own face; `two` is the face that speaks */ shot?: 'two' | 'close'
  /** it starts while the one before it is still being said */ over?: true
  /** it is cut off by the next one */ cut?: true
  /** a thing held out with the line, drawn beside it instead of described */ prop?: Prop
  /** how big a chant has grown */ loud?: 1 | 2 | 3
}
export type Prop = 'ticket' | 'scarf' | 'radio' | 'coin' | 'ball'
/** an answer that is something he does, not something he says */
export type Act = 'nod' | 'silent' | 'give' | 'clap' | 'walk'

export const SPEECH = {/** words in one bubble */ words: 8, /** and characters: two short lines at 390 px */ chars: 46, /** words of an answer */ answer: 6, /** a held finger */ fast: 3.2, holdMs: 260,
  base: 420, perWord: 225, full: 170, min: 820, max: 2900, /** the next voice comes in at this part of the line it talks over */ over: 0.5, /** a line that is cut off */ cut: 0.72, /** the lips move for this part of the beat */ lips: 0.74, /** a group of words lands after the one before */ groupMs: 95, group: 3} as const

const HARD = /\*([^*]+)\*/g
export const plain = (s: string): string => s.replace(HARD, '$1')
/** the quote marks a printed line wears: a bubble is the quote mark */
export const unquote = (s: string): string => s.replace(/[“”"«»]/g, '').replace(/^[‘’']|[‘’']$/g, '').trim()
export const wordsOf = (s: string): number => plain(s).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length
export const fits = (s: string): boolean => wordsOf(s) <= SPEECH.words && plain(s).length <= SPEECH.chars

/** a long line as beats: by its sentences, then its commas and dashes, then its middle; never over the limit, no word lost */
export function splitLine(text: string): string[] {
  const t = text.trim(); if (!t) return []
  const out: string[] = []
  const cut = (s: string): string[] => {
    if (fits(s)) return [s]
    const mid = s.length / 2
    let at = -1, best = Infinity
    const seek = (re: RegExp, cost: number) => { for (const m of s.matchAll(re)) { const i = m.index! + m[0].length; if (i < 3 || i > s.length - 3) continue; const c = Math.abs(i - mid) + cost; if (c < best) { best = c; at = i } } }
    seek(/[,;:]\s+|\s[–—-]\s+/g, 0); if (at < 0 || best > mid * 0.7) seek(/\s+/g, mid * 0.35)
    if (at < 0) return [s]
    return [...cut(s.slice(0, at).trim()), ...cut(s.slice(at).trim())]
  }
  for (const s of t.split(/(?<=[.!?…;·])\s+/u)) for (const p of cut(s)) {
    const last = out[out.length - 1]
    // two very short sentences are one breath ("Count them. Two.")
    if (last && wordsOf(last) + wordsOf(p) <= 5 && fits(`${last} ${p}`)) out[out.length - 1] = `${last} ${p}`; else out.push(p)
  }
  return out
}

/** how a line that is not staged yet is said: the teller's low words, a short cry, or plain talk */
export const voiceOf = (who: string, s: string): Voice => who === 'n' ? 'aside' : /!$/.test(s) && wordsOf(s) <= 5 ? 'shout' : 'talk'

/** a plain line of the script as beats */
export const beatsOf = (who: string, text: string): Beat[] => splitLine(unquote(text)).map(s => ({who, text: s, as: voiceOf(who, s)}))

/** how long a beat stays before the next one comes, at speaking pace */
export function paceMs(text: string, b: Pick<Beat, 'as' | 'cut'>): number {
  const n = wordsOf(text), ms = SPEECH.base + n * SPEECH.perWord + (/[.!?…]$/.test(plain(text)) ? SPEECH.full : 0)
  const v = b.as === 'whisper' || b.as === 'thought' ? ms * 1.12 : b.as === 'chant' ? Math.max(1500, ms) : ms
  return Math.round(Math.max(SPEECH.min, Math.min(SPEECH.max, v)) * (b.cut ? SPEECH.cut : 1))
}
/** when the next beat comes in, counted from this one's start */
export const nextIn = (text: string, b: Beat, next: Beat | undefined): number => Math.round(paceMs(text, b) * (next?.over ? SPEECH.over : 1))
/** a whole run of beats, start to end (the before / after measure, and the test's) */
export const runMs = (bs: readonly Beat[], say: (b: Beat) => string): number => bs.reduce((a, b, i) => a + nextIn(say(b), b, bs[i + 1]), 0)

/** which beats are on the glass while beat `i` is said: itself, the one it talks over, and a chant until another one takes its place */
export function onGlass(bs: readonly Beat[], i: number): number[] {
  const out = new Set<number>()
  for (let k = Math.min(i, bs.length - 1); k >= 0; k--) if (bs[k]!.as === 'chant') { out.add(k); break }
  if (bs[i]?.over && i > 0) out.add(i - 1)
  if (bs[i]) out.add(i)
  return [...out].sort((a, b) => a - b)
}

/** a word as it is printed (its hard part may be glued to a soft one: “ב*כיס*”), and the groups the words are spoken in */
export type Word = {t: string; hard: boolean}[]
export function groupsOf(text: string): Word[][] {
  const words: Word[] = [[]]
  let hard = false
  for (const part of text.split('*')) {
    part.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) { if (words[words.length - 1]!.length) words.push([]) } else words[words.length - 1]!.push({t, hard}) })
    hard = !hard
  }
  const out: Word[][] = []
  let g: Word[] = []
  const shut = () => { if (g.length) out.push(g); g = [] }
  for (const w of words.filter(x => x.length)) {
    // the key word lands on a beat of its own; a stop closes the group
    if (w.some(p => p.hard) && g.length && !g[g.length - 1]!.some(p => p.hard)) shut()
    g.push(w); if (g.length >= SPEECH.group || /[,.!?…:;—]$/.test(w[w.length - 1]!.t)) shut()
  }
  shut()
  return out
}
