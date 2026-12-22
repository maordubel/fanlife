/**
 * LIFE · the hood — F13–F32 and LAST, the screenplay's shared chapters from the first wage to the last away day with Dad
 * (round 3, group chapters2). Built exactly as OPEN–F12 (`chapters.ts`): the first scene's choices are the ways, the
 * middle scene is the complication, the third is the last word, and what each choice changes follows the screenplay's
 * persistent effects, in our own flags (`script:<scene>:<what>`). The words are ours (`words-late.ts`).
 *
 * Staging with the street as it is: the hood has four bodies (Dad, the mate, the kiosk, the neighbour) and six places.
 * A role with no body of its own (the partner, the boss, an older hand, a child, Mum) is heard in narration or met at a
 * place; the art pass gives them bodies (the checklist's People column). The life ends at sixty, so F31, F32 and LAST are
 * lived at sixty (the screenplay authors F32 at sixty-two). Dad lives to the last away day and is in the street all life
 * (owner, 7.12.2026, rule life-dad-lives).
 */
import type {Chapter} from './types'
import {get, go, lean, owner, promise, sf, talk} from './types'

const s = (id: string, k: string) => `story.s.${id}.${k}`

export const CHAPTERS_LATE: readonly Chapter[] = [
  /* F13 — the first money that is yours */
  {id: 'f13-wage', scenes: ['F13-S1', 'F13-S2', 'F13-S3'], age: 21, giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', after: 'f12-face', mood: 'fast', verbs: ['late-shift', 'kit-detective'], fail: 'soft',
    ways: [
      {id: 'full', steps: [get('kiosk', 'bag', 2), talk('kiosk', s('f13-wage', 'full'))], fx: [sf('F13', 'shift', 'full'), {money: 5}, {bond: 'mate', n: 1}], challenge: {kind: 'carry', knocks: 2}},
      {id: 'swap', steps: [talk('mate', s('f13-wage', 'swap')), talk('kiosk', s('f13-wage', 'count'))], fx: [sf('F13', 'shift', 'short'), {money: 3}, promise('last-hour', 'made')]},
      {id: 'refuse', steps: [go('kiosk'), go('corner')], fx: [sf('F13', 'shift', 'no'), sf('F13', 'business', 'whatif'), lean('kiosk')]},
    ],
    turn: [{id: 'help', fx: [sf('F13', 'favour', 'helped'), {bond: 'mate', n: 2}, promise('last-hour', 'kept', ['promise:last-hour', 'made'])]}, {id: 'limit', fx: [sf('F13', 'favour', 'limit'), {bond: 'mate', n: 1}]}, {id: 'no', fx: [sf('F13', 'favour', 'no'), promise('last-hour', 'broken', ['promise:last-hour', 'made'])]}],
    close: {who: 'mate', choices: [
      {id: 'buy', fx: [sf('F13', 'spend', 'collection'), {money: -3}, {keep: 'first-wage-thing'}]},
      {id: 'save', fx: [sf('F13', 'spend', 'saved'), sf('F13', 'goal', 'trip'), lean('away')]},
      {id: 'debt', fx: [sf('F13', 'spend', 'debt'), {money: -3}, {bond: 'mate', n: 2}, promise('pay-back', 'kept', ['promise:pay-back', 'made'])]}]},
    converge: go('home'), aftermath: [sf('F13', 'paid')],
    acts: {[s('f13-wage', 'count')]: 'coin-count'}},
  /* F14 — a home that is not the terrace */
  {id: 'f14-evening', scenes: ['F14-S1', 'F14-S2', 'F14-S3'], age: 24, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'f13-wage', mood: 'slow', verbs: ['four-journeys', 'who-was-there'], fail: 'none',
    ways: [
      {id: 'go', steps: [go('corner'), talk('mate', s('f14-evening', 'go'))], fx: [sf('F14', 'evening', 'went'), {bond: 'partner', n: 2}]},
      {id: 'swap', steps: [talk('mate', s('f14-evening', 'swap')), go('school')], fx: [sf('F14', 'evening', 'offered'), {bond: 'partner', n: 1}]},
      {id: 'stay', steps: [go('pitch'), talk('mate', s('f14-evening', 'stay'))], fx: [sf('F14', 'evening', 'stayed'), {bond: 'mate', n: 2}]},
    ],
    turn: [{id: 'try', fx: [sf('F14', 'plan', 'tried'), {bond: 'partner', n: 2}]}, {id: 'honest', fx: [sf('F14', 'plan', 'honest'), {bond: 'partner', n: 1}]}, {id: 'share', fx: [sf('F14', 'plan', 'shared'), {bond: 'partner', n: 2}]}],
    close: {who: 'mate', choices: [
      {id: 'deeper', fx: [sf('F14', 'tie', 'deeper'), {keep: 'evening-note'}, {bond: 'partner', n: 3}]},
      {id: 'friend', fx: [sf('F14', 'tie', 'friend'), {bond: 'partner', n: 2}]},
      {id: 'open', fx: [sf('F14', 'tie', 'open')]}]},
    converge: go('home'), aftermath: [sf('F14', 'met')]},
  /* F15 — someone is counting on you */
  {id: 'f15-trusted', scenes: ['F15-S1', 'F15-S2', 'F15-S3'], age: 25, giver: ['elder', 'kiosk'], place: 'kiosk', day: 'any', after: 'f14-evening', mood: 'slow', verbs: ['four-sightlines', 'banner-crew'], fail: 'none',
    ways: [
      {id: 'small', steps: [talk('kiosk', s('f15-trusted', 'small')), go('school')], fx: [sf('F15', 'ask', 'small'), {bond: 'kiosk', n: 2}]},
      {id: 'narrow', steps: [talk('kiosk', s('f15-trusted', 'narrow')), go('kiosk')], fx: [sf('F15', 'ask', 'narrow'), {bond: 'kiosk', n: 1}]},
      {id: 'later', steps: [go('pitch'), talk('mate', s('f15-trusted', 'later'))], fx: [sf('F15', 'ask', 'later'), {bond: 'mate', n: 1}]},
    ],
    turn: [{id: 'own', fx: [sf('F15', 'way', 'own'), sf('F15', 'made'), lean('maker')]}, {id: 'partner', fx: [sf('F15', 'way', 'partner'), sf('F15', 'made'), {bond: 'mate', n: 2}]}, {id: 'hand-back', fx: [sf('F15', 'way', 'handed')]}],
    close: {who: 'elder', choices: [
      {id: 'commit', fx: [sf('F15', 'next', 'defined'), promise('next-step', 'made'), {bond: 'kiosk', n: 2}]},
      {id: 'now-then', fx: [sf('F15', 'next', 'sometimes'), {bond: 'kiosk', n: 1}]},
      {id: 'fan', fx: [sf('F15', 'next', 'fan')]}]},
    converge: talk('kiosk', s('f15-trusted', 'end')), aftermath: [{keep: 'thing-you-made', ifFlag: ['script:F15:made', true]}]},
  /* F16 — the world is bigger */
  {id: 'f16-bigger', scenes: ['F16-S1', 'F16-S2', 'F16-S3'], age: 27, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'f15-trusted', mood: 'slow', verbs: ['ticket-desk', 'four-journeys'], fail: 'none',
    ways: [
      {id: 'trip', needs: {money: 3}, steps: [talk('mate', s('f16-bigger', 'board')), go('corner')], fx: [sf('F16', 'plan', 'trip'), {money: -3}, {bond: 'mate', n: 2}]},
      {id: 'home', steps: [go('school'), talk('neighbour', s('f16-bigger', 'home'))], fx: [sf('F16', 'plan', 'home'), {bond: 'neighbour', n: 2}]},
      {id: 'mine', steps: [go('home'), talk('mate', s('f16-bigger', 'mine'))], fx: [sf('F16', 'plan', 'mine')]},
    ],
    turn: [{id: 'show', fx: [sf('F16', 'meet', 'showed')]}, {id: 'ask', fx: [sf('F16', 'meet', 'asked'), lean('away')]}, {id: 'group', fx: [sf('F16', 'meet', 'group'), {bond: 'mate', n: 1}]}],
    close: {who: 'mate', choices: [
      {id: 'back', fx: [sf('F16', 'end', 'returned'), {keep: 'thing-from-there'}, {bond: 'mate', n: 2}]},
      {id: 'change', fx: [sf('F16', 'end', 'changed'), {money: -2}]},
      {id: 'stay', fx: [sf('F16', 'end', 'abroad'), {flag: 'story:route:far'}, lean('away')]}]},
    converge: go('corner'), aftermath: [sf('F16', 'went-out')],
    acts: {[s('f16-bigger', 'board')]: 'last-bus'}},
  /* F17 — almost */
  {id: 'f17-almost', scenes: ['F17-S1', 'F17-S4', 'F17-S2', 'F17-S3'], age: 28, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'f16-bigger', mood: 'fast', verbs: ['four-journeys', 'four-sightlines', 'fanzine-deadline'], fail: 'soft',
    ways: [
      {id: 'swept', steps: [talk('mate', s('f17-almost', 'swept')), go('ground')], fx: [sf('F17', 'wait', 'swept'), promise('the-party', 'made'), {bond: 'mate', n: 2}]},
      {id: 'small', steps: [go('home'), talk('kiosk', s('f17-almost', 'small')), go('ground')], fx: [sf('F17', 'wait', 'small'), {bond: 'kiosk', n: 1}], challenge: {kind: 'promise', who: ['kiosk', 'mate'], seconds: [60, 120]}},
      {id: 'life', steps: [go('home'), go('ground')], fx: [sf('F17', 'wait', 'life')]},
    ],
    turn: [{id: 'see', fx: [sf('F17', 'know', 'seen')]}, {id: 'check', fx: [sf('F17', 'know', 'checked')]}, {id: 'beside', fx: [sf('F17', 'know', 'beside'), {bond: 'mate', n: 2}]}],
    close: {who: 'mate', choices: [
      {id: 'stay', fx: [sf('F17', 'after', 'stayed'), {bond: 'mate', n: 3}, promise('the-party', 'kept', ['promise:the-party', 'made'])]},
      {id: 'alone', fx: [sf('F17', 'after', 'alone')]},
      {id: 'write', fx: [sf('F17', 'after', 'wrote'), {keep: 'what-you-wrote'}, lean('music')]}]},
    converge: talk('mate', s('f17-almost', 'end')), aftermath: [sf('F17', 'lived')],
    acts: {[s('f17-almost', 'swept')]: 'find-my-people'}},
  /* F18 — the diary on the table */
  {id: 'f18-diary', scenes: ['F18-S1', 'F18-S2', 'F18-S3'], age: 30, giver: ['mate', 'mate'], place: 'home', day: 'any', after: 'f17-almost', mood: 'slow', verbs: ['who-was-there', 'one-exposure'], fail: 'none',
    ways: [
      {id: 'keep', steps: [go('home'), talk('mate', s('f18-diary', 'keep'))], fx: [sf('F18', 'dates', 'personal'), {bond: 'partner', n: 2}, promise('the-evening', 'made')]},
      {id: 'move', steps: [go('home'), talk('mate', s('f18-diary', 'move'))], fx: [sf('F18', 'dates', 'split'), {bond: 'partner', n: 1}]},
      {id: 'game', steps: [talk('mate', s('f18-diary', 'game')), go('home')], fx: [sf('F18', 'dates', 'game')]},
    ],
    // the dilemma: a plan costs Saturdays (the mate feels it); another life costs the partner's trust; leaving it open costs nothing yet
    turn: [{id: 'build', fx: [sf('F18', 'home', 'planned'), {bond: 'partner', n: 2}, {bond: 'mate', n: -1}]}, {id: 'other', fx: [sf('F18', 'home', 'other'), {bond: 'partner', n: -1}, lean('away')]}, {id: 'open', fx: [sf('F18', 'home', 'open')]}],
    close: {who: 'mate', choices: [
      {id: 'there', fx: [sf('F18', 'night', 'there'), promise('the-evening', 'kept', ['promise:the-evening', 'made']), {bond: 'partner', n: 2}, sf('F18', 'square', 'kept')]},
      {id: 'ask-again', fx: [sf('F18', 'night', 'asked')]},
      {id: 'missed', fx: [sf('F18', 'night', 'missed'), promise('the-evening', 'broken', ['promise:the-evening', 'made']), sf('F18', 'square', 'crossed')]}]},
    converge: talk('mate', s('f18-diary', 'end')), aftermath: [{keep: 'the-diary'}, {bond: 'partner', n: 1}, {flag: 'script:F18:plan', v: 'shared', when: ['script:F18:home', 'planned']}],
    acts: {[s('f18-diary', 'keep')]: 'drawer-pull'}},
  /* F19 — another season on the shelf */
  {id: 'f19-shelf', scenes: ['F19-S1', 'F19-S2', 'F19-S3'], age: 32, giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', after: 'f18-diary', mood: 'slow', verbs: ['sticker-triangle', 'kit-detective'], fail: 'none',
    ways: [
      {id: 'ask', steps: [talk('kiosk', s('f19-shelf', 'ask'))], fx: [sf('F19', 'piece', 'asked'), {bond: 'kiosk', n: 2}]},
      {id: 'buy', needs: {money: 4}, steps: [talk('kiosk', s('f19-shelf', 'ask')), get('kiosk', 'money')], fx: [sf('F19', 'piece', 'bought'), {money: -4}, {keep: 'shelf-piece'}]},
      {id: 'enough', steps: [go('kiosk'), go('home')], fx: [sf('F19', 'piece', 'enough'), {bond: 'kiosk', n: 1}]},
    ],
    turn: [{id: 'tell', fx: [sf('F19', 'copy', 'told'), {bond: 'kiosk', n: 2}]}, {id: 'swap', fx: [sf('F19', 'copy', 'swap'), owner('shelf-double', 'kiosk')]}, {id: 'keep', fx: [sf('F19', 'copy', 'kept')]}],
    close: {who: 'mate', choices: [
      {id: 'seasons', fx: [sf('F19', 'shelf', 'seasons')]},
      {id: 'people', fx: [sf('F19', 'shelf', 'people'), {bond: 'mate', n: 1}]},
      {id: 'one-out', fx: [sf('F19', 'shelf', 'one'), sf('F19', 'carry', 'chosen')]}]},
    converge: go('home'), aftermath: [sf('F19', 'sorted')],
    acts: {[s('f19-shelf', 'ask')]: 'spot-the-shirt'}},
  /* F20 — someone is missing from the picture */
  {id: 'f20-picture', scenes: ['F20-S1', 'F20-S2', 'F20-S3'], age: 34, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'f19-shelf', mood: 'slow', verbs: ['one-exposure'], fail: 'none',
    ways: [
      {id: 'pose', steps: [go('corner'), talk('mate', s('f20-picture', 'pose'))], fx: [sf('F20', 'photo', 'taken'), {bond: 'mate', n: 1}]},
      {id: 'wait', steps: [talk('mate', s('f20-picture', 'wait')), go('corner')], fx: [sf('F20', 'photo', 'waited')]},
      {id: 'skip', steps: [go('corner'), go('home')], fx: [sf('F20', 'photo', 'skipped')]},
    ],
    turn: [{id: 'self', fx: [sf('F20', 'camera', 'self')]}, {id: 'ask', fx: [sf('F20', 'camera', 'asked'), {bond: 'neighbour', n: 1}]}, {id: 'two', fx: [sf('F20', 'camera', 'two')]}],
    close: {who: 'mate', choices: [
      {id: 'send', fx: [sf('F20', 'sent', 'sent'), sf('F20', 'missing', 'told'), {bond: 'mate', n: 2}]},
      {id: 'later', fx: [sf('F20', 'sent', 'held'), promise('show-the-picture', 'made')]},
      {id: 'private', fx: [sf('F20', 'sent', 'private')]}]},
    converge: go('home'), aftermath: [{keep: 'the-picture', ifFlag: ['script:F20:photo', 'taken']}, sf('F20', 'done')]},
  /* F21 — it used to be here */
  {id: 'f21-place', scenes: ['F21-S1', 'F21-S2', 'F21-S3'], age: 36, giver: ['elder', 'kiosk'], place: 'corner', day: 'any', after: 'f20-picture', mood: 'slow', verbs: ['four-journeys'], fail: 'none',
    ways: [
      {id: 'listen', steps: [talk('kiosk', s('f21-place', 'listen')), go('corner')], fx: [sf('F21', 'stop', 'memory'), {bond: 'kiosk', n: 2}]},
      {id: 'follow', steps: [go('school'), talk('mate', s('f21-place', 'follow'))], fx: [sf('F21', 'stop', 'new'), {bond: 'child', n: 1}]},
      {id: 'both', steps: [talk('kiosk', s('f21-place', 'listen')), go('school'), go('corner')], fx: [sf('F21', 'stop', 'both')]},
    ],
    // the surprise: the green bench is in the council yard, waiting to be scrapped; search for it, show what you carry, or start over
    turn: [{id: 'search', fx: [sf('F21', 'mark', 'searched'), {bond: 'mate', n: 1}, {bond: 'child', n: -1}]}, {id: 'show', fx: [sf('F21', 'mark', 'shown'), sf('F21', 'held', 'kept'), {bond: 'child', n: 1}]}, {id: 'ritual', fx: [sf('F21', 'mark', 'ritual'), lean('maker'), {bond: 'kiosk', n: -1}]}],
    close: {who: 'mate', choices: [
      {id: 'accept', fx: [sf('F21', 'place', 'new'), {bond: 'child', n: 1}]},
      {id: 'old', fx: [sf('F21', 'place', 'both')]},
      {id: 'unsure', fx: [sf('F21', 'place', 'open')]}]},
    converge: talk('kiosk', s('f21-place', 'end')), aftermath: [{keep: 'map-with-a-mark'}, {flag: 'script:F21:bench', v: 'found', when: ['script:F21:mark', 'searched']}, {bond: 'child', n: 1}],
    acts: {[s('f21-place', 'follow')]: 'last-bus'}},
  /* F22 — what is left now */
  {id: 'f22-left', scenes: ['F22-S1', 'F22-S2', 'F22-S3'], age: 38, giver: ['mate', 'mate'], place: 'home', day: 'any', after: 'f21-place', mood: 'slow', verbs: ['who-was-there'], fail: 'none',
    ways: [
      {id: 'group', steps: [go('corner'), talk('mate', s('f22-left', 'group'))], fx: [sf('F22', 'night', 'group'), {bond: 'mate', n: 2}]},
      {id: 'home', steps: [go('home'), talk('neighbour', s('f22-left', 'home'))], fx: [sf('F22', 'night', 'home'), {bond: 'neighbour', n: 2}]},
      {id: 'off', steps: [go('home'), talk('neighbour', s('f22-left', 'off'))], fx: [sf('F22', 'night', 'off')]},
    ],
    // the dilemma: the sheet he is asked to sign names him in public; doing it costs the evening at home
    turn: [{id: 'do', fx: [sf('F22', 'small', 'did'), {bond: 'kiosk', n: 2}, {rep: 1}, {bond: 'mum', n: -1}]}, {id: 'stay', fx: [sf('F22', 'small', 'stayed'), {bond: 'kiosk', n: 1}]}, {id: 'no', fx: [sf('F22', 'small', 'declined'), {bond: 'kiosk', n: -1}, {bond: 'mum', n: 1}]}],
    close: {who: 'mum', choices: [
      {id: 'same', fx: [sf('F22', 'room', 'same'), {bond: 'mum', n: 2}]},
      {id: 'less', fx: [sf('F22', 'room', 'less'), {bond: 'mum', n: 1}]},
      {id: 'pause', fx: [sf('F22', 'room', 'pause'), {flag: 'script:route:distance'}]}]},
    converge: talk('neighbour', s('f22-left', 'end')), aftermath: [{keep: 'the-list'}, {flag: 'script:F22:name', v: 'signed', when: ['script:F22:small', 'did']}, {bond: 'neighbour', n: 1}],
    acts: {[s('f22-left', 'off')]: 'radio-dial'}},
  /* F23 — the place that was not kept */
  {id: 'f23-not-kept', scenes: ['F23-S1', 'F23-S2', 'F23-S3'], age: 40, giver: ['mate', 'mate'], place: 'corner', day: 'any', after: 'f22-left', mood: 'slow', verbs: ['find-my-people', 'shirt-rescue'], fail: 'none',
    ways: [
      {id: 'call', steps: [go('corner'), talk('mate', s('f23-not-kept', 'call'))], fx: [sf('F23', 'absent', 'reached')]},
      {id: 'here', steps: [talk('mate', s('f23-not-kept', 'here')), go('corner')], fx: [sf('F23', 'absent', 'company'), {bond: 'mate', n: 2}]},
      {id: 'alone', steps: [go('corner'), talk('kiosk', s('f23-not-kept', 'alone'))], fx: [sf('F23', 'absent', 'alone')]},
    ],
    // the dilemma: a child in his place is a kindness to the child and a small loss to the man who is not here
    turn: [{id: 'tell', fx: [sf('F23', 'place', 'told'), {bond: 'child', n: 2}]}, {id: 'invite', fx: [sf('F23', 'place', 'invited'), {bond: 'child', n: 3}, {bond: 'mate', n: -1}]}, {id: 'elsewhere', fx: [sf('F23', 'place', 'elsewhere'), {bond: 'child', n: 1}, {bond: 'mate', n: 1}]}],
    close: {who: 'mum', choices: [
      {id: 'leave', fx: [sf('F23', 'thing', 'left'), sf('F23', 'kept', 'in-place')]},
      {id: 'move', fx: [sf('F23', 'thing', 'moved'), sf('F23', 'kept', 'near'), {bond: 'mum', n: 1}]},
      {id: 'return', fx: [sf('F23', 'thing', 'offered'), promise('give-it-back', 'made'), {bond: 'mum', n: 2}]}]},
    converge: talk('mate', s('f23-not-kept', 'end')), aftermath: [sf('F23', 'done'), {flag: 'script:F23:his-place', v: 'held', when: ['script:F23:place', 'elsewhere']}, {flag: 'script:F23:his-place', v: 'passed-on', when: ['script:F23:place', 'invited']}, {bond: 'child', n: 1}],
    acts: {[s('f23-not-kept', 'alone')]: 'find-my-people'}},
  /* F24 — the years that were elsewhere */
  {id: 'f24-elsewhere', scenes: ['F24-S1', 'F24-S2', 'F24-S3'], age: 42, giver: ['mate', 'mate'], place: 'home', day: 'any', after: 'f23-not-kept', mood: 'slow', verbs: ['four-journeys', 'ticket-desk'], fail: 'none',
    ways: [
      {id: 'project', steps: [get('kiosk', 'paper'), go('home')], fx: [sf('F24', 'day', 'project'), sf('F24', 'made', 'begun'), lean('maker')]},
      {id: 'meet', steps: [go('school'), talk('neighbour', s('f24-elsewhere', 'meet'))], fx: [sf('F24', 'day', 'meeting'), {bond: 'neighbour', n: 1}]},
      {id: 'rest', steps: [go('home')], fx: [sf('F24', 'day', 'rest')]},
    ],
    turn: [{id: 'now', fx: [sf('F24', 'call', 'now'), {bond: 'mate', n: 2}]}, {id: 'later', fx: [sf('F24', 'call', 'later'), promise('call-back', 'made')]}, {id: 'own', fx: [sf('F24', 'call', 'own')]}],
    close: {who: 'mate', choices: [
      {id: 'old', fx: [sf('F24', 'told', 'old'), promise('call-back', 'kept', ['promise:call-back', 'made'])]},
      {id: 'new', fx: [sf('F24', 'told', 'new'), {bond: 'child', n: 1}]},
      {id: 'unfinished', fx: [sf('F24', 'told', 'open')]}]},
    converge: talk('mate', s('f24-elsewhere', 'end')), aftermath: [{keep: 'from-the-other-years'}]},
  /* F25 — an ordinary Saturday */
  {id: 'f25-ordinary', scenes: ['F25-S1', 'F25-S2', 'F25-S3'], age: 44, giver: ['mate', 'mate'], place: 'pitch', day: 'any', after: 'f24-elsewhere', mood: 'fast', verbs: ['who-was-there', 'penalty-wall'], fail: 'none',
    ways: [
      {id: 'join', steps: [go('pitch'), talk('mate', s('f25-ordinary', 'join'))], fx: [sf('F25', 'hour', 'joined'), {bond: 'mate', n: 2}]},
      {id: 'game', steps: [go('pitch'), talk('mate', s('f25-ordinary', 'game'))], fx: [sf('F25', 'hour', 'game'), {bond: 'mate', n: 1}]},
      {id: 'elsewhere', steps: [talk('mate', s('f25-ordinary', 'join')), go('kiosk')], fx: [sf('F25', 'hour', 'elsewhere')]},
    ],
    turn: [{id: 'insist', fx: [sf('F25', 'quarrel', 'insisted'), {bond: 'mate', n: 1}]}, {id: 'agree', fx: [sf('F25', 'quarrel', 'agreed')]}, {id: 'check', fx: [sf('F25', 'quarrel', 'checked'), sf('F25', 'opened', 'box')]}],
    close: {who: 'mate', choices: [
      {id: 'stay', fx: [sf('F25', 'end', 'stayed'), {bond: 'mate', n: 2}]},
      {id: 'go', fx: [sf('F25', 'end', 'left')]},
      {id: 'again', fx: [sf('F25', 'end', 'again'), promise('another-saturday', 'made'), {keep: 'the-napkin'}]}]},
    converge: go('kiosk'), aftermath: [sf('F25', 'done')],
    acts: {[s('f25-ordinary', 'game')]: 'penalty-wall'}},
  /* F26 — you can come for one evening */
  {id: 'f26-one-evening', scenes: ['F26-S1', 'F26-S2', 'F26-S3'], age: 46, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'f25-ordinary', mood: 'slow', verbs: ['find-my-people', 'banner-crew'], fail: 'none',
    ways: [
      {id: 'come', steps: [talk('mate', s('f26-one-evening', 'come')), go('ground')], fx: [sf('F26', 'answer', 'come'), {bond: 'mate', n: 2}, promise('another-saturday', 'kept', ['promise:another-saturday', 'made'])]},
      {id: 'after', steps: [go('ground'), talk('kiosk', s('f26-one-evening', 'after'))], fx: [sf('F26', 'answer', 'after'), {bond: 'mate', n: 1}]},
      {id: 'not', steps: [go('home'), talk('neighbour', s('f26-one-evening', 'not'))], fx: [sf('F26', 'answer', 'declined')]},
    ],
    // the surprise: the one doing his old job is the boy he once tied a scarf for; help him, step back, or ask for it back
    turn: [{id: 'crowd', fx: [sf('F26', 'place', 'crowd'), {bond: 'mate', n: -1}]}, {id: 'help', fx: [sf('F26', 'place', 'helped'), {bond: 'mate', n: 1}, lean('maker')]}, {id: 'back', fx: [sf('F26', 'place', 'reclaim'), sf('F26', 'process', 'new'), {rep: 1}, {bond: 'mate', n: -1}]}],
    close: {who: 'mate', choices: [
      {id: 'again', fx: [sf('F26', 'after', 'again'), promise('another-evening', 'made'), {bond: 'mate', n: 2}]},
      {id: 'once', fx: [sf('F26', 'after', 'once')]},
      {id: 'hard', fx: [sf('F26', 'after', 'hard'), {bond: 'mate', n: 1}]}]},
    converge: talk('mate', s('f26-one-evening', 'end')), aftermath: [{keep: 'one-evening-card'}, {flag: 'script:F26:job', v: 'handed-on', when: ['script:F26:place', 'helped']}, {flag: 'script:F26:job', v: 'taken-back', when: ['script:F26:place', 'reclaim']}, {bond: 'mate', n: 1}],
    acts: {[s('f26-one-evening', 'come')]: 'banner-crew', [s('f26-one-evening', 'after')]: 'coin-count'}},
  /* F27 — who is waiting for whom */
  {id: 'f27-favour', scenes: ['F27-S1', 'F27-S2', 'F27-S3'], age: 48, giver: ['elder', 'kiosk'], place: 'kiosk', day: 'any', after: 'f26-one-evening', mood: 'fast', verbs: ['four-journeys'], fail: 'soft',
    ways: [
      {id: 'him', steps: [get('kiosk', 'bag', 2), talk('kiosk', s('f27-favour', 'him'))], fx: [sf('F27', 'favour', 'returned'), {bond: 'kiosk', n: 2}], challenge: {kind: 'carry', knocks: 2}},
      {id: 'pass', steps: [talk('mate', s('f27-favour', 'pass')), talk('kiosk', s('f27-favour', 'him'))], fx: [sf('F27', 'favour', 'passed'), {bond: 'kiosk', n: 1}, {bond: 'mate', n: 1}]},
      {id: 'later', steps: [go('kiosk'), go('home')], fx: [sf('F27', 'favour', 'later'), promise('the-favour', 'made')]},
    ],
    turn: [{id: 'fit', fx: [sf('F27', 'plan', 'adjusted'), {money: -3}]}, {id: 'share', fx: [sf('F27', 'plan', 'shared'), {bond: 'mate', n: 2}]}, {id: 'small', fx: [sf('F27', 'plan', 'smaller')]}],
    close: {who: 'elder', choices: [
      {id: 'terms', fx: [sf('F27', 'close', 'terms'), promise('the-favour', 'kept', ['promise:the-favour', 'made'])]},
      {id: 'give', fx: [sf('F27', 'close', 'object'), owner('favour-note', 'kiosk'), {bond: 'kiosk', n: 2}]},
      {id: 'story', fx: [sf('F27', 'close', 'story')]}]},
    converge: talk('kiosk', s('f27-favour', 'end')), aftermath: [{keep: 'favour-note'}]},
  /* F28 — someone else's first time */
  {id: 'f28-their-first', scenes: ['F28-S1', 'F28-S2', 'F28-S3'], age: 50, giver: ['neighbour', 'neighbour'], place: 'home', day: 'matchday', after: 'f27-favour', mood: 'slow', verbs: ['four-sightlines', 'find-my-people'], fail: 'none',
    ways: [
      {id: 'lend', steps: [get('home', 'scarf'), talk('neighbour', s('f28-their-first', 'lend')), go('ground')], fx: [sf('F28', 'bring', 'lent'), {bond: 'child', n: 2}, owner('lent-scarf', 'child')]},
      {id: 'give', steps: [get('kiosk', 'sticker'), go('ground')], fx: [sf('F28', 'bring', 'gave'), {bond: 'child', n: 3}, {money: -1}]},
      {id: 'nothing', steps: [talk('neighbour', s('f28-their-first', 'nothing')), go('ground')], fx: [sf('F28', 'bring', 'nothing'), {bond: 'child', n: 2}]},
    ],
    turn: [{id: 'go', fx: [sf('F28', 'moment', 'went'), {bond: 'child', n: 2}]}, {id: 'time', fx: [sf('F28', 'moment', 'asked'), {bond: 'child', n: 1}]}, {id: 'safe', fx: [sf('F28', 'moment', 'planned')]}],
    close: {who: 'neighbour', choices: [
      {id: 'hear', fx: [sf('F28', 'memory', 'heard'), {bond: 'child', n: 2}]},
      {id: 'mine', fx: [sf('F28', 'memory', 'shared'), {bond: 'child', n: 1}]},
      {id: 'again', fx: [sf('F28', 'memory', 'asked'), promise('bring-him-again', 'made')]}]},
    converge: go('corner'), aftermath: [sf('F28', 'took-someone')],
    acts: {[s('f28-their-first', 'lend')]: 'find-my-people', [s('f28-their-first', 'nothing')]: 'find-my-people'}},
  /* F29 — the page left open */
  {id: 'f29-open-page', scenes: ['F29-S1', 'F29-S2', 'F29-S3'], age: 54, giver: ['mate', 'mate'], place: 'home', day: 'any', after: 'f28-their-first', mood: 'slow', verbs: ['kit-detective', 'shirt-rescue', 'who-was-there'], fail: 'none',
    ways: [
      {id: 'loved', steps: [go('home'), talk('mate', s('f29-open-page', 'box'))], fx: [sf('F29', 'start', 'loved'), {bond: 'mate', n: 2}]},
      {id: 'gap', steps: [talk('mate', s('f29-open-page', 'box')), go('home')], fx: [sf('F29', 'start', 'gap'), {bond: 'mate', n: 1}]},
      {id: 'close', steps: [go('home'), go('kiosk')], fx: [sf('F29', 'start', 'closed')]},
    ],
    turn: [{id: 'who', fx: [sf('F29', 'told', 'giver'), {bond: 'mate', n: 1}]}, {id: 'paid', fx: [sf('F29', 'told', 'cost')]}, {id: 'forget', fx: [sf('F29', 'told', 'unsure')]}],
    close: {who: 'mate', choices: [
      {id: 'keep', fx: [sf('F29', 'fate', 'kept')]},
      {id: 'pass', fx: [sf('F29', 'fate', 'passed'), owner('page-piece', 'mate'), {bond: 'mate', n: 2}]},
      {id: 'carry', fx: [sf('F29', 'fate', 'carry'), {bond: 'mate', n: 1}]}]},
    converge: go('home'), aftermath: [{keep: 'the-open-page'}],
    acts: {[s('f29-open-page', 'box')]: 'shirt-rescue'}},
  /* F30 — who holds the tickets */
  {id: 'f30-tickets', scenes: ['F30-S1', 'F30-S2', 'F30-S3'], age: 58, giver: ['mate', 'mate'], place: 'home', day: 'any', after: 'f29-open-page', mood: 'slow', verbs: ['banner-crew', 'four-journeys', 'kit-detective'], fail: 'none',
    ways: [
      {id: 'invite', steps: [talk('mate', s('f30-tickets', 'invite')), go('home')], fx: [sf('F30', 'plan', 'invite'), {bond: 'mate', n: 2}]},
      {id: 'home', steps: [go('home'), talk('mate', s('f30-tickets', 'home'))], fx: [sf('F30', 'plan', 'home'), {money: 2}]},
      {id: 'self', steps: [go('kiosk'), talk('kiosk', s('f30-tickets', 'self'))], fx: [sf('F30', 'plan', 'self')]},
    ],
    // the dilemma: the direct way is cheap and hard on the slowest; the easy way costs; letting the child lead risks getting lost
    turn: [{id: 'direct', fx: [sf('F30', 'way', 'direct'), {bond: 'dad', n: -1}]}, {id: 'easy', fx: [sf('F30', 'way', 'easy'), {money: -4}, {bond: 'dad', n: 1}]}, {id: 'lead', fx: [sf('F30', 'way', 'shared'), {bond: 'child', n: 2}]}],
    close: {who: 'mate', choices: [
      {id: 'wear', fx: [sf('F30', 'take', 'worn')]},
      {id: 'show', fx: [sf('F30', 'take', 'carried'), {bond: 'mate', n: 1}]},
      {id: 'none', fx: [sf('F30', 'take', 'none')]}]},
    converge: talk('mate', s('f30-tickets', 'end')), aftermath: [{keep: 'the-plan'}, {flag: 'script:F30:pace', v: 'everyone', when: ['script:F30:way', 'easy']}, {flag: 'script:F30:pace', v: 'child-led', when: ['script:F30:way', 'shared']}, {bond: 'mate', n: 1}],
    acts: {[s('f30-tickets', 'invite')]: 'spot-the-shirt', [s('f30-tickets', 'home')]: 'coin-count', [s('f30-tickets', 'self')]: 'last-bus'}},
  /* F31 — the evening we chose (the life ends at sixty: lived at sixty) */
  {id: 'f31-chosen', scenes: ['F31-S1', 'F31-S2', 'F31-S3'], age: 60, giver: ['mate', 'mate'], place: 'ground', day: 'matchday', after: 'f30-tickets', mood: 'fast', verbs: ['ticket-desk', 'four-sightlines', 'terrace-echo'], fail: 'none',
    ways: [
      {id: 'lead', steps: [get('home', 'ticket'), talk('mate', s('f31-chosen', 'lead')), go('ground')], fx: [sf('F31', 'start', 'led')]},
      {id: 'beside', steps: [talk('mate', s('f31-chosen', 'beside')), go('ground')], fx: [sf('F31', 'start', 'beside'), {bond: 'mate', n: 2}]},
      {id: 'change', steps: [go('kiosk'), go('ground')], fx: [sf('F31', 'start', 'changed')]},
    ],
    turn: [{id: 'stay', fx: [sf('F31', 'during', 'stayed'), {bond: 'mate', n: 2}]}, {id: 'record', fx: [sf('F31', 'during', 'captured')]}, {id: 'step', fx: [sf('F31', 'during', 'stepped')]}],
    close: {who: 'mate', choices: [
      {id: 'call', fx: [sf('F31', 'told', 'called'), {bond: 'mate', n: 1}]},
      {id: 'here', fx: [sf('F31', 'told', 'here'), {bond: 'mate', n: 2}]},
      {id: 'self', fx: [sf('F31', 'told', 'kept')]}]},
    converge: go('home'), aftermath: [{keep: 'the-evening-we-chose'}],
    acts: {[s('f31-chosen', 'lead')]: 'terrace-echo', [s('f31-chosen', 'beside')]: 'terrace-echo'}},
  /* F32 — the road home */
  {id: 'f32-road', scenes: ['F32-S1', 'F32-S2', 'F32-S3'], age: 60, giver: ['mate', 'mate'], place: 'ground', day: 'any', after: 'f31-chosen', mood: 'slow', verbs: ['four-journeys', 'one-exposure', 'who-was-there'], fail: 'none',
    ways: [
      {id: 'lead', steps: [go('ground'), talk('mate', s('f32-road', 'lead')), go('home')], fx: [sf('F32', 'way', 'led')]},
      {id: 'let', steps: [talk('mate', s('f32-road', 'let')), go('home')], fx: [sf('F32', 'way', 'let'), {bond: 'mate', n: 2}]},
      {id: 'linger', steps: [go('pitch'), talk('mate', s('f32-road', 'linger'))], fx: [sf('F32', 'way', 'lingered')]},
    ],
    // the dilemma: what he keeps stays whole and unseen; what he hands on is seen and no longer his
    turn: [{id: 'keep', fx: [sf('F32', 'stay', 'kept'), {bond: 'child', n: -1}]}, {id: 'offer', fx: [sf('F32', 'stay', 'handed'), {bond: 'mate', n: 2}, {bond: 'child', n: 1}]}, {id: 'tell', fx: [sf('F32', 'stay', 'told'), {bond: 'child', n: 1}]}],
    close: {who: 'mate', choices: [
      {id: 'tell', fx: [sf('F32', 'end', 'told'), {bond: 'mate', n: 2}]},
      {id: 'private', fx: [sf('F32', 'end', 'private')]},
      {id: 'look', fx: [sf('F32', 'end', 'looked')]}]},
    converge: talk('mate', s('f32-road', 'end')), aftermath: [{keep: 'the-road-home'}, {flag: 'script:F32:carried', v: 'handed-on', when: ['script:F32:stay', 'handed']}, {flag: 'script:F32:carried', v: 'kept', when: ['script:F32:stay', 'kept']}, {bond: 'mate', n: 1}],
    acts: {[s('f32-road', 'lead')]: 'four-journeys', [s('f32-road', 'linger')]: 'penalty-wall'}},

  /* LAST.01 + LAST.02 — the knock: two away tickets, and the handover of whatever he does on Saturdays */
  {id: 'last-knock', scenes: ['LAST.01', 'LAST.02'], age: 60, giver: ['dad', 'dad'], place: 'home', day: 'any', after: 'f32-road', mood: 'slow', verbs: ['ticket-desk'], fail: 'none',
    ways: [
      {id: 'knock', steps: [go('home'), talk('dad', s('last-knock', 'knock'))], fx: [sf('LAST', 'asked', 'close'), {bond: 'dad', n: 2}]},
      {id: 'second-knock', steps: [go('home'), go('kiosk'), talk('dad', s('last-knock', 'second'))], fx: [sf('LAST', 'asked', 'distant'), {bond: 'dad', n: 1}]},
    ],
    turn: [{id: 'cover', fx: [sf('LAST', 'handover', 'covered'), {bond: 'mate', n: 1}]}, {id: 'own-day', fx: [sf('LAST', 'handover', 'cost'), {money: -2}]}, {id: 'sandwich', fx: [sf('LAST', 'handover', 'ordinary')]}],
    close: {who: 'dad', choices: [
      {id: 'hold-them', fx: [sf('LAST', 'tickets', 'you'), promise('the-last-away', 'made')]},
      {id: 'he-holds', fx: [sf('LAST', 'tickets', 'dad'), owner('away-tickets', 'dad'), promise('the-last-away', 'made')]}]},
    converge: talk('dad', s('last-knock', 'end')), aftermath: [{keep: 'two-away-tickets'}]},
  /* LAST.03 + LAST.04 — he takes Dad abroad: the hall where the trip starts, the away ground's tunnel (the film), and who
     was there. Every life ends here (owner, 14.12.2026: it began on Dad's shoulders, it ends with him taking Dad abroad). */
  {id: 'last-away', scenes: ['LAST.03', 'LAST.04'], age: 60, giver: ['dad', 'dad'], place: 'station', day: 'any', after: 'famend-door', mood: 'slow', verbs: ['terrace-echo', 'who-was-there'], fail: 'none',
    ways: [
      {id: 'hand', steps: [talk('dad', s('last-away', 'hand')), go('station')], fx: [sf('LAST', 'tunnel', 'hand'), {bond: 'dad', n: 2}], challenge: {kind: 'play', skill: 'pace', at: 'station', who: 'dad', slow: true}},
      {id: 'his-pace', steps: [go('corner'), talk('dad', s('last-away', 'pace')), go('station')], fx: [sf('LAST', 'tunnel', 'pace'), {bond: 'dad', n: 1}]},
      {id: 'the-young-one', steps: [go('station'), talk('dad', s('last-away', 'young'))], fx: [sf('LAST', 'tunnel', 'gave-the-view'), {rep: 1}]},
    ],
    turn: [{id: 'lead', fx: [sf('LAST', 'chant', 'led')]}, {id: 'late', fx: [sf('LAST', 'chant', 'late')]}, {id: 'listen', fx: [sf('LAST', 'chant', 'listened'), {bond: 'dad', n: 1}]}],
    close: {who: 'dad', choices: [
      {id: 'names', fx: [sf('LAST', 'table', 'names')]},
      {id: 'give-ticket', fx: [sf('LAST', 'table', 'ticket-given'), owner('the-last-ticket', 'dad'), {bond: 'dad', n: 1}]},
      {id: 'pocket', fx: [sf('LAST', 'table', 'pocket'), {keep: 'the-last-ticket'}]}]},
    converge: talk('dad', s('last-away', 'end')),
    aftermath: [{flag: 'story:last-away-with-dad'}, {keep: 'the-last-away'}, promise('the-last-away', 'kept', ['promise:the-last-away', 'made']), promise('bring-it-back', 'kept', ['promise:bring-it-back', 'made'])],
    // the hand that names who was there, Dad's pace, the view given to the young one (audit 21.12.2026: the song three nodes running)
    acts: {[s('last-away', 'hand')]: 'who-was-there', [s('last-away', 'pace')]: 'dads-pace', [s('last-away', 'young')]: 'four-sightlines'}},
]

