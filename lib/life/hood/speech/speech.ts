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
  /** a person of the street or the cast book, `hero`, `n` (the teller), `crowd` (a voice with no face), or `them`: whoever the script gives the line to */ who: string
  /** the words key, or `text` when the line was split from one that is not rewritten yet */ key?: string; text?: string
  as?: Voice; mood?: TalkMood; gesture?: TalkGesture
  /** `close` cuts to the hero's own face; `two` is the face that speaks */ shot?: 'two' | 'close'
  /** it starts while the one before it is still being said */ over?: true
  /** it is cut off by the next one */ cut?: true
  /** a thing held out with the line, drawn beside it instead of described */ prop?: Prop
  /** how big a chant has grown */ loud?: 1 | 2 | 3
  /** an act with nothing said over it (a thing passing from hand to hand, him reading it): how long the talk stands still, ms */ still?: number
}
export type Prop = 'ticket' | 'scarf' | 'radio' | 'coin' | 'ball'
/** an answer that is something he does, not something he says */
export type Act = 'nod' | 'silent' | 'give' | 'clap' | 'walk'

export const SPEECH = {/** words in one bubble */ words: 8, /** and characters: two short lines at 390 px */ chars: 46, /** words of an answer */ answer: 6, /** a held finger */ fast: 3.2, holdMs: 260,
  /** a thing goes from hand to hand, and a scarf is laid round a neck */ gives: 2600, lays: 3200,
  base: 420, /** a breath held at “…” inside a line: what comes after it lands late */ held: 420, perWord: 225, full: 170, min: 820, max: 2900, /** the next voice comes in at this part of the line it talks over */ over: 0.5, /** a line that is cut off */ cut: 0.72, /** the lips move for this part of the beat */ lips: 0.74, /** a group of words lands after the one before */ groupMs: 95, group: 3} as const

const HARD = /\*([^*]+)\*/g
export const plain = (s: string): string => s.replace(HARD, '$1')
/** the quote marks a printed line wears: a bubble is the quote mark */
export const unquote = (s: string): string => s.replace(/[“”"«»]/g, '').replace(/^[‘’']|[‘’']$/g, '').trim()
export const wordsOf = (s: string): number => plain(s).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length
export const fits = (s: string): boolean => wordsOf(s) <= SPEECH.words && plain(s).length <= SPEECH.chars

/** little words nobody stops on: a break never comes after one (an article, a preposition, a conjunction, “your”, “is”) */
const LEANS = new Set(('a an the of in on at to by for with from into onto over under between behind before after without against through and or but nor so if as than that who which when while because until where what how my your his her its our their this these those every some any no not is are was were be been have has had do does did will would can could should may might must i you he she it we they '
  + 'את של על אל עם בלי בין לפני אחרי מול ליד תחת מעל כמו כי אם או אבל גם רק לא אין יש זה זאת הוא היא אני אתה הם מה מי איך כל עד כבר הכי יותר '
  + 'ο η το οι τα του της των τον την τους τις ένας μια ένα σε στο στη στον στην στα στις στους με από για χωρίς πριν μετά και ή αλλά ότι που πως αν να θα δεν μην είναι ήταν μου σου μας σας όπως σαν κάθε').split(' '))
/** words that open a new breath: a break may come before one */
const OPENS = new Set('and but or so because when while if until before after where who that which with without from into in on at to for like between behind than as כי אבל או אם כש עד עם בלי לפני אחרי בין ליד מול כמו על και αλλά ή γιατί όταν αν που να με χωρίς από σε στο στη στον στην πριν μετά για σαν'.split(' '))
/** a line not rewritten yet may run a word over sooner than leave its tail in a bubble of its own; still two short lines on a phone */
export const snug = (s: string): boolean => fits(s) || (wordsOf(s) <= SPEECH.words + 1 && plain(s).length <= 54)
const CLOSERS = /^(?:it|you|they|this|that|these|those|is|was|not|can|do|did|does|all|any|some|how|what|אותי|אתה|אני|זה|לא|יש|אין|יותר|כבר|הוא|היא|הם|אותך)$/
const bare = (w: string): string => w.toLowerCase().replace(/[^\p{L}\p{N}’']/gu, '')
/** a long line as beats: by its sentences, then its commas and dashes, then where a person would breathe; no word lost. A line with no
 *  such place is said whole, a word or two over the limit, sooner than broken on a preposition (the audit lists it for its rewrite) */
export function splitLine(text: string): string[] {
  const t = text.trim(); if (!t) return []
  const out: string[] = []
  const cut = (s: string): string[] => {
    if (snug(s)) return [s]
    const mid = s.length / 2
    let at = -1, best = Infinity
    for (const m of s.matchAll(/\s+(?:[–—-]\s+)?/g)) {
      const i = m.index! + m[0].length, left = s.slice(0, m.index!), was = left.split(/\s+/).pop()!, now = s.slice(i).split(/\s+/)[0]!
      if (wordsOf(left) < 2 || wordsOf(s.slice(i)) < 2) continue
      const stop = /[,;:]$/.test(was) || m[0].trim() !== '', opens = OPENS.has(bare(now)) || /^(?:וה|ומ|ול|וש|כש|שה|של|ש|ו)[א-ת]{2}/.test(now)
      // (“…be you / who decides”: a name or a “you” may close a breath when a new one opens)
      if (!stop && LEANS.has(bare(was)) && !(opens && CLOSERS.test(bare(was)))) continue
      const c = Math.abs(i - mid) + (stop ? 0 : opens ? mid * 0.35 : mid * 0.95)
      if (c < best) { best = c; at = i }
    }
    if (at < 0) return [s]
    return [...cut(s.slice(0, at).replace(/\s+[–—-]?\s*$/, m => /[–—-]/.test(m) ? m.trimEnd() : '')), ...cut(s.slice(at).trim())]
  }
  // (no lookbehind: an iPhone before 16.4 cannot read a file that holds one)
  for (const s of t.replace(/([.!?…;·])\s+/gu, '$1\u0000').split('\u0000')) for (const p of cut(s)) {
    const last = out[out.length - 1]
    // two very short sentences are one breath ("Count them. Two.")
    if (last && wordsOf(last) + wordsOf(p) <= 5 && fits(`${last} ${p}`)) out[out.length - 1] = `${last} ${p}`; else out.push(p)
  }
  return out
}

/** how a line that is not staged yet is said: the teller's low words, a short cry, or plain talk */
export const voiceOf = (who: string, s: string): Voice => who === 'n' ? 'aside' : /!$/.test(s) && wordsOf(s) <= 5 ? 'shout' : /^(…|\.\.\.|\(|p+sst|sh+h)/i.test(s) ? 'whisper' : 'talk'

/** a plain line of the script as beats */
export const beatsOf = (who: string, text: string): Beat[] => splitLine(unquote(text)).map(s => ({who, text: s, as: voiceOf(who, s)}))

/** how long a beat stays before the next one comes, at speaking pace */
export function paceMs(text: string, b: Pick<Beat, 'as' | 'cut' | 'still' | 'gesture' | 'prop'>): number {
  if (b.still) return b.still
  const n = wordsOf(text), ms = SPEECH.base + n * SPEECH.perWord + (/[.!?…]$/.test(plain(text)) ? SPEECH.full : 0)
  const v = b.as === 'whisper' || b.as === 'thought' ? ms * 1.12 : b.as === 'chant' ? Math.max(1500, ms) : ms
  // what is done with the line is seen through before the next one: a thing handed over, a scarf laid round his neck
  const act = b.gesture === 'give' && b.prop ? SPEECH.gives : b.gesture === 'scarfOn' ? SPEECH.lays : 0
  return Math.max(act, Math.round(Math.max(SPEECH.min, Math.min(SPEECH.max, v)) * (b.cut ? SPEECH.cut : 1)))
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

/** when each group lands, in ms from the bubble's own start: a breath after the one before, a held one after “…” */
export function landsAt(groups: readonly Word[][]): number[] {
  let t = 40
  return groups.map((g, i) => { if (i) { t += SPEECH.groupMs; const was = groups[i - 1]!.at(-1)!.at(-1)!.t; if (/(?:…|\.\.\.)$/.test(was)) t += SPEECH.held } return t })
}
