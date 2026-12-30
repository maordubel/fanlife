/** LIFE · rule life-rain-is-seen: a scene whose words are the rain has the rain on the screen, and no other scene has it. */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {RAINS, RAIN_ROUND, rainOf} from '@/lib/life/hood/rain'
import {missionById} from '@/lib/life/hood/story/director'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {lightAt, missionStart, rainLight, wrapDay} from '@/lib/life/hood/daylight'

describe('rain that is said is seen', () => {
  it('every row is a scene that says it, and every lead that says it rains now is a row', () => {
    for (const id of Object.keys(RAINS)) {
      expect(missionById(id), id).toBeTruthy()
      const said = Object.entries(STORY_WORDS).filter(([k]) => k === `story.lead.${id}` || k.startsWith(`story.m.${id}.`)).map(([, v]) => v).join(' ')
      expect(/\brain/i.test(said), id).toBe(true)
    }
    for (const [k, v] of Object.entries(STORY_WORDS)) if (k.startsWith('story.lead.') && /\b(it is raining|it has rained|rain all|rain on|^rain,)/i.test(v)) expect(RAINS[k.slice(11)], `${k}: ${v}`).toBeTruthy()
  })
  it('it rains round the hour of its scene and through it, and not on another', () => {
    const m = missionById('hta-the-roof')!, hour = missionStart(m), next = {id: m.id, hour}
    expect(rainOf({plan: null, next, clock: hour - RAIN_ROUND + 1})?.storm).toBe(true)
    expect(rainOf({plan: null, next, clock: wrapDay(hour - RAIN_ROUND - 5)})).toBeNull()
    expect(rainOf({plan: 'hta-the-roof/tape', next: null, clock: wrapDay(hour + 400)})?.id).toBe(m.id)
    expect(rainOf({plan: 'six-short/crates', next, clock: hour})).toBeNull()
    expect(rainOf({plan: null, next: {id: 'six-short', hour}, clock: hour})).toBeNull()
  })
  it('the hour stays the hour: closed sky, wet road, lit windows, no yellow, and dry is untouched', () => {
    for (let h = 0; h < 24; h++) {
      const l = lightAt(h * 60), r = rainLight(l, 1)
      expect(rainLight(l, 0)).toBe(l)
      expect(r.wet).toBeGreaterThan(1); expect(r.sunK).toBeLessThan(l.sunK * 0.5); expect(r.lit).toBeGreaterThanOrEqual(Math.min(0.54, l.lit)); expect(r.night).toBeCloseTo(l.night)
      for (const c of [...r.sky, r.fog, r.hemiSky]) { const [R, , B] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); expect(B!, `${h}h ${c}`).toBeGreaterThanOrEqual(R!) }
    }
  })
  it('nothing falls under a roof or for somebody who asked for less motion, and no sound of it is made up', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), at = stage.slice(stage.indexOf('hoodRain?.update('), stage.indexOf('hoodRain?.update(') + 240)
    expect(at).toContain('reduced ? 0 : rainK'); expect(at).toContain('roomAt(hm, cam.position.x, cam.position.z)'); expect(at).toContain('view.roofed')
    expect(Object.keys(JSON.parse(readFileSync('public/life/sfx/manifest.json', 'utf8')) as object).filter(k => /rain|thunder/.test(k))).toEqual([])
  })
})
