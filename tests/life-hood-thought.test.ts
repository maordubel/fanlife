import {describe, expect, it} from 'vitest'
import {thoughtOf} from '@/lib/life/hood/resume'
import {hoodWord} from '@/lib/life/hood/words'

const base = {flags: {}, doubles: 0, dream: null, paper: false, keeps: [], giver: null}
describe('LIFE · the thought he leaves with (lib/life/hood/resume.ts)', () => {
  it('is one line: the most alive open thing in the life, a promise before a wait before a dream before a thing', () => {
    expect(thoughtOf(base)).toBeNull()
    expect(thoughtOf({...base, giver: 'dad'})).toEqual({key: 'hood.resume.wait', vars: {who: 'dad'}})
    expect(thoughtOf({...base, giver: 'dad', keeps: ['scarf']})?.key).toBe('hood.resume.keep')
    const dream = {id: 'terrace', n: 4, next: 7}
    expect(thoughtOf({...base, keeps: ['scarf'], dream})).toEqual({key: 'hood.thought.dream', vars: {dream: 'hood.dream.terrace', n: '4', next: '7'}})
    expect(thoughtOf({...base, dream: {...dream, next: null}, keeps: ['scarf']})?.key).toBe('hood.resume.keep')
    expect(thoughtOf({...base, dream, paper: true})?.key).toBe('hood.thought.paper')
    expect(thoughtOf({...base, dream, paper: true, flags: {longway: 'walk'}})?.key).toBe('hood.thought.long-way')
    expect(thoughtOf({...base, paper: true, flags: {longway: 'walk', 'echo:kept-the-end': true}})?.key).toBe('hood.thought.paper')
    expect(thoughtOf({...base, dream, paper: true, flags: {longway: 'walk'}, doubles: 2})).toEqual({key: 'hood.thought.doubles', vars: {n: '2'}})
  })
  it('has words', () => { for (const k of ['hood.thought.kicker', 'hood.thought.doubles', 'hood.thought.long-way', 'hood.thought.paper', 'hood.thought.dream']) expect(hoodWord(k), k).not.toBe(k) })
})
