/**
 * LIFE · the hood — what the picture does with a beat (rule life-speech): whose lips move, whose hands, what the lens holds, and the one
 * knock of a cry. The scene stays the script's: the lens keeps the person he is talking to. Pure.
 */
import type {Feel, TalkGesture, TalkMood, TalkNode} from '../talk'
import type {Act, Beat} from './speech'

type Said = {who: string; beat: Beat; ix: number; staged: boolean; act?: Act}
const ALIAS: Readonly<Record<string, string>> = {kobi: 'dad', ofir: 'mate', pogi: 'hero', shopkeeper: 'kiosk'}
/** what he does with his own hands as he says it */
const HANDS: Readonly<Partial<Record<Act, TalkGesture>>> = {nod: 'nod', give: 'give', clap: 'cheer'}

export type TalkPicture = {who: string; key: string; mood?: TalkMood; gesture: TalkGesture | null; you?: TalkMood; shot?: 'two' | 'close'; beat: 'scarf' | null; speak: number; mine: number; hands: TalkGesture | null; punch: string | null}
export function talkView(script: string, n: TalkNode, feel: Feel, said: Said | null, lips: boolean): TalkPicture {
  const who = said ? ALIAS[said.who] ?? said.who : ALIAS[n.speaker ?? n.who] ?? n.speaker ?? n.who, his = who === n.who, b = said?.staged ? said.beat : null
  const key = `${script}:${n.id}:${n.line}`
  return {who: n.who, key, mood: (his ? b?.mood : undefined) ?? feel.mood, gesture: b ? (his ? b.gesture ?? null : null) : feel.gesture ?? null,
    you: b && who === 'hero' && b.mood ? b.mood : feel.you, shot: b ? b.shot ?? 'two' : feel.shot, beat: feel.beat ?? null,
    speak: lips && his ? 1 : 0, mine: lips && who === 'hero' ? 1 : 0,
    hands: said?.act ? HANDS[said.act] ?? null : b && who === 'hero' ? b.gesture ?? null : null, punch: said && said.beat.as === 'shout' ? `${key}:${said.ix}` : null}
}

/** the few he talks to who are not of his own side: a friend from the other club, a guest's host, a man at a gate, a voice in a queue */
const NOT_OURS: ReadonlySet<string> = new Set(['yonatan', 'fan-azoulay', 'fan-erez-haifa', 'shlomi-tattoo', 'usher', 'vendor', 'teacher', 'crowd', 'radio', 'n'])
/** is he of the hero's own side: his bubble wears the club's edge */
export const ourSide = (who: string): boolean => !NOT_OURS.has(ALIAS[who] ?? who) && !who.startsWith('player:')
