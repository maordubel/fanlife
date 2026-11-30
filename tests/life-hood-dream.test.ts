import {describe, expect, it} from 'vitest'
import {DREAMS, DREAM_FLAG, DREAM_MARKS, canDream, dreamCount, dreamNews, dreamOf, dreamSaid, dreamView, type DreamLife} from '@/lib/life/hood/dream'
import {hoodWord} from '@/lib/life/hood/words'

const life = (o: Partial<DreamLife> = {}): DreamLife => ({age: 15, rep: 0, keeps: [], bonds: {}, flags: {}, ...o})

describe('LIFE · a chosen dream (lib/life/hood/dream.ts) — it counts what he already does', () => {
  it('each dream is counted from the life itself, and from nothing else', () => {
    const s = life({rep: 4, keeps: ['scarf', 'shirt', 'ticket'], bonds: {dad: 3, mate: 2, kiosk: 1}, flags: {'stand:goal:a': 'seen', 'stand:goal:b': 'heard', 'stand:goal:c': 'seen', 'home:clip:a': true, 'note:c': 'written', 'note:d': true, 'trip:a17': 'coach:give', 'trip:a18': 'train:take', 'away:arrived': 'late'}})
    expect(DREAMS.map(d => dreamCount(d, s))).toEqual([2, 4, 2, 3, 2, 1])
    expect(DREAMS.map(d => dreamCount(d, life()))).toEqual([0, 0, 0, 0, 0, 0])
  })
  it('three marks each, rising; the view says how many are his and which is next', () => {
    for (const d of DREAMS) { const [a, b, c] = DREAM_MARKS[d]; expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThan(b) }
    expect(dreamView('regular', life({flags: {'stand:goal:a': 'seen'}}))).toMatchObject({n: 1, reached: 1, next: 3})
    expect(dreamView('maker', life({keeps: ['a', 'b', 'c', 'd', 'e', 'f', 'g']}))).toMatchObject({reached: 3, next: null})
  })
  it('is his from thirteen, his to change, and each mark is said once', () => {
    expect(canDream(12)).toBe(false); expect(canDream(13)).toBe(true)
    expect(dreamOf({})).toBeNull(); expect(dreamOf({[DREAM_FLAG]: 'teller'})).toBe('teller'); expect(dreamOf({[DREAM_FLAG]: 'owner'})).toBeNull()
    const s = life({rep: 8, flags: {[DREAM_FLAG]: 'terrace'}})
    expect(dreamNews(s)).toEqual({id: 'terrace', mark: 1})
    expect(dreamNews({...s, flags: {...s.flags, [dreamSaid('terrace', 1)]: true}})).toEqual({id: 'terrace', mark: 2})
    expect(dreamNews({...s, flags: {...s.flags, [dreamSaid('terrace', 1)]: true, [dreamSaid('terrace', 2)]: true}})).toBeNull()
    expect(dreamNews(life({rep: 8}))).toBeNull(); expect(dreamNews({...s, age: 10})).toBeNull()
    // changing the dream takes nothing away: the new one is counted from the same life
    expect(dreamNews({...s, flags: {[DREAM_FLAG]: 'maker'}, keeps: ['a', 'b']})).toEqual({id: 'maker', mark: 1})
  })
  it('has words for every dream, its line, its count and its three marks', () => {
    for (const d of DREAMS) for (const k of [`hood.dream.${d}`, `hood.dream.${d}.line`, `hood.dream.${d}.count`, `hood.dream.${d}.1`, `hood.dream.${d}.2`, `hood.dream.${d}.3`]) expect(hoodWord(k), k).not.toBe(k)
    for (const k of ['hood.dream.title', 'hood.dream.none', 'hood.dream.young', 'hood.dream.change', 'hood.dream.next', 'hood.dream.whole', 'hood.dream.mark']) expect(hoodWord(k), k).not.toBe(k)
  })
})
