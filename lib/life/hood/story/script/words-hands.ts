/**
 * LIFE · the hood — the words of THE ACT SHELL and the close-up acts (round 4, group hands). The shell's own lines
 * (watch, play, the countdown's GO, the HUD's readouts, the result), each act's goal in six words or fewer for the intro
 * (`.do`), the one number that mattered (`.stat`), and how the act changes the story, as a human line per flag value
 * (`.story.<value>`). English only; said like a mate, not a manual.
 */
const act = (id: string, w: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(w).map(([k, v]) => [`story.act.${id}.${k}`, v]))

import {BIBLE_ACT_WORDS} from './words-bible'
import {ARC_ACT_WORDS} from './words-arcs'
import {STAGE_WORDS} from '../../acts/stage-words'
import {MINI_ACT_WORDS} from './words-minis'

export const HANDS_WORDS: Record<string, string> = {
  // his father's pace on any day but the one with the telephone (cards.ts PLAIN)
  'story.act.dads-pace.walk.do': 'Walk at his pace', 'story.act.dads-pace.walk.scene': 'A street, two of them side by side, one slower.',
  'story.act.dads-pace.walk.hint.walk': '“No hurry. We’ve got the whole street.”',
  'story.act.dads-pace.walk.detail': 'Tap once each time his foot lands. Too early and you’re ahead of him. Too late and you’re behind.',
  ...BIBLE_ACT_WORDS,
  ...ARC_ACT_WORDS,
  ...MINI_ACT_WORDS,
  ...STAGE_WORDS,
  // the shell
  'story.act.shell.play': 'Play', 'story.act.shell.go': 'Go',
  'story.act.shell.retry': 'Retry', 'story.act.shell.balls': '{n} balls left', 'story.act.shell.versus': 'You {n}, him {of}', 'story.act.shell.secs': '{n} seconds left', 'story.act.shell.count': '{n} of {of}',
  'story.act.shell.progress': '{n}% there', 'story.act.shell.streak': '×{n}', 'story.act.shell.stars': '{n} of 3 stars',
  'story.act.story.clean': 'That’s how it happened, and that’s how it’ll be told.', 'story.act.story.scrappy': 'It happened. Not smooth, but it happened.', 'story.act.story.missed': 'It didn’t come off. On we go.',

  // the close-up acts: the intro's goal, the number that mattered, the story line per flag value
  ...act('radio-dial', {do: 'Tune in the match', stat: 'Best signal {n}%',
    'story.clear': 'You found the match on your own. Dad hears the kick-off.', 'story.with-mum': 'Mum held the aerial. You heard it together.', 'story.hiss': 'Only hiss. You learn the score from the street.'}),
  ...act('phone-call', {do: 'Dial the number in time', stat: 'Dialled in {n} s',
    'story.early': 'You got through early. A place is kept for you.', 'story.late': 'Late, but they answered. Last place on the list.', 'story.missed': 'The line rang out. Nobody picked up tonight.'}),
  ...act('packet-open', {do: 'Peel it, sort the new ones', stat: 'New for the album: {n}',
    'story.careful': 'Opened clean. The packet goes in the shoebox too.', 'story.torn': 'You tore it. Nobody cares, the stickers are fine.'}),
  ...act('sticker-triangle', {do: 'Check the backs, paste it straight', stat: 'Fakes caught: {n}',
    'story.some': 'You caught the fake. The swap stays fair.', 'story.none': 'You took every card on trust. The album will tell.'}),
  ...act('coin-count', {do: 'Coins on the sill. Enough?', stat: '{n} of {of} counted',
    'story.some': 'Short. Now you know exactly how much.', 'story.none': 'It is all there. The shirt is yours.'}),
  // the plain tables (story/script/cards.ts → PLAIN): `.match.*` and `.page.*` stand in for the act's own words
  ...act('kit-detective', {'match.do': 'Same mark, same tray', 'match.touch': 'Tap a card, then the tray with its mark.', 'match.scene': 'Cards on a table above three trays', 'match.detail': 'Every card carries a mark. Put it in the tray that carries the same one. You can tap or drag.', 'story.paired': 'Everything where it belongs.', 'story.mixed': 'A couple landed wrong. You put them right.'}),
  ...act('programme-hunt', {'page.title': 'The small print', 'page.do': 'Find the pencil mark on the page', 'page.touch': 'Move the lens slowly. Hold it over the mark.', 'page.scene': 'A printed page and a glass loupe on a table', 'page.detail': 'Somebody marked one line in pencil. Rest the lens over it, then choose the slip that carries the same mark.', 'story.caught': 'There it is, black on white.', 'story.caught-late': 'You read it twice. The second time it was clear.', 'story.slipped': 'The line slipped past you. Not this time.'}),
  ...act('kit-detective', {do: 'Sort each one to its pile', stat: 'Mistakes: {n}',
    'story.yes': 'Honest piles. Nobody is short-changed.', 'story.no': 'Mum’s change got mixed in. She will notice.',
    'story.paid': 'The debt is paid first. You sleep better.', 'story.owed': 'The debt waits another week.',
    'story.genuine': 'The real one goes in the box. He will know.', 'story.copy': 'A copy in the box. It looks right from here.', 'story.none': 'Nothing chosen. The stall closes.',
    'story.worker': 'The quiet one gets the keys. Good call.', 'story.talker': 'The talker gets the keys. We will see.'}),
  ...act('spot-the-shirt', {do: 'Find the real shirt', stat: 'Picked on go {n}',
    'story.real': 'You spotted the real one. The seller nods.', 'story.fooled': 'The copy fooled you. It still feels like yours.'}),
  ...act('programme-hunt', {do: 'Loupe over it. Find the seam.', stat: 'Found in {n} s',
    'story.matched': 'The seam matches. The photo is real.', 'story.second-look': 'Second look, right answer.', 'story.unseen': 'The seam stayed hidden.'}),
  ...act('drawer-pull', {do: 'Pull on the count', stat: 'Pulls: {n}',
    'story.stub': 'An old ticket stub was in there.', 'story.badge': 'A pin badge was in there.', 'story.photo': 'A photo from the old ground was in there.', 'story.pennant': 'A folded pennant was in there.'}),
  ...act('pocket-check', {do: 'Pack what you need', stat: '{n} of {of} in the pocket',
    'story.token': 'You took what they gave you. It goes with you.', 'story.light': 'Travelling light. Only what you need.', 'story.short': 'Something is missing. You’ll find out on the way.'}),
  ...act('three-yeses', {do: 'Give each job a yes', stat: '{n} of {of} said yes',
    'story.some': 'Yeses in ink. The hall opens Tuesday.', 'story.none': 'No yes tonight. Ask again tomorrow.'}),
  ...act('one-exposure', {do: 'Frame everyone. One shot.', stat: '{n} of {of} in the frame',
    'story.whole': 'Everyone in, eyes open. The photo goes on the wall.', 'story.blinked': 'Someone blinked. It is still the photo.', 'story.cropped': 'Someone is cut off. They will say so for years.'}),
  ...act('ticket-desk', {do: 'Written or just said?', stat: 'Mistakes: {n}',
    'story.some': 'The book is straight. Every promise in its place.', 'story.none': 'Nothing sorted. The queue grumbles.'}),
  ...act('print-room', {do: 'Pull the ink through', stat: '{n}% inked',
    'story.clean': 'A clean print. It goes up first.', 'story.patchy': 'Patchy, but it says what it says.'}),
  ...act('fanzine-deadline', {do: 'Cut lines. Keep the source.', stat: '{n} lines, {of} fit',
    'story.kept': 'It fits, and the source stays in.', 'story.cut': 'You cut the source. Someone will ask where it came from.'}),
  // the intro's goal for the acts the other groups draw (six words at most; theirs win where they write one)
  'story.act.first-touch.do': 'Give it, and go', 'story.act.terrace-echo.do': 'Get them all on their feet', 'story.act.last-bus.do': 'Catch the last one home',
  'story.act.shirt-rescue.do': 'Carry them there, all of them', 'story.act.banner-crew.do': 'Pull together, get it up', 'story.act.penalty-wall.do': 'One touch, first to five',
  'story.act.find-my-people.do': 'Find your people', 'story.act.tile-flick.do': 'Flick it nearest the wall', 'story.act.lost-scarf.do': 'Loop, pull, tie it',
  'story.act.four-journeys.do': 'Get there in time', 'story.act.late-shift.do': 'Each slip to its tray', 'story.act.who-was-there.do': 'Remember who stood where',
  'story.act.tifo-mosaic.do': 'Match the plan', 'story.act.four-sightlines.do': 'Let every small one see',
}
