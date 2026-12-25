/**
 * LIFE · the hood — THE STREET'S PEOPLE AND EVENTS (the owner's screenplay, "the world between the missions"). Pure.
 *
 * Five people met three times each, open at any age (each meeting a few years after the last), every chain ending on
 * something that stays: the collector (his eye for a shirt, `shirtEye.ts`, earns the second meeting; a rare shirt on
 * the shelf), the seamstress (a mend that stays visible on the thing mended), the old man with the paper (one night
 * played back, only an archive row he has lived, never an invented match), the rival kid (Monday colours at nine, the
 * pen rematch at the court, and a nod at the barrier at forty: the only rival who reaches the end card), the
 * photographer (one photo on the shelf, with who stood beside him). And three street events, rare and seeded by the
 * week: a lost child on matchday (he later shows him a way in), a fallen scarf, a neighbour with bags.
 * They are scenes (`scenes.ts`): THERE where he stands, three things his hands can do, nothing lost by walking past.
 * Authored fiction: no club, no date, no score, no real person. Words in `street-people-words.ts`.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'
import type {Echo, Scene} from './scenes'
import {view} from './spoiler'

const S = (id: string) => `scene:${id}`
const p = (id: string, icon: Scene['picks'][number]['icon'], fx: Scene['picks'][number]['fx'] = {}) => ({id, icon, fx})
/** the shirt he named right at the kiosk window (`shirtEye.ts → EYE_RIGHT`) */
const EYE = 'eye:right'

export const STREET_SCENES: readonly Scene[] = [
  // the collector: a man with a bag of old shirts, who knows a season by its collar and its sleeve
  {id: 'collector-1', f: 'E01', from: 9, to: 60, at: 'kiosk', picks: [p('look', 'cloth', {rep: 1}), p('ask', 'hold', {bond: ['kiosk', 1]})]},
  {id: 'collector-2', f: 'E01', from: 14, to: 60, at: 'kiosk', needs: [S('collector-1'), EYE], picks: [p('the-collar', 'cloth', {rep: 1}), p('the-sleeve', 'knot', {rep: 1})]},
  {id: 'collector-3', f: 'E01', from: 20, to: 60, at: 'corner', needs: [S('collector-2')], picks: [p('take-it', 'cloth', {keep: 'rare-shirt'}), p('his-to-keep', 'give', {rep: 2})]},
  // the seamstress: whatever is torn comes back to you with the mend showing, on purpose
  {id: 'seamstress-1', f: 'E02', from: 10, to: 60, at: 'corner', picks: [p('thread', 'knot', {bond: ['neighbour', 1]}), p('wave', 'rail')]},
  {id: 'seamstress-2', f: 'E02', from: 16, to: 60, at: 'hall', needs: [S('seamstress-1')], picks: [p('sit', 'sit', {bond: ['neighbour', 1]}), p('hold-it', 'hold')]},
  {id: 'seamstress-3', f: 'E02', from: 24, to: 60, at: 'living', needs: [S('seamstress-2')], picks: [p('the-flag', 'cloth', {flag: ['mend:banner-corner', true]}), p('his-shirt', 'coat', {flag: ['mend:dads-rail', true]})]},
  // the old man with the paper: the third time, he asks for one night back, and it is played from the archive's own row
  {id: 'old-man-1', f: 'E03', from: 8, to: 60, at: 'corner', picks: [p('sit', 'sit'), p('the-paper', 'paper', {rep: 1})]},
  {id: 'old-man-2', f: 'E03', from: 12, to: 60, at: 'kiosk', needs: [S('old-man-1')], picks: [p('buy-his', 'paper', {money: -1}), p('read-it', 'hold')]},
  {id: 'old-man-3', f: 'E03', from: 15, to: 60, at: 'barrier', needs: [S('old-man-2'), 'story:been-inside'], picks: [p('tell-it', 'dial', {rep: 1}), p('let-him', 'hold', {bond: ['neighbour', 1]})]},
  // the rival kid: he waits at school the Monday after the colours, takes the pen again on the court, and nods at the end
  {id: 'rival-1', f: 'E04', from: 9, to: 60, at: 'court', needs: ['story:done:monday-colours'], picks: [p('stare', 'hold', {rep: 1}), p('walk-on', 'coat')]},
  {id: 'rival-2', f: 'E04', from: 14, to: 60, at: 'court', needs: [S('rival-1')], picks: [p('take-the-pen', 'give', {rep: 1}), p('his-turn', 'hold', {bond: ['mate', 1]})]},
  {id: 'rival-3', f: 'E04', from: 40, to: 60, at: 'barrier', needs: [S('rival-2')], picks: [p('nod', 'hold', {rep: 1}), p('shake', 'give', {rep: 2})]},
  // the photographer: the right place before a goal; the third time, one photo, with who stood beside you
  {id: 'photo-1', f: 'E05', from: 14, to: 60, at: 'barrier', matchday: true, picks: [p('move', 'coat'), p('stay', 'hold')]},
  {id: 'photo-2', f: 'E05', from: 18, to: 60, at: 'barrier', matchday: true, needs: [S('photo-1')], picks: [p('the-step', 'sit', {rep: 1}), p('the-rail', 'rail', {rep: 1})]},
  {id: 'photo-3', f: 'E05', from: 22, to: 60, at: 'barrier', matchday: true, needs: [S('photo-2')], picks: [p('stand-here', 'hold', {keep: 'photo-beside'}), p('pass', 'give', {rep: 1})]},
  // the street's events: rare, seeded by the week, and gone when looked at
  {id: 'lost-child', f: 'E06', from: 12, to: 60, at: 'corner', matchday: true, rare: true, picks: [p('help', 'hold', {rep: 1}), p('point', 'give')]},
  {id: 'fallen-scarf', f: 'E07', from: 6, to: 60, at: 'corner', rare: true, picks: [p('pick-it-up', 'cloth', {rep: 1}), p('hang-it', 'rail', {bond: ['neighbour', 1]})]},
  {id: 'her-bags', f: 'E08', from: 8, to: 60, at: 'kiosk', rare: true, picks: [p('carry', 'hold', {bond: ['neighbour', 1]}), p('the-door', 'give', {rep: 1})]},
]

/** what comes back: the boy he helped on matchday shows him a way in */
export const STREET_ECHOES: readonly Echo[] = [
  {id: 'a-way-in', flag: S('lost-child'), is: 'help', from: 13, at: 'barrier'},
]

/** a rare event is in the street about one week in seven, the same week for the same life (seeded, never a timer) */
export const RARE_IN = 7
export function rareThisWeek(id: string, week: number): boolean {
  let h = 2166136261
  for (const c of `${id}:${week}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return h % RARE_IN === 0
}

/** the rival reached the end with him: a line on the end card */
export const rivalAtTheEnd = (flags: Readonly<Record<string, unknown>>): string | null => (typeof flags[S('rival-3')] === 'string' ? `story.end.rival.${flags[S('rival-3')] as string}` : null)
/** the old man's night: the first dated night he lived, as the archive row records it (date · result); nothing when none */
export function oldManNight(done: readonly string[], nights: Readonly<Record<string, ArchiveRef>>): string | null {
  for (const id of done) { const n = nights[id]; if (n) return view(n, 'result').kicker || null }
  return null
}
/** the things the street's people leave on the shelf */
export const STREET_KEEPS: readonly {keep: string; scene: string; /** the answer that gave it */ pick: string; from: number}[] = STREET_SCENES.flatMap(s => s.picks.flatMap(q => (q.fx.keep ? [{keep: q.fx.keep, scene: s.id, pick: q.id, from: s.from}] : [])))
/** the mends that show (the seamstress): keep id → mended */
export const mendedOf = (flags: Readonly<Record<string, unknown>>): string[] => Object.keys(flags).filter(k => k.startsWith('mend:') && flags[k]).map(k => k.slice(5))
