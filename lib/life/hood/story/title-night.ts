/**
 * LIFE · the hood — THE TITLE NIGHT (owner decision 22.12.2026, rule docs/rules/life-title-night-2000.md). Pure data.
 *
 * Hapoel Tel Aviv's station 11B-a (`hta-four-days`, `tracks/hapoel-tel-aviv.ts`): the small ground in the Hatikva quarter
 * where a draw is enough. The night is in the game; the end going over the fence onto the grass is seen only as the crowd
 * moving, and he never goes with it: on each way the one beside him keeps him where he is. No fight is seen or said.
 *
 * The three lines of rule life-matchday-day, as this station plays them:
 *  A. the flag held up as he reaches the ground with the end in song (`matchday-scenes.ts → PROPS`, the arrival beat), a
 *     challenge (the little ground fills before kick-off; the find-my-people and terrace-echo games of its ways), and the
 *     song as the match's own moment (a stand station is not held at the barrier, so the whistle is told, not drawn);
 *  B. the night's prep is who he goes with (Dad's hand among the Gate 7 men, or the lads on the away end's steps);
 *  C. the whole day, phase by phase (`TITLE_DAY`), back in time through the archive's row of the night, which reaches the
 *     story only as the station's night (`lib/clubs/life/tracks.ts → trackNights`, the Fitter's gate): the date, the score
 *     and the ground are the row's, never these words'.
 */
import type {PersonId} from '../types'
import type {Need} from './heist'
import type {DayPhase} from './matchday-day'

export const TITLE_NIGHT = 'hta-four-days'

/** where he is when the end goes over the fence, way by way, who keeps him there, and the line the card says it in */
export const KEPT_OUT: Readonly<Record<string, {at: 'fence' | 'stand'; by: PersonId; line: string}>> = {
  crowd: {at: 'fence', by: 'dad', line: 'story.s.hta-four-days.whistle.crowd'},
  'the-steps': {at: 'stand', by: 'mate', line: 'story.s.hta-four-days.whistle.the-steps'},
}

/** rule B on a station: what the night's week is about, answered by the way he takes (who comes) */
export const TITLE_LEAD: Need = 'people'

/** rule C: the day of the night as the station plays it, phase by phase, and what plays each */
export const TITLE_DAY: readonly {phase: DayPhase; by: string}[] = [
  // across town to the quarter: the way's first talk (Dad at home, or the lads), then the road to the ground
  {phase: 'arrival', by: 'story.s.hta-four-days.crowd'},
  // the little ground fills before kick-off: the gate beat of the canon's gate (7 with Dad, 5 with the lads)
  {phase: 'gate', by: 'story.o.reach.ground'},
  // his place: by the fence left of the gate, or the away end's top step, found by the way's own game
  {phase: 'place', by: 'story.s.hta-four-days.the-steps'},
  // the draw, lived with the end in song, the flag up (rule A)
  {phase: 'stand', by: 'story.hold.flag'},
  // the whistle and the title: the end over the fence, he stays (`KEPT_OUT`), then Dad's last line
  {phase: 'full-time', by: 'story.s.hta-four-days.end'},
  // the archive's row of the night on the aftermath card and the paper the morning after
  {phase: 'back-in-time', by: 'story.archive.paper'},
]

/** what the title night never says or shows: a fight beat, a weapon, an injury, the police, the word for the invasion */
export const NO_FIGHT = /\b(fight|fought|fist|punch|brawl|riot|violen|blood|hurt|injur|wound|stab|knife|baton|police|stone|bottle|throw|thrown|attack|beat(en|ing)? (up|him|them)|kick(ed|ing)? (him|them|a man)|invasion|invade)/i
