/**
 * LIFE · the hood — every club station as a MATCHDAY CARD the player lives (the owner's direction, 19.12.2026: "The score
 * already happened. The player decides where they stood, who stood beside them, what they knew, and what it cost them").
 *
 * The stations themselves are the directors' book's (`tracks/<club>.ts`); this file gives each of them what the spec asks
 * of every fixture, as data over the one writer the hood already has (`remember.ts`, `feel/voice.ts`):
 *   · a way is a route, and every route leaves its own picture: the aftermath card says what THAT way left (`ways`);
 *   · a missed night still has its scene: when he carries on after the slip (`story:witness:<id>`, miss.ts), the card
 *     says where he was instead and who told him (`missed`), never a generic fail;
 *   · every answer comes back: what he chose at the turn is what he says to himself as he takes the club's next station
 *     (`back`), and the last station's answer is what he carries onto the European away day with Dad (`last-away`),
 *     the anchor every life ends on (rule life-dad-lives, life-opening-ending-canon).
 * The night's facts (date, opponent, score, ground, scorers) are never written here: they are the archive's, released
 * through the spoiler gate and the live match (`lib/clubs/life/tracks.ts → TRACK_FACTS`). Words are the club's own story
 * objects (the programme, the chalk, the tape, the postcards); a place is named only where the club's sourced world file
 * names it (Panathinaikos: the avenue, and its ultras' gate, filled in from the club's gate table as `{ultras}` (cinema/gate.ts
 * → CLUB_GATES: Gate 13, owner-confirmed 19.12.2026); a line never carries the number itself). GOLD EXTRA (owner calls 19.12.2026 §1): new lines, no history changed.
 */
import {witnessFlag} from '../miss'
import type {StoryState} from '../types'
import {TRACKS} from './index'
import {stationId} from './build'

export type StationScene = {
  /** way id → the aftermath that way leaves (the card's first line, in place of the station's own) */
  ways: Readonly<Record<string, string>>
  /** the scene of the night he missed and carried on from (only on a station that can be missed) */
  missed?: string
  /** answer id → what he says to himself as he takes the next station (the last station: the away day with Dad) */
  back: Readonly<Record<string, string>>
}

export const TRACK_SCENES: Readonly<Record<string, StationScene>> = {
  /* ── Hapoel Petah Tikva: the boy who learned the stands from the radio, then from the tunnel ── */
  'hpt-scarf': {ways: {tune: 'You found the frequency yourself. Dad let you keep the dial.', mum: 'Three on the sofa. Mum asked who the tall one was and nobody minded.'},
    back: {lower: 'Last time I turned it down to hear. Tonight nobody turns anything down.', chair: 'I pulled the chair in close last time. Tonight there are no chairs.', mum: 'Mum had the middle of the sofa. Tonight she asked me to tell her everything.'}},
  'hpt-final': {ways: {tickets: 'The tickets went through the gate in your hand. Dad kept the stubs in his wallet.', 'low-kid': 'The boy behind you saw it all. His father nodded at you on the way out.'},
    missed: 'You came up the stairwell into the noise. The boy behind you showed you the header with his head.',
    back: {straighten: 'Dad straightened that ticket for me. I still have the crease.', 'keep-it': 'I held that ticket the whole night. My hand remembers it.'}},
  'hpt-clippings': {ways: {'match-two': 'Two cuttings, the same numbers. You found the one in the wrong place.', 'ask-dad': 'Dad read it out. You cut along the lines yourself.'},
    back: {'paste-one': 'There is a gap in the album, waiting for the away night.', letter: 'The other cutting is in a letter now. Somebody far away knows too.'}},
  'hpt-rotterdam': {ways: {wait: 'The kiosk set ran late. You heard the end before you got home.', promise: 'You kept your word at home. Dad told you the end at the door.'},
    back: {'blank-note': 'A blank note in my pocket. Tonight I fill it in.', 'wait-on': 'I stayed till it was said, last time. Tonight I want to see it.'}},
  'hpt-but-we-won': {ways: {lead: 'You led the way in. Dad followed two steps behind and said nothing, on purpose.', 'with-friend': 'You stood with your friend. You saw half, and heard all of it.'},
    missed: 'The first one went in while you were still at the corner. You got the rest from the stand.',
    back: {tiptoe: 'I went up on my toes that night. I still do it, at every big one.', 'stay-low': 'I stayed down with him. We saw it from the gap between two coats.'}},

  /* ── AEK: two sides of a programme ── */
  'aek-empty-side': {ways: {pencil: 'A pencil from the kiosk. You wrote small so the white side stayed white.', mate: 'You went up together. He held the programme; you held the place.'},
    back: {'give-pencil': 'He still has my pencil. Tonight he owes me the score.', 'keep-pencil': 'The pencil is in my pocket. The white side is waiting.'}},
  'aek-other-room': {ways: {now: 'You ran it in through the door. Half right, all loud.', verify: 'You checked with next door first. You said it once, and it was true.'},
    missed: 'Tea came first. Next door had it before you; they told you on the stairs, and they were right.',
    back: {'tell-now': 'Last time I said it before I knew it. Tonight I will see it first.', 'wait-for-it': 'I waited to be sure, last time. Tonight there is no waiting.'}},
  'aek-leaves-early': {ways: {'keep-seat': 'You kept the seat to the last kick. His coat stayed on the back of it.', 'leave-with-him': 'You walked out with him. The roar followed you both down the road.'},
    missed: 'You were still in the queue when the roar came through the wall. Inside, a stranger showed you which end.',
    back: {'hold-seat': 'I held the seat. Tonight I hold the programme.', 'walk-out': 'I walked out with him once. He says he owes me a whole match.'}},
  'aek-return-it': {ways: {fold: 'Folded in two. One crease, two names.', tear: 'Torn down the middle. Half in his pocket, half in yours.'},
    back: {halves: 'Half a programme in a drawer. He has the other half, somewhere.', whole: 'The programme is whole. It waited for her.'}},
  'aek-six-results': {ways: {'fold-six': 'A sheet in six squares on the kitchen table. She filled the first one.', 'old-programme': 'The old programme came down from the shelf. She asked about the white side.'},
    back: {'home-first': 'She marked the home one first. I take that with me.', 'away-first': 'She marked the away one first. Like me, she says.'}},

  /* ── Hapoel Tel Aviv: the roof at seven (its other stations are told back by canon.ts) ── */
  'hta-the-roof': {ways: {ladder: 'One hand on the ladder and one on the story. How it ended, nobody has said to this day.', tape: '{mate} counted to two hundred and forty. The last hundred with his eyes shut.'},
    back: {tell: 'I told Dad I was the aerial. Ever since, when the radio crackles, he looks at me.', rain: 'I said it was only rain. He hung up his coat, then mine, and never asked why mine was wetter.'}},

  /* ── Panathinaikos: a page of circles, from the avenue to the phone ── */
  'pao-circle': {ways: {'start-again': 'A fresh page. Dad drew the circle; you wrote the rest.', copy: 'You copied Dad’s circle. He let you keep his pencil.'},
    back: {'keep-page': 'The page from the away night is in my pocket. One circle on it.', 'throw-it': 'I threw the page away. The neighbour kept a copy. I can’t forget that.'}},
  'pao-the-roof': {ways: {ladder: 'One hand on the ladder and one on the story. How it ended, nobody has said to this day.', tape: '{mate} counted to two hundred and forty. The last hundred with his eyes shut.'},
    back: {tell: 'I told Mum about the roof. She dried my hair and did not speak for two days.', rain: 'I said it was only the rain. She hung my trousers from the aerial.'}},
  'pao-first-to-see': {ways: {rail: 'At the rail under Gate {ultras} before the start. A wall of green behind you.', rows: 'The note went down the rows and came back with every mark on it.'},
    missed: 'You were still on the Gate {ultras} stairs for the third. A man two rows down held up three fingers until you saw.',
    back: {'his-hand': 'I guided his hand to the circle. Tonight he guides nothing; he only watches.', 'whole-page': 'I gave him the whole page. He still keeps it in his coat.'}},
  'pao-the-chair': {ways: {turn: 'You turned the chair. He saw the end for himself, and nobody had to say it.', front: 'You told it to the end. The pencil stayed on the table: nothing to circle.'},
    back: {'turn-chair': 'I turned a chair for someone once. Tonight somebody turns one for me.', 'tell-him': 'I told a whole night to the man behind me. I tell things now.'}},
  'pao-dads-seat': {ways: {'his-card': 'You were still looking for the seat, his card in your hand, when the whole row stood up.', early: 'You were in before anyone. The seat wasn’t even warm when the whole row stood up.'},
    back: {'his-row': 'I sat in Dad’s seat once. Tonight nobody may know my seat.', 'with-mates': 'I left Dad’s seat empty once, for my mates. Tonight it is one mate and one coat.'}},
  'pao-other-side': {ways: {'with-him': 'You and {mate} stood in the wrong crowd with the right scarf. Only the two of you knew.', 'alone-early': 'You were there long before {mate}, sweating like a man with a secret.'},
    back: {fever: 'I once said I had a fever. Tonight it is true, and so has everyone.', 'one-button': 'I opened one button once. Tonight the coat stays at home.'}},
  'pao-first-look': {ways: {steady: 'You held him steady in the crush. He saw it, and you saw him see it.', 'front-place': 'He had the front place. He told you the final all the way home.'},
    back: {'hold-on': 'I held him up. He calls me first now, every time.', 'give-place': 'I gave him my place. Tonight he keeps his promise.'}},
  'pao-call-me': {ways: {'wait-call': 'The phone rang and he was shouting before you said a word.', broadcast: 'The kiosk radio on the avenue. You had it a breath before he did.'},
    missed: 'The kiosk shutter came down at the anthem. He rang from his friend’s and told it twice, once for each of you.',
    back: {'tell-him': 'I told him I already knew. He laughed. He still rings first.', 'let-him-tell': 'I let him tell it. He has told it every year since.'}},
  'pao-same-coat': {ways: {'by-train': 'You sat across from {mate} the whole line and never looked at him. Your shoulders were shaking.', strangers: 'Two strangers in one row, with one smile and one bad idea about a coat.'},
    back: {'hold-breath': 'I held my breath across a whole city once. Today, with Dad, I breathe.', 'leave-open': 'I left the coat open that night. Today Dad does up my top button.'}},

  /* ── Olympiacos: the fold ── */
  'oly-fold': {ways: {'with-dad': 'You walked up with him. The fold was the first thing he taught you.', kiosk: 'The ticket from the kiosk, then his fold. It never tore.'},
    back: {book: 'Under the heavy book it stayed flat. I know where it lives.', coat: 'It lived in the coat pocket. The coat still smells of that night.', give: 'Dad kept it for me. He knows where.'}},
  'oly-dont-throw': {ways: {'open-hand': 'You waited with your hand out. He put it there himself.', 'old-ticket': 'You swapped tickets. Yours is folded better. His is newer.', 'let-him': 'He kept it in his pocket. You saw him check it twice.'},
    back: {wait: 'I waited with him, last time. Tonight he waits with me.', swap: 'He has my old ticket. Tonight he brings it.', pocket: 'He kept his ticket. Tonight he unfolds it.'}},
  'oly-unfold': {ways: {screen: 'Back at the screen for the turn. The room went up with you in it.', corridor: 'You sat with the kid in the corridor. You heard it through the door, together.', phone: 'On the phone outside. Every goal came down the line as a shout.'},
    missed: 'You came back after extra time. The kid had kept your chair, and told you the turn in the right order.',
    back: {corridor: 'I followed him into the corridor. Now he follows me.', screen: 'I stayed with the screen. Next time I stay with him.'}},
  'oly-may-slot': {ways: {'swap-evening': 'You swapped the evening and told your friend straight. Nobody waited.', 'friend-watch': 'He watched at your friend’s. You rang at the whistle.'},
    missed: 'The evening was not closed in time. Somebody waited at the door; the boy told you how it went from the stairs.',
    back: {'invite-now': 'I asked him first and closed the evening after. He remembers who asked.', 'after-closing': 'I closed the evening first. He remembers he had to wait.'}},
  'oly-hands-up': {ways: {stand: 'The stand. You lifted him and the whole end lifted with you.', home: 'Home, with everyone. The room was louder than the radio.'},
    back: {'let-him-see': 'I lifted him to see it. On the away day, Dad doesn’t need lifting. He needs a hand.', describe: 'He told me the end, that night. On the away day, Dad tells me his.'}},

  /* ── Atalanta: two drawings in one pocket ── */
  'ata-first-page': {ways: {draw: 'You drew it from memory at the kitchen table. The posts were too close.', shoulders: 'On his shoulders the whole way. Your drawing is of the top of everyone’s head.'},
    back: {'add-his': 'He added his line to my drawing. I still can’t tell which is whose.', 'keep-mine': 'I kept my drawing as it was. His is still in the other pocket.'}},
  'ata-other-city': {ways: {platform: 'You read the platform from his message. He was already waving.', 'meeting-point': 'A meeting point anyone could find. Three strangers found it too.'},
    missed: 'You found each other only at half-time, by the stairs, out of breath. The first half was his to tell.',
    back: {photo: 'I sent him a photo. He sent back the other half of the stand.', voice: 'I sent him my voice. He played it back to me at full volume.'}},
  'ata-the-window': {ways: {whistle: 'You lined the two sets up by the whistle. Nothing slipped.', phone: 'Just the phone. You heard his room and he heard yours.'},
    missed: 'It reached him from you before his set got there. He muted it, and made you tell the end anyway.',
    back: {talk: 'I talked through the whole of it. This time I listen.', listen: 'We listened, both of us, a street apart. This time we are in one room.'}},
  'ata-dont-throw': {ways: {unfold: 'You opened one fold. The page still had the semi drawn on it.', sit: 'You sat with him and said nothing. He unfolded it himself.'},
    back: {'give-back': 'I gave the page back. He brings it to every big one.', 'paste-in': 'The page is in my notebook, crease and all.'}},
  'ata-third-drawing': {ways: {'three-views': 'Three views of the evening. The boy drew the fourth.', cover: 'The old page as the cover. The boy asked who drew it first.'},
    back: {'child-draws': 'The boy drew the last one. On the away day I draw nothing; I keep the pencil for Dad.', photograph: 'I took a photo of it. On the away day I take none.'}},

  /* ── Celtic: the page from the family ── */
  'cel-folding-chair': {ways: {'stand-here': 'In at his side. He showed you where your feet go.', kiosk: 'The ticket on the way, then his side. He tapped the stub twice.'},
    back: {'by-what-i-saw': 'I filed it by what I saw. Tonight I see from somebody else’s seat.', 'family-page': 'It went next to the family’s page. Tonight I start a new one.'}},
  'cel-two-names': {ways: {pair: 'You paired the seats by need. The old man had the door, the young one the window.', 'promised-seat': 'You kept the seat you promised. He rang you first after.'},
    missed: 'Somebody waited at the corner longer than you said. He told you the match from the window seat on the way back.',
    back: {'seat-the-late-one': 'I sat the late one by me. He rings me now before anyone.', 'keep-the-seat': 'I kept the promised seat. The late one found his own, and forgave me.'}},
  'cel-postcard': {ways: {record: 'A phonecard and a payphone. Half the message got through, the good half.', mix: 'Your friend’s voice and yours on one call. Dad heard both and laughed.'},
    missed: 'The kiosk shut. You rang from a stranger’s phone; he held it out so Dad could hear the singing.',
    back: {short: 'I kept the call short. Tonight I want to say everything.', whole: 'I said everything down the line. Tonight I say it to his face.'}},
  'cel-way-home': {ways: {'ask-three': 'You asked three people. The third one had seen him at the bar.', address: 'You gave the driver the address. A postcard came a week later.'},
    missed: 'The bus left with a seat still empty. He came home by post, a card with three words on it.',
    back: {'wait-with-him': 'I waited with him once and nearly missed the bus. On the away day I wait for Dad.', 'give-address': 'I gave the address and went. On the away day nobody is left behind.'}},

  /* ── St. Pauli: the letter upside down ── */
  'stp-backwards': {ways: {'glue-lines': 'You matched the letters by the glue lines. One went in upside down anyway.', 'read-aloud': 'Dad read it out backwards first, then the right way. You laughed at both.'},
    back: {'letter-upside-down': 'The upside-down letter is mine. I put it on everything.', 'straighten-it': 'I straightened it. Dad said a sign can be right and still be ours.'}},
  'stp-ink-runs': {ways: {stencil: 'Paint and the stencil. The rain ran your letter into the next one.', 'skip-letter': 'You skipped a letter and made it in time. Everybody read the word anyway.'},
    missed: 'Extra time started while the ink was still wet. You heard the end from the workshop door, poster in your hands.',
    back: {'skip-a-letter': 'I skipped a letter once. Tonight the sign is whole.', 'finish-it': 'I finished it in the rain. It still hangs, smeared.'}},
  'stp-low-window': {ways: {grips: 'You changed grips and kept the cloth high. Your arms shook for a day.', 'far-holder': 'One signal to the far holder and the sign dipped just in time.'},
    missed: 'The sign slipped. Nobody behind saw the goal; the kid under it told you about the legs jumping.',
    back: {'lower-it': 'I lowered the sign for a kid once. Tonight he holds it.', 'hold-it': 'I held it up. The kid saw legs. That counts, he says.'}},
  'stp-black-card': {ways: {cut: 'Two cards, cut along the fold. One for the workshop, one for you.', fold: 'Folded, whole. It went flat under the stencils.'},
    back: {'two-postcards': 'Two cards. The kid from the window has the other one.', 'keep-whole': 'The poster is whole. Tonight it goes up again.'}},
  'stp-next-hands': {ways: {'let-him': 'You let him call it. He called it late and it was right.', sign: 'Paper to sign. Two pairs of inky fingers on one sheet.'},
    back: {'up-now': 'He called it up. On the away day, Dad calls it.', 'down-now': 'He called it down. On the away day, Dad says when.'}},

  /* ── Partizan: the chalk ── */
  'par-chalk': {ways: {stones: 'Stones on the kitchen floor. You moved them as the radio said.', 'ask-dad': 'Dad showed you. His chalk, your hand.'},
    missed: 'Tea came before the stones were set. Dad set them out after, one by one, and told you each goal as he went.',
    back: {'mark-it-myself': 'I marked it myself. Tonight I keep the chalk in my pocket.', 'mark-it-together': 'We marked it together. Tonight he holds the chalk.'}},
  'par-empty-side': {ways: {'leave-room': 'You left room on the board. The empty side looked at you all week.', letter: 'You wrote him a letter. He answered in chalk on the board.'},
    back: {'leave-his-word': 'His word stayed on the board. Tonight he rubs it out himself, or not.', 'explain-it': 'I explained one game isn’t a tie. Tonight I find out if I was right.'}},
  'par-when-to-cheer': {ways: {board: 'Both results on the board. The sum was there, in chalk.', aloud: 'You explained it out loud. He listened with his arms crossed.'},
    missed: 'It got dark before the board was done. Dad lit a match and read you the two numbers.',
    back: {'say-it': 'I said it out loud, last time. Tonight I let the board say it.', 'mark-it': 'I marked it on the board. Tonight the chalk is shaking.'}},
  'par-after-the-lead': {ways: {'rub-out': 'You chose a line to rub out. Dad blew the dust off your hand.', circle: 'You circled a line. Dad drew a second circle round yours.'},
    back: {'chalk-back': 'I gave the chalk back. Years on, he still has it.', 'chalk-hidden': 'I hid the chalk in the album. Years on, he still asks.'}},
  'par-you-explain': {ways: {'give-chalk': 'You gave him the chalk. He drew it wrong and you let him finish.', 'two-columns': 'Two columns, his and theirs. He got it on the second try.'},
    back: {'stop-correcting': 'I let him get it wrong once. On the away day, Dad gets it wrong and I say nothing.', 'keep-correcting': 'I corrected him. On the away day, Dad corrects me.'}},

  /* ── Fenerbahçe: the other end of the line ── */
  'fen-busy-line': {ways: {tune: 'Batteries in, tuned, told. You got the first goal word for word.', 'own-up': 'You admitted you missed the name. The neighbour liked you for it.'},
    missed: 'Kick-off came through the wall before the radio did. The neighbour told you the first one himself, through the door.',
    back: {'only-what-i-heard': 'I told only what I heard. Tonight I tell what I see.', 'a-guess': 'I guessed a name once. It is still the family joke.'}},
  'fen-agreed-ring': {ways: {'three-sounds': 'Three sounds for him: the turnstile, the hush, the roar that never came.', describe: 'You told it in words. He drew two zeros while you talked.'},
    back: {'in-sounds': 'I gave him the night in sounds. Now I record them.', 'in-words': 'I gave him the night in words. Now he wants a tape.'}},
  'fen-side-a': {ways: {cut: 'You cut the silences and left every word of Dad’s.', 'leave-room': 'You left room on the tape. The stand filled it.'},
    missed: 'Kick-off, and the tape was still blank. Your friend recorded the first goal off his set and sent it on.',
    back: {'long-message': 'A long message on side A. Side B is for tonight.', 'only-the-whistle': 'Only the whistle on side A. Tonight I leave it running.'}},
  'fen-breaths': {ways: {'between-kicks': 'Both of them on the line between kicks. Nobody hung up.', 'hand-the-line': 'You handed the line to Dad. He held it like a ticket.'},
    missed: 'The line dropped before the last kick. You heard the end through the neighbour’s wall, like when you were small.',
    back: {quiet: 'We said nothing on the line. Tonight I say it.', describe: 'I described every kick. Tonight Dad describes his night.', 'give-dad-the-line': 'I gave Dad the line. Tonight he gives it back.'}},
  'fen-dads-side': {ways: {record: 'A line from each neighbour. Two speeds, one comeback.', neighbours: 'The neighbours went first. Dad came in at the end, out of breath.'},
    back: {'the-stand-first': 'The stand first on the tape. The neighbour rang before I could ask.', 'the-stand-last': 'The stand last on the tape. The neighbour waited for it.'}},
  'fen-unsent': {ways: {'call-now': 'You rang him back at once. He picked up on the first ring.', knock: 'You knocked the next morning. He had the kettle on.'},
    back: {'on-the-phone': 'I gave the neighbour back his zeros on the phone. On the away day I give Dad mine face to face.', 'in-the-kitchen': 'The card went back in his kitchen. On the away day I bring Dad a card of my own.'}},

  /* ── Raja: the postcards ── */
  'raj-stamp': {ways: {stamp: 'A card and a stamp. You drew what only somebody here could see.', 'by-hand': 'Sent home with a friend. It got there before you.'},
    back: {'by-post': 'The card went by post. Two will arrive together.', 'by-hand': 'The card went by hand. She answered early.'}},
  'raj-empty-bench': {ways: {stay: 'You stayed to the end. The second card is drawn from the stand.', 'early-bus': 'You took the early bus with the ones who needed you. You drew the second card through the window.'},
    missed: 'The winner came while you were running for the last bus. The driver turned the radio up for all of you.',
    back: {'to-the-end': 'I stayed to the end. Tonight I go early, for someone.', 'leave-early': 'I left early for the others. Tonight I stay.'}},
  'raj-two-sides': {ways: {relay: 'Relayed through two people. The card came back with every name.', 'corner-for-home': 'A corner left for whoever was home. Somebody filled it in a different pen.'},
    missed: 'Somebody waited longer than you said. They signed anyway, and told you the score off the radio in the queue.',
    back: {'a-voice-on-the-phone': 'One signature came by voice. The boy marked its place.', 'a-corner-for-home': 'A corner was left for home. It was filled.'}},
  'raj-after-a-loss': {ways: {'pick-a-moment': 'You picked a moment from the three cards. The pen stayed closed a long time.', 'let-dad': 'Dad started it. You finished his sentence.'},
    back: {'his-line-too': 'Dad has a line on that card. Tonight I hear his voice.', 'only-mine': 'The card was only mine. Tonight I share it.'}},
  'raj-changed-hand': {ways: {record: 'The tape first, then her voice. You pressed record yourself.', 'her-choice': 'She chose the card. It was the first one you ever sent.'},
    missed: 'It kicked off before the tape was in. She told it into the machine afterwards, in her own words.',
    back: {'her-voice': 'Her voice on the tape. On the away day I bring it for Dad to hear.', 'both-voices': 'Both voices on the tape. On the away day we add Dad’s.'}},

  /* ── Zrinjski: two witnesses ── */
  'zri-through-the-window': {ways: {map: 'You walked it and mapped it. The paper got soft at the folds.', ask: 'You asked where he stopped. He pointed without looking.'},
    back: {'where-he-stopped': 'I drew it where he said. The map is a bookmark now.', 'my-own-answer': 'I drew it where I thought. He never corrected it.'}},
  'zri-six-marks': {ways: {sync: 'One clap and the two recordings lined up. Six marks, one clock.', voice: 'He found his own voice on the recording. He played it twice.'},
    missed: 'Dark came and the clips still did not line up. He told you the goals in order over the phone, counting on his fingers.',
    back: {'send-first': 'I sent mine first. Now he sends his before I ask.', 'wait-to-be-asked': 'I waited to be asked. He asked.'}},
  'zri-which-cup': {ways: {unpick: 'You unpicked the title strip only. The rest of the banner never knew.', 'friend-shows': 'A friend showed you the seam. Your stitches are the crooked ones.'},
    missed: 'The cloth tore at the strip. A friend held the two halves up for the photo anyway.',
    back: {'patch-it': 'A patch on the banner. It’s in the September photo.', 'turn-the-seam': 'The seam turned. You can’t see it unless you know.'}},
  'zri-the-coat': {ways: {stay: 'You handed him the coat and stayed. The second half was yours alone.', 'walk-him': 'You walked him home as you promised. You heard the turn from his doorstep.', 'radio-outside': 'By the radio outside. Every goal came out of a car window.'},
    missed: 'You heard it from the stairs. A steward let you stand at the top for the last one.',
    back: {'hand-him-the-coat': 'I gave him his coat. He came back for the photo.', 'go-with-him': 'I went with him. We argue about it still.'}},
  'zri-two-witnesses': {ways: {'two-sided': 'A two-sided card. His memory on one side, yours on the other.', 'a-line-each': 'A line from each. Neither of you crossed the other out.'},
    back: {'no-verdict': 'We never settled it. On the away day, Dad and I leave it open too.', 'settle-it': 'We settled it. On the away day I let Dad be right.'}},
}

/** the shared chapters every club lives (club-agnostic, the club's own night through the Fitter): the night he missed
 *  and carried on from still has its scene, said by whoever was there; names are the hood's ({neighbour}, {mate}) */
export const SHARED_MISSED: Readonly<Record<string, string>> = {
  'her-seat': 'You found her row as the stand sat back down. {neighbour} told you the goal with both hands, and saved you the soup.',
  'lead-the-way': 'You heard it go in from the turnstiles. Inside, the little ones told you about it all the way up the steps.',
  'their-banner': 'Their lookout saw you, and you walked home empty-handed. {mate} told the story better than it went, and you let him.',
  'f04-round': 'The end came through the shut gate. A steward told you the score through the bars, and Dad believed you, every word.',
  'f09-place': 'Somebody waited longer than you said. They kept your place anyway, and told you how it went before you sat down.',
  'f17-almost': 'You came in for the last minutes. {mate} had kept your place, and told you the rest on the way out.',
  'local-oly': 'The roar came while you were counting change. The man at the stall told you the kicks off his fingers, one by one.',
}

const wayKey = (id: string, way: string) => `story.m.${id}.aftermath.way.${way}`
const missedKey = (id: string) => `story.m.${id}.aftermath.missed`
const backKey = (id: string, choice: string) => `feel.cb.${id}.${choice}`

/** the words (English source; he/el in `lib/life/hood/i18n`) */
export const SCENE_WORDS: Record<string, string> = Object.fromEntries(Object.entries(TRACK_SCENES).flatMap(([id, s]) => [
  ...Object.entries(s.ways).map(([w, v]) => [wayKey(id, w), v]),
  ...(s.missed ? [[missedKey(id), s.missed]] : []),
  ...Object.entries(s.back).map(([c, v]) => [backKey(id, c), v]),
]).concat(Object.entries(SHARED_MISSED).map(([id, v]) => [missedKey(id), v])))

type S = Pick<StoryState, 'flags' | 'keeps'>
/** the aftermath line that knows how he lived it: the missed night first, then the way he took (remember.ts) */
export const TRACK_MEMORIES: readonly {key: string; when: (s: S) => boolean; to: string}[] = [
  ...Object.keys(SHARED_MISSED).map(id => ({key: `story.m.${id}.aftermath`, when: (st: S) => st.flags[witnessFlag(id)] !== undefined, to: missedKey(id)})),
  ...Object.entries(TRACK_SCENES).flatMap(([id, s]) => [
  ...(s.missed ? [{key: `story.m.${id}.aftermath`, when: (st: S) => st.flags[witnessFlag(id)] !== undefined, to: missedKey(id)}] : []),
  ...Object.keys(s.ways).map(w => ({key: `story.m.${id}.aftermath`, when: (st: S) => st.flags[`track:${id}:way`] === w, to: wayKey(id, w)})),
])]

/** the station after each one in its track; the last station's answer is carried to the away day with Dad */
const NEXT: Readonly<Record<string, string>> = Object.fromEntries(TRACKS.flatMap(t => t.stations.map((s, i) => [stationId(t, s), t.stations[i + 1] ? stationId(t, t.stations[i + 1]!) : 'last-away'])))
/** echoes further on than the next station (the two-city audit, 20.12.2026): the page kept from the first circle comes back
 *  when he makes room for the next one, the goal missed from the stairs comes back at the turned chair, and the piece on
 *  the corner wall when he walks up alone to Dad's seat */
const LATER: readonly {mission: string; when: (s: StoryState) => boolean; key: string; en: string}[] = [
  {mission: 'pao-the-chair', when: s => s.flags[witnessFlag('pao-first-to-see')] !== undefined, key: 'feel.cb.pao-first-to-see.missed', en: 'I missed one from the stairs once. Tonight I keep the chair turned, so nobody does.'},
  {mission: 'pao-dads-seat', when: s => s.flags['track:pao-wall'] !== undefined, key: 'feel.cb.pao-wall.later', en: 'Our piece is still on the corner wall. Tonight I walk past it on my own.'},
  {mission: 'pao-first-look', when: s => s.flags['track:pao-circle'] === 'keep-page', key: 'feel.cb.pao-circle.keep-page.later', en: 'The page with one circle is still in my coat. Tonight I make room for him.'},
]
for (const l of LATER) SCENE_WORDS[l.key] = l.en
/** a line that names the ultras' gate has a plain twin for a club with no recorded gate number, so it never prints
 *  "Gate " with nothing after it (cinema/gate.ts → CLUB_GATES) */
const PLAIN: Readonly<Record<string, string>> = {
  'story.m.pao-first-to-see.aftermath.way.rail': 'At the rail behind the goal before the start. A wall of green behind you.',
  'story.m.pao-first-to-see.aftermath.missed': 'You were still on the stairs behind the goal for the third. A man two rows down held up three fingers until you saw.',
}
for (const [k, v] of Object.entries(PLAIN)) SCENE_WORDS[`${k}.plain`] = v
/** the key to say: a line naming `{ultras}` swaps to its plain twin when the club has no ultras' gate number */
export const gatedKey = (key: string, ultras: string | null | undefined): string => (!ultras && key in PLAIN ? `${key}.plain` : key)

/** what he says to himself as he takes the next station (feel/voice.ts → CALLBACKS); the further echoes first */
export const TRACK_CALLBACKS: readonly {mission: string; when: (s: StoryState) => boolean; key: string}[] = [...LATER.map(({mission, when, key}) => ({mission, when, key})), ...Object.entries(TRACK_SCENES).flatMap(([id, s]) =>
  Object.keys(s.back).map(c => ({mission: NEXT[id]!, when: (st: StoryState) => st.flags[`track:${id}`] === c, key: backKey(id, c)})))]
