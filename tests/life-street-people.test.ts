/**
 * LIFE · the hood — the street's people and events, money, the gang, the radio (story round 1.12.2026, section E).
 */
import {describe, expect, it} from 'vitest'
import {ALL_SCENES, ECHOES, sceneAt, sceneFlag, sceneKeys} from '@/lib/life/hood/scenes'
import {RARE_IN, STREET_ECHOES, STREET_KEEPS, STREET_SCENES, mendedOf, oldManNight, rareThisWeek, rivalAtTheEnd} from '@/lib/life/hood/streetPeople'
import {seasonOnRadio, radioNow, radioFlag} from '@/lib/life/hood/streetRadio'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {missionById, nextMissions, applyEffects} from '@/lib/life/hood/story/director'
import {fastForward} from '@/lib/life/hood/story/play'
import {newLife} from '@/lib/life/hood/story/director'
import {TICKET_PRICE, prepId, tableFlag, wordFlag} from '@/lib/life/hood/story/heist'
import type {ArchiveRef} from '@/lib/life/universal/types'

const night = (homeGoals: number, year = 1986): ArchiveRef => ({year, on: `${year}-05-24`, precision: 'day', title: 'Home v Away', factId: `f${homeGoals}`, hint: '', locale: 'en', sources: [], match: {home: 'Home', away: 'Away', homeGoals, awayGoals: 1, us: 'home'}} as unknown as ArchiveRef)

describe('the street’s people', () => {
  const chains = ['collector', 'seamstress', 'old-man', 'rival', 'photo']
  it('five people, three meetings each, each meeting opening only after the one before', () => {
    for (const c of chains) {
      const m = [1, 2, 3].map(i => STREET_SCENES.find(s => s.id === `${c}-${i}`)!)
      expect(m.every(Boolean), c).toBe(true)
      expect(m[1]!.needs).toContain(sceneFlag(m[0]!.id)); expect(m[2]!.needs).toContain(sceneFlag(m[1]!.id))
      expect(m[0]!.from).toBeLessThan(m[2]!.from); expect(m[2]!.to).toBeGreaterThanOrEqual(48)
    }
    // the collector's second meeting needs an eye for a shirt (shirtEye.ts)
    expect(STREET_SCENES.find(s => s.id === 'collector-2')!.needs).toContain('eye:right')
  })
  it('every one of them has its words, and none carries a digit', () => {
    for (const s of STREET_SCENES) for (const k of sceneKeys(s)) { expect(HOOD_WORDS[k], k).toBeTruthy(); expect(HOOD_WORDS[k], k).not.toMatch(/\d/) }
    for (const e of STREET_ECHOES) for (const k of [`hood.echo.${e.id}`, `hood.echo.${e.id}.sub`]) expect(HOOD_WORDS[k], k).toBeTruthy()
    for (const k of STREET_KEEPS) { expect(STORY_WORDS[`story.keep.${k.keep}`], k.keep).toBeTruthy(); expect(STORY_WORDS[`story.m.${k.scene}.aftermath`], k.scene).toBeTruthy() }
    for (const v of ['nod', 'shake']) expect(STORY_WORDS[`story.end.rival.${v}`]).toBeTruthy()
  })
  it('a chain is walked meeting by meeting, and the rewards stay', () => {
    let flags: Record<string, unknown> = {}
    expect(sceneAt({age: 25, at: ['corner'], flags, busy: false})?.id).not.toBe('collector-3')
    const seenAll = Object.fromEntries(ALL_SCENES.filter(x => !x.id.startsWith('collector')).map(x => [sceneFlag(x.id), 'x']))
    flags = {...seenAll, [sceneFlag('collector-1')]: 'look', 'eye:right': true}
    expect(sceneAt({age: 25, at: ['kiosk'], flags, busy: false})?.id).toBe('collector-2')
    expect(STREET_KEEPS.map(k => k.keep).sort()).toEqual(['photo-beside', 'rare-shirt'])
    expect(mendedOf({'mend:banner-corner': true, 'mend:x': false})).toEqual(['banner-corner'])
    expect(rivalAtTheEnd({})).toBeNull(); expect(rivalAtTheEnd({[sceneFlag('rival-3')]: 'nod'})).toBe('story.end.rival.nod')
    expect(ECHOES.length).toBeGreaterThan(0)
  })
  it('the old man plays back only a night he has lived, as recorded', () => {
    expect(oldManNight([], {'the-way-in': night(2)})).toBeNull()
    expect(oldManNight(['the-way-in'], {'the-way-in': night(2), 'no-ticket': night(9)})).toContain('2–1')
  })
  it('the street’s events are rare and seeded: the same weeks for the same life, never a timer', () => {
    const weeks = Array.from({length: 700}, (_, w) => rareThisWeek('lost-child', w)).filter(Boolean).length
    expect(weeks).toBeGreaterThan(700 / RARE_IN / 2); expect(weeks).toBeLessThan(700 / RARE_IN * 2)
    expect(rareThisWeek('lost-child', 5)).toBe(rareThisWeek('lost-child', 5))
    const w = Array.from({length: 50}, (_, i) => i).find(i => rareThisWeek('her-bags', i))!
    expect(sceneAt({age: 30, at: ['kiosk'], flags: {[sceneFlag('collector-1')]: 'x', [sceneFlag('old-man-1')]: 'x', [sceneFlag('old-man-2')]: 'x', ...Object.fromEntries(ALL_SCENES.filter(s => s.at === 'kiosk' && !s.rare).map(s => [sceneFlag(s.id), 'x']))}, busy: false, week: w})?.id).toBe('her-bags')
  })
})

describe('money, the gang, the radio', () => {
  it('money buys a ticket at the window, for a big night’s money prep', () => {
    let s = fastForward(newLife(), 'first-away')
    s = {...s, money: TICKET_PRICE, flags: {...s.flags, [wordFlag('first-away')]: true, [tableFlag('first-away')]: true}}
    const o = nextMissions(s).find(x => x.mission.id === prepId('first-away', 'money'))!
    expect(o.approaches.some(a => a.id === 'buy')).toBe(true)
    expect(nextMissions({...s, money: 0}).find(x => x.mission.id === prepId('first-away', 'money'))!.approaches.some(a => a.id === 'buy')).toBe(false)
    expect(STORY_WORDS['story.delta.wage']).toBeTruthy()
  })
  it('the gang’s three each give a mission in character, and the end behind the goal remembers which', () => {
    for (const id of ['gang-gate', 'gang-results', 'gang-after-loss']) { const m = missionById(id)!; expect(m.kind).toBe('side'); expect(m.approaches.length).toBeGreaterThanOrEqual(2); expect(STORY_WORDS[`story.m.${id}.title`]).toBeTruthy() }
    for (const v of ['gate', 'results', 'joker']) expect(STORY_WORDS[`story.mem.gang.${v}`]).toBeTruthy()
    expect(applyEffects(newLife(), []).state).toBeTruthy()
  })
  it('the radio says only lived results of the season, as recorded, once a week', () => {
    const nights = {'the-way-in': night(2, 1986), 'no-ticket': night(9, 1986)}
    const lines = seasonOnRadio({done: ['the-way-in'], nights, year: 1986})
    expect(lines.length).toBe(1); expect(lines[0]).toContain('2–1'); expect(lines.join()).not.toContain('9–1')
    expect(seasonOnRadio({done: ['the-way-in'], nights, year: null})).toEqual([])
    expect(radioNow({at: ['kiosk'], week: 3, flags: {}, lines})).toBe(true)
    expect(radioNow({at: ['kiosk'], week: 3, flags: {[radioFlag(3)]: true}, lines})).toBe(false)
    expect(radioNow({at: ['corner'], week: 3, flags: {}, lines})).toBe(false)
  })
})
