/**
 * LIFE · the hood — LOVE, MONEY AND THE ROAD NOT TAKEN (owner, 17.12.2026: "can I stay single? marry? have a child? be
 * rich? be poor?"). Club-agnostic dramas, given at home (`who: 'home'`, played on arriving home) or by Dad and the mate.
 * They decide what the end card reads (story/ending.ts → loveOf, wealthOf):
 *   love:status   'partner' | 'together' | 'married' | 'single'       (absent: nothing decided, read as single)
 *   love:kids     'own' | 'godchild' | 'none'                        (the little one of the adult chapters is his own child,
 *                                                                     or his godchild; 'none': no child in the house at all)
 *   money:way     'big-job' | 'own-business' | 'stayed' | 'borrowed' | 'sold'
 * Nothing here punishes: every answer is a life; each one changes Saturdays, money and who stands beside him.
 * The partner is never named or gendered: "your other half" (hood.who.partner).
 */
import {c, d} from './build'
import type {Drama} from './types'

const L = 'love:status', K = 'love:kids', M = 'money:way'
const origin = (beat: string) => ['GOLD-EXTRA:love-money', `owner-2026-12-17:${beat}`]

export const LOVE: readonly Drama[] = [
  d('love-first', 'home', 19, 24, 'Saturdays', origin('first-love'), [
    ['n', 'Your other half is on the sofa with two cinema tickets. Saturday, three o’clock.'],
    ['partner', 'I know what Saturday is. I’m asking anyway.', 'close'],
  ], [
    c('room', 'Swap the tickets for the evening show. Both, then', [['partner', 'Evening, then. You’ll smell of the terrace.'], ['n', 'You do. They laugh about it in the dark.']],
      'You made room in your Saturdays.', 'Your other half keeps the evening free now.', {fx: [{flag: L, v: 'partner'}, {flag: 'love:with', v: true}, {bond: 'partner', n: 2}]}),
    c('bring', 'Bring them to the match instead', [['partner', 'Fine. But you explain everything.'], ['n', 'You explain nothing. They understand it all by the second half.']],
      'You brought them to the match. They came back the next week.', 'They know the songs now. Some of them.', {fx: [{flag: L, v: 'partner'}, {flag: 'love:with', v: true}, {bond: 'partner', n: 1}, {rep: 1}], act: 'find-my-people'}),
    c('match', '“Saturdays are the match.”', [['partner', 'Then I’ll find somebody whose Saturdays are free.'], ['n', 'The door is quiet behind them.']],
      'Saturdays stayed the match. The sofa stayed empty.', 'Nobody asks about your Saturdays any more.', {fx: [{flag: L, v: 'single'}, {flag: 'love:with', v: false}, {bond: 'partner', n: -1}]}),
  ]),
  d('love-ask', 'home', 26, 34, 'The question', origin('marry'), [
    ['n', 'Two keys on the table: yours and theirs, on the same ring now, or not.'],
    ['partner', 'So what are we? Say it plainly. I can take any answer except none.', 'close'],
  ], [
    c('marry', 'Ask them to marry you, there, at the kitchen table', [['partner', 'At the kitchen table. Of course at the kitchen table.'], ['n', 'Yes. Then a list of who sits where, and your mate at the front.']],
      'You asked at the kitchen table. They said yes.', 'There is a photo of the two of you on the fridge, in scarves.', {fx: [{flag: L, v: 'married'}, {bond: 'partner', n: 3}, {bond: 'dad', n: 1}, {money: -6}, {keep: 'wedding-scarf'}]}),
    c('together', 'Move in together. No wedding, no fuss', [['partner', 'No fuss suits us.'], ['n', 'Two coats on one hook. One of them always smells of the ground.']],
      'One flat, two names on the bell, no wedding.', 'Two names on the bell.', {fx: [{flag: L, v: 'together'}, {bond: 'partner', n: 2}]}),
    c('end', 'Say the truth: it isn’t this', [['partner', 'Thank you for saying it. It hurts less than waiting.'], ['n', 'You walk up to {ground} alone, early. You stand where you always stood.']],
      'You ended it honestly. The step at {ground} was still yours.', 'You keep the stories to yourself now.', {fx: [{flag: L, v: 'single'}, {flag: 'love:with', v: false}, {bond: 'partner', n: -2}]}),
  ], {needs: {has: ['love:with']}}),
  d('love-single', 'home', 27, 45, 'A table for one', origin('single'), [
    ['n', 'Your mate’s wedding invitation is on the fridge. “Plus one?” written by hand, underlined twice.'],
    ['mate', 'Bring somebody. Or don’t. But don’t come because you think you should be someone else.', 'close'],
  ], [
    c('own', 'Go on your own, and dance with his mum', [['n', 'You dance with his mum. Then with his nan. You are the best guest there.']],
      'You went on your own and were the best guest there.', 'A single life with a full diary.', {fx: [{flag: L, v: 'single'}, {bond: 'mate', n: 2}]}),
    c('ask', 'Ask the one from the supporters’ bus', [['n', 'They say yes before you finish the sentence.']],
      'You asked the one from the bus. They said yes before you finished.', 'Somebody saves you the seat on the bus now.', {fx: [{flag: L, v: 'partner'}, {flag: 'love:with', v: true}, {bond: 'partner', n: 2}]}),
  ], {needs: {has: ['love:status'], not: ['love:with']}}),
  d('love-child', 'home', 28, 38, 'A small shirt in a shop window', origin('child'), [
    ['n', 'A shop window: a {colour} shirt so small it looks like a joke. Your other half stops in front of it.'],
    ['partner', 'Should we? Not the shirt. You know what I mean.', 'close'],
  ], [
    c('yes', '“Yes.” And buy the shirt', [['partner', 'You were going to buy it anyway.'], ['n', 'You were.']],
      'You said yes. The small shirt is in a drawer, waiting.', 'A drawer with a small shirt in it.', {fx: [{flag: K, v: 'own'}, {bond: 'partner', n: 2}, {money: -3}]}),
    c('god', '“Not ours. But your sister’s little one needs a godparent who knows the songs”', [['partner', 'You’d be a terrible influence. Perfect.']],
      'No child of your own. A godchild who knows every song.', 'Your godchild rings you after every match.', {fx: [{flag: K, v: 'godchild'}, {bond: 'partner', n: 1}]}),
    c('none', '“No. Us is enough.”', [['partner', 'Us is enough.'], ['n', 'You walk on. The window keeps the shirt for somebody else.']],
      'You chose just the two of you.', 'Two scarves on one hook.', {fx: [{flag: K, v: 'none'}, {bond: 'partner', n: 1}]}),
  ], {needs: {has: ['love:with']}}),
  d('money-offer', 'dad', 29, 42, 'The offer', origin('money'), [
    ['n', 'A letter on Dad’s kitchen table: a job far away, three times the money, no Saturdays.'],
    ['dad', 'I didn’t open it. It’s yours. I just put the kettle on.', 'close'],
  ], [
    c('take', 'Take it. Money first, the club by radio', [['dad', 'I’ll ring you with the score. Every week.'], ['n', 'He does. Every week, for years.']],
      'You took the big job. Dad rang with every score.', 'Dad rings with the score.', {fx: [{flag: M, v: 'big-job'}, {money: 30}, {bond: 'dad', n: -1}, {flag: 'story:far-job', v: true}]}),
    c('own', 'Borrow, and open something of your own here', [['dad', 'Here. In {district}, near the ground. Good. I’ll be your first customer.']],
      'You borrowed and opened something of your own, in {district}.', 'Your own door, your own keys.', {fx: [{flag: M, v: 'own-business'}, {money: -8}, {flag: 'path:open:JOB18', v: true}, {bond: 'dad', n: 2}]}),
    c('stay', 'Stay. The job you have, the Saturdays you have', [['dad', 'Money comes and goes. That step doesn’t.']],
      'You stayed with the job and the Saturdays you had.', 'Same job, same step.', {fx: [{flag: M, v: 'stayed'}, {bond: 'dad', n: 1}, {rep: 1}]}),
  ]),
  d('money-broke', 'mate', 22, 30, 'Rent day', origin('poor'), [
    ['n', 'Rent day. Your wallet holds the away ticket and a few {coins}.'],
    ['mate', 'I can lend you some. Or you sell something. Or you miss the trip. Pick.', 'close'],
  ], [
    c('borrow', 'Borrow from your mate, and write it down', [['mate', 'Written down. Pay me in the next round.']],
      'You borrowed from your mate and wrote it down.', 'A debt in your mate’s notebook, and a round you owe.', {fx: [{flag: M, v: 'borrowed'}, {money: 4}, {flag: 'debt:mate', v: 4}, {bond: 'mate', n: 1}]}),
    c('sell', 'Sell the old album', [['n', 'The man at the market counts the pages. You don’t watch.']],
      'You sold the old album to pay the rent.', 'You still know which page was missing.', {fx: [{flag: M, v: 'sold'}, {money: 5}, {flag: 'story:sold-album', v: true}]}),
    c('miss', 'Pay the rent. Miss the trip', [['mate', 'I’ll ring you from the coach.'], ['n', 'He does, from every services.']],
      'You paid the rent and missed the trip. Your mate rang from every services.', 'Rent paid. Radio on.', {fx: [{flag: M, v: 'stayed'}, {bond: 'mate', n: 1}], presence: 'radio'}),
  ]),
]

/** the dramas that decide a life (they come before any other talk of the same person) */
export const LIFE_DECISIONS: ReadonlySet<string> = new Set(LOVE.map(d => d.id))
