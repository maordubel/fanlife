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
    ['n', 'Behind the hall, out of the wind.'],
    ['n', 'One bent cigarette. One match.'],
    ['mate', 'If it goes out, that’s God’s opinion.'],
  ], [
    c('drag', 'Take a drag', [['n', 'It tastes like the back of a bus.'], ['n', 'You cough. He laughs, and coughs longer.'], ['mate', 'We looked good, though. For a second.']], 'You smoked your first cigarette behind the hall. Your jacket will tell on you.', 'He pats his top pocket and raises one eyebrow.', {fx: [{flag: 'habit:smoke', v: true}, {flag: 'smk:first', v: 'drag'}]}),
    c('match', 'Just shield the match', [['n', 'Your hands round the flame. That was enough.'], ['mate', 'More for me.'], ['n', 'He coughs all the way home.']], 'You kept the match alive and left the rest to him.', 'He cups his hands round nothing: you, with the match.', {trust: 1, fx: [{flag: 'smk:first', v: 'no'}]}),
    c('blow', 'Blow the match out', [['mate', 'That was the only one!'], ['n', 'Twice round the hall. He can’t catch you.']], 'You blew out the only match. He has forgiven you, mostly.', 'He hides his hands from you, as if you might blow them out too.', {trust: 1, fx: [{flag: 'smk:first', v: 'no'}]}),
  ]),
  d('smk-chair', 'dad', 16, 21, 'The jacket on the chair', OWN('smk-chair'), [
    ['n', 'Your jacket is on his chair.'],
    ['dad', 'My father smoked.', 'close'],
    ['dad', 'I knew his floor by the cough.', 'close'],
  ], [
    c('own', '“It’s mine. I smoke.”', [['dad', 'I know. I wanted to hear who’d answer.'], ['n', 'He hangs it by the open window.']], 'You told him the truth. The jacket hung by the window all night.', 'He looks at your top pocket, then at you, then at the window.', {fx: [{flag: 'smk:dad', v: 'own'}]}),
    c('drawer', 'Put the packet on the table', [['n', 'Into the drawer, with the old tickets.'], ['dad', 'You know where it is. So do I.']], 'The packet is in the drawer with the old tickets. Neither of you has opened it.', 'He taps the closed drawer twice as he passes. Still shut.', {aff: 2, fx: [{flag: 'habit:smoke', v: false}, {flag: 'smk:quit', v: 'dad'}, {flag: 'smk:dad', v: 'drawer'}]}),
    c('stand', '“It’s from the stand. Everybody smokes there.”', [['dad', 'I stand there too.'], ['n', 'He folds the jacket and hands it over.']], 'You said it was the stand. He has stood there for thirty years.', 'He hands you your jacket, folded. He says nothing about it.', {aff: -1, fx: [{flag: 'smk:dad', v: 'lie'}]}),
  ], {needs: SMOKES}),
  d('beer-crate', 'crowd-dudu', 16, 19, 'The crate at the back', OWN('beer-crate'), [
    ['n', 'Under the last seat: a crate of SUNNY.'],
    ['n', 'A coat on top. The singer on that.'],
    ['crowd-dudu', 'Sixteen? The coat didn’t see you.'],
  ], [
    c('one', 'Have one, and make it last', [['n', 'Warm, bitter. You carry it like a cup.'], ['crowd-dudu', 'This one wants to see the match.']], 'One, all the way there. You remember every minute of the match.', 'He holds up one finger. One. He remembers.', {trust: 1, fx: [{flag: 'habit:drink', v: true}]}),
    c('keep-up', 'Keep up with him', [['n', 'Every word of the song. Then a kerb.'], ['crowd-dudu', 'Up. We scored. Believe me, you were there.']], 'You kept up with him. Somebody had to tell you the second half.', 'He offers you water before he offers you the song.', {trust: -1, fx: [{flag: 'habit:drink', v: true}, {flag: 'beer:over', v: true}]}),
    c('sing', 'Pass it back, and take the song', [['n', 'You sing it up to the driver.'], ['crowd-dudu', 'In tune! Sober! Who raised you?']], 'You passed the bottle back and took the song. The whole bus has it from you now.', 'He starts your line and waits for you to finish it.', {aff: 2, trust: 1}),
  ]),
  d('beer-eight', 'coach', 16, 20, 'Eight in the morning', OWN('beer-eight'), [
    ['n', 'Eight o’clock. Wet grass. A whistle.'],
    ['coach', 'Come here. Closer. Breathe.', 'close'],
  ], [
    c('say', 'Tell him, before he smells it', [['coach', 'Good. Saves me a question.'], ['n', 'You’re on the bench. He sits beside you.']], 'You told him yourself. One match on the bench, and he sat beside you.', 'He throws you a bib. A playing one.', {trust: 2, fx: [{flag: 'smk:coach', v: 'told'}]}),
    c('run', 'Say nothing, and run', [['n', 'Three lengths. Then the bush by the goal.'], ['coach', 'Now they all know. Water. Then two more.']], 'You ran it off, as far as the bush behind the goal.', 'He points at the bush, then at the tap. Water first.', {fx: [{flag: 'smk:coach', v: 'ran'}]}),
    c('home', 'Turn round and go home', [['n', 'Nobody calls after you.'], ['n', 'Thursday’s list has a line through one name.']], 'You walked off the wet grass. Your name has a line through it.', 'He looks up from the list, and down again.', {aff: -1, trust: -2, fx: [{flag: 'smk:coach', v: 'off'}]}),
  ], {needs: {has: ['beer:over']}}),
  d('smk-lap', 'pl-winger', 17, 26, 'Once round the pitch', OWN('smk-lap'), [
    ['pl-winger', 'Once round. I’ll give you the inside.'],
    ['n', 'Second corner flag. Your legs are fine.'],
    ['n', 'The rest of you stops.'],
  ], [
    c('bin', 'Bin the packet', [['n', 'You miss. You have to throw it twice.'], ['pl-winger', 'Next week. Same corner. We’ll see.']], 'The packet is in the bin by the gate. You have a race next week.', 'He looks at the second corner flag. You got past it last time.', {aff: 2, trust: 1, fx: [{flag: 'habit:smoke', v: false}, {flag: 'smk:quit', v: 'lap'}]}),
    c('walk', 'Walk the rest of the lap', [['n', 'He walks it backwards, bouncing the ball.'], ['pl-winger', 'You were quicker than me once.'], ['pl-winger', 'I never told you.']], 'You walked it. He told you that you used to be quicker.', 'He slows down before you have to ask.', {fx: [{flag: 'smk:lap', v: 'walked'}]}),
    c('boots', '“It’s the boots”', [['pl-winger', 'Sure. The boots.'], ['n', 'He gives you his. They fit.']], 'You blamed the boots. He lent you his, and they fitted.', 'He looks at your boots and says nothing, very loudly.', {aff: 0, trust: -1, fx: [{flag: 'smk:lap', v: 'boots'}]}),
  ], {needs: SMOKES}),
  d('smk-photo', 'pl-stopper', 17, 28, 'The photograph in the café', OWN('smk-photo'), [
    ['n', 'On the café wall: him, at twenty-three.'],
    ['n', 'Half-time. Sitting on a ball. Smoking.'],
    ['pl-stopper', 'They made a postcard of that.'],
    ['pl-stopper', 'Nobody made one of my stairs.'],
  ], [
    c('listen', 'Ask him about the stairs', [['pl-stopper', 'Forty-four. At eighteen I look for my keys.'], ['n', 'He turns the label to the wall.']], 'He stops at the eighteenth stair and looks for his keys. Now you know.', 'He shows you his keys. Already in his hand.', {aff: 1, trust: 2}),
    c('stub', 'Put yours out in his saucer', [['n', 'He looks at the saucer for a while.'], ['pl-stopper', 'Better than I played that whole season.']], 'You put it out in his saucer. He says it was your best match.', 'He turns his saucer upside down when you sit. Nothing to put out.', {aff: 2, trust: 1, needs: SMOKES, fx: [{flag: 'habit:smoke', v: false}, {flag: 'smk:quit', v: 'photo'}]}),
    c('postcard', 'Ask if there is a postcard left', [['n', 'A box of them, under the counter.'], ['n', 'He signs one, and crosses out the cigarette.']], 'You have the postcard. He drew a line through the cigarette.', 'He signs the air when he sees you. One was enough.', {aff: 1}),
  ]),
  d('smk-row', 'efi', 24, 36, 'Row thirty', OWN('smk-row'), [
    ['n', 'The steps to row thirty.'],
    ['n', 'At eighteen you stop, to see the pitch.'],
    ['efi', 'Nice view. You never used to like it.'],
  ], [
    c('last', 'Give him the packet and climb', [['n', 'Slowly, to the top. He carries the packet.'], ['efi', 'I’ll keep it. Ask me in a year.']], 'He has your last packet. He will not give it back.', 'He pats the pocket with your packet in it. One day more.', {aff: 2, trust: 2, fx: [{flag: 'habit:smoke', v: false}, {flag: 'smk:quit', v: 'row'}]}),
    c('season', '“After the season”', [['efi', 'Which one?'], ['n', 'He doesn’t say it badly. That’s worse.']], '“After the season,” you said. He asked which one.', 'He asks how the season is going. He doesn’t mean the table.', {fx: [{flag: 'smk:row', v: 'season'}]}),
    c('here', 'Watch it from row eighteen', [['n', 'A good row. It isn’t yours.'], ['n', 'Somebody asks you, politely, to move along.']], 'You watched from row eighteen. Your place upstairs stayed empty.', 'He looks up at row thirty, and sits down beside you in eighteen.', {aff: 0, trust: 1, fx: [{flag: 'smk:row', v: 'eighteen'}]}),
  ], {needs: SMOKES}),
  d('beer-keys', 'yaron', 24, 44, 'The keys', OWN('beer-keys'), [
    ['n', 'After the match, and the place after that.'],
    ['n', 'Your car keys. Four empty bottles.'],
    ['yaron', 'Whose are the bottles?', 'close'],
  ], [
    c('give', 'Push the keys across to him', [['n', 'He drives like he writes: slow, too hard.'], ['yaron', 'Back tomorrow. You make the coffee.']], 'You gave him the keys. He brought the car back, and you made the coffee.', 'He holds out his palm, joking. You both check your pocket.', {aff: 1, trust: 2, fx: [{flag: 'beer:keys', v: 'gave'}]}),
    c('walk', 'Leave the car, and walk', [['n', 'An hour and ten minutes, on foot.'], ['n', 'He sings the wrong half of every song.']], 'You walked home. The car had a ticket on it in the morning, and you framed it.', 'He asks if you are walking, and picks up his coat.', {aff: 2, trust: 1, fx: [{flag: 'beer:keys', v: 'walked'}]}),
    c('drive', '“I’m fine”', [['n', 'He stands in front of the car.'], ['yaron', 'Be angry with me tomorrow.'], ['n', 'You sit on the bonnet until it’s light.']], 'You said you were fine. He stood in front of the car until you weren’t going anywhere.', 'He stands between you and the door for a second. Out of habit.', {aff: -1, trust: 1, fx: [{flag: 'beer:keys', v: 'stopped'}]}),
  ], {needs: {has: ['habit:drink']}}),
]
