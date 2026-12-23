/**
 * LIFE · the acts in the street — the words of the act HUD: one goal readable in a second, a how-to in a few words, the
 * tap way's button. English source, short game words; no club, no date, no score, no real person.
 */
export const ACTS3D_WORDS: Record<string, string> = {
  'story.act3d.ui.ready': 'Ready', 'story.act3d.ui.go': 'Go!', 'story.act3d.ui.time': 'Time', 'story.act3d.ui.streak': 'in a row',
  'story.act3d.ui.again': 'Go again', 'story.act3d.ui.carry-on': 'Carry on', 'story.act3d.ui.leave': 'Leave it', 'story.act3d.ui.stars': '{n} of 3 stars',
  'story.act3d.ui.label': 'The act, played in the street',

  // the shell's intro for an act in the street: its kicker, and each act's goal in six words or fewer
  'story.act3d.ui.kicker': 'In the street',
  'story.act3d.do.penalty-wall': 'Draw the ball to the lit squares', 'story.act3d.do.tile-flick': 'Stop the ball on the chalk',
  'story.act3d.do.first-touch': 'Draw the shot. Beat the keeper', 'story.act3d.do.shirt-rescue': 'Carry the crates without dropping one',
  'story.act3d.do.last-bus': 'Run. Catch the bus before it goes', 'story.act3d.do.four-journeys': 'Run. Catch the bus before it goes',
  'story.act3d.do.banner-crew': 'Pull with the crew. Raise it', 'story.act3d.do.terrace-echo': 'Answer the crowd’s chant',

  // the one number that mattered
  'story.act3d.stat.kick.wall': '{n} squares hit · best run {best}', 'story.act3d.stat.kick.kerb': '{n} stopped on the chalk',
  'story.act3d.stat.kick.goal': '{n} past him · best run {best}', 'story.act3d.stat.kick.pass': '{n} passes found',
  'story.act3d.stat.carry': '{n} of {of} crates at the stall', 'story.act3d.stat.run.made': 'On with {n} s to spare', 'story.act3d.stat.run.short': '{n} m short',
  'story.act3d.stat.rope': '{n} pulls on the call · {off} off it', 'story.act3d.stat.chant': '{n} of {of} answered in time',

  // how the story changes, per flag value
  'story.act.penalty-wall.story.some': 'The squares are yours. The wall remembers the thud of your ball.', 'story.act.penalty-wall.story.none': 'The chalk stays clean. Next time.',
  'story.act.tile-flick.story.won': 'Yours stopped nearest. The other boy pays up.', 'story.act.tile-flick.story.bent': 'Too hard every time. The kerb wins this one.', 'story.act.tile-flick.story.lost': 'His stopped nearer. He’ll remind you.',
  'story.act.first-touch.story.score': 'Between the jackets. They pick you first now.', 'story.act.first-touch.story.assist': 'He scored off your pass. He knows your name.', 'story.act.first-touch.story.recovered': 'Not today. You got the ball back, at least.',
  'story.act.shirt-rescue.story.saved': 'The shirts got to the stall whole.', 'story.act.shirt-rescue.story.faded': 'Some went in the road. The stall takes what’s left.',
  'story.act.last-bus.story.read': 'You made the last one home.', 'story.act.last-bus.story.guessed': 'It went without you. You got there another way.',
  'story.act.four-journeys.story.made': 'You made it on time.', 'story.act.four-journeys.story.late': 'Late. They started without you.',
  'story.act.banner-crew.story.level': 'It went up straight. The end saw it.', 'story.act.banner-crew.story.crooked': 'It went up crooked. It still went up.',
  'story.act.terrace-echo.story.some': 'The end sang it back louder. You were part of it.', 'story.act.terrace-echo.story.none': 'You mouthed it. Next time, out loud.',

  'story.act3d.how.kick.wall': 'Draw a line from the ball to a lit square', 'story.act3d.how.kick.kerb': 'Swipe up: the speed is how far it rolls',
  'story.act3d.how.kick.goal': 'Draw the ball’s way round him', 'story.act3d.how.kick.pass': 'Draw the pass ahead of the runner',
  'story.act3d.kick.goal.wall': 'Hit the lit squares', 'story.act3d.kick.goal.wall.late': 'They’re moving. Keep hitting',
  'story.act3d.kick.goal.kerb': 'Stop it on the lit tile', 'story.act3d.kick.goal.kerb.late': 'Last balls. Stop it dead',
  'story.act3d.kick.goal.goal': 'Score past him', 'story.act3d.kick.goal.goal.late': 'He’s quicker now. Bend it',
  'story.act3d.kick.goal.pass': 'Find the runner', 'story.act3d.kick.goal.pass.late': 'He’s flying. Lead him more',
  'story.act3d.kick.hint.wall': 'The ball flies the line you draw. Bend it past the boy.', 'story.act3d.kick.hint.kerb': 'Softer. Let it die on the chalk.',
  'story.act3d.kick.hint.goal': 'He goes where your line starts. Start one way, finish the other.', 'story.act3d.kick.hint.pass': 'Aim where he’ll be, not where he is.',
  'story.act3d.score.kick': 'hits', 'story.act3d.tap.kick': 'Kick it for me',

  'story.act3d.how.carry': 'Hold to walk. Slide to steady the stack', 'story.act3d.carry.goal.walk': 'Get the crates to the stall', 'story.act3d.carry.goal.hold': 'Hold to walk',
  'story.act3d.carry.goal.lean': 'It’s leaning — slide under it', 'story.act3d.carry.goal.wind': 'Wind! Keep it straight', 'story.act3d.carry.goal.done': 'Crates down',
  'story.act3d.carry.hint': 'Stop and let him pass. Slow on the wet.', 'story.act3d.score.carry': 'crates', 'story.act3d.tap.carry': 'Steady it',

  'story.act3d.how.run': 'Hold to sprint. Swipe to dodge, up to hop', 'story.act3d.run.goal.run': 'Catch the bus', 'story.act3d.run.goal.alley': 'Alley open — cut through',
  'story.act3d.run.goal.door': 'Doors shut! Bang on them', 'story.act3d.run.goal.made': 'On the bus', 'story.act3d.run.goal.gone': 'It’s gone',
  'story.act3d.run.hint': 'Sprint, then let go before you run dry. The arrows are a shortcut.', 'story.act3d.score.run': 'metres', 'story.act3d.tap.run': 'Run for me',

  'story.act3d.how.rope': 'Pull down when the ring closes', 'story.act3d.rope.goal.pull': 'Heave on the call', 'story.act3d.rope.goal.crooked': 'Crooked — pull on time to level it',
  'story.act3d.rope.goal.wind': 'Gusts! Keep heaving', 'story.act3d.rope.goal.up': 'It’s up', 'story.act3d.rope.goal.short': 'Not all the way',
  'story.act3d.rope.hint': 'Wait for the ring. Pull with them, not before.', 'story.act3d.score.rope': 'in time', 'story.act3d.tap.rope': 'Pull',

  'story.act3d.how.chant': 'Tap as each mark hits your ring', 'story.act3d.chant.goal.call': 'Listen to the call', 'story.act3d.chant.goal.answer': 'Your turn — answer them',
  'story.act3d.chant.goal.rest': 'Louder…', 'story.act3d.chant.goal.done': 'The end sang with you',
  'story.act3d.chant.hint': 'Same rhythm they just did. Tap on the ring.', 'story.act3d.score.chant': 'in a row', 'story.act3d.tap.chant': 'Sing along',

  // wave 1 of the mini-games: the friend on the run, the drawn ball and the boy in goal
  'story.act3d.title.run': 'Run for the bus',
  'story.act3d.do.street-football': 'Beat your mate, bins for posts',
  'story.act3d.stat.run.both': 'Both of you on, {n} s to spare',
  'story.act3d.stat.run.walk': '{n} m short, together',
  'story.act.run.story.both': 'You went back, and you both made it. He won’t forget that.',
  'story.act.run.story.walked': 'It left without you two. You got there another way, together.',
  'story.act3d.run.goal.breath': 'No breath. Walk it off',
  'story.act3d.run.goal.pal': 'He’s stopped. Go back, or go on?',
  'story.act3d.run.goal.back': 'Go and get him',
  'story.act3d.run.ctl.sprint': 'Hold to sprint',
  'story.act3d.run.ctl.back': 'Go back for him',
  'story.act3d.run.say.stitch': '“Wait… I’ve got a stitch!”',
  'story.act3d.run.say.on': '“Go! Hold the door for me!”',
  'story.act3d.run.say.back': '“What are you doing? Go!”',
  'story.act3d.run.say.with': '“Together, then. Come on!”',
  'story.act3d.run.say.breath': '“Breathe! It’s still there!”',
  'story.act3d.kick.goal.dive': 'His turn. Watch his eyes',
  'story.act3d.kick.say.hello': '“Go on. You won’t get one past me.”',
  'story.act3d.kick.say.again': '“You again. I know all your corners.”',
  'story.act3d.kick.say.saved': '“Mine!”',
  'story.act3d.kick.say.same': '“Same corner? I’m not blind.”',
  'story.act3d.kick.say.feint': '“Not that trick again.”',
  'story.act3d.kick.say.fooled': '“Where did THAT go?”',
  'story.act3d.kick.say.goal': '“Lucky.”',
  'story.act3d.kick.say.three': '“Fine. Fine! That was good.”',
  'story.act3d.kick.say.last': '“Last ball. Make it count.”',
  'story.act3d.kick.say.my-turn': '“My turn! Get in goal.”',
  'story.act3d.kick.say.you-saved': '“No way! All right, take one more.”',
  'story.act3d.kick.say.he-scored': '“And THAT is how you do it!”',
}
