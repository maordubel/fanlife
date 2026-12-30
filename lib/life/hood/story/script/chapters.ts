/**
 * LIFE · the hood — OPEN and F01–F12, the screenplay's shared chapters (every club, every life), as data.
 * The scene ids and what each choice changes follow the owner's production screenplay; the words are ours (`words.ts`).
 * Flags: `script:<scene>:<what>` (the screenplay's persistent effects), `bio:lean:<bio>` (the early biographies, `bio.ts`),
 * `promise:<id>` and `owner:<thing>` (read by the indicators: "Promise recorded", "… is Amit's now").
 */
import type {ActId, Chapter} from './types'
import {get, go, lean, owner, promise, sf, talk} from './types'
import {AERIAL_ID} from '../../acts3d/aerial'

/** the first game of a life (acts3d/aerial.ts): a game of its own file, named as the script names every game */
const FIRST_VOICE = AERIAL_ID as unknown as ActId
const s = (id: string, k: string) => `story.s.${id}.${k}`

export const CHAPTERS: readonly Chapter[] = [
  /* OPEN.01 — the morning of a match: who is playing, and one ticket (story/first-day.ts) */
  {id: 'one-ticket', scenes: ['OPEN.01'], age: 6, giver: ['dad', 'dad'], place: 'home', day: 'any', after: null, mood: 'slow', verbs: [], fail: 'none',
    ways: [
      {id: 'birthday', steps: [talk('dad', s('one-ticket', 'birthday'))], fx: [sf('OPEN', 'asked', 'birthday')]},
      {id: 'going', steps: [talk('dad', s('one-ticket', 'going'))], fx: [sf('OPEN', 'asked', 'going'), {bond: 'dad', n: 1}]},
    ],
    turn: [{id: 'whose', fx: [sf('OPEN', 'ticket', 'whose')]}, {id: 'knees', fx: [sf('OPEN', 'ticket', 'knees'), {bond: 'dad', n: 1}]}],
    close: null, converge: talk('dad', s('one-ticket', 'end')),
    aftermath: [sf('OPEN', 'one-ticket'), promise('take-me-there', 'made')]},
  /* OPEN.01 — the afternoon: the street goes to the match, and the ticket with it (between the two: `first-noise`, childhood.ts) */
  {id: 'the-street-empties', scenes: ['OPEN.01'], age: 6, giver: ['neighbour', 'neighbour'], place: 'home', day: 'any', after: 'one-ticket', mood: 'slow', verbs: [], fail: 'none',
    ways: [
      {id: 'go', steps: [talk('dad', s('the-street-empties', 'go'))], fx: [sf('OPEN', 'street', 'go')]},
      {id: 'stay', steps: [talk('dad', s('the-street-empties', 'stay'))], fx: [sf('OPEN', 'street', 'stay'), {bond: 'dad', n: 1}]},
    ],
    turn: [{id: 'why', fx: [sf('OPEN', 'stayed', 'why'), {bond: 'dad', n: 1}]}, {id: 'a-goal', fx: [sf('OPEN', 'stayed', 'a-goal'), {bond: 'neighbour', n: 1}]}],
    close: null, converge: talk('dad', s('the-street-empties', 'end')),
    aftermath: [sf('OPEN', 'stayed-home'), {bond: 'dad', n: 1}]},
  /* OPEN.02 + OPEN.03 — the evening of it: the radio at home */
  {id: 'open-radio', scenes: ['OPEN.02', 'OPEN.03'], age: 6, giver: ['dad', 'dad'], place: 'home', day: 'any', after: 'the-street-empties', mood: 'slow', verbs: ['radio-dial'], fail: 'none',
    ways: [
      {id: 'aerial', steps: [talk('dad', s('open-radio', 'aerial'))], fx: [sf('OPEN', 'radio', 'aerial'), lean('family')]},
      {id: 'sill', steps: [talk('dad', s('open-radio', 'sill'))], fx: [sf('OPEN', 'radio', 'sill')]},
    ],
    turn: [{id: 'higher', fx: [{bond: 'dad', n: 1}]}, {id: 'mum-holds', fx: [sf('OPEN', 'mum-held'), lean('family')]}, {id: 'save-it', fx: [promise('second-half', 'made'), sf('OPEN', 'left-early')]}],
    close: null, turnAfterGame: true, converge: talk('dad', s('open-radio', 'end')),
    aftermath: [sf('OPEN', 'radio-shared'), {bond: 'dad', n: 1}],
    acts: {[s('open-radio', 'aerial')]: FIRST_VOICE, [s('open-radio', 'sill')]: FIRST_VOICE}},
  /* OPEN.04 — the wall in the yard: the first game in the street */
  {id: 'open-wall', scenes: ['OPEN.04'], age: 6, giver: ['mate', 'mate'], place: 'pitch', day: 'any', after: null, mood: 'fast', verbs: ['first-touch', 'street-two'], fail: 'none',
    ways: [
      {id: 'pass', steps: [go('pitch'), talk('mate', s('open-wall', 'pass'))], fx: [sf('OPEN', 'wall', 'assist'), lean('yard')]},
      {id: 'shoot', steps: [go('pitch'), talk('mate', s('open-wall', 'shoot'))], fx: [sf('OPEN', 'wall', 'score'), lean('yard')]},
      {id: 'watch', steps: [go('pitch'), go('school')], fx: [sf('OPEN', 'wall', 'watched'), lean('hall')]},
    ],
    turn: [{id: 'back-with-me', fx: [{bond: 'mate', n: 1}, sf('OPEN', 'recovered')]}, {id: 'his-left-foot', fx: [sf('OPEN', 'amit-clue'), lean('yard')]}, {id: 'with-efi', fx: [sf('OPEN', 'hall-invite'), lean('hall')]}],
    close: null, converge: talk('mate', s('open-wall', 'end')),
    aftermath: [{keep: 'yard-debut'}, {bond: 'mate', n: 1}, promise('second-half', 'kept', ['promise:second-half', 'made'])],
    acts: {[s('open-wall', 'pass')]: 'first-touch', [s('open-wall', 'shoot')]: 'street-football'}},
  /* F01 — the drawer that is not his */
  {id: 'f01-drawer', scenes: ['F01-S1', 'F01-S2', 'F01-S3'], age: 7, giver: ['dad', 'dad'], place: 'home', day: 'any', after: 'open-wall', mood: 'slow', verbs: ['who-was-there'], fail: 'none',
    ways: [
      {id: 'pull', steps: [talk('dad', s('f01-drawer', 'pull'))], fx: [sf('F01', 'drawer', 'together'), {bond: 'dad', n: 1}]},
      {id: 'spoon', steps: [go('home'), talk('dad', s('f01-drawer', 'spoon'))], fx: [sf('F01', 'drawer', 'tool'), sf('F01', 'found')]},
      {id: 'play', steps: [go('pitch'), talk('dad', s('f01-drawer', 'play'))], fx: [sf('F01', 'drawer', 'later')]},
    ],
    turn: [{id: 'who', fx: [sf('F01', 'asked', 'who'), {bond: 'dad', n: 1}]}, {id: 'won', fx: [sf('F01', 'asked', 'won')]}, {id: 'hold', fx: [sf('F01', 'asked', 'hold'), sf('F01', 'held')]}],
    close: {who: 'dad', choices: [
      {id: 'back', fx: [sf('F01', 'place', 'kept'), {bond: 'dad', n: 2}, lean('family')]},
      {id: 'tomorrow', fx: [sf('F01', 'place', 'invited'), promise('show-again', 'made'), {bond: 'dad', n: 1}]},
      {id: 'draw', fx: [sf('F01', 'place', 'drawn'), {keep: 'drawer-drawing'}, lean('maker')]}]},
    converge: talk('dad', s('f01-drawer', 'end')),
    aftermath: [{keep: 'drawer-memory'}],
    acts: {[s('f01-drawer', 'pull')]: 'drawer-pull'}},
  /* F02 — the colour he chose to wear */
  {id: 'f02-colour', scenes: ['F02-S1', 'F02-S2', 'F02-S3'], age: 7, giver: ['dad', 'dad'], place: 'home', day: 'any', after: 'f01-drawer', mood: 'slow', verbs: ['lost-scarf'], fail: 'none',
    ways: [
      {id: 'wear', steps: [get('home', 'scarf'), go('school')], fx: [sf('F02', 'scarf', 'worn')]},
      {id: 'carry', steps: [get('home', 'scarf'), talk('mate', s('f02-colour', 'carry'))], fx: [sf('F02', 'scarf', 'carried')]},
      {id: 'leave', steps: [go('school'), talk('mate', s('f02-colour', 'leave'))], fx: [sf('F02', 'scarf', 'left')]},
    ],
    turn: [{id: 'ask', fx: [sf('F02', 'met', 'curious'), {bond: 'mate', n: 2}]}, {id: 'game', fx: [sf('F02', 'met', 'game'), {bond: 'mate', n: 3}, lean('yard')]}, {id: 'home', fx: [sf('F02', 'met', 'home'), sf('F02', 'sentence', 'cold'), {bond: 'mate', n: 1}]}],
    close: {who: 'dad', choices: [
      {id: 'friend', fx: [sf('F02', 'told', 'friend'), {bond: 'dad', n: 1}]},
      {id: 'feeling', fx: [sf('F02', 'told', 'feeling'), {bond: 'dad', n: 2}, lean('family')]},
      {id: 'keep', fx: [sf('F02', 'told', 'kept')]}]},
    converge: talk('dad', s('f02-colour', 'end')),
    aftermath: [{keep: 'the-colour'}, promise('show-again', 'kept', ['promise:show-again', 'made'])]},
  /* F03 — the shirt in the window */
  {id: 'f03-window', scenes: ['F03-S1', 'F03-S2', 'F03-S3'], age: 9, giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', after: 'f02-colour', mood: 'slow', verbs: ['kit-detective', 'shirt-rescue'], fail: 'soft',
    ways: [
      {id: 'count', steps: [get('home', 'tin'), talk('kiosk', s('f03-window', 'count'))], fx: [sf('F03', 'route', 'saving'), lean('kiosk')]},
      {id: 'old-one', steps: [talk('dad', s('f03-window', 'old-one')), go('kiosk')], fx: [sf('F03', 'route', 'heirloom'), {bond: 'dad', n: 1}]},
      {id: 'without', steps: [go('kiosk'), go('corner')], fx: [sf('F03', 'route', 'personal')]},
      {id: 'crates', needs: {has: ['story:done:six-short']}, steps: [get('kiosk', 'bag', 2), talk('kiosk', s('f03-window', 'crates'))], fx: [sf('F03', 'source', 'work'), lean('kiosk')], challenge: {kind: 'carry', knocks: 2}},
    ],
    turn: [{id: 'work', fx: [sf('F03', 'source', 'work'), {money: 6}, {bond: 'kiosk', n: 1}]}, {id: 'gift', fx: [sf('F03', 'source', 'gift'), {money: 6}, {bond: 'mate', n: 1}]}, {id: 'keep', fx: [sf('F03', 'source', 'kept'), {bond: 'mate', n: 1}]}],
    close: {who: 'mate', choices: [
      {id: 'show', fx: [sf('F03', 'shown', 'friend'), {money: -6}, {keep: 'window-shirt'}, {bond: 'mate', n: 2}]},
      {id: 'quiet', fx: [sf('F03', 'shown', 'quiet')]},
      {id: 'home', fx: [sf('F03', 'shown', 'home'), {bond: 'dad', n: 1}]}]},
    converge: talk('mate', s('f03-window', 'end')),
    aftermath: [{rep: 1}],
    acts: {[s('f03-window', 'count')]: 'coin-count'}},
  /* F04 — one more round: the day at the ground, lost on the grass */
  {id: 'f04-round', scenes: ['F04-S1', 'F04-S2', 'F04-S4', 'F04-S3'], age: 9, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'f03-window', mood: 'fast', verbs: ['four-journeys', 'find-my-people'], fail: 'soft', /* the whistle it turns on is one he has heard: the match is lived first */ template: 'kickoff-run', lived: {turn: 'whistle', end: 'home'},
    ways: [
      {id: 'go', steps: [talk('dad', s('f04-round', 'go')), go('ground')], fx: [sf('F04', 'plan', 'with-lead'), {bond: 'dad', n: 1}], challenge: {kind: 'play', skill: 'pace', at: 'ground', who: 'dad'}},
      {id: 'yard', steps: [go('pitch'), talk('mate', s('f04-round', 'yard')), go('ground')], fx: [sf('F04', 'plan', 'yard'), {bond: 'mate', n: 1}], challenge: {kind: 'timed', clock: {reason: 'kickoff', seconds: 120}}},
      {id: 'help', steps: [get('home', 'bag'), talk('kiosk', s('f04-round', 'help')), go('ground')], fx: [sf('F04', 'plan', 'home'), promise('kiosk-favour', 'made'), {bond: 'kiosk', n: 1}], challenge: {kind: 'timed', clock: {reason: 'gates', seconds: 130}}},
    ],
    turn: [{id: 'search', fx: [sf('F04', 'night', 'search'), {rep: 1}]}, {id: 'post', fx: [sf('F04', 'night', 'waited'), {bond: 'dad', n: 1}]}, {id: 'steward', fx: [sf('F04', 'night', 'steward')]}],
    close: {who: 'dad', choices: [
      {id: 'keep', fx: [sf('F04', 'kept', 'scrap'), {keep: 'the-scrap'}, lean('kiosk')]},
      {id: 'person', fx: [sf('F04', 'kept', 'memory'), {bond: 'dad', n: 2}]},
      {id: 'hear', fx: [sf('F04', 'kept', 'told-by'), {bond: 'dad', n: 1}]}]},
    converge: talk('dad', s('f04-round', 'end')),
    aftermath: [{bond: 'dad', n: 1}, promise('kiosk-favour', 'kept', ['promise:kiosk-favour', 'made'])]},
  /* F05 — the day after */
  {id: 'f05-after', scenes: ['F05-S1', 'F05-S2', 'F05-S3'], age: 10, giver: ['mate', 'mate'], place: 'school', day: 'any', after: 'f04-round', mood: 'slow', verbs: ['penalty-wall', 'who-was-there'], fail: 'soft',
    ways: [
      {id: 'exact', steps: [go('school'), talk('mate', s('f05-after', 'exact'))], fx: [sf('F05', 'told', 'exact')], challenge: {kind: 'timed', clock: {reason: 'bell', seconds: 90}}},
      {id: 'bigger', steps: [talk('mate', s('f05-after', 'bigger')), go('school')], fx: [sf('F05', 'told', 'bigger'), sf('F05', 'version', 'big')]},
      {id: 'topic', steps: [go('school'), talk('mate', s('f05-after', 'topic'))], fx: [sf('F05', 'told', 'subject')]},
    ],
    // the dilemma: the yard's best side, or the ones nobody picked (it costs him the captain's nod), or the whistle (nobody's friend)
    turn: [{id: 'win', fx: [sf('F05', 'game', 'win'), lean('yard'), {rep: 1}, {bond: 'mate', n: -1}]}, {id: 'outside', fx: [sf('F05', 'game', 'outsiders'), {bond: 'mate', n: 2}, {rep: -1}]}, {id: 'judge', fx: [sf('F05', 'game', 'judge'), {rep: 1}]}],
    close: {who: 'mate', choices: [
      {id: 'stand', fx: [sf('F05', 'after', 'stood')]},
      {id: 'laugh', fx: [sf('F05', 'after', 'joke'), {bond: 'mate', n: 2}]},
      {id: 'detail', fx: [sf('F05', 'after', 'secret'), {bond: 'mate', n: 3}]}]},
    converge: talk('mate', s('f05-after', 'end')),
    aftermath: [{keep: 'chalk-tally'}, {flag: 'script:F05:tale', v: 'tall', when: ['script:F05:version', 'big']}, {flag: 'script:F05:tale', v: 'true', when: ['script:F05:told', 'exact']}, {bond: 'mate', n: 1}],
    acts: {[s('f05-after', 'topic')]: 'penalty-wall'}},
  /* F06 — the first envelope */
  {id: 'f06-envelope', scenes: ['F06-S1', 'F06-S2', 'F06-S3'], age: 10, giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', after: 'f05-after', mood: 'slow', verbs: ['sticker-triangle'], fail: 'none',
    ways: [
      {id: 'buy', needs: {money: 3}, steps: [get('kiosk', 'sticker'), talk('mate', s('f06-envelope', 'buy'))], fx: [sf('F06', 'path', 'bought'), {money: -3}, lean('kiosk')]},
      {id: 'watch', steps: [go('kiosk'), talk('mate', s('f06-envelope', 'watch'))], fx: [sf('F06', 'path', 'watched'), {bond: 'mate', n: 2}]},
      {id: 'page', steps: [get('home', 'paper'), go('school')], fx: [sf('F06', 'path', 'page')]},
    ],
    turn: [{id: 'careful', fx: [sf('F06', 'open', 'careful')]}, {id: 'quick', fx: [sf('F06', 'open', 'quick'), {bond: 'mate', n: 1}]}, {id: 'later', fx: [sf('F06', 'open', 'sealed')]}],
    close: {who: 'mate', choices: [
      {id: 'fav', fx: [sf('F06', 'fav', 'chosen'), {keep: 'favourite-sticker'}, lean('kiosk')]},
      {id: 'double', fx: [sf('F06', 'fav', 'trade'), owner('double-sticker', 'mate'), {bond: 'mate', n: 2}]},
      {id: 'mess', fx: [sf('F06', 'fav', 'loose'), sf('F06', 'finish', 'none')]}]},
    converge: go('home'),
    aftermath: [{keep: 'first-page'}],
    acts: {[s('f06-envelope', 'buy')]: 'packet-open', [s('f06-envelope', 'watch')]: 'packet-open'}},
  /* F07 — at the one who has it */
  {id: 'f07-holder', scenes: ['F07-S1', 'F07-S2', 'F07-S3'], age: 11, giver: ['mate', 'mate'], place: 'school', day: 'any', after: 'f06-envelope', mood: 'slow', verbs: ['sticker-triangle', 'four-journeys'], fail: 'none',
    ways: [
      {id: 'go', steps: [go('corner')], fx: [sf('F07', 'gap', 'chase'), sf('F07', 'holder', 'met')]},
      {id: 'ask', steps: [talk('mate', s('f07-holder', 'ask')), go('corner')], fx: [sf('F07', 'gap', 'ask'), sf('F07', 'holder', 'known')]},
      {id: 'skip', steps: [go('home')], fx: [sf('F07', 'gap', 'left')]},
    ],
    turn: [{id: 'copy', fx: [sf('F07', 'offer', 'copy')]}, {id: 'dear', fx: [sf('F07', 'offer', 'dear'), {drop: 'favourite-sticker'}, owner('favourite-sticker', 'holder')]}, {id: 'help', fx: [sf('F07', 'offer', 'promise'), promise('mend-tyre', 'made')]}],
    close: {who: 'mate', choices: [
      {id: 'paste', fx: [sf('F07', 'deal', 'filled'), {bond: 'mate', n: 1}]},
      {id: 'empty', fx: [sf('F07', 'deal', 'empty'), sf('F07', 'gap', 'kept')]},
      {id: 'person', fx: [sf('F07', 'deal', 'friend-made'), lean('away')]}]},
    converge: go('home'),
    aftermath: [{keep: 'swap-square'}, promise('mend-tyre', 'kept', ['promise:mend-tyre', 'made'])]},
  /* F08 — the other side of the table */
  {id: 'f08-table', scenes: ['F08-S1', 'F08-S2', 'F08-S3'], age: 14, giver: ['mate', 'mate'], place: 'school', day: 'any', after: 'f07-holder', mood: 'slow', verbs: ['street-two'], fail: 'none',
    ways: [
      {id: 'sit', steps: [go('school'), talk('mate', s('f08-table', 'sit'))], fx: [sf('F08', 'seat', 'beside')]},
      {id: 'game', steps: [get('kiosk', 'sticker'), talk('mate', s('f08-table', 'game'))], fx: [sf('F08', 'seat', 'game')]},
      {id: 'group', steps: [talk('mate', s('f08-table', 'group')), go('school')], fx: [sf('F08', 'seat', 'group'), {bond: 'mate', n: 1}]},
    ],
    // the dilemma: laugh with your table and lose the new boy, or take the joke on yourself and pay for it at the table
    turn: [{id: 'join', fx: [sf('F08', 'joke', 'joined'), {bond: 'mate', n: 1}, {rep: -1}]}, {id: 'self', fx: [sf('F08', 'joke', 'self'), {rep: 1}, {bond: 'mate', n: -1}]}, {id: 'away', fx: [sf('F08', 'joke', 'left')]}],
    close: {who: 'mate', choices: [
      {id: 'swap', fx: [sf('F08', 'end', 'swapped'), {keep: 'their-badge'}]},
      {id: 'meet', fx: [sf('F08', 'end', 'meet'), promise('meet-again', 'made'), lean('away')]},
      {id: 'asis', fx: [sf('F08', 'end', 'asis')]}]},
    converge: talk('mate', s('f08-table', 'end')),
    aftermath: [{rep: 1}, {flag: 'script:F08:other-side', v: 'friend', when: ['script:F08:joke', 'self']}, {flag: 'script:F08:other-side', v: 'stranger', when: ['script:F08:joke', 'joined']}],
    acts: {[s('f08-table', 'game')]: 'packet-open'}},
  /* F09 — my place */
  {id: 'f09-place', scenes: ['F09-S1', 'F09-S2', 'F09-S3'], age: 16, giver: ['dad', 'dad'], place: 'ground', day: 'matchday', after: 'f08-table', mood: 'fast', verbs: ['terrace-echo'], fail: 'soft',
    ways: [
      {id: 'leader', steps: [talk('dad', s('f09-place', 'leader')), go('ground')], fx: [sf('F09', 'place', 'leader'), {bond: 'dad', n: 2}, lean('family')]},
      {id: 'crew', steps: [talk('mate', s('f09-place', 'crew')), go('ground')], fx: [sf('F09', 'place', 'crew'), {bond: 'mate', n: 2}, lean('crew')]},
      {id: 'split', steps: [talk('dad', s('f09-place', 'split')), talk('mate', s('f09-place', 'crew')), go('ground')], fx: [sf('F09', 'place', 'split')], challenge: {kind: 'promise', who: ['dad', 'mate'], seconds: [60, 120]}},
    ],
    turn: [{id: 'join', fx: [sf('F09', 'sound', 'joined'), lean('crew')]}, {id: 'own', fx: [sf('F09', 'sound', 'own'), lean('maker')]}, {id: 'listen', fx: [sf('F09', 'sound', 'listened'), lean('music')]}],
    close: {who: 'dad', choices: [
      {id: 'why', fx: [sf('F09', 'after', 'told'), {bond: 'dad', n: 1}]},
      {id: 'another', fx: [sf('F09', 'after', 'promised'), promise('an-evening', 'made'), {bond: 'dad', n: 2}]},
      {id: 'not-today', fx: [sf('F09', 'after', 'open')]}]},
    converge: talk('dad', s('f09-place', 'end')),
    aftermath: [{keep: 'my-place'}],
    acts: {[s('f09-place', 'crew')]: 'terrace-echo'}},
  /* F10 — nobody who knows the way: the first trip */
  {id: 'f10-way', scenes: ['F10-S1', 'F10-S2', 'F10-S3'], age: 18, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'f09-place', mood: 'fast', verbs: ['four-journeys', 'ticket-desk'], fail: 'soft',
    ways: [
      {id: 'keep-seat', steps: [talk('mate', s('f10-way', 'keep-seat')), go('corner')], fx: [sf('F10', 'seat', 'kept'), {bond: 'mate', n: 2}], challenge: {kind: 'promise', who: ['mate', 'kiosk'], seconds: [60, 110]}},
      {id: 'add', steps: [talk('kiosk', s('f10-way', 'add')), go('corner')], fx: [sf('F10', 'seat', 'added'), {bond: 'kiosk', n: 1}, lean('away')]},
      {id: 'stay', steps: [go('home'), talk('dad', s('f10-way', 'stay'))], fx: [sf('F10', 'seat', 'stayed'), promise('an-evening', 'kept', ['promise:an-evening', 'made'])]},
    ],
    turn: [{id: 'pay', fx: [sf('F10', 'cost', 'paid'), {money: -4}]}, {id: 'loan', fx: [sf('F10', 'cost', 'loan'), promise('pay-back', 'made'), {money: 3}]}, {id: 'change', fx: [sf('F10', 'cost', 'changed')]}],
    close: {who: 'kiosk', choices: [
      {id: 'buy', fx: [sf('F10', 'back', 'item'), {keep: 'road-thing'}, {money: -2}]},
      {id: 'return', fx: [sf('F10', 'back', 'returned'), {money: -2}, promise('pay-back', 'kept', ['promise:pay-back', 'made']), {bond: 'mate', n: 2}]},
      {id: 'story', fx: [sf('F10', 'back', 'story'), lean('music')]}]},
    converge: talk('kiosk', s('f10-way', 'end')),
    aftermath: [{rep: 1}]},
  /* F11 — the last one has already gone */
  {id: 'f11-last', scenes: ['F11-S1', 'F11-S2', 'F11-S3'], age: 19, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'f10-way', mood: 'slow', verbs: ['last-bus'], fail: 'soft',
    ways: [
      {id: 'call', steps: [go('corner'), talk('mate', s('f11-last', 'timetable'))], fx: [sf('F11', 'way', 'call'), {bond: 'dad', n: 1}]},
      {id: 'other-way', steps: [get('kiosk', 'coin', 2), go('corner')], fx: [sf('F11', 'way', 'paid'), lean('away')], challenge: {kind: 'carry', knocks: 2}},
      {id: 'wait', steps: [talk('mate', s('f11-last', 'wait')), go('corner')], fx: [sf('F11', 'way', 'waited'), {bond: 'mate', n: 2}]},
    ],
    turn: [{id: 'take', fx: [sf('F11', 'help', 'taken'), {bond: 'dad', n: 2}]}, {id: 'both', fx: [sf('F11', 'help', 'both'), {bond: 'mate', n: 2}, {bond: 'dad', n: 1}]}, {id: 'refuse', fx: [sf('F11', 'help', 'refused')]}],
    close: {who: 'mum', choices: [
      {id: 'full', fx: [sf('F11', 'morning', 'full')]},
      {id: 'funny', fx: [sf('F11', 'morning', 'funny'), lean('music')]},
      {id: 'sleep', fx: [sf('F11', 'morning', 'later')]}]},
    converge: go('home'),
    aftermath: [{keep: 'night-ticket'}],
    acts: {[s('f11-last', 'timetable')]: 'phone-call'}},
  /* F12 — the face on the wall */
  {id: 'f12-face', scenes: ['F12-S1', 'F12-S2', 'F12-S3'], age: 20, giver: ['mate', 'mate'], place: 'home', day: 'any', after: 'f11-last', mood: 'slow', verbs: ['one-exposure'], fail: 'none',
    ways: [
      {id: 'defend', steps: [talk('mate', s('f12-face', 'defend')), go('home')], fx: [sf('F12', 'stand', 'defended'), lean('crew')]},
      {id: 'ask', steps: [go('school'), talk('mate', s('f12-face', 'ask'))], fx: [sf('F12', 'stand', 'asked'), {bond: 'mate', n: 1}]},
      {id: 'quiet', steps: [go('home'), talk('dad', s('f12-face', 'quiet'))], fx: [sf('F12', 'stand', 'silent')]},
    ],
    // the surprise: the loose pin is Dad's (he put the poster up, years ago); whatever he does, Dad sees it
    turn: [{id: 'leave', fx: [sf('F12', 'item', 'wall'), {bond: 'dad', n: 1}]}, {id: 'fold', fx: [sf('F12', 'item', 'box'), {keep: 'the-poster'}, {bond: 'mate', n: -1}]}, {id: 'give', fx: [sf('F12', 'item', 'given'), owner('the-poster', 'mate'), {bond: 'mate', n: 2}, {bond: 'dad', n: -1}]}],
    close: {who: 'mate', choices: [
      {id: 'tell', fx: [sf('F12', 'said', 'told'), {bond: 'mate', n: 1}]},
      {id: 'show', fx: [sf('F12', 'said', 'shown'), {bond: 'mate', n: 2}]},
      {id: 'mine', fx: [sf('F12', 'said', 'kept')]}]},
    converge: talk('mate', s('f12-face', 'end')),
    aftermath: [sf('F12', 'done'), {flag: 'script:F12:dad-saw', v: 'kept', when: ['script:F12:item', 'wall']}, {flag: 'script:F12:dad-saw', v: 'given', when: ['script:F12:item', 'given']}, {bond: 'mate', n: 1}],
    acts: {[s('f12-face', 'quiet')]: 'drawer-pull'}},
]
