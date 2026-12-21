/**
 * LIFE · the hood — the words of the day of the match (`matchday-day.ts`, `matchday-scenes.ts`, rule life-matchday-day).
 * English; Hebrew and Greek in `i18n/he.json` / `i18n/el.json`. No club, no date, no score, no digit.
 */
export const MATCHDAY_DAY_WORDS: Readonly<Record<string, string>> = {
  // A · the thing he holds up on a match scene (only what the figure draws in his hands: rush-render/held.ts)
  'story.hold.scarf': 'Scarf over your head. Up with the whole end, on the count of three.',
  'story.hold.flag': 'The flag in both hands. Up with the whole end, on the count of three.',
  'story.hold.card': 'The card comes down the row. Up with the whole end, on the count of three.',
  // C · the day after no-ticket, one word for each way of living it
  'story.s.no-ticket.home-dad': '“Through the front, the two of us. My father never once took me like that.”',
  'story.s.no-ticket.home-radio': '“Heard it all on the crate, did you? Next time we go together, through the front.”',
  // the old step on the night nobody went home (the ground is the chapter's last step, so the way starts at the kiosk)
  'story.s.nobody-went-home.step': '“Your old step is still there. Nobody stands on it. Go on.”',
}
