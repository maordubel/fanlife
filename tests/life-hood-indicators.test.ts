/** LIFE · what a choice did, on the glass: read off the story, one event = one reward id, words for every key. */
import {describe, expect, it} from 'vitest'
import {fresh, indicatorsFor, stampFor} from '@/lib/life/hood/story/indicators'
import {accept, newLife, resolve} from '@/lib/life/hood/story/director'
import {HOOD_WORDS} from '@/lib/life/hood/words'

describe('indicators', () => {
  it('a chapter lived says what it changed: trust, the Box, the pocket', () => {
    // past the first morning (order.ts: the radio and the wall come before the first match)
    const before = {...newLife(), done: ['open-radio', 'open-wall'], flags: {'story:done:open-radio': true, 'story:done:open-wall': true}}, after = resolve(accept(before, 'first-noise', 'kiosk-first'), 'run').state
    const list = indicatorsFor(before, after, 'first-noise')
    expect(list.some(i => i.kind === 'trust' && i.vars.who === 'dad' && i.tone === 'up')).toBe(true)
    expect(list.some(i => i.kind === 'keep' && i.vars.thing === 'story.keep.scarf')).toBe(true)
    for (const i of list) expect(i.key in HOOD_WORDS, i.key).toBe(true)
  })
  it('one event, one reward id: the same change is never shown twice', () => {
    const a = newLife(), b = {...a, bonds: {kobi: 2}}
    const one = fresh(indicatorsFor(a, b, 'm'), new Set())
    expect(one.show).toHaveLength(1)
    expect(fresh(indicatorsFor(a, b, 'm'), one.seen).show).toHaveLength(0)
    const ids = indicatorsFor(a, {...b, money: 4, keeps: ['scarf']}, 'm').map(i => i.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('promises and ownership are said in their own words', () => {
    const a = newLife(), b = {...a, flags: {'promise:walk-him-home': 'made', 'owner:folded-ticket': 'amit'}}
    const l = indicatorsFor(a, b, 'm')
    expect(l.map(i => i.key).sort()).toEqual(['hood.ind.owner', 'hood.ind.promise.made'])
    expect(l.find(i => i.kind === 'owner')!.vars.who).toBe('amit')
  })
  it('nothing changed, nothing said; every stamp has words', () => {
    expect(indicatorsFor(newLife(), newLife(), 'm')).toEqual([])
    for (const k of ['done', 'missed', 'carried', 'let-go']) expect(`hood.stamp.${k}` in HOOD_WORDS).toBe(true)
    expect(stampFor('x', {missed: 'missed-moment'}).kind).toBe('missed')
    expect(stampFor('x', {}).kind).toBe('done')
  })
})
