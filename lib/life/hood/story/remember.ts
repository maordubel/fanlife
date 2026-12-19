/**
 * LIFE · the hood — THE LIFE REMEMBERS (the writer's pass, 30.11.2026). Pure.
 *
 * One life, not thirty-seven chapters: what he chose years ago is said back to him, once, by the person it touched.
 *   · `remembered` swaps a line (an offer, a way's label, an aftermath) for the one that knows what he did;
 *   · `afterLines` adds to an aftermath card the line somebody says because of an older choice, then the child's own
 *     voice, then Mum's: at most two, the most particular first (a film, not a book).
 * Every flag a chapter sets is read here, by a `needs`, or by the feel voice; a flag nobody reads is not written.
 * Words in `arc-words.ts` (`story.mem.*` and the `.offer.<what>` / `.aftermath.<what>` variants).
 */
import type {StoryState} from './types'
import {doorPerson} from './script/found'
import {SEASON_AFTER, SEASON_MEMORIES} from './script/season'
import {CARD_AFTER} from './script/cards'
import {FUN_MEMORIES} from './script/fun'
import {flagsAsLived} from './script/act-owner'

type S = Pick<StoryState, 'flags' | 'keeps'>
const is = (f: string, v: string | number | boolean = true) => (s: S) => s.flags[f] === v
const on = (f: string) => (s: S) => !!s.flags[f]

/** a line that is said differently because of what he did: the first that holds wins */
export const MEMORIES: readonly {key: string; when: (s: S) => boolean; to: string}[] = [
  // the same thing, met a second time (the entry round, 7.12.2026): the scarf and the shirt are already his, so the chapter knows it
  {key: 'story.m.f02-colour.offer', when: s => s.keeps.includes('scarf'), to: 'story.mem.f02-colour.offer.scarf'},
  {key: 'story.m.f03-window.offer', when: s => s.keeps.includes('shirt'), to: 'story.mem.f03-window.offer.shirt'},
  // the street knows him by name and by what he did (the entry round): an idle word is the newest deed that person saw, said back
  // the first time in, lived in the stand (owner calls 19.12.2026): the goal he saw at eight is what Dad says back first
  // Pilot B (knowing.ts): checked against a second radio, or a stranger's word passed down the row unchecked
  {key: 'story.m.hta-how-many.aftermath', when: is('track:hta-how-many', 'check-it'), to: 'story.m.hta-how-many.aftermath.checked'},
  {key: 'story.m.hta-how-many.aftermath', when: s => s.flags['track:hta-how-many'] === 'pass-it-now' && s.flags['track:hta-how-many:way'] === 'board', to: 'story.m.hta-how-many.aftermath.rumour'},
  // Pilot A: the first time in, shut out (miss.ts → WITNESS_BY_WAY): the wall is what he keeps (late is Season One's own line)
  {key: 'story.m.the-way-in.aftermath', when: is('story:witness:the-way-in', 'heard-outside'), to: 'story.mem.the-way-in.aftermath.outside'},
  {key: 'story.m.the-way-in.aftermath', when: s => !!s.flags['stand:goal:the-way-in'], to: 'story.mem.the-way-in.aftermath.goal'},
  {key: 'story.idle.dad', when: s => !!s.flags['stand:goal:the-way-in'] && !!s.flags['story:done:the-way-in'], to: 'story.mem.idle.dad.way-in.goal'},
  {key: 'story.idle.dad', when: on('story:done:the-way-in'), to: 'story.mem.idle.dad.way-in'},
  {key: 'story.idle.dad', when: is('script:OPEN:radio-shared'), to: 'story.mem.idle.dad.radio'},
  {key: 'story.idle.mate', when: is('script:OPEN:wall', 'score'), to: 'story.mem.idle.mate.score'},
  {key: 'story.idle.mate', when: is('script:OPEN:wall', 'assist'), to: 'story.mem.idle.mate.assist'},
  {key: 'story.idle.mate', when: on('story:done:open-wall'), to: 'story.mem.idle.mate.wall'},
  {key: 'story.idle.kiosk', when: s => s.keeps.includes('shirt'), to: 'story.mem.idle.kiosk.shirt'},
  {key: 'story.idle.neighbour', when: is('story:radio', 'next-door'), to: 'story.mem.idle.neighbour.radio'},
  {key: 'story.idle.neighbour', when: s => s.keeps.includes('scarf'), to: 'story.mem.idle.neighbour.scarf'},
  // the empty seat let go: the night stayed in (4.5, quiet and skippable)
  {key: 'story.m.the-empty-seat.aftermath', when: is('story:how:the-empty-seat', 'skip'), to: 'story.m.the-empty-seat.skipped'},
  // the night at twelve, said back at seventeen
  ...(['inside', 'with-dad', 'radio'] as const).map(v => ({key: 'story.m.stand-through-it.offer', when: is('story:night', v), to: `story.m.stand-through-it.offer.${v}`})),
  // the letter at sixteen is read out at twenty-three; the message run at thirteen makes him the older lot
  {key: 'story.m.the-vote.offer', when: on('story:wrote-letter'), to: 'story.m.the-vote.offer.letter'},
  {key: 'story.m.the-older-lot.offer', when: on('story:ran-a-message'), to: 'story.m.the-older-lot.offer.ran'},
  // the friend who drifted: what he did about it, then and since
  {key: 'story.m.the-drift.aftermath', when: is('story:mate', 'reminded'), to: 'story.m.the-drift.aftermath.reminded'},
  {key: 'story.m.no-reserved-place.offer', when: is('story:mate', 'back'), to: 'story.m.no-reserved-place.offer.back'},
  {key: 'story.m.no-reserved-place.offer', when: is('story:mate', 'reminded'), to: 'story.m.no-reserved-place.offer.reminded'},
  {key: 'story.m.no-reserved-place.offer', when: on('story:mate-drifted'), to: 'story.m.no-reserved-place.offer.drifted'},
  // the club or the promise: the neighbour he promised answers a year on
  ...(['promise', 'club', 'both'] as const).map(v => ({key: 'story.m.the-calendar.offer', when: is('story:chose', v), to: `story.m.the-calendar.offer.${v}`})),
  // he left town: the new gate knows it
  {key: 'story.m.the-new-gate.offer', when: on('story:route:far'), to: 'story.m.the-new-gate.offer.far'},
  // the first shirt, the other way round
  {key: 'story.m.arms-up.offer', when: is('story:shirt', 'with-dad'), to: 'story.m.arms-up.offer.with-dad'},
  // the scarf: given at eighteen, back at forty-six, handed on at forty-eight
  {key: 'story.m.the-steps.aftermath', when: is('story:scarf', 'given'), to: 'story.m.the-steps.aftermath.given'},
  {key: 'story.m.handed-on.a.the-scarf', when: s => s.flags['story:scarf'] === 'given' && s.keeps.includes('scarf'), to: 'story.m.handed-on.a.the-scarf.back'},
  {key: 'story.m.handed-on.aftermath', when: is('story:handed', 'later'), to: 'story.m.handed-on.aftermath.later'},
  // the key at fifty: who locked up is who walks him home
  // the shared chapters (script/): what he did at seven is said back to him at seven, nine and sixteen
  {key: 'story.m.f02-colour.offer', when: is('script:F01:place', 'kept'), to: 'story.m.f02-colour.offer.kept'},
  {key: 'story.m.f03-window.offer', when: is('script:F02:told', 'kept'), to: 'story.m.f03-window.offer.quiet'},
  {key: 'story.m.f09-place.offer', when: is('script:F02:told', 'feeling'), to: 'story.m.f09-place.offer.feeling'},
  {key: 'story.m.f09-place.offer', when: is('script:F01:place', 'kept'), to: 'story.m.f09-place.offer.kept'},
  {key: 'story.m.f12-face.offer', when: is('script:F01:place', 'drawn'), to: 'story.m.f12-face.offer.drawn'},
  {key: 'story.m.f11-last.offer', when: is('script:F10:cost', 'loan'), to: 'story.m.f11-last.offer.owed'},
  ...(['given', 'kept'] as const).map(v => ({key: 'story.m.the-way-home.offer', when: is('story:key', v), to: `story.m.the-way-home.offer.${v}`})),
  // Season One: a life that carried on after the slip (script/season.ts)
  ...SEASON_MEMORIES,
  // the ten sharpened chapters: each dilemma is heard again in the next chapter's first line (script/fun.ts)
  ...FUN_MEMORIES,
  // the last rows (script/found.ts): who is at the door is the one his life has; Efi knows how he came to the hall
  ...(['trainee', 'partner', 'child', 'alone'] as const).map(p => ({key: 'story.m.famend-door.c', when: (s: S) => doorPerson(s.flags) === p, to: `story.m.famend-door.c.${p}`})),
  {key: 'story.m.found-morning.offer', when: on('bio:hall'), to: 'story.m.found-morning.offer.hall'},
  {key: 'story.m.found-morning.offer', when: on('script:OPEN:hall-invite'), to: 'story.m.found-morning.offer.ball'},
  {key: 'story.m.found-morning.offer', when: is('script:F22:small', 'did'), to: 'story.m.found-morning.offer.notice'},
]
export const remembered = (s: S, key: string): string => MEMORIES.find(m => m.key === key && m.when(s))?.to ?? key

/** what somebody says on the aftermath card because of an older choice; then the child; then Mum */
export const AFTER: readonly {mission: string; when: (s: S) => boolean; key: string}[] = [
  // the last rows: what the door and the table left (script/found.ts, acts/last.ts)
  {mission: 'last-away', when: is('script:FAMEND:token', true), key: 'story.mem.famend.token'},
  {mission: 'last-away', when: is('script:FAMEND:pocket', 'light'), key: 'story.mem.famend.light'},
  {mission: 'found-yeses', when: is('script:FOUND:yeses', 3), key: 'story.mem.found.three'},
  {mission: 'found-yeses', when: s => typeof s.flags['script:FOUND:yeses'] === 'number' && (s.flags['script:FOUND:yeses'] as number) < 3, key: 'story.mem.found.short'},
  {mission: 'found-whistle', when: is('script:FOUND:chair', 'kept'), key: 'story.mem.found.chair'},
  {mission: 'found-whistle', when: is('script:FOUND:chair', 'signature'), key: 'story.mem.found.signature'},
  {mission: 'no-reserved-place', when: is('story:scarf', 'given'), key: 'story.m.no-reserved-place.scarf-back'},
  {mission: 'dads-last-away', when: on('story:lied-once'), key: 'story.mem.bus.lied'},
  {mission: 'dads-last-away', when: on('story:told-truth'), key: 'story.mem.bus.truth'},
  {mission: 'dads-last-away', when: is('story:bus', 'boarded'), key: 'story.mem.bus.boarded'},
  {mission: 'dads-last-away', when: is('story:bus', 'refused'), key: 'story.mem.bus.refused'},
  {mission: 'dads-last-away', when: is('story:bus', 'searched'), key: 'story.mem.bus.searched'},
  {mission: 'the-armchair', when: on('story:hero-doubt'), key: 'story.mem.hero.doubt'},
  {mission: 'the-armchair', when: on('story:hero-both'), key: 'story.mem.hero.both'},
  {mission: 'nobody-went-home', when: is('story:seat-beside', 'empty'), key: 'story.mem.seat.empty'},
  {mission: 'nobody-went-home', when: is('story:seat-beside', 'scarf'), key: 'story.mem.seat.scarf'},
  {mission: 'nobody-went-home', when: is('story:seat-beside', 'child'), key: 'story.mem.seat.child'},
  {mission: 'their-first', when: is('story:small-shirt', 'old'), key: 'story.mem.small-shirt.old'},
  {mission: 'their-first', when: is('story:small-shirt', 'dads'), key: 'story.mem.small-shirt.dads'},
  {mission: 'the-shutters', when: on('story:sold-album'), key: 'story.mem.album-back'},
  {mission: 'her-seat', when: () => true, key: 'story.mem.dad-shift'},
  // what an act left (lib/life/hood/acts): said on its own aftermath card, and a chapter later
  ...(['clear', 'with-mum', 'hiss'] as const).map(v => ({mission: 'open-radio', when: is('script:OPEN:station', v), key: `story.mem.act.station.${v}`})),
  ...(['assist', 'score', 'recovered'] as const).map(v => ({mission: 'open-wall', when: is('script:OPEN:first-touch', v), key: `story.mem.act.touch.${v}`})),
  ...(['stub', 'badge', 'photo', 'pennant'] as const).map(v => ({mission: 'f01-drawer', when: is('script:F01:thing', v), key: `story.mem.act.drawer.${v}`})),
  {mission: 'f03-window', when: s => typeof s.flags['script:F03:gap'] === 'number' && (s.flags['script:F03:gap'] as number) > 0, key: 'story.mem.act.gap'},
  {mission: 'f03-window', when: is('script:F03:gap', 0), key: 'story.mem.act.no-gap'},
  ...(['careful', 'torn'] as const).map(v => ({mission: 'f06-envelope', when: is('script:F06:opened', v), key: `story.mem.act.packet.${v}`})),
  {mission: 'f07-holder', when: is('script:F06:opened', 'torn'), key: 'story.mem.act.packet.torn-later'},
  {mission: 'f09-place', when: s => ((s.flags['script:F09:echo'] as number) ?? 0) >= 2, key: 'story.mem.act.echo.in-time'},
  {mission: 'f11-last', when: is('script:F11:timetable', 'read'), key: 'story.mem.act.timetable.read'},
  // the story's own mini-games (acts/scenes: street football, the rail, the fare)
  ...(['lost-ball', 'kickabout'] as const).flatMap(m => (['won', 'close', 'lost'] as const).map(v => ({mission: m, when: is('script:KID:street', v), key: `story.mem.act.street.${v}`}))),
  ...(['whole', 'most', 'some'] as const).map(v => ({mission: 'dads-cupboard', when: is('script:LATE:rail', v), key: `story.mem.act.rail.${v}`})),
  ...(['on-time', 'last-second', 'missed'] as const).map(v => ({mission: 'the-only-bus', when: is('script:BUS:fare', v), key: `story.mem.act.fare.${v}`})),
  ...CARD_AFTER,
  {mission: 'f12-face', when: on('script:F01:thing'), key: 'story.mem.act.drawer.again'},
  // the child speaks (authored, never a real person)
  {mission: 'their-first', when: is('story:their-first', 'stayed'), key: 'story.child.their-first.stayed'},
  {mission: 'their-first', when: () => true, key: 'story.child.their-first'},
  {mission: 'their-saturday', when: () => true, key: 'story.child.their-saturday'},
  {mission: 'nobody-went-home', when: () => true, key: 'story.child.nobody-went-home'},
  {mission: 'handed-on', when: on('story:they-chose'), key: 'story.child.handed-on.chose'},
  {mission: 'handed-on', when: () => true, key: 'story.child.handed-on'},
  // Mum is a person: she is there at the hinges of the life
  {mission: 'first-noise', when: () => true, key: 'story.mum.first-noise'},
  {mission: 'six-short', when: () => true, key: 'story.mum.six-short'},
  {mission: 'the-only-bus', when: () => true, key: 'story.mum.the-only-bus'},
  {mission: 'the-news', when: () => true, key: 'story.mum.the-news'},
  // (not when he let the night go and stayed in: she does not send him out)
  {mission: 'the-empty-seat', when: s => s.flags['story:how:the-empty-seat'] !== 'skip', key: 'story.mum.the-empty-seat'},
  // the gang he ran with in the teens says it at the end behind the goal
  ...(['gate', 'results', 'joker'] as const).map(v => ({mission: 'the-end', when: is('story:gang', v), key: `story.mem.gang.${v}`})),
  // the tickets at fifty-six: which way they went in is said on the way home
  ...(['your-gate', 'their-way'] as const).map(v => ({mission: 'the-way-home', when: is('story:tickets', v), key: `story.mem.tickets.${v}`})),
  // Season One: the next episode's hook (script/season.ts)
  ...SEASON_AFTER,
]
const kindOf = (key: string): 'child' | 'mum' | 'memory' => key.startsWith('story.child.') ? 'child' : key.startsWith('story.mum.') ? 'mum' : 'memory'
/** at most two lines, one of a kind (one memory, one of the child's, one of Mum's), in the order written */
export function afterLines(s: S, mission: string, cap = 2): string[] {
  const out: string[] = [], seen = new Set<string>()
  // a replayed act's memory is the replay's own (script/act-owner.ts)
  const lived = {...s, flags: flagsAsLived(mission, s.flags)}
  for (const a of AFTER) {
    if (out.length >= cap) break
    if (a.mission !== mission || seen.has(kindOf(a.key)) || !a.when(lived)) continue
    seen.add(kindOf(a.key)); out.push(a.key)
  }
  return out
}
