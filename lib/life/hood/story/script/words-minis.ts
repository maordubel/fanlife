/**
 * LIFE · the hood — the words of the story's own mini-games (Wave 4, item 12: `acts/scenes/street-football.ts`,
 * `shirt-memory.ts`, `bus-fare.ts`) and the memories they leave on the aftermath card. English, our own short game
 * words, said like a mate; no year, no score, no club, no real person, no fare of any year.
 */
type Aw = {title: string; how: string; tap: string; meter: string; scene: string; do: string; goal: Record<string, string>; hint: Record<string, string>; story: Record<string, string>; bark: Record<string, string>}
const act = (id: string, w: Aw): Record<string, string> => ({
  [`story.act.${id}.title`]: w.title, [`story.act.${id}.how`]: w.how, [`story.act.${id}.tap`]: w.tap, [`story.act.${id}.meter`]: w.meter,
  [`story.act.${id}.scene`]: w.scene, [`story.act.${id}.do`]: w.do, [`story.act.${id}.goal`]: Object.values(w.goal)[0]!,
  ...Object.fromEntries(Object.entries(w.goal).map(([k, v]) => [`story.act.${id}.goal.${k}`, v])),
  ...Object.fromEntries(Object.entries(w.hint).map(([k, v]) => [`story.act.${id}.hint.${k}`, v])),
  ...Object.fromEntries(Object.entries(w.story).map(([k, v]) => [`story.act.${id}.story.${k}`, v])),
  ...Object.fromEntries(Object.entries(w.bark).map(([k, v]) => [`story.act.${id}.bark.${k}`, v])),
})

export const MINI_ACT_WORDS: Record<string, string> = {
  ...act('street-football', {title: 'Street football', how: 'Swipe up from the ball. Aim where the keeper is going, not where he is. The bins are the posts.', tap: 'Shoot into the open side', meter: 'Goals',
    scene: 'The street at dusk, two bins for posts, your mate in goal.', do: 'Beat your mate, bins for posts',
    goal: {aim: 'Swipe up past the keeper', lead: 'Aim where he is going', last: 'Next goal wins'},
    hint: {aim: '“Go on then. Hit it.”', lead: '“Too slow! Saw that coming.”', last: '“Next goal wins. Always.”'},
    story: {won: 'Three past him. He says the bin moved.', close: 'One or two went in. Tomorrow, same bins.', lost: 'He saved the lot. You will hear about it all week.'},
    bark: {goal: '“Lucky.”', saved: '“Mine!”', post: '“Bin! The bin is out!”', wide: '“That one’s in the next street.”', weak: '“Was that a pass?”', last: '“Next goal wins!”', winner: '“Fine. Fine! Again tomorrow.”'}}),
  ...act('shirt-memory', {title: 'The rail', how: 'Look at the rail first, then turn two shirts at a time. A twin pair stays up; two that differ fold back.', tap: 'Turn the next shirt', meter: 'Pairs',
    scene: 'Dad’s cupboard, his shirts on the rail, each one twice.', do: 'Find every shirt’s twin',
    goal: {look: 'Remember the rail', first: 'Turn a shirt', second: 'Now find its twin'},
    hint: {look: '“Have a good look. Every one has a story.”', first: '“Start anywhere. I know where they all are.”', second: '“That one? Its twin was up near the top.”'},
    story: {whole: 'The whole rail, pair by pair. He tells you each one out loud.', most: 'Most of the rail. He fills in the rest from memory.', some: 'A few pairs. He hangs the rest back himself, slowly.'},
    bark: {pair: '“That’s the one.”', run: '“You remember better than me.”', miss: '“Not that one. Look at the collar.”', whole: '“All of them. Take whichever you want.”', 'got-there': '“Got there in the end.”'}}),
  ...act('bus-fare', {title: 'Exact fare', how: 'Drag coins from your palm into the tray. Exact fare only: no change, and the washer is not money. Pay before the doors close.', tap: 'Put in the next coin', meter: 'Fare',
    scene: 'The bus at the corner, doors open, the driver’s hand on the lever.', do: 'Exact fare before the doors',
    goal: {count: 'Count the fare into the tray', drop: 'Into the tray', hurry: 'The doors are closing'},
    hint: {count: '“Exact fare. I’ve no change.”', drop: '“In the tray, not my hand.”', hurry: '“Last call!”'},
    story: {'on-time': 'Exact fare, a seat at the back. Nobody looks up.', 'last-second': 'On as the doors fold shut. Standing all the way.', missed: 'The doors shut. He opens them again, with a look.'},
    bark: {washer: '“That’s a washer, son.”', 'no-change': '“No change. Exact fare.”', hurry: '“Doors!”', on: '“Go on, sit down.”', just: '“Lucky. Hold on.”', gone: '“Oi! Fine, get on.”'}}),
  // what each one leaves on the mission's aftermath card (`remember.ts` AFTER)
  'story.mem.act.street.won': 'Your mate tells it at school: three past him, and the bin moved.',
  'story.mem.act.street.close': 'Next goal wins, he said. It went on until it was dark.',
  'story.mem.act.street.lost': 'He kept all five out. He still brings it up.',
  'story.mem.act.rail.whole': 'Every shirt found its twin. Dad hummed the whole time.',
  'story.mem.act.rail.most': 'Most of the rail came back to you. Dad did the rest.',
  'story.mem.act.rail.some': 'You mixed the shirts up. Dad did not mind; he told you each one.',
  'story.mem.act.fare.on-time': 'Exact fare, counted in your palm. The driver nodded.',
  'story.mem.act.fare.last-second': 'On as the doors shut, your heart still going.',
  'story.mem.act.fare.missed': 'The doors shut in your face. He opened them again, and let you know about it.',
}
