/**
 * LIFE · the hood — WHAT COMES BACK (story overhaul, 22.12.2026). Pure.
 *
 * Six things a life was given and never saw again now return, each once, on a later aftermath card (`remember.ts → AFTER`):
 *   · the corner wall: the street talks about the piece on the club's next station, and at sixty it still shows through;
 *   · the club's own chapter (`local-<club>`): its turn is said back on a later card of the same life;
 *   · the club's kept thing: shown to a stranger at the bus stop (f16-bigger, the way he answered), found in the box (f29);
 *   · the kitchen table: the prep's card says the way it was solved, not the same line on every big night.
 *   · the last sticker of the page (M04), and the end he led on a match night (terrace.ts).
 * A line that says he was there, went, refused or still has a thing asks the save first (`gone`, `there`): the test
 * `life-story-overhaul` holds a table of what every line claims and lives every combination against it.
 * Every line reads a flag or a keep the story already writes; words in `payoff-words.ts`. No club, date or score here.
 *
 * GOLD EXTRA (not in the owner's book): the callbacks below; the book's own scenes are only read.
 */
import {HEISTS, NEEDS, PREP_WAY_IDS, prepId} from './heist'
import {witnessFlag} from './miss'
import type {StoryState} from './types'

type S = Pick<StoryState, 'flags' | 'keeps'>
type After = {mission: string; when: (s: S) => boolean; key: string}
const flag = (f: string, v: string) => (s: S): boolean => s.flags[f] === v
const met = (id: string, v: string) => flag(`story:met:${id}`, v)
/** he was there for all of it: the night was not missed and carried on from (miss.ts) */
const there = (id: string) => (s: S): boolean => s.flags[witnessFlag(id)] === undefined

/** the station (or shared chapter) after the wall, by track: where the street says what it did with the piece */
export const WALL_SEEN: Readonly<Record<string, string>> = {
  oly: 'oly-may-slot', hpt: 'hpt-final', aek: 'aek-leaves-early', pao: 'pao-first-to-see', ata: 'ata-third-drawing', cel: 'cel-postcard',
  stp: 'stp-next-hands', par: 'par-when-to-cheer', fen: 'fen-breaths', raj: 'raj-empty-bench', zri: 'zri-the-coat', hta: 'f14-evening',
}
/** the club's own chapter, and the later card that remembers its turn (its two answers) */
export const LOCAL_SEEN: Readonly<Record<string, {on: string; turns: readonly [string, string]}>> = {
  'local-hpt': {on: 'hpt-scarf', turns: ['hug-back', 'hold-on']}, 'local-zri': {on: 'zri-through-the-window', turns: ['that-him', 'a-minute']},
  'local-cel': {on: 'cel-two-names', turns: ['half', 'wait']}, 'local-pao': {on: 'pao-first-look', turns: ['ring', 'stay']},
  'local-hta': {on: 'f13-wage', turns: ['ask', 'listen']}, 'local-stp': {on: 'stp-ink-runs', turns: ['again', 'leave-it']},
  'local-aek': {on: 'aek-six-results', turns: ['smaller', 'ask-first']}, 'local-par': {on: 'par-you-explain', turns: ['explain', 'let-him']},
  'local-oly': {on: 'oly-dont-throw', turns: ['swap', 'keep-count']},
}
/** AEK: the programme of the two of them went home in halves (aek-return-it: torn by the way he took, or split at the gate) */
const HALVED = (s: S): boolean => flag('track:aek-return-it', 'halves')(s) || flag('track:aek-return-it:way', 'tear')(s)
/** the club's thing he has in his pocket in his twenties, and the one at the bottom of the box in his fifties */
export const CLUB_THINGS: Readonly<Record<string, {pocket: string; /** the thing he shows when the pocket one was torn or halved before then */ torn?: {when: (s: S) => boolean; key: string}; box: string; /** where the box one went on some lives: given, swapped, torn or in Dad's wallet, so it is not in his box */ gone?: (s: S) => boolean}>> = {
  oly: {pocket: 'folded-ticket', box: 'folded-ticket', gone: s => flag('track:oly-fold', 'give')(s) || flag('track:oly-dont-throw', 'swap')(s) || flag('track:oly-dont-throw:way', 'old-ticket')(s)}, hpt: {pocket: 'scarf-thread', box: 'final-stub', gone: flag('track:hpt-final:way', 'tickets')}, aek: {pocket: 'signed-programme', torn: {when: s => HALVED(s), key: 'story.pay.f16.aek.half'}, box: 'white-side-programme', gone: s => HALVED(s)},
  pao: {pocket: 'cup-final-ticket', box: 'dads-card'}, ata: {pocket: 'two-drawings', box: 'creased-page', gone: flag('track:ata-dont-throw', 'give-back')}, cel: {pocket: 'pencil-list', box: 'album-page'},
  stp: {pocket: 'cardboard-letter', box: 'smeared-poster'}, par: {pocket: 'board-photo', box: 'chalk', gone: s => !flag('track:par-after-the-lead', 'chalk-hidden')(s)}, fen: {pocket: 'two-zeros-card', box: 'the-tape'},
  raj: {pocket: 'postcard-two-hands', box: 'postcard-two-hands'}, zri: {pocket: 'paper-map', box: 'two-sided-postcard'}, hta: {pocket: 'cup-ticket', box: 'double-page'},
}
const has = (k: string) => (s: S): boolean => s.keeps.includes(k)

export const PAYOFF_AFTER: readonly After[] = [
  ...Object.entries(WALL_SEEN).flatMap(([key, mission]) => (['shape', 'bare'] as const).map((v): After => ({mission, when: s => s.flags[`track:${key}-wall`] === v, key: `story.pay.wall.${v}`}))),
  ...(['shape', 'bare'] as const).map((v): After => ({mission: 'f31-chosen', when: s => Object.keys(WALL_SEEN).some(k => s.flags[`track:${k}-wall`] === v), key: `story.pay.wall.${v}.late`})),
  ...Object.entries(LOCAL_SEEN).flatMap(([id, l]) => l.turns.map((v): After => ({mission: l.on, when: met(id, v), key: `story.pay.${id}.${v}`}))),
  // the stranger at the stop: he shows him the club's thing, or asks about his, or stays with his own lot
  ...Object.entries(CLUB_THINGS).map(([k, t]): After => ({mission: 'f16-bigger', when: s => met('f16-bigger', 'show')(s) && has(t.pocket)(s) && !t.torn?.when(s), key: `story.pay.f16.${k}`})),
  ...Object.values(CLUB_THINGS).flatMap((t): After[] => (t.torn ? [{mission: 'f16-bigger', when: s => met('f16-bigger', 'show')(s) && has(t.pocket)(s) && t.torn!.when(s), key: t.torn.key}] : [])),
  ...(['ask', 'group'] as const).map((v): After => ({mission: 'f16-bigger', when: met('f16-bigger', v), key: `story.pay.f16.${v}`})),
  ...Object.entries(CLUB_THINGS).map(([k, t]): After => ({mission: 'f29-open-page', when: s => has(t.box)(s) && !t.gone?.(s) && s.flags['script:F29:start'] !== 'closed', key: `story.pay.f29.${k}`})),
  // the last sticker of the page (M04): who got it is known on the road to a match
  ...(['kid', 'given', 'kept'] as const).map((v): After => ({mission: 'f10-way', when: s => s.flags['script:F06:last'] === v, key: `story.pay.square.${v}`})),
  // he led all three sections of the end (terrace.ts, U14): the drummer remembers, and one day somebody else's first match has the beat
  {mission: 'f17-almost', when: s => s.flags['terrace:led'] === 'yes' && there('f17-almost')(s), key: 'story.pay.led'},
  {mission: 'f28-their-first', when: s => s.flags['terrace:led'] === 'yes' && there('f28-their-first')(s), key: 'story.pay.led.late'},
]

/** a prep's card says how he solved it (the way he took), on every big night; the flag store's says whether he kept it */
export const PAYOFF_MEMORIES: readonly {key: string; when: (s: S) => boolean; to: string}[] = [
  {key: 'story.m.f15-trusted.aftermath', when: flag('script:F15:way', 'handed'), to: 'story.pay.f15.handed'},
  {key: 'story.m.f15-trusted.aftermath', when: s => s.flags['script:F15:made'] === true, to: 'story.pay.f15.made'},
  ...HEISTS.flatMap(h => NEEDS.flatMap(n => PREP_WAY_IDS[n].map(w => (
  {key: `story.m.${prepId(h.night, n)}.aftermath`, when: (s: S) => s.flags[`story:how:${prepId(h.night, n)}`] === w, to: `story.pay.prep.${w}`})))),
]
