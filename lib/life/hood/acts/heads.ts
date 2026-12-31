/**
 * LIFE · the hood — THE LAST HEADLINE of an act (owner 26.12.2026: "a more exact and more enjoyable title for every star").
 * One star, two, three: each is said in the world the game was played in (a ball, a terrace, a race against the whistle, a
 * lane at night, a table, a heart), never with one word for them all. A star he can still go back for is said as an
 * invitation; found at the gate, with nothing earned, is a red card. Pure: the component is `GlassShell.tsx`.
 */
export type HeadWorld = 'ball' | 'stand' | 'road' | 'lane' | 'table' | 'heart'

const ACTS: Readonly<Record<Exclude<HeadWorld, 'table'>, readonly string[]>> = {
  ball: ['street-football', 'first-touch', 'penalty-wall', 'combo-two', 'chalk-goal', 'tile-flick', 'ball-back', 'dust-trials', 'hold-result', 'cup-table'],
  stand: ['terrace-echo', 'drum-tempo', 'capo-lead', 'march-walk', 'encore-beat', 'banner-crew', 'tifo-mosaic', 'mosaic-raise', 'cloth-roll', 'on-shoulders', 'four-sightlines', 'find-my-people'],
  road: ['last-bus', 'four-journeys', 'platform-run', 'concourse-walk', 'convoy-ride', 'one-taxi', 'bus-list', 'bus-fare', 'through-crowd'],
  lane: ['alley-run', 'gate-flare', 'raid-slip', 'storeroom-raid', 'derby-eve', 'before-the-street', 'run-for-it', 'roof-run'],
  heart: ['two-minutes', 'hold-tongue', 'phone-call', 'dads-hand', 'dads-pace', 'lost-scarf', 'keepsake-give', 'first-voice', 'longer-than-you', 'over-the-hats', 'half-the-yard', 'one-ear', 'till-the-glass', 'since-new', 'eye-level', 'three-windows', 'turn-and-take', 'who-was-there', 'shelter-shift', 'lost-child', 'straight-face', 'guarantee-sign', 'cuff-roll', 'drive-dad', 'radio-dial'],
}
/** the world an act is played in: whatever is not named lies on a table (cards, coins, prints, trays) */
export const headWorld = (act: string): HeadWorld => (Object.keys(ACTS) as (keyof typeof ACTS)[]).find(k => ACTS[k].includes(act)) ?? 'table'

/** the words, two for every star; the second of one star asks him back */
export const HEAD_WORDS: Readonly<Record<string, string>> = {
  'story.act.head.none': 'Red card',
  'story.act.head.none.soft': 'Not your day',
  'story.act.head.ball.3.0': 'Hat-trick!', 'story.act.head.ball.3.1': 'Top corner!',
  'story.act.head.ball.2.0': 'Post, and in!', 'story.act.head.ball.2.1': 'A brace!',
  'story.act.head.ball.1.0': 'Off the bar!', 'story.act.head.ball.1.1': 'Second leg?',
  'story.act.head.stand.3.0': 'The whole end sings', 'story.act.head.stand.3.1': 'The stand is up!',
  'story.act.head.stand.2.0': 'Half the end sings', 'story.act.head.stand.2.1': 'Voice gone',
  'story.act.head.stand.1.0': 'A solo', 'story.act.head.stand.1.1': 'Still warming up',
  'story.act.head.road.3.0': 'Before kick-off', 'story.act.head.road.3.1': 'Best seat, too',
  'story.act.head.road.2.0': 'In the 90th', 'story.act.head.road.2.1': 'By a whisker',
  'story.act.head.road.1.0': 'Gate’s shut', 'story.act.head.road.1.1': 'After the whistle',
  'story.act.head.lane.3.0': 'Like a ghost', 'story.act.head.lane.3.1': 'Nobody saw you',
  'story.act.head.lane.2.0': 'By a whisker', 'story.act.head.lane.2.1': 'Heart in mouth',
  'story.act.head.lane.1.0': 'Caught', 'story.act.head.lane.1.1': 'They saw you',
  'story.act.head.table.3.0': 'Frame it!', 'story.act.head.table.3.1': 'Eagle eye',
  'story.act.head.table.2.0': 'One sticker short', 'story.act.head.table.2.1': 'Your own way',
  'story.act.head.table.1.0': 'Back to the pile', 'story.act.head.table.1.1': 'One more packet',
  'story.act.head.heart.3.0': 'With a full heart', 'story.act.head.heart.3.1': 'This one stays',
  'story.act.head.heart.2.0': 'Nearly a full heart', 'story.act.head.heart.2.1': 'Heart in mouth',
  // a scene of the story: how it ended is the story, so one star never says it was missed
  'story.act.head.quiet.1.0': 'A small moment', 'story.act.head.quiet.1.1': 'Yours too',
  'story.act.head.heart.1.0': 'Not this time', 'story.act.head.heart.1.1': 'There’s tomorrow',
}

/** what the card counts, when it is one and when it is none: "1 seconds" and "slipped 0 times" are said by nobody (26.12.2026) */
export const STAT_FEW: Readonly<Record<string, string>> = {
  'story.act.drum-tempo.hold-back.stat.one': 'One second at your pace',
  'story.act.touchline-mic.silence.stat.one': 'One second without a word',
  'story.act.guarantee-sign.nameless.stat.one': 'You put the pen down once',
  'story.act.guarantee-sign.nameless.stat.none': 'You never put the pen down',
  'story.act.pocket-check.unpack.stat.one': 'One thing came home',
  'story.act.pocket-check.unpack.stat.none': 'Nothing left the bag',
  'story.act.lost-scarf.lace.stat.one': 'It hurt once',
  'story.act.lost-scarf.lace.stat.none': 'It never hurt',
  'story.act.packet-open.envelope.stat.none': 'Nothing tore',
  'story.act.keepsake-give.envelope.stat.one': 'His hand went back once',
  'story.act.keepsake-give.envelope.stat.none': 'His hand never went back',
  'story.act.keepsake-give.megaphone.stat.one': 'It took you one second',
  'story.act.keepsake-give.scarf.stat.one': 'His hand slipped once',
  'story.act.keepsake-give.scarf.stat.none': 'His hand never slipped',
  'story.act3d.stat.run.short.one': 'One metre short',
  'story.act3d.stat.run.walk.one': 'One metre short, together',
  'story.act3d.stat.panes.one': 'You came once out of {of}',
  'story.act3d.stat.square.line.none': 'Not one pair of hands came down',
  'story.act3d.stat.square.line.one': 'One pair of hands came down',
  'story.act3d.stat.hush.silent.one': 'One second, and not a word',
  'story.act3d.stat.level.one': 'One second, and then his eyes',
  'story.act3d.stat.level.brought.one': 'One second that felt like a season',
  'story.act3d.stat.level.whistle.one': 'One second, two fingers, one answer',
}
/** the line under the headline, in the form its number asks for */
export function statKey(s: {key: string; vars: Readonly<Record<string, string>>}): string {
  const k = `${s.key}.${s.vars.n === '1' ? 'one' : s.vars.n === '0' ? 'none' : ''}`
  return k in STAT_FEW ? k : s.key
}

/** the key of the headline: the act's world, his stars, and which of the two (the same end always reads the same) */
export function headKey(act: string, stars: number, o: {story: string; again: boolean}): string {
  if (stars < 1) return headWorld(act) === 'ball' || headWorld(act) === 'stand' ? 'story.act.head.none' : /* nobody is shown a card for a wall that got wet */ 'story.act.head.none.soft'
  // `story.act.<act>.<scene>.story.<end>`: a scene the story brings is told in the heart's words, wherever it is played
  const scene = /^story\.act\.[^.]+\.[^.]+\.story\./.test(o.story)
  let h = 0; for (const c of act + o.story) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return `story.act.head.${scene ? (stars === 1 ? 'quiet' : 'heart') : headWorld(act)}.${Math.min(3, stars)}.${stars === 1 ? (o.again ? 1 : 0) : (h >>> 3) & 1}`
}
