/**
 * LIFE · the hood — the cast book's grown-up people (eighteen on), each given a PRESSURE scene and a PAYOFF, written
 * from their dossiers (what they want, what warms and what cools them) and from THE WORKER's adult screenplay, whose
 * themes they carry to every club: a list is names, not "everyone"; a handover is not a disappearance; a photo is
 * published with consent; a promise has a date; the money in the tin is not all yours.
 */
import {bible, c, d} from './build'
import type {Drama} from './types'

const W = (id: string) => `the-worker:lib/life/content/screenplay/scenes.json#${id}`

export const ARCS_GROWN: readonly Drama[] = [
  /* YOSEF — the voice of the stand: community, founding */
  d('yosef-eight', 'yosef', 26, 33, 'Somebody who comes at eight', [...bible('yosef', 'pressure'), W('U01')], [
    ['yosef', 'We have plenty of people who say “somebody should”. I need somebody who turns up at eight.', 'close'],
    ['hero', 'What’s at eight?'],
    ['yosef', 'Don’t know yet. But if everyone comes at nine we’ll know less.'],
  ], [
    c('kit', 'Take the kit and hand in a list of what’s really there', [['yosef', 'What you haven’t got, don’t write as if we bought it. What’s missing is what a list is for.']], 'You hold the kit list. What’s missing is written as missing.', 'He holds up the list: your handwriting.', {aff: 1, trust: 2, act: 'crate-shift', after: ['Every crate counted and stacked. He read the list twice and changed nothing.', 'Two crates miscounted, caught by you on the second pass.', 'A muddle in the store. You wrote it as a muddle. He respected that.']}),
    c('names', 'Gather volunteers’ names, with their yes', [['yosef', 'Who asked to be called back, and who only listened? Two columns.']], 'Two columns: who said yes, and who only listened.', 'He asks for “the two columns” before hello.', {aff: 1, trust: 2, act: 'who-was-there'}),
    c('near', '“I want to be near this, without a job.”', [['yosef', 'Then be. Not everybody who comes in has to leave carrying a crate.']], 'Near it, without a job. That is allowed.', 'He nods at the chair by the wall: yours.', {aff: 1, trust: 0}),
  ], {needs: {has: ['scene:cb-yosef']}}),
  d('yosef-tomorrow', 'yosef', 36, 48, 'It has to hold tomorrow', [...bible('yosef', 'payoff'), W('N02'), W('Z03')], [
    ['yosef', 'Everyone remembers a different start. Fine. Now it has to hold tomorrow too.'],
    ['yosef', 'Do you want us to grow, or to stay the same?', 'close'],
  ], [
    c('both', '“Both.”', [['yosef', 'Well, at least we’ve found the problem.'], ['n', 'He laughs. Then he writes “both” at the top of the page and underlines it.']], 'You told him the truth: both. It’s on the page.', 'He taps the word “both” on his notebook.', {aff: 2, trust: 2, needs: {has: ['dr:yosef-eight']}}),
    c('name', 'Ask for one concrete thing with a name and a date', [['yosef', 'A name and a date. Good. That’s how it holds.']], 'One promise with a name and a date. You asked for it.', 'He shows you the date, kept.', {aff: 1, trust: 3, act: 'guarantee-sign'}),
    c('fan', 'Say you’ll stay a fan, not a committee', [['yosef', 'Then stay. Committees come and go.']], 'A fan, not a committee. He was glad.', 'He waves you to the stand, not the meeting.', {aff: 1, trust: 1}),
  ], {needs: {has: ['dr:yosef-eight']}}),

  /* FREDDY — the friend from the base: structure, documents */
  d('freddy-structure', 'freddy', 21, 28, 'Structure, not anger', [...bible('freddy', 'pressure'), 'the-worker:lib/life/content/chapter1999basket.ts#seed-gate5'], [
    ['freddy', 'Structure. Not anger. People, roles, money you know where it comes from. It’s boring. The things that hold are always boring.', 'close'],
  ], [
    c('roles', 'Write the roles out with him, boring and all', [['n', 'A table: who, what, by when. It is the dullest page you have ever written. It is still in use years later.']], 'The boring page. It held.', 'He hands you a ruler, deadpan.', {aff: 2, trust: 2, act: 'leaflet-ledger', after: ['Every row filled, nobody down for everything.', 'Two names down for too much. You split it.', 'Gaps everywhere. He said gaps are a plan too.']}),
    c('angry', '“Anger built this place.”', [['freddy', 'Anger lights it. Structure keeps the lights on.']], 'You argued for anger. He argued for the lights.', 'He flicks a light switch at you, grinning.', {aff: 1, trust: 0}),
    c('later', 'Promise to read it tomorrow', [['freddy', 'Tomorrow. Write the hour down, or it isn’t tomorrow.']], 'A tomorrow with an hour on it.', 'He asks what time it is, meaningfully.', {aff: 0, trust: 1}),
  ], {needs: {has: ['scene:cb-freddy']}}),
  d('freddy-document', 'freddy', 32, 41, 'One person, one document', [...bible('freddy', 'payoff'), W('P01'), W('N03')], [
    ['n', 'A bad week for the club. Rumours everywhere.'],
    ['freddy', 'Then we start from one person and one document. What is known. What isn’t yet.', 'close'],
  ], [
    c('check', 'Check before passing anything on', [['freddy', 'This is known. That isn’t yet. Don’t present the second as fact.']], 'You passed on only what was known.', 'He shows you the document first, now.', {aff: 2, trust: 3, act: 'ticket-desk', after: ['Rumour and fact, cleanly apart.', 'One rumour slipped through and was pulled back.', 'Too many voices. You stopped forwarding. That was right too.']}),
    c('ring', 'Ring your dad before the details', [['n', 'Dad picks up on the first ring. “I’m here. Stay on the line a minute.”']], 'You rang your father first.', 'He asks how your dad took it.', {aff: 1, trust: 1, fx: [{bond: 'dad', n: 1}]}),
    c('off', 'Switch the news off for the night', [['freddy', 'I’ll only send you what’s confirmed.']], 'News off. He’ll send only what’s confirmed.', 'He sends one line a day: confirmed.', {aff: 1, trust: 1}),
  ], {needs: {has: ['dr:freddy-structure']}}),

  /* YARON — the friend from the service */
  d('yaron-hands', 'yaron', 21, 30, 'A pair of hands', [...bible('yaron', 'pressure'), W('H03')], [
    ['yaron', 'I didn’t ask for contacts. I asked for a pair of hands. Saturday, eight, moving a flat.', 'close'],
  ], [
    c('come', 'Turn up at eight with your hands', [['n', 'Third floor, no lift, a fridge. He doesn’t say thank you. He buys the food.']], 'Third floor, no lift. You came at eight.', 'He flexes his back at you: the fridge.', {aff: 2, trust: 2, act: 'shirt-rescue'}),
    c('mate', 'Send your mate instead', [['yaron', 'Your mate’s fine. I asked you.']], 'You sent someone else. He noticed.', 'He says your mate’s name, pointedly.', {aff: 0, trust: -1}),
    c('no', '“Not Saturday. Sunday, sure.”', [['yaron', 'Better “no” today than “on my way” till tomorrow. Sunday.']], 'An honest no and a real Sunday.', 'He points at the calendar: Sunday man.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-yaron']}}),
  d('yaron-call', 'yaron', 34, 48, 'The call back', bible('yaron', 'payoff'), [
    ['yaron', 'Remember the fridge? I’ve got a kid moving out now. Third floor again. I’m too old for fridges.', 'smile'],
  ], [
    c('again', 'Turn up again, at eight', [['n', 'His kid, your back, the same kind of fridge. You both laugh on the second landing.']], 'The fridge again, twenty years on.', 'He laughs before he says hello.', {aff: 3, trust: 2, needs: {has: ['dr:yaron-hands']}}),
    c('van', 'Book him a van and two lads', [['yaron', 'You’ve gone posh.'], ['n', 'He’s pleased anyway.']], 'You sorted it with money. He’s pleased anyway.', 'He calls you “the van”.', {aff: 1, trust: 1}),
    c('advice', 'Give advice, not hands', [['yaron', 'I asked for hands.']], 'Advice where hands were asked for.', 'He says thank you, politely, and changes the subject.', {aff: 0, trust: 0}),
  ], {needs: {has: ['dr:yaron-hands']}}),

  /* ASAF — the gate organiser: hands, not shouting */
  d('asaf-hands', 'asaf', 19, 26, 'Not whoever shouts loudest', [...bible('asaf', 'pressure'), W('T01'), 'the-worker:lib/life/content/chapter1996army.ts#asaf-gate5'], [
    ['asaf', 'Here we don’t come to watch a game. We work. Carry, hang, come an hour early. Respect comes later, if at all.', 'close'],
    ['asaf', 'What can you take on and finish?'],
  ], [
    c('sheet', 'Carry the sheet, an hour early', [['asaf', 'I didn’t ask twice. That’s already more than most do on their first night.']], 'An hour early, the sheet on your shoulder.', 'He hands you the sheet’s corner.', {aff: 2, trust: 2, act: 'banner-crew', after: ['The sheet went up level in one go.', 'A sag in the middle, fixed in the second half.', 'It went up crooked. The whole end sang anyway.']}),
    c('names', 'Coordinate who comes, instead of carrying', [['asaf', 'Make sure each one confirmed. Not just read out in a group.']], 'You count the hands now.', 'He asks for your count.', {aff: 1, trust: 2, act: 'who-was-there'}),
    c('fan', '“I haven’t the room for a job.”', [['asaf', 'Then come as a fan. When you can take something on, we’ll talk.']], 'Honest. He’ll ask again one day.', 'He holds out one end of the cloth to you, in case.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-asaf']}}),
  d('asaf-looking', 'asaf', 34, 48, 'They’re looking at you', [...bible('asaf', 'payoff'), W('T03')], [
    ['asaf', 'Look at them.'], ['hero', 'What?'],
    ['asaf', 'They’re waiting for you to tell them what we do. Today I’m helping you.', 'close'],
  ], [
    c('lead', 'Hand out the jobs, ask who can, and do it', [['asaf', 'Now let them work.'], ['hero', 'I already want to fix everything.'], ['asaf', 'Then start with yourself.']], 'You led the end. He stood behind you.', 'He stands a step behind you now.', {aff: 2, trust: 3, needs: {has: ['dr:asaf-hands']}, act: 'tifo-mosaic', after: ['The mosaic came up perfect. He didn’t clap. He nodded.', 'Two blocks wrong. Nobody in the stand noticed.', 'It came up muddled and the stand loved it anyway.']}),
    c('learn', 'Ask to learn one role first', [['asaf', 'That’s a good start. And no, I didn’t demote you. This isn’t the army.']], 'One role, learned properly.', 'He gives you one job, the same one, every week.', {aff: 2, trust: 2}),
    c('pass', 'Find someone younger and hand it on', [['asaf', 'The role moves on. Your years stay.']], 'You handed it on. Your years stay.', 'He points at your successor: your pick.', {aff: 1, trust: 2}),
  ], {needs: {has: ['dr:asaf-hands']}}),

  /* ULI — the driver: who is coming, who is coming back */
  d('uli-list', 'uli', 24, 31, '“Everyone’s fine” is not a list', [...bible('uli', 'pressure'), W('H04'), W('D05')], [
    ['uli', 'I drive. Only if I know who’s coming with me.'], ['hero', 'Everyone’s fine.'],
    ['uli', 'I didn’t ask how they are. Names. And how they get back.', 'close'],
  ], [
    c('list', 'Write the names and the way back', [['uli', 'If somebody stays, he says so. Nobody guesses.']], 'Names, and the way back. He drives.', 'He hands you the passenger list.', {aff: 2, trust: 2, act: 'who-was-there', after: ['Every name, every way back. Not one guess.', 'One name missing a way back, sorted by phone.', 'Two names unknown. He didn’t drive till they were known.']}),
    c('everyone', '“Everyone’s coming. It’ll be fine.”', [['uli', 'That’s not on the bus timetable.']], '“It’ll be fine” is not a list. He didn’t drive.', 'He holds up a blank list at you.', {aff: -1, trust: -1}),
    c('own', 'Say you’ll get back your own way, and how', [['uli', 'An arrangement, not “it’ll be fine”. Good.']], 'Your own way back, said out loud.', 'He asks how you’re getting back, first.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-uli']}}),
  d('uli-left-behind', 'uli', 32, 41, 'Who’s left behind', [...bible('uli', 'payoff'), W('D08')], [
    ['uli', 'Where’s your friend?'], ['hero', 'With everyone.'], ['uli', 'That word again.', 'close'],
  ], [
    c('ring', 'Ring him now, before anyone leaves', [['n', '“I’m by the car. You’re by ‘everyone’.” He was waiting the whole time.']], 'You rang. Nobody left behind.', 'He checks the back seat count with you.', {aff: 2, trust: 2, act: 'phone-call'}),
    c('wait', 'Stay and wait with him by the car', [['uli', 'Ten minutes. Then we look.']], 'You waited by the car with him.', 'He counts you again and leaves the engine off: you wait.', {aff: 1, trust: 2}),
    c('go', 'Assume he’s fine and go', [['n', 'He managed in the end. That doesn’t mean it was fine.']], 'He got home. It wasn’t fine.', 'He counts heads twice when you’re there.', {aff: -1, trust: -2}),
  ], {needs: {has: ['dr:uli-list']}}),

  /* EREZ — the set builder */
  d('erez-kit', 'crowd-erez', 24, 32, 'Show the next one', [...bible('crowd-erez', 'pressure'), W('T01')], [
    ['crowd-erez', 'Everything back in order. Now show the next one where everything is. Nobody hoards know-how so they’ll be needed.', 'close'],
  ], [
    c('show', 'Show the new lad where everything goes', [['n', 'Ten minutes, every shelf, every key. The lad repeats it back. Not one mistake.']], 'The next one knows where everything is. You told him.', 'He tosses you the store key.', {aff: 2, trust: 2, act: 'print-room', after: ['The screen came out clean. The new lad did the second pull himself.', 'Smudged corner. Still went up.', 'Ink everywhere. He laughed for the first time all year.']}),
    c('mine', 'Keep the system in your head', [['crowd-erez', 'Then you can never miss a night.']], 'Only you know where things are. That’s a trap.', 'He asks where the tape is, pointedly.', {aff: 0, trust: -1}),
    c('label', 'Label every shelf', [['crowd-erez', 'Labels. Why didn’t anyone… fine. Labels.']], 'Labels on every shelf.', 'He reads a label out loud as you pass.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-crowd-erez']}}),
  d('erez-last-set', 'crowd-erez', 34, 41, 'The last set', bible('crowd-erez', 'payoff'), [
    ['crowd-erez', 'Last one I build. Hands. Help me take the old one down first — it’s been up since you were a boy.', 'warm'],
  ], [
    c('down', 'Take the old one down with him, carefully', [['n', 'Under the paint, the first coat. Your colours as a boy.']], 'You took down the old set, carefully.', 'He keeps a board of the old set by the door.', {aff: 2, trust: 2, fx: [{keep: 'old-set-board'}]}),
    c('build', 'Just build the new one', [['n', 'Quick and good. The old one goes in a skip.']], 'Quick, good, and the old one gone.', 'He looks at the skip when you pass.', {aff: 0, trust: 1}),
    c('young', 'Bring two young ones to learn it', [['crowd-erez', 'Now you’re talking.']], 'Two young ones learned it.', 'He points at the two young ones, building.', {aff: 2, trust: 2}),
  ], {needs: {has: ['dr:erez-kit']}}),

  /* INBAL — the volunteer at the table */
  d('inbal-handover', 'crowd-inbal', 24, 31, 'A handover, not a disappearance', [...bible('crowd-inbal', 'pressure'), W('U02'), W('U04')], [
    ['crowd-inbal', 'Who keeps the key? Show me where everything is. I don’t read minds.', 'close'],
  ], [
    c('show', 'Open up with her and show her everything', [['crowd-inbal', 'Now I know. Now it isn’t yours, it’s ours.']], 'She knows where everything is now.', 'She has her own key now.', {aff: 2, trust: 2, act: 'late-shift', after: ['Every slip in its tray. She timed it.', 'Two slips in the wrong tray. She found them.', 'Chaos, then order. She did the order.']}),
    c('ask', 'Ask her to take your shift, properly', [['crowd-inbal', 'Did we talk and did I say yes? Then that’s a handover. Not a disappearance.']], 'A proper handover: asked, and agreed.', 'She shows you she said yes, in writing.', {aff: 1, trust: 2}),
    c('vanish', 'Just don’t come next week', [['n', 'She opened alone. Nobody told her where the urn was.']], 'You vanished. She opened alone.', 'She doesn’t look up from the table.', {aff: -1, trust: -2}),
  ], {needs: {has: ['scene:cb-crowd-inbal']}}),
  d('inbal-new-one', 'crowd-inbal', 32, 41, 'First give him a place', [...bible('crowd-inbal', 'payoff'), W('N02')], [
    ['crowd-inbal', 'A new volunteer. Don’t tell him about the old days for an hour.'], ['hero', 'Five minutes?'], ['crowd-inbal', 'First give him a place.', 'close'],
  ], [
    c('place', 'Give him a place and a job', [['n', 'He starts at the table. In half an hour he is telling someone else where the urn is.']], 'He found a place. You gave it.', 'She seats the new ones next to you.', {aff: 2, trust: 2}),
    c('story', 'Tell him one short story first', [['crowd-inbal', 'Short. I’m timing.']], 'One short story, timed.', 'She mimes a stopwatch at you.', {aff: 1, trust: 1}),
    c('hour', 'Tell him all about the old days', [['n', 'He leaves at the break. She looks at you.']], 'He left at the break.', 'She raises her eyebrows.', {aff: -1, trust: -1}),
  ], {needs: {has: ['dr:inbal-handover']}}),

  /* SHANI — the photographer on the trips: consent and credit */
  d('shani-my-photo', 'crowd-shani', 23, 31, 'My photo. Your sentence', [...bible('crowd-shani', 'pressure'), W('J01')], [
    ['crowd-shani', 'My photo. Your sentence. You could have asked.', 'close'],
    ['n', 'Your first piece for the fanzine. Her picture on top, without her name.'],
  ], [
    c('credit', 'Pull it, ask her, and credit her properly', [['crowd-shani', 'Now the credit goes on properly.']], 'Her name under her picture. She noticed.', 'She shows you her next frame first.', {aff: 2, trust: 3, act: 'fanzine-deadline', after: ['Fits the column, credit and all.', 'Cut the wrong line, then the right one.', 'Ran long. You cut your own line, not hers.']}),
    c('memory', 'Run it as “how I remember it”, without the photo', [['crowd-shani', 'Fair. “How I remember it,” not “how it was.”']], 'Your memory, labelled as memory.', 'She lowers the camera: fair.', {aff: 1, trust: 2}),
    c('run', 'Run it as it is', [['crowd-shani', 'Then I don’t ask you next time either.']], 'You used her picture without asking.', 'She keeps the lens cap on as you come.', {aff: -1, trust: -2}),
  ], {needs: {has: ['scene:cb-crowd-shani']}}),
  d('shani-left-behind', 'crowd-shani', 34, 48, 'The ones left behind', bible('crowd-shani', 'payoff'), [
    ['crowd-shani', 'Twenty years I’ve photographed the ones who were there. I want one of the ones who were left behind. Will you stand in it?', 'close'],
  ], [
    c('stand', 'Stand in it, with the ones who didn’t make it that day', [['n', 'A row of people who weren’t there, holding the stubs they never used.']], 'You stood with the ones left behind.', 'She hangs that one in her hall.', {aff: 2, trust: 2, needs: {has: ['dr:shani-my-photo']}, act: 'one-exposure', after: ['Everyone in, the one at the edge too.', 'One head cut. She kept it.', 'Blurred. She called it honest.']}),
    c('find', 'Find her the people', [['n', 'You ring round. Six come. They bring the stubs.']], 'You found her the people.', 'She sends you the print.', {aff: 2, trust: 1}),
    c('no', '“I was always there. It wouldn’t be true.”', [['crowd-shani', 'Good. That’s why I asked you to help, not to pose.']], 'You wouldn’t fake it. She knew.', 'She nods: true.', {aff: 1, trust: 2}),
  ], {needs: {has: ['dr:shani-my-photo']}}),

  /* METUKI — the one with the list */
  d('metuki-in-the-photo', 'metuki', 26, 33, 'This time you’re in it', [...bible('metuki', 'pressure'), W('D01'), W('Y02')], [
    ['metuki', 'Who’s taking the photo?'],
    ['hero', 'This time you’re in it. We’ll find something to rest the camera on.', 'close'],
  ], [
    c('in', 'Put him in the middle', [['metuki', 'Should I bring something?'], ['hero', 'Shoes.'], ['metuki', 'I’ll ask again to be sure.']], 'For once he’s in the photo. In the middle.', 'He shows you the photo on his phone, again.', {aff: 2, trust: 2, act: 'one-exposure'}),
    c('time', 'Fix a time everyone can make', [['n', 'Three days of messages. Everyone comes.']], 'Everyone came, because you waited for everyone.', 'He asks you to fix every time now.', {aff: 1, trust: 2}),
    c('as-is', 'Take it with whoever’s here', [['n', 'He takes it. He isn’t in it.']], 'He took it. He isn’t in it. Again.', 'He holds up the camera, smiling a little.', {aff: 0, trust: 0}),
  ], {needs: {has: ['scene:cb-metuki']}}),
  d('metuki-promise', 'metuki', 34, 48, 'A promise, not a reminder', [...bible('metuki', 'payoff'), W('I03')], [
    ['metuki', 'I thought today I was in. You told me.', 'close'],
    ['n', 'A guest wants to play. There’s one place.'],
  ], [
    c('keep', 'Keep him in, and add another game for the guest', [['metuki', 'Thanks for remembering.'], ['hero', 'It was a promise, not a reminder.']], 'You kept his place. A promise, not a reminder.', 'He brings two pairs of boots now, just in case.', {aff: 3, trust: 3, act: 'combo-two'}),
    c('ask', 'Ask him if he’d swap — and accept a no', [['metuki', 'I want to play today. I got ready for it.'], ['n', 'You keep what you agreed.']], 'You asked, he said no, you kept your word.', 'He ticks something on his list: you asked.', {aff: 1, trust: 2}),
    c('swap', 'Swap him without asking', [['metuki', 'I’m going home. You sort out the arrangements.']], 'You swapped him without asking. He went home.', 'He keeps his distance.', {aff: -2, trust: -2}),
  ], {needs: {has: ['dr:metuki-in-the-photo']}}),

  /* ROMA — the host abroad */
  d('roma-one-not-three', 'roma', 23, 31, 'One, not three', [...bible('roma', 'pressure'), W('E02')], [
    ['roma', 'We’ve sorted somewhere to sleep. It says here “it’ll be fine”.'], ['hero', 'That’s not an address?'],
    ['roma', 'Fine, I’ll take it on. Who can help?', 'close'],
  ], [
    c('one', 'Host one guest, with your home agreeing', [['roma', 'One, not three. Understood.']], 'One guest, asked, agreed.', 'He brings one guest at a time now.', {aff: 2, trust: 2, act: 'keepsake-give'}),
    c('find', 'Find another host and make sure he said yes', [['roma', 'One whole yes. Rare. Hold on to it.']], 'A whole yes, found.', 'He calls you “the yes man”.', {aff: 1, trust: 2, act: 'phone-call'}),
    c('no', 'Say now that you can’t', [['roma', 'Good that you said before they reached the doorstep.']], 'An early no. Better than a late yes.', 'He shows you one finger: an early no.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-roma']}}),
  d('roma-two-things', 'roma', 32, 48, 'Two things can be true', [...bible('roma', 'payoff'), W('C03'), W('Q05')], [
    ['n', 'A city abroad, a long way from {stadium}. The night is over.'],
    ['roma', 'We lost, didn’t we.', 'close'],
  ], [
    c('glad', '“I’m still glad I came.”', [['roma', 'Two things can be true.']], 'Lost, and glad you came. Both true.', 'He says “two things” when he sees you.', {aff: 2, trust: 2, needs: {has: ['dr:roma-one-not-three']}}),
    c('life', 'Talk about life, not the game', [['roma', 'Do we meet without a game too?'], ['hero', 'If you can talk about something else.'], ['roma', 'I can learn.']], 'You talked about life. He’s learning.', 'He asks about your life first now.', {aff: 2, trust: 1}),
    c('guest', 'Keep his guest out of your article', [['roma', 'He came as my friend, not as your article.'], ['n', 'You put the notebook away.']], 'His friend stayed a friend, not a story.', 'He introduces you to his friends without warning them.', {aff: 1, trust: 3}),
  ], {needs: {has: ['dr:roma-one-not-three']}}),

  /* AZOULAY — the rival fan who feeds you */
  d('azoulay-plate', 'fan-azoulay', 22, 30, 'A plate after a derby', bible('fan-azoulay', 'pressure'), [
    ['n', 'The other lot’s café, the morning after the derby with {derby}. He’s behind the counter. He saw your scarf.'],
    ['fan-azoulay', 'Sit. You lost or you won, you still eat. Eat.', 'warm'],
  ], [
    c('eat', 'Sit and eat', [['n', 'He talks about his team the whole time. You talk about yours. Neither listens. The food is very good.']], 'Breakfast with the enemy. Very good.', 'He puts a plate down before you order.', {aff: 2, trust: 1, act: 'cup-table'}),
    c('banter', 'Bet him a breakfast on the next derby', [['fan-azoulay', 'Done. Loser pays, winner shuts up.']], 'A derby bet: loser pays, winner shuts up.', 'He mimes zipping his mouth at you.', {aff: 1, trust: 1, fx: [{flag: 'bet:azoulay', v: true}]}),
    c('leave', 'Leave: not their café', [['fan-azoulay', 'Your loss. The eggs are neutral.']], 'You left. The eggs were neutral.', 'He waves a spatula at you.', {aff: 0, trust: 0}),
  ], {needs: {has: ['scene:cb-fan-azoulay']}}),
  d('azoulay-bad-day', 'fan-azoulay', 31, 37, 'His bad day', bible('fan-azoulay', 'payoff'), [
    ['n', 'His team went down. The café is half empty. He’s wiping the same table.'],
    ['fan-azoulay', 'Go on. Say it. You earned it.', 'close'],
  ], [
    c('eat', 'Say nothing. Sit and order', [['n', 'He brings two plates and sits down with you.']], 'You didn’t say it. He sat down with you.', 'He sits with you on bad days now.', {aff: 3, trust: 2, needs: {has: ['dr:azoulay-plate']}}),
    c('say', 'Say it, once, with a grin', [['fan-azoulay', 'Fair. Once.']], 'Once, with a grin. Fair.', 'He grins first now.', {aff: 1, trust: 1}),
    c('rub', 'Rub it in', [['n', 'He serves you, silently.']], 'You rubbed it in. He served you silently.', 'He serves you fast and turns away.', {aff: -2, trust: -1}),
  ], {needs: {has: ['dr:azoulay-plate']}}),

  /* EREZ FROM AWAY — the dry rival */
  d('erez-away-stats', 'fan-erez-haifa', 22, 30, 'The dry rival', bible('fan-erez-haifa', 'pressure'), [
    ['fan-erez-haifa', 'You sing like you’re winning. (beat) You aren’t.', 'close'],
  ], [
    c('sing', 'Sing louder', [['fan-erez-haifa', '…that’s not an argument.'], ['n', 'He’s smiling, though.']], 'You out-sang him.', 'He holds up a number at you; you sing.', {aff: 1, trust: 0, act: 'terrace-echo'}),
    c('numbers', 'Argue numbers back', [['n', 'Twenty minutes of numbers. You both enjoy it more than the game.']], 'Twenty minutes of numbers, enjoyed.', 'He has a new number for you every time.', {aff: 2, trust: 1}),
    c('ignore', 'Ignore him', [['fan-erez-haifa', 'Expected.']], 'He expected that.', 'He raises one eyebrow, dry as ever.', {aff: 0, trust: 0}),
  ], {needs: {has: ['scene:cb-fan-erez-haifa']}}),
  d('erez-away-penalty', 'fan-erez-haifa', 31, 37, 'Five a side', bible('fan-erez-haifa', 'payoff'), [
    ['fan-erez-haifa', 'Five a side, your lot against mine. Penalties decide. (beat) You lose.', 'smile'],
  ], [
    c('take', 'Take the last penalty', [['n', 'He dives the wrong way. He says it was statistically the right way.']], 'The last penalty was yours.', 'He mimes diving the wrong way.', {aff: 2, trust: 1, act: 'penalty-wall', after: ['Top corner. He applauded, drily.', 'In off the post. “Variance.”', 'Saved. “Expected.” He bought the drinks anyway.']}),
    c('give', 'Give the last one to the youngest', [['n', 'The kid scores. Both teams lift him.']], 'You gave the kid the kick. Both teams lifted him.', 'He nods at you: the kid.', {aff: 2, trust: 2}),
    c('ref', 'Referee instead', [['fan-erez-haifa', 'A neutral. From your lot. Now I’ve seen it all.']], 'You refereed. Neutral, nearly.', 'He calls you “ref”.', {aff: 1, trust: 1}),
  ], {needs: {has: ['dr:erez-away-stats']}}),

  /* YEVGENY — the leader in the stand */
  d('yevgeny-lead', 'yevgeny', 24, 33, 'If I lead, I decide', [...bible('yevgeny', 'pressure'), W('T02')], [
    ['yevgeny', 'If you let me lead, I decide some of the things. Even if it isn’t exactly how you do it.', 'close'],
  ], [
    c('limits', 'Give him authority, and agree the limits first', [['yevgeny', 'Now I know when to decide and when to ring.'], ['hero', 'And I know when not to interfere.']], 'He leads; the limits are agreed.', 'He rings you only when it’s agreed.', {aff: 2, trust: 2, act: 'drum-tempo'}),
    c('together', 'Run a smaller role together', [['yevgeny', 'Small and done beats big and waiting for you.']], 'Small and done.', 'He gives you the small job, always.', {aff: 1, trust: 2}),
    c('keep', 'Keep control', [['yevgeny', 'Then I’m a passenger.']], 'You kept control. He became a passenger.', 'He stands a row behind you, arms folded.', {aff: -1, trust: -1}),
  ], {needs: {has: ['scene:cb-yevgeny']}}),
  d('yevgeny-boots', 'yevgeny', 34, 48, 'Not somebody’s boots', [...bible('yevgeny', 'payoff'), W('Y02')], [
    ['yevgeny', 'I’m stepping into the role we agreed. Not into somebody’s boots.', 'close'],
  ], [
    c('yes', '“Exactly.”', [['n', 'He runs the end his way. It is a little different. It works.']], 'His way, agreed. It works.', 'He lifts the megaphone an inch: his way.', {aff: 2, trust: 2, needs: {has: ['dr:yevgeny-lead']}}),
    c('help', 'Offer to stand beside him the first month', [['yevgeny', 'Beside. Not in front.']], 'Beside him, not in front.', 'He makes room beside him.', {aff: 2, trust: 1}),
    c('advice', 'Tell him how you used to do it', [['yevgeny', 'I know how you used to do it.']], 'He knew how you used to do it.', 'He listens politely.', {aff: 0, trust: 0}),
  ], {needs: {has: ['dr:yevgeny-lead']}}),

  /* YONATAN — the friend from the other side */
  d('yonatan-song', 'yonatan', 32, 39, 'Ten minutes without football', [...bible('yonatan', 'pressure'), W('N04'), W('A03')], [
    ['yonatan', 'Ten minutes without football?'], ['hero', 'You start.'], ['yonatan', 'I’ve got a song ready.', 'close'],
  ], [
    c('listen', 'Listen to the whole song', [['n', 'It isn’t about football. It is about his father. It is very good.']], 'You listened to his song. It was about his father.', 'He plays you the next one first.', {aff: 2, trust: 2, act: 'encore-beat'}),
    c('joke', '“We said no football. Is it about {derby}?”', [['yonatan', 'You’ll never know now.'], ['n', 'He plays it anyway.']], 'You joked; he played it anyway.', 'He hums the first bar at you.', {aff: 1, trust: 1}),
    c('derby', 'Talk about the derby instead', [['yonatan', 'Of course.']], 'Back to the derby. He put the guitar down.', 'He talks only football with you.', {aff: -1, trust: -1}),
  ], {needs: {has: ['scene:cb-yonatan']}}),
  d('yonatan-recording', 'yonatan', 40, 48, 'Something I made', [...bible('yonatan', 'payoff'), W('A03'), W('K02')], [
    ['yonatan', 'Are you ready to hear something I made — and say what you really think?', 'close'],
  ], [
    c('listen', 'Listen first, critique after', [['yonatan', 'Listen first. Good.'], ['n', 'Then you tell him the second verse is weak. He knew.']], 'You listened, then told the truth.', 'He sends you every demo now.', {aff: 2, trust: 3, needs: {has: ['dr:yonatan-song']}}),
    c('praise', 'Tell him it’s perfect', [['n', 'He smiles. He doesn’t send you the next one.']], 'Praise only. He didn’t send the next one.', 'He smiles, a little guarded.', {aff: 0, trust: -1}),
    c('play', 'Ask if you can play on it — badly', [['n', 'A tambourine, badly, in the corner of the mix. He keeps it in.']], 'You’re on his record, badly, on purpose.', 'He calls you “tambourine”.', {aff: 2, trust: 2}),
  ], {needs: {has: ['dr:yonatan-song']}}),

  /* MELANIE — her own plans */
  d('melanie-camera', 'melanie', 32, 37, 'Not a picture of you', [...bible('melanie', 'pressure'), W('L01')], [
    ['melanie', 'Are you talking to me or to the camera?'], ['hero', 'To you.'],
    ['melanie', 'Then why are you checking how it came out?', 'close'],
  ], [
    c('down', 'Put the phone down and ask what she wants to do', [['melanie', 'Coffee somewhere you can hear yourself.']], 'Phone down. Coffee where you can hear.', 'She leaves her phone face down when you meet.', {aff: 2, trust: 2}),
    c('friends', 'Offer friendship, no expectations', [['melanie', 'That’s allowed, you know.']], 'Friends, clearly. Allowed.', 'She waves you over like a friend.', {aff: 1, trust: 2}),
    c('press', 'Press for a photo after she said no', [['melanie', 'I said no. That’s enough.']], 'She said no. It stands.', 'She keeps her distance.', {aff: -2, trust: -2}),
  ], {needs: {has: ['scene:cb-melanie']}}),
  d('melanie-plans', 'melanie', 38, 48, 'Her plans', bible('melanie', 'payoff'), [
    ['melanie', 'I’m leaving for a year. Work. I’m not asking you anything. I’m telling you because you’re the one who puts the phone down.', 'close'],
  ], [
    c('wish', 'Wish her well, and mean it', [['n', 'She hugs you, briefly. She sends one postcard. You keep it.']], 'You wished her well. One postcard, kept.', 'Her postcard is on your fridge.', {aff: 2, trust: 2, fx: [{keep: 'postcard'}]}),
    c('help', 'Help her pack', [['n', 'Three boxes, labelled. She labels yours “the one who helped”.']], 'You helped her pack.', 'She sends a photo of the boxes, arrived.', {aff: 2, trust: 1, act: 'shirt-rescue'}),
    c('ask', 'Ask her to stay', [['melanie', 'You don’t get to ask that.']], 'You asked. She went anyway, rightly.', 'She waves, from a distance.', {aff: -1, trust: 0}),
  ], {needs: {has: ['dr:melanie-camera']}}),

  /* DOR — the one who kept the first leaflet */
  d('dor-not-for-me', 'dor', 32, 37, 'Don’t speak for me', [...bible('dor', 'pressure'), W('L02')], [
    ['dor', 'Who said I’m coming with you?'], ['hero', 'I thought we were on the same page.'],
    ['dor', 'We support the same team. That’s not the same thing.', 'close'],
  ], [
    c('plan', 'Ask what his plan is, and join if it fits', [['dor', 'I organise, you help. All right?'], ['hero', 'All right. Without grabbing the wheel.']], 'His plan, your help.', 'He hands you the leaflets to fold.', {aff: 2, trust: 2, act: 'leaflet-ledger'}),
    c('other', 'Suggest an evening without football', [['dor', 'You know how to do that?'], ['hero', 'We haven’t tried yet.']], 'An evening without football. Trying.', 'He asks what you did that wasn’t football.', {aff: 1, trust: 1}),
    c('friends', 'Stay friends and agree you didn’t plan together', [['dor', 'Great. Now there’s nothing to guess.']], 'Nothing to guess. Comfortable.', 'He waves, easy.', {aff: 1, trust: 2}),
  ], {needs: {has: ['scene:cb-dor']}}),
  d('dor-leaflet', 'dor', 38, 48, 'The first leaflet', bible('dor', 'payoff'), [
    ['dor', '(a yellowed leaflet, worn at the corners) The first one. I kept it. Your handwriting on the back. You wrote the date wrong.', 'smile'],
  ], [
    c('frame', 'Frame it, wrong date and all', [['n', 'Behind glass, the wrong date, both your names.']], 'The first leaflet, framed, wrong date and all.', 'He points at the frame on his wall.', {aff: 2, trust: 2, fx: [{keep: 'first-leaflet'}]}),
    c('fix', 'Correct the date in pen', [['dor', 'Don’t you dare.']], 'You tried to fix it. He stopped you, rightly.', 'He hides the leaflet when you come, laughing.', {aff: 1, trust: 1}),
    c('new', 'Write a new one together', [['n', 'A new leaflet, the right date this time. Somebody will keep it.']], 'A new leaflet, for somebody to keep.', 'He hands you a pen.', {aff: 2, trust: 2, act: 'fanzine-deadline'}),
  ], {needs: {has: ['dr:dor-not-for-me']}}),

  /* LIOR — the one on the phones */
  d('lior-send', 'crowd-lior', 32, 39, 'Old message', [...bible('crowd-lior', 'pressure'), W('D06')], [
    ['crowd-lior', 'There’s an update—'], ['n', 'His thumb over Send. The whole stand is looking at him.'], ['crowd-lior', 'Is it right? I can’t tell.', 'close'],
  ], [
    c('check', 'Cross-check it before it goes', [['hero', 'Wait. That’s an old message.'], ['crowd-lior', 'Then don’t lift me up for an old message.']], 'You caught an old message before it went out.', 'He shows you every update first now.', {aff: 2, trust: 3, act: 'ticket-desk'}),
    c('send', 'Send it', [['n', 'It goes out. The correction goes out an hour later.']], 'Sent, then corrected.', 'He hovers over Send, waiting for you.', {aff: 0, trust: -1}),
    c('watch', '“Watch your own game a minute.”', [['n', 'He puts the phone in his pocket. For eleven minutes.']], 'Eleven minutes of the game, phone away.', 'He shows you his pocket: phone away.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-crowd-lior']}}),
  d('lior-caption', 'crowd-lior', 40, 48, 'One caption', bible('crowd-lior', 'payoff'), [
    ['crowd-lior', 'She and I still argue about one caption. Fifteen years. You decide.', 'close'],
  ], [
    c('exact', 'The exact one: “This night.”', [['crowd-lior', '“This night.” …good. Even she’ll take that.']], '“This night.” Both agreed, at last.', 'He shows you the caption, framed.', {aff: 2, trust: 2}),
    c('both', 'Run both captions', [['n', 'Two captions, one picture. Nobody wins. Everybody laughs.']], 'Two captions. Nobody won.', 'He laughs: two captions.', {aff: 1, trust: 1}),
    c('no', '“Not my argument.”', [['crowd-lior', 'Coward.'], ['n', 'He means it fondly.']], 'Not your argument. Fair.', 'He calls you “Switzerland”.', {aff: 1, trust: 0}),
  ], {needs: {has: ['dr:lior-send']}}),

  /* NOAM — the song collector */
  d('noam-where-from', 'crowd-noam', 42, 45, 'Where each thing came from', [...bible('crowd-noam', 'pressure'), W('R03')], [
    ['crowd-noam', 'Write where each thing came from too. So we don’t rewrite it again.', 'close'],
  ], [
    c('source', 'Write the source under every song', [['crowd-noam', 'Exactly.']], 'Every song with where it came from.', 'He shows you a new source he found.', {aff: 2, trust: 2, act: 'programme-hunt'}),
    c('sing', 'Sing him the version you know', [['n', 'One word different. He gasps.']], 'Your version had a word nobody had written down.', 'He asks you to sing it again, every time.', {aff: 2, trust: 1}),
    c('skip', '“It doesn’t matter which came first.”', [['crowd-noam', 'It matters to whoever wrote it.']], 'It matters to whoever wrote it.', 'He looks at you over his glasses.', {aff: -1, trust: 0}),
  ], {needs: {has: ['scene:cb-crowd-noam']}}),
  d('noam-recording', 'crowd-noam', 45, 48, 'The bridge between versions', bible('crowd-noam', 'payoff'), [
    ['crowd-noam', 'I want to record the bridge between the two versions. On the next trip. Will you sing the old one?', 'close'],
  ], [
    c('sing', 'Sing the old version on the bus', [['n', 'The bus joins on the second line. He records it all.']], 'The old version, recorded on the bus.', 'He plays you the recording, every time.', {aff: 3, trust: 2, act: 'terrace-echo'}),
    c('dad', 'Bring your father to sing it', [['n', 'Dad sings it, slower, the old way. The collector cries.']], 'Your father’s version, recorded.', 'He asks after your father’s voice.', {aff: 2, trust: 2, fx: [{bond: 'dad', n: 1}]}),
    c('no', '“I don’t sing.”', [['crowd-noam', 'Everyone sings on a bus.']], 'You didn’t sing. Everyone else did.', 'He hums at you, teasing.', {aff: 0, trust: 0}),
  ], {needs: {has: ['dr:noam-where-from']}}),

  /* MAYA — the one who knows who needs help */
  d('maya-one-thing', 'crowd-maya', 42, 45, 'One thing', [...bible('crowd-maya', 'pressure'), W('Z04')], [
    ['crowd-maya', 'We’re coordinating help. I can tell you what’s missing, if that suits you.'], ['hero', 'Tell me one thing.'],
    ['crowd-maya', 'Being with someone who doesn’t want to be alone.', 'close'],
  ], [
    c('stay', 'Stay with the person who asked for company', [['crowd-maya', 'Thank you. No need to take a picture.']], 'You stayed with someone who didn’t want to be alone. No picture.', 'She hands you the last sandwich: thank you.', {aff: 2, trust: 2}),
    c('task', 'Take one small, agreed task', [['crowd-maya', 'I’ll send only what we agreed.']], 'One thing you could keep.', 'She sends you one task, no more.', {aff: 1, trust: 2, act: 'lost-child'}),
    c('not-now', '“Not now.”', [['crowd-maya', 'That’s fine. There’s nothing to explain.']], 'Not now. Nothing to explain.', 'She nods, easy.', {aff: 0, trust: 1}),
  ], {needs: {has: ['scene:cb-crowd-maya']}}),
  d('maya-thanks', 'crowd-maya', 45, 48, 'Who asked for you', bible('crowd-maya', 'payoff'), [
    ['crowd-maya', 'The man you sat with. He asked for you by name. He wants to come to a game. He hasn’t been in thirty years.', 'close'],
  ], [
    c('take', 'Take him to the next game', [['n', 'He stands the whole ninety minutes. He says he’d forgotten the noise.']], 'You took him back to a game after thirty years.', 'She tells you he’s been to three since.', {aff: 3, trust: 2, act: 'concourse-walk'}),
    c('radio', 'Listen with him at his flat', [['n', 'His radio, your ears, his commentary on the commentary.']], 'A game on his radio, with him.', 'She says he talks about “the radio night”.', {aff: 2, trust: 2, presence: 'radio'}),
    c('ticket', 'Get him a ticket and a lift', [['n', 'He goes. He sends a photo of the stand.']], 'A ticket and a lift. He went.', 'She shows you his photo.', {aff: 1, trust: 1}),
  ], {needs: {has: ['dr:maya-one-thing']}}),

  /* LINA — the organiser between cities */
  d('lina-banner-name', 'lina', 32, 39, 'Whose name on the banner', [...bible('lina', 'pressure'), W('I02')], [
    ['lina', 'Can we put your group’s name on it too?'], ['hero', 'I think so.'], ['lina', 'Who is “I think so”? We can put just your name. I’m asking.', 'close'],
  ], [
    c('mine', 'Sign in your own name only, after reading it', [['lina', 'That’s how we’ll write it.']], 'Your name only. Your friends weren’t signed up for you.', 'She checks the wording with you first.', {aff: 2, trust: 2}),
    c('ask', 'Ask the gang first', [['n', '“I want to see what it says,” says the oldest of you. Fair.']], 'No signature until everyone understood.', 'She waits for your gang’s answer, patiently.', {aff: 1, trust: 2, act: 'three-yeses'}),
    c('help', 'Help set it up, no signature', [['lina', 'We’ll thank you for what you actually did.']], 'Hands, not a signature.', 'She thanks you by name for the hands.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-lina']}}),
  d('lina-disagree', 'lina', 40, 48, 'When you don’t agree', [...bible('lina', 'payoff'), W('I04')], [
    ['lina', 'I read what you wrote and I didn’t understand what you meant. So I’m ringing you, not everyone commenting there.', 'close'],
  ], [
    c('explain', 'Explain, and ask what she heard', [['lina', 'I still don’t agree with all of it.'], ['hero', 'Nor do I. But now I understand you.']], 'You disagreed and stayed friends.', 'She rings you first, always.', {aff: 2, trust: 3, needs: {has: ['dr:lina-banner-name']}}),
    c('pause', 'Stop for now; talk when you can listen', [['lina', 'Fine. We won’t solve this by force.']], 'A pause, not a break.', 'She waits for you to ring.', {aff: 1, trust: 2}),
    c('visit', 'Talk about the visit you planned instead', [['lina', 'Without pretending it’s all solved.']], 'The visit, without pretending.', 'She sends you the dates.', {aff: 1, trust: 1}),
  ], {needs: {has: ['dr:lina-banner-name']}}),

  /* NICO — the partner across the border */
  d('nico-play', 'nico', 32, 36, 'Who’s the guest', [...bible('nico', 'pressure'), W('I01'), W('I03')], [
    ['nico', 'I want to play. But don’t take anyone out because of me. There can be another game.', 'close'],
  ], [
    c('another', 'Fix him another game', [['nico', 'Finally someone with a solution I understand.']], 'Another game, nobody bumped.', 'He brings his boots to every meet.', {aff: 2, trust: 2, act: 'combo-two'}),
    c('his-team', 'Put him on your side', [['n', 'He can’t pass. He can sing. It evens out.']], 'He played on your side. He sang.', 'He sings your song, badly, every time.', {aff: 2, trust: 1}),
    c('watch', 'Let him watch with you', [['nico', 'At the level I warned you about, watching is better.']], 'He watched beside you.', 'He sits beside you, always.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-nico']}}),
  d('nico-quiet', 'nico', 36, 41, 'Quiet', bible('nico', 'payoff'), [
    ['n', 'His last night in town. Nobody knows what to say in which language.'],
    ['nico', '(he hums your song, the slow one, in his accent)', 'warm'],
  ], [
    c('hum', 'Hum it back', [['n', 'Two men humming a terrace song, not in tune. Behind you somebody laughs till she cries.']], 'You hummed it back.', 'He hums the first bar on the phone.', {aff: 2, trust: 2, needs: {has: ['dr:nico-play']}}),
    c('scarf', 'Give him your scarf', [['n', 'He puts it on wrong. You fix it. He doesn’t take it off.']], 'Your scarf is across the border now.', 'He sends a photo: your scarf at his ground.', {aff: 3, trust: 2, act: 'keepsake-give', fx: [{flag: 'gave:scarf-abroad', v: true}]}),
    c('silence', 'Just sit', [['n', 'Quiet. It is enough.']], 'Quiet together. Enough.', 'He sits beside you without a word.', {aff: 1, trust: 1}),
  ], {needs: {has: ['dr:nico-play']}}),

  /* TAMAR — a friend outside football */
  d('tamar-the-rest', 'tamar', 32, 36, 'The rest of the time', [...bible('tamar', 'pressure'), W('L03')], [
    ['tamar', 'I asked what you like doing. You told me which team you go to.'], ['hero', 'That takes up quite a lot of time.'],
    ['tamar', 'Then I’m interested in the rest.', 'close'],
  ], [
    c('tell', 'Tell her something that isn’t football', [['tamar', 'Now I’ve got another question.'], ['n', 'That is usually a good sign.']], 'Something that wasn’t football. She asked more.', 'She asks about “the other thing” first.', {aff: 2, trust: 2}),
    c('admit', 'Admit you’re still looking for it', [['tamar', 'That’s an answer too. It’s not an entrance exam.']], 'You admitted it. That was the answer.', 'She sends you things to try.', {aff: 1, trust: 2}),
    c('friends', 'Suggest staying friends', [['tamar', 'Gladly. No homework.']], 'Friends. No homework.', 'She waves, easy.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-tamar']}}),
  d('tamar-finished', 'tamar', 36, 41, 'Where she stopped', bible('tamar', 'payoff'), [
    ['tamar', 'You remember the story I never finished? I finished it. It’s forty pages. You’re the first.', 'close'],
  ], [
    c('read', 'Read all forty pages, that night', [['n', 'You read it in one go. You ring her at one in the morning. She was waiting.']], 'Forty pages, one night, one call.', 'She hands you the next draft first.', {aff: 3, trust: 2, needs: {has: ['dr:tamar-the-rest']}}),
    c('match', 'Read it after the match', [['n', 'After the match, then after the next. She asks once.']], 'After the match. And the next.', 'She asks, once, if you finished.', {aff: 0, trust: -1}),
    c('ask', 'Ask her to read it aloud to you', [['n', 'She reads it on the bench by the court. A kid with a ball stops to listen.']], 'She read it aloud. A kid stopped to listen.', 'She points at the bench: ours.', {aff: 2, trust: 2}),
  ], {needs: {has: ['dr:tamar-the-rest']}}),

  /* ALEX — the colleague abroad */
  d('alex-key', 'alex', 32, 39, 'Not just a guest', [...bible('alex', 'pressure'), W('X03')], [
    ['alex', 'You always say “back home”. You’ve got a key here too. Friday at yours?', 'close'],
  ], [
    c('host', 'Host a small evening — only who you can host', [['alex', 'Should I bring something?'], ['hero', 'Yes. This time I know how to say what.']], 'Your first evening hosted here.', 'He brings exactly what you asked.', {aff: 2, trust: 2, act: 'cup-table'}),
    c('work', 'Finish the project and present it yourself', [['alex', 'Now say what you did. No “I just helped”.'], ['hero', 'I ran that part.']], 'You said what you did.', 'He introduces you as “the one who ran it”.', {aff: 1, trust: 2, act: 'late-shift'}),
    c('own', 'Do something of your own, no extra work', [['alex', 'That’s called living here too.']], 'Something of your own, here.', 'He asks what you did for yourself.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-alex']}}),
  d('alex-date', 'alex', 40, 48, 'A clear return date', bible('alex', 'payoff'), [
    ['alex', 'You’re going for the big one with your father. Fine. Give me a date you’re back. A clear one.', 'close'],
  ], [
    c('date', 'Give him a date, in writing', [['n', 'He writes it in his diary first. You are back that day.']], 'A clear date. Kept.', 'He writes your dates in his diary first.', {aff: 2, trust: 3}),
    c('cover', 'Find cover for the days you’re away', [['alex', 'You sort things. Go.']], 'Covered. He told you to go.', 'He takes his coat off the chair for you.', {aff: 2, trust: 2}),
    c('sometime', '“Sometime that week.”', [['alex', '“Sometime.”'], ['n', 'He writes it in red.']], '“Sometime.” In red.', 'He asks for the date in writing.', {aff: -1, trust: -1}),
  ], {needs: {has: ['dr:alex-key']}}),

  /* MICHAL — the one who keeps what’s open */
  d('michal-team', 'michal', 42, 45, 'On the team, or on the slide', [...bible('michal', 'pressure'), W('O02')], [
    ['michal', 'Do you want me on the team, or just my name on the slide? And who decides when you’re away? Write it down. Before I say yes.', 'close'],
  ], [
    c('write', 'Write down who decides what', [['michal', 'Now I know what I agreed to. And what not.']], 'Written: who decides what.', 'She hands you the agreed page.', {aff: 2, trust: 3, act: 'guarantee-sign'}),
    c('trial', 'Start with one small project together', [['michal', 'We’ll see how you work. Without me trusting you in advance.']], 'One small project first.', 'She sends you the trial’s results.', {aff: 1, trust: 2}),
    c('stop', 'Admit there’s no team yet and stop', [['michal', 'Better you know it now.']], 'No team yet. Better to know.', 'She nods: honest.', {aff: 1, trust: 2}),
  ], {needs: {has: ['scene:cb-michal']}}),
  d('michal-monday', 'michal', 45, 48, 'On Monday you still have to open', [...bible('michal', 'payoff'), W('O03'), W('O05')], [
    ['michal', 'And on Monday, what do you pay with? Money you have and money that looks like you have aren’t the same conversation.', 'close'],
  ], [
    c('reserve', 'Keep the reserve, promise less today', [['michal', 'Fewer promises today, more room later.']], 'A reserve kept. Fewer promises.', 'She shows you the reserve, untouched.', {aff: 2, trust: 2, act: 'coin-count'}),
    c('partner', 'Bring in a partner and write the real title', [['michal', 'Partner. No inflating.']], 'Partner, not owner. No inflating.', 'She calls you “partner”, exactly.', {aff: 1, trust: 2}),
    c('out', 'Pull out', [['michal', 'A business decision. Not a disgrace.']], 'You pulled out. Not a disgrace.', 'She closes one folder and opens another: business.', {aff: 1, trust: 1}),
  ], {needs: {has: ['dr:michal-team']}}),

  /* ADAM — the one who wants it done today */
  d('adam-today', 'adam', 42, 45, 'Done today', [...bible('adam', 'pressure'), W('O04')], [
    ['adam', 'I’ll handle my part today. Your signature stays at the time we set. Unless you’d rather I guess for you.', 'close'],
  ], [
    c('delegate', 'Let him handle the agreed part, keep your evening', [['adam', 'That’s exactly the deal.']], 'He handled it. You kept your evening.', 'He reports “done” before you ask.', {aff: 2, trust: 2}),
    c('move', 'Move the evening, by agreement', [['n', '“I’m agreeing, not guessing for you.” Tomorrow, written down.']], 'The evening moved, by agreement.', 'He asks if the evening is still on.', {aff: 1, trust: 1}),
    c('do', 'Do it all yourself, tonight', [['adam', 'Then what am I for?']], 'You did his part. He asked what he’s for.', 'He waits to be asked now.', {aff: -1, trust: -1, act: 'crate-shift'}),
  ], {needs: {has: ['scene:cb-adam']}}),
  d('adam-checks', 'adam', 45, 48, 'You still check', [...bible('adam', 'payoff'), W('O05')], [
    ['adam', 'We deliver. You’re still responsible for checking. Three goals. Which three?', 'close'],
  ], [
    c('service', 'Fans’ service first: time to an answer', [['adam', 'Not just how many got an answer. How many got it solved.']], 'Solved, not answered. Your first goal.', 'He sends you the “solved” number weekly.', {aff: 2, trust: 2, act: 'kit-detective'}),
    c('three', 'Three goals, and you check each monthly', [['adam', 'You don’t hide behind the appointment. Good.']], 'Three goals, checked monthly.', 'He brings the three goals to every meeting.', {aff: 2, trust: 3}),
    c('trust', '“I trust you. Don’t bother me.”', [['adam', 'That’s not trust. That’s leaving.']], 'Not trust: leaving. He said so.', 'He reports to someone else now.', {aff: -1, trust: -2}),
  ], {needs: {has: ['dr:adam-today']}}),

  /* NETA and GUR — the band */
  d('neta-credit', 'neta-katamin', 32, 39, 'Who did what', [...bible('neta-katamin', 'pressure'), W('N04')], [
    ['neta-katamin', 'Write down who did what. On the poster. Everyone.', 'close'],
  ], [
    c('all', 'Write everyone, even who brought the cables', [['gur-katamin', 'Finally, a prize for my talent.']], 'Everyone on the poster, cables included.', 'He points at the poster: everyone.', {aff: 2, trust: 2, act: 'print-room'}),
    c('band', 'Just the band', [['neta-katamin', 'The band didn’t carry the speakers.']], 'Just the band. The speakers carried themselves?', 'He adds a name to the poster in pen.', {aff: 0, trust: 0}),
    c('ask', 'Ask each person how they want to be credited', [['n', 'One says “a friend”. One wants their nickname. One wants their mum’s name.']], 'Each credit asked for.', 'He asks you to do the credits every time.', {aff: 2, trust: 3}),
  ], {needs: {has: ['scene:cb-neta-katamin']}}),
  d('gur-tempo', 'gur-katamin', 32, 41, 'Not the whole room keeps the same tempo', [...bible('gur-katamin', 'pressure'), W('N04')], [
    ['gur-katamin', 'He came in early. Again. Count us in. You keep time like a terrace — no mercy.', 'close'],
  ], [
    c('count', 'Count them in, terrace-strict', [['n', 'One, two, one-two-three. The whole room lands together.']], 'You counted the band in.', 'He hands you the sticks to count.', {aff: 2, trust: 2, act: 'drum-tempo'}),
    c('listen', '“First listen to each other. Then make noise.”', [['n', 'They do. It’s slower. It’s better.']], 'Listen first, then noise.', 'He quotes you to the band.', {aff: 1, trust: 2}),
    c('leave', 'Leave them to argue', [['n', 'They argue till midnight. No song.']], 'They argued. No song.', 'He shrugs: no song that night.', {aff: 0, trust: 0}),
  ], {needs: {has: ['scene:cb-gur-katamin']}}),
  d('band-night', 'gur-katamin', 40, 48, 'The band’s night', bible('gur-katamin', 'payoff'), [
    ['gur-katamin', 'Our first proper gig. A room of a hundred. Half of them are from the stand. You’re on the door.', 'smile'],
  ], [
    c('door', 'Do the door properly: a list, names, no guessing', [['n', 'A hundred names, no gatecrashers, the stand sings the chorus.']], 'You ran the door. The stand sang the chorus.', 'He puts you on every door now.', {aff: 2, trust: 2, act: 'who-was-there'}),
    c('dance', 'Leave the door to someone and dance', [['n', 'You dance badly for ninety minutes. They play the slow one for you.']], 'You danced. They played the slow one for you.', 'He plays the slow one when you arrive.', {aff: 2, trust: 1}),
    c('record', 'Record it for the ones who couldn’t come', [['n', 'A shaky recording, sent to six people who were left behind.']], 'Six people heard it who couldn’t come.', 'He thanks you for the recording.', {aff: 1, trust: 2, act: 'one-exposure'}),
  ], {needs: {has: ['dr:gur-tempo']}}),
]
