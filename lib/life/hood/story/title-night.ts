/**
 * LIFE · the hood — THE TITLE NIGHT (owner decision 22.12.2026, rule docs/rules/life-title-night-2000.md). Pure.
 *
 * Hapoel Tel Aviv's station 11B-a (`hta-four-days`, `tracks/hapoel-tel-aviv.ts`): the small ground in the Hatikva quarter
 * where a draw is enough. The night is in the game. The end going over the fence onto the grass, in the closing minutes and
 * before the whistle (the archive's order), is seen only as the crowd moving (the end's surge and its roar), and he never
 * goes with it: the one beside him keeps him where he is, as a beat of its own, and then the whistle. No fight is seen or said.
 *
 * The three lines of rule life-matchday-day, as this station plays them:
 *  A. the flag held up as he reaches the ground and again at the whistle; a challenge (the ways' own games: Dad's taped
 *     watch found in the crowd, the sightlines from the away end's top step once he is there; a missed game is the way's
 *     fail state); the whistle as the match's own moment (the station is held at the barrier, `HELD_STATIONS`, so the
 *     archive's night is lived from there to full time);
 *  B. the night's own duty before leaving (`TITLE_DUTY`): the strap of Dad's watch is gone, and he tapes it, because the
 *     watch is how he finds Dad in that crowd ("you know my watch"); no other night asks for it;
 *  C. the whole day, phase by phase (`matchday-day.ts → nightDay`, which lives a held station like a big night), back in
 *     time through the archive's row of the night, which reaches the story only as the station's night
 *     (`lib/clubs/life/tracks.ts → trackNights`, the Fitter's gate): the date, the score and the ground are the row's.
 *
 * The beat is a state the match moves through (`titleTick`), never a timer: it reads the match clock, which stands still
 * while he is paused, in a menu or in a word, so nothing is lost there; it plays once (its phase is kept in the life's
 * flags, `keptFlag`, so a load brings back the phase of that save and a quit leaves nothing running); and the whistle
 * waits for it while he is in the ground.
 */
import type {PersonId} from '../types'
import type {PickupKind} from '@/lib/life/rush/level'
import type {Mission} from './types'
import {chapterEnd, minuteAt, type ChapterEnd} from '../liveMatch'

export const TITLE_NIGHT = 'hta-four-days'

/**
 * The club stations held at the barrier for the live match to the whistle, like a big night (`job.ts → holdsAtBarrier`):
 * their last step is the ground itself (`tracks/build.ts`), not a word with the giver at home.
 */
export const HELD_STATIONS: ReadonlySet<string> = new Set([TITLE_NIGHT])

/**
 * Who keeps him out when the end goes over the fence, by the one his way went with (the way's first talk, else the giver:
 * the same company the matchday card names), where he stays, and the line said as the beat.
 */
export const KEPT_OUT: Readonly<Partial<Record<PersonId, {at: 'fence' | 'stand'; line: string}>>> = {
  dad: {at: 'fence', line: 'story.s.hta-four-days.kept.dad'},
  mate: {at: 'stand', line: 'story.s.hta-four-days.kept.mate'},
}

/** the one his way went with: its first talk, else the person who gave it */
export const companyOn = (m: Pick<Mission, 'giver' | 'approaches'>, approach: string | null | undefined): PersonId => {
  const t = m.approaches.find(a => a.id === approach)?.steps.find(s => s.do === 'talk')
  return (t && t.do === 'talk' ? t.who : m.giver) as PersonId
}

/** the beat on a title night: who keeps him back, where, and the line (null: not this night, or nobody named) */
export function keptBack(m: Pick<Mission, 'id' | 'giver' | 'approaches'> | null | undefined, approach: string | null | undefined): {by: PersonId; at: 'fence' | 'stand'; line: string} | null {
  if (!m || m.id !== TITLE_NIGHT) return null
  const by = companyOn(m, approach), k = KEPT_OUT[by]
  return k ? {by, ...k} : null
}
/** what he sees first, as the end spills onto the grass (a line of its own, before anybody speaks) */
export const KEPT_SEE_LINE = 'story.s.hta-four-days.kept.see'
/** the beat's two moments on the match clock (minutes): the end spills onto the grass, then the one beside him speaks.
 *  Both come before the whistle (the archive: the end went over before full time), and the whistle waits for them. */
export const KEPT_SEE_MINUTE = 87, KEPT_SAY_MINUTE = 88
/** the beat's phase in the life's flags: nothing yet, seen (the end has spilled), saying (the line is open), said (the
 *  word is over: HoodHost's endTalk writes it). A reload while the line is open finds `saying` and opens it again. */
export const keptFlag = (mission: string) => `title:kept:${mission}`
export type KeptPhase = 'seen' | 'saying' | 'said'
export const keptPhase = (flags: Readonly<Record<string, unknown>>, mission: string): KeptPhase | null => {
  const v = flags[keptFlag(mission)]; return v === 'seen' || v === 'saying' || v === 'said' ? v : null
}

/**
 * One look at the held title night (HoodHost, while the chapter is held): what the beat does now and whether the chapter
 * ends. `playing` false (paused, the map, the bag, a word, a film): nothing moves, and the clock it reads has not moved
 * either. `busy` (a game or a film over the street): the beat waits. The whistle waits for the line while he is in the
 * ground; walking out is still walking out (`left`), and no beat is owed to the street.
 */
export function titleTick(o: {phase: KeptPhase | null; sec: number; seconds: number; sent: number; total: number; outFor: number; inGround: boolean; playing: boolean; busy: boolean}): {phase: KeptPhase | null; do: 'see' | 'say' | null; end: ChapterEnd | null} {
  if (!o.playing) return {phase: o.phase, do: null, end: null}
  const minute = minuteAt(o.sec, o.seconds)
  const d = o.busy || !o.inGround || o.phase === 'said' ? null : !o.phase ? (minute >= KEPT_SEE_MINUTE ? 'see' as const : null) : o.phase === 'saying' || minute >= KEPT_SAY_MINUTE ? 'say' as const : null
  const phase: KeptPhase | null = d === 'see' ? 'seen' : d === 'say' ? 'saying' : o.phase
  // the line is said in this look: the chapter goes on until the word is over
  if (d === 'say') return {phase, do: d, end: null}
  const end = chapterEnd({sec: o.sec, seconds: o.seconds, sent: o.sent, total: o.total, outFor: o.outFor})
  return {phase, do: d, end: end === 'full-time' && o.inGround && phase !== 'said' ? null : end}
}

/** the company that meets him at the ground (the lads, on the away end's top step), by who it is, and the line said there:
 *  beside him from his arrival. Dad meets him at the barrier (his watch found in the crowd). */
export const MEETS_AT_GROUND: Readonly<Partial<Record<PersonId, string>>> = {mate: 'story.s.hta-four-days.view'}
/** the line said where the way's company meets him at the ground (null: this way meets him at the barrier); the way's
 *  game opens when it has been said, not at the word at home, which is only the invitation */
export const arrivalLine = (m: Pick<Mission, 'id' | 'giver' | 'approaches'> | null | undefined, approach: string | null | undefined): string | null =>
  m?.id === TITLE_NIGHT && m.approaches.some(a => a.id === approach) ? MEETS_AT_GROUND[companyOn(m, approach)] ?? null : null
/** the meeting at the ground in the life's flags: `met` (they are beside him, the line is owed: a reload opens it again)
 *  and `viewed` (the line is said, and the way's game has opened) */
export const metFlag = (mission: string) => `title:met:${mission}`
/** the view line still owed where the lads met him (null: not met, or already said) */
export const viewOwed = (flags: Readonly<Record<string, unknown>>, m: Pick<Mission, 'id' | 'giver' | 'approaches'> | null | undefined, approach: string | null | undefined): string | null =>
  m && flags[metFlag(m.id)] === 'met' ? arrivalLine(m, approach) : null

/** who stands beside him now on a title night (null: nobody is brought): from the ground for a way met there, from the
 *  barrier otherwise, and to the whistle; the one his way went with, the same company the beat and the card name */
export function besideNow(m: Pick<Mission, 'id' | 'giver' | 'approaches'> | null | undefined, approach: string | null | undefined, o: {met: boolean; held: boolean; over: boolean}): PersonId | null {
  if (!m || m.id !== TITLE_NIGHT || o.over) return null
  return o.held || (o.met && !!arrivalLine(m, approach)) ? companyOn(m, approach) : null
}

/** rule B on this night: the duty before leaving, the first step of every way (the strap of Dad's watch, taped at home) */
export const TITLE_DUTY: {do: 'collect'; at: 'home'; item: PickupKind} = {do: 'collect', at: 'home', item: 'tape'}

/** what the title night never says or shows: a fight beat, a weapon, an injury, the police, the word for the invasion */
export const NO_FIGHT = /\b(fight|fought|fist|punch|brawl|riot|violen|blood|hurt|injur|wound|stab|knife|baton|police|stone|bottle|throw|thrown|attack|beat(en|ing)? (up|him|them)|kick(ed|ing)? (him|them|a man)|invasion|invade)/i
