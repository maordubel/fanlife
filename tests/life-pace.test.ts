/**
 * LIFE · the pace pass (lib/life/hood/story/pace.ts; owner, 20.12.2026: activity almost all the time, far less walking and
 * far less dialogue, nothing of the canon lost). Every way of the assembled life is paced once: no walk that leads only to
 * another walk, no two lines in a row to one person, no extra line before the chapter's own last word; a line that opens
 * its own game, every fetch, every effect, challenge, choice and converge stay; the pilots keep their steps.
 */
import {describe, expect, it} from 'vitest'
import {LIFE_MISSIONS, paceKeep} from '@/lib/life/hood/story/stages'
import {DEEP_FROM, PACE_KEEP, pacedSteps, writtenSteps} from '@/lib/life/hood/story/pace'
import {HAPOEL_TA} from '@/lib/life/hood/story/tracks/hapoel-tel-aviv'
import {trackMissions} from '@/lib/life/hood/story/tracks/build'
import {stepsOf} from '@/lib/life/hood/story/director'
import {CUT_MIN} from '@/lib/life/hood/cut'
import type {StoryStep} from '@/lib/life/hood/story/types'

const t = (who: string, say = `s.${who}`): StoryStep => ({do: 'talk', who, say} as StoryStep)
const r = (at: string): StoryStep => ({do: 'reach', at} as StoryStep)
const c = (at: string): StoryStep => ({do: 'collect', at, item: 'bag'} as StoryStep)

describe('the pass', () => {
  it('cuts the road, keeps the stop', () => {
    expect(pacedSteps([r('pitch'), r('ground'), t('mate')], 'dad')).toEqual([r('ground'), t('mate')])
    expect(pacedSteps([c('kiosk'), r('corner'), r('home')], 'dad')).toEqual([c('kiosk'), r('home')])
    expect(pacedSteps([c('kiosk'), c('home')], null)).toEqual([c('kiosk'), c('home')])
  })
  it('one conversation is one line; the chapter’s last word is not said twice', () => {
    expect(pacedSteps([t('dad', 'a'), t('dad', 'b')], 'mate')).toEqual([t('dad', 'b')])
    expect(pacedSteps([c('kiosk'), t('kiosk')], 'kiosk')).toEqual([c('kiosk')])
    expect(pacedSteps([t('kiosk')], 'kiosk')).toEqual([t('kiosk')])
    // a line that opens a game is the game
    expect(pacedSteps([c('kiosk'), t('kiosk', 'game')], 'kiosk', i => i === 1)).toEqual([c('kiosk'), t('kiosk', 'game')])
    // the step a way's game opens after stays, walk or not
    expect(pacedSteps([r('school'), c('school'), r('pitch')], null, i => i === 0)).toEqual([r('school'), c('school'), r('pitch')])
  })
  it('past childhood, a walk that is not a game’s step is travel; a fetch, a line and the game’s step stay; a way is never empty', () => {
    expect(pacedSteps([r('corner'), t('mate')], 'dad', undefined, true)).toEqual([t('mate')])
    expect(pacedSteps([t('mate'), r('ground')], 'dad', undefined, true)).toEqual([t('mate')])
    expect(pacedSteps([c('kiosk'), r('home')], 'dad', undefined, true)).toEqual([c('kiosk')])
    expect(pacedSteps([r('pitch'), r('pitch')], null, undefined, true)).toEqual([r('pitch')])
    expect(pacedSteps([r('school'), t('mate')], 'dad', i => i === 0, true)).toEqual([r('school'), t('mate')])
    // childhood keeps the walk before a line
    expect(pacedSteps([r('corner'), t('mate')], 'dad')).toEqual([r('corner'), t('mate')])
  })
})

describe('the paced life', () => {
  const live = LIFE_MISSIONS.filter(m => !PACE_KEEP(m.id))
  it('every way of the life is already paced, and still has something to do', () => {
    for (const m of live) { const end = m.converge.do === 'talk' ? m.converge.who : null
      for (const a of m.approaches) {
        expect(pacedSteps(a.steps, end, paceKeep(m, a), m.age >= DEEP_FROM), `${m.id}/${a.id}`).toEqual(a.steps)
        expect(a.steps.length, `${m.id}/${a.id}`).toBeGreaterThan(0)
        expect(stepsOf(m, a.id).at(-1)).toEqual(m.converge)
      } }
  })
  it('the whole life, measured: walks 1200 → 1181 (20.12) → 878 (the deep cut, −27%), lines 850 → 684, on 1111 ways', () => {
    const ways = live.flatMap(m => m.approaches), legs = ways.flatMap(a => a.steps.filter(s => s.do !== 'talk')).length, lines = ways.flatMap(a => a.steps.filter(s => s.do === 'talk')).length
    expect(legs).toBeLessThanOrEqual(Math.floor(1181 * 0.75))
    expect(lines / ways.length).toBeLessThanOrEqual(0.62)
    expect(lines).toBeLessThan(legs)
  })
  it('the deep cut never takes a fetch, a line that opens a game, or the step a way’s game opens on', () => {
    for (const m of live) for (const a of m.approaches) {
      const as = {...m, approaches: m.approaches.map(x => ({...x, steps: [...writtenSteps(x)]}))}
      const was = writtenSteps(a), k = paceKeep(as, as.approaches.find(x => x.id === a.id)!)
      const now = a.steps.filter(s => s.do === 'collect').length
      expect(now, `${m.id}/${a.id} fetches`).toBe(was.filter(s => s.do === 'collect').length)
      was.forEach((s, i) => { if (k(i)) expect(a.steps, `${m.id}/${a.id} step ${i}`).toContainEqual(s) })
    }
  })
  it('Pilot A (the-way-in), Pilots B and C and every hta-* station keep their steps exactly as written', () => {
    const kept = LIFE_MISSIONS.filter(m => PACE_KEEP(m.id))
    expect(kept.map(m => m.id)).toEqual(expect.arrayContaining(['the-way-in', 'hta-how-many', 'hta-two-gates']))
    expect(kept.filter(m => m.id.startsWith('hta-')).length).toBeGreaterThanOrEqual(7)
    for (const m of kept) for (const a of m.approaches) expect(a.steps, `${m.id}/${a.id}`).toEqual(writtenSteps(a))
    // and against the source itself: THE WORKER's Hapoel track built afresh from its stations
    const fresh = new Map(trackMissions(HAPOEL_TA).map(m => [m.id, m]))
    for (const m of kept.filter(x => fresh.has(x.id))) expect(m.approaches.map(a => [a.id, a.steps]), m.id).toEqual(fresh.get(m.id)!.approaches.map(a => [a.id, a.steps]))
    const wayIn = kept.find(m => m.id === 'the-way-in')!
    expect(wayIn.approaches.some(a => a.steps.length >= 3)).toBe(true)
  })
  it('a long walk is a cut from 40 units', () => { expect(CUT_MIN).toBe(40) })
})
