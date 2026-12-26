/**
 * LIFE · the hood — THE CALL (owner, 23.12.2026; rule life-the-story-calls): a game is never started by a place, a button
 * on the glass or the player's whim. The story brings him to the moment, somebody in it asks, and he answers yes or no.
 * Both answers are the story: yes plays it, no lets it happen without him, and the life keeps which of the two he was.
 *
 *  · who asks remembers: after a "no" he says so the next time; after three he does not ask, he has somebody else;
 *  · what he did with his own hands on the end is his standing there (`stand:n`), and only standing brings the megaphone
 *    (story/drama/megaphone.ts). Nobody leads the end because he walked into it.
 *
 * Pure. Words in `call-words.ts`.
 */
import type {TalkChoice, TalkNode, TalkScript} from '../talk'
import type {PersonId} from '../types'
import type {ActId} from './script/types'
import type {Effect, StoryState} from './types'
import {familyOf} from '../cinema/families'
import {OWN_CALL, OWN_TWICE} from './call-words'

type S = Pick<StoryState, 'flags' | 'age'>
const num = (v: unknown): number => Number(v ?? 0) || 0

/** what is being asked of him, in the words of the moment */
export const CALL_GROUPS = ['song', 'cloth', 'ball', 'bus', 'load', 'run', 'find', 'hands', 'record', 'lead', 'raid'] as const
export type CallGroup = (typeof CALL_GROUPS)[number]
const GROUP: Readonly<Partial<Record<string, CallGroup>>> = {
  'terrace-echo': 'song', 'encore-beat': 'song', 'drum-tempo': 'song', 'three-yeses': 'hands', 'banner-crew': 'cloth', 'tifo-mosaic': 'cloth', 'mosaic-raise': 'cloth', 'cloth-roll': 'cloth', 'capo-lead': 'song',
  'street-football': 'ball', 'first-touch': 'ball', 'penalty-wall': 'ball', 'tile-flick': 'ball', 'dust-trials': 'ball', 'last-bus': 'bus', 'platform-run': 'bus', 'four-journeys': 'bus',
  'storeroom-raid': 'raid', 'shirt-rescue': 'load', 'crate-shift': 'load',
}
export const callGroup = (act: string): CallGroup => { const g = GROUP[act], f = familyOf(act); return g ?? (f === 'voice' ? 'song' : f) }

/** the words of the question: the game's own (what his hand is about to do), else its kind's */
export const callKey = (act: string, lead = false): string => (lead ? 'story.call.lead' : OWN_CALL.has(act) ? `story.call.act.${act}` : `story.call.${callGroup(act)}`)
/** where only one of the two is true: a street that comes at him is not a wall of backs, and a wall of backs is not a street that comes at him */
const ASKS: Readonly<Record<string, 0 | 1>> = {'m10-rival-bus': 1, 'md08-goal': 0, 'md12-back': 0}
/** the games a life plays most are asked in two ways; which one belongs to the mission, so a scene always asks the same.
 *  Neither of the two says he did it before: the mission picks, and it may well be the first time */
export const askKey = (act: string, mission?: string | null, lead = false): string => {
  let h = 0; for (const c of mission ?? '') h = (h * 31 + c.charCodeAt(0)) >>> 0
  return `${callKey(act, lead)}.ask${!lead && OWN_TWICE.has(act) && (ASKS[mission ?? ''] ?? h % 2) ? '2' : ''}`
}

export const callFlag = (mission: string) => `call:${mission}`, noFlag = (who: string) => `call-no:${who}`
/** he has said no to this one three times running: he does not ask, he has somebody else */
export const TIRED_OF_ASKING = 3
export const asksHim = (s: S, who: string): boolean => num(s.flags[noFlag(who)]) < TIRED_OF_ASKING

export const CALL_YES = 'hood:call:yes', CALL_NO = 'hood:call:no'
/**
 * The question. `here`: the one who asks stands beside him (he is filmed); else the moment itself asks (told, nobody's lips).
 */
export function callScript(o: {act: ActId; who: PersonId; state: S; here: boolean; lead?: boolean; mission?: string | null}): TalkScript {
  const k = callKey(o.act, o.lead), ask = askKey(o.act, o.mission, o.lead), said = (id: string, line: string, more: Partial<TalkNode>): TalkNode => ({id, who: o.who, line, ...(o.here ? {} : {speaker: 'n'}), ...more})
  if (!asksHim(o.state, o.who) && !o.lead) return {who: o.who, start: 'a', narration: true, nodes: {a: said('a', 'story.call.not-asked', {speaker: 'n', next: null})}}
  const choices: TalkChoice[] = [{key: `${k}.yes`, to: null, effect: CALL_YES}, {key: `${k}.no`, to: 'left', effect: CALL_NO}]
  const again = o.here && num(o.state.flags[noFlag(o.who)]) > 0 && !o.lead
  return {who: o.who, start: again ? 'again' : 'ask', ...(o.here ? {} : {narration: true}), nodes: {
    ...(again ? {again: said('again', 'story.call.again', {next: 'ask'})} : {}),
    ask: said('ask', ask, {choices}), left: said('left', `${k}.left`, {speaker: 'n', next: null}),
  }}
}
/**
 * The game that is being asked or played is kept in the save until it is answered (open-debts.md): a page closed in the
 * middle of it finds the same question waiting. `act:<mission>` is written by a game that was played and by a no, so
 * whatever is still unwritten is still owed.
 */
export const OWED = 'call:open'
export const owed = (mission: string, act: string): string => `${mission}|${act}`
export const owedCall = (s: S, plan: string | null | undefined): {mission: string; act: ActId} | null => { const m = /^([^|]+)\|(.+)$/.exec(String(s.flags[OWED] ?? '')), mission = m?.[1]; return m && mission && plan?.split('/')[0] === mission && s.flags[`act:${mission}`] === undefined ? {mission, act: m[2] as ActId} : null }
/** the same for the two questions that are not a mission's call: the terrace's own (`ultras.ts`: what he said yes to) and an answer that is itself the going */
export const OWED_ULTRA = 'ultra:open', OWED_TURN = 'turn:open'
/** a life as it is read back: what he said yes to and never finished is asked again, at its own time (the turn is unanswered, the terrace's question unput) */
export function askAgain(flags: S['flags']): {flags: S['flags']; turn: boolean} {
  const u = /^([^|]+)\|(.+)$/.exec(String(flags[OWED_ULTRA] ?? '')), turn = !!flags[OWED_TURN]
  if (!u && !turn) return {flags, turn}
  const next = {...flags}; delete next[OWED_ULTRA]; delete next[OWED_TURN]
  if (u) { delete next[`ultra:${u[1]}`]; delete next[`ultra:job:${u[2]}`] }
  // (the game he never played is not one he has just played: fresh-act.ts)
  const played = String(next['acts:recent'] ?? '').split(' ').slice(0, -1).join(' '); if (played) next['acts:recent'] = played; else delete next['acts:recent']
  return {flags: next, turn}
}
/** what his answer leaves in the life at once (how well he then does it is the act's own) */
export function callEffects(o: {mission: string; act: ActId; who: PersonId; yes: boolean; state: S}): Effect[] {
  const g = callGroup(o.act), own = {flag: callFlag(o.mission), v: o.yes ? 'yes' : 'no'}
  if (o.yes) return [own, {flag: noFlag(o.who), v: 0}]
  const left = num(o.state.flags[noFlag(o.who)])
  return [own, {flag: `act:${o.mission}`, v: 'left'}, {bond: o.who, n: -1}, {flag: noFlag(o.who), v: left >= TIRED_OF_ASKING ? 1 : left + 1},
    ...(g === 'song' || g === 'cloth' ? [{flag: STANDING, v: Math.max(0, num(o.state.flags[STANDING]) - 1)}] : [])]
}

/* ─────────── his standing on the end ─────────── */
export const STANDING = 'stand:n', ROLE = 'end:role', ASKED = 'end:asked', HERE = 'end:here', REFUSED = 'end:no'
/** sung with them, held the cloth, brought the flare in: three times, and he is one of them */
export const EARNED = 3
/** his mate is there to hold it out until then (the cast book's years) */
export const OFFERED_TO = 48
/** something he did for the end, at the ground, and did not walk out of */
export const standingFor = (o: {act: string; place: string | null; tier: string; flags: S['flags']}): Effect[] =>
  o.tier !== 'missed' && (o.act === 'gate-flare' || (o.place === 'ground' && ['song', 'cloth'].includes(callGroup(o.act)))) ? [{flag: STANDING, v: num(o.flags[STANDING]) + 1}] : []

export type Role = 'leads' | 'row' | 'gave' | 'passed'
export const roleOf = (flags: S['flags']): Role | null => { const r = flags[ROLE]; return r === 'leads' || r === 'row' || r === 'gave' || r === 'passed' ? r : null }
/**
 * What the end has to say to him tonight, as he stands at its barrier on a matchday: the megaphone held out for the first
 * time (he has earned it), a second time years later (he once let it go by), or, to the one who leads, whether he is on
 * tonight. Once a night; null: nothing, he is one of the crowd.
 */
export function endCall(s: S, night: string): 'megaphone' | 'again' | 'tonight' | null {
  if (s.flags[ASKED] === night) return null
  const r = roleOf(s.flags)
  if (r === 'leads') return 'tonight'
  if (!r) return s.age >= 16 && s.age <= OFFERED_TO && num(s.flags[STANDING]) >= EARNED ? 'megaphone' : null
  return s.age >= 30 && s.age <= OFFERED_TO && !s.flags['dr:gx-end-02'] ? 'again' : null
}
/** two nights he left them without a voice, and the end has another */
export const LET_DOWN = 2
export const tonightEffects = (s: S, yes: boolean): Effect[] => {
  if (yes) return [{flag: REFUSED, v: 0}]
  const n = num(s.flags[REFUSED]) + 1
  return [{flag: REFUSED, v: n}, {bond: 'mate', n: -1}, ...(n >= LET_DOWN ? [{flag: ROLE, v: 'passed'}] : [])]
}
/** does he lead in this act, or is he one of the row? The end is led only by the one it asked (or where the book itself hands it to him) */
export const leadsIt = (o: {plan: string | null; drama: string | null; tonight: boolean; flags: S['flags']}): boolean =>
  o.tonight || !!o.drama?.startsWith('gx-end') || o.plan === 'f31-chosen/lead' || roleOf(o.flags) === 'leads'

/**
 * An answer that is itself the going: "Find them and lift them up" is not followed by another question, it is followed by the
 * looking (acts3d/level.ts). `<mission>/<answer>`: the game that opens as he says it; its version is `way-acts.ts → TURN_V`.
 */
export const TURN_ACTS: Readonly<Record<string, ActId>> = {'nobody-went-home/lift-them': 'eye-level' as unknown as ActId, 'nobody-went-home/the-old-crew': 'eye-level' as unknown as ActId,
  // not a word yet: the kitchen, and Dad's hand (acts3d/hush.ts)
  'half-a-loaf/not-yet': 'hold-tongue' as unknown as ActId, 'wrong-shirt/beside-him': 'hold-tongue' as unknown as ActId}
export const turnAct = (mission: string | null | undefined, effect: string | null | undefined): ActId | null => { const m = /^story:answer:(.+)$/.exec(effect ?? ''); return m && mission ? TURN_ACTS[`${mission}/${m[1]}`] ?? null : null }
