/**
 * Check-ins remember the real choice; endings are read from the life; a signed meeting reaches THE ALBUM (17.12.2026).
 * Rule: docs/rules/life-restoration-cast.md points 12–14.
 */
import {describe, expect, it} from 'vitest'
import {CHECK_INS, checkInDue, ciFlag} from '@/lib/life/hood/story/drama/checkins'
import {DRAMAS, dramaWords} from '@/lib/life/hood/story/drama'
import {castEntry} from '@/lib/life/hood/castBook'
import {BECAME, COMPANY, becameOf, companyOf, endCard, LAST} from '@/lib/life/hood/story/ending'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import type {StoryState} from '@/lib/life/hood/story/types'
import {playerMeet} from '@/lib/life/hood/story/drama/players'
import {wingView, type CatalogRow} from '@/lib/album/view'

const inWin = (who: string, age: number) => { const c = castEntry(who); return !c || (age >= c.from && age <= c.to) }
describe('check-ins', () => {
  const words = dramaWords()
  it('each one answers a drama that exists, a choice that exists there, and has words', () => {
    const ids = new Set<string>()
    for (const c of CHECK_INS) {
      expect(ids.has(c.id), c.id).toBe(false); ids.add(c.id)
      const d = DRAMAS.find(x => x.id === c.after)
      expect(d, c.id).toBeTruthy()
      expect(d!.who, c.id).toBe(c.who)
      for (const ch of c.choice ?? []) expect(d!.choices.some(x => x.id === ch), `${c.id}→${ch}`).toBe(true)
      expect(words[`ci.${c.id}`]).toBeTruthy()
      expect(words[`ci.${c.id}`]).not.toMatch(/Hapoel|Barry|Soko|Michel|shekel/)
    }
  })
  it('says back the choice he really made, after the wait, once, one a day', () => {
    const flags: Record<string, unknown> = {'dr:gx-bar-01': 'scarf', 'drw:gx-bar-01': 3}
    expect(checkInDue({age: 9, week: 4, day: 1, flags}, inWin)).toBeNull()
    const due = checkInDue({age: 9, week: 5, day: 1, flags}, inWin)!
    expect(due.ci.id).toBe('bar-scarf'); expect(['note', 'shout']).toContain(due.how)
    const after = {...flags, ...Object.fromEntries(due.fx.map(e => ['flag' in e ? e.flag : '', 'v' in e ? e.v : true]))}
    expect(checkInDue({age: 9, week: 5, day: 1, flags: after}, inWin)).toBeNull()
    expect(after[ciFlag('bar-scarf')]).toBe(true)
    expect(checkInDue({age: 9, week: 5, day: 2, flags: after}, inWin)).toBeNull()
  })
  it('a man reaches him by phone; a person out of his life does not reach him', () => {
    const flags = {'dr:yaron-call': 'again', 'drw:yaron-call': 1}
    expect(checkInDue({age: 40, week: 9, day: 1, flags}, inWin)!.how).toMatch(/call|text/)
    expect(checkInDue({age: 60, week: 9, day: 1, flags}, inWin)).toBeNull()
  })
})

describe('endings: who he became × who came × the door', () => {
  const base: Pick<StoryState, 'flags' | 'keeps' | 'bonds'> = {flags: {}, keeps: [], bonds: {}}
  it('every life reads to one of nine lives and four companies, each with words', () => {
    for (const b of BECAME) { expect(STORY_WORDS[`story.end.became.${b}`]).toBeTruthy(); expect(STORY_WORDS[`story.end.became.${b}.line`]).toBeTruthy() }
    for (const c of COMPANY) expect(STORY_WORDS[`story.end.company.${c}`]).toBeTruthy()
    expect(BECAME.length * COMPANY.length * 3).toBeGreaterThanOrEqual(12)
  })
  it('the dramas he lived decide it, before the road he leaned to', () => {
    expect(becameOf(base)).toBe('there')
    expect(becameOf({...base, flags: {'story:lean': 'ultras'}})).toBe('ultra')
    expect(becameOf({...base, flags: {'story:lean': 'far', 'story:came-home': true}})).toBe('returned')
    expect(becameOf({...base, flags: {'story:lean': 'ultras', 'dr:gx-mic-03': 'names'}})).toBe('organiser')
    expect(becameOf({...base, flags: {'dr:gx-sok-04': 'frame'}})).toBe('keeper')
    expect(companyOf({...base, flags: {'story:parent': true}, bonds: {child: 3} as StoryState['bonds']})).toBe('dad-child')
    expect(companyOf({...base, flags: {'story:parent': true, 'story:mate': 'back'}, bonds: {child: 3} as StoryState['bonds']})).toBe('all')
    expect(companyOf({...base, flags: {'story:parent': true}, bonds: {child: 1} as StoryState['bonds']})).toBe('dad')
  })
  it('the end card carries the three lines', () => {
    const c = endCard({done: [LAST], flags: {'story:lean': 'away', 'story:mate': 'back'}, keeps: [], bonds: {}}, {club: 'C', nights: {}, ending: 'give'})!
    expect(c.becameKey).toBe('story.end.became.traveller'); expect(c.companyKey).toBe('story.end.company.dad-mate'); expect(c.lineKey).toBe('story.end.give')
  })
})

describe('LIFE × THE ALBUM', () => {
  it('a man with the album’s own sticker who signs leaves the signed flag; a man without one does not', () => {
    const cards = [{id: 'celtic:7', code: 'CEL-07', name: 'A Player', from: 1990, to: 2010, src: '/s.webp', kit: null, era: ''}, {id: 'celtic:n:b-man', code: '', name: 'B Man', from: 1990, to: 2010, src: null, kit: null, era: ''}]
    let seen = 0
    for (let day = 1; day < 60 && seen < 6; day++) {
      const m = playerMeet({club: 'celtic', cards, born: 1990, place: 'ground', state: {age: 10, week: 1, day, flags: {}}, have: ['celtic:7']})
      if (!m) continue
      seen++
      const signs = m.drama.choices.filter(c => ['scarf', 'sticker', 'photo'].includes(c.id))
      for (const c of signs) expect((c.fx ?? []).some(e => 'flag' in e && e.flag === `signed:${m.drama.id.split('-')[1]}`) || m.drama.title === 'B Man').toBe(true)
      if (m.drama.title === 'B Man') for (const c of m.drama.choices) expect((c.fx ?? []).some(e => 'flag' in e && String(e.flag).startsWith('signed:'))).toBe(false)
    }
    expect(seen).toBeGreaterThan(0)
  })
  it('the album marks a signed sticker only through the page (wingView stays pure)', () => {
    const cat: CatalogRow[] = [['celtic:7', 'celtic', 7, 1, 'p', 'A Player']]
    const w = wingView({id: 'celtic', name: 'Celtic', primary: '', on: '', initials: 'C', code: 'CEL', crest: null}, cat, [['celtic:7', 1, true, 'silver']], {}, {})
    expect(w.pages[0]!.slots[0]!.best).toBe('silver')
  })
})
