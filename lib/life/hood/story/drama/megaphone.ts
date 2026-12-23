/**
 * LIFE · THE MEGAPHONE (owner, 23.12.2026: "you cannot control the singing before you reach the standing and the place in
 * the script where you have the option to choose to lead the end or not"). Earned (story/call.ts → endCall), asked at the
 * barrier on a matchday, and every answer is a road: he leads, he stays in his row, or he gives it to the next one.
 * Opened only by the end itself (`end:here`), never by meeting his mate in the street.
 */
import {c, d} from './build'
import type {Drama} from './types'

export const MEGAPHONE: readonly Drama[] = [
  d('gx-end-01', 'mate', 16, 48, 'The megaphone', ['authored:owner-2026-12-23#the-call'], [
    ['n', 'The one who starts the songs has no voice left. He opens his mouth and only air comes out.'],
    ['mate', 'You sang when nobody did. You held the cloth. You think they didn’t see?'],
    ['mate', 'He’s asking for you. If you take it, it isn’t for one song.', 'close'],
  ], [
    c('take', 'Take the megaphone', [['n', 'It is heavier than it looks. Six hundred people turn round.']], 'You lead the end now. They will ask for you.', 'He holds the megaphone out before you say hello.',
      {aff: 1, trust: 2, fx: [{flag: 'end:role', v: 'leads'}, {rep: 1}], act: 'terrace-echo', after: ['They sang until the lights went off. The hoarse one put his hand on your neck.', 'It held, row by row. He nodded: that is how his first one was.', 'They sang something else, and you followed. He laughed without a voice: next week.']}),
    c('row', 'Stay in your row', [['mate', 'Then sing so I hear you from here.'], ['n', 'Somebody else climbs up. He is not bad.']], 'Your place is the row, and the row is glad of it.', 'He leaves the step beside him empty for you.', {aff: 1, trust: 1, fx: [{flag: 'end:role', v: 'row'}]}),
    c('give', 'Give it to the kid behind you', [['n', 'He is fifteen. He looks at it as if it were hot.'], ['mate', 'You’ll stand next to him. You gave it, you hold him.']], 'You started somebody else. He won’t forget who.', 'He points at the kid: yours.', {aff: 1, trust: 2, fx: [{flag: 'end:role', v: 'gave'}, {bond: 'mate', n: 1}]}),
  ], {needs: {has: ['end:here']}}),
  d('gx-end-02', 'mate', 30, 48, 'A second time', ['authored:owner-2026-12-23#the-call'], [
    ['mate', 'Remember the night they held it out to you?'],
    ['mate', 'He’s moving away. There’s no voice for next season. I said I’d ask you once more.', 'close'],
  ], [
    c('take', 'Now I’ll take it', [['n', 'Your knees are not what they were. Your voice is better.']], 'It came round twice. This time you took it.', 'He holds the megaphone out, grinning.',
      {aff: 1, trust: 2, fx: [{flag: 'end:role', v: 'leads'}, {flag: 'end:no', v: 0}, {rep: 1}], act: 'terrace-echo', after: ['The whole end, first song. You could have done this years ago. You did it now.', 'It held. The young ones didn’t know who you were. Now they do.', 'It didn’t catch. An old man in front turned and started it for you.']}),
    c('no', 'It’s for the young ones', [['mate', 'I knew. I had to hear it.']], 'The end will be somebody else’s. You will hear it from your row.', 'He asks which song you’d have started.', {aff: 1, trust: 1, fx: [{flag: 'end:role', v: 'row'}]}),
  ], {needs: {has: ['end:here']}}),
]
