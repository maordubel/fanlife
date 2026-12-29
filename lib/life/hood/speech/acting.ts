/**
 * LIFE · the hood — A LINE IS ACTED (rule life-a-line-is-acted). Owner, 27.12.2026: "the picture does not connect to the text."
 * Two and a half thousand lines were said with one warm face and still hands. Here a line that has no staging of its own is read the way
 * an actor reads it: breath by breath, what face it asks for, what the hands do, and what it does to the one who hears it. It is read from
 * the English line, so it is the same act in every language. A line that is staged (staged.ts), or has its own row in talk.ts, keeps it. Pure.
 */
import type {TalkGesture, TalkMood} from '../talk'
import {splitLine, unquote} from './speech'

export type Acted = {mood: TalkMood; gesture: TalkGesture | null; you: TalkMood}

/** what a breath feels like: the first that fits */
const MOODS: readonly (readonly [RegExp, TalkMood])[] = [
  [/\b(ha|haha)\b|\bjok(e|ing)|laugh|funny|\b(smells?|goat|daft|idiot|clown)\b|don’t tell your mother|yellow lid/i, 'laugh'],
  [/\b(hospital|ill|sick|died|dead|dying|funeral|grave|cr(y|ied|ies|ying)|tears|afraid|scared|frighten|lost|losing|lose|hurts?|bleed|broken?|broke|gone|closed|shut|closing|empty|alone|never saw|never came|missing|miss(ed)?|police|trouble|careful|debt|owes?|rent|sold|leaving|left us|too late|sorry|wrong|worse|worst|bad|tired|dark|finished|over my head|torn|cold|fight|raid)\b|didn’t (come|sleep|call)|can’t (go|come|pay|sleep|afford)|won’t (come|be there)|not coming|no more/i, 'worried'],
  [/\b(proud|well done|you did|never forget|one of us|ours|yours( now)?|your place|first (time|away|one)|stayed|earned|champions?|promised|remember(ed|s)?|your (father|dad|son|grandfather)|together|brave)\b/i, 'proud'],
  [/^(what|really|you\?|no way|look|wait|listen|hear that|who)\b.*[!?…]?$|!$/i, 'surprised'],
  [/\b(good|fine|great|nice|love(ly|s|d)?|sweet|happy|lucky|best|perfect|beautiful|thank|thanks|welcome|coffee|tea|cake|soup|sing|song|deal|ready|saturday|warm)\b/i, 'smile'],
]
/** what the hands do with it: the first that fits */
const HANDS: readonly (readonly [RegExp, TalkGesture])[] = [
  [/\b(ha|haha)\b|laugh/i, 'laugh'],
  [/\b(goal|champions|we won|sing( it)?|louder|shout)\b/i, 'cheer'],
  [/\b(well done|perfect|deal|good (boy|lad|man)|that’s it|job done|you’ll do)\b/i, 'thumb'],
  [/\b(over there|up there|down there|back there|there|this way|that way|that one|over the|across|round the|behind|next door|look|see (that|them|him|her|it)|the (corner|gate|gates|wall|door|yard|pitch|ground|kiosk|hall|stand|window|bridge|box|desk|café|square|station|shelf|board|tunnel|van|coach|bus|drawer|roof|street)|go|run|hurry|quick(ly)?|follow|outside|upstairs|downstairs)\b/i, 'point'],
  [/don’t know|who knows|no idea|nobody (knows|told|asked)|whatever|maybe|perhaps|suppose|doesn’t matter|never mind|what can|depends|can’t say|either way|same thing|not sure|not (my|your) (business|fault)/i, 'shrug'],
  [/^(come here|come in|hey|bye|good night|see you|over here|goodbye|welcome)/i, 'wave'],
  [/^(yes|yeah|good|fine|all right|right|exactly|okay|true|agreed|done|settled|of course|i know|then it’s)\b|\b(promise|swear|i counted|that’s the rule|i’ll be there)\b/i, 'nod'],
  [/\?$|\b(everybody|everyone|all of (us|you|them)|the whole|nobody|nothing|how (much|many)|two|three|four|five|six|ten|twenty|hundred|every|so)\b/i, 'open'],
]
/** a hand on his shoulder is Dad's, and Mum's: for what is said between the two of them */
const NEAR = /\b(listen|remember|son|with me|together|don’t (be|cry|worry)|i’m here|it’s all right|you and me|the two of us|proud|both of us|stay|yours)\b/i
/** a line that names no feeling is said as people on that street say things: friendly, amused, or with a straight face. Always the same way */
const PLAIN: readonly TalkMood[] = ['warm', 'smile', 'warm', 'neutral']
const seed = (s: string): number => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h }
/** hands that never moved: a question opens them, a short word is nodded, the rest by the line */
const closing = (s: string, mood: TalkMood, n: number): TalkGesture => mood === 'worried' ? (n % 2 ? 'shrug' : 'open') : /\?$/.test(s) ? 'open' : s.split(' ').length <= 3 ? 'nod' : (['open', 'nod', 'open', 'shrug'] as const)[n % 4]!
/** what it does to the one who hears it */
const HEARD: Readonly<Record<TalkMood, TalkMood>> = {neutral: 'neutral', warm: 'warm', smile: 'smile', laugh: 'smile', worried: 'worried', proud: 'proud', surprised: 'surprised'}

const kept = new Map<string, readonly Acted[]>()
/** a line, breath by breath, as somebody who means it says it. His hands rest between two gestures, and never make the same one twice running */
export function acting(line: string, who: string): readonly Acted[] {
  const id = `${who}|${line}`, was = kept.get(id); if (was) return was
  const out: Acted[] = []; let last: TalkGesture | null = null, run = 0, mood: TalkMood = PLAIN[seed(line) % PLAIN.length]!
  const breaths = splitLine(unquote(line))
  for (const s of breaths) {
    const own = MOODS.find(([re]) => re.test(s))?.[1]
    // (a feeling lasts into the next breath: nobody goes from tears to a smile on a full stop)
    mood = own ?? (mood === 'surprised' || mood === 'laugh' ? 'smile' : mood)
    let g: TalkGesture | null = (who === 'dad' || who === 'mum') && last !== 'shoulder' && NEAR.test(s) ? 'shoulder' : HANDS.find(([re]) => re.test(s))?.[1] ?? null
    // (bad news is not waved about, and a cheer needs something to cheer)
    if (mood === 'worried' && (g === 'thumb' || g === 'cheer' || g === 'laugh' || g === 'wave')) g = 'shrug'
    if (g === last || run >= 2) g = null
    run = g ? run + 1 : 0; last = g ?? last
    out.push({mood, gesture: g, you: HEARD[mood]})
  }
  // (hands that never moved in a whole line move once, on the breath it closes on)
  if (out.length && out.every(a => !a.gesture)) out[out.length - 1] = {...out[out.length - 1]!, gesture: closing(breaths.at(-1)!, mood, seed(line) >>> 3)}
  if (kept.size > 400) kept.clear()
  kept.set(id, out); return out
}
/** the breath being said, of a line that may be cut into a few more or fewer in another language */
export const actedAt = (line: string, who: string, ix: number): Acted | null => { const a = acting(line, who); return a[Math.min(ix, a.length - 1)] ?? null }
