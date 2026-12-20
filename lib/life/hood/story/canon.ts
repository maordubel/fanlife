/**
 * LIFE · the hood — THE CANON ROUTES (rule life-playable-screenplay): the ways of the Hapoel Tel Aviv canon stations from
 * 1991 to the Double, each a route of its own (inside, late, outside, radio, TV, at work, told), with its own verb, its own
 * gate where the canon puts one, its own aftermath, and a later scene that remembers it. Pure data and three readers.
 *
 * No club name, date, score or real person here: the fixture under each station is the club layer's
 * (`lib/clubs/life/hta-canon.ts`, `tracks.ts`) and reaches the screen only through the spoiler gate. Gate 7 and Gate 5 are
 * the canon's own names for Dad's stand and the friends' end, so they are said on the screen.
 *
 * What comes back, and where:
 *   · the aftermath card says the route he took (`CANON_MEMORIES`, one line swapped for the one that knows);
 *   · missed or late is a scene too: carried on, the aftermath is the late or the outside line, never a fail;
 *   · the next station's first beat remembers the last one's route (`CANON_CALLBACKS`, the inner voice on accepting);
 *   · the Double says back every gate he has gone in by since 1999 (`gateHistory`, `CANON_AFTER`).
 */
import type {StoryState} from './types'

export type Route = 'inside' | 'late' | 'outside' | 'radio' | 'tv' | 'work' | 'told'
/** the engine's verbs (rule life-beat-writing §1), plus the two a radio and a wall need */
export type BeatVerb = 'TAP_OBJECT' | 'SHOW_TICKET' | 'FOLLOW' | 'HOLD' | 'DRAG' | 'WAIT' | 'TUNE' | 'LISTEN' | 'LEAVE'
export type RouteCard = {route: Route; verb: BeatVerb; gate?: '7' | '5'}

/** by station mission, by way: what each way is (every way of a station has its own verb) */
export const CANON_ROUTES: Readonly<Record<string, Readonly<Record<string, RouteCard>>>> = {
  'hta-another-home': {'the-note': {route: 'inside', verb: 'SHOW_TICKET'}, broom: {route: 'work', verb: 'DRAG'}, 'the-door': {route: 'outside', verb: 'LISTEN'}},
  'hta-cup-stall': {'hand-it-over': {route: 'inside', verb: 'TAP_OBJECT'}, 'close-it': {route: 'late', verb: 'DRAG'}, 'tv-with-dad': {route: 'tv', verb: 'TUNE'}},
  'hta-sixteen-years': {'stand-with-him': {route: 'inside', verb: 'FOLLOW', gate: '5'}, early: {route: 'inside', verb: 'SHOW_TICKET', gate: '5'}, 'dads-car': {route: 'inside', verb: 'WAIT', gate: '7'}, elsewhere: {route: 'radio', verb: 'TUNE'}},
  'hta-four-days': {crowd: {route: 'inside', verb: 'FOLLOW', gate: '7'}, 'the-steps': {route: 'inside', verb: 'HOLD', gate: '5'}},
  'hta-the-double': {'gate-7': {route: 'inside', verb: 'SHOW_TICKET', gate: '7'}, 'gate-5': {route: 'inside', verb: 'FOLLOW', gate: '5'}},
}
/** the stations whose night can be missed or reached late: each has its own late and outside scene */
export const CANON_MISSABLE: readonly string[] = ['hta-cup-stall', 'hta-sixteen-years', 'hta-four-days', 'hta-the-double']

type S = Pick<StoryState, 'flags' | 'keeps'>
const way = (mission: string) => (s: S): unknown => s.flags[`track:${mission}:way`]
const witness = (mission: string) => (s: S): unknown => s.flags[`story:witness:${mission}`]

/** the aftermath that knows how he lived it: late or outside first (a scene, never a fail), then the way he took */
export const CANON_MEMORIES: readonly {key: string; when: (s: S) => boolean; to: string}[] = [
  ...CANON_MISSABLE.flatMap(m => [
    {key: `story.m.${m}.aftermath`, when: (s: S) => witness(m)(s) === 'late', to: `story.canon.${m}.after.late`},
    {key: `story.m.${m}.aftermath`, when: (s: S) => witness(m)(s) === 'heard-outside', to: `story.canon.${m}.after.outside`},
  ]),
  ...Object.entries(CANON_ROUTES).flatMap(([m, ways]) => Object.keys(ways).map(w => ({key: `story.m.${m}.aftermath`, when: (s: S) => way(m)(s) === w, to: `story.canon.${m}.after.${w}`}))),
]

/** the gates he went in by, in the order he lived them (the canon's 1999, the two ends of 1996–97, 2000, the Double) */
const GATE_OF: readonly [string, Readonly<Record<string, '7' | '5'>>][] = [
  ['hta-two-gates', {'dads-gate': '7', 'friends-gate': '5'}],
  ['hta-sixteen-years', {'dads-car': '7', 'stand-with-him': '5', early: '5'}],
  ['hta-four-days', {crowd: '7', 'the-steps': '5'}],
  ['hta-the-double', {'gate-7': '7', 'gate-5': '5'}],
]
export function gateHistory(flags: Readonly<Record<string, unknown>>): ('7' | '5')[] {
  const out: ('7' | '5')[] = []
  for (const [m, by] of GATE_OF) { const w = flags[`track:${m}:way`]; if (typeof w === 'string' && by[w]) out.push(by[w]!) }
  return out
}
/** the Double's line on his gates: always Dad's, always the friends', or both doors (each switch counted, not only the last) */
export function gateLine(flags: Readonly<Record<string, unknown>>): string | null {
  const g = gateHistory(flags)
  if (g.length < 2) return null
  return g.every(x => x === '7') ? 'story.canon.gates.seven' : g.every(x => x === '5') ? 'story.canon.gates.five' : 'story.canon.gates.both'
}
/** said on the aftermath card because of older choices (merged into remember.ts → AFTER) */
export const CANON_AFTER: readonly {mission: string; when: (s: S) => boolean; key: string}[] = (['seven', 'five', 'both'] as const)
  .map(k => ({mission: 'hta-the-double', when: (s: S) => gateLine(s.flags) === `story.canon.gates.${k}`, key: `story.canon.gates.${k}`}))

/** the inner voice on accepting a station: the last station's route, said back (merged into feel/voice.ts → CALLBACKS) */
const cb = (mission: string, from: string, w: string, key: string) => ({mission, when: (s: StoryState) => s.flags[`track:${from}:way`] === w, key: `story.canon.cb.${key}`})
export const CANON_CALLBACKS: readonly {mission: string; when: (s: StoryState) => boolean; key: string}[] = [
  cb('hta-cup-stall', 'hta-another-home', 'the-note', 'note'), cb('hta-cup-stall', 'hta-another-home', 'broom', 'broom'), cb('hta-cup-stall', 'hta-another-home', 'the-door', 'wall'),
  cb('hta-sixteen-years', 'hta-cup-stall', 'hand-it-over', 'bus'), cb('hta-sixteen-years', 'hta-cup-stall', 'close-it', 'second-half'), cb('hta-sixteen-years', 'hta-cup-stall', 'tv-with-dad', 'dads-set'),
  cb('hta-four-days', 'hta-sixteen-years', 'elsewhere', 'radio'), cb('hta-four-days', 'hta-sixteen-years', 'dads-car', 'walked-ahead'),
  cb('hta-four-days', 'hta-sixteen-years', 'stand-with-him', 'ofir'), cb('hta-four-days', 'hta-sixteen-years', 'early', 'ofir'),
  cb('hta-the-double', 'hta-four-days', 'crowd', 'his-hand'), cb('hta-the-double', 'hta-four-days', 'the-steps', 'steps'),
]

export const CANON_WORDS: Readonly<Record<string, string>> = {
  // There Is Another Home: three ways in, and the one that stays outside
  'story.canon.hta-another-home.after.the-note': 'The usher reads the note, folds it, hands it back. Inside, the parquet is louder than rain.',
  'story.canon.hta-another-home.after.broom': 'You swept a row and stayed for the second half on the stairs. Nobody asks a broom for a ticket.',
  'story.canon.hta-another-home.after.the-door': 'You never saw the floor. Through the wall, the last horn sounded like the whole hall standing up.',
  // The Cup Is Red: the bus, the second half, Dad's set
  'story.canon.hta-cup-stall.after.hand-it-over': 'The early bus, the banner across your knees, a hall that isn’t ours. You were in from the tip-off.',
  'story.canon.hta-cup-stall.after.close-it': 'Two bags, a padlock, the late bus. You came in at the second half and the noise was already standing.',
  'story.canon.hta-cup-stall.after.tv-with-dad': 'Dad watched a whole basketball game for you. At the horn he said nothing, and turned it up.',
  'story.canon.hta-cup-stall.after.late': 'You reached the hall as the doors opened the other way. You read it on the first faces out.',
  'story.canon.hta-cup-stall.after.outside': 'The doors were shut. You heard it from the pavement: a roof full of noise, then a street full of it.',
  // Sixteen Years: Gate 5's minibus, in early, Dad's car through Gate 7, or a radio somewhere else
  'story.canon.hta-sixteen-years.after.stand-with-him': 'Behind the goal with the Gate 5 lot. Ofir watched your face instead of the pitch.',
  'story.canon.hta-sixteen-years.after.early': 'You were on the steps before the floodlights and watched the ground fill, end by end.',
  'story.canon.hta-sixteen-years.after.dads-car': 'You walked in ahead of Dad through Gate 7. He kept a hand on your shoulder anyway, like before.',
  'story.canon.hta-sixteen-years.after.elsewhere': 'A small radio, far from the stadium, nobody to hug. You told the first person who walked past.',
  'story.canon.hta-sixteen-years.after.late': 'You came up the steps into the last of it. The man beside you told you the rest with his hands.',
  'story.canon.hta-sixteen-years.after.outside': 'You never got in. Outside, the roar told you before any radio could.',
  // Four Days: Dad's hand among the Gate 7 men, or the steps with Gate 5
  'story.canon.hta-four-days.after.crowd': 'You found the watch, then the hand. When enough was enough, he held on past the whistle.',
  'story.canon.hta-four-days.after.the-steps': 'From the steps the whole small ground. Dad a dot by the gate. You waved anyway.',
  'story.canon.hta-four-days.after.late': 'You got in for the last minutes. Enough was already enough; you heard it from the faces.',
  'story.canon.hta-four-days.after.outside': 'The little ground was full. You heard it from the street, and the street did the rest.',
  // The Double: which gate, and who walks out beside him
  'story.canon.hta-the-double.after.gate-7': 'Through Gate 7 with Dad, the way you first came in. On the way out he let you lead.',
  'story.canon.hta-the-double.after.gate-5': 'Through Gate 5 with the lads. On the way out you looked for Dad’s cap in the other crowd.',
  'story.canon.hta-the-double.after.late': 'You came in for the penalties. The double was the first thing you saw, and the last.',
  'story.canon.hta-the-double.after.outside': 'The gates were shut. A full stadium on the other side, and you on this one, hearing every kick.',
  'story.canon.gates.seven': 'Gate 7, every time. Dad has stopped saying it; he just walks.',
  'story.canon.gates.five': 'Gate 5, every time now. Dad waited at the other end anyway.',
  'story.canon.gates.both': 'Gate 7, Gate 5, and back again. You know both doors now, and who waits at each.',
  // what the next station remembers, said as he takes it
  'story.canon.cb.note': 'Efi still has your signed note. Folded in four, in her coat.',
  'story.canon.cb.broom': 'The hall’s floor knows your broom by now.',
  'story.canon.cb.wall': 'Last time there was a wall between you and the noise.',
  'story.canon.cb.bus': 'Last cup, you were on the 18:30 with a banner on your knees.',
  'story.canon.cb.second-half': 'Last cup you came in at the second half. Not this time.',
  'story.canon.cb.dads-set': 'Dad watched basketball once, for you. He hasn’t mentioned it. He hasn’t forgotten.',
  'story.canon.cb.radio': 'The last cup came to you through a radio. This one you’ll see.',
  'story.canon.cb.walked-ahead': 'Last final you walked in ahead of him. He remembers.',
  'story.canon.cb.ofir': 'Ofir still asks what your face looked like that night.',
  'story.canon.cb.his-hand': 'Four days ago he held on past the whistle. He hasn’t really let go.',
  'story.canon.cb.steps': 'Four days ago you waved from the steps. He saw.',
}
