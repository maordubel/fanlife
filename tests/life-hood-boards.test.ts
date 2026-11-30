import {describe, expect, it} from 'vitest'
import {BOARDS, boardsFor} from '@/lib/life/hood/boards'
import type {HoodThings} from '@/lib/life/hood/things'

const kit = (year: number) => ({year, season: `${year}`, src: `/k/${year}.webp`})
const card = (id: string, from: number, to: number, src: string | null = `/c/${id}.webp`) => ({id, code: id, name: id, from, to, src, kit: null})
const T: HoodThings = {crest: '/crest.webp', kits: [1978, 1980, 1983, 1984, 1986, 1990, 1995].map(kit), cards: [card('a', 1978, 1983), card('b', 1983, 1986), card('c', 1986, 1986), card('d', 1995, 1995), card('e', 1983, 1986, null)]}
describe('LIFE · what is pasted up in his street (lib/life/hood/boards.ts)', () => {
  it('this season\'s shirt first, then the crest, then faces and earlier shirts turn about', () => {
    const b = boardsFor(T, 1986, [])
    expect(b[0]).toBe('/k/1986.webp'); expect(b[1]).toBe('/crest.webp'); expect(b).toContain('/k/1983.webp'); expect(b).toContain('/k/1980.webp')
    expect(new Set(b).size).toBe(b.length); expect(b.length).toBeLessThanOrEqual(BOARDS.max)
  })
  it('never a shirt or a face from his future', () => {
    const b = boardsFor(T, 1986, [])
    expect(b).not.toContain('/k/1990.webp'); expect(b).not.toContain('/k/1995.webp'); expect(b).not.toContain('/c/d.webp')
    // seasons a few years apart, not every year
    expect(b).not.toContain('/k/1984.webp')
  })
  it('his own stickers take the frames once he has found any, the newest first; a sticker with no picture is never a frame', () => {
    const b = boardsFor(T, 1986, ['a', 'c', 'e'])
    expect(b.filter(s => s.startsWith('/c/'))).toEqual(['/c/c.webp', '/c/a.webp'])
    expect(boardsFor(T, 1986, []).filter(s => s.startsWith('/c/')).sort()).toEqual(['/c/a.webp', '/c/b.webp', '/c/c.webp'])
  })
  it('a club with nothing on file has bare posts, and the same life always sees the same bills', () => {
    expect(boardsFor(null, 1986, [])).toEqual([]); expect(boardsFor({crest: null, kits: [], cards: []}, 1986, [])).toEqual([])
    expect(boardsFor(T, 1986, ['a'])).toEqual(boardsFor(T, 1986, ['a']))
  })
})
