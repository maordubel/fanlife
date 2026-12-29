/**
 * LIFE · the hood — the GOLD bible's 34 new modules (MD01–MD24, the matchday; UL01–UL10, the ultras world), as chapters of
 * the loop. Built exactly as the shared chapters (`chapters.ts`): the card's "playable action and choice" are the ways, its
 * turn is the complication, its resolution the last word. Data only and club-agnostic (no club, no date, no score, no real
 * person); the words are ours (`words-modules.ts`). Rules: life-gold-modules (docs/rules).
 *
 * What the bible binds, and how it is kept here:
 *   · a module is ELECTIVE: the cue is seen first, he joins or leaves (a way that only walks on is always open);
 *   · the matchday modules live on matchday at the ground, the local-football ones (MD20–MD24) on the pitch, any day;
 *   · a witness flag is written only by a way that was there (`script:MDxx:saw`); a way that left early or looked away
 *     writes a second-hand flag, never the witness one;
 *   · custody is exact: a borrowed shirt goes back unless the owner says keep (MD24), a scarf goes back to the name on it;
 *   · a module cannot be failed (fail none): the play skills score clean / part / skipped, and a live moment is never
 *     replayed, so what he did is what stays;
 *   · the ultras route harms nobody: no way rewards abuse, theft or a shove; a record (`script:UL:record`) is written only
 *     by the way that chose the involvement, and only then does the old story come back at the interview (UL10).
 */
import type {Chapter, ScriptChoice, ScriptWay} from './types'
import {go, lean, owner, promise, sf, talk} from './types'
import type {Cond} from '../types'

const s = (id: string, k: string) => `story.s.${id}.${k}`
/** the record of an ultras involvement: written only by the way that chose it */
export const UL_RECORD = 'script:UL:record'

type M = Omit<Chapter, 'scenes' | 'converge' | 'mood' | 'close'> & {scene: string; converge?: Chapter['converge']; mood?: Chapter['mood']; close?: Chapter['close']}
const mod = (m: M): Chapter => ({
  id: m.id, scenes: [m.scene], age: m.age, giver: m.giver, place: m.place, day: m.day, after: m.after, ways: m.ways, turn: m.turn,
  close: m.close ?? null, converge: m.converge ?? go(m.place), aftermath: m.aftermath, fail: m.fail, mood: m.mood ?? 'fast', verbs: m.verbs,
  ...(m.acts ? {acts: m.acts} : {}),
})
// (a way at the ground has its word first and the ground after: the last step is the ground already, so a way that reached it
// first walked out to the person and back again; rule life-matchday-day, tests/life-matchday-day.test.ts)
const w = (id: string, steps: ScriptWay['steps'], fx: ScriptWay['fx'], more?: {needs?: Cond; challenge?: ScriptWay['challenge']; stays?: true}): ScriptWay => ({id, steps, fx, ...more})
const c = (id: string, ...fx: NonNullable<ScriptChoice['fx']>): ScriptChoice => ({id, fx})

/* ———————————————————— the matchday of a child (MD01–MD12, MD15, MD16, MD18, MD19) ———————————————————— */
const CHILD: Chapter[] = [
  mod({id: 'md01-turnstile', scene: 'MD01', age: 8, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'the-way-in', verbs: ['find-my-people'], fail: 'none',
    ways: [
      w('tuck', [talk('dad', s('md01-turnstile', 'tuck'))], [sf('MD01', 'in', 'own-ticket'), sf('MD01', 'scarf', 'tucked')], {challenge: {kind: 'play', skill: 'hold', at: 'ground'}}),
      w('wait', [talk('dad', s('md01-turnstile', 'wait')), go('ground')], [sf('MD01', 'in', 'with-dad'), {bond: 'dad', n: 1}]),
      w('help', [talk('mate', s('md01-turnstile', 'help')), go('ground')], [sf('MD01', 'in', 'helped'), {bond: 'mate', n: 2}]),
    ],
    turn: [c('hold-gate', sf('MD01', 'gate', 'held'), {bond: 'neighbour', n: 1}), c('go-through', sf('MD01', 'gate', 'through'))],
    close: {who: 'dad', choices: [c('keep-stub', {keep: 'turnstile-stub'}), c('give-stub', owner('turnstile-stub', 'dad'), {bond: 'dad', n: 1})]},
    aftermath: [sf('MD01', 'entered')]}),
  mod({id: 'md02-green', scene: 'MD02', age: 8, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'md01-turnstile', mood: 'slow', verbs: ['four-sightlines'], fail: 'none',
    ways: [
      w('follow', [talk('dad', s('md02-green', 'follow')), go('ground')], [sf('MD02', 'spot', 'with-dad')], {challenge: {kind: 'play', skill: 'pace', at: 'ground', who: 'dad'}}),
      w('stop', [go('ground')], [sf('MD02', 'spot', 'top-step'), sf('MD02', 'saw-pitch')]),
      w('friend', [talk('mate', s('md02-green', 'friend'))], [sf('MD02', 'spot', 'with-friend'), {bond: 'mate', n: 1}]),
    ],
    turn: [c('both-goals', sf('MD02', 'view', 'both-goals')), c('the-crowd', sf('MD02', 'view', 'crowd'))],
    close: {who: 'dad', choices: [c('here', sf('MD02', 'our-spot', true), promise('same-spot', 'made')), c('anywhere', sf('MD02', 'our-spot', false))]},
    aftermath: [sf('MD02', 'seen')]}),
  mod({id: 'md05-kickoff', scene: 'MD05', age: 8, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'md02-green', verbs: ['four-sightlines'], fail: 'none',
    ways: [
      w('pitch', [go('ground')], [sf('MD05', 'look', 'pitch'), sf('MD05', 'saw')]),
      w('dad', [talk('dad', s('md05-kickoff', 'dad'))], [sf('MD05', 'look', 'dad'), {bond: 'dad', n: 1}]),
      w('terrace', [talk('neighbour', s('md05-kickoff', 'terrace'))], [sf('MD05', 'look', 'terrace')]),
    ],
    turn: [c('stand', sf('MD05', 'pose', 'stand')), c('sit', sf('MD05', 'pose', 'sit'))],
    close: null, aftermath: [sf('MD05', 'clock-started')]}),
  mod({id: 'md08-goal', scene: 'MD08', age: 8, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'md05-kickoff', verbs: ['terrace-echo'], fail: 'none',
    ways: [
      w('arms', [talk('dad', s('md08-goal', 'arms')), go('ground')], [sf('MD08', 'saw', 'arms-up'), {bond: 'dad', n: 2}]),
      w('steady', [go('ground')], [sf('MD08', 'saw', 'steady')]),
      w('crowd', [talk('neighbour', s('md08-goal', 'crowd'))], [sf('MD08', 'saw', 'crowd')]),
    ],
    turn: [c('did-you', sf('MD08', 'told', 'yes'), {bond: 'dad', n: 1}), c('quiet', sf('MD08', 'told', 'kept'))],
    close: null, aftermath: [{keep: 'the-moment'}]}),
  mod({id: 'md16-whistle', scene: 'MD16', age: 8, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'md08-goal', mood: 'slow', verbs: ['who-was-there'], fail: 'none',
    ways: [
      w('clap', [go('ground')], [sf('MD16', 'end', 'clapped'), sf('MD16', 'heard')]),
      w('together', [talk('dad', s('md16-whistle', 'together'))], [sf('MD16', 'end', 'together'), sf('MD16', 'heard'), {bond: 'dad', n: 1}]),
      w('quiet', [talk('mate', s('md16-whistle', 'quiet'))], [sf('MD16', 'end', 'quiet'), sf('MD16', 'heard')]),
    ],
    turn: [c('same-place', promise('same-spot', 'kept', ['promise:same-spot', 'made']), {bond: 'mate', n: 1}), c('see', sf('MD16', 'next', 'open'))],
    close: null, aftermath: [sf('MD16', 'over')]}),
  mod({id: 'md18-way-out', scene: 'MD18', age: 8, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'md16-whistle', mood: 'slow', verbs: ['four-journeys'], fail: 'none',
    ways: [
      w('pace', [talk('dad', s('md18-way-out', 'pace')), go('corner')], [sf('MD18', 'out', 'with-dad'), {bond: 'dad', n: 1}]),
      w('friends', [talk('mate', s('md18-way-out', 'friends')), go('corner')], [sf('MD18', 'out', 'friends'), {bond: 'mate', n: 1}]),
      w('meet', [go('corner'), talk('dad', s('md18-way-out', 'meet'))], [sf('MD18', 'out', 'met-at-point')]),
    ],
    turn: [c('no-rush', sf('MD18', 'pace', 'slow'), {bond: 'dad', n: 1}), c('quick', sf('MD18', 'pace', 'quick'))],
    close: null, converge: go('home'), aftermath: [sf('MD18', 'home')]}),
  mod({id: 'md19-morning', scene: 'MD19', age: 8, giver: ['dad', 'dad'], place: 'home', day: 'any', after: 'md18-way-out', mood: 'slow', verbs: ['who-was-there', 'radio-dial'], fail: 'none',
    ways: [
      w('read', [go('home')], [sf('MD19', 'morning', 'paper')]),
      w('listen', [talk('dad', s('md19-morning', 'listen'))], [sf('MD19', 'morning', 'radio')]),
      w('draw', [go('home'), talk('dad', s('md19-morning', 'draw'))], [sf('MD19', 'morning', 'drawn'), {keep: 'match-drawing'}]),
    ],
    turn: [c('who-scored', sf('MD19', 'told', 'scorer')), c('who-came', sf('MD19', 'told', 'company'), {bond: 'dad', n: 1})],
    close: {who: 'mum', choices: [c('dad', {bond: 'dad', n: 1}), c('friend', {bond: 'mate', n: 1}), c('unsure', sf('MD19', 'left-open'))]},
    aftermath: [sf('MD19', 'retold')]}),
  mod({id: 'md03-warmup', scene: 'MD03', age: 8, giver: ['amit', 'mate'], place: 'ground', day: 'matchday', after: 'md19-morning', verbs: ['four-sightlines'], fail: 'none',
    ways: [
      w('runner', [talk('mate', s('md03-warmup', 'runner'))], [sf('MD03', 'watched', 'runner'), lean('yard')]),
      w('pattern', [go('ground')], [sf('MD03', 'watched', 'passing')]),
      w('keeper', [talk('mate', s('md03-warmup', 'keeper')), go('ground')], [sf('MD03', 'watched', 'keeper')]),
    ],
    turn: [c('note', sf('MD03', 'noted'), {keep: 'warmup-note'}), c('let-go', sf('MD03', 'kickoff-took-it'))],
    close: null, aftermath: [sf('MD03', 'read')]}),
  mod({id: 'md04-response', scene: 'MD04', age: 9, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'md03-warmup', verbs: ['terrace-echo'], fail: 'none',
    ways: [
      w('answer', [talk('mate', s('md04-response', 'answer'))], [sf('MD04', 'call', 'answered'), {rep: 1}], {challenge: {kind: 'play', skill: 'count', at: 'ground'}}),
      w('scarf', [go('ground')], [sf('MD04', 'call', 'scarf-up')]),
      w('listen', [talk('neighbour', s('md04-response', 'listen'))], [sf('MD04', 'call', 'listened')]),
    ],
    turn: [c('next-row', sf('MD04', 'row', 'answered'), {bond: 'neighbour', n: 1}), c('carry-on', sf('MD04', 'row', 'carried-on'))],
    close: null, aftermath: [sf('MD04', 'heard-the-ground')]}),
  mod({id: 'md11-halftime', scene: 'MD11', age: 9, giver: ['kiosk', 'kiosk'], place: 'ground', day: 'matchday', after: 'md04-response', verbs: ['late-shift'], fail: 'none',
    ways: [
      w('stay', [talk('dad', s('md11-halftime', 'stay'))], [sf('MD11', 'half', 'stayed'), {bond: 'dad', n: 1}]),
      w('buy', [talk('kiosk', s('md11-halftime', 'buy')), go('ground')], [sf('MD11', 'half', 'bought')], {challenge: {kind: 'spend', at: 'ground', offers: [{id: 'one', units: 1, effects: [{keep: 'halftime-cup'}]}, {id: 'none', units: 0, effects: [{flag: 'feel:kept-a-coin'}]}]}}),
      w('concourse', [go('ground'), go('ground')], [sf('MD11', 'half', 'concourse'), promise('back-by-whistle', 'made')]),
    ],
    turn: [c('first-half', sf('MD11', 'talked', 'first-half')), c('the-queue', sf('MD11', 'talked', 'queue'))],
    close: null, aftermath: [sf('MD11', 'half-lived')]}),
  mod({id: 'md12-back', scene: 'MD12', age: 9, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'md11-halftime', verbs: ['find-my-people'], fail: 'none',
    ways: [
      w('seat', [talk('mate', s('md12-back', 'seat')), go('ground')], [sf('MD12', 'back', 'seat'), sf('MD12', 'saw'), promise('back-by-whistle', 'kept', ['promise:back-by-whistle', 'made'])], {challenge: {kind: 'play', skill: 'pace', at: 'ground', who: 'dad'}}),
      w('gap', [go('ground')], [sf('MD12', 'back', 'concourse-view'), sf('MD12', 'second-hand')]),
      w('wait', [talk('mate', s('md12-back', 'wait'))], [sf('MD12', 'back', 'waited'), sf('MD12', 'second-hand'), {bond: 'mate', n: 2}]),
    ],
    turn: [c('kept-it', {bond: 'mate', n: 1}), c('no-matter', sf('MD12', 'shrug'))],
    close: null, aftermath: [sf('MD12', 'second-half')]}),
  mod({id: 'md07-flag', scene: 'MD07', age: 9, giver: ['neighbour', 'neighbour'], place: 'ground', day: 'matchday', after: 'md12-back', verbs: ['four-sightlines'], fail: 'none',
    ways: [
      w('lower', [talk('neighbour', s('md07-flag', 'lower'))], [sf('MD07', 'view', 'lowered'), sf('MD07', 'saw'), {bond: 'neighbour', n: 1}], {challenge: {kind: 'play', skill: 'hold', at: 'ground'}}),
      w('shift', [go('ground')], [sf('MD07', 'view', 'moved'), sf('MD07', 'saw')]),
      w('ask', [talk('mate', s('md07-flag', 'ask'))], [sf('MD07', 'view', 'told'), sf('MD07', 'second-hand')]),
    ],
    turn: [c('sorry', {bond: 'neighbour', n: 1}), c('shrug', sf('MD07', 'shrug'))],
    close: null, aftermath: [sf('MD07', 'learned-the-row')]}),
  mod({id: 'md15-last-stretch', scene: 'MD15', age: 10, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'md07-flag', mood: 'slow', verbs: ['four-journeys'], fail: 'none',
    ways: [
      w('stay', [go('ground')], [sf('MD15', 'end', 'stayed'), sf('MD15', 'saw')]),
      w('help', [talk('dad', s('md15-last-stretch', 'help'))], [sf('MD15', 'end', 'helped'), sf('MD15', 'saw'), {bond: 'dad', n: 1}]),
      w('early', [talk('dad', s('md15-last-stretch', 'early')), go('corner')], [sf('MD15', 'end', 'left-early'), sf('MD15', 'second-hand')], {stays: true}),
    ],
    turn: [c('minutes', sf('MD15', 'thought', 'minutes')), c('home', sf('MD15', 'thought', 'home'))],
    close: null, aftermath: [sf('MD15', 'chose')]}),
  mod({id: 'md06-run', scene: 'MD06', age: 10, giver: ['amit', 'mate'], place: 'ground', day: 'matchday', after: 'md15-last-stretch', verbs: ['four-sightlines'], fail: 'none',
    ways: [
      w('track', [go('ground')], [sf('MD06', 'eye', 'runner')]),
      w('zone', [talk('mate', s('md06-run', 'zone')), go('ground')], [sf('MD06', 'eye', 'space')]),
      w('share', [talk('mate', s('md06-run', 'share'))], [sf('MD06', 'eye', 'shared'), {bond: 'mate', n: 2}]),
    ],
    turn: [c('saw-too', {bond: 'mate', n: 1}, sf('MD06', 'agreed')), c('alone', sf('MD06', 'kept'))],
    close: null, aftermath: [sf('MD06', 'reads-the-game')]}),
  mod({id: 'md09-argument', scene: 'MD09', age: 10, giver: ['amit', 'mate'], place: 'ground', day: 'matchday', after: 'md06-run', mood: 'slow', verbs: ['who-was-there'], fail: 'none',
    ways: [
      w('tiles', [talk('mate', s('md09-argument', 'tiles'))], [sf('MD09', 'sketch', 'arranged')]),
      w('unsure', [go('ground')], [sf('MD09', 'sketch', 'marked-unsure')]),
      w('hear', [talk('neighbour', s('md09-argument', 'hear'))], [sf('MD09', 'sketch', 'other-view'), {bond: 'neighbour', n: 1}]),
    ],
    turn: [c('both', sf('MD09', 'kept-both'), {keep: 'match-sketch'}), c('drop', sf('MD09', 'dropped'))],
    close: null, aftermath: [sf('MD09', 'argued')]}),
  mod({id: 'md10-other-end', scene: 'MD10', age: 11, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'md09-argument', verbs: ['terrace-echo'], fail: 'none',
    ways: [
      w('tempo', [talk('mate', s('md10-other-end', 'tempo'))], [sf('MD10', 'song', 'ours'), {rep: 1}], {challenge: {kind: 'play', skill: 'count', at: 'ground'}}),
      w('listen', [go('ground')], [sf('MD10', 'song', 'listened')]),
      w('pitch', [go('ground')], [sf('MD10', 'song', 'watched-game')]),
    ],
    turn: [c('ours', sf('MD10', 'crowd', 'joined')), c('theirs', sf('MD10', 'crowd', 'carried-on'))],
    close: null, aftermath: [sf('MD10', 'end-to-end')]}),
]

/* ———————————————————— a teenager on the terrace, and his own boots (MD13, MD14, MD17, MD20–MD24) ———————————————————— */
const TEEN: Chapter[] = [
  mod({id: 'md13-board', scene: 'MD13', age: 13, giver: ['amit', 'mate'], place: 'ground', day: 'matchday', after: 'md10-other-end', verbs: ['kit-detective'], fail: 'none',
    ways: [
      w('number', [go('ground')], [sf('MD13', 'read', 'number')]),
      w('sheet', [talk('mate', s('md13-board', 'sheet'))], [sf('MD13', 'read', 'checked')]),
      w('unknown', [talk('neighbour', s('md13-board', 'unknown')), go('ground')], [sf('MD13', 'read', 'unknown')]),
    ],
    turn: [c('sure', sf('MD13', 'name', 'sure')), c('wait', sf('MD13', 'name', 'waited'))],
    close: null, aftermath: [sf('MD13', 'number-first')]}),
  mod({id: 'md17-photo', scene: 'MD17', age: 13, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'md13-board', mood: 'slow', verbs: ['one-exposure'], fail: 'none',
    ways: [
      w('frame', [talk('mate', s('md17-photo', 'frame'))], [sf('MD17', 'photo', 'asked'), {keep: 'after-photo'}]),
      w('own', [go('ground')], [sf('MD17', 'photo', 'own-keepsake'), {keep: 'after-photo'}]),
      w('away', [go('ground')], [sf('MD17', 'photo', 'none')]),
    ],
    turn: [c('other-end', sf('MD17', 'in-frame', 'friend'), {bond: 'mate', n: 2}), c('just-us', sf('MD17', 'in-frame', 'us'))],
    close: null, aftermath: [sf('MD17', 'after-the-noise')]}),
  mod({id: 'md14-three-rows', scene: 'MD14', age: 14, giver: ['elder', 'kiosk'], place: 'ground', day: 'matchday', after: 'md17-photo', verbs: ['terrace-echo', 'banner-crew'], fail: 'none',
    ways: [
      w('match', [talk('kiosk', s('md14-three-rows', 'match'))], [sf('MD14', 'lead', 'matched'), {rep: 1}], {challenge: {kind: 'play', skill: 'count', at: 'ground'}}),
      w('hand', [talk('mate', s('md14-three-rows', 'hand'))], [sf('MD14', 'lead', 'handed'), {bond: 'mate', n: 2}]),
      w('watch', [go('ground')], [sf('MD14', 'lead', 'watched')]),
    ],
    turn: [c('finish', sf('MD14', 'rows', 'finished'), {bond: 'kiosk', n: 1}), c('cut', sf('MD14', 'rows', 'cut'))],
    close: null, aftermath: [sf('MD14', 'three-rows')]}),
  mod({id: 'md20-bench', scene: 'MD20', age: 15, giver: ['elder', 'kiosk'], place: 'pitch', day: 'any', after: 'md14-three-rows', verbs: ['street-two'], fail: 'none',
    ways: [
      w('warm', [go('pitch'), talk('mate', s('md20-bench', 'warm'))], [sf('MD20', 'bench', 'warmed-up')]),
      w('shape', [go('pitch')], [sf('MD20', 'bench', 'watched-shape')]),
      w('kit', [talk('kiosk', s('md20-bench', 'kit'))], [sf('MD20', 'bench', 'kit-duty'), {bond: 'kiosk', n: 1}]),
    ],
    turn: [c('ready', sf('MD20', 'ready')), c('patient', sf('MD20', 'patient'))],
    close: null, aftermath: [sf('MD20', 'on-the-bench')]}),
  mod({id: 'md21-first-touch', scene: 'MD21', age: 15, giver: ['amit', 'mate'], place: 'pitch', day: 'any', after: 'md20-bench', verbs: ['first-touch'], fail: 'none',
    ways: [
      w('space', [go('pitch')], [sf('MD21', 'touch', 'into-space')], {challenge: {kind: 'play', skill: 'aim', at: 'pitch', shots: 3, need: 2}}),
      w('return', [talk('mate', s('md21-first-touch', 'return'))], [sf('MD21', 'touch', 'returned'), {bond: 'mate', n: 1}]),
      w('turn', [go('pitch')], [sf('MD21', 'touch', 'turned')]),
    ],
    turn: [c('clean', sf('MD21', 'result', 'clean')), c('loose', sf('MD21', 'result', 'loose'))],
    close: null, aftermath: [sf('MD21', 'played')]}),
  mod({id: 'md22-three-passes', scene: 'MD22', age: 15, giver: ['mate', 'mate'], place: 'pitch', day: 'any', after: 'md21-first-touch', verbs: ['street-two'], fail: 'none',
    ways: [
      w('space', [go('pitch')], [sf('MD22', 'move', 'passed')], {challenge: {kind: 'play', skill: 'aim', at: 'pitch', shots: 3, need: 2}}),
      w('keep', [talk('mate', s('md22-three-passes', 'keep'))], [sf('MD22', 'move', 'kept')]),
      w('shot', [go('pitch')], [sf('MD22', 'move', 'shot')]),
    ],
    turn: [c('again', sf('MD22', 'run', 'again'), {bond: 'mate', n: 1}), c('switch', sf('MD22', 'run', 'switched'))],
    close: null, aftermath: [sf('MD22', 'moved-it')]}),
  mod({id: 'md23-defend', scene: 'MD23', age: 15, giver: ['elder', 'kiosk'], place: 'pitch', day: 'any', after: 'md22-three-passes', verbs: ['street-two'], fail: 'none',
    ways: [
      w('track', [go('pitch'), talk('kiosk', s('md23-defend', 'track'))], [sf('MD23', 'job', 'tracked')]),
      w('cut', [go('pitch')], [sf('MD23', 'job', 'intercepted')]),
      w('cover', [talk('mate', s('md23-defend', 'cover'))], [sf('MD23', 'job', 'covered'), {bond: 'mate', n: 1}]),
    ],
    turn: [c('held', sf('MD23', 'result', 'held')), c('chance', sf('MD23', 'result', 'chance'))],
    close: null, aftermath: [sf('MD23', 'defended')]}),
  mod({id: 'md24-shirt-after', scene: 'MD24', age: 15, giver: ['elder', 'kiosk'], place: 'pitch', day: 'any', after: 'md23-defend', mood: 'slow', verbs: ['shirt-rescue'], fail: 'none',
    ways: [
      w('return', [talk('kiosk', s('md24-shirt-after', 'return'))], [sf('MD24', 'shirt', 'returned'), owner('team-shirt', 'elder')]),
      w('log', [talk('kiosk', s('md24-shirt-after', 'log'))], [sf('MD24', 'shirt', 'logged'), owner('team-shirt', 'elder'), {bond: 'kiosk', n: 1}]),
      w('ask', [talk('kiosk', s('md24-shirt-after', 'ask'))], [sf('MD24', 'shirt', 'asked')]),
    ],
    turn: [c('loan', sf('MD24', 'answer', 'loan'), owner('team-shirt', 'elder')), c('keep', sf('MD24', 'answer', 'kept'), {keep: 'team-shirt', ifFlag: ['script:MD24:shirt', 'asked']})],
    close: null, aftermath: [sf('MD24', 'dressing-room')]}),
]

/* ———————————————————— the ultras world (UL01–UL10): elective, harms nobody, consequences only where he chose ———————————————————— */
const ULTRAS: Chapter[] = [
  mod({id: 'ul01-wrong-song', scene: 'UL01', age: 14, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: null, verbs: ['terrace-echo'], fail: 'none',
    ways: [
      w('club-song', [talk('mate', s('ul01-wrong-song', 'club-song'))], [sf('UL01', 'chant', 'club'), {bond: 'mate', n: 1}, lean('crew')]),
      w('quiet', [go('ground')], [sf('UL01', 'chant', 'silent')]),
      w('move', [talk('neighbour', s('ul01-wrong-song', 'move')), go('ground')], [sf('UL01', 'chant', 'moved'), {bond: 'neighbour', n: 1}]),
    ],
    turn: [c('crew', sf('UL01', 'crew', 'noticed')), c('others', sf('UL01', 'others', 'noticed'), {bond: 'neighbour', n: 1})],
    close: null, aftermath: [sf('UL01', 'met-the-crew')]}),
  mod({id: 'ul02-marker', scene: 'UL02', age: 15, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'ul01-wrong-song', mood: 'slow', verbs: ['banner-crew'], fail: 'none',
    ways: [
      w('home', [go('home')], [sf('UL02', 'marker', 'declined')]),
      w('went', [talk('mate', s('ul02-marker', 'went'))], [sf('UL02', 'marker', 'involved'), {flag: UL_RECORD, v: 'wall'}]),
      w('banner', [talk('mate', s('ul02-marker', 'banner')), go('corner')], [sf('UL02', 'marker', 'legal-banner'), lean('maker')]),
    ],
    turn: [c('clean', sf('UL02', 'after', 'cleaned'), {bond: 'neighbour', n: 1}), c('leave', sf('UL02', 'after', 'left'))],
    close: null, converge: go('corner'), aftermath: [sf('UL02', 'the-wall')]}),
  mod({id: 'ul03-torn-scarf', scene: 'UL03', age: 15, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'ul02-marker', verbs: ['lost-scarf'], fail: 'none',
    ways: [
      w('back', [go('corner')], [sf('UL03', 'scarf', 'stepped-back')]),
      w('return', [talk('neighbour', s('ul03-torn-scarf', 'return'))], [sf('UL03', 'scarf', 'returned'), owner('torn-scarf', 'neighbour'), {rep: 1}]),
      w('beside', [talk('mate', s('ul03-torn-scarf', 'beside'))], [sf('UL03', 'scarf', 'beside-friend'), {bond: 'mate', n: 1}]),
    ],
    turn: [c('check', sf('UL03', 'person', 'checked'), {bond: 'neighbour', n: 1}), c('walk', sf('UL03', 'person', 'walked'))],
    close: null, aftermath: [sf('UL03', 'the-name-on-it')]}),
  mod({id: 'ul04-shove', scene: 'UL04', age: 16, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'ul03-torn-scarf', verbs: ['four-journeys'], fail: 'none',
    ways: [
      w('distance', [go('home')], [sf('UL04', 'shove', 'walked-away')]),
      w('steward', [talk('neighbour', s('ul04-shove', 'steward'))], [sf('UL04', 'shove', 'called-steward')]),
      w('beside', [talk('mate', s('ul04-shove', 'beside'))], [sf('UL04', 'shove', 'stayed-beside'), {bond: 'mate', n: 1}]),
    ],
    turn: [c('heard', sf('UL04', 'friend', 'heard'), {bond: 'mate', n: 1}), c('row', sf('UL04', 'friend', 'row'), {flag: UL_RECORD, v: 'shove'})],
    close: null, converge: go('home'), aftermath: [sf('UL04', 'space-between')]}),
  mod({id: 'ul05-banner', scene: 'UL05', age: 16, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'ul04-shove', mood: 'slow', verbs: ['banner-crew'], fail: 'none',
    ways: [
      w('refuse', [go('corner')], [sf('UL05', 'banner', 'refused')]),
      w('took-part', [talk('mate', s('ul05-banner', 'took-part'))], [sf('UL05', 'banner', 'involved'), {flag: UL_RECORD, v: 'banner'}]),
      w('own-design', [talk('mate', s('ul05-banner', 'own-design')), go('corner')], [sf('UL05', 'banner', 'own-design'), lean('maker'), {bond: 'mate', n: 1}]),
    ],
    turn: [c('give-back', sf('UL05', 'restitution', 'offered'), {rep: 1}), c('say-nothing', sf('UL05', 'restitution', 'none'))],
    close: null, aftermath: [sf('UL05', 'not-ours')]}),
  mod({id: 'ul06-gate', scene: 'UL06', age: 16, giver: ['neighbour', 'neighbour'], place: 'ground', day: 'matchday', after: 'ul05-banner', mood: 'slow', verbs: ['radio-dial'], fail: 'none',
    ways: [
      w('accept', [go('home'), talk('dad', s('ul06-gate', 'accept'))], [sf('UL06', 'gate', 'turned-back')], {stays: true}),
      w('review', [talk('neighbour', s('ul06-gate', 'review'))], [sf('UL06', 'gate', 'review-asked')], {needs: {has: [UL_RECORD]}}),
      w('radio', [go('home'), talk('dad', s('ul06-gate', 'radio'))], [sf('UL06', 'gate', 'radio'), {bond: 'dad', n: 1}], {stays: true}),
      w('in', [go('ground')], [sf('UL06', 'gate', 'in')], {needs: {not: [UL_RECORD]}}),
    ],
    turn: [c('with-dad', {bond: 'dad', n: 1}), c('alone', sf('UL06', 'alone'))],
    close: null, aftermath: [sf('UL06', 'the-gate')]}),
  mod({id: 'ul07-dads-car', scene: 'UL07', age: 16, giver: ['dad', 'dad'], place: 'corner', day: 'any', after: 'ul06-gate', mood: 'slow', verbs: ['four-journeys'], fail: 'none',
    ways: [
      w('sit', [talk('dad', s('ul07-dads-car', 'sit'))], [sf('UL07', 'car', 'sat')]),
      w('quiet', [go('corner')], [sf('UL07', 'car', 'quiet')]),
      w('own-it', [talk('dad', s('ul07-dads-car', 'own-it'))], [sf('UL07', 'car', 'owned-it'), {bond: 'dad', n: 2}]),
    ],
    turn: [c('tomorrow', promise('talk-tomorrow', 'made')), c('now', sf('UL07', 'talked', 'now'), {bond: 'dad', n: 1})],
    close: null, converge: go('home'), aftermath: [sf('UL07', 'the-ride')]}),
  mod({id: 'ul08-loud-one', scene: 'UL08', age: 17, giver: ['dad', 'dad'], place: 'home', day: 'any', after: 'ul07-dads-car', mood: 'slow', verbs: ['who-was-there'], fail: 'none',
    ways: [
      w('own', [talk('dad', s('ul08-loud-one', 'own'))], [sf('UL08', 'part', 'owned'), promise('talk-tomorrow', 'kept', ['promise:talk-tomorrow', 'made'])]),
      w('repair', [go('corner'), talk('mate', s('ul08-loud-one', 'repair'))], [sf('UL08', 'part', 'repaired'), {bond: 'mate', n: 1}]),
      w('not-mine', [go('home')], [sf('UL08', 'part', 'declined-false-blame')], {needs: {not: [UL_RECORD]}}),
    ],
    turn: [c('distance', sf('UL08', 'invite', 'changed')), c('back-in', sf('UL08', 'invite', 'kept'))],
    close: null, aftermath: [sf('UL08', 'what-you-did')]}),
  mod({id: 'ul09-split', scene: 'UL09', age: 18, giver: ['elder', 'kiosk'], place: 'ground', day: 'matchday', after: 'ul08-loud-one', verbs: ['find-my-people'], fail: 'none',
    ways: [
      w('match', [talk('kiosk', s('ul09-split', 'match'))], [sf('UL09', 'stand', 'match-group'), lean('crew')]),
      w('neutral', [go('ground')], [sf('UL09', 'stand', 'neutral')]),
      w('dad', [talk('dad', s('ul09-split', 'dad'))], [sf('UL09', 'stand', 'with-dad'), {bond: 'dad', n: 2}]),
    ],
    turn: [c('ninety', sf('UL09', 'decided')), c('later', sf('UL09', 'undecided'))],
    close: null, aftermath: [sf('UL09', 'where-you-stand')]}),
  mod({id: 'ul10-interview', scene: 'UL10', age: 32, giver: ['elder', 'kiosk'], place: 'school', day: 'any', after: 'ul09-split', mood: 'slow', verbs: ['who-was-there'], fail: 'none',
    ways: [
      w('read', [go('school')], [sf('UL10', 'record', 'read')]),
      w('accurate', [talk('kiosk', s('ul10-interview', 'accurate'))], [sf('UL10', 'record', 'acknowledged'), {rep: 1}]),
      w('correct', [talk('kiosk', s('ul10-interview', 'correct'))], [sf('UL10', 'record', 'corrected-error')]),
    ],
    turn: [c('after', sf('UL10', 'told', 'after')), c('before', sf('UL10', 'told', 'before'))],
    close: null, aftermath: [sf('UL10', 'the-old-story')]}),
]
/** UL10 opens only when the record exists: the old story comes back only to the man who has one */
const ul10 = ULTRAS[ULTRAS.length - 1]!

/** the coach's bench waits behind the older lot's stories: one evening between two chapters goes to the stand first, or its last chapter closes behind him at eighteen (tests/life-they-come-themselves.test.ts, "a visit takes no chapter away") */
const BENCH = new Set(['md20-bench', 'md21-first-touch', 'md22-three-passes', 'md23-defend', 'md24-shirt-after'])
export const MODULES: readonly Chapter[] = [...CHILD, ...TEEN.filter(m => !BENCH.has(m.id)), ...ULTRAS, ...TEEN.filter(m => BENCH.has(m.id))]
/** extra conditions on top of the `after` chain (merged into the mission in `index.ts`) */
export const MODULE_NEEDS: Readonly<Record<string, Cond>> = {[ul10.id]: {has: [UL_RECORD]}}
/** the bible's module id (MD01…UL10) → the chapter that plays it */
export const MODULE_BY_SOURCE: Readonly<Record<string, string>> = Object.fromEntries(MODULES.map(m => [m.scenes[0]!, m.id]))
