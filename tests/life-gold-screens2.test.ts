import {describe, expect, it} from 'vitest'
import {TO_TWO, gameAim, gamePass, gamePress, gameStart, gameStep} from '@/lib/life/hood/courtGame'
import {actControl, controlValue, controlsOf} from '@/lib/life/hood/acts/controls'
import {actDone, actResult, actStep, newAct, type Radio} from '@/lib/life/hood/acts/acts'
import {tile, tileAim, tileHold, tilePower, type Tile} from '@/lib/life/hood/acts/cards'
import {CITY_PROFILES, cityOf} from '@/lib/life/hood/city'
import {cityNodes} from '@/components/clubs/life/hood/CityMap'
import {HANDS_WORDS} from '@/lib/life/hood/story/script/words-hands'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {hoodWord} from '@/lib/life/hood/words'

/** GOLD 20_SCREENS · the last screens: U16 local pitch, U35 Last Square and U36 radio controls, U32 city map */
describe('U16 · the local pitch: Pass is a give-and-go', () => {
  it('once a chance, the ball is away a moment, then the swing comes back slower', () => {
    const g0 = gameStart(0), g1 = gamePass(g0, 0.4)
    expect(g1.passed).toBe(true); expect(gameAim(g1, 0.5)).toBeNull()
    expect(gamePass(g1, 2)).toBe(g1)
    const t = 0.4 + TO_TWO.back
    // slower: the aim takes longer to swing from wide to the middle
    const fresh = gameStart(t), quarter = (g: typeof g1) => { for (let k = 0; k < 400; k++) { const a = gameAim(g, t + k * 0.01)!; if (Math.abs(a) < 0.1) return k } return -1 }
    expect(quarter(g1)).toBeGreaterThan(quarter(fresh))
  })
  it('a shot during the pass is not taken; the next chance can pass again', () => {
    const g1 = gamePass(gameStart(0), 0)
    expect(gamePress(g1, 0.2)).toBe(g1)
    const shot = gamePress(g1, TO_TWO.back + 0.01), next = gameStep(shot, TO_TWO.back + 0.01 + TO_TWO.fly + TO_TWO.rest + 0.1)
    expect(next.g.passed).toBe(false)
  })
})

describe('U35 · Last Square: Aim and Hold and release', () => {
  it('aim steps across the lane and round; a card aimed off the lane slides off and counts nothing', () => {
    const s = tile(3)
    for (let k = 0; k < 3; k++) tileAim(s)
    expect(s.aim).toBeCloseTo(0.3); tileAim(s); expect(s.aim).toBeCloseTo(-0.3)
    s.aim = 0.3; tileHold(s, true); s.t += 0.9; tileHold(s, false)
    for (let i = 0; i < 400 && s.moving; i++) actStep(s as never, 0.01)
    expect(s.best).toBeNull(); expect(s.flicks).toBe(1)
  })
  it('the power rises and falls while held; the release flicks with it', () => {
    const s = tile(3)
    tileHold(s, true); s.t += 0.45
    expect(tilePower(s)).toBeCloseTo(0.5, 1); s.t += 0.45; expect(tilePower(s)).toBeCloseTo(1, 1)
    tileHold(s, false); expect(s.moving).toBe(true); expect(s.vel).toBeCloseTo(2.5, 1)
  })
  it('the controls carry the bible’s labels and work through the shell', () => {
    expect(controlsOf('tile-flick').map(c => HANDS_WORDS[c.label])).toEqual(['Aim', 'Hold and release'])
    const s = newAct('tile-flick' as never, {seed: 2}) as unknown as Tile
    actControl(s as never, 'power', true); s.t += 0.3; expect(controlValue(s as never, 'power')!).toBeGreaterThan(0)
    actControl(s as never, 'power', false); expect(s.moving).toBe(true)
  })
})

describe('U36 · Radio tuning: Tune and Hold aerial', () => {
  it('the dial turns a notch either way; the aerial stays up while held, and sags once let go', () => {
    const s = newAct('radio-dial', {seed: 4}) as Radio, d0 = s.dial
    actControl(s, 'up', true); expect(s.dial).toBeGreaterThan(d0); actControl(s, 'down', true); actControl(s, 'down', true); expect(s.dial).toBeLessThan(d0)
    actControl(s, 'aerial', true); actStep(s, 2); expect(s.aerial).toBe(1)
    actControl(s, 'aerial', false); actStep(s, 2); expect(s.aerial).toBeLessThan(1)
    expect(controlsOf('radio-dial').map(c => HANDS_WORDS[c.label])).toContain('Hold aerial')
  })
  it('tuned by the buttons alone, the station comes in', () => {
    const s = newAct('radio-dial', {seed: 9}) as Radio
    actControl(s, 'aerial', true)
    for (let i = 0; i < 400 && !actDone(s); i++) { if (Math.abs(s.dial - s.station) > 0.006) actControl(s, s.dial < s.station ? 'up' : 'down', true); actStep(s, 0.05) }
    expect(actResult(s).flags['script:OPEN:station']).not.toBe('hiss')
  })
})

describe('U32 · the city map', () => {
  const w = (k: string, v: Record<string, string> = {}) => { const t = STORY_WORDS[k] ?? hoodWord(k, v); return t }
  it('every core city draws home, the ground of the year and its standing landmarks, each with words', () => {
    for (const club of Object.keys(CITY_PROFILES)) {
      const n = cityNodes(cityOf(club)!, 1990, w)
      expect(n.find(x => x.kind === 'home'), club).toBeTruthy(); expect(n.find(x => x.kind === 'ground'), club).toBeTruthy()
      for (const x of n) { expect(x.name, `${club} ${x.id}`).not.toMatch(/^(city|hood)\./); expect(x.line, `${club} ${x.id}`).not.toMatch(/^(city|hood)\./) }
    }
  })
})

import {kickAim, kickCharge, kickHold, type KickS} from '@/lib/life/hood/acts3d/kick'
import {newAct3d} from '@/lib/life/hood/acts3d'

describe('U35 · Last Square in the street (the kerb kick): the same two controls', () => {
  it('Aim steps across; the hold charges and the release strikes', () => {
    const s = newAct3d('tile-flick' as never, {seed: 3}) as unknown as KickS
    kickAim(s); expect(s.uAim).toBeCloseTo(0.4)
    kickHold(s, true); s.t += 0.45; expect(kickCharge(s)).toBeCloseTo(0.5, 1)
    kickHold(s, false); expect(s.shots).toBe(1); expect(s.ball.rest).toBe(false)
    expect(actControl(s as never, 'power', true)).toEqual([])
  })
})
