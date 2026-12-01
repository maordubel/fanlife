/**
 * LIFE · the hood — Dad's arc (story round 1.12.2026, section B): 4.5 the empty seat is the first match after Dad, quiet,
 * no night under it, and it can be let go at no cost; 4.6 the cupboard clears his flat and his rail joins the cupboard.
 * No line anywhere says the word. Nothing before it changes for a life already past it.
 */
import {describe, expect, it} from 'vitest'
import {accept, ahead, chapter, isFinished, missionById, MISSIONS, nextMissions, resolve, SKIP, skip, SPINE} from '@/lib/life/hood/story/director'
import {fastForward, newPlay, storyTalk} from '@/lib/life/hood/story/play'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {dadsRailOf, DADS_RAIL_MAX} from '@/lib/life/hood/cupboard'
import {remembered} from '@/lib/life/hood/story/remember'
import {newLife} from '@/lib/life/hood/story/director'
import {nightFor} from '@/lib/life/hood/story/night'

const DEATH = /\b(die|died|dies|dying|death|dead|funeral|grave|buried|passed away|passing|coffin|mourn\w*|late father|RIP)\b/i

describe("Dad's arc", () => {
  it('no line in the story or the hood says the word', () => {
    for (const [k, v] of Object.entries({...STORY_WORDS, ...HOOD_WORDS})) if (/empty-seat|dads-cupboard|handed-on|nobody-went-home|no-reserved-place|pitch-with-them|dads-rail|hood\.cup\.dads/.test(k)) expect(v, k).not.toMatch(DEATH)
  })

  it('the empty seat is quiet: no night under it, no score, and Dad says nothing there', () => {
    const m = missionById('the-empty-seat')!
    expect(m.quiet).toBe(true); expect(m.giver).not.toBe('dad')
    const ready = [{template: m.template, state: 'READY', anchor: {year: 1986, on: null, title: 'x', factId: 'f', precision: 'year'}}] as never
    expect(nightFor(m, ready)).toMatchObject({dated: false, why: 'quiet'})
    expect(m.approaches.flatMap(a => a.steps).concat(m.converge).some(s => s.do === 'talk' && s.who === 'dad')).toBe(false)
  })

  it('from the empty seat on, Dad gives nothing and says nothing (unless a way is closed once the seat is empty)', () => {
    for (const m of MISSIONS.filter(x => x.age >= 40 && x.kind !== 'standing')) {
      expect(m.giver, m.id).not.toBe('dad')
      for (const a of m.approaches) if (a.steps.some(s => s.do === 'talk' && s.who === 'dad')) expect(a.needs?.not ?? [], `${m.id}.${a.id}`).toContain('story:empty-seat')
      expect(m.converge.do === 'talk' && m.converge.who === 'dad', m.id).toBe(false)
    }
    for (const m of MISSIONS.filter(x => x.kind === 'standing' && x.stage === 'adult')) {
      expect(m.giver, m.id).not.toBe('dad')
      for (const a of m.approaches) if (a.steps.some(s => s.do === 'talk' && s.who === 'dad')) expect(a.needs?.not ?? [], `${m.id}.${a.id}`).toContain('story:empty-seat')
    }
  })

  it('can be let go at no cost: offered in the talk, it lands as lived, nothing taken', () => {
    const s = fastForward(newLife(), 'the-empty-seat')
    expect(nextMissions(s).some(o => o.mission.id === 'the-empty-seat' && o.why === 'main')).toBe(true)
    const t = storyTalk(newPlay(s), 'neighbour'), n = t.nodes['m:the-empty-seat']!
    expect(n.choices!.some(c => c.effect === 'story:skip:the-empty-seat')).toBe(true)
    const out = skip(s, 'the-empty-seat').state
    expect(out.done).toContain('the-empty-seat'); expect(out.keeps).toContain('seat-number'); expect(out.flags['story:empty-seat']).toBe(true)
    expect(out.money).toBeGreaterThanOrEqual(s.money); expect(out.rep).toBeGreaterThanOrEqual(s.rep)
    for (const [k, v] of Object.entries(s.bonds)) expect(out.bonds[k] ?? 0, k).toBeGreaterThanOrEqual(v)
    expect(out.flags['story:how:the-empty-seat']).toBe(SKIP)
    expect(remembered(out, 'story.m.the-empty-seat.aftermath')).toBe('story.m.the-empty-seat.skipped')
    expect(ahead(out)[0]!.id).toBe('dads-cupboard')
    // a chapter that is not quiet cannot be let go
    expect(() => skip(fastForward(newLife(), 'the-way-in'), 'the-way-in')).toThrow()
  })

  it('the cupboard at forty-one: keep all, or one shirt to the neighbour; his rail joins the cupboard under his name', () => {
    const m = missionById('dads-cupboard')!
    expect(m.age).toBe(41); expect(m.kind).toBe('main')
    expect(SPINE.findIndex(x => x.includes('dads-cupboard'))).toBe(SPINE.findIndex(x => x.includes('the-empty-seat')) + 1)
    expect(m.complication!.choices.map(c => c.id)).toEqual(['keep-all', 'one-for-her'])
    const s = fastForward(newLife(), 'dads-cupboard')
    const out = resolve(accept(s, 'dads-cupboard', 'his-shirts'), 'one-for-her').state
    expect(out.keeps).toContain('dads-rail'); expect(out.flags['story:dads-rail']).toBe('gave-one')
    const kits = [1978, 1983, 1986].map(year => ({year, season: String(year), src: `/k/${year}.png`}))
    const born = 1978
    expect(dadsRailOf({kits, cards: []} as never, born, null)).toBeNull()
    const all = dadsRailOf({kits, cards: []} as never, born + 8, 'all')!, one = dadsRailOf({kits, cards: []} as never, born + 8, 'gave-one')!
    expect(all.shirts.length).toBeLessThanOrEqual(DADS_RAIL_MAX); expect(one.shirts.length).toBe(all.shirts.length - 1); expect(one.gaveOne).toBe(true)
    for (const k of ['hood.cup.dads', 'hood.cup.dads.gave', 'hood.cup.dads.none']) expect(HOOD_WORDS[k], k).toBeTruthy()
  })

  it('a life already past the cupboard is not put back in front of it (saves)', () => {
    const s = fastForward(newLife(), 'nobody-went-home')
    const old = {...s, done: s.done.filter(d => d !== 'dads-cupboard'), flags: {...s.flags, 'story:done:dads-cupboard': false}}
    expect(ahead(old)[0]!.id).toBe('nobody-went-home')
    expect(chapter(old)).toBe(chapter(s))
    expect(isFinished(old)).toBe(false)
  })
})
