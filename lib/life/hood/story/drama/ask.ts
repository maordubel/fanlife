/**
 * LIFE · the hood — THE ASK: a mission offered by the person it belongs to, at his own spot (owner, 19.12.2026, ledger
 * question 10; rule life-story-variety). Pure.
 *
 * Who asks each mission is `givers.ts → byOf`. When that person is one of the cast book's people and is standing in the
 * hood in his years, walking up to him opens his ask: one beat of his tic (the picture tells it), the offer in his own
 * voice with the ways to do it (each a `story:accept:<mission>:<way>`, the same press the street's bodies take), and,
 * if he says later, the giver's own line. It is played through the drama door (a cast person's press asks `dramaFor`),
 * so the host needs nothing new; his own dramas still come first. The body that carries the mission in the street
 * offers it as before: two doors to one mission, never two missions.
 *
 * The offers are read through a source the story layer registers (`registerAskSource`, play.ts) so this file never
 * imports the director (the words table imports the dramas; the director must not be loaded under it).
 */
import type {Offer, StoryState} from '../types'
import type {TalkChoice, TalkNode, TalkScript} from '../../talk'
import type {Drama} from './types'
import {remembered} from '../remember'
import {byOf, giverById, giverHere, giverKeys, STREET_GIVERS} from '../givers'

let offered: ((s: StoryState) => readonly Offer[]) | null = null
/** the story layer hands in what is in front of him (director.nextMissions) */
export const registerAskSource = (fn: (s: StoryState) => readonly Offer[]): void => { offered = fn }

export const ASK = 'ask-'
export const askId = (mission: string) => `${ASK}${mission}`
export const isAsk = (id: string) => id.startsWith(ASK)

type AskState = Pick<StoryState, 'flags' | 'age'> & Partial<StoryState>
const full = (s: AskState): s is StoryState => typeof s.week === 'number' && typeof s.day === 'number' && Array.isArray(s.done) && s.open !== undefined

/** what this person asks him now (a mission in front of him that is his to ask), as a drama the host can open; or null */
export function askFor(who: string, s: AskState): Drama | null {
  if (!offered || !full(s) || s.open || (STREET_GIVERS as readonly string[]).includes(who) || !giverById(who) || !giverHere(who, s.age)) return null
  const o = offered(s).find(x => x.why !== 'open' && x.why !== 'standing' && !x.mission.prep && x.approaches.length > 0 && byOf(x.mission) === who)
  if (!o) return null
  return {id: askId(o.mission.id), origin: ['authored:life-story-variety'], who, from: s.age, to: s.age, title: '', lines: [], choices: [],
    ask: {mission: o.mission.id, body: o.mission.giver, approaches: o.approaches.map(a => a.id)}}
}

/** the ask as a talk: his tic (told), his offer and its ways (his face, his name), and his line if he is put off */
export function askScript(d: Drama, s: Pick<StoryState, 'flags' | 'keeps'>): TalkScript {
  const a = d.ask!, k = `story.m.${a.mission}`, body = a.body, g = giverKeys(d.who)
  const ways: TalkChoice[] = a.approaches.map(id => ({key: remembered(s, `${k}.a.${id}`), to: null, effect: `story:accept:${a.mission}:${id}`}))
  const nodes: Record<string, TalkNode> = {
    t: {id: 't', who: body, speaker: 'n', line: g.tic, next: 'o'},
    o: {id: 'o', who: body, speaker: d.who, line: remembered(s, `${k}.offer`), choices: [...ways, {key: 'story.talk.later', to: 'v'}]},
    v: {id: 'v', who: body, speaker: d.who, line: g.voice, next: null},
  }
  return {who: body, start: 't', nodes, narration: true, cast: d.who}
}
