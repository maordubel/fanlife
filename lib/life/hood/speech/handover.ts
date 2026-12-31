/**
 * LIFE · the hood — A THING THAT PASSES FROM HAND TO HAND (owner, 27.12.2026: "it has to be an animation of Dad giving the hero
 * the newspaper, not only a caption"; rule life-what-is-written-happens). Pure.
 *
 * Whenever the story says that somebody gives him something, or that he gives it, the thing is in a hand on the screen, the
 * other hand comes out for it, both hold it for a breath, and it stays with the one who took it. The words only go along with
 * it. The table names the line, the beat or the answer it happens on; the picture is `rush-render/handThing.ts`.
 */
import type {Beat, Prop} from './speech'

/** what the picture can put in a hand (rush-render/handThing.ts builds each of them) */
export const HAND_THINGS = ['newspaper', 'ticket', 'tickets', 'stub', 'scarf', 'radio', 'coin', 'ball', 'note', 'card', 'photo', 'envelope', 'key', 'pen', 'chalk', 'brush', 'megaphone', 'tool', 'coat', 'shirt', 'flag', 'book', 'cassette', 'tape', 'poster', 'cup', 'boots', 'rope', 'microphone', 'tin', 'aerial', 'box', 'sweet'] as const
export type HandThing = typeof HAND_THINGS[number]
export type Handover = {thing: HandThing; /** who holds it out: the one he is talking to, or the hero */ from: 'them' | 'hero'; /** it is not given: he has it in his hands for as long as they talk */ keeps?: true}

const get = (thing: HandThing): Handover => ({thing, from: 'them'}), give = (thing: HandThing): Handover => ({thing, from: 'hero'})
/** a line, a beat of a line, or an answer (its own key) → what passes on it */
export const HANDOVERS: Readonly<Record<string, Handover>> = {
  // Dad and the paper, before a big night
  'sp.table.1': get('newspaper'),
  // two years after the one: he counts them himself
  /* (they are his to count: they go over as he counts them, and not behind the last picture of the film) */ 'sp.two.2': get('tickets'),
  // the first day: what the kiosk man says is for him, and not for his father
  'sp.noise.kiosk.2': get('sweet'),
  // the dead radio is in his hands while he speaks of it
  'sp.noise.1': {thing: 'radio', from: 'them', keeps: true},
  // he is asked, and the thing the game is played with is put in his hand
  'story.call.lead.yes': get('megaphone'), 'story.call.act.guarantee-sign.yes': get('pen'), 'story.call.act.chalk-goal.yes': get('chalk'), 'story.call.act.bus-list.yes': get('note'), 'story.call.act.before-the-street.yes': get('newspaper'),
  'story.call.act.first-voice.yes': get('aerial'), 'story.call.act.turn-and-take.yes': get('tool'), 'story.m.open-radio.a.aerial': get('aerial'),
  // he fetched the tape, and leaves the work to somebody else
  'story.call.act.till-the-glass.left': give('tape'),
  // the folded note, the borrowed scarf, the album that comes back
  'story.m.the-wall.c': get('note'), 'story.mem.album-back': get('book'), 'story.m.fen-unsent.done': get('card'), 'story.m.local-pao.z': get('note'), 'story.m.famend-door.c.trainee': get('boots'),
  // what he gives
  'story.m.the-steps.c.give': give('scarf'), 'story.m.par-you-explain.a.give-chalk': give('chalk'), 'story.m.zri-the-coat.a.stay': give('coat'), 'story.m.zri-the-coat.c.hand-him-the-coat': give('coat'),
  'story.m.local-hta.z.scarf': give('scarf'), 'story.m.local-oly.z.carry': give('note'), 'story.m.m09-wind.a.deputy': give('rope'), 'story.turn.md12-back.seat.kept-it': give('boots'), 'story.act3d.roof.ctl.swap': give('rope'),
  'story.m.last-away.z.give-ticket': give('ticket'), 'story.m.found-morning.z.finish-and-hand-back': give('key'), 'story.m.train-debut.c.ticket': give('stub'), 'story.m.home-red-wall.c.one-wall': give('brush'),
  'story.m.player-live.c.hand-back': give('microphone'), 'story.m.r-create-s4.c.give': give('note'), 'story.m.r-comm-s4.c.return': give('key'), 'story.m.under-the-board.a.hold-it-out': give('envelope'),
  'story.m.pao-dads-seat.a.his-card': get('card'),
}
const OF_PROP: Readonly<Record<Prop, HandThing>> = {ticket: 'ticket', scarf: 'scarf', radio: 'radio', coin: 'coin', ball: 'ball'}
/** what passes on this beat: the table's row for the beat, the answer or the whole line; else a written beat that holds a thing out */
export function handedOn(o: {line: string; beat?: Beat | null; answer?: string | null}): Handover | null {
  const {beat: b} = o
  if (o.answer) return HANDOVERS[o.answer] ?? null
  if (b?.key && HANDOVERS[b.key]) return HANDOVERS[b.key]!
  if (b?.gesture === 'give' && b.prop) return {thing: OF_PROP[b.prop], from: b.who === 'hero' ? 'hero' : 'them'}
  return HANDOVERS[o.line] ?? null
}

/** the picture's clock of it, seconds from the beat: the hand goes out, the other hand comes, both hold it, it is his */
export const HAND = {/** the giver's hand is there */ out: 0.55, /** the other hand sets off, and has it */ comes: 0.5, takes: 1.1, /** the giver lets go */ lets: 1.4, /** it is brought in to the chest */ home: 2.05, /** he looks at what he was given until */ looks: 3.3, /** the picture stands on the two of them */ two: 2.7} as const
const ss = (a: number, b: number, v: number): number => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u) }
export type HandNow = {/** 0 … 1: how far each hand is out */ giver: number; taker: number; /** whose it is: 0 the giver's … 1 the taker's */ own: number; /** 0 between them … 1 at the taker's chest */ home: number; /** the taker's eyes are on it */ looks: number; giverLooks: number; /** the lens is on both of them */ two: boolean}
export function handNow(t: number): HandNow {
  return {giver: ss(0, HAND.out, t) * (1 - ss(HAND.lets, HAND.lets + 0.5, t)), taker: ss(HAND.comes, HAND.takes, t), own: ss(HAND.lets - 0.2, HAND.lets, t), home: ss(HAND.lets, HAND.home, t),
    looks: ss(HAND.comes, HAND.takes, t) * (1 - ss(HAND.looks, HAND.looks + 0.4, t)), giverLooks: 1 - ss(HAND.out, HAND.takes, t), two: t < HAND.two}
}
/** an act with nothing said over it: how long the talk stands still for it */
export const HAND_BEAT = 2300
