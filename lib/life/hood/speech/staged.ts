/**
 * LIFE · the hood — the conversations that have been REWRITTEN as speech (rule life-speech). Data only.
 *
 * A row stands on the words key of a line the script already has: the script keeps its nodes, its choices, their order and
 * their effects, and only the way the line is said is new. A line whose words went into another row is an empty one.
 * An answer keeps its place and its effect; its row gives it the hero's own words, a thing he does instead, and what is
 * said back.
 */
import type {TalkScript} from '../talk'
import type {Act, Beat, Prop} from './speech'
import {FIRST, FIRST_ANSWERS} from './staged-first'
import {OFFERS} from './staged-offers'
import {LINES} from './staged-lines'

export type Answer = {/** what he says, in his words */ key: string; /** something he does instead of saying it */ act?: Act; prop?: Prop; /** how he says it */ as?: Beat['as']; /** what comes back before it takes effect */ reply?: readonly Beat[]}
const b = (who: string, key: string, o: Partial<Beat> = {}): Beat => ({who, key: `sp.${key}`, ...o})

export const STAGED: Readonly<Record<string, readonly Beat[]>> = {
  ...LINES,
  ...OFFERS,
  ...FIRST,
  /* ── the opening, at home: his bed, and a voice through the wall that gives him somewhere to be ── */
  'wk.bed|b1|l0': [b('hero', 'bed.1', {as: 'thought'}), b('hero', 'bed.2', {as: 'thought', cut: true}), b('dad', 'bed.3', {as: 'shout', over: true}), b('hero', 'bed.4', {as: 'thought'})],
  /* his first day (story/first-day.ts). Morning, at his father's table: the chair kept for him, what today is, and one ticket */
  'story.m.one-ticket.offer': [b('dad', 'day.1', {mood: 'laugh', gesture: 'open'}), b('dad', 'day.2', {mood: 'warm', gesture: 'nod'}), b('mum', 'day.mum', {over: true}), b('dad', 'day.heard', {as: 'shout', mood: 'laugh'}), b('dad', 'day.3', {as: 'whisper', mood: 'smile', gesture: 'nod', shot: 'two'})],
  'story.m.one-ticket.again': [b('dad', 'day.again', {mood: 'laugh', gesture: 'open'})],
  'story.s.one-ticket.birthday': [b('dad', 'day.here', {mood: 'proud', gesture: 'nod'}), b('hero', 'day.birthday', {shot: 'close'}), b('dad', 'day.closer', {as: 'whisper', mood: 'smile', gesture: 'nod', shot: 'two'})],
  'story.s.one-ticket.going': [b('dad', 'day.here', {mood: 'proud', gesture: 'nod'}), b('hero', 'day.us', {as: 'whisper', shot: 'close'}), b('dad', 'day.closer', {as: 'whisper', mood: 'smile', gesture: 'nod', shot: 'two'})],
  'story.m.one-ticket.c': [b('n', 'day.turn.1', {as: 'aside'}), b('n', 'day.turn.2', {as: 'aside', shot: 'close'})],
  // the promise: it is kept two years later, word for word ('story.m.the-way-in.offer')
  'story.s.one-ticket.end': [b('dad', 'day.end.1', {mood: 'warm', gesture: 'nod'}), b('dad', 'day.end.2', {as: 'whisper', mood: 'warm'}), b('hero', 'day.end.3', {as: 'whisper', shot: 'close'}), b('dad', 'day.end.4', {as: 'whisper', mood: 'worried', gesture: 'nod', shot: 'two'})],
  /* afternoon: the street goes to the match, and the ticket with it */
  'story.m.the-street-empties.offer': [b('neighbour', 'empty.1', {as: 'shout', mood: 'laugh', gesture: 'wave'}), b('hero', 'empty.2', {}), b('neighbour', 'empty.3', {mood: 'warm', gesture: 'shrug'}), b('neighbour', 'empty.4', {as: 'shout', mood: 'laugh', gesture: 'point'})],
  'story.m.the-street-empties.again': [b('neighbour', 'empty.again', {as: 'shout', mood: 'laugh', gesture: 'point'})],
  'story.s.the-street-empties.go': [b('dad', 'empty.go.1', {mood: 'smile'}), b('hero', 'empty.go.2', {shot: 'close'}), b('dad', 'empty.go.3', {as: 'whisper', mood: 'worried', shot: 'two'})],
  'story.s.the-street-empties.stay': [b('dad', 'empty.stay.1', {mood: 'surprised'}), b('hero', 'empty.stay.2', {as: 'whisper', shot: 'close'}), b('dad', 'empty.stay.3', {as: 'whisper', mood: 'warm', gesture: 'nod', shot: 'two'})],
  'story.m.the-street-empties.c': [b('n', 'empty.turn.1', {as: 'aside'}), b('n', 'empty.turn.2', {as: 'aside', shot: 'close'})],
  'story.s.the-street-empties.end': [b('dad', 'empty.end.1', {mood: 'neutral'}), b('hero', 'empty.end.2', {shot: 'close'}), b('dad', 'empty.end.3', {as: 'whisper', mood: 'warm', gesture: 'shoulder', shot: 'close'}), b('dad', 'empty.end.4', {mood: 'smile', gesture: 'nod', shot: 'two'})],
  /* evening, the radio (OPEN.02): the best seat they have, the sides are called, the voice drowns, and Dad runs out of hands */
  'story.m.open-radio.offer': [b('dad', 'radio.seat', {mood: 'warm', gesture: 'nod'}), b('radio', 'radio.0', {as: 'radio'}), b('hero', 'radio.us', {as: 'whisper', shot: 'close'}), b('dad', 'radio.loud', {mood: 'laugh', shot: 'two'}), b('radio', 'radio.1', {as: 'radio', cut: true}), b('dad', 'radio.2', {as: 'shout', over: true, mood: 'worried', gesture: 'shrug'}), b('dad', 'radio.3', {mood: 'worried', gesture: 'open'}), b('dad', 'radio.4', {mood: 'smile', gesture: 'point'})],
  'story.m.open-radio.again': [b('dad', 'radio.again', {as: 'shout', mood: 'laugh', gesture: 'point'})],
  'story.s.open-radio.aerial': [b('dad', 'aerial.1', {as: 'whisper', gesture: 'point', mood: 'neutral'}), b('hero', 'aerial.2', {shot: 'close'}), b('dad', 'aerial.3', {mood: 'smile', shot: 'two'})],
  'story.s.open-radio.sill': [b('dad', 'sill.1', {gesture: 'point', mood: 'warm'}), b('hero', 'sill.2', {}), b('dad', 'sill.3', {as: 'whisper', mood: 'smile', gesture: 'nod'})],
  'story.m.open-radio.c': [b('radio', 'cable.1', {as: 'radio', cut: true}), b('dad', 'cable.2', {mood: 'warm', gesture: 'point'}), b('dad', 'cable.3', {mood: 'smile'})],
  'story.s.open-radio.end': [b('dad', 'found.1', {as: 'whisper', mood: 'surprised', gesture: 'nod'}), b('dad', 'found.2', {mood: 'smile'}), b('hero', 'found.3', {shot: 'close'}), b('dad', 'found.4', {as: 'whisper', mood: 'proud', gesture: 'ruffle', shot: 'two'})],

  /* ── the night on the roof (chapter 5): one radio, one building, and the only one light enough to climb. In both lives; Dad comes home wet in the first ── */
  'story.m.hta-the-roof.offer': [b('radio', 'roof.1', {as: 'radio', cut: true}), b('them', 'roof.2', {as: 'shout', over: true, mood: 'worried', gesture: 'open'}), b('them', 'roof.3', {mood: 'worried', gesture: 'point'}), b('hero', 'roof.4', {shot: 'close'}), b('them', 'roof.5', {mood: 'worried', gesture: 'shrug'}), b('them', 'roof.6', {as: 'whisper', mood: 'smile', gesture: 'shoulder', shot: 'two'})],
  'story.m.hta-the-roof.again': [b('them', 'roof.again.1', {mood: 'worried', gesture: 'point'}), b('them', 'roof.again.2', {mood: 'smile', gesture: 'shrug'})],
  'story.s.hta-the-roof.ladder': [b('neighbour', 'roof.ladder.1', {mood: 'warm'}), b('hero', 'roof.ladder.2', {shot: 'close'}), b('neighbour', 'roof.ladder.3', {as: 'whisper', mood: 'smile', gesture: 'nod', shot: 'two'})],
  'story.s.hta-the-roof.tape': [b('mate', 'roof.tape.1', {as: 'whisper', mood: 'worried', gesture: 'shrug'}), b('hero', 'roof.tape.2', {}), b('mate', 'roof.tape.3', {mood: 'worried', gesture: 'point'})],
  'story.s.hta-the-roof.end': [b('them', 'roof.end.1', {mood: 'warm', gesture: 'shoulder'}), b('them', 'roof.end.2', {as: 'whisper', mood: 'smile', gesture: 'nod'})],
  'story.m.hta-the-roof.c': [b('hero', 'roof.c.1', {as: 'thought', shot: 'close'}), b('dad', 'roof.c.2', {as: 'whisper', mood: 'smile', shot: 'two'})],
  'story.m.pao-the-roof.offer': [b('radio', 'roof.1', {as: 'radio', cut: true}), b('them', 'roof.2', {as: 'shout', over: true, mood: 'worried', gesture: 'open'}), b('them', 'roof.3b', {mood: 'worried', gesture: 'point'}), b('hero', 'roof.4', {shot: 'close'}), b('them', 'roof.5', {mood: 'worried', gesture: 'shrug'}), b('them', 'roof.6', {as: 'whisper', mood: 'smile', gesture: 'shoulder', shot: 'two'})],
  'story.m.pao-the-roof.again': [b('them', 'roof.again.1', {mood: 'worried', gesture: 'point'}), b('them', 'roof.again.2', {mood: 'smile', gesture: 'shrug'})],
  'story.s.pao-the-roof.ladder': [b('neighbour', 'roof.ladder.1', {mood: 'warm'}), b('hero', 'roof.ladder.2', {shot: 'close'}), b('neighbour', 'roof.ladder.3', {as: 'whisper', mood: 'smile', gesture: 'nod', shot: 'two'})],
  'story.s.pao-the-roof.tape': [b('mate', 'roof.tape.1', {as: 'whisper', mood: 'worried', gesture: 'shrug'}), b('hero', 'roof.tape.2', {}), b('mate', 'roof.tape.3', {mood: 'worried', gesture: 'point'})],
  'story.s.pao-the-roof.end': [b('them', 'roof.end.1', {mood: 'warm', gesture: 'shoulder'}), b('them', 'roof.end.2', {as: 'whisper', mood: 'smile', gesture: 'nod'})],
  'story.m.pao-the-roof.c': [b('hero', 'roof.mum.1', {as: 'thought', shot: 'close'}), b('hero', 'roof.mum.2', {as: 'thought'})],

  /* ── a big night ahead: the paper goes from his hand to the boy's, the boy reads it, and only then what they need (rule life-what-is-written-happens) ── */
  'story.heist.table': [b('them', 'table.1', {mood: 'proud', gesture: 'give'}), {who: 'hero', text: '', as: 'thought', still: 1500}, b('hero', 'table.2', {as: 'whisper', mood: 'surprised'}), b('them', 'table.3', {mood: 'smile'})],

  /* ── with Dad, on the way to a match (S1E3): two tickets, a hand, a place to meet, and the song that is already on ── */
  // (called to the chair with the very words of that first morning)
  'story.m.the-way-in.seat': [b('dad', 'day.2', {mood: 'warm', gesture: 'nod'})],
  'story.m.the-empty-seat.seat': [b('dad', 'give.seat.1', {mood: 'warm', gesture: 'nod'}), b('hero', 'give.seat.2', {mood: 'neutral'}), b('dad', 'give.seat.3', {mood: 'smile'})],
  'story.m.their-first.seat': [b('dad', 'three.seat.1', {mood: 'warm', gesture: 'nod'}), b('hero', 'three.seat.2', {mood: 'laugh'})],
  'story.m.the-way-in.offer': [b('dad', 'two.1', {mood: 'smile', gesture: 'give'}), b('hero', 'two.2', {}), b('dad', 'two.3', {mood: 'smile', gesture: 'shrug'}), b('hero', 'two.4', {as: 'whisper', shot: 'close'}), b('dad', 'two.5', {mood: 'proud', gesture: 'nod', shot: 'two'})],
  'story.s.the-way-in.dad': [b('dad', 'road.1', {mood: 'warm', gesture: 'open'}), b('hero', 'road.2', {shot: 'close'}), b('dad', 'road.3', {mood: 'laugh', gesture: 'shoulder', shot: 'two'}), b('hero', 'road.4', {}), b('dad', 'road.5', {mood: 'neutral', gesture: 'point'}), b('dad', 'road.6', {as: 'shout', mood: 'laugh', gesture: 'cheer'})],
  'story.s.the-way-in.mate': [b('mate', 'cutway.1', {as: 'whisper', mood: 'smile', gesture: 'point'}), b('hero', 'cutway.2', {}), b('mate', 'cutway.3', {as: 'shout', mood: 'laugh', gesture: 'wave'})],
  'story.s.the-way-in.neighbour': [b('neighbour', 'early.1', {mood: 'warm', gesture: 'nod'}), b('hero', 'early.2', {}), b('neighbour', 'early.3', {mood: 'smile'}), b('neighbour', 'early.4', {as: 'whisper', mood: 'smile', gesture: 'shrug'})],
  'story.m.the-way-in.c': [b('crowd', 'queue.1', {as: 'shout'}), b('crowd', 'queue.2', {as: 'shout', over: true}), b('hero', 'queue.3', {as: 'thought'})],

  /* ── the promise kept: the man at the kiosk has two tickets and a good memory; at the whistle his friend says it back ── */
  'story.m.the-promise.offer': [b('kiosk', 'promise.1', {mood: 'smile', gesture: 'give', prop: 'ticket'}), b('hero', 'promise.2', {}), b('kiosk', 'promise.3', {mood: 'warm', gesture: 'point', shot: 'close'}), b('kiosk', 'promise.4', {mood: 'smile', gesture: 'nod'})],
  'story.s.the-promise.after': [b('mate', 'whistle.1', {mood: 'warm', gesture: 'shoulder'}), b('mate', 'whistle.2', {mood: 'laugh', gesture: 'cheer'})],

  /* ── in the stand, a song starting (the derby's own talk): it grows over them, and they shout over it ── */
  'wk.derby:chant|b0|l0': [b('crowd', 'chant.1', {as: 'chant', loud: 1}), b('crowd', 'chant.2', {as: 'chant', loud: 2}), b('crowd', 'chant.3', {as: 'chant', loud: 3})],
  'wk.derby:chant|b0|l1': [b('crowd', 'chant.3', {as: 'chant', loud: 3}), b('mate', 'chant.mate', {as: 'shout', over: true, mood: 'laugh', gesture: 'cheer'}), b('hero', 'chant.hero', {as: 'shout', over: true}), b('mate', 'chant.mate2', {as: 'shout', cut: true, mood: 'laugh'})],
  'wk.derby:chant|b0|l2': [],
  // (the end sings on while he makes up his mind)
  'wk.derby:chant|b0|l3': [b('crowd', 'chant.3', {as: 'chant', loud: 3}), b('veteran', 'chant.old', {over: true})],
  'wk.derby:chant|b0|c:join|e3.text': [b('crowd', 'chant.3', {as: 'chant', loud: 3}), b('mate', 'chant.join.1', {as: 'shout', over: true, mood: 'laugh', gesture: 'cheer'}), b('veteran', 'chant.join.2', {})],
  'wk.derby:chant|b0|c:help|e3.text': [b('crowd', 'chant.2', {as: 'chant', loud: 2}), b('hero', 'chant.help.1', {as: 'whisper', over: true}), b('mate', 'chant.help.2', {as: 'shout', mood: 'proud', gesture: 'cheer'}), b('veteran', 'chant.help.3', {})],
}

export const ANSWERS: Readonly<Record<string, Answer>> = {
  ...FIRST_ANSWERS,
  'story.m.one-ticket.a.birthday': {key: 'sp.day.a.birthday', reply: [b('dad', 'day.a.birthday.r', {as: 'whisper', mood: 'smile', gesture: 'nod'})]},
  'story.m.one-ticket.a.going': {key: 'sp.day.a.going', reply: [b('dad', 'day.a.going.r', {mood: 'surprised', gesture: 'shrug'})]},
  'story.m.one-ticket.c.whose': {key: 'sp.day.whose', reply: [b('dad', 'day.whose.r', {mood: 'worried'})]},
  'story.m.one-ticket.c.knees': {key: 'sp.day.knees', reply: [b('dad', 'day.knees.r', {mood: 'laugh', gesture: 'nod'})]},
  'story.m.the-street-empties.a.go': {key: 'sp.empty.a.go'},
  'story.m.the-street-empties.a.stay': {key: 'sp.empty.a.stay', as: 'whisper'},
  'story.m.the-street-empties.c.why': {key: 'sp.empty.why'},
  'story.m.the-street-empties.c.a-goal': {key: 'sp.empty.goal', as: 'shout', reply: [b('neighbour', 'empty.goal.r', {as: 'shout', mood: 'laugh', gesture: 'wave'})]},
  'story.m.open-radio.a.aerial': {key: 'sp.radio.a.aerial', act: 'give', reply: [b('dad', 'radio.a.aerial.r', {mood: 'smile', gesture: 'give'})]},
  'story.m.open-radio.a.sill': {key: 'sp.radio.a.sill', reply: [b('dad', 'radio.a.sill.r', {mood: 'surprised', cut: true})]},
  'story.m.open-radio.c.higher': {key: 'sp.cable.higher', reply: [b('dad', 'cable.higher.r', {mood: 'proud'})]},
  'story.m.open-radio.c.mum-holds': {key: 'sp.cable.mum', as: 'shout', reply: [b('dad', 'cable.mum.r', {mood: 'warm', gesture: 'open'})]},
  'story.m.open-radio.c.save-it': {key: 'sp.cable.save', reply: [b('dad', 'cable.save.r', {mood: 'warm', gesture: 'thumb'})]},
  'story.m.the-way-in.a.with-dad': {key: 'sp.two.dad', reply: [b('dad', 'two.dad.r', {mood: 'laugh', gesture: 'ruffle'})]},
  'story.m.the-way-in.a.short-cut': {key: 'sp.two.mate', reply: [b('dad', 'two.mate.r', {mood: 'warm', gesture: 'point'})]},
  'story.m.the-way-in.a.old-hand': {key: 'sp.two.early', reply: [b('dad', 'two.early.r', {mood: 'smile', gesture: 'thumb'})]},
  'story.m.the-way-in.c.wait': {key: 'sp.queue.wait'},
  'story.m.the-way-in.c.squeeze': {key: 'sp.queue.squeeze', as: 'shout'},
  'wk.derby:chant|b0|c:join': {key: 'sp.chant.join', as: 'shout'},
  'wk.derby:chant|b0|c:help': {key: 'sp.chant.help', as: 'whisper'},
  'wk.derby:chant|b0|c:clap': {key: 'sp.chant.clap', act: 'clap', reply: [b('mate', 'chant.clap.1', {as: 'shout', mood: 'laugh', gesture: 'shrug'}), b('veteran', 'chant.clap.2', {})]},
}

/** small banter that time may answer: the line it stands on → the answer the moment falls to. A real decision is never here */
export const PASSES: Readonly<Record<string, {to: string; ms: number}>> = {'wk.derby:chant|b0|l3': {to: 'wk.derby:chant|b0|c:clap', ms: 9000}}

/** a talk of THE WORKER's that happens in the stand is played there when he stands in it (the host opens it on the walkway) */
export const STAND_TALKS: readonly string[] = ['derby:chant']

/** the beats of a line, or null when it has not been rewritten */
export const stagedBeats = (key: string): readonly Beat[] | null => STAGED[key] ?? null
/** a caption of a scene that tells a staged line (hood/turns.ts): whose words it is, and in what voice. A voice on the radio is not Dad's, and nobody on the picture says what is only told */
export const beatSaid = (mission: string, key: string | null | undefined): Beat | null => (key ? STAGED[`story.m.${mission}.c`]?.find(b => b.key === key) : null) ?? null
/** the same beats, with `them` made the person the script gives this line to */
export const spokenBy = (beats: readonly Beat[], who: string): readonly Beat[] => beats.map(x => x.who === 'them' ? {...x, who} : x)
/** is this whole conversation rewritten: every line it can say */
export const isStaged = (s: TalkScript): boolean => Object.values(s.nodes).every(n => !!STAGED[n.line])
