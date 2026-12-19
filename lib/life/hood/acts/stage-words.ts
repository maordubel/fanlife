/**
 * LIFE · the hood — the words of THE ACT'S STAGE and of the shell's own buttons (owner, 19.12.2026): where he is, said on
 * the intro over the playfield ("At the kiosk"), and the lines the shell used to carry as English in its component
 * (Assist, the pause card, Resume, the poster). English here; `i18n/he.json` and `i18n/el.json` carry them in his language.
 */
import {GUIDE_WORDS} from './guide-words'
import {BOARD_WORDS} from './board-words'

export const STAGE_WORDS: Record<string, string> = {
  ...GUIDE_WORDS,
  ...BOARD_WORDS,
  'story.act.set.home': 'At home', 'story.act.set.flat': 'In his flat', 'story.act.set.kiosk': 'At the kiosk', 'story.act.set.school': 'At school',
  'story.act.set.pitch': 'On the pitch', 'story.act.set.ground': 'On the terrace', 'story.act.set.corner': 'At the corner', 'story.act.set.street': 'In the street',
  'story.act.set.bus': 'At the bus stop', 'story.act.set.hall': 'In the hall', 'story.act.set.shop': 'In the shop', 'story.act.set.office': 'At the office',
  'story.act.set.workshop': 'In the workshop', 'story.act.set.cafe': 'At the café',
  'story.act.shell.assist': 'Assist', 'story.act.shell.assist-aria': 'Assist · {what}', 'story.act.shell.help-aria': 'Pause and show how to play',
  'story.act.shell.paused': 'Paused · how to play', 'story.act.shell.how': 'How to play', 'story.act.shell.resume': 'Resume',
  'story.act.shell.save': 'Save the moment', 'story.act.shell.saving': 'Preparing…', 'story.act.shell.saved': 'Save again', 'story.act.shell.save-again': 'Try saving again',
  'story.act.shell.poster': 'Matchday · memories', 'story.act.shell.where': 'Where',
  'story.act.first-touch.lead': 'Flick into the space ahead of the moving runner. Lead your pass so you reach the same spot together.',
}
