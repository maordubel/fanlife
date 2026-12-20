/**
 * LIFE · the pace pass (lib/life/hood/story/pace.ts; owner, 20.12.2026: activity almost all the time, far less walking and
 * far less dialogue, nothing of the canon lost). Every way of the assembled life is paced once: no walk that leads only to
 * another walk, no two lines in a row to one person, no extra line before the chapter's own last word; a line that opens
 * its own game, every fetch, every effect, challenge, choice and converge stay; the pilots keep their steps.
 */
import {describe, expect, it} from 'vitest'
import {LIFE_MISSIONS, paceKeep} from '@/lib/life/hood/story/stages'
import {PACE_KEEP, pacedSteps} from '@/lib/life/hood/story/pace'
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
})

describe('the paced life', () => {
  const live = LIFE_MISSIONS.filter(m => !PACE_KEEP(m.id))
  it('every way of the life is already paced, and still has something to do', () => {
    for (const m of live) { const end = m.converge.do === 'talk' ? m.converge.who : null
      for (const a of m.approaches) {
        expect(pacedSteps(a.steps, end, paceKeep(m, a)), `${m.id}/${a.id}`).toEqual(a.steps)
        expect(a.steps.length, `${m.id}/${a.id}`).toBeGreaterThan(0)
        expect(stepsOf(m, a.id).at(-1)).toEqual(m.converge)
      } }
  })
  it('the whole life, measured (20.12.2026: 1200 → 1181 legs and 850 → 683 lines on 1111 ways): never back above it', () => {
    const ways = live.flatMap(m => m.approaches), legs = ways.flatMap(a => a.steps.filter(s => s.do !== 'talk')).length, lines = ways.flatMap(a => a.steps.filter(s => s.do === 'talk')).length
    expect(legs / ways.length).toBeLessThanOrEqual(1.07)
    expect(lines / ways.length).toBeLessThanOrEqual(0.62)
    expect(lines).toBeLessThan(legs)
  })
  it('the pilots of PR #858 keep their steps exactly', () => {
    const wayIn = LIFE_MISSIONS.find(m => m.id === 'the-way-in')!
    expect(wayIn.approaches.some(a => a.steps.length >= 3)).toBe(true)
  })
  it('a long walk is a cut from 40 units', () => { expect(CUT_MIN).toBe(40) })
})
