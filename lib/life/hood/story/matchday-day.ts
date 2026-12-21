/**
 * LIFE · the hood — THE DAY OF THE MATCH (owner decision, 21.12.2026; rule docs/rules/life-matchday-day.md). Pure, data
 * and club-agnostic: no club, no date, no score, no real person. Words in `matchday-day-words.ts`.
 *
 *  A. Every match scene has three things: something he HOLDS UP (raised at the right beat), a CHALLENGE (a mini-game of
 *     the FAN LIFE set, with a missed ending), and a VISUAL moment tied to the match itself, drawn by what the renderer
 *     already has. `MATCH_SCENES` declares the three for every match scene (the matchday chain MD01–MD19, the nine big
 *     nights, the Hapoel stations); `tests/life-matchday-day.test.ts` holds each declaration to what the game really plays.
 *  B. Each big night's one required prep follows that night's story (`heist.ts → HEISTS[].lead`).
 *  C. A match night is lived as the whole day: getting there, the gate, finding his place, the stand, full time and the
 *     way out, and the way back in time to the archive's record of it. `DAY_PHASES` in order; `nightDay` says which beat
 *     of the game plays each phase for a big night and a way of it; `MD_CHAIN` is the matchday chain's own day.
 *
 * What the runtime does with it: a match scene's ways play the scene's own game (`way-acts.ts → CHAPTER_ACTS`); at the
 * barrier the card lift (`display.ts`) is open at any age on a match scene and its banner names the thing he holds up;
 * the hero holds it up (the scarf over his head, `rush-render/stage.ts → view.hood.raise`) while the card is up, while he
 * leads the song, at full time, and at the goal as before.
 */
import type {ActId} from './script/types'
import type {Mission} from './types'

/* ———————————————————— A · hold, challenge, visual ———————————————————— */

/** what he holds up: his scarf, a flag, confetti, a banner, the card of the display */
export const HOLD_PROPS = ['scarf', 'flag', 'confetti', 'banner', 'card'] as const
export type HoldProp = typeof HOLD_PROPS[number]
/** the beat it goes up on */
export const HOLD_BEATS = ['walk-out', 'song', 'goal', 'full-time', 'back-in-time'] as const
export type HoldBeat = typeof HOLD_BEATS[number]
/** what in the game raises it on each beat (file → the hook the runtime reads) */
export const HOLD_RAISED: Readonly<Record<HoldBeat, {file: string; hook: string}>> = {
  // as the teams come out the card is passed down the row; on three it goes up with the whole end
  'walk-out': {file: 'lib/life/hood/display.ts', hook: 'canLift'},
  // he leads the song at the barrier, the scarf over his head
  song: {file: 'lib/life/hood/chant.ts', hook: 'canChant'},
  // our goal: the whole end goes up and he goes up with it, the scarf over his head
  goal: {file: 'lib/life/rush-render/stage.ts', hook: 'scarfUp: scarfOn'},
  // the whistle: the scarf up once more before the way out
  'full-time': {file: 'components/clubs/life/hood/HoodHost.tsx', hook: "matchEnd.current === 'full-time'"},
  // the morning after: the thing he made of the night, held up to Dad (a keep in the Box)
  'back-in-time': {file: 'lib/life/hood/story/script/modules.ts', hook: "keep: 'match-drawing'"},
}
/** the match moment on the glass, as the renderer already draws it (file → the hook that draws it) */
export const MATCH_VISUALS = ['goal', 'surge', 'floodlights', 'replay'] as const
export type MatchVisual = typeof MATCH_VISUALS[number]
export const VISUAL_DRAWN: Readonly<Record<MatchVisual, {file: string; hook: string}>> = {
  // the roar and the net billowing on a goal the archive records (liveMatch.ts timeline)
  goal: {file: 'lib/life/rush-render/look/stand.ts', hook: 'billow'},
  // the end goes up with the song and the roar (the terrace lifts its arms)
  surge: {file: 'lib/life/rush-render/stage.ts', hook: 'inSong'},
  // the lit bowl at the end of the road and the floodlights over the terrace
  floodlights: {file: 'lib/life/rush-render/stage.ts', hook: 'floodlights'},
  // the night's own recorded pictures, where the archive has a verified link (the watch card)
  replay: {file: 'components/clubs/life/hood/HoodHost.tsx', hook: "k === 'watch'"},
}

export type MatchScene = {hold: {prop: HoldProp; beat: HoldBeat}; act: ActId; visual: MatchVisual}
const S = (prop: HoldProp, beat: HoldBeat, act: ActId, visual: MatchVisual): MatchScene => ({hold: {prop, beat}, act, visual})

/** the matchday chain's scenes play their module's own match activity (the GOLD bible's verb), not a game of the street */
export const MD_SCENE_ACTS: Readonly<Record<string, ActId>> = {
  'md01-turnstile': 'find-my-people', 'md02-green': 'four-sightlines', 'md05-kickoff': 'four-sightlines', 'md08-goal': 'terrace-echo',
  'md16-whistle': 'who-was-there', 'md18-way-out': 'four-journeys', 'md19-morning': 'radio-dial', 'md03-warmup': 'four-sightlines',
  'md04-response': 'terrace-echo', 'md11-halftime': 'late-shift', 'md12-back': 'find-my-people', 'md07-flag': 'four-sightlines',
  'md15-last-stretch': 'four-journeys', 'md06-run': 'four-sightlines', 'md09-argument': 'who-was-there', 'md10-other-end': 'terrace-echo',
  'md13-board': 'kit-detective', 'md17-photo': 'one-exposure', 'md14-three-rows': 'terrace-echo',
}
/** the Hapoel stations that had no game of their own: the moment they are (the two radios, the board; the two gates) */
export const HTA_SCENE_ACTS: Readonly<Record<string, ActId | Readonly<Record<string, ActId>>>> = {
  'hta-how-many': {'dads-radio': 'radio-dial', board: 'programme-hunt', radio: 'radio-dial'},
  'hta-two-gates': {'dads-gate': 'find-my-people', 'friends-gate': 'terrace-echo'},
}

/**
 * Every match scene and its three things. The act is one the scene's ways really play (its own game, or the skill of a
 * way that is played with an ability); the prop goes up on a beat the runtime raises; the visual is drawn.
 */
export const MATCH_SCENES: Readonly<Record<string, MatchScene>> = {
  // the matchday chain: the first day (MD01, 02, 05, 08, 16, 18, 19), then the days that follow
  'md01-turnstile': S('scarf', 'walk-out', 'find-my-people', 'floodlights'),
  'md02-green': S('scarf', 'walk-out', 'four-sightlines', 'floodlights'),
  'md05-kickoff': S('card', 'walk-out', 'four-sightlines', 'surge'),
  'md08-goal': S('scarf', 'goal', 'terrace-echo', 'surge'),
  'md16-whistle': S('scarf', 'full-time', 'who-was-there', 'floodlights'),
  'md18-way-out': S('scarf', 'full-time', 'four-journeys', 'floodlights'),
  'md19-morning': S('card', 'back-in-time', 'radio-dial', 'replay'),
  'md03-warmup': S('scarf', 'walk-out', 'four-sightlines', 'floodlights'),
  'md04-response': S('scarf', 'song', 'terrace-echo', 'surge'),
  'md11-halftime': S('scarf', 'song', 'late-shift', 'floodlights'),
  'md12-back': S('scarf', 'goal', 'find-my-people', 'surge'),
  'md07-flag': S('flag', 'walk-out', 'four-sightlines', 'surge'),
  'md15-last-stretch': S('scarf', 'full-time', 'four-journeys', 'floodlights'),
  'md06-run': S('scarf', 'goal', 'four-sightlines', 'surge'),
  'md09-argument': S('card', 'walk-out', 'who-was-there', 'surge'),
  'md10-other-end': S('scarf', 'song', 'terrace-echo', 'surge'),
  'md13-board': S('card', 'walk-out', 'kit-detective', 'floodlights'),
  'md17-photo': S('scarf', 'full-time', 'one-exposure', 'floodlights'),
  'md14-three-rows': S('banner', 'song', 'terrace-echo', 'surge'),
  // the nine big nights (heist.ts): the archive's night, so the goal itself where the record has one
  'the-way-in': S('scarf', 'goal', 'pocket-check', 'goal'),
  'no-ticket': S('scarf', 'goal', 'four-sightlines', 'goal'),
  'first-away': S('scarf', 'song', 'terrace-echo', 'goal'),
  'too-dear': S('confetti', 'walk-out', 'coin-count', 'goal'),
  'the-end': S('banner', 'walk-out', 'tifo-mosaic', 'surge'),
  'away-abroad': S('flag', 'song', 'concourse-walk', 'goal'),
  'the-promise': S('scarf', 'goal', 'phone-call', 'goal'),
  'the-new-gate': S('flag', 'walk-out', 'concourse-walk', 'floodlights'),
  'nobody-went-home': S('confetti', 'full-time', 'encore-beat', 'goal'),
  // the Hapoel stations (tracks/hapoel-tel-aviv.ts): the stand, the hall, the stall
  'hta-how-many': S('scarf', 'goal', 'radio-dial', 'surge'),
  'hta-another-home': S('scarf', 'song', 'terrace-echo', 'replay'),
  'hta-cup-stall': S('scarf', 'full-time', 'coin-count', 'replay'),
  'hta-two-gates': S('scarf', 'song', 'terrace-echo', 'surge'),
  'hta-sixteen-years': S('scarf', 'goal', 'four-sightlines', 'goal'),
  'hta-four-days': S('flag', 'full-time', 'find-my-people', 'floodlights'),
  'hta-the-double': S('scarf', 'song', 'drum-tempo', 'goal'),
}
export const isMatchScene = (id: string | null | undefined): boolean => !!id && id in MATCH_SCENES
/** the words of the thing he holds up, as the card goes up (`story.hold.<prop>`) */
export const holdWord = (id: string | null | undefined): string | null => (id && MATCH_SCENES[id] ? `story.hold.${MATCH_SCENES[id]!.hold.prop}` : null)
/**
 * He holds it up now: on a match scene at the barrier, while the card is up or he leads the song, or at full time.
 * (The goal raises it already, in the stand, for anyone with the scarf: `stage.ts`.)
 */
export const raiseNow = (o: {open: string | null | undefined; lifting: boolean; chanting: boolean; fullTime: boolean}): boolean =>
  isMatchScene(o.open) && (o.lifting || o.chanting || o.fullTime)

/* ———————————————————— C · the whole day ———————————————————— */

export const DAY_PHASES = ['arrival', 'gate', 'place', 'stand', 'full-time', 'back-in-time'] as const
export type DayPhase = typeof DAY_PHASES[number]
/** what plays a phase: a step of the way, the gate beat, the concourse and the barrier, the live match or the night's film,
 *  the whistle and the way out, the morning paper with the archive's row (or the stub kept for a night it does not hold) */
export type DayBy = 'road' | 'gate-beat' | 'concourse' | 'live' | 'film' | 'whistle' | 'paper'
export type DayBeat = {phase: DayPhase; by: DayBy}

/** the big nights whose stand is a film of its own (an away pen, a cup final far from home: the home stand cannot stand in) */
export const NIGHT_FILMS: Readonly<Record<string, string>> = {'first-away': 'first-away', 'too-dear': 'cup-final'}
/**
 * The one big night that is not yet the whole day, because its canon decides otherwise and only the owner can change a
 * canonical choice: "the night you choose: the club, or the promise" (young.ts). Its chapter ends at home, so on the ways
 * that go to the final he reaches the gate and the night is not held in the stand; on the promise he does not go. Open
 * for the owner (rule life-matchday-day). Every way of every other big night is the whole day.
 */
export const CANON_AWAY: Readonly<Record<string, readonly string[]>> = {'the-promise': ['the-final', 'the-promise', 'both-halves']}

type NightLike = Pick<Mission, 'id' | 'kind' | 'day' | 'template' | 'converge' | 'approaches'>
const reachesGround = (m: NightLike, approach: string): boolean => {
  const a = m.approaches.find(x => x.id === approach)
  return !!a && (a.steps.some(s => s.do === 'reach' && s.at === 'ground') || (m.converge.do === 'reach' && m.converge.at === 'ground'))
}
/** the chapter ends at the ground, so the night is held at the barrier and lived (job.ts → endsInside) or filmed */
const endsAtGround = (m: NightLike): boolean => m.converge.do === 'reach' && m.converge.at === 'ground'

/**
 * The day of a big night on one way of it, phase by phase, in the order he lives them. A phase the game does not play on
 * that way is missing from the list (the test holds every list to `DAY_PHASES`).
 */
export function nightDay(m: NightLike, approach: string): DayBeat[] {
  const out: DayBeat[] = []
  if (m.kind !== 'main' || m.day !== 'matchday' || !m.template || !reachesGround(m, approach)) return out
  // the road to the ground: the way's steps and the road's hitch (heist.ts → withRoad), walked to the gate
  out.push({phase: 'arrival', by: 'road'})
  // he reaches the ground: the gate beat (cinema/gate.ts: the chapter's own, else the stand's gate on the night's route)
  out.push({phase: 'gate', by: 'gate-beat'})
  if (!endsAtGround(m)) return out
  const film = NIGHT_FILMS[m.id]
  if (film) {
    // an away pen, a cup final far away: the stand is the night's film, from the gate to the whistle
    out.push({phase: 'place', by: 'film'}, {phase: 'stand', by: 'film'}, {phase: 'full-time', by: 'film'})
  } else {
    // under the stand and up through the tunnel to his place at the barrier (concourse.ts, job.ts → barrierSpot)
    out.push({phase: 'place', by: 'concourse'})
    // the archive's night lived goal by goal from the barrier (liveMatch.ts); the card, the song, the camera are his
    out.push({phase: 'stand', by: 'live'})
    // the whistle (liveMatch.ts → chapterEnd 'full-time') and the way out
    out.push({phase: 'full-time', by: 'whistle'})
  }
  // the morning after: the paper with the archive's row of the night (feel/session.ts), the clipping, the stub
  out.push({phase: 'back-in-time', by: 'paper'})
  return out
}

/** the matchday chain's first day, phase by phase: the big night it follows is the arrival, then the chain's own scenes */
export const MD_CHAIN: readonly {phase: DayPhase; mission: string}[] = [
  {phase: 'arrival', mission: 'the-way-in'},
  {phase: 'gate', mission: 'md01-turnstile'},
  {phase: 'place', mission: 'md02-green'},
  {phase: 'stand', mission: 'md05-kickoff'},
  {phase: 'stand', mission: 'md08-goal'},
  {phase: 'full-time', mission: 'md16-whistle'},
  {phase: 'full-time', mission: 'md18-way-out'},
  {phase: 'back-in-time', mission: 'md19-morning'},
]
/** the night a back-in-time scene goes back to: the morning after the chain's first day reads the first night's record */
export const BACK_IN_TIME: Readonly<Record<string, string>> = {'md19-morning': 'the-way-in'}

/**
 * The lines a big night's aftermath card adds for the way out and the day after: what the person said at the end, now
 * that the night itself ends at the ground (the chapter is held at the barrier and finishes at the whistle).
 */
export const DAY_AFTER: Readonly<Record<string, string>> = {
  'no-ticket': 'story.s.no-ticket.home',
  'nobody-went-home': 'story.s.nobody-went-home.after',
}
export const dayLines = (mission: string): string[] => (DAY_AFTER[mission] ? [DAY_AFTER[mission]!] : [])
