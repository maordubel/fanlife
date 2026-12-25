/**
 * LIFE · the hood — the CHALLENGES (feel pass, 24.11.2026): how each way of doing a mission PLAYS, on top of the steps it
 * already has. Data only, club-agnostic. The verbs are RUSH's own: RUN against a clock, SNEAK past somebody watching,
 * CARRY something without a knock, FIND a thing with a clue and a search, and the talk verbs of the hood: SPEND scarce
 * coins, BARGAIN, keep a PROMISE to two people at once.
 *
 * Every challenge is fail-forward: running out of time, being seen, a knock, a broken promise is a SLIP — the story bends
 * (a flag, a line, a bond) and the mission still ends. Nothing here is a game-over and nothing is a wait.
 * A ticking reason (kick-off, Mum's curfew, the last bus, the kiosk shutting) is shown on the HUD with its clock.
 * Children get help: more time, a shorter look from the watcher, fewer places to search (`assist`).
 *
 * PLAY (owner round, 30.11.2026): a way that is played WITH an ability: walking somebody's pace (`pace.ts`), a steady
 * hand (`hold.ts`), or one of the street's own skills (aim, the dial, an eye for a shirt, the count, planning a trip).
 * A play way never carries a clock; its weaker ending is a PARTIAL (`PLAY_PART`: a flag, a smaller bond), never a slip
 * and never a mark against him; a skill with nothing to play tonight is skipped, and skipped is clean.
 */
import type {PersonId, PlaceId} from '../../types'
import type {Effect, StageId} from '../types'

export type Reason = 'kickoff' | 'curfew' | 'last-bus' | 'kiosk-shuts' | 'bell' | 'dark' | 'gates' | 'tea'
export type Clock = {reason: Reason; seconds: number}
export type SpendOffer = {id: string; units: number; effects: Effect[]}
export type PlaySkill = 'pace' | 'hold' | 'aim' | 'tune' | 'eye' | 'count' | 'trip'
export type PlayResult = 'clean' | 'part' | 'skipped'

export type Challenge =
  /** RUN: the whole mission against its clock */
  | {kind: 'timed'; clock: Clock}
  /** SNEAK: somebody stands watch at `at` and sweeps his look; seen running in it (or right under his nose) is a slip */
  | {kind: 'sneak'; at: PlaceId; clock?: Clock}
  /** FIND: the mission's first thing to collect is hidden in one of a few places near where it should be; a clue says which */
  | {kind: 'find'; clock?: Clock}
  /** SPEND: at `at` the coins in his pocket choose between two or three things (the era's prices) */
  | {kind: 'spend'; at: PlaceId; offers: SpendOffer[]; clock?: Clock}
  /** BARGAIN: at `at` the price is said and he talks it down, or does not */
  | {kind: 'bargain'; at: PlaceId; units: number; clock?: Clock}
  /** PROMISE: two people, each expecting him by a time; the order he does them in is his */
  | {kind: 'promise'; who: [PersonId, PersonId]; seconds: [number, number]}
  /** CARRY: no running with it, and every knock in the street spills a little; `knocks` knocks is a slip */
  | {kind: 'carry'; knocks: number; clock?: Clock}
  /**
   * PLAY: the way is played with `skill` at `at` (a PACE is the whole walk there, beside `who`; `slow` is somebody old;
   * `points` are the places they point at on the way). No clock, by type.
   */
  | {kind: 'play'; skill: PlaySkill; at: PlaceId; who?: PersonId | 'child'; slow?: boolean; points?: PlaceId[]; shots?: number; need?: number}

import {TRACK_CHALLENGES} from '../tracks'
import {SCRIPT_CHALLENGES} from '../script'

const WRITTEN_CHALLENGES: Readonly<Record<string, Challenge>> = {
  // childhood
  'first-noise/kiosk-first': {kind: 'timed', clock: {reason: 'kickoff', seconds: 95}},
  'first-noise/scarf-first': {kind: 'promise', who: ['mate', 'dad'], seconds: [45, 95]},
  'first-noise/next-door': {kind: 'timed', clock: {reason: 'kickoff', seconds: 80}},
  'six-short/crates': {kind: 'carry', knocks: 2, clock: {reason: 'kiosk-shuts', seconds: 70}},
  'six-short/car': {kind: 'timed', clock: {reason: 'kiosk-shuts', seconds: 100}},
  'six-short/bottles': {kind: 'timed', clock: {reason: 'kiosk-shuts', seconds: 110}},
  'the-way-in/with-dad': {kind: 'play', skill: 'pace', at: 'ground', who: 'dad'},
  'the-way-in/short-cut': {kind: 'sneak', at: 'pitch', clock: {reason: 'kickoff', seconds: 120}},
  'the-way-in/old-hand': {kind: 'timed', clock: {reason: 'gates', seconds: 110}},
  'monday-colours/open': {kind: 'timed', clock: {reason: 'bell', seconds: 80}},
  'monday-colours/under': {kind: 'sneak', at: 'school', clock: {reason: 'bell', seconds: 90}},
  'monday-colours/badges': {kind: 'spend', at: 'kiosk', offers: [{id: 'two', units: 1, effects: [{rep: 1}]}, {id: 'one', units: 0, effects: [{flag: 'feel:kept-a-coin'}]}], clock: {reason: 'bell', seconds: 90}},
  'the-window/work-it-off': {kind: 'carry', knocks: 2},
  'the-window/own-up': {kind: 'timed', clock: {reason: 'tea', seconds: 70}},
  'missing-square/swap': {kind: 'find'},
  'missing-square/packets': {kind: 'bargain', at: 'kiosk', units: 3},
  'missing-square/play-for-it': {kind: 'timed', clock: {reason: 'dark', seconds: 70}},
  'her-seat/carry': {kind: 'carry', knocks: 2, clock: {reason: 'kickoff', seconds: 120}},
  'her-seat/ahead': {kind: 'timed', clock: {reason: 'kickoff', seconds: 100}},
  'her-seat/sandwiches': {kind: 'spend', at: 'kiosk', offers: [{id: 'two', units: 0, effects: [{bond: 'neighbour', n: 1}]}, {id: 'one-and-drink', units: 1, effects: [{bond: 'neighbour', n: 2}]}], clock: {reason: 'kickoff', seconds: 120}},
  'lead-the-way/main-street': {kind: 'timed', clock: {reason: 'kickoff', seconds: 100}},
  'lead-the-way/sweets': {kind: 'spend', at: 'kiosk', offers: [{id: 'sweets', units: 0, effects: [{flag: 'feel:sweets'}]}, {id: 'programme', units: 1, effects: [{keep: 'programme'}]}], clock: {reason: 'kickoff', seconds: 110}},
  'lead-the-way/the-pitch': {kind: 'promise', who: ['mate', 'dad'], seconds: [50, 110]},
  'the-banner/buy-paint': {kind: 'bargain', at: 'kiosk', units: 3, clock: {reason: 'dark', seconds: 140}},
  'the-banner/art-room': {kind: 'sneak', at: 'school', clock: {reason: 'dark', seconds: 140}},
  'the-banner/old-sheets': {kind: 'find', clock: {reason: 'dark', seconds: 140}},
  'no-ticket/fence': {kind: 'sneak', at: 'ground', clock: {reason: 'kickoff', seconds: 120}},
  'no-ticket/ask-dad': {kind: 'timed', clock: {reason: 'kickoff', seconds: 60}},
  'no-ticket/radio': {kind: 'timed', clock: {reason: 'kickoff', seconds: 60}},
  'the-box/gather': {kind: 'promise', who: ['mate', 'neighbour'], seconds: [50, 100]},
  'the-box/walk-it': {kind: 'timed', clock: {reason: 'dark', seconds: 150}},
  // the teens
  'the-wall/kick-first': {kind: 'play', skill: 'aim', at: 'pitch', shots: 3, need: 2},
  'know-in-time/phone-box': {kind: 'play', skill: 'tune', at: 'corner'},
  'first-away/pack-the-bag': {kind: 'spend', at: 'kiosk', offers: [{id: 'food', units: 1, effects: [{flag: 'feel:packed-food'}]}, {id: 'card', units: 1, effects: [{flag: 'feel:packed-card'}]}, {id: 'both', units: 2, effects: [{flag: 'feel:packed-both'}]}]},
  'the-end/paint-night': {kind: 'play', skill: 'hold', at: 'pitch', who: 'mate'},
  // “hold steady and watch”: his scarf up, level, while the end jumps
  'md08-goal/steady': {kind: 'play', skill: 'hold', at: 'ground', who: 'dad'},
  // “watch the pitch”: the end counts the first ball in, and he is on it; “guess where the ball will go”: he calls the gap, on three
  'md05-kickoff/pitch': {kind: 'play', skill: 'count', at: 'ground'},
  'md06-run/zone': {kind: 'play', skill: 'count', at: 'ground', who: 'mate'}, 'md12-back/gap': {kind: 'play', skill: 'count', at: 'ground'},
  'the-same-step/early': {kind: 'play', skill: 'pace', at: 'ground', who: 'dad', slow: true},
  'the-room/the-fanzine': {kind: 'play', skill: 'eye', at: 'kiosk'},
  // on his own
  'their-banner/the-storeroom': {kind: 'sneak', at: 'corner'},
  'the-vote/count-hands': {kind: 'play', skill: 'count', at: 'school'},
  // his turn
  'handed-on/walk-it-with-them': {kind: 'play', skill: 'pace', at: 'ground', who: 'child', points: ['pitch', 'school']},
  // small jobs and the week's work: a little play, never a chore
  'lost-ball/search': {kind: 'find'},
  'radio-aerial/fix': {kind: 'timed', clock: {reason: 'kickoff', seconds: 90}},
  'papers/round': {kind: 'timed', clock: {reason: 'kiosk-shuts', seconds: 80}},
  'papers/counter': {kind: 'carry', knocks: 2},
  'kickabout/bring-all': {kind: 'timed', clock: {reason: 'tea', seconds: 70}},
  'kickabout/play': {kind: 'timed', clock: {reason: 'curfew', seconds: 60}},
  'radio-check/batteries': {kind: 'bargain', at: 'kiosk', units: 1},
}
/** the ways of the written life and of every club track (`tracks/`) that play as a challenge, by `mission/approach` */
export const CHALLENGES: Readonly<Record<string, Challenge>> = {...WRITTEN_CHALLENGES, ...TRACK_CHALLENGES, ...SCRIPT_CHALLENGES}

/**
 * A way that is not in the table plays as its steps alone. There is NO default clock (owner round, 30.11.2026): a clock
 * is on the HUD only where the story names its deadline in a row above (kick-off for a child sent on an errand, the
 * kiosk shutting, the bell). A skill way, a talk and a walk with somebody are never timed out.
 */
export function challengeFor(mission: {id: string; kind: string; day: string; stage: StageId}, approach: string): Challenge | null {
  return CHALLENGES[`${mission.id}/${approach}`] ?? null
}
/** the clock a challenge carries, if its row names one */
export const clockOf = (c: Challenge | null): Clock | null => !c ? null : c.kind === 'timed' ? c.clock : c.kind === 'promise' || c.kind === 'play' ? null : c.clock ?? null

/** help for the young: more time, a shorter look, fewer places to search */
export function assist(age: number): {time: number; look: number; decoys: number} {
  if (age < 9) return {time: 1.6, look: 0.6, decoys: 1}
  if (age < 13) return {time: 1.3, look: 0.8, decoys: 2}
  return {time: 1, look: 1, decoys: 2}
}

/** what a slip and a clean finish change, by challenge (on top of the mission's own aftermath) */
export const SLIP: Readonly<Record<Challenge['kind'], Effect[]>> = {
  timed: [{rep: -1}], sneak: [{rep: -1}, {flag: 'feel:seen'}], find: [], spend: [], bargain: [], promise: [], carry: [{rep: -1}], play: [],
}
export const CLEAN: Readonly<Record<Challenge['kind'], Effect[]>> = {
  timed: [{rep: 1}], sneak: [{rep: 1}], find: [{rep: 1}], spend: [], bargain: [], promise: [{rep: 1}], carry: [{rep: 1}], play: [{rep: 1}],
}
/** what a PLAY way's partial ending leaves, by `mission/approach`: a flag or a smaller bond, never anything taken away */
export const PLAY_PART: Readonly<Record<string, Effect[]>> = {
  // a club track (tracks/hapoel-petah-tikva): half a name through the hiss, Dad jumped first
  'hpt-scarf/tune': [{flag: 'track:hpt-scarf:heard', v: 'half'}],
  'the-way-in/with-dad': [{bond: 'dad', n: 1}, {flag: 'story:lost-in-crowd'}],
  // the shared chapters (script/): his pace on the way up at nine, a step behind
  'f04-round/go': [{flag: 'script:F04:a-step-behind'}],
  'last-away/hand': [{flag: 'script:LAST:went-ahead'}],
  // the GOLD modules (script/modules.ts): a partial is remembered as it went, never as a loss
  'md01-turnstile/tuck': [{flag: 'script:MD01:snagged'}], 'md02-green/follow': [{flag: 'script:MD02:waited-at-top'}],
  'md04-response/answer': [{flag: 'script:MD04:early'}], 'md12-back/seat': [{flag: 'script:MD12:on-the-stairs'}],
  'md07-flag/lower': [{flag: 'script:MD07:drifted'}],
  'md08-goal/steady': [{flag: 'script:MD08:scarf-dipped'}], 'md05-kickoff/pitch': [{flag: 'script:MD05:early'}], 'md06-run/zone': [{flag: 'script:MD06:called-late'}], 'md12-back/gap': [{flag: 'script:MD12:half-a-pitch'}],
  'md10-other-end/tempo': [{flag: 'script:MD10:lost-the-beat'}], 'md14-three-rows/match': [{flag: 'script:MD14:last-row-late'}],
  'md21-first-touch/space': [{flag: 'script:MD21:bobbled'}], 'md22-three-passes/space': [{flag: 'script:MD22:ran-long'}],
  'the-wall/kick-first': [{flag: 'story:end-of-the-row'}],
  'know-in-time/phone-box': [{flag: 'story:half-heard'}],
  'the-end/paint-night': [{flag: 'story:tifo-crooked'}],
  'the-same-step/early': [{bond: 'dad', n: 1}],
  'the-room/the-fanzine': [{flag: 'story:cover-wrong-year'}],
  'the-vote/count-hands': [{flag: 'story:hand-up-early'}],
  'handed-on/walk-it-with-them': [{bond: 'child', n: 1}],
}
/**
 * Played standing in the end, never at the gate he came by (25.12.2026): the song, the count, the scarf, the goal. He is put on his step
 * for it and given back where he stood (HoodHost `pgOpen`), as every game with a set of its own does (`acts3d/index.ts endsAt`).
 */
export const IN_THE_END: ReadonlySet<string> = new Set(['md04-response/answer', 'md05-kickoff/pitch', 'md06-run/zone', 'md07-flag/lower', 'md08-goal/steady', 'md10-other-end/tempo', 'md12-back/gap', 'md14-three-rows/match'])
/** the count that ends in the first ball: the kick-off film follows it, once a matchday */
export const COUNTS_IT_IN = 'md05-kickoff/pitch'
/** what a PLAY way's clean ending adds on top of `CLEAN.play` */
export const PLAY_CLEAN: Readonly<Record<string, Effect[]>> = {
  'the-wall/kick-first': [{flag: 'story:crew-saw-the-shot'}],
  'the-end/paint-night': [{flag: 'story:tifo-whole'}],
  'the-room/the-fanzine': [{bond: 'kiosk', n: 1}],
}
/** the words a PLAY way ends on */
export const playWord = (key: string, r: PlayResult): string => `story.play.${key.replace('/', '.')}.${r === 'part' ? 'part' : 'clean'}`
