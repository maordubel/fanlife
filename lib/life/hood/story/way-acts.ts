/**
 * LIFE · the hood — A GAME IN EVERY WAY (owner, 14.12.2026: "a mission with a fun mini-game inside it, not plain running
 * errands; content, depth and story"). Before this, 875 ways of the written life and the club tracks were steps alone:
 * fetch a thing, reach a place, talk. Now every such way has its act. The thing he fetches is what he does something
 * with (the batteries go in the radio and he tunes it, the paint goes on the banner, the phonecard rings the number),
 * and the place he reaches is where the moment is played (the pitch is a kick, the ground is a terrace, the school is the
 * chalk board). The act opens right after the step that brings him to it, so the walk leads somewhere.
 *
 * The 48 chapters of the written life are chosen by hand, one game that is the chapter's own moment; the club tracks and
 * small jobs by what the way holds. A way that already plays (an act on one of its lines, a skill in the street, the
 * wall) keeps what it has. One act a mission, as before (`act:<mission>`). Pure and data only.
 */
import type {Mission, StoryStep} from './types'
import type {ActId} from './script/types'
import {CHALLENGES} from './challenge/table'
import {actAfterSay} from './script'
import {byOf, giverById} from './givers'
import {actFits, actStage, placeOfAct, placeSet, type ActStage} from '../acts/stage'
import {HTA_SCENE_ACTS, MD_SCENE_ACTS} from './matchday-day'

export type WayAct = {act: ActId; /** the index in the way's steps after which it opens */ at: number; v?: string}

/** the chapters of the written life: the game that is that chapter's moment (a way's own entry beats the chapter's) */
export const CHAPTER_ACTS: Readonly<Record<string, ActId | Readonly<Record<string, ActId>>>> = {
  'first-noise': 'terrace-echo', 'the-way-in': 'pocket-check', 'six-short': 'crate-shift', 'monday-colours': 'lost-scarf', 'the-window': 'shirt-rescue',
  'missing-square': {swap: 'sticker-triangle', packets: 'packet-open', 'play-for-it': 'tile-flick'},
  'her-seat': 'four-sightlines', 'lead-the-way': 'platform-run', 'the-banner': 'banner-crew',
  'no-ticket': {fence: 'four-sightlines', 'ask-dad': 'phone-call', radio: 'radio-dial'},
  'the-box': 'drawer-pull', 'know-in-time': {'kiosk-radio': 'radio-dial', 'phone-box': 'phone-call', 'next-door': 'radio-dial', 'the-dial': 'radio-dial'},
  'first-away': {'pack-the-bag': 'pocket-check', 'the-crew': 'find-my-people', 'dads-blessing': 'dads-pace', 'start-the-song': 'terrace-echo'},
  'dads-hero': 'chalk-goal', 'too-dear': 'coin-count', 'the-end': 'tifo-mosaic', 'the-road': 'four-journeys', 'the-room': 'fanzine-deadline',
  'the-same-step': 'find-my-people', 'stand-through-it': 'terrace-echo', 'the-only-bus': {board: 'bus-fare', refuse: 'platform-run', 'another-way': 'platform-run'}, 'the-steps': 'lost-scarf',
  'own-seat': 'ticket-desk', 'away-abroad': 'concourse-walk', 'the-drift': 'phone-call', 'their-banner': 'spot-the-shirt',
  'the-coach': 'three-yeses', 'the-vote': 'who-was-there', 'the-far-job': 'keepsake-give', 'sunday-table': 'dads-pace', 'just-there': 'terrace-echo', 'the-promise': 'phone-call',
  'the-calendar': 'kit-detective', 'the-new-gate': 'concourse-walk', 'the-news': 'radio-dial', 'arms-up': 'cuff-roll',
  'the-armchair': 'programme-hunt', 'their-first': 'four-sightlines', 'dads-last-away': 'dads-pace', 'their-saturday': 'radio-dial',
  'the-empty-seat': 'keepsake-give', 'dads-cupboard': {'his-shirts': 'shirt-memory', 'his-stubs': 'drawer-pull', 'his-night': 'drawer-pull'}, 'the-bucket': 'coin-count', 'nobody-went-home': 'encore-beat',
  'no-reserved-place': 'find-my-people', 'handed-on': 'keepsake-give', 'the-key': 'three-yeses', 'who-holds-the-tickets': 'ticket-desk',
  'the-way-home': 'dads-pace',
  // growing up (grownup.ts): until the car is driven on the street's own roads (lib/life/hood/drive), each lesson plays its own
  // game (owner, 19.12.2026, ledger question 6): the cockpit drill in the empty car park, Dad's pace on the street, the lights'
  // timing, the theory at the desk, the routes of the test, and the four mirrors that failed him, on the retest
  'drive-car-park': 'pocket-check', 'drive-the-street': 'dads-pace', 'drive-the-lights': 'platform-run', 'drive-the-theory': 'ticket-desk',
  'drive-the-test': 'four-journeys', 'drive-the-retest': 'pocket-check', 'drive-own-car': 'coin-count',
  // GOLD EXTRA: Amit's arts page (teen.ts)
  'the-arts-page': {'read-it': 'who-was-there', 'print-room': 'print-room', 'sign-it': 'programme-hunt'},
  // the Hapoel canon stations (rule life-playable-screenplay; owner, 20.12.2026: story → mission → its own game → the football):
  // each way plays the moment it is (the note shown at the hall door, the till counted, the 18:30 run, Dad's pace through
  // Gate 7, the drum behind the goal at Gate 5, the radio far away). The pilots keep what they have.
  'hta-another-home': {'the-note': 'ticket-desk', broom: 'crate-shift', 'the-door': 'terrace-echo'},
  'hta-cup-stall': {'hand-it-over': 'last-bus', 'close-it': 'coin-count', 'tv-with-dad': 'spot-the-shirt'},
  'hta-sixteen-years': {'stand-with-him': 'four-sightlines', early: 'ticket-desk', 'dads-car': 'dads-pace', elsewhere: 'radio-dial'},
  'hta-four-days': {crowd: 'find-my-people', 'the-steps': 'terrace-echo'},
  'hta-the-double': {'gate-7': 'dads-pace', 'gate-5': 'drum-tempo'},
  'move-out': 'pocket-check', 'move-up-square': 'drawer-pull', 'move-up-across': 'drawer-pull', 'move-down': 'coin-count',
  // every match scene plays a game of the match itself (owner decision 21.12.2026, rule life-matchday-day A): the matchday
  // chain plays its module's own activity, the two Hapoel stations that had none play the moment they are
  ...MD_SCENE_ACTS, ...HTA_SCENE_ACTS,
}
/**
 * the street's own small missions whose moment IS a game (Wave 4, item 12): the ball found, or the one short at the pitch,
 * is a kick-about with the mate in goal. It opens after the way's own step (the ball found), or, with `at`, when he reaches
 * that place (the pitch, not the school gate on the way).
 */
export const STORY_MINIS: Readonly<Record<string, {act: ActId; at?: string}>> = {'lost-ball': {act: 'street-football'}, kickabout: {act: 'street-football', at: 'pitch'}}
/** a chapter's act that is a card act plays this variant of it */
const CHAPTER_VARIANT: Readonly<Record<string, string>> = {'the-calendar': 'tasks'}

/** what a thing he fetches is for: the games it can open, the first that fits */
const BY_ITEM: Readonly<Record<string, readonly ActId[]>> = {
  battery: ['radio-dial'], bag: ['pocket-check'], cloth: ['shirt-rescue'], bottle: ['crate-shift'], ticket: ['ticket-desk'],
  scarf: ['lost-scarf'], sticker: ['packet-open', 'sticker-triangle'], tape: ['tifo-mosaic'], sandwich: ['three-yeses', 'pocket-check'],
  paint: ['banner-crew', 'print-room'], coin: ['coin-count'], money: ['coin-count'], paper: ['fanzine-deadline', 'print-room', 'programme-hunt'],
  scissors: ['programme-hunt'], phonecard: ['phone-call'], tin: ['coin-count'], glue: ['sticker-triangle'], shoes: ['lost-scarf'], roll: ['tifo-mosaic'],
}
/** what a place is for, when he goes there with nothing in his hands */
const BY_PLACE: Readonly<Record<string, readonly ActId[]>> = {
  pitch: ['first-touch', 'penalty-wall', 'dust-trials'], school: ['chalk-goal', 'spot-the-shirt', 'sticker-triangle'],
  ground: ['terrace-echo', 'find-my-people', 'four-sightlines', 'encore-beat'], corner: ['four-journeys', 'banner-crew', 'platform-run'],
  home: ['drawer-pull', 'radio-dial', 'phone-call'], kiosk: ['coin-count', 'spot-the-shirt', 'kit-detective'],
}
/** a way that is a word with somebody: what that person does with him */
const BY_WHO: Readonly<Record<string, readonly ActId[]>> = {
  dad: ['radio-dial', 'dads-pace', 'chalk-goal'], mate: ['first-touch', 'penalty-wall', 'terrace-echo'], kiosk: ['coin-count', 'spot-the-shirt'],
  neighbour: ['keepsake-give', 'drawer-pull'], elder: ['programme-hunt', 'who-was-there'],
}

/** a fixed pick from a list by the mission's name (the same life always plays the same game; neighbours differ) */
const pickOf = <T>(list: readonly T[], key: string): T => { let h = 0; for (const c of key) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return list[h % list.length]! }

/** a way that already plays: an act on one of its lines, a skill in the street, or the wall */
function alreadyPlays(m: Pick<Mission, 'id'>, approach: {id: string; steps: readonly StoryStep[]}): boolean {
  if (m.id.endsWith('-wall')) return true
  if (CHALLENGES[`${m.id}/${approach.id}`]?.kind === 'play') return true
  return approach.steps.some(s => s.do === 'talk' && !!actAfterSay(s.say))
}

/** the place a step is played at: where he reached or fetched; a word is said where the mission is */
const stepPlace = (m: Pick<Mission, 'place'>, s: StoryStep): string => (s.do === 'talk' ? m.place : s.at)

/**
 * The game a way plays, and after which of its steps it opens (null: the way plays already, or has no steps).
 * A word with the one who asks plays a game of HIS world (owner, 19.12.2026: "every character in the mini-games too":
 * Amit the fanzine, the ultras the banner and the drum, Efi the hall; `givers.ts → acts`).
 * The game is played where it is true (`acts/stage.ts → actFits`, owner 19.12.2026: "the right background, the right
 * room"): a chapter's own game opens at the first step whose place fits it; a way's game is the first of its candidates
 * that fits the step's place. When none fits, the way keeps what it had (a game is never lost for want of a room).
 */
export function wayAct(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, approachId: string): WayAct | null {
  return wayActBy(m, approachId, byOf(m))
}
/** the same, as the body that carries it would play it (the asker's map is generated from this: no loop) */
export const bodyWayAct = (m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, approachId: string): WayAct | null => wayActBy(m, approachId, m.giver)
function wayActBy(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, approachId: string, by: string): WayAct | null {
  const a = m.approaches.find(x => x.id === approachId)
  if (!a || !a.steps.length || alreadyPlays(m, a)) return null
  const steps = a.steps
  // the step the game belongs to: the first thing fetched, else the first place reached, else the first word
  const ci = steps.findIndex(s => s.do === 'collect'), ri = steps.findIndex(s => s.do === 'reach'), ti = steps.findIndex(s => s.do === 'talk')
  const at = ci >= 0 ? ci : ri >= 0 ? ri : ti
  const step = steps[at]!
  const mini = STORY_MINIS[m.id]
  // the same order of preference (fetched, reached, said), for the first step whose place the game is true in
  const order = [...steps.keys()].sort((x, y) => rank(steps[x]!) - rank(steps[y]!) || x - y)
  const fitOf = (act: ActId, from: number) => (actFits(act, placeSet(stepPlace(m, steps[from]!))) ? from : order.find(i => actFits(act, placeSet(stepPlace(m, steps[i]!)))) ?? from)
  if (mini) { const pi = mini.at ? steps.findIndex(s => s.do === 'reach' && s.at === mini.at) : -1; return {act: mini.act, at: pi >= 0 ? pi : fitOf(mini.act, at)} }
  const own = CHAPTER_ACTS[m.id]
  if (own) {
    const act = typeof own === 'string' ? own : own[approachId] ?? Object.values(own)[0]!
    const v = CHAPTER_VARIANT[m.id]
    return {act, at: fitOf(act, at), ...(v ? {v} : {})}
  }
  const key = `${m.id}/${approachId}`
  // a cast person who asks plays his own game on the first way that plays (every mission he asks carries one of his
  // games); on the other ways, a word with the body that carries it is a word with him
  const g = by !== m.giver ? giverById(by) : null
  const firstWay = m.approaches.find(x => x.steps.length && !alreadyPlays(m, x))?.id === approachId
  const asker = g && ((g.kind === 'cast' && firstWay) || (step.do === 'talk' && step.who === m.giver)) ? g.acts : undefined
  const plain = step.do === 'collect' ? BY_ITEM[step.item] : step.do === 'reach' ? BY_PLACE[step.at] : BY_WHO[step.who] ?? BY_WHO[m.giver]
  const fitsIn = (l: readonly ActId[], i: number) => l.filter(x => actFits(x, placeSet(stepPlace(m, steps[i]!))))
  // the asker's own game, when one of his games is true somewhere on this way; else the way's own list (Amit's print room
  // never opens on a school step: the school step plays what a school step plays)
  const askerFits = !!asker?.length && steps.some((_, i) => fitsIn(asker, i).length > 0)
  const list = askerFits ? asker : plain ?? asker
  if (!list?.length) return null
  const fitsAt = (i: number) => fitsIn(list, i)
  // none of its games is true where the thing is fetched: it opens at the next step where one is (the tape goes on at home)
  const where = fitsAt(at).length ? at : order.find(i => fitsAt(i).length) ?? at, fits = fitsAt(where)
  return {act: pickOf(fits.length ? fits : list, key), at: where}
}
const rank = (s: StoryStep): number => (s.do === 'collect' ? 0 : s.do === 'reach' ? 1 : 2)

/** the game that opens now: the way's game, when the step just done is the one it belongs to */
export function wayActNow(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'> | null, approachId: string | undefined, doneIx: number): WayAct | null {
  if (!m || !approachId) return null
  const w = wayAct(m, approachId)
  return w && w.at === doneIx ? w : null
}

/**
 * The game a step's line opens when the talk it is said in ends: the line's own act, else the way's game when that line
 * is the step it belongs to. The same when the line is said as he says yes (`run.ts → acceptJob`: a way whose first step
 * is a word with the giver beside him), so a way that starts with a word still opens its game (audit 21.12.2026).
 */
export function wordAct(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'> | null, approachId: string | undefined, say: string | null | undefined): ActId | null {
  const own = actAfterSay(say)
  if (own || !say || !m || !approachId) return own
  const ix = m.approaches.find(x => x.id === approachId)?.steps.findIndex(st => st.do === 'talk' && st.say === say) ?? -1
  return ix >= 0 ? wayActNow(m, approachId, ix)?.act ?? null : null
}

/** the variant the way's game plays in (a card act opened by a chapter of the written life) */
export function wayActVariant(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'> | null, approachId: string | undefined, act: ActId): string | undefined {
  if (!m || !approachId) return undefined
  const w = wayAct(m, approachId)
  return w?.act === act ? w.v : undefined
}

/**
 * Where the act that opens now is played (`acts/stage.ts`): the place of the step it belongs to (the way's own game at
 * its step, a line's act where that line is said), else the mission's place; then the set, the room and the picture for
 * this club and year. A drama or the QA stand with no mission plays it in its own room.
 */
export function wayStage(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place' | 'converge'> | null, approachId: string | undefined, act: string, club: string, year: number | null): ActStage {
  const w = m && approachId ? wayAct(m, approachId) : null
  const steps = m?.approaches.find(x => x.id === approachId)?.steps ?? []
  const said = steps.findIndex(s => s.do === 'talk' && actAfterSay(s.say) === act)
  const at = w?.act === act ? w.at : said >= 0 ? said : null
  return actStage({act, place: m ? placeOfAct(m, approachId, at) : null, year, club})
}
