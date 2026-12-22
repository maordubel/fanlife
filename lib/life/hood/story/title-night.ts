/**
 * LIFE · the hood — THE TITLE NIGHT (owner decision 22.12.2026, rule docs/rules/life-title-night-2000.md). Pure data.
 *
 * Hapoel Tel Aviv's station 11B-a (`hta-four-days`, `tracks/hapoel-tel-aviv.ts`): the small ground in the Hatikva quarter
 * where a draw is enough. The night is in the game; the end going over the fence onto the grass is seen only as the crowd
 * moving (the end's surge and its roar at the whistle), and he never goes with it: the one beside him keeps him where he
 * is, as a beat of its own before the aftermath card. No fight is seen or said.
 *
 * The three lines of rule life-matchday-day, as this station plays them:
 *  A. the flag held up as he reaches the ground and again at the whistle; a challenge (the ways' own games: Dad's taped
 *     watch found in the crowd, the sightlines from the away end's top step; a missed game is the way's fail state); the whistle as the match's own moment (the station is held at the barrier,
 *     `HELD_STATIONS`, so the archive's night is lived from there to full time);
 *  B. the night's own duty before leaving (`TITLE_DUTY`): the strap of Dad's watch is gone, and he tapes it, because the
 *     watch is how he finds Dad in that crowd ("you know my watch"); no other night asks for it;
 *  C. the whole day, phase by phase (`matchday-day.ts → nightDay`, which lives a held station like a big night), back in
 *     time through the archive's row of the night, which reaches the story only as the station's night
 *     (`lib/clubs/life/tracks.ts → trackNights`, the Fitter's gate): the date, the score and the ground are the row's.
 */
import type {PersonId} from '../types'
import type {PickupKind} from '@/lib/life/rush/level'
import type {Mission} from './types'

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

/** the beat at the whistle on a title night: who keeps him back and the line (null: not this night, or nobody named) */
export function keptBack(m: Pick<Mission, 'id' | 'giver' | 'approaches'> | null | undefined, approach: string | null | undefined): {by: PersonId; at: 'fence' | 'stand'; line: string} | null {
  if (!m || m.id !== TITLE_NIGHT) return null
  const by = companyOn(m, approach), k = KEPT_OUT[by]
  return k ? {by, ...k} : null
}
/** how long after the whistle the beat comes: the end's surge and the roar first (seconds) */
export const KEPT_BACK_AFTER = 1.4

/** rule B on this night: the duty before leaving, the first step of every way (the strap of Dad's watch, taped at home) */
export const TITLE_DUTY: {do: 'collect'; at: 'home'; item: PickupKind} = {do: 'collect', at: 'home', item: 'tape'}

/** what the title night never says or shows: a fight beat, a weapon, an injury, the police, the word for the invasion */
export const NO_FIGHT = /\b(fight|fought|fist|punch|brawl|riot|violen|blood|hurt|injur|wound|stab|knife|baton|police|stone|bottle|throw|thrown|attack|beat(en|ing)? (up|him|them)|kick(ed|ing)? (him|them|a man)|invasion|invade)/i
