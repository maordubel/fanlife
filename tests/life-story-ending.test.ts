/**
 * LIFE · the hood — season 5 and the ending (story round 1.12.2026, sections C and D): the life runs past forty-eight to
 * the way home, which walks back the route learned at eight; the last shot is film data; the end card carries no
 * result but the archive's last lived night, and the share is offered only after the last shot.
 */
import {describe, expect, it} from 'vitest'
import {accept, ahead, chapter, isFinished, missionById, newLife, nextMissions, resolve, SPINE} from '@/lib/life/hood/story/director'
import {fastForward} from '@/lib/life/hood/story/play'
import {endCard, LAST, LAST_SHOT, lastLived, routeOf, WAY_IN} from '@/lib/life/hood/story/ending'
import {FILMS, MOMENT_FILMS, filmWords} from '@/lib/life/hood/film'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {parseStory} from '@/lib/life/hood/save'

const night = (title: string, homeGoals: number): ArchiveRef => ({year: 1986, on: '1986-05-24', precision: 'day', title, factId: title, hint: '', locale: 'en', sources: [{title: 't', publisher: 'p', url: null}], match: {home: 'Home', away: 'Away', homeGoals, awayGoals: 1, us: 'home'}} as unknown as ArchiveRef)

describe('season 5 · the way home', () => {
  it('runs past forty-eight on the doc’s ages, in order', () => {
    const ages: Record<string, number> = {'no-reserved-place': 46, 'handed-on': 48, 'the-key': 50, 'who-holds-the-tickets': 56}
    for (const [id, age] of Object.entries(ages)) expect(missionById(id)?.age, id).toBe(age)
    const order = ['no-reserved-place', 'handed-on', 'the-key', 'who-holds-the-tickets', LAST].map(id => SPINE.findIndex(s => s.includes(id)))
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(SPINE[SPINE.length - 1]).toEqual([LAST])
    expect(missionById(LAST)!.age).toBeGreaterThan(56)
    for (const id of ['the-key', 'who-holds-the-tickets', LAST]) { const m = missionById(id)!; expect(m.approaches.filter(a => !a.needs).length, id).toBeGreaterThanOrEqual(2)
      for (const k of ['title', 'offer', 'again', 'done', 'c', 'aftermath', ...m.approaches.map(a => `a.${a.id}`), ...m.complication!.choices.map(c => `c.${c.id}`)]) expect(STORY_WORDS[`story.m.${id}.${k}`], `${id}.${k}`).toBeTruthy() }
  })

  it('the way home walks back the route learned at eight', () => {
    const wayIn = routeOf(missionById(WAY_IN.mission)!, WAY_IN.approach)
    expect(wayIn[0]).toBe('home'); expect(wayIn[wayIn.length - 1]).toBe('ground')
    const m = missionById(LAST)!
    for (const a of m.approaches) expect(routeOf(m, a.id), a.id).toEqual([...wayIn].reverse())
  })

  it('a life already past forty-eight is never reset: it goes on to the key', () => {
    const s = fastForward(newLife(), 'the-key')
    expect(s.done).toContain('handed-on')
    expect(ahead(s)[0]!.id).toBe('the-key')
    expect(chapter(s)).toBe(SPINE.findIndex(x => x.includes('handed-on')) + 1)
    expect(isFinished(s)).toBe(false)
    const end = fastForward(newLife(), LAST)
    const o = nextMissions(end).find(x => x.mission.id === LAST)!
    expect(isFinished(resolve(accept(end, LAST, o.approaches[0]!.id)).state)).toBe(true)
    // a save past forty-eight keeps its age
    const back = parseStory(JSON.parse(JSON.stringify({state: end, plan: null, choice: null})))!
    expect(back.state.age).toBe(end.age); expect(back.state.done).toEqual(end.done)
  })
})

describe('the ending', () => {
  it('the last shot is film data: the open cupboard, then a second hand with a first shirt', () => {
    const f = FILMS['last-shot']
    expect(f.shots.length).toBe(2)
    expect(f.shots.some(s => s.insert === 'shirt')).toBe(true)
    expect(MOMENT_FILMS).not.toContain('last-shot')
    for (const k of filmWords('last-shot')) { expect(HOOD_WORDS[k], k).toBeTruthy(); expect(HOOD_WORDS[k]).not.toMatch(/\d/) }
  })

  it('the end card waits for the way home and the door; its sentence is his choice; the share waits for the last shot', () => {
    const s = fastForward(newLife(), LAST)
    expect(endCard(s, {club: 'C', nights: {}, ending: 'tie'})).toBeNull()
    const o = nextMissions(s).find(x => x.mission.id === LAST)!
    const lived = resolve(accept(s, LAST, o.approaches[0]!.id)).state
    expect(endCard(lived, {club: 'C', nights: {}, ending: undefined})).toBeNull()
    for (const g of ['tie', 'hold', 'give'] as const) {
      const c = endCard(lived, {club: 'C', nights: {}, ending: g})!
      expect(c.lineKey).toBe(`story.end.${g}`); expect(STORY_WORDS[c.lineKey]).toBeTruthy(); expect(STORY_WORDS[c.lineKey]).not.toMatch(/\d/)
      expect(c.askKey).toBe('story.end.ask'); expect(STORY_WORDS['story.end.ask']).toBe('Where were you?')
      expect(c.share).toBe(false); expect(c.night).toBeNull()
    }
    expect(endCard({...lived, flags: {...lived.flags, [LAST_SHOT]: true}}, {club: 'C', nights: {}, ending: 'hold'})!.share).toBe(true)
  })

  it('carries a result only as the archive row of the last night he lived', () => {
    const s = fastForward(newLife(), LAST)
    const o = nextMissions(s).find(x => x.mission.id === LAST)!
    const lived = resolve(accept(s, LAST, o.approaches[0]!.id)).state
    const livedNight = lived.done.filter(id => missionById(id)?.template).pop()!
    const nights = {[livedNight]: night('Home v Away', 2), 'never-lived-chapter': night('Home v Away again', 9)}
    const c = endCard(lived, {club: 'C', nights, ending: 'give'})!
    expect(c.night).toEqual(lastLived(lived.done, nights))
    expect(c.night?.result).toContain('2–1'); expect(JSON.stringify(c)).not.toContain('9–1')
    for (const k of ['story.end.tie', 'story.end.hold', 'story.end.give', 'story.end.kicker']) expect(STORY_WORDS[k], k).not.toMatch(/\d/)
  })
})
