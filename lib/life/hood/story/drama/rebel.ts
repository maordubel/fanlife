/**
 * LIFE · the hood: REBELLION (owner, 25.12.2026). At sixteen somebody holds out a cigarette and somebody else a bottle, and
 * what he does with them comes back: his father's chair, the winger's lap of the pitch, the coach at eight in the morning, the
 * old centre-half's knee, thirty rows of stairs, a set of keys. Nobody lectures. Nothing here is a prize, a boost or a lesson
 * in how; he can always leave it, and he can always stop. `habits.ts` reads the flags. MAVRO and SUNNY are the game's own.
 */
import type {Drama} from './types'
import {c, d} from './build'

const OWN = (id: string) => [`authored:${id}`]
const SMOKES = {has: ['habit:smoke']}

export const REBEL: readonly Drama[] = [
  d('smk-match', 'mate', 16, 18, 'One match', OWN('smk-match'), [
    ['n', 'Behind the hall, out of the wind. Your friend has one cigarette, bent in the middle, and one match.'],
    ['mate', 'One match. If it goes out, that’s God’s opinion.'],
  ], [
    c('drag', 'Take a drag', [['n', 'It tastes like the back of a bus. You cough until your eyes run. He laughs, takes his, and coughs longer.'], ['mate', 'We looked good, though. For a second.']], 'You smoked your first cigarette behind the hall. Your jacket will tell on you.', 'He pats his top pocket and raises one eyebrow.', {fx: [{flag: 'habit:smoke', v: true}, {flag: 'smk:first', v: 'drag'}]}),
    c('match', 'Shield the match for him, and leave it at that', [['n', 'You hold your hands round the flame. It was the only part you wanted.'], ['mate', 'More for me.'], ['n', 'He coughs all the way home.']], 'You kept the match alive and left the rest to him.', 'He cups his hands round nothing: you, with the match.', {trust: 1, fx: [{flag: 'smk:first', v: 'no'}]}),
    c('blow', 'Blow the match out', [['mate', 'That was the only one!'], ['n', 'He chases you round the hall twice. You win. You have the breath for it.']], 'You blew out the only match. He has forgiven you, mostly.', 'He hides his hands from you, as if you might blow them out too.', {trust: 1, fx: [{flag: 'smk:first', v: 'no'}]}),
  ]),
  d('smk-chair', 'dad', 16, 21, 'The jacket on the chair', OWN('smk-chair'), [
    ['n', 'Your jacket is on his chair. He isn’t holding it. He is only sitting next to it.'],
    ['dad', 'My father smoked. I knew which floor he was on by the cough.', 'close'],
  ], [
    c('own', '“It’s mine. I smoke.”', [['dad', 'I know it’s yours. I wanted to hear who’d answer.'], ['n', 'He hangs the jacket by the open window, and never says which of you he is angry with.']], 'You told him the truth. The jacket hung by the window all night.', 'He looks at your top pocket, then at you, then at the window.', {fx: [{flag: 'smk:dad', v: 'own'}]}),
    c('drawer', 'Put the packet on the table', [['n', 'He puts it in the drawer with the old tickets and closes it.'], ['dad', 'If you want it, you know where it is. So do I.']], 'The packet is in the drawer with the old tickets. Neither of you has opened it.', 'He taps the closed drawer twice as he passes. Still shut.', {aff: 2, fx: [{flag: 'habit:smoke', v: false}, {flag: 'smk:quit', v: 'dad'}, {flag: 'smk:dad', v: 'drawer'}]}),
    c('stand', '“It’s from the stand. Everybody smokes there.”', [['dad', 'I stand there too.'], ['n', 'He folds the jacket and gives it to you. The conversation is over before it began.']], 'You said it was the stand. He has stood there for thirty years.', 'He hands you your jacket, folded. He says nothing about it.', {aff: -1, fx: [{flag: 'smk:dad', v: 'lie'}]}),
  ], {needs: SMOKES}),
  d('beer-crate', 'crowd-dudu', 16, 19, 'The crate at the back', OWN('beer-crate'), [
    ['n', 'Under the last seat of the bus there is a crate of SUNNY, and a coat over the crate, and the singer over the coat.'],
    ['crowd-dudu', 'Sixteen, are you? At sixteen I was already singing flat. The coat didn’t see you.'],
  ], [
    c('one', 'Have one, and make it last', [['n', 'It is warm and bitter and you hold it like a trophy as far as the ring road.'], ['crowd-dudu', 'That’s a man who wants to see the match.']], 'One, all the way there. You remember every minute of the match.', 'He holds up one finger. One. He remembers.', {trust: 1, fx: [{flag: 'habit:drink', v: true}]}),
    c('keep-up', 'Keep up with him', [['n', 'You know every word of the song. After that you know a kerb, and somebody’s shoes.'], ['crowd-dudu', 'Up. Come on, up. We scored. You were there. Believe me, you were there.']], 'You kept up with him. Somebody had to tell you the second half.', 'He offers you water before he offers you the song.', {trust: -1, fx: [{flag: 'habit:drink', v: true}, {flag: 'beer:over', v: true}]}),
    c('sing', 'Pass it back, and take the song', [['n', 'You sing it from the last seat to the driver, in tune.'], ['crowd-dudu', 'In tune! Sober! Who raised you?']], 'You passed the bottle back and took the song. The whole bus has it from you now.', 'He starts your line and waits for you to finish it.', {aff: 2, trust: 1}),
  ]),
  d('beer-eight', 'coach', 16, 20, 'Eight in the morning', OWN('beer-eight'), [
    ['n', 'The morning after. Eight o’clock, wet grass, a whistle that goes in one ear and stays there.'],
    ['coach', 'Come here. Closer. Breathe.', 'close'],
  ], [
    c('say', 'Tell him, before he smells it', [['coach', 'Good. Saves me a question.'], ['n', 'You sit out the match with the bibs on your knees. He sits next to you for some of it.']], 'You told him yourself. One match on the bench, and he sat beside you.', 'He throws you a bib. A playing one.', {trust: 2, fx: [{flag: 'smk:coach', v: 'told'}]}),
    c('run', 'Say nothing, and run', [['n', 'Three lengths. Then the bush behind the goal, in front of everybody.'], ['coach', 'Now they know as well. Water. Then two more.']], 'You ran it off, as far as the bush behind the goal.', 'He points at the bush, then at the tap. Water first.', {fx: [{flag: 'smk:coach', v: 'ran'}]}),
    c('home', 'Turn round and go home', [['n', 'Nobody calls after you. On the list by the door there is a line through one name on Thursday.']], 'You walked off the wet grass. Your name has a line through it.', 'He looks up from the list, and down again.', {aff: -1, trust: -2, fx: [{flag: 'smk:coach', v: 'off'}]}),
  ], {needs: {has: ['beer:over']}}),
  d('smk-lap', 'pl-winger', 17, 26, 'Once round the pitch', OWN('smk-lap'), [
    ['pl-winger', 'Once round. I’ll give you the inside.'],
    ['n', 'At the second corner flag your legs are fine. It is the rest of you that stops.'],
  ], [
    c('bin', 'Throw the packet in the bin by the gate', [['n', 'It lands badly and you have to do it twice, which takes some of the greatness out of it.'], ['pl-winger', 'Again next week. Same corner. We’ll see who’s standing there.']], 'The packet is in the bin by the gate. You have a race next week.', 'He looks at the second corner flag. You got past it last time.', {aff: 2, trust: 1, fx: [{flag: 'habit:smoke', v: false}, {flag: 'smk:quit', v: 'lap'}]}),
    c('walk', 'Walk the rest of the lap', [['n', 'He walks it with you, backwards, bouncing the ball.'], ['pl-winger', 'You were quicker than me when we were small. I never told you.']], 'You walked it. He told you that you used to be quicker.', 'He slows down before you have to ask.', {fx: [{flag: 'smk:lap', v: 'walked'}]}),
    c('boots', '“It’s the boots”', [['pl-winger', 'Sure. The boots.'], ['n', 'He gives you his. They fit.']], 'You blamed the boots. He lent you his, and they fitted.', 'He looks at your boots and says nothing, very loudly.', {aff: 0, trust: -1, fx: [{flag: 'smk:lap', v: 'boots'}]}),
  ], {needs: SMOKES}),
  d('smk-photo', 'pl-stopper', 17, 28, 'The photograph in the café', OWN('smk-photo'), [
    ['n', 'On the café wall: the old centre-half at twenty-three, half-time, sitting on a ball, a cigarette in his mouth and the whole street laughing with him.'],
    ['pl-stopper', 'They made a postcard of that. Nobody made one of the stairs to my flat.'],
  ], [
    c('listen', 'Ask him about the stairs', [['pl-stopper', 'Forty-four. I stop at eighteen and pretend to look for my keys.'], ['n', 'He turns his bottle so that the label faces the wall.']], 'He stops at the eighteenth stair and looks for his keys. Now you know.', 'He shows you his keys. Already in his hand.', {aff: 1, trust: 2}),
    c('stub', 'Put yours out in his saucer', [['n', 'He looks at the saucer for a while.'], ['pl-stopper', 'You have just played better than I did in that whole season.']], 'You put it out in his saucer. He says it was your best match.', 'He turns his saucer upside down when you sit. Nothing to put out.', {aff: 2, trust: 1, needs: SMOKES, fx: [{flag: 'habit:smoke', v: false}, {flag: 'smk:quit', v: 'photo'}]}),
    c('postcard', 'Ask if there is a postcard left', [['n', 'There is a box of them under the counter. He signs one, slowly, and draws a line through the cigarette.']], 'You have the postcard. He drew a line through the cigarette.', 'He signs the air when he sees you. One was enough.', {aff: 1}),
  ]),
  d('smk-row', 'efi', 24, 36, 'Row thirty', OWN('smk-row'), [
    ['n', 'The steps up to row thirty. You have climbed them since you were small. At eighteen you stop and look at the pitch, as if you had meant to.'],
    ['efi', 'Nice view from here. You never used to like it.'],
  ], [
    c('last', 'Give him the packet and climb', [['n', 'It takes a while. He carries the packet all the way up behind you like a goalkeeper’s bag.'], ['efi', 'I’ll keep it for you. Ask me in a year.']], 'He has your last packet. He will not give it back.', 'He pats the pocket with your packet in it. One day more.', {aff: 2, trust: 2, fx: [{flag: 'habit:smoke', v: false}, {flag: 'smk:quit', v: 'row'}]}),
    c('season', '“After the season”', [['efi', 'Which one?'], ['n', 'He doesn’t say it badly. That is the worst of it.']], '“After the season,” you said. He asked which one.', 'He asks how the season is going. He doesn’t mean the table.', {fx: [{flag: 'smk:row', v: 'season'}]}),
    c('here', 'Watch it from row eighteen', [['n', 'It is a good row. It isn’t yours. Somebody asks you, politely, to move along.']], 'You watched from row eighteen. Your place upstairs stayed empty.', 'He looks up at row thirty, and sits down beside you in eighteen.', {aff: 0, trust: 1, fx: [{flag: 'smk:row', v: 'eighteen'}]}),
  ], {needs: SMOKES}),
  d('beer-keys', 'yaron', 24, 44, 'The keys', OWN('beer-keys'), [
    ['n', 'After the match, after the place after the match. Your car is where you left it. So are your keys, on the table, next to four empty bottles.'],
    ['yaron', 'Whose are the bottles?', 'close'],
  ], [
    c('give', 'Push the keys across to him', [['n', 'He drives your car the way he writes: slowly, and pressing too hard.'], ['yaron', 'I’ll bring it back tomorrow. You make the coffee.']], 'You gave him the keys. He brought the car back, and you made the coffee.', 'He holds out his palm, joking. You both check your pocket.', {aff: 1, trust: 2, fx: [{flag: 'beer:keys', v: 'gave'}]}),
    c('walk', 'Leave the car, and walk', [['n', 'An hour and ten minutes. He walks the first half with you and sings the wrong half of every song.']], 'You walked home. The car had a ticket on it in the morning, and you framed it.', 'He asks if you are walking, and picks up his coat.', {aff: 2, trust: 1, fx: [{flag: 'beer:keys', v: 'walked'}]}),
    c('drive', '“I’m fine”', [['n', 'He stands in front of the car. You wait. He doesn’t move, and he doesn’t raise his voice.'], ['yaron', 'You’ll be angry with me tomorrow. Good. Tomorrow.'], ['n', 'In the end you sit on the bonnet together until it gets light.']], 'You said you were fine. He stood in front of the car until you weren’t going anywhere.', 'He stands between you and the door for a second. Out of habit.', {aff: -1, trust: 1, fx: [{flag: 'beer:keys', v: 'stopped'}]}),
  ], {needs: {has: ['habit:drink']}}),
]
