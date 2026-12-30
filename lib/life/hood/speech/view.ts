/**
 * LIFE · the hood — what the picture does with a beat (rule life-speech): whose lips move, whose hands, what the lens holds, and the one
 * knock of a cry. The scene stays the script's: the lens keeps the person he is talking to. Pure.
 */
import {directed, type Feel, type TalkGesture, type TalkMood, type TalkNode} from '../talk'
import {actedAt} from './acting'
import type {Act, Beat} from './speech'
import {stagedBeats} from './staged'
import {handedOn, HANDOVERS, type Handover} from './handover'

type Said = {who: string; beat: Beat; ix: number; staged: boolean; act?: Act; hit?: boolean; /** the answer he gave, while it is being given */ answer?: string}
const ALIAS: Readonly<Record<string, string>> = {kobi: 'dad', ofir: 'mate', pogi: 'hero', shopkeeper: 'kiosk'}
/** what he does with his own hands as he says it */
const HANDS: Readonly<Partial<Record<Act, TalkGesture>>> = {nod: 'nod', give: 'give', clap: 'cheer'}

export type TalkPicture = {who: string; key: string; mood?: TalkMood; gesture: TalkGesture | null; you?: TalkMood; shot?: 'two' | 'close'; beat: 'scarf' | null; speak: number; mine: number; hands: TalkGesture | null; punch: string | null; /** whose face the line asks for */ want: Face | null; /** which beat this is, for the cutting rule */ at: string; /** the line that hits: whoever hears it moves */ hit: string | null; /** a thing that passes from hand to hand on this beat (handover.ts), and which beat that is */ pass: (Handover & {at: string}) | null}
export type Face = 'hero' | 'other'
export function talkView(script: string, n: TalkNode, feel: Feel, said: Said | null, lips: boolean, /** the line in English: how it is acted is read from it (acting.ts) */ en?: string): TalkPicture {
  const who = said ? ALIAS[said.who] ?? said.who : ALIAS[n.speaker ?? n.who] ?? n.speaker ?? n.who, his = who === n.who, b = said?.staged ? said.beat : null
  const read = !b && en && his && !directed(n) ? actedAt(en, who, said?.ix ?? 0) : null
  const key = `${script}:${n.id}:${n.line}`, hand = said ? handedOn({line: n.line, beat: said.beat, answer: said.answer}) : null
  return {who: n.who, key, mood: (his ? b?.mood : undefined) ?? read?.mood ?? feel.mood, gesture: b ? (his ? b.gesture ?? null : null) : read ? read.gesture : feel.gesture ?? null,
    you: b && who === 'hero' && b.mood ? b.mood : read?.you ?? feel.you, shot: b ? b.shot ?? 'two' : feel.shot, beat: feel.beat ?? null,
    speak: lips && his ? 1 : 0, mine: lips && who === 'hero' ? 1 : 0,
    hands: said?.act ? HANDS[said.act] ?? null : b && who === 'hero' ? b.gesture ?? null : null, punch: said && said.beat.as === 'shout' ? `${key}:${said.ix}` : null,
    want: b?.shot ? (b.shot === 'close' ? 'hero' : 'other') : who === 'hero' ? 'hero' : who === n.who || who === (ALIAS[n.who] ?? n.who) ? 'other' : null, at: `${key}:${said?.ix ?? 0}`, hit: said?.hit ? `${key}:${said.ix}` : null,
    // (a whole line's own row, and an answer's, is one act however many beats it is said in)
    pass: hand && said ? {...hand, at: `${key}:${said.answer ?? (said.staged ? said.ix : 'line')}`} : null}
}

/** a turn is told by nobody, but when the one who has a line in it stands beside him, they are in the picture as they say it */
export const besideHim = (n: Pick<TalkNode, 'who' | 'line'>, me: {x: number; z: number}, people: readonly {id: string; x: number; z: number; gone?: boolean}[] | undefined, /** the line is told of him (play.ts → ASKED_BY_HIM) */ his = false): boolean => {
  const p = people?.find(q => q.id === n.who); return !!p && !p.gone && Math.hypot(p.x - me.x, p.z - me.z) < 3.2 && (his || !!stagedBeats(n.line)?.some(b => (ALIAS[b.who] ?? b.who) === n.who || b.who === 'them') || !!HANDOVERS[n.line])
}

/** the cutting rule: the lens goes to the face a beat asks for, and then holds it for two beats at least, so an exchange of short lines
 *  is not a ping-pong of cuts. A voice from outside the pair moves nothing. */
export type Lens = {on: Face; at: string; held: number}
export function cutTo(was: Lens | null, at: string, want: Face | null): Lens {
  if (!was) return {on: want ?? 'other', at, held: 1}
  if (was.at === at) return was
  return want && want !== was.on && was.held >= 2 ? {on: want, at, held: 1} : {on: was.on, at, held: was.held + 1}
}
/** how much of the picture's height one person is given: head to waist, room over his head for the bubble (metres) */
export const MEDIUM = {adult: 1.4, child: 1.12, /** a wide screen has room for the two of them */ wide: 1.3, /** the lens stands behind the one who listens, and to his side: further round a grown man, whose arms move */ back: {child: 1.1, adult: 0.8}, side: {child: 0.55, adult: 1.2}} as const

/** the few he talks to who are not of his own side: a friend from the other club, a guest's host, a man at a gate, a voice in a queue */
const NOT_OURS: ReadonlySet<string> = new Set(['yonatan', 'fan-azoulay', 'fan-erez-haifa', 'shlomi-tattoo', 'usher', 'vendor', 'teacher', 'crowd', 'radio', 'n'])
/** is he of the hero's own side: his bubble wears the club's edge */
export const ourSide = (who: string): boolean => !NOT_OURS.has(ALIAS[who] ?? who) && !who.startsWith('player:')
