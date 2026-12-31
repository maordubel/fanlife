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
import {ANSWER_MEMORIES} from './script/answers'
import {flagsAsLived} from './script/act-owner'
import {TRACK_MEMORIES} from './tracks/scenes'
import {CANON_AFTER} from './canon'
import {callFlag} from './call'
import {tallyOf} from '../cafeTally'
import {PAYOFF_AFTER, PAYOFF_MEMORIES} from './payoff'

type S = Pick<StoryState, 'flags' | 'keeps'>
const is = (f: string, v: string | number | boolean = true) => (s: S) => s.flags[f] === v
const on = (f: string) => (s: S) => !!s.flags[f]

/**
 * GOLD EXTRA (owner, 19.12.2026, ledger questions 7 and 8; rule life-story-variety) — for the owner's review.
 * Every turn of a written chapter is heard again later (`story:met:<chapter>` is the answer the director records), and
 * every choice that was set and never read is read back, each by the person it touched, once. Words: giver-words.ts.
 */
const met = (s: S, f: string, v: string) => s.flags[f] === v
/** decision 7 and 8: a later OFFER said the way his old answer makes it (the first that holds wins, before the older lines) */
export const GOLD_MEMORIES: readonly {key: string; when: (s: S) => boolean; to: string}[] = [
  {key: 'story.m.her-seat.offer', when: s => met(s, 'story:met:first-noise', 'run'), to: 'story.gold.first-noise.run'},
  {key: 'story.m.her-seat.offer', when: s => met(s, 'story:met:first-noise', 'ask'), to: 'story.gold.first-noise.ask'},
  {key: 'story.m.the-armchair.offer', when: s => met(s, 'story:met:the-far-job', 'one-last-match'), to: 'story.gold.the-far-job.one-last-match'},
  {key: 'story.m.the-armchair.offer', when: s => met(s, 'story:met:the-far-job', 'radio-with-dad'), to: 'story.gold.the-far-job.radio-with-dad'},
  {key: 'story.m.dads-last-away.offer', when: s => met(s, 'story:met:the-armchair', 'correct-him'), to: 'story.gold.the-armchair.correct-him'},
  {key: 'story.m.dads-last-away.offer', when: s => met(s, 'story:met:the-armchair', 'let-him'), to: 'story.gold.the-armchair.let-him'},
  {key: 'story.m.nobody-went-home.offer', when: s => met(s, 'story:met:their-saturday', 'wave'), to: 'story.gold.their-saturday.wave'},
  {key: 'story.m.nobody-went-home.offer', when: s => met(s, 'story:met:their-saturday', 'their-name'), to: 'story.gold.their-saturday.their-name'},
  {key: 'story.m.who-holds-the-tickets.offer', when: s => met(s, 'story:met:no-reserved-place', 'the-old-step'), to: 'story.gold.no-reserved-place.the-old-step'},
  {key: 'story.m.who-holds-the-tickets.offer', when: s => met(s, 'story:met:no-reserved-place', 'a-new-one'), to: 'story.gold.no-reserved-place.a-new-one'},
  // the two big nights he was not at: the card speaks of where he was, not of the terrace he was missing from
  {key: 'story.m.hta-cup-stall.aftermath', when: s => met(s, 'story:how:hta-cup-stall', 'tv-with-dad'), to: 'story.m.hta-cup-stall.aftermath.home'},
  {key: 'story.m.hta-sixteen-years.aftermath', when: s => met(s, 'story:how:hta-sixteen-years', 'elsewhere'), to: 'story.m.hta-sixteen-years.aftermath.far'},
  // the thread is the fence's: with Dad through the front, or on the crate by the radio, the card is of that night
  {key: 'story.m.no-ticket.aftermath', when: s => met(s, 'story:how:no-ticket', 'ask-dad'), to: 'story.m.no-ticket.aftermath.with-dad'},
  {key: 'story.m.no-ticket.aftermath', when: s => met(s, 'story:how:no-ticket', 'radio'), to: 'story.m.no-ticket.aftermath.radio'},
  // with a wire in his ear he knows very well how his own ended
  {key: 'story.m.their-saturday.aftermath', when: s => met(s, 'story:how:their-saturday', 'radio-in-one-ear'), to: 'story.m.their-saturday.aftermath.radio'},
  // the very end: the mate's idle word after the walk home
  {key: 'story.idle.mate', when: s => met(s, 'story:met:the-way-home', 'stop-at-the-corner'), to: 'story.gold.the-way-home.stop-at-the-corner'},
  {key: 'story.idle.mate', when: s => met(s, 'story:met:the-way-home', 'straight-home'), to: 'story.gold.the-way-home.straight-home'},
  // decision 8: the cup bus, the driving lessons, the loans
  {key: 'story.m.the-only-bus.offer', when: s => met(s, 'bus:cup', 'seat'), to: 'story.gold.flag.bus-cup.seat'},
  {key: 'story.m.the-only-bus.offer', when: s => met(s, 'bus:cup', 'waited'), to: 'story.gold.flag.bus-cup.waited'},
  {key: 'story.m.drive-own-car.offer', when: s => !!s.flags['drive:alone'], to: 'story.gold.flag.drive-alone'},
  {key: 'story.m.drive-the-test.offer', when: s => s.flags['drive:lesson'] === 3, to: 'story.gold.flag.drive-lessons'},
  {key: 'story.m.drive-the-theory.offer', when: s => !!s.flags['drive:read-the-book'], to: 'story.gold.flag.drive-book'},
  {key: 'story.m.drive-the-retest.offer', when: s => met(s, 'drive:theory', 'guessed'), to: 'story.gold.flag.drive-guessed'},
  {key: 'story.m.dads-cupboard.offer', when: s => !!s.flags['gave:scarf-abroad'], to: 'story.gold.flag.scarf-abroad'},
  {key: 'story.m.paying-back.offer', when: s => !!s.flags['story:owe:crew'], to: 'story.gold.flag.owe-crew'},
  {key: 'story.m.paying-back.offer', when: s => !!s.flags['story:owe:group'], to: 'story.gold.flag.owe-group'},
]
/** decision 7 and 8: a later AFTERMATH card says the line his old answer earned */
export const GOLD_AFTER: readonly {mission: string; when: (s: S) => boolean; key: string}[] = [
  {mission: 'the-empty-seat', when: s => met(s, 'story:met:her-seat', 'hold'), key: 'story.gold.her-seat.hold'},
  {mission: 'the-empty-seat', when: s => met(s, 'story:met:her-seat', 'share'), key: 'story.gold.her-seat.share'},
  {mission: 'arms-up', when: s => met(s, 'story:met:monday-colours', 'stand'), key: 'story.gold.monday-colours.stand'},
  {mission: 'arms-up', when: s => met(s, 'story:met:monday-colours', 'laugh'), key: 'story.gold.monday-colours.laugh'},
  {mission: 'dads-hero', when: s => met(s, 'story:met:no-ticket', 'truth'), key: 'story.gold.no-ticket.truth'},
  {mission: 'dads-hero', when: s => met(s, 'story:met:no-ticket', 'cover'), key: 'story.gold.no-ticket.cover'},
  {mission: 'the-calendar', when: s => met(s, 'story:met:the-room', 'speak'), key: 'story.gold.the-room.speak'},
  {mission: 'the-calendar', when: s => met(s, 'story:met:the-room', 'listen'), key: 'story.gold.the-room.listen'},
  {mission: 'stand-through-it', when: s => met(s, 'story:met:the-same-step', 'stay'), key: 'story.gold.the-same-step.stay'},
  {mission: 'stand-through-it', when: s => met(s, 'story:met:the-same-step', 'wave'), key: 'story.gold.the-same-step.wave'},
  {mission: 'the-new-gate', when: s => met(s, 'story:met:sunday-table', 'stay-with-them'), key: 'story.gold.sunday-table.stay-with-them'},
  {mission: 'the-new-gate', when: s => met(s, 'story:met:sunday-table', 'bring-the-crew'), key: 'story.gold.sunday-table.bring-the-crew'},
  {mission: 'the-bucket', when: s => met(s, 'story:met:just-there', 'no-thank-you'), key: 'story.gold.just-there.no-thank-you'},
  {mission: 'the-bucket', when: s => met(s, 'story:met:just-there', 'just-turn-up'), key: 'story.gold.just-there.just-turn-up'},
  {mission: 'the-key', when: s => met(s, 'story:met:the-vote', 'answer'), key: 'story.gold.the-vote.answer'},
  {mission: 'the-key', when: s => met(s, 'story:met:the-vote', 'listen'), key: 'story.gold.the-vote.listen'},
  {mission: 'dads-cupboard', when: s => met(s, 'story:met:the-new-gate', 'a-new-step'), key: 'story.gold.the-new-gate.a-new-step'},
  {mission: 'dads-cupboard', when: s => met(s, 'story:met:the-new-gate', 'where-dad-stands'), key: 'story.gold.the-new-gate.where-dad-stands'},
  {mission: 'their-saturday', when: s => met(s, 'story:met:arms-up', 'grow-into-it'), key: 'story.gold.arms-up.grow-into-it'},
  {mission: 'their-saturday', when: s => met(s, 'story:met:arms-up', 'roll-the-sleeves'), key: 'story.gold.arms-up.roll-the-sleeves'},
  {mission: 'no-reserved-place', when: s => met(s, 'story:met:the-empty-seat', 'scarf-on-it'), key: 'story.gold.the-empty-seat.scarf-on-it'},
  {mission: 'no-reserved-place', when: s => met(s, 'story:met:the-empty-seat', 'give-it'), key: 'story.gold.the-empty-seat.give-it'},
  {mission: 'who-holds-the-tickets', when: s => met(s, 'story:met:the-bucket', 'count-it-in-public'), key: 'story.gold.the-bucket.count-it-in-public'},
  {mission: 'who-holds-the-tickets', when: s => met(s, 'story:met:the-bucket', 'trust-them'), key: 'story.gold.the-bucket.trust-them'},
  {mission: 'handed-on', when: s => met(s, 'story:met:nobody-went-home', 'lift-them'), key: 'story.gold.nobody-went-home.lift-them'},
  {mission: 'handed-on', when: s => met(s, 'story:met:nobody-went-home', 'the-old-crew'), key: 'story.gold.nobody-went-home.the-old-crew'},
  // decision 8
  {mission: 'lead-the-way', when: s => !!s.flags['alone:first-gate'], key: 'story.gold.flag.alone-first-gate'},
  {mission: 'the-promise', when: s => !!s.flags['bet:azoulay'], key: 'story.gold.flag.bet-azoulay'},
  {mission: 'the-news', when: s => !!s.flags['debt:mate'], key: 'story.gold.flag.debt-mate'},
  {mission: 'drive-the-test', when: s => !!s.flags['drive:theory:passed'], key: 'story.gold.flag.drive-theory-passed'},
  {mission: 'own-seat', when: s => met(s, 'gate:end', 'old'), key: 'story.gold.flag.gate-end.old'},
  {mission: 'own-seat', when: s => met(s, 'gate:end', 'new'), key: 'story.gold.flag.gate-end.new'},
  {mission: 'the-only-bus', when: s => !!s.flags['helps:organiser'], key: 'story.gold.flag.helps-organiser'},
  {mission: 'the-only-bus', when: s => met(s, 'bus:away', 'gave'), key: 'story.gold.flag.bus-away.gave'},
  {mission: 'the-only-bus', when: s => met(s, 'bus:away', 'owed'), key: 'story.gold.flag.bus-away.owed'},
  {mission: 'away-abroad', when: s => met(s, 'list:first', 'written'), key: 'story.gold.flag.list-first.written'},
  {mission: 'away-abroad', when: s => met(s, 'list:first', 'gap'), key: 'story.gold.flag.list-first.gap'},
  {mission: 'the-drift', when: s => met(s, 'list:minibus', 'kept'), key: 'story.gold.flag.list-minibus'},
  {mission: 'their-first', when: s => met(s, 'photo:names', 'asked'), key: 'story.gold.flag.photo-names'},
  {mission: 'the-steps', when: s => !!s.flags['proof:witness'], key: 'story.gold.flag.proof-witness'},
  {mission: 'first-away', when: s => !!s.flags['rule:ring-home'], key: 'story.gold.flag.ring-home'},
  // the big one from the roof (acts3d/roof.ts), at the club's next big night: he remembers how he was passed
  ...['hta-how-many', 'pao-first-to-see'].flatMap(mission => ['owe', 'word', 'past'].map(v => ({mission, when: (s: S) => met(s, 'roof:deal', v), key: `story.mem.roof.${v}`}))),
]
/** decision 8: the spare key on his ring offers the new gate's first day differently (after the life that left town) */
const GOLD_LATE: readonly {key: string; when: (s: S) => boolean; to: string}[] = [
  {key: 'story.m.the-new-gate.offer', when: s => !!s.flags['car:spare-of-dads'], to: 'story.gold.flag.car-spare'},
]

/** a line that is said differently because of what he did: the first that holds wins */
export const MEMORIES: readonly {key: string; when: (s: S) => boolean; to: string}[] = [
  // what he saw over the hats is what he tells his father (acts3d/lift.ts)
  ...(['net', 'scorer', 'keeper', 'man', 'dad'] as const).map(k => ({key: 'story.m.md08-goal.c.did-you', when: is('script:MD08:seen', k), to: `story.mem.md08.told.${k}`})),
  ...GOLD_MEMORIES,
  // the same thing, met a second time (the entry round, 7.12.2026): the scarf and the shirt are already his, so the chapter knows it
  {key: 'story.m.f02-colour.offer', when: s => s.keeps.includes('scarf'), to: 'story.mem.f02-colour.offer.scarf'},
  {key: 'story.m.f03-window.offer', when: s => s.keeps.includes('shirt'), to: 'story.mem.f03-window.offer.shirt'},
  // the street knows him by name and by what he did (the entry round): an idle word is the newest deed that person saw, said back
  // the first time in, lived in the stand (owner calls 19.12.2026): the goal he saw at eight is what Dad says back first
  // Pilot B (knowing.ts): checked against a second radio, or a stranger's word passed down the row unchecked
  {key: 'story.m.hta-how-many.aftermath', when: is('track:hta-how-many', 'check-it'), to: 'story.m.hta-how-many.aftermath.checked'},
  {key: 'story.m.hta-how-many.aftermath', when: s => s.flags['track:hta-how-many'] === 'pass-it-now' && s.flags['track:hta-how-many:way'] === 'board', to: 'story.m.hta-how-many.aftermath.rumour'},
  // the yards cost him half of the old scarf (half-scarf.ts); the road only cost the bread
  {key: 'story.m.half-a-loaf.aftermath', when: on('story:half-scarf'), to: 'story.mem.half-a-loaf.aftermath.scarf'},
  // the old note out of the tin, kept since fourteen: at twenty-eight his friend begins with it (lives-nights.ts)
  {key: 'story.m.under-the-board.offer', when: s => !!s.flags['story:old-note'], to: 'story.mem.under-the-board.offer.note'},
  // the grown nights (grown-nights.ts): his own ticket given away; and the kiosk, as the third buyer left it
  {key: 'story.m.forty-people.aftermath', when: is('story:met:forty-people', 'yours'), to: 'story.mem.forty-people.aftermath.yours'},
  {key: 'story.m.the-key.offer', when: s => s.flags['script:straight-face:where'] === 'bluff' && ['bought', 'partners'].includes(String(s.flags['script:straight-face:after'])), to: 'story.mem.the-key.offer.bought'},
  {key: 'story.m.the-key.offer', when: s => s.flags['script:straight-face:where'] === 'bluff' && s.flags['script:straight-face:after'] === 'sold', to: 'story.mem.the-key.offer.sold'},
  // the promise to his mate, as the night was lived (heist.ts → wasOf): at the gate, or behind the counter, there are no two
  // stubs and no "here we are at the whistle"; inside, the long way round is remembered
  {key: 'story.m.the-promise.aftermath', when: is('heist:the-promise:was', 'gate'), to: 'story.m.the-promise.aftermath.gate'},
  {key: 'story.m.the-promise.aftermath', when: is('heist:the-promise:was', 'witness'), to: 'story.m.the-promise.aftermath.witness'},
  {key: 'story.m.the-promise.aftermath', when: on('story:long-way'), to: 'story.mem.the-promise.aftermath.long-way'},
  {key: 'story.s.the-promise.after', when: is('heist:the-promise:was', 'gate'), to: 'story.s.the-promise.after.gate'},
  {key: 'story.s.the-promise.after', when: is('heist:the-promise:was', 'witness'), to: 'story.s.the-promise.after.witness'},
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
  // the papers round (acts3d/papers.ts): who was woken, and who never heard a thing
  {key: 'story.idle.neighbour', when: s => met(s, 'act:papers:how', 'few') || met(s, 'act:papers:how', 'up'), to: 'story.mem.papers.neighbour'},
  {key: 'story.idle.kiosk', when: is('act:papers:how', 'asleep'), to: 'story.mem.papers.kiosk'},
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
  // the promise to his mate (pair, door, seat); an older save's "the club, or the promise" (promise, club, both) keeps its own lines
  ...(['pair', 'door', 'seat', 'promise', 'club', 'both'] as const).map(v => ({key: 'story.m.the-calendar.offer', when: is('story:chose', v), to: `story.m.the-calendar.offer.${v}`})),
  // he left town: the new gate knows it
  {key: 'story.m.the-new-gate.offer', when: on('story:route:far'), to: 'story.m.the-new-gate.offer.far'},
  ...GOLD_LATE,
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
  // every club station and shared chapter: the missed night's own scene, then the way he took (tracks/scenes.ts)
  ...TRACK_MEMORIES,
  // the ten sharpened chapters: each dilemma is heard again in the next chapter's first line (script/fun.ts)
  ...FUN_MEMORIES,
  // the kitchen table: the way he solved it is what the card says (payoff.ts)
  ...PAYOFF_MEMORIES,
  // the last rows (script/found.ts): who is at the door is the one his life has; Efi knows how he came to the hall
  ...(['trainee', 'partner', 'child', 'alone'] as const).map(p => ({key: 'story.m.famend-door.c', when: (s: S) => doorPerson(s.flags) === p, to: `story.m.famend-door.c.${p}`})),
  {key: 'story.m.found-morning.offer', when: on('bio:hall'), to: 'story.m.found-morning.offer.hall'},
  {key: 'story.m.found-morning.offer', when: on('script:OPEN:hall-invite'), to: 'story.m.found-morning.offer.ball'},
  {key: 'story.m.found-morning.offer', when: is('script:F22:small', 'did'), to: 'story.m.found-morning.offer.notice'},
  // the card of the answer he gave, where the scene's own card is true of another answer only (script/answers.ts)
  ...ANSWER_MEMORIES,
]
export const remembered = (s: S, key: string): string => MEMORIES.find(m => m.key === key && m.when(s))?.to ?? key

const STREET = 'street-football'
/** what somebody says on the aftermath card because of an older choice; then the child; then Mum */
export const AFTER: readonly {mission: string; when: (s: S) => boolean; key: string}[] = [
  // what the crew asked of him and he did (story/ultras.ts; the old side games' flags are still read): said once, years later, at missions both pilot clubs live
  {mission: 'their-banner', when: s => !!s.flags['crew:wall'], key: 'story.mem.crew.wall'},
  {mission: 'stand-through-it', when: on('crew:day:march'), key: 'story.mem.crew.march'},
  {mission: 'the-end', when: s => !!(s.flags['crew:day:paint'] || s.flags['crew:day:ties']), key: 'story.mem.crew.banner'},
  {mission: 'dads-cupboard', when: on('crew:day:trade'), key: 'story.mem.crew.trade'},
  {mission: 'nobody-went-home', when: on('crew:day:drum'), key: 'story.mem.crew.drum'},
  {mission: 'the-way-home', when: on('crew:day:care'), key: 'story.mem.crew.care'},
  {mission: 'the-vote', when: on('crew:day:print'), key: 'story.mem.crew.print'},
  // what the end asked of him (story/ultras.ts): the alleys, the bikes, the hotel, and their storeroom
  {mission: 'the-only-bus', when: s => Number(s.flags['ultras:gear'] ?? 0) > 0, key: 'story.mem.ultra.gear'},
  {mission: 'no-reserved-place', when: s => Number(s.flags['ultras:friend'] ?? 0) > 0, key: 'story.mem.ultra.friend'},
  // close to somebody (mini-games wave 5): the hand, the cab, the last minutes
  {mission: 'their-first', when: on('hand:let-go'), key: 'story.mem.close.let-go'},
  // the one who threw him up remembers what he was told from up there, the day the boy carries his own; only if he told it
  ...(['net', 'scorer', 'keeper', 'man', 'dad'] as const).map(k => ({mission: 'their-first', when: (s: S) => met(s, 'script:MD08:seen', k) && met(s, 'script:MD08:told', 'yes'), key: `story.mem.md08.later.${k}`})),
  {mission: 'their-first', when: on('hand:kept'), key: 'story.mem.close.kept'},
  {mission: 'the-way-home', when: on('hand:held-his'), key: 'story.mem.close.held-his'},
  {mission: 'nobody-went-home', when: s => typeof s.flags['taxi:left'] === 'string' && s.flags['taxi:left'] !== 'hero', key: 'story.mem.close.taxi-left'},
  {mission: 'no-reserved-place', when: on('taxi:all'), key: 'story.mem.close.taxi-all'},
  {mission: 'the-drift', when: on('mark:let-a-friend'), key: 'story.mem.close.a-friend-came'},
  {mission: 'own-seat', when: on('mark:conceded'), key: 'story.mem.close.we-all-lost-him'},
  // his turn to carry (mini-games wave 6): the shoulders, the seat beside him, the bus
  {mission: 'their-saturday', when: on('shoulders:roar'), key: 'story.mem.last.roar'},
  {mission: 'their-saturday', when: on('shoulders:tray'), key: 'story.mem.last.tray'},
  {mission: 'their-saturday', when: on('shoulders:missed-it'), key: 'story.mem.last.missed'},
  {mission: 'dads-stories', when: on('ride:tale:4'), key: 'story.mem.last.station'},
  {mission: 'dads-stories', when: on('ride:drove-on'), key: 'story.mem.last.drove-on'},
  {mission: 'the-bucket', when: on('bus:kept-seat'), key: 'story.mem.last.kept-seat'},
  {mission: 'the-bucket', when: on('bus:left-late'), key: 'story.mem.last.left-late'},
  {mission: 'the-older-lot', when: on('bus:cake'), key: 'story.mem.last.cake'},
  {mission: 'handed-on', when: on('bus:young-one'), key: 'story.mem.last.young'},
  // the café's own games (cafe.ts): three evenings won there and somebody says it
  {mission: 'dads-stories', when: s => tallyOf(s.flags['club:road']).w >= 3, key: 'story.mem.cafe.road'},
  {mission: 'the-older-lot', when: s => tallyOf(s.flags['club:quiz']).w >= 3, key: 'story.mem.cafe.buzzer'},
  {mission: 'handed-on', when: s => tallyOf(s.flags['club:paper']).w >= 3, key: 'story.mem.cafe.string'},
  // the fogged window (acts3d/fogged.ts): thirty years on it is his father who sits by it
  {mission: 'dads-last-away', when: s => ['all', 'some', 'one', 'apart'].includes(String(s.flags['act:fogged:how'])), key: 'story.mem.fogged.two'},
  {mission: 'dads-last-away', when: is('act:fogged:how', 'quiet'), key: 'story.mem.fogged.quiet'},
  {mission: 'dads-last-away', when: on('crew:day:convoy'), key: 'story.mem.ultra.convoy'},
  {mission: 'their-first', when: on('crew:day:eve'), key: 'story.mem.ultra.eve'},
  {mission: 'the-calendar', when: is('act:storeroom-raid:how', 'quiet'), key: 'story.mem.ultra.raid.quiet'},
  {mission: 'the-calendar', when: is('act:storeroom-raid:how', 'chased'), key: 'story.mem.ultra.raid.chased'},
  // the square at night, and the boys at the gate (acts3d/square.ts): said once, and never as a medal
  {mission: 'r-ter-s3', when: is('script:two-minutes:end', 'home'), key: 'story.mem.ultra.square.home'},
  {mission: 'r-ter-s3', when: s => s.flags['square:listed'] === true, key: 'story.mem.ultra.square.listed'},
  {mission: 'r-ter-s3', when: on('square:stayed'), key: 'story.mem.ultra.square.stayed'},
  {mission: 'f27-favour', when: on('square:line'), key: 'story.mem.ultra.square.line'},
  // his display (story/display.ts): the cloth, the cards, the paper, the megaphone
  {mission: 'the-end', when: is('act:cloth-roll:out', 'clean'), key: 'story.mem.display.cloth'},
  {mission: 'their-first', when: on('crew:mosaic'), key: 'story.mem.display.mosaic'},
  {mission: 'the-calendar', when: s => Number(s.flags['display:snow'] ?? 0) > 20, key: 'story.mem.display.snow'},
  {mission: 'dads-last-away', when: s => Number(s.flags['crew:capo:landed'] ?? 0) > 8, key: 'story.mem.display.capo'},
  // the friend he went back for on the run (acts3d/run.ts), and the table at the café (hood/rumbleTable.ts)
  {mission: 'the-new-gate', when: on('crew:run:back'), key: 'story.mem.crew.run'},
  {mission: 'no-reserved-place', when: s => typeof s.flags['club:rumble'] === 'string', key: 'story.mem.crew.rumble'},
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
  {mission: 'the-armchair', when: s => !!s.flags['act:papers:how'], key: 'story.mem.papers.dad'},
  {mission: 'nobody-went-home', when: is('story:seat-beside', 'empty'), key: 'story.mem.seat.empty'},
  {mission: 'nobody-went-home', when: is('story:seat-beside', 'scarf'), key: 'story.mem.seat.scarf'},
  {mission: 'nobody-went-home', when: is('story:seat-beside', 'child'), key: 'story.mem.seat.child'},
  {mission: 'their-first', when: is('story:small-shirt', 'old'), key: 'story.mem.small-shirt.old'},
  {mission: 'their-first', when: is('story:small-shirt', 'dads'), key: 'story.mem.small-shirt.dads'},
  {mission: 'the-shutters', when: on('story:sold-album'), key: 'story.mem.album-back'},
  // the neighbour's window (acts3d/patch.ts), a year on, from the seat beside his
  ...(['sealed', 'draught', 'half'] as const).map(k => ({mission: 'her-seat', when: is('act:patch:shut', k), key: `story.mem.patch.${k}`})),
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
  {mission: 'f11-last', when: is('script:F18:call', 'early'), key: 'story.mem.act.night-call'},
  // the story's own mini-games (acts/scenes: street football, the rail, the fare); the street's own score is said only after a street game
  ...(['lost-ball', 'kickabout'] as const).flatMap(m => (['won', 'close', 'lost'] as const).map(v => ({mission: m, when: (s: S) => s.flags['script:KID:street'] === v && String(s.flags['acts:recent'] ?? STREET).endsWith(STREET), key: `story.mem.act.street.${v}`}))),
  // (the rail of that very cupboard: the stub card plays the same game at seven, and that one is not his to hum about)
  ...(['whole', 'most', 'some'] as const).map(v => ({mission: 'dads-cupboard', when: (s: S) => s.flags['script:dads-cupboard:act:LATE:rail'] === v, key: `story.mem.act.rail.${v}`})),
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
  // the Hapoel canon stations: how he lived the night (late, outside, his gates, his way), beside the aftermath (canon.ts)
  ...CANON_AFTER,
  ...GOLD_AFTER,
  // the wall, the club's own chapter and the club's kept thing come back (payoff.ts)
  // the yard on a Monday (acts3d/colours.ts): two years on, the little one on the corner was in it (after
  // what he did alone at that gate at eight: that one is said nowhere else)
  {mission: 'lead-the-way', when: is('act:colours:lit', 'wall'), key: 'story.mem.colours.wall'},
  {mission: 'lead-the-way', when: is('act:colours:lit', 'half'), key: 'story.mem.colours.half'},
  {mission: 'lead-the-way', when: is('act:colours:lit', 'few'), key: 'story.mem.colours.few'},
  // the line of a small pitch (acts3d/ear.ts): a year on, going home from another match, the one who looked says what was there
  ...(['both', 'all', 'level', 'most', 'some', 'few'] as const).map(k => ({mission: 'count-them-back', when: is('act:ear:watched', k), key: `story.mem.ear.${k}`})),
  // his childhood's own work (acts3d/{wash,stack,tin}.ts): the neighbour two years after the car, the kiosk man when he is fifteen
  ...(['mirror', 'rubs', 'striped'] as const).map(k => ({mission: 'the-window', when: is('act:since-new:end', k), key: `story.mem.since-new.${k}`})),
  ...(['stands', 'held'] as const).map(k => ({mission: 'too-dear', when: is('act:tower:end', k), key: `story.mem.tower.${k}`})),
  ...(['exact', 'heap'] as const).map(k => ({mission: 'too-dear', when: is('act:tin:end', k), key: `story.mem.tin.${k}`})),
  ...PAYOFF_AFTER,
]
const kindOf = (key: string): 'child' | 'mum' | 'memory' => key.startsWith('story.child.') ? 'child' : key.startsWith('story.mum.') ? 'mum' : 'memory'
/** at most two lines, one of a kind (one memory, one of the child's, one of Mum's), in the order written */
export function afterLines(s: S, mission: string, cap = 2): string[] {
  const out: string[] = [], seen = new Set<string>()
  // a replayed act's memory is the replay's own (script/act-owner.ts)
  const lived = {...s, flags: flagsAsLived(mission, s.flags)}
  // he was asked and said no (call.ts): the first thing the card remembers is that it went on without him
  if (s.flags[callFlag(mission)] === 'no') { seen.add('memory'); out.push('story.call.after.no') }
  for (const a of AFTER) {
    if (out.length >= cap) break
    if (a.mission !== mission || seen.has(kindOf(a.key)) || !a.when(lived)) continue
    seen.add(kindOf(a.key)); out.push(a.key)
  }
  return out
}
